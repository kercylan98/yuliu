import type { FateArchetypeId, FateCardKind, MilestoneTierKey } from '@yuliu/shared';
import type { LangMode } from './preferences.js';

export type PosterPrivacyMode = 'zero_money' | 'fuzzy_tier' | 'full_amount';
export type PosterAspect = 'portrait' | 'square';

export interface FateLocalePack {
  brandName: string;
  brandTagline: string;
  quizBadge: string;
  quizTitle: string;
  quizSubtitle: string;
  stepOf: (cur: number, total: number) => string;
  backBtn: string;
  nextBtn: string;
  revealBtn: string;
  skipDebtBtn: string;
  customAmountPlaceholder: string;
  monthsUnit: string;
  daysUnit: string;
  perMonthUnit: string;
  steps: {
    cashTitle: string;
    cashSub: string;
    cashChips: Array<{ label: string; value: string }>;
    incomeTitle: string;
    incomeSub: string;
    incomeChips: Array<{ label: string; value: string }>;
    expenseTitle: string;
    expenseSub: string;
    expenseRatioLabels: [string, string, string, string, string];
    debtTitle: string;
    debtSub: string;
    debtNoneTitle: string;
    debtNoneSub: string;
    debtPresets: Array<{ label: string; sub: string; monthly: string; months: number }>;
    debtCustomMonthly: string;
    debtCustomMonths: string;
    goalTitle: string;
    goalSub: string;
    goalBaselineTitle: string;
    goalBaselineSub: string;
    goalInvestTitle: string;
    goalInvestSub: string;
    goalInvestMonthlyLabel: string;
    goalInvestAprLabel: string;
    goalBigSpendTitle: string;
    goalBigSpendSub: string;
    goalBigSpendAmountLabel: string;
    goalBigSpendWhenLabel: string;
    targetTierTitle: string;
  };
  tabs: Record<FateCardKind, { label: string; short: string; tag: string }>;
  archetypes: Record<FateArchetypeId, { name: string; badge: string; desc: string }>;
  gradeLabel: string;
  privacyLabels: Record<PosterPrivacyMode, string>;
  aspectLabels: Record<PosterAspect, string>;
  themeDark: string;
  themeLight: string;
  downloadPosterBtn: string;
  copyLinkBtn: string;
  copiedLinkBtn: string;
  retakeQuizBtn: string;
  importToLedgerBtn: string;
  importToLedgerSub: string;
  fromLedgerBanner: string;
  switchToQuizBtn: string;
  qrPromptTitle: string;
  qrPromptSub: string;
  posterFootSlogan: string;
  cardCopy: {
    reefDangerTitle: (days: number) => string;
    reefDangerSub: (date: string) => string;
    reefSafeTitle: string;
    reefSafeSub: string;
    reefTightTitle: (days: number) => string;
    reefTightSub: (date: string) => string;
    reefRescueMonthly: (amt: string) => string;
    reefRescueLump: (amt: string) => string;
    reefRescueZeroMoney: string;
    reefMinLabel: string;
    leapReachedTitle: (duration: string) => string;
    leapReachedSub: (target: string, date: string) => string;
    leapUnreachableTitle: string;
    leapUnreachableSub: string;
    leapPassiveNote: (months: number) => string;
    leapEnd5YLabel: string;
    leapSteadyLabel: string;
    runwayTitle: (days: number) => string;
    runwaySub: (months: string) => string;
    runwayLeanNote: (leanDays: number) => string;
    runwayBurnLabel: string;
    freedomHasDebtTitle: (days: number) => string;
    freedomHasDebtSub: (date: string) => string;
    freedomBoostZeroMoney: (pct: number) => string;
    freedomBoostWithMoney: (amt: string, pct: number) => string;
    freedomNoDebtTitle: string;
    freedomNoDebtSub: string;
    curveCashLabel: string;
    curveNetWorthLabel: string;
    privacyMaskedBadge: string;
  };
  fuzzyAmount: (n: number) => string;
  formatDurationMonths: (months: number) => string;
  formatTierLabel: (tierKey: MilestoneTierKey, amount: number, symbol: string) => string;
}

