import {
  addDays,
  addMonths,
  applyScenarioOverrides,
  buildLifeTemplate,
  calculateCashflow,
  calculateProbabilityBranches,
  computeChangeSummary,
  type CheckInRecord,
  type Entry,
  type FullRunResponse,
  type Ledger,
  type LifeTemplateMeta,
  type PrePeriod,
  type ProbabilityBranchReport,
  type RunRecord,
  type Scenario,
} from '@yuliu/shared';
import type { ShareableLedgerBundle } from './compress.js';

const STORAGE_KEY = 'yuliu_local_ledgers_v2';
const MAX_HISTORY_PER_LEDGER = 20;

export interface LocalHistorySnapshot {
  run: RunRecord;
  snapshot: {
    ledger: Ledger;
    prePeriod: PrePeriod;
    entries: Entry[];
  };
}

export interface StoredLedgerData {
  ledger: Ledger;
  prePeriod: PrePeriod;
  entries: Entry[];
  scenarios: Scenario[];
  history: LocalHistorySnapshot[];
  checkIns?: CheckInRecord[];
}

export interface LocalStoreState {
  version: 2;
  activeLedgerId: string | null;
  ledgers: Record<string, StoredLedgerData>;
  deletedLedgerIds?: Record<string, string>;
  lastBackupAt?: string | null;
  lastMutatedAt?: string | null;
}

function genId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

export function loadLocalStore(): LocalStoreState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { version: 2, activeLedgerId: null, ledgers: {} };
    }
    const parsed = JSON.parse(raw) as LocalStoreState;
    if (parsed && parsed.version === 2 && parsed.ledgers && typeof parsed.ledgers === 'object') {
      return parsed;
    }
  } catch {
    // Corrupted storage falls back to clean empty state
  }
  return { version: 2, activeLedgerId: null, ledgers: {} };
}

export function saveLocalStore(state: LocalStoreState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Handle storage quota gracefully by trimming history
    const trimmed: LocalStoreState = {
      ...state,
      ledgers: Object.fromEntries(
        Object.entries(state.ledgers).map(([id, data]) => [
          id,
          { ...data, history: data.history.slice(0, 5) },
        ]),
      ),
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // ignore
    }
  }
}

export function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Create a brand-new, clean user ledger with ONLY what the user entered (zero fake default items!) */
export function createBlankLedgerData(input: {
  name: string;
  startDate: string;
  birthDate?: string | null;
  startingCash: string;
  paydayDay: number;
  reserveAmount?: string;
  horizonMonths?: number;
}): StoredLedgerData {
  const now = new Date().toISOString();
  const id = genId('ledger');
  const start = input.startDate || todayIso();

  // Compute next payday strictly after startDate for clean pre-period
  const [sy, sm, sd] = start.split('-').map(Number);
  const payday = Math.max(1, Math.min(28, input.paydayDay || 5));
  let firstPayDate: string;
  if (sd < payday) {
    firstPayDate = `${sy}-${String(sm).padStart(2, '0')}-${String(payday).padStart(2, '0')}`;
  } else {
    const nm = sm === 12 ? 1 : sm + 1;
    const ny = sm === 12 ? sy + 1 : sy;
    firstPayDate = `${ny}-${String(nm).padStart(2, '0')}-${String(payday).padStart(2, '0')}`;
  }
  if (firstPayDate <= start) {
    firstPayDate = addDays(start, 1);
  }

  const ledger: Ledger = {
    id,
    userId: 'local-user',
    name: input.name.trim() || '我的现金流账本',
    description: '',
    startDate: start,
    birthDate: input.birthDate || null,
    startingCash: input.startingCash || '0',
    paydayDay: payday,
    horizonMonths: input.horizonMonths ?? 18,
    cashAdvanceConfig: {
      enabled: false,
      dailyRate: '0.0005',
      interestDays: 30,
      repayDelayMonths: 2,
      repayDay: payday,
      interestAppliesToWholeCardWhenCashAdvanced: false,
      applyMonths: [],
      sourceLabel: '信用卡取现',
    },
    createdAt: now,
    updatedAt: now,
  };

  const prePeriod: PrePeriod = {
    id: `${id}-pre`,
    ledgerId: id,
    startDate: start,
    endDate: firstPayDate,
    actualSpent: '0',
    sensitivityValues: ['0', '300', '500', '1000', '2000'],
    confirmedStatus: 'confirmed',
    notes: '',
    updatedAt: now,
  };

  const entries: Entry[] = [];
  if (input.reserveAmount && Number(input.reserveAmount) > 0) {
    entries.push({
      id: genId('entry'),
      ledgerId: id,
      code: 'reserve_main',
      kind: 'reserve',
      name: '应急备用金',
      source: '',
      isActive: true,
      confirmedStatus: 'confirmed',
      effectiveDate: start,
      endDate: null,
      notes: '',
      sortOrder: 10,
      payload: {
        amount: input.reserveAmount,
        checkFrom: start,
      },
      createdAt: now,
      updatedAt: now,
    });
  }

  const scenarios: Scenario[] = [
    {
      id: `${id}-sc-base`,
      ledgerId: id,
      name: '当前真实账本',
      description: '',
      isBaseline: true,
      overrides: {},
      createdAt: now,
      updatedAt: now,
    },
  ];

  return { ledger, prePeriod, entries, scenarios, history: [] };
}

