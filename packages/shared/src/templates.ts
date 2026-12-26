import { addDays, addMonths, formatIsoDate } from './engine.js';
import type { Entry, Ledger, PrePeriod } from './types.js';

export interface LifeTemplateMeta {
  id: 'cashflow_cliff' | 'fire_dca' | 'family_mortgage' | 'freelance_buffer';
  title: string;
  subtitle: string;
  horizonLabel: string;
  horizonMonths: number;
  tags: string[];
  accent: 'teal' | 'violet' | 'amber' | 'sky';
}

export const LIFE_TEMPLATES: LifeTemplateMeta[] = [
  {
    id: 'cashflow_cliff',
    title: '职场现金流避坑',
    subtitle: '工资 + 年终奖概率 + 多笔分期拐点 + 信用账期，一眼看清哪天资金最紧',
    horizonLabel: '2 年 · 24 个月',
    horizonMonths: 24,
    tags: ['分期释放拐点', '年终奖概率', '底线预警'],
    accent: 'teal',
  },
  {
    id: 'fire_dca',
    title: '阶梯定投 & FIRE 规划',
    subtitle: '20 年职业收入曲线 + 阶梯加仓定投 + 市场回撤模拟 + 后期 4% 提取回流',
    horizonLabel: '20 年 · 240 个月',
    horizonMonths: 240,
    tags: ['阶梯定投', '4% 提取回流', '回撤压测'],
    accent: 'violet',
  },
  {
    id: 'family_mortgage',
    title: '家庭房贷 & 育儿长周期',
    subtitle: '15 年双薪家庭 + 房贷第 5 年提前还本 + 育儿分阶段开支 + 换车分期付款',
    horizonLabel: '15 年 · 180 个月',
    horizonMonths: 180,
    tags: ['提前还本', '育儿阶梯开支', '分笔购车'],
    accent: 'amber',
  },
  {
    id: 'freelance_buffer',
    title: '自由职业防断流储备',
    subtitle: '底薪顾问费 + 季度大单概率分支 + 年度社保商保 + 缺口自动暂停定投',
    horizonLabel: '3 年 · 36 个月',
    horizonMonths: 36,
    tags: ['季度大单概率', '6个月安全垫', '缺口停投'],
    accent: 'sky',
  },
];