const PACKS: Record<LangMode, FateLocalePack> = {
  'zh-CN': {
    brandName: '预流 Yuliu',
    brandTagline: '日级现金流推演',
    quizBadge: '30 秒财务命运签',
    quizTitle: '按你现在的活法，多久破产或资产跃阶？',
    quizSubtitle: '回答 5 个极简数字 · 免注册 · 零上传 · 真实日级引擎推演',
    stepOf: (c, t) => `第 ${c} / ${t} 步`,
    backBtn: '上一步',
    nextBtn: '下一步',
    revealBtn: '立即揭晓我的命运签',
    skipDebtBtn: '无负债，轻装上阵 →',
    customAmountPlaceholder: '输入自定义金额',
    monthsUnit: '个月',
    daysUnit: '天',
    perMonthUnit: '/月',
    steps: {
      cashTitle: '现在手头能随时动用的现金/存款大概有多少？',
      cashSub: '活期、零钱、货币基金等能立刻拿来应急的钱',
      cashChips: [
        { label: '几乎见底', value: '2000' },
        { label: '小有缓冲', value: '15000' },
        { label: '稳健储备', value: '50000' },
        { label: '充裕现金', value: '150000' },
        { label: '高筑底仓', value: '400000' },
      ],
      incomeTitle: '每个月稳定到手的收入大约多少？',
      incomeSub: '税后工资、稳定副业或固定现金回流',
      incomeChips: [
        { label: '起步期', value: '6000' },
        { label: '主流职场', value: '10000' },
        { label: '中坚力量', value: '18000' },
        { label: '高薪进阶', value: '30000' },
        { label: '头部收入', value: '50000' },
      ],
      expenseTitle: '每月房租 + 生活刚性花销一共多少？',
      expenseSub: '吃喝通勤、房租水电等每个月躲不掉的支出（不含分期）',
      expenseRatioLabels: ['极简节俭 35%', '稳健生活 55%', '品质消费 75%', '逼近月光 95%', '入不敷出 110%'],
      debtTitle: '有没有正在还的分期、车贷或房贷？',
      debtSub: '算清哪一天彻底解放，以及解放后多出多少自由现金流',
      debtNoneTitle: '无分期 / 无贷款，轻装上阵',
      debtNoneSub: '跳过此步，直接进入最后一步',
      debtPresets: [
        { label: '小额分期', sub: '月供 2,000 · 剩 12 期', monthly: '2000', months: 12 },
        { label: '车贷 / 大额分期', sub: '月供 4,500 · 剩 24 期', monthly: '4500', months: 24 },
        { label: '高压力周转', sub: '月供 6,500 · 剩 18 期', monthly: '6500', months: 18 },
        { label: '长期房贷', sub: '月供 7,500 · 长期', monthly: '7500', months: 120 },
      ],
      debtCustomMonthly: '每月还款额',
      debtCustomMonths: '剩余期数（月）',
      goalTitle: '最后一步：选一条你最想测的未来路线',
      goalSub: '引擎将立刻为你推演未来 5–10 年的暗礁与跃阶坐标',
      goalBaselineTitle: '按现状自然推演',
      goalBaselineSub: '看看照这样过下去，会先遇暗礁还是先破目标',
      goalInvestTitle: '坚持每月复利定投',
      goalInvestSub: '用复利曲线看看资产跃阶能提速多久',
      goalInvestMonthlyLabel: '每月定投额',
      goalInvestAprLabel: '预期年化 %',
      goalBigSpendTitle: '测一笔未来大额支出',
      goalBigSpendSub: '买车 / 结婚 / 装修 / 长途旅行，测测会不会穿底',
      goalBigSpendAmountLabel: '预计花费金额',
      goalBigSpendWhenLabel: '几个月后发生',
      targetTierTitle: '你的下一个资产跃阶目标',
    },
    tabs: {
      reef: { label: '暗礁倒计时', short: '暗礁预警', tag: '现金安全线' },
      leap: { label: '资产跃阶签', short: '资产跃阶', tag: '净资产坐标' },
      runway: { label: '裸辞续航签', short: '裸辞续航', tag: '生存跑道' },
      freedom: { label: '负债解放日', short: '解放倒计时', tag: '月供归零' },
    },
    archetypes: {
      tightrope: {
        name: '高空走钢丝型',
        badge: '暗礁预警',
        desc: '全年未必入不敷出，但大额节点或月供压顶，某一天会提前击穿现金底线。',
      },
      bleeding: {
        name: '隐形失血消耗型',
        badge: '持续失血',
        desc: '当前固定开销与负债略高于稳定入账，现金正在缓慢下滑，需要尽快找到止血点。',
      },
      phoenix: {
        name: '熬过暗礁起飞型',
        badge: '先苦后甜',
        desc: '前期被月供紧绷压着跑，但只要安全跨过债务清零日，现金流将迎来断层式起飞。',
      },
      snowball: {
        name: '稳步复利雪球型',
        badge: '向上跃阶',
        desc: '每月都有清晰正向结余，时间站在你这边，资产跃阶只是一个确切日期问题。',
      },
      fortress: {
        name: '现金堡垒安全型',
        badge: '极强韧性',
        desc: '手里有充足现金跑道且无穿底风险，哪怕面对突发黑天鹅或主动空窗也游刃有余。',
      },
    },
    gradeLabel: '财务韧性评级',
    privacyLabels: {
      zero_money: '零金额脱敏',
      fuzzy_tier: '量级模糊',
      full_amount: '完整实数',
    },
    aspectLabels: {
      portrait: '9:16 竖版海报',
      square: '1:1 群聊方图',
    },
    themeDark: '暗黑质感',
    themeLight: '暖白出版',
    downloadPosterBtn: '保存命运签海报 PNG',
    copyLinkBtn: '复制快测链接',
    copiedLinkBtn: '已复制，快发给朋友测',
    retakeQuizBtn: '重改 5 题答案',
    importToLedgerBtn: '一键转为完整预流账本 · 精确到每一天',
    importToLedgerSub: '刚填的收支自动入账，无需重填 · 立刻补充年终奖、测买车/裸辞沙盘与斩杀线救援',
    fromLedgerBanner: '基于当前真实账本实时推演',
    switchToQuizBtn: '30 秒快测体验',
    qrPromptTitle: '扫码 30 秒测你的命运签',
    qrPromptSub: '多久破产 · 何时资产跃阶 · 裸辞撑几天',
    posterFootSlogan: '预流 · 不劝你省钱，只帮你算清哪一天会缺钱、哪一天会起飞',
    cardCopy: {
      reefDangerTitle: (d) => `${d} 天后触及现金暗礁`,
      reefDangerSub: (date) => `按当前活法，预计 ${date} 账面现金首次跌破零线`,
      reefSafeTitle: '未来 5 年零穿底风险',
      reefSafeSub: '全程现金保持在安全水位之上，节奏稳健',
      reefTightTitle: (d) => `${d} 天后逼近安全备用线`,
      reefTightSub: (date) => `预计 ${date} 跌破安全垫，但账面尚未穿底`,
      reefRescueMonthly: (amt) => `破局坐标：每月多留 ${amt}，暗礁直接消失`,
      reefRescueLump: (amt) => `或提前准备 ${amt} 一次性缓冲金即可平稳跨过`,
      reefRescueZeroMoney: '破局坐标：微调 1 笔非刚性支出或补足缓冲即可安全渡劫',
      reefMinLabel: '全程最低水位',
      leapReachedTitle: (dur) => `距跃阶还剩 ${dur}`,
      leapReachedSub: (target, date) => `按当前节奏，预计 ${date} 净资产突破 ${target}`,
      leapUnreachableTitle: '当前节奏暂未触发跃阶',
      leapUnreachableSub: '目前净储蓄为负或接近平衡，需要释放负债或提升结余率',
      leapPassiveNote: (m) => `复利奇点：第 ${m} 个月起，被动月收益首次超过固定开销`,
      leapEnd5YLabel: '5 年预计净资产',
      leapSteadyLabel: '稳态月净增',
      runwayTitle: (d) => `裸辞可体面撑 ${d} 天`,
      runwaySub: (m) => `约 ${m} 个月 · 零收入下覆盖刚性开支与必还月供`,
      runwayLeanNote: (d) => `若切换省钱紧缩模式，续航可拉长至 ${d} 天`,
      runwayBurnLabel: '月均必花消耗',
      freedomHasDebtTitle: (d) => `距负债清零还剩 ${d} 天`,
      freedomHasDebtSub: (date) => `预计 ${date} 卸下全部月供重担`,
      freedomBoostZeroMoney: (pct) => `解放后每月自由现金流暴涨 +${pct}%`,
      freedomBoostWithMoney: (amt, pct) => `解放后每月凭空多出 +${amt}（自由度 +${pct}%）`,
      freedomNoDebtTitle: '零负债 · 轻装前行',
      freedomNoDebtSub: '当前无分期或贷款拖累，每一分结余都属于你自己',
      curveCashLabel: '现金轨迹',
      curveNetWorthLabel: '净资产走势',
      privacyMaskedBadge: '隐私脱敏 · 隐藏具体金额',
    },
    fuzzyAmount: (n) => {
      const a = Math.abs(n);
      if (a < 10_000) return '千元级';
      if (a < 100_000) return '万元级';
      if (a < 500_000) return '十万级';
      if (a < 1_000_000) return '半百万级';
      if (a < 10_000_000) return '百万级';
      return '千万级';
    },
    formatDurationMonths: (months) => {
      if (months < 12) return `${months} 个月`;
      const y = Math.floor(months / 12);
      const m = months % 12;
      return m === 0 ? `${y} 年` : `${y} 年 ${m} 个月`;
    },
    formatTierLabel: (tierKey, amount, symbol) => {
      if (tierKey === '10w') return `${symbol}10万`;
      if (tierKey === '30w') return `${symbol}30万`;
      if (tierKey === '50w') return `${symbol}50万`;
      if (tierKey === '100w') return `${symbol}100万`;
      if (tierKey === '300w') return `${symbol}300万`;
      if (tierKey === '500w') return `${symbol}500万`;
      if (tierKey === '1000w') return `${symbol}1000万`;
      return `${symbol}${Math.round(amount / 10000)}万`;
    },
  },

  'zh-TW': {
    brandName: '預流 Yuliu',
    brandTagline: '日級現金流推演',
    quizBadge: '30 秒財務命運籤',
    quizTitle: '照你現在的活法，多久破產或資產躍階？',
    quizSubtitle: '回答 5 個極簡數字 · 免註冊 · 零上傳 · 真實日級引擎推演',
    stepOf: (c, t) => `第 ${c} / ${t} 步`,
    backBtn: '上一步',
    nextBtn: '下一步',
    revealBtn: '立即揭曉我的命運籤',
    skipDebtBtn: '無負債，輕裝上陣 →',
    customAmountPlaceholder: '輸入自訂金額',
    monthsUnit: '個月',
    daysUnit: '天',
    perMonthUnit: '/月',
    steps: {
      cashTitle: '現在手頭能隨時動用的現金/存款大概有多少？',
      cashSub: '活存、備用現金等能立刻動用的資金',
      cashChips: [
        { label: '幾乎見底', value: '2000' },
        { label: '小有緩衝', value: '15000' },
        { label: '穩健儲備', value: '50000' },
        { label: '充裕現金', value: '150000' },
        { label: '厚實底倉', value: '400000' },
      ],
      incomeTitle: '每個月穩定入帳的收入大約多少？',
      incomeSub: '稅後薪資、穩定副業或固定現金流入',
      incomeChips: [
        { label: '起步期', value: '6000' },
        { label: '主流上班族', value: '10000' },
        { label: '中堅力量', value: '18000' },
        { label: '高薪進階', value: '30000' },
        { label: '頂尖收入', value: '50000' },
      ],
      expenseTitle: '每月房租 + 生活固定開銷一共多少？',
      expenseSub: '餐飲通勤、房租水電等每月必花開支（不含分期）',
      expenseRatioLabels: ['極簡節儉 35%', '穩健生活 55%', '品質消費 75%', '逼近月光 95%', '入不敷出 110%'],
      debtTitle: '有沒有正在還的分期、車貸或房貸？',
      debtSub: '算清哪一天徹底解放，以及解放後多出多少自由現金流',
      debtNoneTitle: '無分期 / 無貸款，輕裝上陣',
      debtNoneSub: '略過此步，直接進入最後一步',
      debtPresets: [
        { label: '小額分期', sub: '月付 2,000 · 剩 12 期', monthly: '2000', months: 12 },
        { label: '車貸 / 大額分期', sub: '月付 4,500 · 剩 24 期', monthly: '4500', months: 24 },
        { label: '高壓力週轉', sub: '月付 6,500 · 剩 18 期', monthly: '6500', months: 18 },
        { label: '長期房貸', sub: '月付 7,500 · 長期', monthly: '7500', months: 120 },
      ],
      debtCustomMonthly: '每月還款額',
      debtCustomMonths: '剩餘期數（月）',
      goalTitle: '最後一步：選一條你最想測的未來路線',
      goalSub: '引擎將立刻為你推演未來 5–10 年的暗礁與躍階座標',
      goalBaselineTitle: '按現狀自然推演',
      goalBaselineSub: '看看照這樣過下去，會先遇暗礁還是先破目標',
      goalInvestTitle: '堅持每月複利定期定額',
      goalInvestSub: '用複利曲線看看資產躍階能提速多久',
      goalInvestMonthlyLabel: '每月投入額',
      goalInvestAprLabel: '預期年化 %',
      goalBigSpendTitle: '測一筆未來大額支出',
      goalBigSpendSub: '買車 / 結婚 / 裝潢 / 長途旅行，測測會不會穿底',
      goalBigSpendAmountLabel: '預計花費金額',
      goalBigSpendWhenLabel: '幾個月後發生',
      targetTierTitle: '你的下一個資產躍階目標',
    },
    tabs: {
      reef: { label: '暗礁倒數', short: '暗礁預警', tag: '現金安全線' },
      leap: { label: '資產躍階籤', short: '資產躍階', tag: '淨資產座標' },
      runway: { label: '裸辭續航籤', short: '裸辭續航', tag: '生存跑道' },
      freedom: { label: '負債解放日', short: '解放倒數', tag: '月付歸零' },
    },
    archetypes: {
      tightrope: {
        name: '高空走鋼索型',
        badge: '暗礁預警',
        desc: '全年未必入不敷出，但大額節點或月付壓頂，某一天會提前擊穿現金底線。',
      },
      bleeding: {
        name: '隱形失血消耗型',
        badge: '持續失血',
        desc: '目前固定開銷與負債略高於穩定入帳，現金正在緩慢下滑，需要儘快止血。',
      },
      phoenix: {
        name: '熬過暗礁起飛型',
        badge: '先苦後甜',
        desc: '前期被月付緊繃壓著跑，只要安全跨過債務清零日，現金流將迎來斷層式起飛。',
      },
      snowball: {
        name: '穩步複利雪球型',
        badge: '向上躍階',
        desc: '每月都有清晰正向結餘，時間站在你這邊，資產躍階只是確切日期問題。',
      },
      fortress: {
        name: '現金堡壘安全型',
        badge: '極強韌性',
        desc: '手裡有充足現金跑道且無穿底風險，面對突發黑天鵝或主動空窗也能游刃有餘。',
      },
    },
    gradeLabel: '財務韌性評級',
    privacyLabels: {
      zero_money: '零金額脫敏',
      fuzzy_tier: '量級模糊',
      full_amount: '完整實數',
    },
    aspectLabels: {
      portrait: '9:16 豎版海報',
      square: '1:1 群聊方圖',
    },
    themeDark: '暗黑質感',
    themeLight: '暖白出版',
    downloadPosterBtn: '儲存命運籤海報 PNG',
    copyLinkBtn: '複製快測連結',
    copiedLinkBtn: '已複製，發給朋友測測',
    retakeQuizBtn: '重改 5 題答案',
    importToLedgerBtn: '一鍵轉為完整預流帳本 · 精確到每一天',
    importToLedgerSub: '剛填的收支自動入帳，無需重填 · 立刻補充年終獎、測買車/裸辭沙盤與斬殺線救援',
    fromLedgerBanner: '基於目前真實帳本即時推演',
    switchToQuizBtn: '30 秒快測體驗',
    qrPromptTitle: '掃碼 30 秒測你的命運籤',
    qrPromptSub: '多久破產 · 何時資產躍階 · 裸辭撐幾天',
    posterFootSlogan: '預流 · 不勸你省錢，只幫你算清哪一天會缺錢、哪一天會起飛',
    cardCopy: {
      reefDangerTitle: (d) => `${d} 天後觸及現金暗礁`,
      reefDangerSub: (date) => `按目前活法，預計 ${date} 帳面現金首次跌破零線`,
      reefSafeTitle: '未來 5 年零穿底風險',
      reefSafeSub: '全程現金保持在安全水位之上，節奏穩健',
      reefTightTitle: (d) => `${d} 天後逼近安全備用線`,
      reefTightSub: (date) => `預計 ${date} 跌破安全墊，但帳面尚未穿底`,
      reefRescueMonthly: (amt) => `破局座標：每月多留 ${amt}，暗礁直接消失`,
      reefRescueLump: (amt) => `或提前準備 ${amt} 一次性緩衝金即可平穩跨過`,
      reefRescueZeroMoney: '破局座標：微調 1 筆非剛性支出或補足緩衝即可安全渡劫',
      reefMinLabel: '全程最低水位',
      leapReachedTitle: (dur) => `距躍階還剩 ${dur}`,
      leapReachedSub: (target, date) => `按目前節奏，預計 ${date} 淨資產突破 ${target}`,
      leapUnreachableTitle: '目前節奏暫未觸發躍階',
      leapUnreachableSub: '目前淨儲蓄為負或接近平衡，需要釋放負債或提升結餘率',
      leapPassiveNote: (m) => `複利奇點：第 ${m} 個月起，被動月收益首次超過固定開銷`,
      leapEnd5YLabel: '5 年預計淨資產',
      leapSteadyLabel: '穩態月淨增',
      runwayTitle: (d) => `裸辭可體面撐 ${d} 天`,
      runwaySub: (m) => `約 ${m} 個月 · 零收入下覆蓋剛性開支與必還月付`,
      runwayLeanNote: (d) => `若切換省錢緊縮模式，續航可拉長至 ${d} 天`,
      runwayBurnLabel: '月均必花消耗',
      freedomHasDebtTitle: (d) => `距負債清零還剩 ${d} 天`,
      freedomHasDebtSub: (date) => `預計 ${date} 卸下全部月付重擔`,
      freedomBoostZeroMoney: (pct) => `解放後每月自由現金流暴漲 +${pct}%`,
      freedomBoostWithMoney: (amt, pct) => `解放後每月憑空多出 +${amt}（自由度 +${pct}%）`,
      freedomNoDebtTitle: '零負債 · 輕裝前行',
      freedomNoDebtSub: '目前無分期或貸款拖累，每一分結餘都屬於你自己',
      curveCashLabel: '現金軌跡',
      curveNetWorthLabel: '淨資產走勢',
      privacyMaskedBadge: '隱私脫敏 · 隱藏具體金額',
    },
    fuzzyAmount: (n) => {
      const a = Math.abs(n);
      if (a < 10_000) return '千元級';
      if (a < 100_000) return '萬元級';
      if (a < 500_000) return '十萬級';
      if (a < 1_000_000) return '半百萬級';
      if (a < 10_000_000) return '百萬級';
      return '千萬級';
    },
    formatDurationMonths: (months) => {
      if (months < 12) return `${months} 個月`;
      const y = Math.floor(months / 12);
      const m = months % 12;
      return m === 0 ? `${y} 年` : `${y} 年 ${m} 個月`;
    },
    formatTierLabel: (tierKey, amount, symbol) => {
      if (tierKey === '10w') return `${symbol}10萬`;
      if (tierKey === '30w') return `${symbol}30萬`;
      if (tierKey === '50w') return `${symbol}50萬`;
      if (tierKey === '100w') return `${symbol}100萬`;
      if (tierKey === '300w') return `${symbol}300萬`;
      if (tierKey === '500w') return `${symbol}500萬`;
      if (tierKey === '1000w') return `${symbol}1000萬`;
      return `${symbol}${Math.round(amount / 10000)}萬`;
    },
  },

  'en-US': {
    brandName: 'Yuliu',
    brandTagline: 'Daily Cashflow Forecast',
    quizBadge: '30-Sec Financial Fate Check',
    quizTitle: 'At your current pace, when do you run dry — or level up?',
    quizSubtitle: '5 quick numbers · No sign-up · 100% local daily simulation',
    stepOf: (c, t) => `Step ${c} of ${t}`,
    backBtn: 'Back',
    nextBtn: 'Next',
    revealBtn: 'Reveal My Fate Card',
    skipDebtBtn: 'Debt-free, skip ahead →',
    customAmountPlaceholder: 'Enter custom amount',
    monthsUnit: 'mo',
    daysUnit: 'days',
    perMonthUnit: '/mo',
    steps: {
      cashTitle: 'How much liquid cash do you have on hand right now?',
      cashSub: 'Checking, savings, or money-market funds ready to spend',
      cashChips: [
        { label: 'Near Empty', value: '2000' },
        { label: 'Starter Cushion', value: '15000' },
        { label: 'Solid Buffer', value: '50000' },
        { label: 'Deep Reserve', value: '150000' },
        { label: 'Fortress Base', value: '400000' },
      ],
      incomeTitle: 'What is your steady monthly take-home income?',
      incomeSub: 'After-tax salary or reliable recurring inflows',
      incomeChips: [
        { label: 'Early Career', value: '6000' },
        { label: 'Steady Pro', value: '10000' },
        { label: 'Mid-Senior', value: '18000' },
        { label: 'High Earner', value: '30000' },
        { label: 'Top Tier', value: '50000' },
      ],
      expenseTitle: 'How much are your fixed monthly rent & living costs?',
      expenseSub: 'Essentials you pay every month (excluding debt installments)',
      expenseRatioLabels: ['Frugal 35%', 'Balanced 55%', 'Comfort 75%', 'Paycheck-to-Paycheck 95%', 'Overspending 110%'],
      debtTitle: 'Any active installments, car loan, or mortgage?',
      debtSub: 'See your exact debt-freedom date & how much cashflow unlocks',
      debtNoneTitle: 'Zero debt — traveling light',
      debtNoneSub: 'Skip straight to the final step',
      debtPresets: [
        { label: 'Small Installment', sub: '2,000/mo · 12 mo left', monthly: '2000', months: 12 },
        { label: 'Car / Mid Loan', sub: '4,500/mo · 24 mo left', monthly: '4500', months: 24 },
        { label: 'Heavy Squeeze', sub: '6,500/mo · 18 mo left', monthly: '6500', months: 18 },
        { label: 'Long Mortgage', sub: '7,500/mo · Long-term', monthly: '7500', months: 120 },
      ],
      debtCustomMonthly: 'Monthly payment',
      debtCustomMonths: 'Months left',
      goalTitle: 'Final step: pick the future timeline you want to test',
      goalSub: 'Our daily engine projects your exact reefs & milestones over 5–10 years',
      goalBaselineTitle: 'Stay on Current Pace',
      goalBaselineSub: 'See whether a cash reef or wealth leap comes first',
      goalInvestTitle: 'Monthly Compounding DCA',
      goalInvestSub: 'Test how compounding accelerates your asset leap',
      goalInvestMonthlyLabel: 'Monthly DCA',
      goalInvestAprLabel: 'Est. Annual %',
      goalBigSpendTitle: 'Test a Big Upcoming Spend',
      goalBigSpendSub: 'Car, wedding, travel, or remodel — will cash survive?',
      goalBigSpendAmountLabel: 'Planned Cost',
      goalBigSpendWhenLabel: 'Months from now',
      targetTierTitle: 'Your Next Wealth Milestone',
    },
    tabs: {
      reef: { label: 'Cash Reef', short: 'Cash Reef', tag: 'Safety Line' },
      leap: { label: 'Wealth Leap', short: 'Wealth Leap', tag: 'Net Worth ETA' },
      runway: { label: 'Quit Runway', short: 'Quit Runway', tag: 'Survival Days' },
      freedom: { label: 'Debt Freedom', short: 'Debt-Free', tag: 'Relief Date' },
    },
    archetypes: {
      tightrope: {
        name: 'Tightrope Walker',
        badge: 'Reef Alert',
        desc: 'Annual totals may look fine, yet lumpy bills or installments breach cash on a specific date.',
      },
      bleeding: {
        name: 'Silent Drift',
        badge: 'Slow Drain',
        desc: 'Fixed outflows slightly outpace steady inflows — cash is slowly eroding unless tuned.',
      },
      phoenix: {
        name: 'Rebound Phoenix',
        badge: 'Squeeze → Soar',
        desc: 'Payments pinch tight early on, but once installments clear, monthly free cashflow surges.',
      },
      snowball: {
        name: 'Compound Snowball',
        badge: 'Leveling Up',
        desc: 'Steady monthly surplus puts time on your side — your next wealth tier has a real ETA.',
      },
      fortress: {
        name: 'Cash Fortress',
        badge: 'High Resilience',
        desc: 'Deep liquid runway and zero reef risk — ready for black swans or a bold sabbatical.',
      },
    },
    gradeLabel: 'Resilience Grade',
    privacyLabels: {
      zero_money: 'Zero-Money Mask',
      fuzzy_tier: 'Rough Tier',
      full_amount: 'Exact Numbers',
    },
    aspectLabels: {
      portrait: '9:16 Story',
      square: '1:1 Square',
    },
    themeDark: 'Obsidian',
    themeLight: 'Editorial',
    downloadPosterBtn: 'Save Fate Card PNG',
    copyLinkBtn: 'Copy Quiz Link',
    copiedLinkBtn: 'Copied! Share with friends',
    retakeQuizBtn: 'Edit 5 Answers',
    importToLedgerBtn: 'Convert to Full Yuliu Ledger · Plan Down to the Day',
    importToLedgerSub: 'Your 5 answers import automatically — add bonuses, test decisions & kill-line rescue',
    fromLedgerBanner: 'Live forecast from your full ledger',
    switchToQuizBtn: '30-Sec Quick Quiz',
    qrPromptTitle: 'Scan for your 30-sec Fate Card',
    qrPromptSub: 'Cash reef · Wealth leap · Quit-job runway',
    posterFootSlogan: 'Yuliu · No preaching. Just the exact day cash runs tight — or takes off.',
    cardCopy: {
      reefDangerTitle: (d) => `Cash Reef in ${d} Days`,
      reefDangerSub: (date) => `At this pace, balance first crosses below zero on ${date}`,
      reefSafeTitle: 'Zero Cash-Out Risk (5Y)',
      reefSafeSub: 'Liquid balance stays safely above zero across the horizon',
      reefTightTitle: (d) => `Reserve Dip in ${d} Days`,
      reefTightSub: (date) => `Cash dips below reserve on ${date}, but stays positive`,
      reefRescueMonthly: (amt) => `Fix lever: free up ${amt}/mo to erase the reef completely`,
      reefRescueLump: (amt) => `Or add a ${amt} one-time buffer to cross smoothly`,
      reefRescueZeroMoney: 'Fix lever: trimming 1 non-rigid cost or adding buffer clears the reef',
      reefMinLabel: 'Lowest Point',
      leapReachedTitle: (dur) => `Milestone in ${dur}`,
      leapReachedSub: (target, date) => `Projected to cross ${target} net worth by ${date}`,
      leapUnreachableTitle: 'Milestone Not Yet in Sight',
      leapUnreachableSub: 'Net savings are flat or negative — clear debt or widen surplus first',
      leapPassiveNote: (m) => `Inflection: Month ${m} passive return exceeds monthly living costs`,
      leapEnd5YLabel: '5-Year Net Worth',
      leapSteadyLabel: 'Steady Monthly Gain',
      runwayTitle: (d) => `Quit-Job Runway: ${d} Days`,
      runwaySub: (m) => `~${m} months covering living costs & mandatory payments at zero income`,
      runwayLeanNote: (d) => `Switch to lean living mode to stretch runway to ${d} days`,
      runwayBurnLabel: 'Monthly Essential Burn',
      freedomHasDebtTitle: (d) => `Debt-Free in ${d} Days`,
      freedomHasDebtSub: (date) => `Final installment clears on ${date}`,
      freedomBoostZeroMoney: (pct) => `Monthly free cashflow jumps +${pct}% afterward`,
      freedomBoostWithMoney: (amt, pct) => `Unlocks +${amt}/mo (+${pct}% free cashflow boost)`,
      freedomNoDebtTitle: '100% Debt-Free Now',
      freedomNoDebtSub: 'Zero installment drag — every cent of surplus compounds for you',
      curveCashLabel: 'Cash Curve',
      curveNetWorthLabel: 'Net Worth Curve',
      privacyMaskedBadge: 'Privacy Mode · Exact Amounts Hidden',
    },
    fuzzyAmount: (n) => {
      const a = Math.abs(n);
      if (a < 10_000) return '4-Figure';
      if (a < 100_000) return '5-Figure';
      if (a < 1_000_000) return '6-Figure';
      if (a < 10_000_000) return '7-Figure';
      return '8-Figure+';
    },
    formatDurationMonths: (months) => {
      if (months < 12) return `${months} mo`;
      const y = Math.floor(months / 12);
      const m = months % 12;
      return m === 0 ? `${y} yr` : `${y}y ${m}m`;
    },
    formatTierLabel: (tierKey, amount, symbol) => {
      if (tierKey === '10w') return `${symbol}100K`;
      if (tierKey === '30w') return `${symbol}300K`;
      if (tierKey === '50w') return `${symbol}500K`;
      if (tierKey === '100w') return `${symbol}1M`;
      if (tierKey === '300w') return `${symbol}3M`;
      if (tierKey === '500w') return `${symbol}5M`;
      if (tierKey === '1000w') return `${symbol}10M`;
      return `${symbol}${Math.round(amount / 1000)}K`;
    },
  },

  'ja-JP': {
    brandName: '予流 Yuliu',
    brandTagline: '日次キャッシュフロー予測',
    quizBadge: '30秒 財務運命カード',
    quizTitle: '今の生活ペースだと、何日後に資金枯渇・資産ステップアップ？',
    quizSubtitle: '5つの数字を選ぶだけ・登録不要・完全ローカル日次計算',
    stepOf: (c, t) => `ステップ ${c} / ${t}`,
    backBtn: '戻る',
    nextBtn: '次へ',
    revealBtn: '運命カードを見る',
    skipDebtBtn: 'ローンなし・スキップ →',
    customAmountPlaceholder: '金額を入力',
    monthsUnit: 'ヶ月',
    daysUnit: '日',
    perMonthUnit: '/月',
    steps: {
      cashTitle: '今すぐ使える手元現金・預金はいくらありますか？',
      cashSub: '普通預金など緊急時にすぐ動かせる資金',
      cashChips: [
        { label: 'ギリギリ', value: '2000' },
        { label: '少し余裕', value: '15000' },
        { label: '堅実準備', value: '50000' },
        { label: '潤沢資金', value: '150000' },
        { label: '盤石ベース', value: '400000' },
      ],
      incomeTitle: '毎月の安定した手取り収入はおよそいくら？',
      incomeSub: '給与や継続的な副収入',
      incomeChips: [
        { label: 'スタート', value: '6000' },
        { label: '標準', value: '10000' },
        { label: '中堅', value: '18000' },
        { label: '高収入', value: '30000' },
        { label: 'トップ層', value: '50000' },
      ],
      expenseTitle: '毎月の家賃＋固定生活費は合計いくら？',
      expenseSub: 'ローン返済を除いた毎月の必須支出',
      expenseRatioLabels: ['節約 35%', '堅実 55%', 'ゆとり 75%', 'ギリギリ 95%', '赤字 110%'],
      debtTitle: '返済中の分割払い・車ローン・住宅ローンはありますか？',
      debtSub: '完済日と解放される毎月の自由資金を算出します',
      debtNoneTitle: 'ローン・分割なし',
      debtNoneSub: 'スキップして最後のステップへ',
      debtPresets: [
        { label: '小額分割', sub: '月 2,000 · 残12回', monthly: '2000', months: 12 },
        { label: '車・中型ローン', sub: '月 4,500 · 残24回', monthly: '4500', months: 24 },
        { label: '返済負荷高め', sub: '月 6,500 · 残18回', monthly: '6500', months: 18 },
        { label: '長期住宅ローン', sub: '月 7,500 · 長期', monthly: '7500', months: 120 },
      ],
      debtCustomMonthly: '毎月の返済額',
      debtCustomMonths: '残り回数（ヶ月）',
      goalTitle: '最後：試したい未来ルートを選択',
      goalSub: '5〜10年先の日次キャッシュフローを瞬時に試算します',
      goalBaselineTitle: '現状のままシミュレーション',
      goalBaselineSub: '暗礁と目標到達のどちらが先に来るか確認',
      goalInvestTitle: '毎月コツコツ積立投資',
      goalInvestSub: '複利で資産到達がどれだけ早まるか測定',
      goalInvestMonthlyLabel: '毎月積立額',
      goalInvestAprLabel: '想定年率 %',
      goalBigSpendTitle: '予定している大きな出費を検証',
      goalBigSpendSub: '車購入・結婚・旅行などで資金が耐えられるか確認',
      goalBigSpendAmountLabel: '予定金額',
      goalBigSpendWhenLabel: '何ヶ月後',
      targetTierTitle: '次の資産ステップ目標',
    },
    tabs: {
      reef: { label: '暗礁カウントダウン', short: '暗礁警戒', tag: '安全ライン' },
      leap: { label: '資産躍進カード', short: '資産躍進', tag: '純資産到達' },
      runway: { label: '退職サバイバル', short: '退職耐久', tag: '生存日数' },
      freedom: { label: '完済解放日', short: '完済まで', tag: '返済ゼロ' },
    },
    archetypes: {
      tightrope: {
        name: '綱渡り警戒タイプ',
        badge: '暗礁警戒',
        desc: '年間収支が均衡でも、大きな支払いや返済が重なる特定日に残高が底を突きます。',
      },
      bleeding: {
        name: 'じわじわ流出タイプ',
        badge: '緩やか減少',
        desc: '固定支出が収入をわずかに上回っており、早めの収支バランス調整が必要です。',
      },
      phoenix: {
        name: '暗礁突破・急上昇タイプ',
        badge: 'V字回復',
        desc: '前半は返済で引き締まりますが、完済日を境に自由資金が一気に解放されます。',
      },
      snowball: {
        name: '複利スノーボールタイプ',
        badge: '着実成長',
        desc: '毎月の黒字が味方になり、目標資産到達は明確なカウントダウン段階です。',
      },
      fortress: {
        name: '現金要塞・高耐性タイプ',
        badge: '鉄壁耐性',
        desc: '十分な現金ランウェイとゼロ枯渇リスク。突発事態にも動じない盤石な体質です。',
      },
    },
    gradeLabel: '財務耐性ランク',
    privacyLabels: {
      zero_money: '金額完全非表示',
      fuzzy_tier: '桁数ぼかし',
      full_amount: '実数表示',
    },
    aspectLabels: {
      portrait: '9:16 縦長ポスター',
      square: '1:1 正方形カード',
    },
    themeDark: 'ダーク',
    themeLight: 'ライト',
    downloadPosterBtn: '運命カードPNGを保存',
    copyLinkBtn: '診断リンクをコピー',
    copiedLinkBtn: 'コピーしました！友達へ共有',
    retakeQuizBtn: '5問をやり直す',
    importToLedgerBtn: 'このまま本帳簿へ取り込み・日次で精密計画',
    importToLedgerSub: '入力済みデータを自動反映・賞与や購入シミュレーションへ即移行',
    fromLedgerBanner: '現在の帳簿からリアルタイム算出',
    switchToQuizBtn: '30秒クイック診断',
    qrPromptTitle: 'QRで30秒診断',
    qrPromptSub: '資金暗礁・資産到達・退職耐久',
    posterFootSlogan: '予流 · 節約の説教はしない。欠ける日と跳ねる日を正確に映すだけ。',
    cardCopy: {
      reefDangerTitle: (d) => `${d}日後に現金の暗礁へ`,
      reefDangerSub: (date) => `このペースでは ${date} に残高が初めてマイナスになります`,
      reefSafeTitle: '今後5年間 枯渇リスクゼロ',
      reefSafeSub: '全期間を通して安全水位を維持する安定ペースです',
      reefTightTitle: (d) => `${d}日後に予備ラインへ接近`,
      reefTightSub: (date) => `${date} に予備費を下回りますがマイナスは回避します`,
      reefRescueMonthly: (amt) => `回避ライン：毎月 ${amt} 余裕を増やすと暗礁は消滅`,
      reefRescueLump: (amt) => `または ${amt} の一時バッファ準備で安全通過`,
      reefRescueZeroMoney: '回避ライン：非必須支出1件の調整か一時バッファで安全通過',
      reefMinLabel: '全期間最低残高',
      leapReachedTitle: (dur) => `目標到達まで ${dur}`,
      leapReachedSub: (target, date) => `現在ペースで ${date} に純資産 ${target} を突破予定`,
      leapUnreachableTitle: '現在ペースでは未到達',
      leapUnreachableSub: '純貯蓄がマイナスまたは均衡状態です。収支改善で軌道修正できます',
      leapPassiveNote: (m) => `複利転換点：${m}ヶ月目に運用月益が固定生活費を上回ります`,
      leapEnd5YLabel: '5年後純資産予測',
      leapSteadyLabel: '定常月間純増',
      runwayTitle: (d) => `無収入でも ${d}日 生存可能`,
      runwaySub: (m) => `約 ${m}ヶ月・固定生活費と必須返済をカバー`,
      runwayLeanNote: (d) => `節約モードに切り替えれば ${d}日 まで延長可能`,
      runwayBurnLabel: '月間必須消費',
      freedomHasDebtTitle: (d) => `完済解放まで残り ${d}日`,
      freedomHasDebtSub: (date) => `${date} にすべての分割・ローン返済が完了予定`,
      freedomBoostZeroMoney: (pct) => `解放後は毎月の自由資金が +${pct}% ジャンプ`,
      freedomBoostWithMoney: (amt, pct) => `解放後は毎月 +${amt} 解放（自由度 +${pct}%）`,
      freedomNoDebtTitle: '無借金・身軽な状態',
      freedomNoDebtSub: '返済負担ゼロ。毎月の黒字がそのまま資産になります',
      curveCashLabel: '現金推移',
      curveNetWorthLabel: '純資産推移',
      privacyMaskedBadge: 'プライバシー保護・金額非表示',
    },
    fuzzyAmount: (n) => {
      const a = Math.abs(n);
      if (a < 10_000) return '数千クラス';
      if (a < 100_000) return '数万クラス';
      if (a < 1_000_000) return '数十万クラス';
      if (a < 10_000_000) return '数百万クラス';
      return '千万クラス';
    },
    formatDurationMonths: (months) => {
      if (months < 12) return `${months}ヶ月`;
      const y = Math.floor(months / 12);
      const m = months % 12;
      return m === 0 ? `${y}年` : `${y}年${m}ヶ月`;
    },
    formatTierLabel: (tierKey, amount, symbol) => {
      if (tierKey === '10w') return `${symbol}10万`;
      if (tierKey === '30w') return `${symbol}30万`;
      if (tierKey === '50w') return `${symbol}50万`;
      if (tierKey === '100w') return `${symbol}100万`;
      if (tierKey === '300w') return `${symbol}300万`;
      if (tierKey === '500w') return `${symbol}500万`;
      if (tierKey === '1000w') return `${symbol}1000万`;
      return `${symbol}${Math.round(amount / 10000)}万`;
    },
  },

  'ko-KR': {
    brandName: '예류 Yuliu',
    brandTagline: '일별 현금흐름 예측',
    quizBadge: '30초 재무 운명 카드',
    quizTitle: '지금 생활 페이스라면 언제 바닥나거나 자산 도약할까?',
    quizSubtitle: '숫자 5개만 선택 · 가입 없음 · 100% 로컬 일별 시뮬레이션',
    stepOf: (c, t) => `${c} / ${t} 단계`,
    backBtn: '이전',
    nextBtn: '다음',
    revealBtn: '내 운명 카드 확인하기',
    skipDebtBtn: '부채 없음, 건너뛰기 →',
    customAmountPlaceholder: '직접 금액 입력',
    monthsUnit: '개월',
    daysUnit: '일',
    perMonthUnit: '/월',
    steps: {
      cashTitle: '지금 당장 쓸 수 있는 현금·예금은 어느 정도인가요?',
      cashSub: '입출금 통장, 비상금 등 즉시 동원 가능한 자금',
      cashChips: [
        { label: '바닥 직전', value: '2000' },
        { label: '소폭 여유', value: '15000' },
        { label: '안정 준비', value: '50000' },
        { label: '넉넉한 현금', value: '150000' },
        { label: '탄탄한 기반', value: '400000' },
      ],
      incomeTitle: '매월 안정적으로 들어오는 실수령액은 얼마인가요?',
      incomeSub: '세후 급여 또는 꾸준한 정기 수입',
      incomeChips: [
        { label: '사회초년', value: '6000' },
        { label: '표준 직장인', value: '10000' },
        { label: '중견 연차', value: '18000' },
        { label: '고소득 구간', value: '30000' },
        { label: '상위 소득', value: '50000' },
      ],
      expenseTitle: '매월 월세 + 고정 생활비는 총 얼마인가요?',
      expenseSub: '할부·대출을 제외한 매월 필수 고정 지출',
      expenseRatioLabels: ['절약 35%', '안정 55%', '여유 75%', '빠듯함 95%', '적자 110%'],
      debtTitle: '현재 갚고 있는 할부·차량·주택 대출이 있나요?',
      debtSub: '완납일과 해방 후 늘어나는 자유 현금흐름을 계산합니다',
      debtNoneTitle: '할부·대출 없음, 가볍게 출발',
      debtNoneSub: '이 단계를 건너뛰고 마지막 단계로 이동',
      debtPresets: [
        { label: '소액 할부', sub: '월 2,000 · 12회 남음', monthly: '2000', months: 12 },
        { label: '차량·중형 대출', sub: '월 4,500 · 24회 남음', monthly: '4500', months: 24 },
        { label: '고부담 상환', sub: '월 6,500 · 18회 남음', monthly: '6500', months: 18 },
        { label: '장기 주담대', sub: '월 7,500 · 장기', monthly: '7500', months: 120 },
      ],
      debtCustomMonthly: '월 상환액',
      debtCustomMonths: '남은 개월 수',
      goalTitle: '마지막: 확인하고 싶은 미래 시나리오를 고르세요',
      goalSub: '향후 5~10년의 암초일과 자산 도약 시점을 즉시 계산합니다',
      goalBaselineTitle: '현재 페이스 그대로 예측',
      goalBaselineSub: '위험 구간과 목표 달성 중 무엇이 먼저 오는지 확인',
      goalInvestTitle: '매월 복리 적립식 투자',
      goalInvestSub: '복리 효과가 자산 도약을 얼마나 앞당기는지 측정',
      goalInvestMonthlyLabel: '월 적립액',
      goalInvestAprLabel: '예상 연수익 %',
      goalBigSpendTitle: '예정된 목돈 지출 테스트',
      goalBigSpendSub: '차량 구매·결혼·여행 등 큰 지출에도 안전한지 점검',
      goalBigSpendAmountLabel: '예상 지출액',
      goalBigSpendWhenLabel: '몇 개월 뒤',
      targetTierTitle: '다음 자산 도약 목표',
    },
    tabs: {
      reef: { label: '암초 카운트다운', short: '암초 경보', tag: '안전선' },
      leap: { label: '자산 도약 카드', short: '자산 도약', tag: '순자산 목표' },
      runway: { label: '퇴사 생존력', short: '퇴사 생존', tag: '생존 일수' },
      freedom: { label: '부채 해방일', short: '해방 D-Day', tag: '상환 종료' },
    },
    archetypes: {
      tightrope: {
        name: '외줄타기 경계형',
        badge: '암초 경보',
        desc: '연간 합계는 비슷해도 큰 지출·할부가 겹치는 특정 날짜에 잔고가 바닥을 칩니다.',
      },
      bleeding: {
        name: '서서히 유출형',
        badge: '지속 유출',
        desc: '고정 지출이 수입을 조금씩 앞서고 있어 빠른 현금흐름 점검이 필요합니다.',
      },
      phoenix: {
        name: '고비 돌파 급상승형',
        badge: '선고후락',
        desc: '초반엔 상환 압박이 크지만 완납일을 넘기면 월 여유 자금이 폭발적으로 늘어납니다.',
      },
      snowball: {
        name: '복리 눈덩이 성장형',
        badge: '상승 도약',
        desc: '매월 흑자가 꾸준히 쌓여 시간이 내 편이 되는 안정적 자산 도약 궤도입니다.',
      },
      fortress: {
        name: '현금 요새 안정형',
        badge: '최강 방어력',
        desc: '충분한 비상금 활주로와 제로 고갈 리스크로 갑작스러운 변수에도 여유롭습니다.',
      },
    },
    gradeLabel: '재무 회복탄력성 등급',
    privacyLabels: {
      zero_money: '금액 완전 숨김',
      fuzzy_tier: '단위 블러',
      full_amount: '실제 금액',
    },
    aspectLabels: {
      portrait: '9:16 세로 포스터',
      square: '1:1 정사각형',
    },
    themeDark: '다크',
    themeLight: '라이트',
    downloadPosterBtn: '운명 카드 PNG 저장',
    copyLinkBtn: '테스트 링크 복사',
    copiedLinkBtn: '복사 완료! 친구에게 공유',
    retakeQuizBtn: '5문항 다시 수정',
    importToLedgerBtn: '정식 예류 장부로 변환 · 하루 단위 정밀 계획',
    importToLedgerSub: '방금 입력한 수치를 자동 반영 · 보너스, 구매 시뮬레이션, 비상 구조까지 확장',
    fromLedgerBanner: '현재 실제 장부 기준 실시간 예측',
    switchToQuizBtn: '30초 빠른 테스트',
    qrPromptTitle: 'QR로 30초 내 운명 카드 측정',
    qrPromptSub: '현금 암초 · 자산 도약 · 퇴사 생존일',
    posterFootSlogan: '예류 · 절약을 강요하지 않습니다. 돈이 부족할 날과 도약할 날만 정확히 계산합니다.',
    cardCopy: {
      reefDangerTitle: (d) => `${d}일 후 현금 암초 도달`,
      reefDangerSub: (date) => `현재 페이스라면 ${date} 잔고가 처음 마이너스로 전환됩니다`,
      reefSafeTitle: '향후 5년 바닥 위험 제로',
      reefSafeSub: '전 구간 안전 수위를 유지하는 탄탄한 흐름입니다',
      reefTightTitle: (d) => `${d}일 후 비상금선 근접`,
      reefTightSub: (date) => `${date} 비상금선 아래로 내려가나 마이너스는 피합니다`,
      reefRescueMonthly: (amt) => `돌파 좌표: 매월 ${amt}만 더 남기면 암초가 사라집니다`,
      reefRescueLump: (amt) => `또는 ${amt} 비상 버퍼를 확보하면 무사 통과합니다`,
      reefRescueZeroMoney: '돌파 좌표: 비필수 지출 1건 조정이나 버퍼 확보로 안전 통과',
      reefMinLabel: '전 구간 최저 잔고',
      leapReachedTitle: (dur) => `도약까지 ${dur} 남음`,
      leapReachedSub: (target, date) => `현재 속도로 ${date} 순자산 ${target} 돌파 예상`,
      leapUnreachableTitle: '현재 페이스론 목표 미도달',
      leapUnreachableSub: '순저축이 적자 또는 보합권입니다. 부채 정리나 흑자 확대가 필요합니다',
      leapPassiveNote: (m) => `복리 변곡점: ${m}개월 차부터 투자 월수익이 고정 생활비를 추월`,
      leapEnd5YLabel: '5년 후 예상 순자산',
      leapSteadyLabel: '월평균 순증가',
      runwayTitle: (d) => `퇴사 후 ${d}일 생존 가능`,
      runwaySub: (m) => `약 ${m}개월 · 무수입 기준 필수 생활비 + 상환액 커버`,
      runwayLeanNote: (d) => `긴축 절약 모드 전환 시 최대 ${d}일까지 연장`,
      runwayBurnLabel: '월 필수 소진액',
      freedomHasDebtTitle: (d) => `부채 청산까지 ${d}일`,
      freedomHasDebtSub: (date) => `${date} 모든 할부·대출 상환 종료 예정`,
      freedomBoostZeroMoney: (pct) => `해방 후 매월 자유 현금흐름 +${pct}% 급증`,
      freedomBoostWithMoney: (amt, pct) => `해방 후 매월 +${amt} 확보 (여유도 +${pct}%)`,
      freedomNoDebtTitle: '무부채 · 가벼운 출발',
      freedomNoDebtSub: '상환 부담 제로. 매월 남는 흑자가 온전히 내 자산이 됩니다',
      curveCashLabel: '현금 흐름',
      curveNetWorthLabel: '순자산 추이',
      privacyMaskedBadge: '프라이버시 모드 · 금액 숨김',
    },
    fuzzyAmount: (n) => {
      const a = Math.abs(n);
      if (a < 10_000) return '천 단위';
      if (a < 100_000) return '만 단위';
      if (a < 1_000_000) return '십만 단위';
      if (a < 10_000_000) return '백만 단위';
      return '천만 단위';
    },
    formatDurationMonths: (months) => {
      if (months < 12) return `${months}개월`;
      const y = Math.floor(months / 12);
      const m = months % 12;
      return m === 0 ? `${y}년` : `${y}년 ${m}개월`;
    },
    formatTierLabel: (tierKey, amount, symbol) => {
      if (tierKey === '10w') return `${symbol}10만`;
      if (tierKey === '30w') return `${symbol}30만`;
      if (tierKey === '50w') return `${symbol}50만`;
      if (tierKey === '100w') return `${symbol}100만`;
      if (tierKey === '300w') return `${symbol}300만`;
      if (tierKey === '500w') return `${symbol}500만`;
      if (tierKey === '1000w') return `${symbol}1000만`;
      return `${symbol}${Math.round(amount / 10000)}만`;
    },
  },
};

