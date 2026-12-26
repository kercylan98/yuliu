import type {
  CashAdvanceConfig,
  CashEvent,
  ChangeSummary,
  ConfirmedStatus,
  Entry,
  EntryKind,
  EntryPayload,
  IdentityCheckReport,
  Ledger,
  MonthlyColumnMeta,
  MonthlyView,
  PrePeriod,
  RunRecord,
  RunSummary,
  Scenario,
  ScenarioOverrides,
} from '@yuliu/shared';
import type { DbAdapter } from './adapter.js';

function parseJson<T>(val: unknown): T {
  if (typeof val === 'string') return JSON.parse(val) as T;
  return val as T;
}

function toBool(val: unknown): boolean {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val !== 0;
  return val === 'true' || val === '1';
}

function toIsoStr(val: unknown): string {
  if (val instanceof Date) return val.toISOString();
  return String(val ?? '');
}

function toNumStr(val: unknown): string {
  if (val === null || val === undefined) return '0';
  return String(val);
}

function toNullableNumStr(val: unknown): string | null {
  if (val === null || val === undefined || val === '') return null;
  return String(val);
}

export interface RunRowWithData {
  run: RunRecord;
  snapshot: { ledger: Ledger; prePeriod: PrePeriod; entries: Entry[] };
  columns: MonthlyColumnMeta[];
}

export class YuliuRepository {
  constructor(public readonly db: DbAdapter) {}

  // ==================== Users ====================

  async ensureUser(id: string, name: string, email?: string): Promise<void> {
    const existing = await this.db.queryOne('SELECT id FROM users WHERE id = ?', [id]);
    if (!existing) {
      await this.db.execute(
        'INSERT INTO users (id, name, email, created_at) VALUES (?, ?, ?, ?)',
        [id, name, email ?? null, new Date().toISOString()],
      );
    }
  }

  // ==================== Ledgers ====================

  async listLedgers(): Promise<Ledger[]> {
    const rows = await this.db.query<Record<string, unknown>>(
      'SELECT * FROM ledgers ORDER BY created_at ASC',
    );
    return rows.map((r) => this.mapLedger(r));
  }

  async getLedger(id: string): Promise<Ledger | null> {
    const row = await this.db.queryOne<Record<string, unknown>>(
      'SELECT * FROM ledgers WHERE id = ?',
      [id],
    );
    return row ? this.mapLedger(row) : null;
  }

  async saveLedger(ledger: Ledger, tx: DbAdapter = this.db): Promise<void> {
    const existing = await tx.queryOne('SELECT id FROM ledgers WHERE id = ?', [ledger.id]);
    if (existing) {
      await tx.execute(
        `UPDATE ledgers SET name = ?, description = ?, start_date = ?, starting_cash = ?,
         payday_day = ?, horizon_months = ?, cash_advance_config_json = ?, updated_at = ?
         WHERE id = ?`,
        [
          ledger.name,
          ledger.description,
          ledger.startDate,
          ledger.startingCash,
          ledger.paydayDay,
          ledger.horizonMonths,
          JSON.stringify(ledger.cashAdvanceConfig),
          ledger.updatedAt,
          ledger.id,
        ],
      );
    } else {
      await tx.execute(
        `INSERT INTO ledgers (id, user_id, name, description, start_date, starting_cash, payday_day, horizon_months, cash_advance_config_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          ledger.id,
          ledger.userId,
          ledger.name,
          ledger.description,
          ledger.startDate,
          ledger.startingCash,
          ledger.paydayDay,
          ledger.horizonMonths,
          JSON.stringify(ledger.cashAdvanceConfig),
          ledger.createdAt,
          ledger.updatedAt,
        ],
      );
    }
  }

  private mapLedger(r: Record<string, unknown>): Ledger {
    return {
      id: String(r.id),
      userId: String(r.user_id),
      name: String(r.name),
      description: String(r.description ?? ''),
      startDate: String(r.start_date),
      startingCash: toNumStr(r.starting_cash),
      paydayDay: Number(r.payday_day),
      horizonMonths: Number(r.horizon_months),
      cashAdvanceConfig: parseJson<CashAdvanceConfig>(r.cash_advance_config_json),
      createdAt: toIsoStr(r.created_at),
      updatedAt: toIsoStr(r.updated_at),
    };
  }

  // ==================== PrePeriod ====================

  async getPrePeriod(ledgerId: string): Promise<PrePeriod | null> {
    const row = await this.db.queryOne<Record<string, unknown>>(
      'SELECT * FROM pre_periods WHERE ledger_id = ?',
      [ledgerId],
    );
    return row ? this.mapPrePeriod(row) : null;
  }

  async savePrePeriod(pre: PrePeriod, tx: DbAdapter = this.db): Promise<void> {
    const existing = await tx.queryOne('SELECT id FROM pre_periods WHERE ledger_id = ?', [pre.ledgerId]);
    if (existing) {
      await tx.execute(
        `UPDATE pre_periods SET start_date = ?, end_date = ?, actual_spent = ?,
         sensitivity_values_json = ?, confirmed_status = ?, notes = ?, updated_at = ?
         WHERE ledger_id = ?`,
        [
          pre.startDate,
          pre.endDate,
          pre.actualSpent,
          JSON.stringify(pre.sensitivityValues),
          pre.confirmedStatus,
          pre.notes,
          pre.updatedAt,
          pre.ledgerId,
        ],
      );
    } else {
      await tx.execute(
        `INSERT INTO pre_periods (id, ledger_id, start_date, end_date, actual_spent, sensitivity_values_json, confirmed_status, notes, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          pre.id,
          pre.ledgerId,
          pre.startDate,
          pre.endDate,
          pre.actualSpent,
          JSON.stringify(pre.sensitivityValues),
          pre.confirmedStatus,
          pre.notes,
          pre.updatedAt,
        ],
      );
    }
  }