/**
 * Aspirational, privacy-safe 5-year wealth-building showcase demo ledger.
 * Completely decoupled from Section 9 regression seed data so no personal details appear in UI demos.
 */
export function createDemoLedgerData(): StoredLedgerData {
  const id = genId('demo');
  const now = new Date().toISOString();
  const start = todayIso();
  const [sy, sm, sd] = start.split('-').map(Number);
  const paydayDay = 10;
  const currMonth = `${String(sy).padStart(4, '0')}-${String(sm).padStart(2, '0')}`;
  const firstMonth = sd < paydayDay ? currMonth : addMonths(currMonth, 1);
  const preEndDate = `${firstMonth}-${String(paydayDay).padStart(2, '0')}`;

  const ledger: Ledger = {
    id,
    userId: 'local-user',
    name: '5年资产跃迁（示例账本）',
    description: '薪资波动 + 养老金曲线 + 公积金缓冲 + 抉择与概率分支 + 车贷释放与阶梯定投全功能示范',
    startDate: start,
    birthDate: '1998-06-15',
    startingCash: '68000',
    paydayDay,
    horizonMonths: 60,
    cashAdvanceConfig: {
      enabled: false,
      dailyRate: '0.0005',
      interestDays: 30,
      repayDelayMonths: 2,
      repayDay: paydayDay,
      interestAppliesToWholeCardWhenCashAdvanced: false,
      applyMonths: [],
      sourceLabel: '信用卡周转',
    },
    liquidityPool: {
      killLineMode: 'auto_survival',
      housingFund: {
        enabled: false,
        withdrawableBalance: '28000',
        monthlyAccrual: '2400',
        cadence: 'quarterly',
      },
      liquidAssets: [],
      pauseDcaDuringShortfall: true,
    },
    retirementProfile: {
      retireAge: 42,
      pensionStartAge: 63,
      cnPaidYearsNow: 5,
      cnLocalAvgWage: '10500',
      cnContribIndex: '1.2',
    },
    dailyExpenses: [
      {
        id: `${id}-dx-1`,
        date: start,
        amount: '42',
        category: 'food',
        payMethod: 'cash',
        note: '工作日简餐',
        createdAt: now,
      },
      {
        id: `${id}-dx-2`,
        date: start,
        amount: '268',
        category: 'food',
        payMethod: 'credit_card',
        note: '周末朋友聚餐',
        createdAt: now,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  const prePeriod: PrePeriod = {
    id: `${id}-pre`,
    ledgerId: id,
    startDate: start,
    endDate: preEndDate,
    actualSpent: '1600',
    sensitivityValues: ['0', '1600', '3500'],
    confirmedStatus: 'confirmed',
    notes: '起算日至首个发薪日前的日常花销',
    updatedAt: now,
  };

  const mk = (
    idx: number,
    code: string,
    kind: Entry['kind'],
    name: string,
    payload: Entry['payload'],
    extra?: Partial<Entry>,
  ): Entry => ({
    id: `${id}-e-${idx}`,
    ledgerId: id,
    code,
    kind,
    name,
    source: extra?.source ?? '',
    isActive: true,
    confirmedStatus: extra?.confirmedStatus ?? 'confirmed',
    branchMode: extra?.branchMode,
    probability: extra?.probability ?? 100,
    altAmount: extra?.altAmount ?? null,
    effectiveDate: start,
    endDate: null,
    notes: extra?.notes ?? '',
    sortOrder: idx * 10,
    payload,
    createdAt: now,
    updatedAt: now,
  });

  const euroDeposit = `${addMonths(firstMonth, 5)}-15`;
  const euroFinal = `${addMonths(firstMonth, 7)}-10`;

  const entries: Entry[] = [
    mk(1, 'reserve_main', 'reserve', '应急备用金', {
      amount: '30000',
      checkFrom: start,
    }),
    mk(2, 'salary_pro', 'income', '税后月薪', {
      subKind: 'salary',
      amount: '22000',
      frequency: 'monthly',
      dayOfMonth: paydayDay,
      fluctuationPct: '5',
      amountStages: [
        { id: 'ds1', fromMonth: 1, toMonth: 24, mode: 'rate', rate: '8', period: 'annual', label: '成长加薪 +8%/年' },
        { id: 'ds2', fromMonth: 25, toMonth: null, mode: 'rate', rate: '5', period: 'annual', label: '稳健递增 +5%/年' },
      ],
    }),
    mk(
      3,
      'annual_bonus',
      'income',
      '年度绩效奖金',
      {
        subKind: 'bonus',
        amount: '45000',
        frequency: 'yearly',
        payMonth: 12,
        dayOfMonth: 25,
      },
      { probability: 75, confirmedStatus: 'assumed', notes: '按 75% 兑现概率模拟双分支' },
    ),
    mk(
      4,
      'side_consulting',
      'income',
      '季度专业顾问/副业回款',
      {
        subKind: 'other',
        amount: '12000',
        frequency: 'quarterly',
        payMonth: 3,
        dayOfMonth: 20,
      },
      { probability: 60, confirmedStatus: 'assumed', notes: '60% 概率触发的额外季度项目收入' },
    ),
    mk(5, 'rent_city', 'recurring', '品质公寓房租', {
      subKind: 'rent',
      amount: '4800',
      frequency: 'monthly',
      dayOfMonth: 12,
      amountStages: [
        { id: 'dr1', fromMonth: 1, toMonth: 24, mode: 'fixed', amount: '4800' },
        { id: 'dr2', fromMonth: 25, toMonth: null, mode: 'fixed', amount: '5200' },
      ],
    }),
    mk(6, 'living_quality', 'recurring', '餐饮、社交与通勤', {
      subKind: 'living',
      amount: '4200',
      lowTierAmount: '3600',
      highTierAmount: '4800',
      tierMode: 'low',
      frequency: 'monthly',
      dayOfMonth: 20,
    }),
    mk(7, 'ev_loan', 'liability', '新能源车免息分期', {
      monthly: '3200',
      remainingPeriods: 18,
      startMonth: firstMonth,
      dayOfMonth: 15,
    }),
    mk(8, 'studio_gear', 'liability', '办公设备免息分期', {
      monthly: '1200',
      remainingPeriods: 10,
      startMonth: firstMonth,
      dayOfMonth: 15,
    }),
    mk(9, 'annual_travel', 'recurring', '年度体检与保险', {
      subKind: 'other',
      amount: '8000',
      frequency: 'yearly',
      chargeMonth: 6,
      dayOfMonth: 15,
    }),
    mk(
      10,
      'europe_trip',
      'oneoff',
      '欧洲深度自由行计划',
      {
        subKind: 'other',
        amount: '28000',
        date: euroDeposit,
        canUseCreditCard: false,
        useCreditCard: false,
        refundable: false,
        milestones: [
          { id: 'dm1', date: euroDeposit, amount: '8000', label: '机酒预订' },
          { id: 'dm2', date: euroFinal, amount: '20000', label: '行程尾款' },
        ],
      },
      { branchMode: 'choice', confirmedStatus: 'assumed', notes: '做/不做抉择分支：对比出行与暂缓的影响' },
    ),
    mk(11, 'global_etf', 'investment', '核心宽基 + 纳指阶梯定投', {
      amount: '4000',
      frequency: 'monthly',
      dayOfMonth: 12,
      initialPrincipal: '80000',
      returnRate: '8',
      returnRatePeriod: 'annual',
      contributionStages: [
        { id: 'dc1', fromMonth: 1, toMonth: 18, mode: 'fixed', amount: '4000', label: '车贷期 ¥4000' },
        { id: 'dc2', fromMonth: 19, toMonth: null, mode: 'fixed', amount: '7000', label: '车贷结清加仓至 ¥7000' },
      ],
      returnStages: [
        { id: 'drt1', fromMonth: 1, toMonth: 36, rate: '8.5', period: 'annual' },
        { id: 'drt2', fromMonth: 37, toMonth: null, rate: '7', period: 'annual' },
      ],
      targetAmount: '550000',
      pauseWhenBelowReserve: true,
    }),
    mk(12, 'personal_pension', 'investment', '个人养老金账户', {
      assetCategory: 'pension',
      amount: '1000',
      frequency: 'monthly',
      dayOfMonth: 12,
      initialPrincipal: '24000',
      returnRate: '4.5',
      returnRatePeriod: 'annual',
      targetAmount: '150000',
      pauseWhenBelowReserve: true,
    }),
  ];

  const scenarios: Scenario[] = [
    {
      id: `${id}-sc-base`,
      ledgerId: id,
      name: '当前真实账本',
      description: '',
      isBaseline: true,
      overrides: {},
      createdAt: now,
      updatedAt: now,
    },
  ];

  return {
    ledger,
    prePeriod,
    entries,
    scenarios,
    history: [],
    checkIns: [],
  };
}

/** Instantiate one of the 4 curated consumer life templates cleanly into local storage */
export function createTemplateLedgerData(
  templateId: LifeTemplateMeta['id'],
): StoredLedgerData {
  const id = genId(`tpl_${templateId}`);
  const now = new Date().toISOString();
  const built = buildLifeTemplate(templateId, id, 'local-user');
  const scenarios: Scenario[] = [
    {
      id: `${id}-sc-base`,
      ledgerId: id,
      name: '当前真实账本',
      description: '',
      isBaseline: true,
      overrides: {},
      createdAt: now,
      updatedAt: now,
    },
  ];
  return {
    ledger: built.ledger,
    prePeriod: built.prePeriod,
    entries: built.entries,
    scenarios,
    history: [],
  };
}

/** Convert an imported ShareableLedgerBundle into a fresh StoredLedgerData with unique IDs */
export function bundleToStoredLedger(
  bundle: ShareableLedgerBundle,
  nameOverride?: string,
): StoredLedgerData {
  const now = new Date().toISOString();
  const id = genId('imp');
  const ledger: Ledger = {
    ...structuredClone(bundle.ledger),
    id,
    name: nameOverride || `${bundle.ledger.name}（导入）`,
    updatedAt: now,
  };
  const prePeriod: PrePeriod = {
    ...structuredClone(bundle.prePeriod),
    id: `${id}-pre`,
    ledgerId: id,
    updatedAt: now,
  };
  const entries: Entry[] = bundle.entries.map((e, idx) => ({
    ...structuredClone(e),
    id: genId(`e${idx}`),
    ledgerId: id,
    updatedAt: now,
  }));
  const baseScenarios =
    bundle.scenarios && bundle.scenarios.length > 0
      ? bundle.scenarios.map((s, idx) => ({
          ...structuredClone(s),
          id: `${id}-sc-${idx}`,
          ledgerId: id,
        }))
      : [
          {
            id: `${id}-sc-base`,
            ledgerId: id,
            name: '当前真实账本',
            description: '',
            isBaseline: true,
            overrides: {},
            createdAt: now,
            updatedAt: now,
          },
        ];

  return { ledger, prePeriod, entries, scenarios: baseScenarios, history: [] };
}

/** Run complete synchronous in-browser calculation + probability branch report + diff vs previous snapshot */
export function computeLocalWorkspaceRun(
  data: StoredLedgerData,
  activeScenario: Scenario | null,
  triggerNote = '更新数据',
  prevRun?: FullRunResponse | null,
): {
  runData: FullRunResponse;
  probabilityReport: ProbabilityBranchReport;
} {
  const runId = genId('snap');
  const calc = calculateCashflow(data.ledger, data.prePeriod, data.entries, {
    scenario: activeScenario,
    runId,
  });

  const changeSummary =
    prevRun && prevRun.run.paramsHash !== calc.paramsHash
      ? computeChangeSummary(
          prevRun.run.id,
          prevRun.run.createdAt,
          prevRun.run.summary,
          prevRun.monthlyViews,
          calc.summary,
          calc.monthlyViews,
        )
      : null;

  const run: RunRecord = {
    id: runId,
    ledgerId: data.ledger.id,
    scenarioId: activeScenario?.id ?? null,
    triggeredBy: 'local',
    triggerNote,
    paramsHash: calc.paramsHash,
    identityPassed: calc.identityCheck.passed,
    summary: calc.summary,
    identityCheck: calc.identityCheck,
    changeSummary,
    createdAt: new Date().toISOString(),
  };

  const runData: FullRunResponse = {
    run,
    columns: calc.columns,
    events: calc.events,
    monthlyViews: calc.monthlyViews,
    fromCache: false,
  };

  const probabilityReport = calculateProbabilityBranches(
    data.ledger,
    data.prePeriod,
    data.entries,
    { scenario: activeScenario, baseCalc: calc },
  );

  return { runData, probabilityReport };
}

export function appendHistory(
  data: StoredLedgerData,
  run: RunRecord,
): LocalHistorySnapshot[] {
  const existingLatest = data.history[0];
  if (existingLatest && existingLatest.run.paramsHash === run.paramsHash) {
    return data.history;
  }
  const snap: LocalHistorySnapshot = {
    run,
    snapshot: {
      ledger: structuredClone(data.ledger),
      prePeriod: structuredClone(data.prePeriod),
      entries: structuredClone(data.entries),
    },
  };
  return [snap, ...data.history].slice(0, MAX_HISTORY_PER_LEDGER);
}

export function getEffectiveState(
  data: StoredLedgerData,
  activeScenario: Scenario | null,
) {
  if (!activeScenario) {
    return {
      ledger: data.ledger,
      prePeriod: data.prePeriod,
      entries: data.entries,
      overriddenEntryCodes: new Set<string>(),
      addedEntryIds: new Set<string>(),
      prePeriodOverridden: false,
      ledgerOverridden: false,
    };
  }
  const merged = applyScenarioOverrides(
    data.ledger,
    data.prePeriod,
    data.entries,
    activeScenario.overrides,
  );
  const overriddenEntryCodes = new Set<string>();
  for (const ov of activeScenario.overrides.entryOverrides ?? []) {
    if (ov.entryCode) overriddenEntryCodes.add(ov.entryCode);
    if (ov.entryId) {
      const found = data.entries.find((e) => e.id === ov.entryId);
      if (found) overriddenEntryCodes.add(found.code);
    }
  }
  const addedEntryIds = new Set<string>(
    (activeScenario.overrides.addedEntries ?? []).map(
      (a, idx) => a.id || `scenario-added-${idx}-${a.code}`,
    ),
  );
  const prePeriodOverridden = Boolean(
    activeScenario.overrides.prePeriodOverrides &&
      Object.keys(activeScenario.overrides.prePeriodOverrides).length > 0,
  );
  const ledgerOverridden = Boolean(
    activeScenario.overrides.ledgerOverrides &&
      Object.keys(activeScenario.overrides.ledgerOverrides).length > 0,
  );
  return {
    ...merged,
    overriddenEntryCodes,
    addedEntryIds,
    prePeriodOverridden,
    ledgerOverridden,
  };
}
