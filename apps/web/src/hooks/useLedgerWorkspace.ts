import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  D,
  applyScenarioOverrides,
  calculateEarlySettlement,
  compareScenarios,
  normalizeAmountStages,
  runEntrySensitivityAnalysis,
  runSensitivityAnalysis,
  toExactStr,
  type AiActionPreviewResult,
  type CheckInRecord,
  type DecisionVerdict,
  type EarlySettlementQuote,
  type Entry,
  type FullRunResponse,
  type Ledger,
  type LifeTemplateMeta,
  type ParsedCommandItem,
  type PrePeriod,
  type QuizLedgerBundle,
  type Scenario,
  type ScenarioCompareItem,
  type ScenarioEntryOverride,
  type ScenarioOverrides,
  type SensitivityParamKey,
  type SensitivityResult,
  type WealthGoalTarget,
} from '@yuliu/shared';
import {
  decodeShareCode,
  type ShareableLedgerBundle,
} from '../lib/compress.js';
import {
  appendHistory,
  bundleToStoredLedger,
  computeLocalWorkspaceRun,
  createBlankLedgerData,
  createDemoLedgerData,
  createTemplateLedgerData,
  getEffectiveState,
  loadLocalStore,
  saveLocalStore,
  type LocalStoreState,
  type StoredLedgerData,
} from '../lib/localStore.js';

interface UndoEntry {
  ledgerId: string;
  label: string;
  snapshot: StoredLedgerData;
}

const MAX_UNDO_STACK = 30;