  private mapPrePeriod(r: Record<string, unknown>): PrePeriod {
    return {
      id: String(r.id),
      ledgerId: String(r.ledger_id),
      startDate: String(r.start_date),
      endDate: String(r.end_date),
      actualSpent: toNullableNumStr(r.actual_spent),
      sensitivityValues: parseJson<string[]>(r.sensitivity_values_json),
      confirmedStatus: String(r.confirmed_status) as ConfirmedStatus,
      notes: String(r.notes ?? ''),
      updatedAt: toIsoStr(r.updated_at),
    };
  }

  // ==================== Entries ====================

  async listEntries(ledgerId: string): Promise<Entry[]> {
    const rows = await this.db.query<Record<string, unknown>>(
      'SELECT * FROM entries WHERE ledger_id = ? ORDER BY sort_order ASC, created_at ASC',
      [ledgerId],
    );
    return rows.map((r) => this.mapEntry(r));
  }

  async getEntry(id: string): Promise<Entry | null> {
    const row = await this.db.queryOne<Record<string, unknown>>(
      'SELECT * FROM entries WHERE id = ?',
      [id],
    );
    return row ? this.mapEntry(row) : null;
  }

  async saveEntry(entry: Entry, tx: DbAdapter = this.db): Promise<void> {
    const existing = await tx.queryOne('SELECT id FROM entries WHERE id = ?', [entry.id]);
    if (existing) {
      await tx.execute(
        `UPDATE entries SET code = ?, kind = ?, name = ?, source = ?, is_active = ?,
         confirmed_status = ?, effective_date = ?, end_date = ?, notes = ?, sort_order = ?,
         payload_json = ?, updated_at = ?
         WHERE id = ?`,
        [
          entry.code,
          entry.kind,
          entry.name,
          entry.source,
          entry.isActive,
          entry.confirmedStatus,
          entry.effectiveDate,
          entry.endDate,
          entry.notes,
          entry.sortOrder,
          JSON.stringify(entry.payload),
          entry.updatedAt,
          entry.id,
        ],
      );
    } else {
      await tx.execute(
        `INSERT INTO entries (id, ledger_id, code, kind, name, source, is_active, confirmed_status, effective_date, end_date, notes, sort_order, payload_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          entry.id,
          entry.ledgerId,
          entry.code,
          entry.kind,
          entry.name,
          entry.source,
          entry.isActive,
          entry.confirmedStatus,
          entry.effectiveDate,
          entry.endDate,
          entry.notes,
          entry.sortOrder,
          JSON.stringify(entry.payload),
          entry.createdAt,
          entry.updatedAt,
        ],
      );
    }
  }

  async replaceAllEntries(ledgerId: string, entries: Entry[], tx: DbAdapter = this.db): Promise<void> {
    await tx.execute('DELETE FROM entries WHERE ledger_id = ?', [ledgerId]);
    for (const entry of entries) {
      await this.saveEntry(entry, tx);
    }
  }

  private mapEntry(r: Record<string, unknown>): Entry {
    return {
      id: String(r.id),
      ledgerId: String(r.ledger_id),
      code: String(r.code),
      kind: String(r.kind) as EntryKind,
      name: String(r.name),
      source: String(r.source ?? ''),
      isActive: toBool(r.is_active),
      confirmedStatus: String(r.confirmed_status) as ConfirmedStatus,
      effectiveDate: r.effective_date ? String(r.effective_date) : null,
      endDate: r.end_date ? String(r.end_date) : null,
      notes: String(r.notes ?? ''),
      sortOrder: Number(r.sort_order),
      payload: parseJson<EntryPayload>(r.payload_json),
      createdAt: toIsoStr(r.created_at),
      updatedAt: toIsoStr(r.updated_at),
    };
  }

  // ==================== Scenarios ====================

  async listScenarios(ledgerId: string): Promise<Scenario[]> {
    const rows = await this.db.query<Record<string, unknown>>(
      'SELECT * FROM scenarios WHERE ledger_id = ? ORDER BY is_baseline DESC, created_at ASC',
      [ledgerId],
    );
    return rows.map((r) => this.mapScenario(r));
  }

  async getScenario(id: string): Promise<Scenario | null> {
    const row = await this.db.queryOne<Record<string, unknown>>(
      'SELECT * FROM scenarios WHERE id = ?',
      [id],
    );
    return row ? this.mapScenario(row) : null;
  }

  async saveScenario(scenario: Scenario, tx: DbAdapter = this.db): Promise<void> {
    const existing = await tx.queryOne('SELECT id FROM scenarios WHERE id = ?', [scenario.id]);
    if (existing) {
      await tx.execute(
        `UPDATE scenarios SET name = ?, description = ?, is_baseline = ?, overrides_json = ?, updated_at = ?
         WHERE id = ?`,
        [
          scenario.name,
          scenario.description,
          scenario.isBaseline,
          JSON.stringify(scenario.overrides),
          scenario.updatedAt,
          scenario.id,
        ],
      );
    } else {
      await tx.execute(
        `INSERT INTO scenarios (id, ledger_id, name, description, is_baseline, overrides_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          scenario.id,
          scenario.ledgerId,
          scenario.name,
          scenario.description,
          scenario.isBaseline,
          JSON.stringify(scenario.overrides),
          scenario.createdAt,
          scenario.updatedAt,
        ],
      );
    }
  }