export function getFateLocale(lang: LangMode): FateLocalePack {
  return PACKS[lang] ?? PACKS['zh-CN'];
}

export function formatPosterAmount(
  rawAmount: number | string,
  privacy: PosterPrivacyMode,
  lang: LangMode,
  currencySymbol: string,
): string {
  const num = Number(rawAmount) || 0;
  const pack = getFateLocale(lang);
  if (privacy === 'zero_money') return '•••';
  if (privacy === 'fuzzy_tier') return pack.fuzzyAmount(num);
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  if (abs >= 100_000 && (lang === 'zh-CN' || lang === 'zh-TW' || lang === 'ja-JP')) {
    const unit = lang === 'zh-TW' ? '萬' : '万';
    return `${sign}${currencySymbol}${(abs / 10_000).toFixed(abs >= 1_000_000 ? 1 : 2).replace(/\.00$/, '')}${unit}`;
  }
  if (abs >= 100_000 && lang === 'ko-KR') {
    return `${sign}${currencySymbol}${(abs / 10_000).toFixed(1).replace(/\.0$/, '')}만`;
  }
  if (abs >= 1_000_000 && lang === 'en-US') {
    return `${sign}${currencySymbol}${(abs / 1_000_000).toFixed(2).replace(/\.00$/, '')}M`;
  }
  if (abs >= 100_000 && lang === 'en-US') {
    return `${sign}${currencySymbol}${Math.round(abs / 1_000)}K`;
  }
  return `${sign}${currencySymbol}${Math.round(abs).toLocaleString('en-US')}`;
}