function genId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function useLedgerWorkspace() {
  const [store, setStore] = useState<LocalStoreState>(() => loadLocalStore());
  const storeRef = useRef<LocalStoreState>(store);
  storeRef.current = store;
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recalcTick, setRecalcTick] = useState(0);
  const [pendingShareBundle, setPendingShareBundle] = useState<ShareableLedgerBundle | null>(null);
  const [strictReadOnlyBundle, setStrictReadOnlyBundle] = useState<ShareableLedgerBundle | null>(
    null,
  );
  const [undoStack, setUndoStack] = useState<UndoEntry[]>([]);
  const [redoStack, setRedoStack] = useState<UndoEntry[]>([]);
  const lastRunRef = useRef<FullRunResponse | null>(null);
  const lastTriggerNoteRef = useRef<string>('当前状态');

  // Auto-detect incoming `#readonly=YL1:...` (strict zero-edit page) or `#share=YL1:...` link!
  useEffect(() => {
    const checkHash = async () => {
      const hash = window.location.hash;
      if (hash.includes('readonly=')) {
        try {
          const bundle = await decodeShareCode(hash);
          setStrictReadOnlyBundle(bundle);
        } catch (err) {
          setError((err as Error).message || '只读分享链接解析失败');
        }
        return;
      }
      if (!hash.includes('share=')) return;
      try {
        const bundle = await decodeShareCode(hash);
        setPendingShareBundle(bundle);
        // Clean hash cleanly without reload
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch (err) {
        setError((err as Error).message || '分享链接解析失败');
      }
    };
    void checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, []);

  const persist = useCallback(
    (nextOrUpdater: LocalStoreState | ((prev: LocalStoreState) => LocalStoreState)) => {
      const prev = storeRef.current;
      const next =
        typeof nextOrUpdater === 'function' ? nextOrUpdater(prev) : nextOrUpdater;
      storeRef.current = next;
      saveLocalStore(next);
      setStore(next);
      setRecalcTick((t) => t + 1);
    },
    [],
  );

  const ledgers: Ledger[] = useMemo(
    () =>
      Object.values(store.ledgers)
        .map((d) => d.ledger)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [store.ledgers],
  );

  const activeLedgerId =
    store.activeLedgerId && store.ledgers[store.activeLedgerId]
      ? store.activeLedgerId
      : ledgers[0]?.id ?? null;

  const activeData: StoredLedgerData | null = activeLedgerId
    ? store.ledgers[activeLedgerId] ?? null
    : null;

  const activeScenario: Scenario | null = useMemo(() => {
    if (!activeData || !activeScenarioId) return null;
    const sc = activeData.scenarios.find((s) => s.id === activeScenarioId) ?? null;
    return sc && !sc.isBaseline ? sc : null;
  }, [activeData, activeScenarioId]);

  const effective = useMemo(() => {
    if (!activeData) return null;
    return getEffectiveState(activeData, activeScenario);
  }, [activeData, activeScenario]);

  // Synchronous, zero-latency in-browser calculation + probability branch fan!
  const computed = useMemo(() => {
    if (!activeData) return null;
    const res = computeLocalWorkspaceRun(
      activeData,
      activeScenario,
      lastTriggerNoteRef.current,
      lastRunRef.current,
    );
    return res;
  }, [activeData, activeScenario]);

  useEffect(() => {
    if (computed) {
      lastRunRef.current = computed.runData;
    }
  }, [computed]);

  const mutateActive = useCallback(
    (
      triggerNote: string,
      updater: (cur: StoredLedgerData) => StoredLedgerData,
      recordHistory = true,
    ) => {
      const latest = storeRef.current;
      const resolvedActiveId =
        latest.activeLedgerId && latest.ledgers[latest.activeLedgerId]
          ? latest.activeLedgerId
          : Object.values(latest.ledgers)
              .map((d) => d.ledger)
              .sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0]?.id ?? null;
      if (!resolvedActiveId) return;
      const cur = latest.ledgers[resolvedActiveId];
      if (!cur) return;
      // Push pre-mutation snapshot to session undo stack and clear redo stack
      const beforeSnap = structuredClone(cur);
      setUndoStack((prev) => [
        ...prev.slice(-(MAX_UNDO_STACK - 1)),
        { ledgerId: resolvedActiveId, label: triggerNote, snapshot: beforeSnap },
      ]);
      setRedoStack([]);

      lastTriggerNoteRef.current = triggerNote;
      const updated = updater(structuredClone(cur));
      if (recordHistory) {
        const preview = computeLocalWorkspaceRun(updated, null, triggerNote, lastRunRef.current);
        updated.history = appendHistory(updated, preview.runData.run);
      }
      persist((prev) => ({
        ...prev,
        lastMutatedAt: new Date().toISOString(),
        ledgers: { ...prev.ledgers, [resolvedActiveId]: updated },
      }));
    },
    [persist],
  );

  const activeUndoList = useMemo(
    () => (activeLedgerId ? undoStack.filter((u) => u.ledgerId === activeLedgerId) : []),
    [undoStack, activeLedgerId],
  );
  const activeRedoList = useMemo(
    () => (activeLedgerId ? redoStack.filter((r) => r.ledgerId === activeLedgerId) : []),
    [redoStack, activeLedgerId],
  );

  const undo = useCallback(() => {
    const latest = storeRef.current;
    if (!activeLedgerId) return;
    const cur = latest.ledgers[activeLedgerId];
    if (!cur) return;
    let idx = -1;
    for (let i = undoStack.length - 1; i >= 0; i--) {
      if (undoStack[i].ledgerId === activeLedgerId) {
        idx = i;
        break;
      }
    }
    if (idx < 0) return;
    const target = undoStack[idx];
    const nextUndo = [...undoStack.slice(0, idx), ...undoStack.slice(idx + 1)];
    setUndoStack(nextUndo);
    setRedoStack((prev) => [
      ...prev.slice(-(MAX_UNDO_STACK - 1)),
      { ledgerId: activeLedgerId, label: target.label, snapshot: structuredClone(cur) },
    ]);
    lastTriggerNoteRef.current = `撤销：${target.label}`;
    persist((prev) => ({
      ...prev,
      lastMutatedAt: new Date().toISOString(),
      ledgers: { ...prev.ledgers, [activeLedgerId]: structuredClone(target.snapshot) },
    }));
  }, [activeLedgerId, undoStack, persist]);

  const redo = useCallback(() => {
    const latest = storeRef.current;
    if (!activeLedgerId) return;
    const cur = latest.ledgers[activeLedgerId];
    if (!cur) return;
    let idx = -1;
    for (let i = redoStack.length - 1; i >= 0; i--) {
      if (redoStack[i].ledgerId === activeLedgerId) {
        idx = i;
        break;
      }
    }
    if (idx < 0) return;
    const target = redoStack[idx];
    const nextRedo = [...redoStack.slice(0, idx), ...redoStack.slice(idx + 1)];
    setRedoStack(nextRedo);
    setUndoStack((prev) => [
      ...prev.slice(-(MAX_UNDO_STACK - 1)),
      { ledgerId: activeLedgerId, label: target.label, snapshot: structuredClone(cur) },
    ]);
    lastTriggerNoteRef.current = `重做：${target.label}`;
    persist((prev) => ({
      ...prev,
      lastMutatedAt: new Date().toISOString(),
      ledgers: { ...prev.ledgers, [activeLedgerId]: structuredClone(target.snapshot) },
    }));
  }, [activeLedgerId, redoStack, persist]);

  // ==================== Ledger Lifecycle ====================

  const createLedger = useCallback(
    (input: {
      name: string;
      startDate: string;
      birthDate?: string | null;
      startingCash: string;
      paydayDay: number;
      reserveAmount?: string;
      horizonMonths?: number;
    }) => {
      const created = createBlankLedgerData(input);
      const preview = computeLocalWorkspaceRun(created, null, '创建账本');
      created.history = appendHistory(created, preview.runData.run);
      lastRunRef.current = null;
      lastTriggerNoteRef.current = '创建账本';
      setActiveScenarioId(null);
      persist((prev) => ({
        ...prev,
        version: 2,
        activeLedgerId: created.ledger.id,
        ledgers: { ...prev.ledgers, [created.ledger.id]: created },
      }));
      return created.ledger;
    },
    [persist],
  );

  const loadDemoLedger = useCallback(() => {
    const demo = createDemoLedgerData();
    const preview = computeLocalWorkspaceRun(demo, null, '载入示例账本');
    demo.history = appendHistory(demo, preview.runData.run);
    lastRunRef.current = null;
    lastTriggerNoteRef.current = '载入示例账本';
    setActiveScenarioId(null);
    persist((prev) => ({
      ...prev,
      version: 2,
      activeLedgerId: demo.ledger.id,
      lastMutatedAt: new Date().toISOString(),
      ledgers: { ...prev.ledgers, [demo.ledger.id]: demo },
    }));
  }, [persist]);

  const loadTemplateLedger = useCallback(
    (templateId: LifeTemplateMeta['id']) => {
      const tpl = createTemplateLedgerData(templateId);
      const preview = computeLocalWorkspaceRun(tpl, null, `创建模板账本：${tpl.ledger.name}`);
      tpl.history = appendHistory(tpl, preview.runData.run);
      lastRunRef.current = null;
      lastTriggerNoteRef.current = `载入模板：${tpl.ledger.name}`;
      setActiveScenarioId(null);
      persist((prev) => ({
        ...prev,
        version: 2,
        activeLedgerId: tpl.ledger.id,
        lastMutatedAt: new Date().toISOString(),
        ledgers: { ...prev.ledgers, [tpl.ledger.id]: tpl },
      }));
      return tpl.ledger;
    },
    [persist],
  );

  const createLedgerFromQuiz = useCallback(
    (bundle: QuizLedgerBundle) => {
      const id = genId('ledger');
      const now = new Date().toISOString();
      const ledger: Ledger = {
        ...bundle.ledger,
        id,
        createdAt: now,
        updatedAt: now,
      };
      const prePeriod: PrePeriod = {
        ...bundle.prePeriod,
        id: `${id}-pre`,
        ledgerId: id,
        updatedAt: now,
      };
      const entries: Entry[] = bundle.entries.map((e, idx) => ({
        ...e,
        id: `${id}-e-${idx + 1}`,
        ledgerId: id,
        createdAt: now,
        updatedAt: now,
      }));
      const created: StoredLedgerData = {
        ledger,
        prePeriod,
        entries,
        scenarios: [],
        history: [],
        checkIns: [],
      };
      const preview = computeLocalWorkspaceRun(created, null, '由 30 秒命运签生成账本');
      created.history = appendHistory(created, preview.runData.run);
      lastRunRef.current = null;
      lastTriggerNoteRef.current = '由 30 秒命运签生成账本';
      setActiveScenarioId(null);
      persist((prev) => ({
        ...prev,
        version: 2,
        activeLedgerId: ledger.id,
        lastMutatedAt: now,
        ledgers: { ...prev.ledgers, [ledger.id]: created },
      }));
      return ledger;
    },
    [persist],
  );

  const applyAiCopilotPreview = useCallback(
    (preview: AiActionPreviewResult) => {
      const now = new Date().toISOString();
      if (preview.mode === 'create_ledger' || !activeLedgerId) {
        const id = genId('ledger');
        const ledger: Ledger = {
          ...preview.nextLedger,
          id,
          createdAt: now,
          updatedAt: now,
        };
        const prePeriod: PrePeriod = {
          ...preview.nextPrePeriod,
          id: `${id}-pre`,
          ledgerId: id,
          updatedAt: now,
        };
        const entries: Entry[] = preview.nextEntries.map((e, idx) => ({
          ...e,
          id: e.kind === 'reserve' ? `${id}-reserve` : `${id}-ai-${idx + 1}`,
          ledgerId: id,
          createdAt: now,
          updatedAt: now,
        }));
        const created: StoredLedgerData = {
          ledger,
          prePeriod,
          entries,
          scenarios: [],
          history: [],
          checkIns: [],
        };
        const runPreview = computeLocalWorkspaceRun(created, null, `AI 对话建账：${ledger.name}`);
        created.history = appendHistory(created, runPreview.runData.run);
        lastRunRef.current = null;
        lastTriggerNoteRef.current = `AI 对话建账：${ledger.name}`;
        setActiveScenarioId(null);
        persist((prev) => ({
          ...prev,
          version: 2,
          activeLedgerId: ledger.id,
          lastMutatedAt: now,
          ledgers: { ...prev.ledgers, [ledger.id]: created },
        }));
        return { mode: 'create_ledger' as const, ledgerName: ledger.name };
      }

      mutateActive(`AI 副驾应用方案：${preview.summary}`, (cur) => ({
        ...cur,
        ledger: {
          ...preview.nextLedger,
          id: cur.ledger.id,
          updatedAt: now,
        },
        prePeriod: {
          ...preview.nextPrePeriod,
          id: cur.prePeriod.id,
          ledgerId: cur.ledger.id,
          updatedAt: now,
        },
        entries: preview.nextEntries.map((e) => ({
          ...e,
          ledgerId: cur.ledger.id,
        })),
      }));
      return { mode: 'mutate_ledger' as const, ledgerName: preview.nextLedger.name };
    },
    [activeLedgerId, mutateActive, persist],
  );

  const importBundle = useCallback(
    (bundle: ShareableLedgerBundle, mode: 'new' | 'replace' = 'new') => {
      const latest = storeRef.current;
      if (mode === 'replace' && activeLedgerId && latest.ledgers[activeLedgerId]) {
        const replaced = bundleToStoredLedger(bundle, bundle.ledger.name);
        replaced.ledger.id = activeLedgerId;
        replaced.prePeriod.ledgerId = activeLedgerId;
        replaced.entries = replaced.entries.map((e) => ({ ...e, ledgerId: activeLedgerId }));
        replaced.scenarios = replaced.scenarios.map((s) => ({ ...s, ledgerId: activeLedgerId }));
        const preview = computeLocalWorkspaceRun(replaced, null, '导入并覆盖账本');
        replaced.history = appendHistory(replaced, preview.runData.run);
        lastRunRef.current = null;
        setActiveScenarioId(null);
        persist((prev) => ({
          ...prev,
          ledgers: { ...prev.ledgers, [activeLedgerId]: replaced },
        }));
        return replaced.ledger;
      }

      const imported = bundleToStoredLedger(bundle);
      const preview = computeLocalWorkspaceRun(imported, null, '导入账本');
      imported.history = appendHistory(imported, preview.runData.run);
      lastRunRef.current = null;
      setActiveScenarioId(null);
      persist((prev) => ({
        ...prev,
        version: 2,
        activeLedgerId: imported.ledger.id,
        ledgers: { ...prev.ledgers, [imported.ledger.id]: imported },
      }));
      return imported.ledger;
    },
    [activeLedgerId, persist],
  );

  const deleteLedger = useCallback(
    (ledgerId: string) => {
      lastRunRef.current = null;
      setActiveScenarioId(null);
      const nowIso = new Date().toISOString();
      persist((prev) => {
        const nextLedgers = { ...prev.ledgers };
        delete nextLedgers[ledgerId];
        const remaining = Object.keys(nextLedgers);
        return {
          ...prev,
          version: 2,
          activeLedgerId: remaining[0] ?? null,
          ledgers: nextLedgers,
          deletedLedgerIds: {
            ...(prev.deletedLedgerIds ?? {}),
            [ledgerId]: nowIso,
          },
          lastMutatedAt: nowIso,
        };
      });
    },
    [persist],
  );

  const applyCloudMergeResult = useCallback(
    (merged: StoredLedgerData[], deletedIds: string[], syncedAt: string) => {
      setStore((prev) => {
        const nextLedgers: Record<string, StoredLedgerData> = {};
        const deletedSet = new Set(deletedIds);

        for (const item of merged) {
          if (deletedSet.has(item.ledger.id)) continue;
          const existingLocal = prev.ledgers[item.ledger.id];
          nextLedgers[item.ledger.id] = {
            ...item,
            history:
              item.history && item.history.length > 0
                ? item.history
                : existingLocal?.history ?? [],
          };
        }

        const remainingIds = Object.keys(nextLedgers);
        const nextActive =
          prev.activeLedgerId && nextLedgers[prev.activeLedgerId]
            ? prev.activeLedgerId
            : remainingIds[0] ?? null;

        const nextDeleted: Record<string, string> = {};
        for (const [k, v] of Object.entries(prev.deletedLedgerIds ?? {})) {
          if (!deletedSet.has(k) && !nextLedgers[k]) {
            nextDeleted[k] = v;
          }
        }

        const nextState: LocalStoreState = {
          ...prev,
          version: 2,
          activeLedgerId: nextActive,
          ledgers: nextLedgers,
          deletedLedgerIds: nextDeleted,
          lastBackupAt: syncedAt,
        };
        storeRef.current = nextState;
        saveLocalStore(nextState);
        return nextState;
      });
      setRecalcTick((t) => t + 1);
    },
    [],
  );

  const switchLedger = useCallback(
    (ledgerId: string) => {
      lastRunRef.current = null;
      setActiveScenarioId(null);
      persist((prev) => ({ ...prev, activeLedgerId: ledgerId }));
    },
    [persist],
  );

  const renameLedger = useCallback(
    (ledgerId: string, nextName: string) => {
      const trimmed = nextName.trim();
      if (!trimmed) return;
      persist((prev) => {
        if (!prev.ledgers[ledgerId]) return prev;
        const updated = structuredClone(prev.ledgers[ledgerId]);
        updated.ledger.name = trimmed;
        updated.ledger.updatedAt = new Date().toISOString();
        return {
          ...prev,
          ledgers: { ...prev.ledgers, [ledgerId]: updated },
        };
      });
    },
    [persist],
  );

  /** Atomically merges a cash-like one-off income entry into ledger.startingCash & pauses the entry in 1 undoable step */
  const mergeCashIncomeToStartingCash = useCallback(
    (entryId: string, fallbackAmount?: string): { mergedAmount: string; entryName: string } | null => {
      let result: { mergedAmount: string; entryName: string } | null = null;
      mutateActive(
        '一键合并现金至起算现金',
        (cur) => {
          const target = cur.entries.find((e) => e.id === entryId);
          if (!target || !target.isActive) return cur;
          const payloadAmt = (target.payload as { amount?: string | null }).amount;
          const amtDec = D(payloadAmt ?? fallbackAmount ?? '0');
          if (amtDec.lte(0)) return cur;
          const now = new Date().toISOString();
          const nextStartCash = D(cur.ledger.startingCash || '0').plus(amtDec).toFixed(2);
          cur.ledger = {
            ...cur.ledger,
            startingCash: nextStartCash,
            updatedAt: now,
          };
          cur.entries = cur.entries.map((e) =>
            e.id === entryId ? { ...e, isActive: false, updatedAt: now } : e,
          );
          result = { mergedAmount: amtDec.toFixed(2), entryName: target.name };
          return cur;
        },
        true,
      );
      return result;
    },
    [mutateActive],
  );

  /** Atomically restores multiple paused entries in a single undoable step */
  const restoreEntriesBatch = useCallback(
    (entryIds: string[]) => {
      if (entryIds.length === 0) return;
      const idSet = new Set(entryIds);
      mutateActive(
        `批量恢复 ${entryIds.length} 条停用条目`,
        (cur) => {
          const now = new Date().toISOString();
          cur.entries = cur.entries.map((e) =>
            idSet.has(e.id) ? { ...e, isActive: true, updatedAt: now } : e,
          );
          return cur;
        },
        true,
      );
    },
    [mutateActive],
  );

  /** Atomically inserts multiple entries (e.g. Kill-Line rescue pack) in a single undoable step */
  const createEntriesBatch = useCallback(
    (
      items: Array<
        Omit<Entry, 'id' | 'ledgerId' | 'createdAt' | 'updatedAt' | 'code' | 'sortOrder'> & {
          code?: string;
        }
      >,
      triggerLabel?: string,
    ): string | null => {
      if (items.length === 0) return null;
      let lastId: string | null = null;
      mutateActive(
        triggerLabel || `批量新增 ${items.length} 条条目`,
        (cur) => {
          const now = new Date().toISOString();
          let maxOrder = cur.entries.reduce((m, e) => Math.max(m, e.sortOrder), 0);
          for (const body of items) {
            const id = genId('entry');
            const code = body.code || `${body.kind}_${id.slice(-6)}`;
            maxOrder += 10;
            cur.entries.push({
              ...body,
              id,
              ledgerId: cur.ledger.id,
              code,
              sortOrder: maxOrder,
              createdAt: now,
              updatedAt: now,
            });
            lastId = id;
          }
          return cur;
        },
        true,
      );
      return lastId;
    },
    [mutateActive],
  );

  /** Atomically pins a WealthGoalTarget and applies a chosen investment pacing or salary+DCA combo plan (1 Undo step) */
  const applyWealthGoalPacing = useCallback(
    (action: {
      kind: 'surplus_pct' | 'staged_dca' | 'return_rate' | 'combo_salary_step' | 'combo_annual_raise';
      targetEntryId: string | null;
      surplusPct?: number;
      stages?: import('@yuliu/shared').AmountStage[];
      startMonthKey: string;
      returnRatePct: string;
      salaryEntryId?: string;
      salaryFromMonth?: number;
      requiredMonthlySalary?: string;
      annualRaisePct?: string;
      goal: WealthGoalTarget;
    }) => {
      const undoTitle =
        action.kind === 'combo_salary_step'
          ? '应用跳槽调薪与均衡定投组合'
          : action.kind === 'combo_annual_raise'
            ? '应用年度涨薪与定投组合'
            : '应用目标资产投资节奏';
      mutateActive(
        undoTitle,
        (cur) => {
          const now = new Date().toISOString();
          const existingGroups = cur.ledger.planGroups ?? [];
          let invGroup = existingGroups.find((g) => /投资|理财|invest/i.test(g.name));
          let nextGroups = existingGroups;
          if (!invGroup) {
            invGroup = {
              id: genId('pg'),
              name: '投资规划',
              color: 'violet',
              enabled: true,
              createdAt: now,
            };
            nextGroups = [...existingGroups, invGroup];
          } else if (!invGroup.enabled) {
            nextGroups = existingGroups.map((g) =>
              g.id === invGroup!.id ? { ...g, enabled: true } : g,
            );
          }

          cur.ledger = {
            ...cur.ledger,
            wealthGoal: action.goal,
            planGroups: nextGroups,
            updatedAt: now,
          };

          // Apply salary step / annual raise stage for combo recipes (keeps prior months untouched!)
          if (
            (action.kind === 'combo_salary_step' || action.kind === 'combo_annual_raise') &&
            action.salaryEntryId &&
            action.salaryFromMonth
          ) {
            const fromM = action.salaryFromMonth;
            cur.entries = cur.entries.map((e) => {
              if (e.id !== action.salaryEntryId || e.kind !== 'income') return e;
              const ip = e.payload as import('@yuliu/shared').IncomePayload;
              const prior = normalizeAmountStages(ip.amountStages, ip.growthStages).filter(
                (st) => st.fromMonth < fromM,
              );
              const nextStage: import('@yuliu/shared').AmountStage =
                action.kind === 'combo_salary_step'
                  ? {
                      id: `goal_sal_${Date.now().toString(36)}`,
                      fromMonth: fromM,
                      toMonth: null,
                      mode: 'fixed',
                      amount: action.requiredMonthlySalary ?? ip.amount ?? '0',
                      label: '目标调薪计划',
                    }
                  : {
                      id: `goal_raise_${Date.now().toString(36)}`,
                      fromMonth: fromM,
                      toMonth: null,
                      mode: 'rate',
                      rate: action.annualRaisePct ?? '5',
                      period: 'annual',
                      label: '年度涨薪计划',
                    };
              return {
                ...e,
                payload: {
                  ...ip,
                  amountStages: [...prior, nextStage],
                  growthStages: undefined,
                },
                updatedAt: now,
              };
            });
          }

          const targetEntry = action.targetEntryId
            ? cur.entries.find((e) => e.id === action.targetEntryId && e.kind === 'investment')
            : null;

          const buildPayload = (
            prev?: import('@yuliu/shared').InvestmentPayload,
          ): import('@yuliu/shared').InvestmentPayload => {
            const base: import('@yuliu/shared').InvestmentPayload = prev
              ? { ...prev }
              : {
                  amount: '0',
                  initialPrincipal: '0',
                  contributionMode: 'surplus_pct',
                  surplusPct: '70',
                  frequency: 'monthly',
                  dayOfMonth: cur.ledger.paydayDay,
                  returnRate: action.returnRatePct || '4',
                  returnRatePeriod: 'annual',
                  startMonth: action.startMonthKey,
                  endMonth: null,
                  pauseWhenBelowReserve: true,
                  assetCategory: 'general',
                };
            if (
              action.kind === 'surplus_pct' ||
              action.kind === 'combo_salary_step' ||
              action.kind === 'combo_annual_raise'
            ) {
              return {
                ...base,
                contributionMode: 'surplus_pct',
                surplusPct: String(action.surplusPct ?? 85),
                returnRate: action.returnRatePct || base.returnRate,
                returnStages: undefined,
                contributionStages: undefined,
                startMonth: base.startMonth ?? action.startMonthKey,
                pauseWhenBelowReserve: true,
              };
            }
            if (action.kind === 'staged_dca') {
              return {
                ...base,
                contributionMode: 'fixed',
                amount: action.stages?.[0]?.amount ?? '0',
                contributionStages: action.stages ?? [],
                startMonth: action.startMonthKey,
                pauseWhenBelowReserve: true,
              };
            }
            return {
              ...base,
              returnRate: action.returnRatePct,
              returnStages: undefined,
            };
          };

          if (targetEntry) {
            cur.entries = cur.entries.map((e) =>
              e.id === targetEntry.id
                ? {
                    ...e,
                    isActive: true,
                    groupId: e.groupId ?? invGroup!.id,
                    payload: buildPayload(e.payload as import('@yuliu/shared').InvestmentPayload),
                    updatedAt: now,
                  }
                : e,
            );
          } else {
            const id = genId('entry');
            const maxOrder = cur.entries.reduce((m, e) => Math.max(m, e.sortOrder), 0);
            cur.entries.push({
              id,
              ledgerId: cur.ledger.id,
              code: `goal_inv_${id.slice(-5)}`,
              kind: 'investment',
              name: '目标定投计划',
              source: '目标反推',
              groupId: invGroup.id,
              isActive: true,
              confirmedStatus: 'assumed',
              branchMode: 'certain',
              probability: 100,
              altAmount: null,
              effectiveDate: null,
              endDate: null,
              notes: '由目标资产导航自动生成',
              sortOrder: maxOrder + 10,
              payload: buildPayload(),
              createdAt: now,
              updatedAt: now,
            });
          }

          return cur;
        },
        true,
      );
    },
    [mutateActive],
  );

  /** Atomically calibrates the living budget entry and clears any monthly daily budget override */
  const calibrateLivingBudget = useCallback(
    (amount: string, livingEntryId: string | null) => {
      mutateActive(
        `校准生活费预算为 ¥${amount}`,
        (cur) => {
          const now = new Date().toISOString();
          if (livingEntryId) {
            cur.entries = cur.entries.map((e) =>
              e.id === livingEntryId
                ? {
                    ...e,
                    payload: {
                      ...(e.payload as unknown as Record<string, unknown>),
                      amount,
                    } as unknown as Entry['payload'],
                    updatedAt: now,
                  }
                : e,
            );
            if (cur.ledger.dailyBudgetMonthlyOverride) {
              cur.ledger = {
                ...cur.ledger,
                dailyBudgetMonthlyOverride: null,
                updatedAt: now,
              };
            }
          } else {
            cur.ledger = {
              ...cur.ledger,
              dailyBudgetMonthlyOverride: amount,
              updatedAt: now,
            };
          }
          return cur;
        },
        true,
      );
    },
    [mutateActive],
  );

  const upsertReserve = useCallback(
    (amount: string, checkFrom?: string) => {
      mutateActive('更新应急备用金', (cur) => {
        const now = new Date().toISOString();
        const existing = cur.entries.find((e) => e.kind === 'reserve' && e.isActive);
        if (existing) {
          const p = existing.payload as { amount: string | null; checkFrom: string };
          existing.payload = {
            amount: amount.trim() || '0',
            checkFrom: checkFrom ?? p.checkFrom ?? cur.ledger.startDate,
          };
          existing.updatedAt = now;
        } else {
          cur.entries.push({
            id: genId('entry'),
            ledgerId: cur.ledger.id,
            code: 'reserve_main',
            kind: 'reserve',
            name: '应急备用金',
            source: '',
            isActive: true,
            confirmedStatus: 'confirmed',
            effectiveDate: cur.ledger.startDate,
            endDate: null,
            notes: '',
            sortOrder: 5,
            payload: {
              amount: amount.trim() || '0',
              checkFrom: checkFrom ?? cur.ledger.startDate,
            },
            createdAt: now,
            updatedAt: now,
          });
        }
        return cur;
      });
    },
    [mutateActive],
  );

  const switchScenario = useCallback((scenarioId: string | null) => {
    lastRunRef.current = null;
    setActiveScenarioId(scenarioId);
  }, []);

  // ==================== Editing (Baseline OR Full Scenario Sandbox!) ====================

  const updateLedger = useCallback(
    (patch: Partial<Ledger>) => {
      mutateActive(
        activeScenario ? `调整情景「${activeScenario.name}」起算参数` : '更新起算设置',
        (cur) => {
          const now = new Date().toISOString();
          if (activeScenario) {
            const sc = cur.scenarios.find((s) => s.id === activeScenario.id);
            if (!sc) return cur;
            const prev = sc.overrides.ledgerOverrides ?? {};
            const { cashAdvanceConfig, ...rest } = patch;
            sc.overrides.ledgerOverrides = {
              ...prev,
              ...rest,
              ...(cashAdvanceConfig
                ? {
                    cashAdvanceConfigPatch: {
                      ...(prev.cashAdvanceConfigPatch ?? {}),
                      ...cashAdvanceConfig,
                    },
                  }
                : {}),
            };
            sc.updatedAt = now;
            return cur;
          }
          cur.ledger = {
            ...cur.ledger,
            ...patch,
            cashAdvanceConfig: patch.cashAdvanceConfig
              ? { ...cur.ledger.cashAdvanceConfig, ...patch.cashAdvanceConfig }
              : cur.ledger.cashAdvanceConfig,
            updatedAt: now,
          };
          return cur;
        },
        !activeScenario,
      );
    },
    [activeScenario, mutateActive],
  );

  const updatePrePeriod = useCallback(
    (patch: Partial<PrePeriod>) => {
      mutateActive(
        activeScenario ? `调整情景「${activeScenario.name}」过渡期` : '更新过渡期花费',
        (cur) => {
          const now = new Date().toISOString();
          if (activeScenario) {
            const sc = cur.scenarios.find((s) => s.id === activeScenario.id);
            if (!sc) return cur;
            sc.overrides.prePeriodOverrides = {
              ...(sc.overrides.prePeriodOverrides ?? {}),
              ...patch,
            };
            sc.updatedAt = now;
            return cur;
          }
          cur.prePeriod = { ...cur.prePeriod, ...patch, updatedAt: now };
          return cur;
        },
        !activeScenario,
      );
    },
    [activeScenario, mutateActive],
  );

  const updateEntry = useCallback(
    (
      entryId: string,
      patch: Partial<Omit<Entry, 'payload'>> & { payload?: Record<string, unknown> },
      _immediate = true,
      skipHistory = false,
    ) => {
      mutateActive(
        activeScenario ? `调整情景「${activeScenario.name}」` : '更新条目',
        (cur) => {
          const now = new Date().toISOString();
          if (activeScenario) {
            const sc = cur.scenarios.find((s) => s.id === activeScenario.id);
            if (!sc) return cur;
            const addedList = sc.overrides.addedEntries ?? [];
            const addedIdx = addedList.findIndex(
              (a, idx) => (a.id || `scenario-added-${idx}-${a.code}`) === entryId,
            );
            if (addedIdx >= 0) {
              const target = addedList[addedIdx];
              addedList[addedIdx] = {
                ...target,
                ...patch,
                payload: patch.payload
                  ? ({
                      ...(target.payload as unknown as Record<string, unknown>),
                      ...patch.payload,
                    } as unknown as Entry['payload'])
                  : target.payload,
              };
              sc.overrides.addedEntries = addedList;
              sc.updatedAt = now;
              return cur;
            }
            const base = cur.entries.find((e) => e.id === entryId);
            if (!base) return cur;
            const ovList = sc.overrides.entryOverrides ?? [];
            const idx = ovList.findIndex(
              (o) => o.entryId === entryId || o.entryCode === base.code,
            );
            const { payload: payloadPatch, ...metaPatch } = patch;
            const prevOv: ScenarioEntryOverride =
              idx >= 0 ? ovList[idx] : { entryCode: base.code };
            const merged: ScenarioEntryOverride = {
              ...prevOv,
              entryCode: base.code,
              ...metaPatch,
              ...(payloadPatch
                ? { payloadPatch: { ...(prevOv.payloadPatch ?? {}), ...payloadPatch } }
                : {}),
            };
            if (idx >= 0) ovList[idx] = merged;
            else ovList.push(merged);
            sc.overrides.entryOverrides = ovList;
            sc.updatedAt = now;
            return cur;
          }

          cur.entries = cur.entries.map((e) => {
            if (e.id !== entryId) return e;
            return {
              ...e,
              ...patch,
              payload: patch.payload
                ? ({
                    ...(e.payload as unknown as Record<string, unknown>),
                    ...patch.payload,
                  } as unknown as Entry['payload'])
                : e.payload,
              updatedAt: now,
            };
          });
          return cur;
        },
        !activeScenario && !skipHistory,
      );
    },
    [activeScenario, mutateActive],
  );

  const createEntry = useCallback(
    (
      body: Omit<Entry, 'id' | 'ledgerId' | 'createdAt' | 'updatedAt' | 'code' | 'sortOrder'> & {
        code?: string;
      },
    ) => {
      if (!activeLedgerId) return null;
      const id = genId('entry');
      const now = new Date().toISOString();
      const code = body.code || `${body.kind}_${id.slice(-6)}`;
      mutateActive(
        activeScenario ? `在情景新增「${body.name}」` : `新增「${body.name}」`,
        (cur) => {
          if (activeScenario) {
            const sc = cur.scenarios.find((s) => s.id === activeScenario.id);
            if (!sc) return cur;
            sc.overrides.addedEntries = [
              ...(sc.overrides.addedEntries ?? []),
              {
                ...body,
                id,
                code,
                sortOrder: 900 + (sc.overrides.addedEntries?.length ?? 0) * 10,
              },
            ];
            sc.updatedAt = now;
            return cur;
          }
          const maxOrder = cur.entries.reduce((m, e) => Math.max(m, e.sortOrder), 0);
          cur.entries.push({
            ...body,
            id,
            ledgerId: activeLedgerId,
            code,
            sortOrder: maxOrder + 10,
            createdAt: now,
            updatedAt: now,
          });
          return cur;
        },
        !activeScenario,
      );
      return id;
    },
    [activeLedgerId, activeScenario, mutateActive],
  );

  const cloneEntry = useCallback(
    (entryId: string) => {
      if (!effective) return;
      const src = effective.entries.find((e) => e.id === entryId);
      if (!src) return;
      createEntry({
        kind: src.kind,
        name: `${src.name} 副本`,
        source: src.source,
        isActive: src.isActive,
        confirmedStatus: src.confirmedStatus,
        probability: src.probability,
        altAmount: src.altAmount,
        effectiveDate: src.effectiveDate,
        endDate: src.endDate,
        notes: src.notes,
        payload: structuredClone(src.payload),
      });
    },
    [effective, createEntry],
  );

  const deleteEntry = useCallback(
    (entryId: string) => {
      mutateActive(
        '删除条目',
        (cur) => {
          if (activeScenario) {
            const sc = cur.scenarios.find((s) => s.id === activeScenario.id);
            if (!sc) return cur;
            sc.overrides.addedEntries = (sc.overrides.addedEntries ?? []).filter(
              (a, idx) => (a.id || `scenario-added-${idx}-${a.code}`) !== entryId,
            );
            return cur;
          }
          cur.entries = cur.entries.filter((e) => e.id !== entryId);
          return cur;
        },
        !activeScenario,
      );
    },
    [activeScenario, mutateActive],
  );

  const resetScenarioItem = useCallback(
    (
      target:
        | { kind: 'entry'; entryCode: string }
        | { kind: 'added'; entryId: string }
        | { kind: 'pre_period' }
        | { kind: 'all' },
    ) => {
      if (!activeScenario) return;
      mutateActive(
        '还原情景改动',
        (cur) => {
          const sc = cur.scenarios.find((s) => s.id === activeScenario.id);
          if (!sc) return cur;
          if (target.kind === 'all') {
            sc.overrides = {};
          } else if (target.kind === 'pre_period') {
            delete sc.overrides.prePeriodOverrides;
            delete sc.overrides.ledgerOverrides;
          } else if (target.kind === 'entry') {
            sc.overrides.entryOverrides = (sc.overrides.entryOverrides ?? []).filter(
              (o) => o.entryCode !== target.entryCode,
            );
          } else if (target.kind === 'added') {
            sc.overrides.addedEntries = (sc.overrides.addedEntries ?? []).filter(
              (a, idx) => (a.id || `scenario-added-${idx}-${a.code}`) !== target.entryId,
            );
          }
          sc.updatedAt = new Date().toISOString();
          return cur;
        },
        false,
      );
    },
    [activeScenario, mutateActive],
  );

  // ==================== Scenarios ====================

  const createScenario = useCallback(
    (input: {
      name: string;
      description?: string;
      overrides?: ScenarioOverrides;
      cloneFromScenarioId?: string;
    }) => {
      if (!activeLedgerId || !activeData) return null;
      const now = new Date().toISOString();
      let overrides: ScenarioOverrides = input.overrides ?? {};
      if (input.cloneFromScenarioId) {
        const src = activeData.scenarios.find((s) => s.id === input.cloneFromScenarioId);
        if (src) overrides = structuredClone(src.overrides);
      }
      const sc: Scenario = {
        id: genId('sc'),
        ledgerId: activeLedgerId,
        name: input.name,
        description: input.description ?? '',
        isBaseline: false,
        overrides,
        createdAt: now,
        updatedAt: now,
      };
      mutateActive(
        `新建情景「${sc.name}」`,
        (cur) => {
          cur.scenarios.push(sc);
          return cur;
        },
        false,
      );
      return sc;
    },
    [activeLedgerId, activeData, mutateActive],
  );

  const renameScenario = useCallback(
    (scenarioId: string, name: string, description: string) => {
      mutateActive(
        '更新情景信息',
        (cur) => {
          const sc = cur.scenarios.find((s) => s.id === scenarioId);
          if (sc) {
            sc.name = name;
            sc.description = description;
            sc.updatedAt = new Date().toISOString();
          }
          return cur;
        },
        false,
      );
    },
    [mutateActive],
  );

  const deleteScenario = useCallback(
    (scenarioId: string) => {
      if (activeScenarioId === scenarioId) {
        setActiveScenarioId(null);
      }
      mutateActive(
        '删除情景',
        (cur) => {
          cur.scenarios = cur.scenarios.filter((s) => s.id !== scenarioId || s.isBaseline);
          return cur;
        },
        false,
      );
    },
    [activeScenarioId, mutateActive],
  );

  const applyScenarioToLedger = useCallback(
    (scenarioId: string) => {
      mutateActive(
        '应用情景到真实账本',
        (cur) => {
          const sc = cur.scenarios.find((s) => s.id === scenarioId);
          if (!sc) return cur;
          const applied = applyScenarioOverrides(
            cur.ledger,
            cur.prePeriod,
            cur.entries,
            sc.overrides,
          );
          const now = new Date().toISOString();
          cur.ledger = { ...applied.ledger, updatedAt: now };
          cur.prePeriod = { ...applied.prePeriod, updatedAt: now };
          cur.entries = applied.entries.map((e) => ({ ...e, updatedAt: now }));
          return cur;
        },
        true,
      );
      setActiveScenarioId(null);
    },
    [mutateActive],
  );

  const rollbackToRun = useCallback(
    (runId: string) => {
      mutateActive(
        '恢复历史版本',
        (cur) => {
          const found = cur.history.find((h) => h.run.id === runId);
          if (!found) return cur;
          const now = new Date().toISOString();
          cur.ledger = { ...structuredClone(found.snapshot.ledger), updatedAt: now };
          cur.prePeriod = { ...structuredClone(found.snapshot.prePeriod), updatedAt: now };
          cur.entries = structuredClone(found.snapshot.entries).map((e) => ({
            ...e,
            updatedAt: now,
          }));
          return cur;
        },
        true,
      );
      setActiveScenarioId(null);
    },
    [mutateActive],
  );

  // ==================== Killer Value Engine Mutations (All 100% Undoable!) ====================

  const applyDecisionVerdict = useCallback(
    (verdict: DecisionVerdict) => {
      mutateActive(`决策写入：${verdict.spec.title}`, (cur) => {
        cur.ledger = structuredClone(verdict.appliedLedger);
        cur.entries = structuredClone(verdict.appliedEntries);
        return cur;
      });
    },
    [mutateActive],
  );

  const executeQuickCommands = useCallback(
    (items: ParsedCommandItem[]) => {
      if (items.length === 0) return;
      mutateActive(`极速建模写入 ${items.length} 项`, (cur) => {
        const now = new Date().toISOString();
        let nextOrder =
          cur.entries.reduce((max, e) => Math.max(max, e.sortOrder), 0) + 10;
        for (const item of items) {
          if (item.action === 'update_starting_cash') {
            cur.ledger.startingCash = item.amount;
            cur.ledger.updatedAt = now;
          } else if (item.action === 'update_reserve') {
            const existing = cur.entries.find((e) => e.kind === 'reserve' && e.isActive);
            if (existing) {
              existing.payload = {
                ...(existing.payload as unknown as Record<string, unknown>),
                amount: item.amount,
              } as unknown as Entry['payload'];
              existing.updatedAt = now;
            } else {
              cur.entries.push({
                id: genId('entry'),
                ledgerId: cur.ledger.id,
                code: 'reserve_main',
                kind: 'reserve',
                name: '应急备用金',
                source: '极速建模',
                isActive: true,
                confirmedStatus: 'confirmed',
                probability: 100,
                altAmount: null,
                effectiveDate: cur.ledger.startDate,
                endDate: null,
                notes: '',
                sortOrder: 5,
                payload: { amount: item.amount, checkFrom: cur.ledger.startDate },
                createdAt: now,
                updatedAt: now,
              });
            }
          } else if (item.action === 'create_entry') {
            cur.entries.push({
              ...structuredClone(item.entryInput),
              id: genId('entry'),
              ledgerId: cur.ledger.id,
              code: `q_${Date.now().toString(36).slice(-4)}_${nextOrder}`,
              sortOrder: nextOrder,
              createdAt: now,
              updatedAt: now,
            });
            nextOrder += 10;
          }
        }
        return cur;
      });
    },
    [mutateActive],
  );

  const commitCheckIn = useCallback(
    (input: {
      date: string;
      actualCash: string;
      expectedCash: string;
      variance: string;
      note: string;
    }) => {
      mutateActive(`现实余额校准 (${input.date})`, (cur) => {
        const now = new Date().toISOString();
        const record: CheckInRecord = {
          id: genId('chk'),
          date: input.date,
          actualCash: input.actualCash,
          expectedCash: input.expectedCash,
          variance: input.variance,
          note: input.note,
          createdAt: now,
        };
        cur.checkIns = [record, ...(cur.checkIns ?? [])].slice(0, 36);
        cur.ledger.startingCash = toExactStr(D(cur.ledger.startingCash).plus(D(input.variance)));
        cur.ledger.updatedAt = now;
        return cur;
      });
    },
    [mutateActive],
  );

  // ==================== In-Browser Pure Analytics ====================

  const getCompareItems = useCallback((): ScenarioCompareItem[] => {
    if (!activeData) return [];
    return compareScenarios(
      activeData.ledger,
      activeData.prePeriod,
      activeData.entries,
      activeData.scenarios,
    );
  }, [activeData]);

  const getSensitivity = useCallback(
    (param: SensitivityParamKey, values?: string[]): SensitivityResult | null => {
      if (!activeData) return null;
      return runSensitivityAnalysis(
        activeData.ledger,
        activeData.prePeriod,
        activeData.entries,
        param,
        values,
        activeScenario?.overrides ?? null,
      );
    },
    [activeData, activeScenario],
  );

  const getEntrySensitivity = useCallback(
    (entryId: string, values?: string[]): SensitivityResult | null => {
      if (!activeData) return null;
      return runEntrySensitivityAnalysis(
        activeData.ledger,
        activeData.prePeriod,
        activeData.entries,
        entryId,
        values,
        activeScenario?.overrides ?? null,
      );
    },
    [activeData, activeScenario],
  );

  const getEarlySettlement = useCallback(
    (financingEntryId: string, targetMonthKey: string): EarlySettlementQuote | null => {
      if (!effective || !computed) return null;
      return calculateEarlySettlement(
        {
          paramsHash: computed.runData.run.paramsHash,
          columns: computed.runData.columns,
          events: computed.runData.events,
          monthlyViews: computed.runData.monthlyViews,
          identityCheck: computed.runData.run.identityCheck,
          summary: computed.runData.run.summary,
        },
        effective.entries,
        financingEntryId,
        targetMonthKey,
      );
    },
    [effective, computed],
  );

  const exportableBundle = useMemo<ShareableLedgerBundle | null>(() => {
    if (!activeData) return null;
    return {
      v: 1,
      exportedAt: new Date().toISOString(),
      ledger: activeData.ledger,
      prePeriod: activeData.prePeriod,
      entries: activeData.entries,
      scenarios: activeData.scenarios,
    };
  }, [activeData]);

  const markBackedUp = useCallback(() => {
    persist((prev) => ({
      ...prev,
      lastBackupAt: new Date().toISOString(),
    }));
  }, [persist]);

  const allLedgerData = useMemo(
    () =>
      Object.values(store.ledgers).sort((a, b) =>
        a.ledger.createdAt.localeCompare(b.ledger.createdAt),
      ),
    [store.ledgers],
  );

  const backupStatus = useMemo(() => {
    const lastBackupAt = store.lastBackupAt ?? null;
    const lastMutatedAt = store.lastMutatedAt ?? null;
    const hasEntries = allLedgerData.some((d) =>
      d.entries.some((e) => e.kind !== 'reserve'),
    );
    if (!hasEntries) {
      return { needsBackup: false, overdue: false, lastBackupAt };
    }
    if (!lastBackupAt) {
      return { needsBackup: true, overdue: false, lastBackupAt };
    }
    const backupMs = new Date(lastBackupAt).getTime();
    const mutatedMs = lastMutatedAt ? new Date(lastMutatedAt).getTime() : 0;
    const daysSinceBackup = (Date.now() - backupMs) / 86400000;
    const hasUnsavedChanges = mutatedMs > backupMs + 1000;
    return {
      needsBackup: hasUnsavedChanges && daysSinceBackup >= 1,
      overdue: hasUnsavedChanges && daysSinceBackup >= 14,
      lastBackupAt,
    };
  }, [store.lastBackupAt, store.lastMutatedAt, allLedgerData]);

  return {
    ledgers,
    allLedgerData,
    deletedLedgerIds: store.deletedLedgerIds ?? {},
    applyCloudMergeResult,
    backupStatus,
    markBackedUp,
    activeLedgerId,
    activeData,
    activeScenarioId,
    activeScenario,
    effective,
    runData: computed?.runData ?? null,
    probabilityReport: computed?.probabilityReport ?? null,
    runs: activeData?.history.map((h) => h.run) ?? [],
    checkIns: activeData?.checkIns ?? [],
    applyDecisionVerdict,
    executeQuickCommands,
    commitCheckIn,
    exportableBundle,
    pendingShareBundle,
    setPendingShareBundle,
    strictReadOnlyBundle,
    setStrictReadOnlyBundle,
    error,
    setError,
    recalcTick,
    createLedger,
    createLedgerFromQuiz,
    applyAiCopilotPreview,
    loadDemoLedger,
    loadTemplateLedger,
    canUndo: activeUndoList.length > 0,
    canRedo: activeRedoList.length > 0,
    undoLabel: activeUndoList[activeUndoList.length - 1]?.label ?? null,
    redoLabel: activeRedoList[activeRedoList.length - 1]?.label ?? null,
    undo,
    redo,
    importBundle,
    deleteLedger,
    renameLedger,
    upsertReserve,
    switchLedger,
    switchScenario,
    updateLedger,
    updatePrePeriod,
    updateEntry,
    createEntry,
    createEntriesBatch,
    mergeCashIncomeToStartingCash,
    restoreEntriesBatch,
    calibrateLivingBudget,
    applyWealthGoalPacing,
    cloneEntry,
    deleteEntry,
    resetScenarioItem,
    createScenario,
    renameScenario,
    deleteScenario,
    applyScenarioToLedger,
    rollbackToRun,
    getCompareItems,
    getSensitivity,
    getEntrySensitivity,
    getEarlySettlement,
  };
}
