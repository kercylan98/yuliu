import type { RetirementOutcomeStatus } from '@yuliu/shared';
import type { PosterAspect, PosterPrivacyMode } from './fateCopy.js';
import type { LangMode } from './preferences.js';

export interface RetirementLocalePack {
  badge: string;
  title: string;
  subtitle: string;
  tabs: {
    forecast: string;
    plan: string;
    poster: string;
  };
  ageUnit: string;
  yearsUnit: string;
  perMonth: string;
  fields: {
    currentAge: string;
    retireAge: string;
    pensionStartAge: string;
    lifeExpectancy: string;
    currentAssets: string;
    monthlySavings: string;
    targetMonthlyToday: string;
    preReturn: string;
    postReturn: string;
    inflation: string;
    advancedToggle: string;
    pensionModeLabel: string;
    pensionModeCn: string;
    pensionModeDirect: string;
    directPensionLabel: string;
    cnAvgWage: string;
    cnIndex: string;
    cnPaidYears: string;
    cnMinYears: string;
    cnPersonalAcc: string;
    cnMonthlyPersonal: string;
    cnSelfPayToggle: string;
    cnSelfPayMonthly: string;
    bridgeSideIncome: string;
    healthcareToggle: string;
    bearShockToggle: string;
    volatilityLabel: string;
    seededFromLedger: string;
  };
  bridgeBanner: {
    hasGap: (retireAge: number, claimAge: number, gap: number) => string;
    noGap: (retireAge: number) => string;
    minYearsWarn: (paid: number, min: number) => string;
    selfPayNote: (years: number) => string;
  };
  kpis: {
    sustainableTitle: (retireAge: number) => string;
    sustainableTodaySub: (nominal: string) => string;
    statutorySub: (claimAge: number, amt: string) => string;
    fateTitle: string;
    mcTitle: (lifeAge: number) => string;
    mcSub: (p10: string) => string;
    earliestTitle: string;
    earliestReady: string;
    earliestBeyond: string;
    earliestDelay: (years: number) => string;
    earliestAhead: (years: number) => string;
  };
  statusLabels: Record<
    RetirementOutcomeStatus,
    { badge: string; headline: (retireAge: number, lifeAge: number, depAge: number | null) => string; desc: string }
  >;
  chart: {
    title: string;
    todayMoneyTag: string;
    nominalMoneyTag: string;
    retireMarker: (age: number) => string;
    claimMarker: (age: number) => string;
    phaseAccum: string;
    phaseBridge: string;
    phasePension: string;
    tooltipAssets: string;
    tooltipGain: string;
    tooltipPension: string;
    tooltipSide: string;
    tooltipExpense: string;
    tooltipNet: string;
    legendBase: string;
    legendBand: string;
  };
  reverse: {
    targetHeroTitle: string;
    targetHeroSub: string;
    fireNumberLabel: (retireAge: number) => string;
    projectedLabel: (retireAge: number) => string;
    gapLabel: string;
    surplusLabel: string;
    onTrackBanner: (retireAge: number) => string;
    leverATitle: string;
    leverADesc: (req: string, extra: string, retireAge: number) => string;
    leverAZeroYears: string;
    leverBTitle: string;
    leverBDesc: (age: number, delta: number) => string;
    leverBBeyond: string;
    leverCTitle: string;
    leverCDesc: (side: string, savedFire: string, gapYears: number) => string;
    leverCNoGap: string;
    leverDTitle: string;
    leverDDesc: (apr: string | null, safeSpend: string, retireAge: number) => string;
    applyLeverBtn: string;
    applyToLedgerBtn: string;
    applyToLedgerSub: string;
    openWorkbenchBtn: string;
  };
  poster: {
    privacyLabels: Record<PosterPrivacyMode, string>;
    aspectLabels: Record<PosterAspect, string>;
    downloadBtn: string;
    savedBtn: string;
    copyLinkBtn: string;
    copiedLinkBtn: string;
    longPressHint: string;
    qrTitle: string;
    qrSub: string;
    footSlogan: string;
    tileRetireAge: string;
    tileBridgeGap: string;
    tileSurvivalRate: string;
    tileSustainableAge: string;
    tileEarliestAge: string;
    curveTitle: string;
    maskedBadge: string;
  };
}