function nextPaydayStart(today: Date, paydayDay: number): { startDate: string; preEndDate: string; firstMonth: string } {
  const y = today.getFullYear();
  const m = today.getMonth() + 1;
  const d = today.getDate();
  const startDate = formatIsoDate(y, m, d);
  const currMonth = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}`;
  const firstMonth = d < paydayDay ? currMonth : addMonths(currMonth, 1);
  const preEndDate = `${firstMonth}-${String(paydayDay).padStart(2, '0')}`;
  return { startDate, preEndDate, firstMonth };
}

export function buildLifeTemplate(
  templateId: LifeTemplateMeta['id'],
  ledgerId: string,
  userId = 'local-user',
  baseDate = new Date(),
): { ledger: Ledger; prePeriod: PrePeriod; entries: Entry[] } {
  const now = baseDate.toISOString();
  const paydayDay = 10;
  const { startDate, preEndDate, firstMonth } = nextPaydayStart(baseDate, paydayDay);
  const mkEntry = (
    idx: number,
    code: string,
    kind: Entry['kind'],
    name: string,
    payload: Entry['payload'],
    extra?: Partial<Entry>,
  ): Entry => ({
    id: `${ledgerId}-e-${idx}`,
    ledgerId,
    code,
    kind,
    name,
    source: extra?.source ?? '',
    isActive: true,
    confirmedStatus: extra?.confirmedStatus ?? 'confirmed',
    probability: extra?.probability ?? 100,
    altAmount: extra?.altAmount ?? null,
    effectiveDate: extra?.effectiveDate ?? startDate,
    endDate: extra?.endDate ?? null,
    notes: extra?.notes ?? '',
    sortOrder: idx * 10,
    payload,
    createdAt: now,
    updatedAt: now,
  });

  if (templateId === 'cashflow_cliff') {
    const ledger: Ledger = {
      id: ledgerId,
      userId,
      name: '职场现金流避坑（2年）',
      description: '工资、分期释放拐点与大额账期时点推演',
      startDate,
      startingCash: '12000',
      paydayDay,
      horizonMonths: 24,
      cashAdvanceConfig: {
        enabled: false,
        dailyRate: '0.0005',
        interestDays: 30,
        repayDelayMonths: 2,
        repayDay: paydayDay,
        interestAppliesToWholeCardWhenCashAdvanced: false,
        applyMonths: [],
        sourceLabel: '信用卡应急周转',
      },
      createdAt: now,
      updatedAt: now,
    };
    const prePeriod: PrePeriod = {
      id: `${ledgerId}-pre`,
      ledgerId,
      startDate,
      endDate: preEndDate,
      actualSpent: '1200',
      sensitivityValues: ['0', '1200', '2500'],
      confirmedStatus: 'confirmed',
      notes: '起算日至首个发薪日前日常花销',
      updatedAt: now,
    };
    const entries: Entry[] = [
      mkEntry(1, 'reserve_main', 'reserve', '应急备用金', {
        amount: '6000',
        checkFrom: startDate,
      }),
      mkEntry(2, 'salary', 'income', '税后月薪', {
        subKind: 'salary',
        amount: '15000',
        frequency: 'monthly',
        dayOfMonth: paydayDay,
        amountStages: [
          { id: 's1', fromMonth: 1, toMonth: 12, mode: 'fixed', amount: '15000', label: '当前薪资' },
          { id: 's2', fromMonth: 13, toMonth: null, mode: 'fixed', amount: '16200', label: '次年调薪' },
        ],
      }),
      mkEntry(
        3,
        'year_end_bonus',
        'income',
        '年终奖',
        {
          subKind: 'bonus',
          amount: '24000',
          frequency: 'yearly',
          payMonth: 12,
          dayOfMonth: 25,
        },
        { probability: 75, confirmedStatus: 'assumed', notes: '按 75% 兑现概率模拟分支' },
      ),
      mkEntry(4, 'rent', 'recurring', '房租', {
        subKind: 'rent',
        amount: '3600',
        frequency: 'monthly',
        dayOfMonth: 12,
        amountStages: [
          { id: 'r1', fromMonth: 1, toMonth: 12, mode: 'fixed', amount: '3600', label: '首年租约' },
          { id: 'r2', fromMonth: 13, toMonth: null, mode: 'fixed', amount: '3800', label: '续约微调' },
        ],
      }),
      mkEntry(5, 'living', 'recurring', '日常餐饮与通勤', {
        subKind: 'living',
        amount: '3200',
        frequency: 'monthly',
        dayOfMonth: 20,
      }),
      mkEntry(6, 'inst_laptop', 'liability', '数码分期', {
        monthly: '1450',
        remainingPeriods: 8,
        startMonth: firstMonth,
        dayOfMonth: 15,
      }),
      mkEntry(7, 'inst_edu', 'liability', '课程/设备分期', {
        monthly: '2200',
        remainingPeriods: 14,
        startMonth: firstMonth,
        dayOfMonth: 15,
      }),
      mkEntry(8, 'annual_trip', 'recurring', '年度旅行与体检', {
        subKind: 'other',
        amount: '6000',
        frequency: 'yearly',
        chargeMonth: 10,
        dayOfMonth: 1,
      }),
      mkEntry(9, 'spring_trip', 'oneoff', '春节大额开销', {
        subKind: 'red_envelope',
        amount: '8000',
        date: `${addMonths(firstMonth, 1)}-05`,
        canUseCreditCard: false,
        useCreditCard: false,
        refundable: false,
      }),
      mkEntry(10, 'dca_etf', 'investment', '宽基指数定投', {
        amount: '2000',
        frequency: 'monthly',
        dayOfMonth: 12,
        initialPrincipal: '15000',
        returnRate: '7',
        returnRatePeriod: 'annual',
        targetAmount: '100000',
        pauseWhenBelowReserve: true,
      }),
    ];
    return { ledger, prePeriod, entries };
  }

  if (templateId === 'fire_dca') {
    const ledger: Ledger = {
      id: ledgerId,
      userId,
      name: '阶梯定投 & FIRE 规划（20年）',
      description: '20 年收入增长、阶梯定投、市场回撤测试与后期 4% 提取回流',
      startDate,
      startingCash: '50000',
      paydayDay,
      horizonMonths: 240,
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
      createdAt: now,
      updatedAt: now,
    };
    const prePeriod: PrePeriod = {
      id: `${ledgerId}-pre`,
      ledgerId,
      startDate,
      endDate: preEndDate,
      actualSpent: '1500',
      sensitivityValues: ['0', '1500', '3000'],
      confirmedStatus: 'confirmed',
      notes: '过渡期花费',
      updatedAt: now,
    };
    const withdrawMonth = addMonths(firstMonth, 180); // Year 16 start
    const crashMonth = addMonths(firstMonth, 72); // Year 7 market shock
    const entries: Entry[] = [
      mkEntry(1, 'reserve_main', 'reserve', '应急备用金', {
        amount: '30000',
        checkFrom: startDate,
      }),
      mkEntry(2, 'salary', 'income', '主业税后收入', {
        subKind: 'salary',
        amount: '18000',
        frequency: 'monthly',
        dayOfMonth: paydayDay,
        amountStages: [
          { id: 'inc1', fromMonth: 1, toMonth: 96, mode: 'rate', rate: '8', period: 'annual', label: '上升期 +8%/年' },
          { id: 'inc2', fromMonth: 97, toMonth: 180, mode: 'rate', rate: '2', period: 'annual', label: '稳态期 +2%/年' },
          { id: 'inc3', fromMonth: 181, toMonth: null, mode: 'fixed', amount: '0', label: '第16年起 FIRE 离职' },
        ],
      }),
      mkEntry(
        3,
        'bonus_yr',
        'income',
        '年度绩效奖金',
        {
          subKind: 'bonus',
          amount: '30000',
          frequency: 'yearly',
          payMonth: 12,
          dayOfMonth: 20,
          endMonth: addMonths(firstMonth, 179),
        },
        { probability: 80, confirmedStatus: 'assumed' },
      ),
      mkEntry(4, 'rent_inf', 'recurring', '居住与房租', {
        subKind: 'rent',
        amount: '4200',
        frequency: 'monthly',
        dayOfMonth: 12,
        adjustWithInflation: true,
        inflationRateAnnual: '2.5',
      }),
      mkEntry(5, 'living_inf', 'recurring', '日常生活开支', {
        subKind: 'living',
        amount: '3800',
        frequency: 'monthly',
        dayOfMonth: 18,
        adjustWithInflation: true,
        inflationRateAnnual: '2.5',
      }),
      mkEntry(6, 'fire_index', 'investment', '核心宽基指数定投', {
        amount: '4000',
        frequency: 'monthly',
        dayOfMonth: 15,
        initialPrincipal: '80000',
        returnRate: '7.5',
        returnRatePeriod: 'annual',
        contributionStages: [
          { id: 'c1', fromMonth: 1, toMonth: 36, mode: 'fixed', amount: '4000', label: '起步期 ¥4000' },
          { id: 'c2', fromMonth: 37, toMonth: 120, mode: 'fixed', amount: '7000', label: '加速期 ¥7000' },
          { id: 'c3', fromMonth: 121, toMonth: 180, mode: 'fixed', amount: '9500', label: '冲刺期 ¥9500' },
        ],
        returnStages: [
          { id: 'ret1', fromMonth: 1, toMonth: 120, rate: '8', period: 'annual', label: '成长期 +8%/年' },
          { id: 'ret2', fromMonth: 121, toMonth: 180, rate: '6.5', period: 'annual', label: '平衡期 +6.5%/年' },
          { id: 'ret3', fromMonth: 181, toMonth: null, rate: '5', period: 'annual', label: '稳健提取期 +5%/年' },
        ],
        oneoffEvents: [
          { id: 'shk1', month: crashMonth, kind: 'shock', shockPct: '-20', label: '模拟熊市回撤 -20%' },
        ],
        targetAmount: '2000000',
        pauseWhenBelowReserve: true,
        withdrawalMode: 'annual_pct',
        withdrawalStartMonth: withdrawMonth,
        withdrawalRateAnnual: '4',
      }),
    ];
    return { ledger, prePeriod, entries };
  }

  if (templateId === 'family_mortgage') {
    const ledger: Ledger = {
      id: ledgerId,
      userId,
      name: '家庭房贷 & 育儿规划（15年）',
      description: '双职工家庭、房贷提前还本、育儿分阶段开支与大额购车规划',
      startDate,
      startingCash: '120000',
      paydayDay,
      horizonMonths: 180,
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
      createdAt: now,
      updatedAt: now,
    };
    const prePeriod: PrePeriod = {
      id: `${ledgerId}-pre`,
      ledgerId,
      startDate,
      endDate: preEndDate,
      actualSpent: '2500',
      sensitivityValues: ['0', '2500', '5000'],
      confirmedStatus: 'confirmed',
      notes: '过渡期家庭开支',
      updatedAt: now,
    };
    const prepayMonth = addMonths(firstMonth, 48); // Year 5
    const carDeposit = `${addMonths(firstMonth, 18)}-10`;
    const carFinal = `${addMonths(firstMonth, 20)}-15`;
    const entries: Entry[] = [
      mkEntry(1, 'reserve_main', 'reserve', '家庭应急备用金', {
        amount: '50000',
        checkFrom: startDate,
      }),
      mkEntry(2, 'dual_income', 'income', '家庭月度净收入', {
        subKind: 'salary',
        amount: '28000',
        frequency: 'monthly',
        dayOfMonth: paydayDay,
        amountStages: [
          { id: 'fi1', fromMonth: 1, toMonth: 120, mode: 'rate', rate: '4', period: 'annual', label: '稳步增长 +4%/年' },
          { id: 'fi2', fromMonth: 121, toMonth: null, mode: 'rate', rate: '0', period: 'annual', label: '后5年平稳' },
        ],
      }),
      mkEntry(3, 'mortgage', 'liability', '家庭房贷月供', {
        monthly: '8600',
        remainingPeriods: 180,
        startMonth: firstMonth,
        dayOfMonth: 15,
        prepayments: [
          { id: 'prep1', month: prepayMonth, amount: '200000', mode: 'shorten_term', label: '第5年提前还本' },
        ],
      }),
      mkEntry(4, 'childcare', 'recurring', '育儿与教育开支', {
        subKind: 'other',
        amount: '4000',
        frequency: 'monthly',
        dayOfMonth: 18,
        amountStages: [
          { id: 'ch1', fromMonth: 1, toMonth: 36, mode: 'fixed', amount: '4000', label: '0–3岁托育奶粉' },
          { id: 'ch2', fromMonth: 37, toMonth: 72, mode: 'fixed', amount: '2800', label: '幼儿园阶段' },
          { id: 'ch3', fromMonth: 73, toMonth: null, mode: 'fixed', amount: '2000', label: '小学兴趣与学杂' },
        ],
      }),
      mkEntry(5, 'family_living', 'recurring', '家庭日常开销', {
        subKind: 'living',
        amount: '5500',
        frequency: 'monthly',
        dayOfMonth: 20,
        adjustWithInflation: true,
        inflationRateAnnual: '2.5',
      }),
      mkEntry(6, 'annual_ins', 'recurring', '年度车险、商保与物业', {
        subKind: 'other',
        amount: '12000',
        frequency: 'yearly',
        chargeMonth: 3,
        dayOfMonth: 15,
      }),
      mkEntry(7, 'car_plan', 'oneoff', '家庭换车计划', {
        subKind: 'other',
        amount: '150000',
        date: carDeposit,
        canUseCreditCard: false,
        useCreditCard: false,
        refundable: false,
        milestones: [
          { id: 'm1', date: carDeposit, amount: '30000', label: '购车定金' },
          { id: 'm2', date: carFinal, amount: '120000', label: '提车尾款' },
        ],
      }),
      mkEntry(8, 'edu_fund', 'investment', '子女教育定投基金', {
        amount: '2000',
        frequency: 'monthly',
        dayOfMonth: 16,
        initialPrincipal: '20000',
        returnRate: '6',
        returnRatePeriod: 'annual',
        targetAmount: '500000',
        pauseWhenBelowReserve: true,
      }),
    ];
    return { ledger, prePeriod, entries };
  }

  // freelance_buffer
  const ledger: Ledger = {
    id: ledgerId,
    userId,
    name: '自由职业防断流储备（3年）',
    description: '基础顾问费 + 季度大单概率波动 + 6 个月安全底线',
    startDate,
    startingCash: '75000',
    paydayDay: 5,
    horizonMonths: 36,
    cashAdvanceConfig: {
      enabled: false,
      dailyRate: '0.0005',
      interestDays: 30,
      repayDelayMonths: 2,
      repayDay: 5,
      interestAppliesToWholeCardWhenCashAdvanced: false,
      applyMonths: [],
      sourceLabel: '信用卡周转',
    },
    createdAt: now,
    updatedAt: now,
  };
  const prePeriod: PrePeriod = {
    id: `${ledgerId}-pre`,
    ledgerId,
    startDate,
    endDate: preEndDate,
    actualSpent: '1000',
    sensitivityValues: ['0', '1000', '2500'],
    confirmedStatus: 'confirmed',
    notes: '过渡期开支',
    updatedAt: now,
  };
  const entries: Entry[] = [
    mkEntry(1, 'reserve_main', 'reserve', '6个月生存安全垫', {
      amount: '48000',
      checkFrom: startDate,
    }),
    mkEntry(2, 'retainer', 'income', '长期客户月度顾问费', {
      subKind: 'salary',
      amount: '9500',
      frequency: 'monthly',
      dayOfMonth: 5,
    }),
    mkEntry(
      3,
      'q_project',
      'income',
      '季度项目大单回款',
      {
        subKind: 'bonus',
        amount: '28000',
        frequency: 'quarterly',
        payMonth: 3,
        dayOfMonth: 25,
      },
      { probability: 70, altAmount: '8000', confirmedStatus: 'assumed', notes: '旺季大单 70% 概率，淡季保底 ¥8,000' },
    ),
    mkEntry(4, 'studio_rent', 'recurring', '房租与工作室', {
      subKind: 'rent',
      amount: '4200',
      frequency: 'monthly',
      dayOfMonth: 8,
    }),
    mkEntry(5, 'living_self', 'recurring', '生活费与订阅工具', {
      subKind: 'living',
      amount: '3600',
      frequency: 'monthly',
      dayOfMonth: 15,
    }),
    mkEntry(6, 'annual_social', 'recurring', '年度商业保险与税务预留', {
      subKind: 'other',
      amount: '9600',
      frequency: 'yearly',
      chargeMonth: 6,
      dayOfMonth: 15,
    }),
    mkEntry(7, 'safe_dca', 'investment', '稳健债基/指数定投', {
      amount: '3000',
      frequency: 'monthly',
      dayOfMonth: 26,
      initialPrincipal: '30000',
      returnRate: '5.5',
      returnRatePeriod: 'annual',
      targetAmount: '200000',
      pauseWhenBelowReserve: true,
    }),
  ];
  return { ledger, prePeriod, entries };
}

export { addDays };