  async deleteScenario(id: string): Promise<void> {
    await this.db.execute('DELETE FROM scenarios WHERE id = ? AND is_baseline = ?', [id, false]);
  }

  private mapScenario(r: Record<string, unknown>): Scenario {
    return {
      id: String(r.id),
      ledgerId: String(r.ledger_id),
      name: String(r.name),
      description: String(r.description ?? ''),
      isBaseline: toBool(r.is_baseline),
      overrides: parseJson<ScenarioOverrides>(r.overrides_json),
      createdAt: toIsoStr(r.created_at),
      updatedAt: toIsoStr(r.updated_at),
    };
  }

  // ==================== Runs, Events & MonthlyViews ====================

  async listRuns(ledgerId: string, limit = 50): Promise<RunRecord[]> {
    const rows = await this.db.query<Record<string, unknown>>(
      'SELECT * FROM runs WHERE ledger_id = ? ORDER BY created_at DESC LIMIT ?',
      [ledgerId, limit],
    );
    return rows.map((r) => this.mapRunRow(r).run);
  }

  async getLatestRun(ledgerId: string, scenarioId: string | null): Promise<RunRowWithData | null> {
    const row =
      scenarioId === null
        ? await this.db.queryOne<Record<string, unknown>>(
            'SELECT * FROM runs WHERE ledger_id = ? AND scenario_id IS NULL ORDER BY created_at DESC LIMIT 1',
            [ledgerId],
          )
        : await this.db.queryOne<Record<string, unknown>>(
            'SELECT * FROM runs WHERE ledger_id = ? AND scenario_id = ? ORDER BY created_at DESC LIMIT 1',
            [ledgerId, scenarioId],
          );
    return row ? this.mapRunRow(row) : null;
  }