const PACKS: Record<LangMode, RetirementLocalePack> = {
  'zh-CN': {
    badge: '早退与退休金规划',
    title: '任意岁数退休能领多少？停工后资产怎么走？',
    subtitle: '支持 30–65 岁任意停工年龄 · 算清法定领养老金空窗期 · 四杠杆目标反推',
    tabs: {
      forecast: '推演与维持曲线',
      plan: '目标反推规划',
      poster: '早退命运签海报',
    },
    ageUnit: '岁',
    yearsUnit: '年',
    perMonth: '/月',
    fields: {
      currentAge: '当前年龄',
      retireAge: '计划停工退休年龄',
      pensionStartAge: '法定领养老金年龄',
      lifeExpectancy: '规划维持至',
      currentAssets: '当前可投资总资产',
      monthlySavings: '工作期每月净攒/定投',
      targetMonthlyToday: '理想月退休金（今日购买力）',
      preReturn: '停工前预期年化 %',
      postReturn: '停工后稳健年化 %',
      inflation: '长期年通胀 %',
      advancedToggle: '养老金公式、社保空窗与极端压测参数',
      pensionModeLabel: '法定养老金估算方式',
      pensionModeCn: '中国职工社保公式',
      pensionModeDirect: '直接输入预估养老金',
      directPensionLabel: '法定起领后月养老金（今日购买力）',
      cnAvgWage: '当地社平工资',
      cnIndex: '平均缴费指数',
      cnPaidYears: '已缴费年限',
      cnMinYears: '最低缴费年限',
      cnPersonalAcc: '当前个人账户余额',
      cnMonthlyPersonal: '月入个人账户（约8%）',
      cnSelfPayToggle: '停工后空窗期自费续缴至最低年限',
      cnSelfPayMonthly: '自费续缴月成本（今日）',
      bridgeSideIncome: '空窗期轻副业月收入（今日购买力）',
      healthcareToggle: '65岁+15% / 75岁+30% 医疗养老阶梯',
      bearShockToggle: '压测：停工首年遇 -25% 熊市回撤',
      volatilityLabel: '蒙特卡洛年波动率 %',
      seededFromLedger: '已自动带入当前账本资产与收支',
    },
    bridgeBanner: {
      hasGap: (r, c, g) =>
        `早退空窗桥接期：${r} 岁停工 → ${c} 岁领养老金，中间有 ${g} 年需完全靠自有资产与副业硬扛`,
      noGap: (r) => `${r} 岁停工即同步衔接法定养老金，无无薪空窗桥接期`,
      minYearsWarn: (p, m) =>
        `注意：按此停工方案累计仅缴社保 ${p} 年，低于最低 ${m} 年门槛，法定月养老金按 ¥0 计（可开启下方空窗自费续缴）`,
      selfPayNote: (y) => `含空窗期自费续缴 ${y} 年以达最低领取年限`,
    },
    kpis: {
      sustainableTitle: (r) => `${r} 岁起每月最高可领（今日购买力）`,
      sustainableTodaySub: (nom) => `停工当年名义约 ${nom}/月`,
      statutorySub: (c, amt) => `${c} 岁起法定养老金约 ${amt}/月`,
      fateTitle: '停工后资产维持状态',
      mcTitle: (l) => `撑至 ${l} 岁波动胜率`,
      mcSub: (p10) => `悲观 P10 期末余 ${p10}`,
      earliestTitle: '按现状最早安全退休',
      earliestReady: '已达标 · 可提前退',
      earliestBeyond: '75 岁内暂未达标',
      earliestDelay: (y) => `比目标晚 ${y} 年`,
      earliestAhead: (y) => `可提前 ${y} 年退休`,
    },
    statusLabels: {
      perpetual_growth: {
        badge: '永续增长型 · 真 FIRE',
        headline: (r) => `${r} 岁退休通关！停工后资产依然净增长`,
        desc: '停工后投资被动收益与养老金足以覆盖开销，资产随时间越滚越厚。',
      },
      soft_landing: {
        badge: '稳健着陆型 · 不断流',
        headline: (r, l) => `${r} 岁可安全退场，稳稳维持至 ${l} 岁`,
        desc: '空窗期缓慢消耗自有资产，法定养老金接棒后压力骤降，全程零穿底。',
      },
      depletes_early: {
        badge: '早退暗礁 · 中途穿底',
        headline: (r, _l, d) => `若 ${r} 岁按目标停工，资产将在 ${d ?? r} 岁耗尽`,
        desc: '无养老金空窗期拉长了资产消耗，可通过下方「目标反推」找到无痛解法。',
      },
    },
    chart: {
      title: '全生命周期资产与维持轨迹',
      todayMoneyTag: '按今日购买力（已扣通胀）',
      nominalMoneyTag: '名义账面金额',
      retireMarker: (a) => `停工 ${a}岁`,
      claimMarker: (a) => `领养老金 ${a}岁`,
      phaseAccum: '工作积累期',
      phaseBridge: '早退空窗桥接期',
      phasePension: '法定养老金领取期',
      tooltipAssets: '年末资产',
      tooltipGain: '当年投资净收益',
      tooltipPension: '法定养老金进账',
      tooltipSide: '空窗轻副业收入',
      tooltipExpense: '当年生活与医疗支出',
      tooltipNet: '资产净变化',
      legendBase: '基准资产轨迹',
      legendBand: '500次 P10–P90 波动带',
    },
    reverse: {
      targetHeroTitle: '我希望未来退休金达到多少？（今日购买力）',
      targetHeroSub: '拖动目标，系统实时反推启动资金缺口与 4 条独立破局杠杆',
      fireNumberLabel: (r) => `${r} 岁退休所需启动资金`,
      projectedLabel: (r) => `按现状 ${r} 岁预计拥有`,
      gapLabel: '当前资金缺口',
      surplusLabel: '已超额盈余',
      onTrackBanner: (r) => `按当前节奏，你已在 ${r} 岁达成该目标退休金，全程不断流！`,
      leverATitle: '杠杆 A · 每月定投/攒钱反推',
      leverADesc: (req, extra, r) => `若坚持 ${r} 岁退休，现在起每月需攒 ${req}（较当前多攒 ${extra}/月）`,
      leverAZeroYears: '已到目标退休年龄，需通过其他杠杆调整',
      leverBTitle: '杠杆 B · 最早安全退休年龄',
      leverBDesc: (age, delta) =>
        delta > 0
          ? `不改现有攒钱与花销，把退休年龄延后至 ${age} 岁（+${delta} 年）即可无缺口达成`
          : `按当前节奏，你最早 ${age} 岁即可安全退休`,
      leverBBeyond: '按当前储蓄率在 75 岁前暂难覆盖目标，建议同步调高储蓄或降低目标档位',
      leverCTitle: '杠杆 C · 空窗轻副业桥接（Barista FIRE）',
      leverCDesc: (side, savedFire, gap) =>
        `照常退出内卷主业！在 ${gap} 年空窗期每月赚 ${side} 轻松收入即可闭环，启动资金门槛直降 ${savedFire}`,
      leverCNoGap: '当前退休年龄已无缝衔接法定养老金，无空窗桥接期',
      leverDTitle: '杠杆 D · 收益与支出灵敏度',
      leverDDesc: (apr, safeSpend, r) =>
        apr
          ? `若保持其他条件不变，组合需达到 ${apr}% 名义年化；或 ${r} 岁起将月支出定在 ${safeSpend}（今日购买力）`
          : `仅靠提收益难以在合理风险内补齐缺口；不改储蓄时 ${r} 岁起可安全月领 ${safeSpend}`,
      applyLeverBtn: '按此方案试算',
      applyToLedgerBtn: '一键将定投 & 退休提取计划写入当前账本',
      applyToLedgerSub: '自动在账本中创建含「工作期定投 + 停工后按月提取回流」的真实资产条目',
      openWorkbenchBtn: '进入预流完整账本 · 精确规划每一天',
    },
    poster: {
      privacyLabels: { zero_money: '零金额脱敏', fuzzy_tier: '量级模糊', full_amount: '完整实数' },
      aspectLabels: { portrait: '9:16 竖版海报', square: '1:1 群聊方图' },
      downloadBtn: '保存退休命运签 PNG',
      savedBtn: '已保存海报',
      copyLinkBtn: '复制退休快测链接',
      copiedLinkBtn: '已复制，发给朋友测',
      longPressHint: '手机端也可直接长按上方海报保存到相册',
      qrTitle: '扫码测你几岁能体面退休',
      qrSub: '早退空窗期 · 资产维持岁数 · 四杠杆规划',
      footSlogan: '预流 · 不画大饼，算清你停工后每一年的真实底气',
      tileRetireAge: '计划停工年龄',
      tileBridgeGap: '无养老金空窗',
      tileSurvivalRate: '90岁存活胜率',
      tileSustainableAge: '资产可维持至',
      tileEarliestAge: '最早安全退休',
      curveTitle: '停工前后全生命周期资产轨迹',
      maskedBadge: '隐私脱敏 · 隐藏具体金额',
    },
  },

  'zh-TW': {
    badge: '早退與退休金規劃',
    title: '任意歲數退休能領多少？停工後資產怎麼走？',
    subtitle: '支援 30–65 歲任意停工年齡 · 算清法定領退休金空窗期 · 四槓桿目標反推',
    tabs: {
      forecast: '推演與維持曲線',
      plan: '目標反推規劃',
      poster: '早退命運籤海報',
    },
    ageUnit: '歲',
    yearsUnit: '年',
    perMonth: '/月',
    fields: {
      currentAge: '目前年齡',
      retireAge: '計畫停工退休年齡',
      pensionStartAge: '法定領退休金年齡',
      lifeExpectancy: '規劃維持至',
      currentAssets: '目前可投資總資產',
      monthlySavings: '工作期每月淨存/定期定額',
      targetMonthlyToday: '理想月退休金（今日購買力）',
      preReturn: '停工前預期年化 %',
      postReturn: '停工後穩健年化 %',
      inflation: '長期年通膨 %',
      advancedToggle: '退休金公式、空窗續繳與極端壓測參數',
      pensionModeLabel: '法定退休金估算方式',
      pensionModeCn: '職工社保公式',
      pensionModeDirect: '直接輸入預估月退',
      directPensionLabel: '法定起領後月退休金（今日購買力）',
      cnAvgWage: '當地社平薪資',
      cnIndex: '平均繳費指數',
      cnPaidYears: '已繳費年限',
      cnMinYears: '最低繳費年限',
      cnPersonalAcc: '目前個人帳戶餘額',
      cnMonthlyPersonal: '月入個人帳戶',
      cnSelfPayToggle: '停工後空窗期自費續繳至最低年限',
      cnSelfPayMonthly: '自費續繳月成本（今日）',
      bridgeSideIncome: '空窗期輕副業月收入（今日購買力）',
      healthcareToggle: '65歲+15% / 75歲+30% 醫療養老階梯',
      bearShockToggle: '壓測：停工首年遇 -25% 熊市回撤',
      volatilityLabel: '蒙特卡洛年波動率 %',
      seededFromLedger: '已自動帶入目前帳本資產與收支',
    },
    bridgeBanner: {
      hasGap: (r, c, g) =>
        `早退空窗橋接期：${r} 歲停工 → ${c} 歲領退休金，中間有 ${g} 年須完全靠自有資產與副業支撐`,
      noGap: (r) => `${r} 歲停工即同步銜接法定退休金，無空窗橋接期`,
      minYearsWarn: (p, m) =>
        `注意：累計僅繳 ${p} 年，低於最低 ${m} 年門檻，法定月退以 0 計（可開啟空窗自費續繳）`,
      selfPayNote: (y) => `含空窗期自費續繳 ${y} 年以達最低領取年限`,
    },
    kpis: {
      sustainableTitle: (r) => `${r} 歲起每月最高可領（今日購買力）`,
      sustainableTodaySub: (nom) => `停工當年名義約 ${nom}/月`,
      statutorySub: (c, amt) => `${c} 歲起法定月退約 ${amt}/月`,
      fateTitle: '停工後資產維持狀態',
      mcTitle: (l) => `撐至 ${l} 歲波動勝率`,
      mcSub: (p10) => `悲觀 P10 期末餘 ${p10}`,
      earliestTitle: '按現狀最早安全退休',
      earliestReady: '已達標 · 可提前退',
      earliestBeyond: '75 歲內暫未達標',
      earliestDelay: (y) => `比目標晚 ${y} 年`,
      earliestAhead: (y) => `可提前 ${y} 年退休`,
    },
    statusLabels: {
      perpetual_growth: {
        badge: '永續成長型 · 真 FIRE',
        headline: (r) => `${r} 歲退休通關！停工後資產依然淨成長`,
        desc: '停工後投資被動收益與退休金足以覆蓋開銷，資產隨時間越滾越厚。',
      },
      soft_landing: {
        badge: '穩健著陸型 · 不斷流',
        headline: (r, l) => `${r} 歲可安全退場，穩穩維持至 ${l} 歲`,
        desc: '空窗期緩慢消耗自有資產，法定退休金接棒後壓力驟降，全程零穿底。',
      },
      depletes_early: {
        badge: '早退暗礁 · 中途穿底',
        headline: (r, _l, d) => `若 ${r} 歲按目標停工，資產將在 ${d ?? r} 歲耗盡`,
        desc: '無退休金空窗期拉長了資產消耗，可透過下方「目標反推」找到無痛解法。',
      },
    },
    chart: {
      title: '全生命週期資產與維持軌跡',
      todayMoneyTag: '按今日購買力（已扣通膨）',
      nominalMoneyTag: '名義帳面金額',
      retireMarker: (a) => `停工 ${a}歲`,
      claimMarker: (a) => `領退休金 ${a}歲`,
      phaseAccum: '工作累積期',
      phaseBridge: '早退空窗橋接期',
      phasePension: '法定退休金領取期',
      tooltipAssets: '年末資產',
      tooltipGain: '當年投資淨收益',
      tooltipPension: '法定退休金進帳',
      tooltipSide: '空窗輕副業收入',
      tooltipExpense: '當年生活與醫療支出',
      tooltipNet: '資產淨變化',
      legendBase: '基準資產軌跡',
      legendBand: '500次 P10–P90 波動帶',
    },
    reverse: {
      targetHeroTitle: '我希望未來退休金達到多少？（今日購買力）',
      targetHeroSub: '拖動目標，系統即時反推啟動資金缺口與 4 條獨立破局槓桿',
      fireNumberLabel: (r) => `${r} 歲退休所需啟動資金`,
      projectedLabel: (r) => `按現狀 ${r} 歲預計擁有`,
      gapLabel: '目前資金缺口',
      surplusLabel: '已超額盈餘',
      onTrackBanner: (r) => `按目前節奏，你已在 ${r} 歲達成該目標退休金，全程不斷流！`,
      leverATitle: '槓桿 A · 每月定期定額/存錢反推',
      leverADesc: (req, extra, r) => `若堅持 ${r} 歲退休，現在起每月需存 ${req}（較目前多存 ${extra}/月）`,
      leverAZeroYears: '已到目標退休年齡，需透過其他槓桿調整',
      leverBTitle: '槓桿 B · 最早安全退休年齡',
      leverBDesc: (age, delta) =>
        delta > 0
          ? `不改現有存錢與花銷，把退休年齡延後至 ${age} 歲（+${delta} 年）即可無缺口達成`
          : `按目前節奏，你最早 ${age} 歲即可安全退休`,
      leverBBeyond: '按目前儲蓄率在 75 歲前暫難覆蓋目標，建議同步調高儲蓄或降低目標檔位',
      leverCTitle: '槓桿 C · 空窗輕副業橋接（Barista FIRE）',
      leverCDesc: (side, savedFire, gap) =>
        `照常退出高壓主業！在 ${gap} 年空窗期每月賺 ${side} 輕鬆收入即可閉環，啟動資金門檻直降 ${savedFire}`,
      leverCNoGap: '目前退休年齡已無縫銜接法定退休金，無空窗橋接期',
      leverDTitle: '槓桿 D · 收益與支出靈敏度',
      leverDDesc: (apr, safeSpend, r) =>
        apr
          ? `若保持其他條件不變，組合需達 ${apr}% 名義年化；或 ${r} 歲起將月支出定在 ${safeSpend}`
          : `僅靠提收益難以在合理風險內補齊缺口；不改儲蓄時 ${r} 歲起可安全月領 ${safeSpend}`,
      applyLeverBtn: '按此方案試算',
      applyToLedgerBtn: '一鍵將定期定額 & 退休提取計畫寫入目前帳本',
      applyToLedgerSub: '自動在帳本中建立含「工作期定投 + 停工後按月提取回流」的真實資產條目',
      openWorkbenchBtn: '進入預流完整帳本 · 精確規劃每一天',
    },
    poster: {
      privacyLabels: { zero_money: '零金額脫敏', fuzzy_tier: '量級模糊', full_amount: '完整實數' },
      aspectLabels: { portrait: '9:16 豎版海報', square: '1:1 群聊方圖' },
      downloadBtn: '儲存退休命運籤 PNG',
      savedBtn: '已儲存海報',
      copyLinkBtn: '複製退休快測連結',
      copiedLinkBtn: '已複製，發給朋友測',
      longPressHint: '手機端也可直接長按上方海報儲存至相簿',
      qrTitle: '掃碼測你幾歲能體面退休',
      qrSub: '早退空窗期 · 資產維持歲數 · 四槓桿規劃',
      footSlogan: '預流 · 不畫大餅，算清你停工後每一年的真實底氣',
      tileRetireAge: '計畫停工年齡',
      tileBridgeGap: '無退休金空窗',
      tileSurvivalRate: '90歲存活勝率',
      tileSustainableAge: '資產可維持至',
      tileEarliestAge: '最早安全退休',
      curveTitle: '停工前後全生命週期資產軌跡',
      maskedBadge: '隱私脫敏 · 隱藏具體金額',
    },
  },

  'en-US': {
    badge: 'Early Retirement & Pension Planner',
    title: 'Retire at any age — how much can you draw, and will wealth last?',
    subtitle: 'Any stop-work age (30–65+) · Models pension claim-age gap · 4-lever reverse solver',
    tabs: {
      forecast: 'Forecast & Survival',
      plan: 'Goal Reverse-Planner',
      poster: 'Retirement Fate Card',
    },
    ageUnit: 'y',
    yearsUnit: 'yrs',
    perMonth: '/mo',
    fields: {
      currentAge: 'Current Age',
      retireAge: 'Stop-Work Age',
      pensionStartAge: 'Pension Claim Age',
      lifeExpectancy: 'Plan Until Age',
      currentAssets: 'Current Investable Assets',
      monthlySavings: 'Monthly Savings / DCA',
      targetMonthlyToday: 'Target Monthly Pension (Today $)',
      preReturn: 'Pre-Retire Return %',
      postReturn: 'Post-Retire Return %',
      inflation: 'Annual Inflation %',
      advancedToggle: 'Pension Formula, Bridge Gap & Stress Tests',
      pensionModeLabel: 'Public Pension Model',
      pensionModeCn: 'Statutory Formula (CN)',
      pensionModeDirect: 'Direct Monthly Estimate',
      directPensionLabel: 'Est. Public Pension at Claim Age (Today $)',
      cnAvgWage: 'Local Avg Wage',
      cnIndex: 'Contrib. Index',
      cnPaidYears: 'Years Paid Now',
      cnMinYears: 'Min Years Required',
      cnPersonalAcc: 'Personal Acct Balance',
      cnMonthlyPersonal: 'Monthly Personal Contrib.',
      cnSelfPayToggle: 'Self-pay social security during gap to meet min years',
      cnSelfPayMonthly: 'Monthly Self-Pay Cost (Today $)',
      bridgeSideIncome: 'Bridge-Gap Light Side Income (Today $)',
      healthcareToggle: 'Healthcare step-up (+15% @65, +30% @75)',
      bearShockToggle: 'Stress test: -25% bear crash in Year 1 of retirement',
      volatilityLabel: 'Monte Carlo Volatility %',
      seededFromLedger: 'Auto-filled from your active ledger',
    },
    bridgeBanner: {
      hasGap: (r, c, g) =>
        `Bridge Gap: stop work at ${r} → claim public pension at ${c}. You must self-fund ${g} years before pension kicks in.`,
      noGap: (r) => `Stopping at age ${r} aligns directly with pension claim age — zero bridge gap.`,
      minYearsWarn: (p, m) =>
        `Warning: ${p} total paid years is below the ${m}-year minimum — statutory monthly pension defaults to 0 unless self-paid.`,
      selfPayNote: (y) => `Includes ${y} yrs of bridge self-pay to qualify`,
    },
    kpis: {
      sustainableTitle: (r) => `Max Safe Monthly Draw from Age ${r} (Today $)`,
      sustainableTodaySub: (nom) => `Nominal at retire: ~${nom}/mo`,
      statutorySub: (c, amt) => `Public pension @${c}: ~${amt}/mo`,
      fateTitle: 'Post-Work Asset Trajectory',
      mcTitle: (l) => `Survival Odds to Age ${l}`,
      mcSub: (p10) => `P10 Bear Ending: ${p10}`,
      earliestTitle: 'Earliest Safe Retire Age',
      earliestReady: 'On Track · Ready',
      earliestBeyond: 'Beyond Age 75',
      earliestDelay: (y) => `+${y} yrs later`,
      earliestAhead: (y) => `${y} yrs earlier`,
    },
    statusLabels: {
      perpetual_growth: {
        badge: 'Perpetual Growth · True FIRE',
        headline: (r) => `Retire at ${r} Cleared — Wealth Keeps Growing`,
        desc: 'Post-work passive returns plus future pension outpace spending; your nest egg grows over time.',
      },
      soft_landing: {
        badge: 'Soft Landing · Funded to End',
        headline: (r, l) => `Retire Safely at ${r} — Funded Through Age ${l}`,
        desc: 'Assets bridge the pre-pension gap cleanly; public pension relieves pressure with zero depletion.',
      },
      depletes_early: {
        badge: 'Early-Retire Reef · Shortfall',
        headline: (r, _l, d) => `Stopping at ${r} Depletes Assets by Age ${d ?? r}`,
        desc: 'The long pre-pension bridge drains capital early. Use the 4-lever Reverse Planner to close the gap.',
      },
    },
    chart: {
      title: 'Full Lifecycle Assets & Sustainability Curve',
      todayMoneyTag: "Today's Purchasing Power",
      nominalMoneyTag: 'Nominal Balance',
      retireMarker: (a) => `Stop @${a}`,
      claimMarker: (a) => `Pension @${a}`,
      phaseAccum: 'Accumulation',
      phaseBridge: 'Pre-Pension Bridge',
      phasePension: 'Pension Active',
      tooltipAssets: 'Year-End Assets',
      tooltipGain: 'Annual Real Return',
      tooltipPension: 'Public Pension',
      tooltipSide: 'Bridge Side Income',
      tooltipExpense: 'Annual Living & Medical',
      tooltipNet: 'Net Change',
      legendBase: 'Baseline Path',
      legendBand: '500-Run P10–P90 Band',
    },
    reverse: {
      targetHeroTitle: "Desired Monthly Retirement Pension (Today's Money)",
      targetHeroSub: 'Slide your target to solve exact FIRE capital & 4 independent action levers',
      fireNumberLabel: (r) => `Required Nest Egg at Age ${r}`,
      projectedLabel: (r) => `Projected Assets at Age ${r}`,
      gapLabel: 'Funding Gap',
      surplusLabel: 'Surplus Buffer',
      onTrackBanner: (r) => `You are already on track to fund this pension from age ${r} through life expectancy!`,
      leverATitle: 'Lever A · Monthly Savings Solver',
      leverADesc: (req, extra, r) => `To stop at ${r}, save ${req}/mo starting now (+${extra}/mo above current pace).`,
      leverAZeroYears: 'Already at target retirement age — tune other levers.',
      leverBTitle: 'Lever B · Earliest Safe Retire Age',
      leverBDesc: (age, delta) =>
        delta > 0
          ? `Keeping current savings & lifestyle, retiring at age ${age} (+${delta} yrs) closes the gap cleanly.`
          : `At your current pace, you can safely retire as early as age ${age}.`,
      leverBBeyond: 'Current savings pace cannot fund this target before age 75 — boost savings or tune target.',
      leverCTitle: 'Lever C · Barista FIRE Bridge Income',
      leverCDesc: (side, savedFire, gap) =>
        `Still leave your main job! Earning ${side}/mo in low-stress income across the ${gap}-yr bridge slashes required capital by ${savedFire}.`,
      leverCNoGap: 'Your stop-work age already aligns with pension claim age (0 bridge years).',
      leverDTitle: 'Lever D · Return & Spend Sensitivity',
      leverDDesc: (apr, safeSpend, r) =>
        apr
          ? `Holding all else equal requires ${apr}% nominal annual return — or set monthly spend at ${safeSpend} from age ${r}.`
          : `Return alone cannot safely close the gap; without saving more, max safe spend from age ${r} is ${safeSpend}/mo.`,
      applyLeverBtn: 'Test This Plan',
      applyToLedgerBtn: 'Apply DCA & Retirement Drawdown to Active Ledger',
      applyToLedgerSub: 'Creates a real investment entry with working-phase DCA + post-retire monthly withdrawals',
      openWorkbenchBtn: 'Open Full Yuliu Workbench · Plan Every Day',
    },
    poster: {
      privacyLabels: { zero_money: 'Zero-Money Mask', fuzzy_tier: 'Rough Tier', full_amount: 'Exact Numbers' },
      aspectLabels: { portrait: '9:16 Story', square: '1:1 Square' },
      downloadBtn: 'Save Retirement Card PNG',
      savedBtn: 'Poster Saved',
      copyLinkBtn: 'Copy Planner Link',
      copiedLinkBtn: 'Copied! Share with friends',
      longPressHint: 'On mobile, you can also press & hold the image to save to Photos',
      qrTitle: 'Scan to test your Retirement Age',
      qrSub: 'Early-retire gap · Survival odds · 4-lever plan',
      footSlogan: 'Yuliu · No hype. Just exact math for every year after you stop working.',
      tileRetireAge: 'Stop-Work Age',
      tileBridgeGap: 'Pension Gap',
      tileSurvivalRate: 'Age 90 Odds',
      tileSustainableAge: 'Funded Until',
      tileEarliestAge: 'Earliest Safe',
      curveTitle: 'Full Lifecycle Wealth Trajectory',
      maskedBadge: 'Privacy Mode · Exact Amounts Hidden',
    },
  },

  'ja-JP': {
    badge: '早期リタイア＆年金プランナー',
    title: '何歳で辞めても試算可能｜年金受給までの空白期と資産寿命',
    subtitle: '30〜65歳まで自由設定・年金受給開始年齢の空白期を計算・4レバー逆算プラン',
    tabs: {
      forecast: '試算と資産推移',
      plan: '目標から逆算',
      poster: 'リタイア運命カード',
    },
    ageUnit: '歳',
    yearsUnit: '年',
    perMonth: '/月',
    fields: {
      currentAge: '現在の年齢',
      retireAge: 'リタイア目標年齢',
      pensionStartAge: '年金受給開始年齢',
      lifeExpectancy: '想定寿命',
      currentAssets: '現在の運用可能資産',
      monthlySavings: '毎月の積立・貯蓄額',
      targetMonthlyToday: '希望の毎月生活費（現在価値）',
      preReturn: '現役期の想定年率 %',
      postReturn: '退職後の堅実年率 %',
      inflation: '想定インフレ率 %',
      advancedToggle: '年金方式・空白期の社会保険・ストレステスト',
      pensionModeLabel: '公的年金の計算モード',
      pensionModeCn: '法定計算式 (中国口径)',
      pensionModeDirect: '見込月額を直接入力',
      directPensionLabel: '受給開始後の公的年金月額（現在価値）',
      cnAvgWage: '地域平均賃金',
      cnIndex: '納付指数',
      cnPaidYears: '納付済年数',
      cnMinYears: '最低納付年数',
      cnPersonalAcc: '個人口座残高',
      cnMonthlyPersonal: '毎月個人積立',
      cnSelfPayToggle: '空白期に最低年数まで任意継続納付する',
      cnSelfPayMonthly: '任意継続の月額コスト（現在価値）',
      bridgeSideIncome: '空白期の軽副業月収（現在価値）',
      healthcareToggle: '65歳+15% / 75歳+30% 医療・介護上乗せ',
      bearShockToggle: '負荷テスト：退職1年目に -25% 暴落',
      volatilityLabel: 'モンテカルロ年変動率 %',
      seededFromLedger: '現在の帳簿から自動反映済み',
    },
    bridgeBanner: {
      hasGap: (r, c, g) =>
        `年金空白期：${r}歳で退職 → ${c}歳で受給開始。間の ${g}年間は自己資産と副収入でつなぐ必要があります`,
      noGap: (r) => `${r}歳退職と同時に年金受給へ接続（空白期なし）`,
      minYearsWarn: (p, m) =>
        `注意：通算納付 ${p}年は最低 ${m}年未満のため公的年金は0円試算です（任意継続をONで回避可）`,
      selfPayNote: (y) => `受給資格を満たすため空白期に ${y}年分を任意納付`,
    },
    kpis: {
      sustainableTitle: (r) => `${r}歳からの最大安全月額（現在価値）`,
      sustainableTodaySub: (nom) => `退職時の名目額 約 ${nom}/月`,
      statutorySub: (c, amt) => `${c}歳以降の年金 約 ${amt}/月`,
      fateTitle: '退職後の資産維持ステータス',
      mcTitle: (l) => `${l}歳までの生存確率`,
      mcSub: (p10) => `悲観 P10 期末残 ${p10}`,
      earliestTitle: '現状での最短安全リタイア',
      earliestReady: '達成済・前倒し可',
      earliestBeyond: '75歳まで未到達',
      earliestDelay: (y) => `目標より +${y}年`,
      earliestAhead: (y) => `${y}年前倒し可能`,
    },
    statusLabels: {
      perpetual_growth: {
        badge: '永続成長型・完全FIRE',
        headline: (r) => `${r}歳リタイア達成！退職後も資産が増え続ける`,
        desc: '運用益と将来年金が生活費を上回り、退職後も資産が成長し続けます。',
      },
      soft_landing: {
        badge: '堅実着陸型・枯渇なし',
        headline: (r, l) => `${r}歳で安全リタイア、${l}歳まで堅実に維持`,
        desc: '空白期を自己資産で乗り切り、年金開始後は負担が急減。枯渇ゼロで完走します。',
      },
      depletes_early: {
        badge: '早期枯渇リスク',
        headline: (r, _l, d) => `${r}歳退職だと ${d ?? r}歳で資産が底を突きます`,
        desc: '年金までの長い空白期が資産を圧迫します。「目標から逆算」で解決策を確認できます。',
      },
    },
    chart: {
      title: '生涯資産・維持シミュレーション曲線',
      todayMoneyTag: '現在価値（インフレ調整済）',
      nominalMoneyTag: '名目残高',
      retireMarker: (a) => `退職 ${a}歳`,
      claimMarker: (a) => `年金 ${a}歳`,
      phaseAccum: '資産形成期',
      phaseBridge: '年金空白ブリッジ期',
      phasePension: '年金受給期',
      tooltipAssets: '年末資産',
      tooltipGain: '年間実質運用益',
      tooltipPension: '公的年金収入',
      tooltipSide: '空白期の副収入',
      tooltipExpense: '年間生活・医療費',
      tooltipNet: '年間純増減',
      legendBase: '基準シミュレーション',
      legendBand: '500回 P10–P90 範囲',
    },
    reverse: {
      targetHeroTitle: '将来ほしい毎月の退職生活費（現在価値）',
      targetHeroSub: '目標を動かすと必要資金と4つの解決レバーを即時逆算します',
      fireNumberLabel: (r) => `${r}歳時点の必要元本`,
      projectedLabel: (r) => `現状ペースの${r}歳資産`,
      gapLabel: '不足額',
      surplusLabel: '余裕余剰',
      onTrackBanner: (r) => `現状ペースのまま ${r}歳から希望水準で一生涯維持できます！`,
      leverATitle: 'レバーA・毎月の必要積立額',
      leverADesc: (req, extra, r) => `${r}歳リタイアには今から毎月 ${req} の積立が必要（現在比 +${extra}/月）`,
      leverAZeroYears: 'すでに目標退職年齢に達しています',
      leverBTitle: 'レバーB・最短安全リタイア年齢',
      leverBDesc: (age, delta) =>
        delta > 0
          ? `今の積立と生活水準のまま ${age}歳（+${delta}年）まで働けば不足ゼロになります`
          : `現状ペースで最短 ${age}歳から安全にリタイア可能です`,
      leverBBeyond: '現状の積立では75歳までの達成が困難です。積立増額か目標見直しをご検討ください',
      leverCTitle: 'レバーC・空白期の軽副業（バリスタFIRE）',
      leverCDesc: (side, savedFire, gap) =>
        `本業は予定通り卒業！${gap}年の空白期に月 ${side} のゆる副業で必要元本を ${savedFire} 圧縮`,
      leverCNoGap: '退職年齢が年金開始年齢と重なるため空白期はありません',
      leverDTitle: 'レバーD・利回りと支出の感度',
      leverDDesc: (apr, safeSpend, r) =>
        apr
          ? `他条件を変えない場合、名目年率 ${apr}% が必要。または ${r}歳から月支出 ${safeSpend} に調整`
          : `利回りだけでは補えません。積立維持なら ${r}歳からの安全月額は ${safeSpend} です`,
      applyLeverBtn: 'この案で再試算',
      applyToLedgerBtn: '積立＆リタイア取崩プランを本帳簿に反映',
      applyToLedgerSub: '現役期の毎月積立＋退職後の毎月取崩を実帳簿の投資項目として作成します',
      openWorkbenchBtn: '予流の本帳簿を開いて日次計画へ',
    },
    poster: {
      privacyLabels: { zero_money: '金額完全非表示', fuzzy_tier: '桁数ぼかし', full_amount: '実数表示' },
      aspectLabels: { portrait: '9:16 縦長', square: '1:1 正方形' },
      downloadBtn: 'リタイア運命カードPNG保存',
      savedBtn: '保存しました',
      copyLinkBtn: '診断リンクをコピー',
      copiedLinkBtn: 'コピー済！友達に共有',
      longPressHint: 'スマホでは上の画像を長押しして写真に保存できます',
      qrTitle: 'QRで何歳リタイア可能か診断',
      qrSub: '年金空白期・資産寿命・4レバー逆算',
      footSlogan: '予流 · 幻想は語らない。辞めた後の1年ごとの現実を正確に計算。',
      tileRetireAge: '目標退職年齢',
      tileBridgeGap: '年金空白期',
      tileSurvivalRate: '90歳生存率',
      tileSustainableAge: '資産維持年齢',
      tileEarliestAge: '最短安全年齢',
      curveTitle: '退職前後の生涯資産カーブ',
      maskedBadge: 'プライバシー保護・金額非表示',
    },
  },

  'ko-KR': {
    badge: '조기 은퇴 & 연금 플래너',
    title: '몇 살에 은퇴해도 계산 가능｜연금 공백기와 자산 수명 시뮬레이션',
    subtitle: '30~65세 자유 설정 · 연금 수령 개시 공백기 반영 · 4가지 레버 목표 역산',
    tabs: {
      forecast: '시뮬레이션 & 유지 곡선',
      plan: '목표 역산 플래닝',
      poster: '은퇴 운명 카드',
    },
    ageUnit: '세',
    yearsUnit: '년',
    perMonth: '/월',
    fields: {
      currentAge: '현재 나이',
      retireAge: '은퇴 목표 나이',
      pensionStartAge: '연금 수령 개시 나이',
      lifeExpectancy: '계획 수명',
      currentAssets: '현재 투자 가능 자산',
      monthlySavings: '근로기 월 순저축/적립',
      targetMonthlyToday: '희망 월 은퇴 생활비(현재가치)',
      preReturn: '은퇴 전 예상 연수익 %',
      postReturn: '은퇴 후 안정 연수익 %',
      inflation: '장기 물가상승률 %',
      advancedToggle: '연금 산식, 공백기 납부 및 스트레스 테스트',
      pensionModeLabel: '공적연금 추정 방식',
      pensionModeCn: '법정 공식 (중국 기준)',
      pensionModeDirect: '예상 월 연금 직접 입력',
      directPensionLabel: '수령 개시 후 예상 월 연금(현재가치)',
      cnAvgWage: '지역 평균 임금',
      cnIndex: '납부 지수',
      cnPaidYears: '기납부 연수',
      cnMinYears: '최소 가입 연수',
      cnPersonalAcc: '개인계좌 잔액',
      cnMonthlyPersonal: '월 개인계좌 적립',
      cnSelfPayToggle: '공백기 최소 연수까지 지역가입 자비 납부',
      cnSelfPayMonthly: '자비 납부 월 비용(현재가치)',
      bridgeSideIncome: '공백기 가벼운 부업 월수입(현재가치)',
      healthcareToggle: '65세 +15% / 75세 +30% 의료·돌봄 계단',
      bearShockToggle: '스트레스: 은퇴 1년차 -25% 하락장 충격',
      volatilityLabel: '몬테카를로 연 변동성 %',
      seededFromLedger: '현재 장부의 자산·수지 자동 반영',
    },
    bridgeBanner: {
      hasGap: (r, c, g) =>
        `연금 공백기: ${r}세 은퇴 → ${c}세 연금 개시. 사이 ${g}년은 보유 자산과 부업으로 버텨야 합니다`,
      noGap: (r) => `${r}세 은퇴와 연금 수령이 바로 연결되어 공백기가 없습니다`,
      minYearsWarn: (p, m) =>
        `주의: 누적 납부 ${p}년으로 최소 ${m}년 미만이라 공적연금이 0원으로 계산됩니다 (자비 납부 옵션 활용 가능)`,
      selfPayNote: (y) => `최소 요건 충족을 위해 공백기 ${y}년 자비 납부 포함`,
    },
    kpis: {
      sustainableTitle: (r) => `${r}세부터 매월 최대 인출 가능(현재가치)`,
      sustainableTodaySub: (nom) => `은퇴 시점 명목 약 ${nom}/월`,
      statutorySub: (c, amt) => `${c}세 이후 공적연금 약 ${amt}/월`,
      fateTitle: '은퇴 후 자산 유지 상태',
      mcTitle: (l) => `${l}세까지 생존 확률`,
      mcSub: (p10) => `보수 P10 잔액 ${p10}`,
      earliestTitle: '현 페이스 최단 안전 은퇴',
      earliestReady: '달성 완료 · 앞당김 가능',
      earliestBeyond: '75세 내 미달성',
      earliestDelay: (y) => `목표 대비 +${y}년`,
      earliestAhead: (y) => `${y}년 앞당길 수 있음`,
    },
    statusLabels: {
      perpetual_growth: {
        badge: '영구 성장형 · 진짜 FIRE',
        headline: (r) => `${r}세 은퇴 통과! 일을 쉬어도 자산이 계속 성장`,
        desc: '은퇴 후 투자 수익과 미래 연금이 생활비를 웃돌아 자산이 꾸준히 불어납니다.',
      },
      soft_landing: {
        badge: '안정 착륙형 · 고갈 제로',
        headline: (r, l) => `${r}세 안전 은퇴, ${l}세까지 끊김 없이 유지`,
        desc: '공백기를 자기 자산으로 통과하고 연금 개시 후 인출 부담이 크게 줄어듭니다.',
      },
      depletes_early: {
        badge: '조기 고갈 경보',
        headline: (r, _l, d) => `${r}세 은퇴 시 ${d ?? r}세에 자산이 소진됩니다`,
        desc: '연금 개시 전 긴 공백기가 자산을 소모합니다. 목표 역산 탭에서 해법을 찾아보세요.',
      },
    },
    chart: {
      title: '생애 주기 자산 & 유지 시뮬레이션 곡선',
      todayMoneyTag: '현재 구매력 기준(물가 반영)',
      nominalMoneyTag: '명목 금액 기준',
      retireMarker: (a) => `은퇴 ${a}세`,
      claimMarker: (a) => `연금 ${a}세`,
      phaseAccum: '자산 축적기',
      phaseBridge: '연금 공백기',
      phasePension: '연금 수령기',
      tooltipAssets: '연말 자산',
      tooltipGain: '연간 실질 투자수익',
      tooltipPension: '공적연금 수령',
      tooltipSide: '공백기 부업 수입',
      tooltipExpense: '연간 생활·의료 지출',
      tooltipNet: '자산 순변동',
      legendBase: '기준 자산 궤도',
      legendBand: '500회 P10–P90 구간',
    },
    reverse: {
      targetHeroTitle: '미래 희망 월 은퇴 생활비 (현재 구매력 기준)',
      targetHeroSub: '목표를 조절하면 필요 은퇴 자금과 4가지 해결 레버를 즉시 역산합니다',
      fireNumberLabel: (r) => `${r}세 시점 필요 은퇴 자금`,
      projectedLabel: (r) => `현재 페이스 ${r}세 예상 자산`,
      gapLabel: '부족 자금',
      surplusLabel: '초과 여유',
      onTrackBanner: (r) => `현재 페이스로 ${r}세부터 목표 은퇴 생활비를 평생 유지할 수 있습니다!`,
      leverATitle: '레버 A · 월 필요 저축/적립액',
      leverADesc: (req, extra, r) => `${r}세 은퇴를 위해 지금부터 매월 ${req} 적립 필요 (현재 대비 +${extra}/월)`,
      leverAZeroYears: '이미 목표 은퇴 나이에 도달했습니다',
      leverBTitle: '레버 B · 최단 안전 은퇴 나이',
      leverBDesc: (age, delta) =>
        delta > 0
          ? `저축과 소비를 유지한 채 ${age}세(+${delta}년)로 조정하면 부족 없이 달성됩니다`
          : `현재 페이스로 최단 ${age}세부터 안전 은퇴가 가능합니다`,
      leverBBeyond: '현재 저축률로는 75세 이전 달성이 어렵습니다. 저축 확대나 목표 조정을 검토하세요',
      leverCTitle: '레버 C · 공백기 가벼운 부업 (바리스타 FIRE)',
      leverCDesc: (side, savedFire, gap) =>
        `본업은 예정대로 졸업! ${gap}년 공백기 동안 월 ${side}만 가볍게 벌면 필요 원금이 ${savedFire} 줄어듭니다`,
      leverCNoGap: '은퇴 나이와 연금 수령 나이가 맞물려 공백기가 없습니다',
      leverDTitle: '레버 D · 수익률 & 지출 민감도',
      leverDDesc: (apr, safeSpend, r) =>
        apr
          ? `다른 조건 유지 시 연 ${apr}% 명목 수익률 필요, 또는 ${r}세부터 월 지출을 ${safeSpend}로 조정`
          : `수익률만으론 보완이 어렵습니다. 현 저축 유지 시 ${r}세부터 안전 월 인출액은 ${safeSpend}입니다`,
      applyLeverBtn: '이 방안으로 재계산',
      applyToLedgerBtn: '적립 & 은퇴 인출 계획을 현재 장부에 반영',
      applyToLedgerSub: '근로기 월 적립 + 은퇴 후 월 인출이 포함된 실제 투자 항목을 장부에 생성합니다',
      openWorkbenchBtn: '예류 전체 장부 열기 · 하루 단위 정밀 계획',
    },
    poster: {
      privacyLabels: { zero_money: '금액 완전 숨김', fuzzy_tier: '단위 블러', full_amount: '실제 금액' },
      aspectLabels: { portrait: '9:16 세로', square: '1:1 정사각형' },
      downloadBtn: '은퇴 운명 카드 PNG 저장',
      savedBtn: '저장 완료',
      copyLinkBtn: '은퇴 테스트 링크 복사',
      copiedLinkBtn: '복사 완료! 친구에게 공유',
      longPressHint: '모바일에서는 위 포스터를 길게 눌러 앨범에 저장할 수 있습니다',
      qrTitle: 'QR로 나의 은퇴 가능 나이 측정',
      qrSub: '연금 공백기 · 자산 수명 · 4레버 역산',
      footSlogan: '예류 · 허황된 약속 없이, 일을 멈춘 뒤 매년의 현실을 정확히 계산합니다.',
      tileRetireAge: '목표 은퇴 나이',
      tileBridgeGap: '연금 공백기',
      tileSurvivalRate: '90세 생존율',
      tileSustainableAge: '자산 유지 나이',
      tileEarliestAge: '최단 안전 은퇴',
      curveTitle: '은퇴 전후 생애 자산 궤도',
      maskedBadge: '프라이버시 모드 · 금액 숨김',
    },
  },
};

export function getRetirementLocale(lang: LangMode): RetirementLocalePack {
  return PACKS[lang] ?? PACKS['zh-CN'];
}
