import crypto from 'node:crypto';
import {
  DEFAULT_LEDGER_ID,
  DEFAULT_USER_ID,
  applyScenarioOverrides,
  calculateCashflow,
  calculateEarlySettlement,
  compareScenarios,
  computeChangeSummary,
  computeParamsHash,
  createSeedBundle,
  getDayView,
  runSensitivityAnalysis,
  type CalculationResult,
  type DayViewResponse,
  type EarlySettlementQuote,
  type Entry,
  type FullRunResponse,
  type Ledger,
  type PrePeriod,
  type RunRecord,
  type Scenario,
  type ScenarioCompareItem,
  type ScenarioOverrides,
  type SensitivityParamKey,
  type SensitivityResult,
} from '@yuliu/shared';
import type { YuliuRepository } from '../db/repo.js';

function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 12)}`;
}

export class LedgerService {
  constructor(private readonly repo: YuliuRepository) {}

  async ensureSeeded(): Promise<Ledger> {
    await this.repo.ensureUser(DEFAULT_USER_ID, '默认用户');
    const existing = await this.repo.listLedgers();
    if (existing.length > 0) {
      return existing[0];
    }
    const now = new Date().toISOString();
    const seed = createSeedBundle(DEFAULT_LEDGER_ID, DEFAULT_USER_ID, now);
    await this.repo.db.transaction(async (tx) => {
      await this.repo.saveLedger(seed.ledger, tx);
      await this.repo.savePrePeriod(seed.prePeriod, tx);
      for (const entry of seed.entries) {
        await this.repo.saveEntry(entry, tx);
      }
      for (const sc of seed.scenarios) {
        await this.repo.saveScenario(sc, tx);
      }
    });
    await this.recalc(seed.ledger.id, null, {
      triggeredBy: 'system',
      triggerNote: '初始化默认种子账本',
    });
    return seed.ledger;
  }

  async listLedgers(): Promise<Ledger[]> {
    await this.ensureSeeded();
    return this.repo.listLedgers();
  }

  async createLedger(input: { name: string; description?: string; withSeedTemplate?: boolean }): Promise<Ledger> {
    await this.repo.ensureUser(DEFAULT_USER_ID, '默认用户');
    const id = newId('ledger');
    const now = new Date().toISOString();
    const bundle = createSeedBundle(id, DEFAULT_USER_ID, now);
    bundle.ledger.name = input.name;
    bundle.ledger.description = input.description ?? bundle.ledger.description;

    if (input.withSeedTemplate === false) {
      // Minimal blank ledger: keep only reserve + salary template
      bundle.entries = bundle.entries.filter((e) => e.code === 'salary_main' || e.code === 'reserve_main');
      bundle.scenarios = bundle.scenarios.filter((s) => s.isBaseline);
    }

    await this.repo.db.transaction(async (tx) => {
      await this.repo.saveLedger(bundle.ledger, tx);
      await this.repo.savePrePeriod(bundle.prePeriod, tx);
      for (const e of bundle.entries) await this.repo.saveEntry(e, tx);
      for (const s of bundle.scenarios) await this.repo.saveScenario(s, tx);
    });
    await this.recalc(bundle.ledger.id, null, {
      triggeredBy: 'user',
      triggerNote: '新建账本',
    });
    return bundle.ledger;
  }

  async getWorkspace(ledgerId: string, scenarioId?: string | null) {
    const ledger = await this.repo.getLedger(ledgerId);
    if (!ledger) throw new Error(`Ledger not found: ${ledgerId}`);
    const prePeriod = await this.repo.getPrePeriod(ledgerId);
    if (!prePeriod) throw new Error(`PrePeriod not found for ledger: ${ledgerId}`);
    const entries = await this.repo.listEntries(ledgerId);
    const scenarios = await this.repo.listScenarios(ledgerId);
    const activeScenarioId = scenarioId ?? null;
    const latestRun = await this.recalc(ledgerId, activeScenarioId, {
      triggeredBy: 'system',
      triggerNote: '加载账本',
    });
    const runs = await this.repo.listRuns(ledgerId, 30);
    return {
      ledger,
      prePeriod,
      entries,
      scenarios,
      latestRun,
      runs,
    };
  }

  private async loadBundle(ledgerId: string, scenarioId?: string | null) {
    const ledger = await this.repo.getLedger(ledgerId);
    if (!ledger) throw new Error(`Ledger not found: ${ledgerId}`);
    const prePeriod = await this.repo.getPrePeriod(ledgerId);
    if (!prePeriod) throw new Error(`PrePeriod not found for ledger: ${ledgerId}`);
    const entries = await this.repo.listEntries(ledgerId);
    const scenario = scenarioId ? await this.repo.getScenario(scenarioId) : null;
    return { ledger, prePeriod, entries, scenario };
  }

  /**
   * Idempotent recalculation:
   * - Same paramsHash as latest run for (ledgerId, scenarioId) returns cached Run without duplicating rows.
   * - Changed params create a new Run with exact ChangeSummary diff vs previous Run, persisting Events & MonthlyViews.
   */
  async recalc(
    ledgerId: string,
    scenarioId: string | null = null,
    opts?: { triggeredBy?: string; triggerNote?: string; forceNewRun?: boolean },
  ): Promise<FullRunResponse> {
    const { ledger, prePeriod, entries, scenario } = await this.loadBundle(ledgerId, scenarioId);
    const applied = applyScenarioOverrides(ledger, prePeriod, entries, scenario?.overrides ?? null);
    const paramsHash = computeParamsHash(applied.ledger, applied.prePeriod, applied.entries);

    const prevRunRow = await this.repo.getLatestRun(ledgerId, scenario?.id ?? null);
    if (prevRunRow && prevRunRow.run.paramsHash === paramsHash && !opts?.forceNewRun) {
      const [events, monthlyViews] = await Promise.all([
        this.repo.getEventsForRun(prevRunRow.run.id),
        this.repo.getMonthlyViewsForRun(prevRunRow.run.id),
      ]);
      return {
        run: prevRunRow.run,
        columns: prevRunRow.columns,
        events,
        monthlyViews,
        fromCache: true,
      };
    }

    const runId = newId('run');
    const calc: CalculationResult = calculateCashflow(ledger, prePeriod, entries, {
      scenario,
      runId,
    });

    let changeSummary = null;
    if (prevRunRow) {
      const prevMonthly = await this.repo.getMonthlyViewsForRun(prevRunRow.run.id);
      changeSummary = computeChangeSummary(
        prevRunRow.run.id,
        prevRunRow.run.createdAt,
        prevRunRow.run.summary,
        prevMonthly,
        calc.summary,
        calc.monthlyViews,
      );
    }

    const run: RunRecord = {
      id: runId,
      ledgerId,
      scenarioId: scenario?.id ?? null,
      triggeredBy: opts?.triggeredBy ?? 'user',
      triggerNote: opts?.triggerNote ?? '参数变更重算',
      paramsHash: calc.paramsHash,
      identityPassed: calc.identityCheck.passed,
      summary: calc.summary,
      identityCheck: calc.identityCheck,
      changeSummary,
      createdAt: new Date().toISOString(),
    };

    await this.repo.persistFullRun(
      run,
      { ledger, prePeriod, entries },
      calc.columns,
      calc.events,
      calc.monthlyViews,
    );

    return {
      run,
      columns: calc.columns,
      events: calc.events,
      monthlyViews: calc.monthlyViews,
      fromCache: false,
    };
  }

  async updateLedger(
    ledgerId: string,
    patch: Partial<Pick<Ledger, 'name' | 'description' | 'startDate' | 'startingCash' | 'paydayDay' | 'horizonMonths' | 'cashAdvanceConfig'>>,
    scenarioId: string | null = null,
  ) {
    const ledger = await this.repo.getLedger(ledgerId);
    if (!ledger) throw new Error(`Ledger not found: ${ledgerId}`);
    const updated: Ledger = {
      ...ledger,
      ...patch,
      cashAdvanceConfig: patch.cashAdvanceConfig
        ? { ...ledger.cashAdvanceConfig, ...patch.cashAdvanceConfig }
        : ledger.cashAdvanceConfig,
      updatedAt: new Date().toISOString(),
    };
    await this.repo.saveLedger(updated);
    const recalc = await this.recalc(ledgerId, scenarioId, {
      triggeredBy: 'user',
      triggerNote: '更新账本基础参数',
    });
    return { ledger: updated, recalc };
  }

  async updatePrePeriod(
    ledgerId: string,
    patch: Partial<Pick<PrePeriod, 'startDate' | 'endDate' | 'actualSpent' | 'sensitivityValues' | 'confirmedStatus' | 'notes'>>,
    scenarioId: string | null = null,
  ) {
    const pre = await this.repo.getPrePeriod(ledgerId);
    if (!pre) throw new Error(`PrePeriod not found: ${ledgerId}`);
    const updated: PrePeriod = {
      ...pre,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    await this.repo.savePrePeriod(updated);
    const recalc = await this.recalc(ledgerId, scenarioId, {
      triggeredBy: 'user',
      triggerNote: `更新过渡期花费（${updated.actualSpent ?? '待填'}）`,
    });
    return { prePeriod: updated, recalc };
  }

  async createEntry(
    ledgerId: string,
    input: Omit<Entry, 'id' | 'ledgerId' | 'createdAt' | 'updatedAt' | 'code' | 'sortOrder'> & {
      code?: string;
      sortOrder?: number;
    },
    scenarioId: string | null = null,
  ) {
    const existing = await this.repo.listEntries(ledgerId);
    const maxOrder = existing.reduce((m, e) => Math.max(m, e.sortOrder), 0);
    const now = new Date().toISOString();
    const id = newId('entry');
    const entry: Entry = {
      ...input,
      id,
      ledgerId,
      code: input.code || `${input.kind}_${id.slice(-6)}`,
      sortOrder: input.sortOrder ?? maxOrder + 10,
      createdAt: now,
      updatedAt: now,
    };
    await this.repo.saveEntry(entry);
    const recalc = await this.recalc(ledgerId, scenarioId, {
      triggeredBy: 'user',
      triggerNote: `新增条目：${entry.name}`,
    });
    return { entry, recalc };
  }

  async updateEntry(
    ledgerId: string,
    entryId: string,
    patch: Partial<Omit<Entry, 'id' | 'ledgerId' | 'createdAt' | 'payload'>> & {
      payload?: Record<string, unknown>;
    },
    scenarioId: string | null = null,
  ) {
    const existing = await this.repo.getEntry(entryId);
    if (!existing || existing.ledgerId !== ledgerId) {
      throw new Error(`Entry not found: ${entryId}`);
    }
    const updated: Entry = {
      ...existing,
      ...patch,
      payload: patch.payload
        ? ({
            ...(existing.payload as unknown as Record<string, unknown>),
            ...patch.payload,
          } as unknown as Entry['payload'])
        : existing.payload,
      updatedAt: new Date().toISOString(),
    };
    await this.repo.saveEntry(updated);
    const recalc = await this.recalc(ledgerId, scenarioId, {
      triggeredBy: 'user',
      triggerNote: `编辑条目：${updated.name}`,
    });
    return { entry: updated, recalc };
  }

  async cloneEntry(ledgerId: string, entryId: string, scenarioId: string | null = null) {
    const existing = await this.repo.getEntry(entryId);
    if (!existing || existing.ledgerId !== ledgerId) {
      throw new Error(`Entry not found: ${entryId}`);
    }
    const now = new Date().toISOString();
    const id = newId('entry');
    const cloned: Entry = {
      ...structuredClone(existing),
      id,
      code: `${existing.code}_copy_${id.slice(-4)}`,
      name: `${existing.name}（副本）`,
      sortOrder: existing.sortOrder + 1,
      createdAt: now,
      updatedAt: now,
    };
    await this.repo.saveEntry(cloned);
    const recalc = await this.recalc(ledgerId, scenarioId, {
      triggeredBy: 'user',
      triggerNote: `复制条目：${existing.name}`,
    });
    return { entry: cloned, recalc };
  }

  // ==================== Runs & Rollback ====================

  async listRuns(ledgerId: string, limit = 30): Promise<RunRecord[]> {
    return this.repo.listRuns(ledgerId, limit);
  }

  async getRunDetail(runId: string): Promise<FullRunResponse> {
    const row = await this.repo.getRunById(runId);
    if (!row) throw new Error(`Run not found: ${runId}`);
    const [events, monthlyViews] = await Promise.all([
      this.repo.getEventsForRun(runId),
      this.repo.getMonthlyViewsForRun(runId),
    ]);
    return {
      run: row.run,
      columns: row.columns,
      events,
      monthlyViews,
      fromCache: true,
    };
  }

  async rollbackToRun(ledgerId: string, runId: string) {
    const row = await this.repo.getRunById(runId);
    if (!row || row.run.ledgerId !== ledgerId) {
      throw new Error(`Run not found for ledger: ${runId}`);
    }
    const now = new Date().toISOString();
    const restoredLedger: Ledger = { ...row.snapshot.ledger, updatedAt: now };
    const restoredPre: PrePeriod = { ...row.snapshot.prePeriod, updatedAt: now };
    const restoredEntries: Entry[] = row.snapshot.entries.map((e) => ({ ...e, updatedAt: now }));

    await this.repo.db.transaction(async (tx) => {
      await this.repo.saveLedger(restoredLedger, tx);
      await this.repo.savePrePeriod(restoredPre, tx);
      await this.repo.replaceAllEntries(ledgerId, restoredEntries, tx);
    });

    const recalc = await this.recalc(ledgerId, null, {
      triggeredBy: 'user',
      triggerNote: `回滚至历史 Run (${runId})`,
      forceNewRun: true,
    });
    return {
      ledger: restoredLedger,
      prePeriod: restoredPre,
      entries: restoredEntries,
      recalc,
    };
  }

  // ==================== Scenarios ====================

  async listScenarios(ledgerId: string): Promise<Scenario[]> {
    return this.repo.listScenarios(ledgerId);
  }

  async createScenario(
    ledgerId: string,
    input: { name: string; description?: string; overrides?: ScenarioOverrides; cloneFromScenarioId?: string },
  ): Promise<Scenario> {
    let overrides: ScenarioOverrides = input.overrides ?? {};
    if (input.cloneFromScenarioId) {
      const src = await this.repo.getScenario(input.cloneFromScenarioId);
      if (src) overrides = structuredClone(src.overrides);
    }
    const now = new Date().toISOString();
    const sc: Scenario = {
      id: newId('sc'),
      ledgerId,
      name: input.name,
      description: input.description ?? '',
      isBaseline: false,
      overrides,
      createdAt: now,
      updatedAt: now,
    };
    await this.repo.saveScenario(sc);
    return sc;
  }

  async updateScenario(
    ledgerId: string,
    scenarioId: string,
    patch: Partial<Pick<Scenario, 'name' | 'description' | 'overrides'>>,
  ) {
    const existing = await this.repo.getScenario(scenarioId);
    if (!existing || existing.ledgerId !== ledgerId) {
      throw new Error(`Scenario not found: ${scenarioId}`);
    }
    const updated: Scenario = {
      ...existing,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    await this.repo.saveScenario(updated);
    const recalc = await this.recalc(ledgerId, updated.id, {
      triggeredBy: 'user',
      triggerNote: `调整情景「${updated.name}」`,
    });
    return { scenario: updated, recalc };
  }

  async deleteScenario(ledgerId: string, scenarioId: string): Promise<void> {
    const existing = await this.repo.getScenario(scenarioId);
    if (!existing || existing.ledgerId !== ledgerId) {
      throw new Error(`Scenario not found: ${scenarioId}`);
    }
    if (existing.isBaseline) {
      throw new Error('不能删除基准情景');
    }
    await this.repo.deleteScenario(scenarioId);
  }

  async applyScenarioToLedger(ledgerId: string, scenarioId: string) {
    const { ledger, prePeriod, entries, scenario } = await this.loadBundle(ledgerId, scenarioId);
    if (!scenario) throw new Error(`Scenario not found: ${scenarioId}`);
    const applied = applyScenarioOverrides(ledger, prePeriod, entries, scenario.overrides);
    const now = new Date().toISOString();
    applied.ledger.updatedAt = now;
    applied.prePeriod.updatedAt = now;
    const nextEntries = applied.entries.map((e) => ({ ...e, updatedAt: now }));

    await this.repo.db.transaction(async (tx) => {
      await this.repo.saveLedger(applied.ledger, tx);
      await this.repo.savePrePeriod(applied.prePeriod, tx);
      await this.repo.replaceAllEntries(ledgerId, nextEntries, tx);
    });

    const recalc = await this.recalc(ledgerId, null, {
      triggeredBy: 'user',
      triggerNote: `以情景「${scenario.name}」覆盖当前账本`,
    });
    return {
      ledger: applied.ledger,
      prePeriod: applied.prePeriod,
      entries: nextEntries,
      recalc,
    };
  }

  // ==================== Analytical Endpoints ====================

  async compare(ledgerId: string, scenarioIds?: string[]): Promise<ScenarioCompareItem[]> {
    const { ledger, prePeriod, entries } = await this.loadBundle(ledgerId, null);
    let scenarios = await this.repo.listScenarios(ledgerId);
    if (scenarioIds && scenarioIds.length > 0) {
      const set = new Set(scenarioIds);
      scenarios = scenarios.filter((s) => set.has(s.id));
    }
    return compareScenarios(ledger, prePeriod, entries, scenarios);
  }

  async sensitivity(
    ledgerId: string,
    param: SensitivityParamKey,
    values?: string[],
    scenarioId?: string | null,
  ): Promise<SensitivityResult> {
    const { ledger, prePeriod, entries, scenario } = await this.loadBundle(ledgerId, scenarioId);
    return runSensitivityAnalysis(
      ledger,
      prePeriod,
      entries,
      param,
      values,
      scenario?.overrides ?? null,
    );
  }

  async turningPoints(ledgerId: string, scenarioId?: string | null) {
    const res = await this.recalc(ledgerId, scenarioId ?? null, {
      triggeredBy: 'system',
      triggerNote: '查询拐点',
    });
    return res.run.summary.turningPoints;
  }

  async earlySettlement(
    ledgerId: string,
    financingEntryId: string,
    targetMonthKey: string,
    scenarioId?: string | null,
  ): Promise<EarlySettlementQuote> {
    const { ledger, prePeriod, entries, scenario } = await this.loadBundle(ledgerId, scenarioId);
    const applied = applyScenarioOverrides(ledger, prePeriod, entries, scenario?.overrides ?? null);
    const calc = calculateCashflow(applied.ledger, applied.prePeriod, applied.entries);
    const quote = calculateEarlySettlement(calc, applied.entries, financingEntryId, targetMonthKey);
    if (!quote) {
      throw new Error(`Cannot compute early settlement for ${financingEntryId} at ${targetMonthKey}`);
    }
    return quote;
  }

  async dayView(ledgerId: string, date: string, scenarioId?: string | null): Promise<DayViewResponse> {
    const res = await this.recalc(ledgerId, scenarioId ?? null, {
      triggeredBy: 'system',
      triggerNote: '查询日内时点',
    });
    return getDayView(
      {
        paramsHash: res.run.paramsHash,
        columns: res.columns,
        events: res.events,
        monthlyViews: res.monthlyViews,
        identityCheck: res.run.identityCheck,
        summary: res.run.summary,
      },
      date,
    );
  }

  async assumptions(ledgerId: string, scenarioId?: string | null) {
    const res = await this.recalc(ledgerId, scenarioId ?? null, {
      triggeredBy: 'system',
      triggerNote: '查询口径与假设清单',
    });
    return res.run.summary.assumptions;
  }
}