  async getRunById(runId: string): Promise<RunRowWithData | null> {
    const row = await this.db.queryOne<Record<string, unknown>>(
      'SELECT * FROM runs WHERE id = ?',
      [runId],
    );
    return row ? this.mapRunRow(row) : null;
  }

  async getEventsForRun(runId: string): Promise<CashEvent[]> {
    const rows = await this.db.query<Record<string, unknown>>(
      'SELECT * FROM events WHERE run_id = ? ORDER BY sequence ASC',
      [runId],
    );
    return rows.map((r) => ({
      id: String(r.id),
      runId: String(r.run_id),
      ledgerId: String(r.ledger_id),
      scenarioId: r.scenario_id ? String(r.scenario_id) : null,
      date: String(r.date),
      periodIndex: Number(r.period_index),
      monthKey: String(r.month_key),
      sequence: Number(r.sequence),
      entryId: r.entry_id ? String(r.entry_id) : null,
      entryCode: r.entry_code ? String(r.entry_code) : null,
      title: String(r.title),
      flowType: String(r.flow_type) as CashEvent['flowType'],
      columnKey: String(r.column_key),
      columnLabel: String(r.column_label),
      amount: toNumStr(r.amount),
      signedCashDelta: toNumStr(r.signed_cash_delta),
      debtDelta: toNumStr(r.debt_delta),
      balanceAfter: toNumStr(r.balance_after),
      debtAfter: toNumStr(r.debt_after),
      confirmedStatus: String(r.confirmed_status) as ConfirmedStatus,
      tags: parseJson<string[]>(r.tags_json),
      notes: String(r.notes ?? ''),
    }));
  }

  async getMonthlyViewsForRun(runId: string): Promise<MonthlyView[]> {
    const rows = await this.db.query<Record<string, unknown>>(
      'SELECT * FROM monthly_views WHERE run_id = ? ORDER BY period_index ASC',
      [runId],
    );
    return rows.map((r) => ({
      periodIndex: Number(r.period_index),
      monthKey: String(r.month_key),
      label: String(r.label),
      startDate: String(r.start_date),
      endDate: String(r.end_date),
      openingBalance: toNumStr(r.opening_balance),
      inflowByColumn: parseJson<Record<string, string>>(r.inflow_by_column_json),
      ownInflowTotal: toNumStr(r.own_inflow_total),
      financingInflowTotal: toNumStr(r.financing_inflow_total),
      totalInflow: toNumStr(r.total_inflow),
      outflowByColumn: parseJson<Record<string, string>>(r.outflow_by_column_json),
      totalOutflow: toNumStr(r.total_outflow),
      netCashflow: toNumStr(r.net_cashflow),
      ownNetCashflow: toNumStr(r.own_net_cashflow),
      closingBalance: toNumStr(r.closing_balance),
      reserveAmount: toNumStr(r.reserve_amount),
      reserveCheckActive: toBool(r.reserve_check_active),
      belowReserve: toBool(r.below_reserve),
      reserveViolation: toBool(r.reserve_violation),
      availableBuffer: toNumStr(r.available_buffer),
      endingFinancingDebt: toNumStr(r.ending_financing_debt),
      monthlyRigidOutflow: toNumStr(r.monthly_rigid_outflow),
      hasAssumedEvents: toBool(r.has_assumed_events),
      minIntradayBalance: toNumStr(r.min_intraday_balance),
      minIntradayDate: String(r.min_intraday_date),
      identityPassed: toBool(r.identity_passed),
      identityDiff: toNumStr(r.identity_diff),
    }));
  }

  async persistFullRun(
    run: RunRecord,
    snapshot: { ledger: Ledger; prePeriod: PrePeriod; entries: Entry[] },
    columns: MonthlyColumnMeta[],
    events: CashEvent[],
    monthlyViews: MonthlyView[],
  ): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx.execute(
        `INSERT INTO runs (
          id, ledger_id, scenario_id, triggered_by, trigger_note, params_hash,
          identity_passed, snapshot_json, columns_json, summary_json,
          identity_check_json, change_summary_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          run.id,
          run.ledgerId,
          run.scenarioId,
          run.triggeredBy,
          run.triggerNote,
          run.paramsHash,
          run.identityPassed,
          JSON.stringify(snapshot),
          JSON.stringify(columns),
          JSON.stringify(run.summary),
          JSON.stringify(run.identityCheck),
          run.changeSummary ? JSON.stringify(run.changeSummary) : null,
          run.createdAt,
        ],
      );

      for (const ev of events) {
        await tx.execute(
          `INSERT INTO events (
            id, run_id, ledger_id, scenario_id, date, period_index, month_key, sequence,
            entry_id, entry_code, title, flow_type, column_key, column_label,
            amount, signed_cash_delta, debt_delta, balance_after, debt_after,
            confirmed_status, tags_json, notes
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            ev.id,
            run.id,
            run.ledgerId,
            run.scenarioId,
            ev.date,
            ev.periodIndex,
            ev.monthKey,
            ev.sequence,
            ev.entryId,
            ev.entryCode,
            ev.title,
            ev.flowType,
            ev.columnKey,
            ev.columnLabel,
            ev.amount,
            ev.signedCashDelta,
            ev.debtDelta,
            ev.balanceAfter,
            ev.debtAfter,
            ev.confirmedStatus,
            JSON.stringify(ev.tags),
            ev.notes,
          ],
        );
      }

      for (const mv of monthlyViews) {
        await tx.execute(
          `INSERT INTO monthly_views (
            id, run_id, ledger_id, scenario_id, period_index, month_key, label, start_date, end_date,
            opening_balance, inflow_by_column_json, own_inflow_total, financing_inflow_total, total_inflow,
            outflow_by_column_json, total_outflow, net_cashflow, own_net_cashflow, closing_balance,
            reserve_amount, reserve_check_active, below_reserve, reserve_violation, available_buffer,
            ending_financing_debt, monthly_rigid_outflow, has_assumed_events,
            min_intraday_balance, min_intraday_date, identity_passed, identity_diff
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            `${run.id}-mv-${mv.periodIndex}`,
            run.id,
            run.ledgerId,
            run.scenarioId,
            mv.periodIndex,
            mv.monthKey,
            mv.label,
            mv.startDate,
            mv.endDate,
            mv.openingBalance,
            JSON.stringify(mv.inflowByColumn),
            mv.ownInflowTotal,
            mv.financingInflowTotal,
            mv.totalInflow,
            JSON.stringify(mv.outflowByColumn),
            mv.totalOutflow,
            mv.netCashflow,
            mv.ownNetCashflow,
            mv.closingBalance,
            mv.reserveAmount,
            mv.reserveCheckActive,
            mv.belowReserve,
            mv.reserveViolation,
            mv.availableBuffer,
            mv.endingFinancingDebt,
            mv.monthlyRigidOutflow,
            mv.hasAssumedEvents,
            mv.minIntradayBalance,
            mv.minIntradayDate,
            mv.identityPassed,
            mv.identityDiff,
          ],
        );
      }
    });
  }

  private mapRunRow(r: Record<string, unknown>): RunRowWithData {
    return {
      run: {
        id: String(r.id),
        ledgerId: String(r.ledger_id),
        scenarioId: r.scenario_id ? String(r.scenario_id) : null,
        triggeredBy: String(r.triggered_by),
        triggerNote: String(r.trigger_note ?? ''),
        paramsHash: String(r.params_hash),
        identityPassed: toBool(r.identity_passed),
        summary: parseJson<RunSummary>(r.summary_json),
        identityCheck: parseJson<IdentityCheckReport>(r.identity_check_json),
        changeSummary: r.change_summary_json
          ? parseJson<ChangeSummary>(r.change_summary_json)
          : null,
        createdAt: toIsoStr(r.created_at),
      },
      snapshot: parseJson<{ ledger: Ledger; prePeriod: PrePeriod; entries: Entry[] }>(r.snapshot_json),
      columns: parseJson<MonthlyColumnMeta[]>(r.columns_json),
    };
  }
}
