export type LangMode = 'zh-CN' | 'zh-TW' | 'en-US' | 'ja-JP' | 'ko-KR';

export const LANGUAGE_OPTIONS: Array<{ id: LangMode; label: string; native: string }> = [
  { id: 'zh-CN', label: '简体中文', native: '简体中文' },
  { id: 'zh-TW', label: '繁體中文', native: '繁體中文' },
  { id: 'en-US', label: 'English', native: 'English' },
  { id: 'ja-JP', label: '日本語', native: '日本語' },
  { id: 'ko-KR', label: '한국어', native: '한국어' },
];

export const DICT: Record<LangMode, Record<string, string>> = {
  'zh-CN': {
    brand: '预流',
    navOverview: '总览',
    navLedger: '账本',
    navTimeline: '日历',
    navTable: '明细',
    navProfile: '我的',
    navTools: '分析',
    realLedger: '真实账本',
    addEntry: '记一笔',
    quickCmd: '快记',
    shareData: '导出与分享',
    settings: '偏好设置',
    history: '历史版本',
    reconciled: '已核平',
    minSpendable: '最低可花余额',
    safe: '安全',
    belowReserve: '低于备用金',
    probPanelTitle: '概率情景分支',
    probSafetyRate: '达标安全概率',
    probEmpty: '将任意条目的概率设为 1%–99%，即可在此实时拖拽推演分支走势',
    probAllCertain: '当前均为确定项',
    expectedLine: '加权期望',
    optimisticLine: '乐观分支',
    pessimisticLine: '悲观分支',
    reserveLine: '备用金线',
    turningPoints: '还款结束释放',
    keyMilestones: '关键节点',
    manageLedger: '管理账本',
    newLedger: '新建账本',
    importData: '导入数据',
    loadDemo: '体验示例账本',
    themeLight: '明亮',
    themeDark: '暗黑',
    themeSystem: '跟随系统',
    powerSandboxTitle: '人生决策沙盘',
    powerSandboxSub: '买车 / 裸辞 / 还贷vs投资',
    powerStressTitle: '蒙特卡洛抗压体检',
    powerStressSub: '500次波动胜率 · 断薪跑道',
    powerCheckInTitle: '每月现实校准',
    powerCheckInSub: '1分钟填余额 · 看蝴蝶效应',
    powerPosterTitle: '生成脱敏海报',
    powerPosterSub: '一键导出高清体检 PNG',
  },
  'zh-TW': {
    brand: '預流',
    navOverview: '總覽',
    navLedger: '帳本',
    navTimeline: '日曆',
    navTable: '明細',
    navProfile: '我的',
    navTools: '分析',
    realLedger: '真實帳本',
    addEntry: '記一筆',
    quickCmd: '快記',
    shareData: '匯出與分享',
    settings: '偏好設定',
    history: '歷史版本',
    reconciled: '已核平',
    minSpendable: '最低可動用餘額',
    safe: '安全',
    belowReserve: '低於備用金',
    probPanelTitle: '機率情境分支',
    probSafetyRate: '達標安全機率',
    probEmpty: '將任意項目的機率設為 1%–99%，即可在此即時拖曳推演分支走勢',
    probAllCertain: '目前皆為確定項',
    expectedLine: '加權期望',
    optimisticLine: '樂觀分支',
    pessimisticLine: '悲觀分支',
    reserveLine: '備用金線',
    turningPoints: '還款結束釋放',
    keyMilestones: '關鍵節點',
    manageLedger: '管理帳本',
    newLedger: '新建帳本',
    importData: '匯入資料',
    loadDemo: '體驗範例帳本',
    themeLight: '明亮',
    themeDark: '暗黑',
    themeSystem: '跟隨系統',
    powerSandboxTitle: '人生決策沙盤',
    powerSandboxSub: '買車 / 裸辭 / 還貸vs投資',
    powerStressTitle: '蒙地卡羅抗壓健檢',
    powerStressSub: '500次波動勝率 · 斷薪跑道',
    powerCheckInTitle: '每月現實校準',
    powerCheckInSub: '1分鐘填餘額 · 看蝴蝶效應',
    powerPosterTitle: '產生脫敏海報',
    powerPosterSub: '一鍵匯出高畫質健檢 PNG',
  },
  'en-US': {
    brand: 'Yuliu',
    navOverview: 'Overview',
    navLedger: 'Ledger',
    navTimeline: 'Calendar',
    navTable: 'Table',
    navProfile: 'Me',
    navTools: 'Analysis',
    realLedger: 'Baseline',
    addEntry: 'Add Entry',
    quickCmd: 'Quick',
    shareData: 'Export & Share',
    settings: 'Settings',
    history: 'History',
    reconciled: 'Balanced',
    minSpendable: 'Lowest Spendable',
    safe: 'Safe',
    belowReserve: 'Below Reserve',
    probPanelTitle: 'Probability Branches',
    probSafetyRate: 'Safety Odds',
    probEmpty: 'Set any item probability between 1%–99% to drag & simulate branches live.',
    probAllCertain: 'All items certain',
    expectedLine: 'Expected',
    optimisticLine: 'Optimistic',
    pessimisticLine: 'Pessimistic',
    reserveLine: 'Reserve Floor',
    turningPoints: 'Debt Relief Milestones',
    keyMilestones: 'Key Checkpoints',
    manageLedger: 'Manage Ledger',
    newLedger: 'New Ledger',
    importData: 'Import Data',
    loadDemo: 'Try Sample Ledger',
    themeLight: 'Light',
    themeDark: 'Dark',
    themeSystem: 'System',
    powerSandboxTitle: 'Decision Sandbox',
    powerSandboxSub: 'Car / Sabbatical / Loan vs Invest',
    powerStressTitle: 'Monte Carlo Stress Test',
    powerStressSub: '500-path odds · Survival Runway',
    powerCheckInTitle: 'Reality Check-In',
    powerCheckInSub: '1-min balance sync · Butterfly effect',
    powerPosterTitle: 'Checkup Poster',
    powerPosterSub: 'Export private PNG card',
  },
  'ja-JP': {
    brand: '予流 Yuliu',
    navOverview: '概要',
    navLedger: '家計簿',
    navTimeline: 'カレンダー',
    navTable: '明細表',
    navProfile: 'マイページ',
    navTools: '分析',
    realLedger: 'ベースライン',
    addEntry: '項目を追加',
    quickCmd: 'クイック',
    shareData: '共有・出力',
    settings: '設定',
    history: '履歴',
    reconciled: '整合済',
    minSpendable: '最低余剰キャッシュ',
    safe: '安全',
    belowReserve: '予備費割れ',
    probPanelTitle: '確率シナリオ分岐',
    probSafetyRate: '安全達成確率',
    probEmpty: '項目の発生確率を 1%–99% に設定すると、ここで分岐をリアルタイム試算できます',
    probAllCertain: 'すべて確定項目',
    expectedLine: '加重期待値',
    optimisticLine: '楽観シナリオ',
    pessimisticLine: '悲観シナリオ',
    reserveLine: '予備費ライン',
    turningPoints: '返済完了による解放',
    keyMilestones: '重要チェックポイント',
    manageLedger: '帳簿を管理',
    newLedger: '新規作成',
    importData: 'インポート',
    loadDemo: 'サンプルを試す',
    themeLight: 'ライト',
    themeDark: 'ダーク',
    themeSystem: 'システム',
    powerSandboxTitle: '人生決断サンドボックス',
    powerSandboxSub: '購入 / 休職 / 繰上返済vs投資',
    powerStressTitle: 'モンテカルロ耐久診断',
    powerStressSub: '500回変動勝率・生存日数',
    powerCheckInTitle: '月次残高キャリブレーション',
    powerCheckInSub: '1分で実績同期・将来への影響',
    powerPosterTitle: '診断ポスター出力',
    powerPosterSub: '金額非表示の PNG カード保存',
  },
  'ko-KR': {
    brand: '예류 Yuliu',
    navOverview: '개요',
    navLedger: '가계부',
    navTimeline: '캘린더',
    navTable: '명세표',
    navProfile: '마이',
    navTools: '분석',
    realLedger: '기준 원장',
    addEntry: '항목 추가',
    quickCmd: '빠른입력',
    shareData: '내보내기·공유',
    settings: '환경설정',
    history: '기록',
    reconciled: '검증완료',
    minSpendable: '최저 가용현금',
    safe: '안전',
    belowReserve: '비상금 미달',
    probPanelTitle: '확률 시나리오 분기',
    probSafetyRate: '안전 달성 확률',
    probEmpty: '항목 확률을 1%–99%로 설정하면 여기서 분기 추이를 실시간 시뮬레이션합니다',
    probAllCertain: '모두 확정 항목',
    expectedLine: '가중 기댓값',
    optimisticLine: '낙관 분기',
    pessimisticLine: '비관 분기',
    reserveLine: '비상금 기준선',
    turningPoints: '할부 종료 여력 확보',
    keyMilestones: '주요 체크포인트',
    manageLedger: '원장 관리',
    newLedger: '새 원장',
    importData: '데이터 가져오기',
    loadDemo: '샘플 원장 체험',
    themeLight: '라이트',
    themeDark: '다크',
    themeSystem: '시스템',
    powerSandboxTitle: '인생 결정 샌드박스',
    powerSandboxSub: '차량·주택 / 휴직 / 상환vs투자',
    powerStressTitle: '몬테카를로 스트레스 진단',
    powerStressSub: '500회 변동 승률 · 생존 일수',
    powerCheckInTitle: '월간 현실 잔액 보정',
    powerCheckInSub: '1분 잔액 입력 · 나비효과 확인',
    powerPosterTitle: '진단 포스터 생성',
    powerPosterSub: '금액 비공개 PNG 카드 저장',
  },
};

// [zh-TW, en-US, ja-JP, ko-KR]
type Quad = [string, string, string, string];

const EXACT_PHRASES: Record<string, Quad> = {
  // ===== 1. Core Shell, Nav, Buttons, Common =====
  '预流': ['預流', 'Yuliu', '予流 Yuliu', '예류 Yuliu'],
  '总览': ['總覽', 'Overview', '概要', '개요'],
  '概览': ['概覽', 'Overview', '概要', '개요'],
  '账本': ['帳本', 'Ledger', '家計簿', '가계부'],
  '日历': ['日曆', 'Calendar', 'カレンダー', '캘린더'],
  '明细': ['明細', 'Table', '明細表', '명세표'],
  '测算': ['測算', 'Tools', '試算', '시뮬레이션'],
  '我的': ['我的', 'Me', 'マイ', '마이'],
  '记一笔': ['記一筆', 'Add Entry', '追加', '추가'],
  '快记': ['快記', 'Quick', 'クイック', '빠른입력'],
  '已核平': ['已核平', 'Balanced', '整合済', '검증완료'],
  '各期收支已核平': ['各期收支已核平', 'All periods reconciled', '全期間収支整合済', '전 기간 수지 검증완료'],
  '账目异常': ['帳目異常', 'Balance mismatch', '整合エラー', '잔액 불일치'],
  '改动影响明细': ['改動影響明細', 'Impact Details', '変更影響の詳細', '변경 영향 상세'],
  '变化明细': ['變化明細', 'Changes', '変更明細', '변동 상세'],
  '撤销本次修改': ['撤銷本次修改', 'Undo Edit', '変更を元に戻す', '이번 수정 취소'],
  '已更新': ['已更新', 'Updated', '更新済', '업데이트됨'],
  '待确认': ['待確認', 'Assumed', '仮定', '가정'],
  '确定': ['確定', 'Confirmed', '確定', '확정'],
  '已确认': ['已確認', 'Confirmed', '確定済', '확인됨'],
  '设为确定': ['設為確定', 'Mark Confirmed', '確定にする', '확정으로 설정'],
  '待确认金额或到账时间': ['待確認金額或到帳時間', 'Amount or timing to be confirmed', '金額または入金時期が未確定', '금액 또는 입금 시점 미확정'],
  '知道了': ['知道了', 'Got it', '了解', '확인'],
  '按年': ['按年', 'Annual', '年率', '연율'],
  '按月': ['按月', 'Monthly', '月率', '월율'],
  '导入保存': ['匯入儲存', 'Save Copy', '保存', '저장'],
  '退出': ['退出', 'Exit', '終了', '종료'],
  '覆盖当前': ['覆蓋目前', 'Replace', '上書き', '덮어쓰기'],
  '基准': ['基準', 'Baseline', '基準', '기준'],
  '应用': ['套用', 'Apply', '適用', '적용'],
  '剩': ['剩', 'Left', '残', '잔여'],
  '期': ['期', 'mo', '回', '회'],
  '借 ¥': ['借 ¥', 'Loan', '借入', '대출'],
  '投 ¥': ['投 ¥', 'DCA', '積立', '적립'],
  '方案 A（还贷）': ['方案 A（還貸）', 'Option A (Prepay)', '案A（繰上返済）', '안 A (중도상환)'],
  '写入后仍支持 Ctrl+Z 一键撤销': ['寫入後仍支援 Ctrl+Z 一鍵撤銷', 'Still supports 1-click Undo (Ctrl+Z) after applying', '反映後も Ctrl+Z でいつでも元に戻せます', '적용 후에도 Ctrl+Z로 즉시 실행 취소 가능'],
  '只需填今天账户实际余额，即刻看见偏差与对未来目标的蝴蝶效应': ['只需填今天帳戶實際餘額，即刻看見偏差與對未來目標的蝴蝶效應', 'Enter your real cash balance today to see drift & its butterfly effect on future goals.', '今日の実際の現金残高を入れるだけで、予定とのズレと将来への波及効果を即座に表示。', '오늘 실제 현금 잔액만 입력하면 예상과의 차이 및 미래 목표에 미치는 나비효과를 즉시 확인합니다.'],
  '对投资目标影响：预计': ['對投資目標影響：預計', 'Impact on investment goal: est.', '投資目標への影響：約', '투자 목표 영향: 예상'],
  '多账本横向对比': ['多帳本橫向對比', 'Compare Ledgers Side-by-Side', '複数帳簿の比較', '다중 원장 가로 비교'],
  '总净资产轨迹': ['總淨資產軌跡', 'Net Worth Trajectory', '純資産推移', '총순자산 추이'],
  '现金余额轨迹': ['現金餘額軌跡', 'Cash Balance Trajectory', '現金残高推移', '현금 잔액 추이'],
  '本月无现金变动流水，余额保持不变': ['本月無現金變動流水，餘額保持不變', 'No cashflow events this month; balance unchanged.', '今月は入出金がなく、残高は変わりません。', '이번 달 현금 변동이 없어 잔액이 유지됩니다.'],
  '低于备用线': ['低於備用線', 'Below Reserve', '予備費割れ', '비상금 미달'],
  '账本基准与备用金': ['帳本基準與備用金', 'Baseline & Emergency Reserve', '初期設定と予備費', '원장 기준 및 비상금'],
  '出生年月日（选填）': ['出生年月日（選填）', 'Date of Birth (Optional)', '生年月日（任意）', '생년월일 (선택)'],
  '账本出生年月日': ['帳本出生年月日', 'Ledger Birth Date', '帳簿の生年月日', '원장 생년월일'],
  '选择出生日期': ['選擇出生日期', 'Select birth date', '生年月日を選択', '생년월일 선택'],
  '选择出生年月日（如 1998-06-15）': [
    '選擇出生年月日（如 1998-06-15）',
    'Select birth date (e.g. 1998-06-15)',
    '生年月日を選択（例：1998-06-15）',
    '생년월일 선택 (예: 1998-06-15)',
  ],
  '选填 · 算退休岁数': ['選填 · 算退休歲數', 'Opt. · for retire age', '任意・退職年齢計算', '선택 · 은퇴 연령 계산'],
  '未设置（默认按 28 岁推算退休）': [
    '未設定（預設按 28 歲推算退休）',
    'Not set (defaults to age 28 for retirement)',
    '未設定（既定28歳で退職試算）',
    '미설정 (기본 28세 기준 은퇴 계산)',
  ],
  '设置后自动换算年龄，无需每年手动改': [
    '設定後自動換算年齡，無需每年手動改',
    'Auto-computes age without manual yearly edits',
    '設定すると年齢を自動計算（毎年更新不要）',
    '설정 시 매년 수정 없이 연령 자동 계산',
  ],
  '由出生年月日自动推算': [
    '由出生年月日自動推算',
    'Auto-derived from birth date',
    '生年月日から自動計算',
    '생년월일로 자동 계산됨',
  ],
  '应急备用金（账户安全底线）': ['應急備用金（帳戶安全底線）', 'Emergency Reserve (Safety Floor)', '緊急予備費（安全ライン）', '비상금 (계좌 안전 마지노선)'],
  '推演周期（6–360 个月）': ['推演週期（6–360 個月）', 'Projection Horizon (6–360 mo)', '予測期間（6〜360ヶ月）', '예측 기간 (6~360개월)'],
  '未发生时的备选金额（默认 ¥0）': ['未發生時的備選金額（預設 0）', 'Fallback amount if it does not happen (default 0)', '発生しない場合の代替金額（既定 0）', '미발생 시 대체 금액 (기본 0)'],
  '还款方式': ['還款方式', 'Repayment Method', '返済方式', '상환 방식'],
  '计划提前结清月份（选填 · 到月一次性清本并停后续月供）': ['計畫提前結清月份（選填 · 到月一次性清本並停後續月供）', 'Planned Payoff Month (Opt. — clears balance & stops payments)', '繰上完済予定月（任意・一括返済で以降停止）', '중도완납 예정월 (선택 · 일시 상환 후 월납 종료)'],
  '后期提取回流现金（可选）': ['後期提取回流現金（可選）', 'Post-Accumulation Drawdown (Opt.)', '後期取崩し（任意）', '후기 인출 회수 (선택)'],
  '单次加仓 / 赎回 / 市场波动事件': ['單次加倉 / 贖回 / 市場波動事件', 'One-Off Top-Up / Redeem / Market Shock', 'スポット買付・取崩・市場ショック', '일시 추가매수 / 환매 / 시장 충격'],
  '+ 加仓': ['+ 加倉', '+ Top-Up', '+ 追加買付', '+ 추가매수'],
  '+ 赎回': ['+ 贖回', '+ Redeem', '+ 一部取崩', '+ 일부 환매'],
  '+ 价格冲击%': ['+ 價格衝擊%', '+ Crash %', '+ 市場変動%', '+ 가격 충격%'],
  '可模拟某月追加一笔奖金、临时赎回用钱，或测试熊市突然回撤 -25% 时的资产抗压度': ['可模擬某月追加一筆獎金、臨時贖回用錢，或測試熊市突然回撤 -25% 時的資產抗壓度', 'Simulate lump-sum bonuses, partial withdrawals, or a sudden -25% bear market drop.', 'ボーナス追加買付、臨時取崩し、-25%の下落ショック耐性を試算できます。', '보너스 추가매수, 임시 환매 또는 -25% 하락장 충격 내구도를 시뮬레이션합니다.'],
  '计划提前还本（缩期数 / 降月供）': ['計畫提前還本（縮期數 / 降月供）', 'Planned Prepayments (Shorter Term / Lower Payment)', '繰上返済計画（期間短縮・返済軽減）', '중도상환 계획 (기간 단축 / 월납 축소)'],
  '指定某月额外偿还一笔本金，自动计算缩短剩余期数或降低后续月供': ['指定某月額外償還一筆本金，自動計算縮短剩餘期數或降低後續月供', 'Add an extra principal payment in any month to shorten term or cut monthly payments.', '指定月に元本を繰上返済し、期間短縮や月額軽減を自動計算します。', '특정 월에 원금을 추가 상환해 남은 기간 단축 또는 월납 축소를 자동 계산합니다.'],
  '月供不变 · 缩短剩余期数': ['月供不變 · 縮短剩餘期數', 'Same payment · Shorten term', '月額維持・期間短縮', '월납 유지 · 기간 단축'],
  '期数不变 · 降低后续月供': ['期數不變 · 降低後續月供', 'Same term · Lower payment', '期間維持・月額軽減', '기간 유지 · 월납 축소'],
  '分笔付款节点（定金 / 中期 / 尾款）': ['分筆付款節點（訂金 / 中期 / 尾款）', 'Split Payment Milestones (Deposit / Mid / Final)', '分割払マイルストーン（手付・中間・残金）', '분할 결제 단계 (계약금 / 중도금 / 잔금)'],
  '装修、购车、婚礼等大额支出可拆为多笔按日期扣款，仍归在同一条目下管理': ['裝修、購車、婚禮等大額支出可拆為多筆按日期扣款，仍歸在同一項目下管理', 'Split major purchases (home, car, wedding) across dated milestones under one entry.', 'リフォーム・車・結婚などの大口支出を複数日に分けて1項目で管理できます。', '인테리어·차량·결혼 등 대형 지출을 날짜별로 나누어 하나의 항목으로 관리합니다.'],
  '远期价格年化变动 %（选填）': ['遠期價格年化變動 %（選填）', 'Annual Future Price Change % (Opt.)', '将来の年間価格変動 %（任意）', '미래 연간 가격 변동률 % (선택)'],
  '快捷键 Ctrl/⌘+K 随时唤起 · 全程本地解析，零延迟生成现金流条目': ['快捷鍵 Ctrl/⌘+K 隨時喚起 · 全程本地解析，零延遲產生現金流項目', 'Press Ctrl/⌘+K anytime · 100% local parsing with instant entry generation', 'Ctrl/⌘+K でいつでも起動・完全ローカル解析で即座に項目生成', 'Ctrl/⌘+K로 언제든 실행 · 100% 로컬 분석으로 즉시 항목 생성'],
  '账单 CSV 仅在你的浏览器内存中聚类分析，绝不上传任何云端服务器，自动兼容 UTF-8 与 GBK 编码。': ['帳單 CSV 僅在你的瀏覽器記憶體中聚類分析，絕不上傳任何雲端伺服器，自動相容 UTF-8 與 GBK 編碼。', 'CSV statements are analyzed purely inside your browser memory—never uploaded to any server. Supports UTF-8 & GBK.', 'CSV 明細はブラウザ内のみで解析され、外部サーバーへ一切送信されません（UTF-8/GBK 自動対応）。', 'CSV 거래내역은 브라우저 메모리에서만 분석되며 외부 서버로 전송되지 않습니다 (UTF-8/GBK 자동 지원).'],
  '先记下第一笔收入或支出': ['先記下第一筆收入或支出', 'Add your first income or expense', '最初の収入・支出を登録しましょう', '첫 수입 또는 지출을 먼저 입력하세요'],
  '各月结余明细': ['各月結餘明細', 'Monthly Balance Breakdown', '月別収支明細', '월별 수지 상세'],
  '添加收支条目后，这里会按日期展示每日进出账流水': ['新增收支項目後，這裡會按日期展示每日進出帳流水', 'Add entries to inspect daily cashflow events chronologically here.', '項目を追加すると、ここに日別の入出金履歴が表示されます。', '항목을 추가하면 날짜별 입출금 내역이 여기에 표시됩니다.'],
  '暂无支出或定投结构数据，记下支出或定投后自动展示资金去向占比': ['暫無支出或定投結構資料，記下支出或定投後自動展示資金去向佔比', 'No expense or DCA data yet. Add outflows or investments to see allocation.', '支出・積立データがありません。登録すると支出構成グラフが表示されます。', '지출·적립 데이터가 없습니다. 항목을 추가하면 지출 구성이 표시됩니다.'],
  '创建后进入账本自由增删改任意条目，不影响真实账本': ['建立後進入帳本自由增刪改任意項目，不影響真實帳本', 'Edit any entry freely inside the new scenario without affecting your baseline ledger.', '作成後、基準帳簿に影響せず自由に項目を編集できます。', '생성 후 기준 원장에 영향 없이 모든 항목을 자유롭게 편집할 수 있습니다.'],
  '创建并自由编辑 →': ['建立並自由編輯 →', 'Create & Edit →', '作成して編集 →', '생성 후 편집 →'],
  '直接像聊天一样写，逗号分隔可一次建多条：\n例如：每月10号发薪18000，房租3500，工行分期2400剩9期，每月定投纳指3000年化8%目标50万': [
    '直接像聊天一樣寫，逗號分隔可一次建多條：\n例如：每月10號發薪18000，房租3500，分期2400剩9期，每月定投納指3000年化8%目標50萬',
    'Type naturally, comma-separated to add multiple entries at once:\ne.g. Salary 18000 day 10, Rent 3500, Installment 2400 x 9 mo, Index DCA 3000 @ 8%',
    'チャットのようにカンマ区切りで一括入力できます：\n例：毎月10日給料18000、家賃3500、分割2400残9回、積立3000年率8%',
    '채팅처럼 쉼표로 구분해 여러 항목을 한 번에 입력하세요:\n예: 매월 10일 월급 18000, 월세 3500, 할부 2400 잔여 9회, 적립 3000 연 8%',
  ],
  '待填': ['待填', 'TBD', '未入力', '미입력'],
  '请选择': ['請選擇', 'Select...', '選択してください', '선택하세요'],
  '正在载入视图...': ['正在載入檢視...', 'Loading view...', '読み込み中...', '불러오는 중...'],
  '正在载入组件...': ['正在載入元件...', 'Loading...', '読み込み中...', '불러오는 중...'],
  '正在精确演算账本数据...': ['正在精確演算帳本資料...', 'Calculating ledger forecast...', 'キャッシュフローを計算中...', '현금흐름을 계산하는 중...'],
  '正在运行 500 组蒙特卡洛随机波动与黑天鹅压测...': ['正在執行 500 組蒙地卡羅隨機波動與黑天鵝壓測...', 'Running 500-path Monte Carlo & stress test...', '500パスのモンテカルロ・ストレステストを計算中...', '500회 몬테카를로 및 스트레스 테스트 계산 중...'],
  '正在反推最优投资节奏与涨薪组合路径...': ['正在反推最優投資節奏與調薪組合路徑...', 'Solving optimal investing & income paths...', '最適な積立・収入パスを逆算中...', '최적 투자 및 소득 경로 역산 중...'],
  '正在推演平行宇宙现金流与净资产对比...': ['正在推演平行宇宙現金流與淨資產對比...', 'Simulating parallel-universe cashflow...', 'パラレルシナリオの推移を計算中...', '평행 시나리오 현금흐름 시뮬레이션 중...'],
  '正在扫描斩杀线暗礁与自有流动性解危方案...': ['正在掃描斬殺線暗礁與自有流動性解危方案...', 'Scanning cashflow reefs & rescue buffers...', '資金ショートと流動性バッファを診断中...', '자금 위험 구간과 유동성 대책 분석 중...'],
  '正在按当前账本日级流水精算消费安全额度...': ['正在按目前帳本日級流水精算消費安全額度...', 'Calculating safe spend limit from daily flows...', '日次キャッシュフローから安全枠を計算中...', '일별 현금흐름 기준 안전 지출 한도 계산 중...'],
  '正在校验恒等式...': ['正在校驗恆等式...', 'Verifying accounting identity...', '収支恒等式を検証中...', '회계 항등식 검증 중...'],
  '取消': ['取消', 'Cancel', 'キャンセル', '취소'],
  '保存': ['儲存', 'Save', '保存', '저장'],
  '保存条目': ['儲存項目', 'Save Entry', '保存する', '항목 저장'],
  '关闭': ['關閉', 'Close', '閉じる', '닫기'],
  '清空': ['清空', 'Clear', 'クリア', '비우기'],
  '清除': ['清除', 'Clear', 'クリア', '지우기'],
  '确认': ['確認', 'Confirm', '確認', '확인'],
  '撤销': ['復原', 'Undo', '元に戻す', '실행 취소'],
  '重做': ['重做', 'Redo', 'やり直す', '다시 실행'],
  '上一步': ['上一步', 'Undo', '元に戻す', '실행 취소'],
  '下一步': ['下一步', 'Redo', 'やり直す', '다시 실행'],
  '无可撤销操作': ['無可撤銷操作', 'Nothing to undo', '元に戻す操作なし', '취소할 작업 없음'],
  '无可重做操作': ['無可重做操作', 'Nothing to redo', 'やり直す操作なし', '다시 실행할 작업 없음'],
  '添加': ['新增', 'Add', '追加', '추가'],
  '删除': ['刪除', 'Delete', '削除', '삭제'],
  '复制': ['複製', 'Duplicate', '複製', '복제'],
  '停用': ['停用', 'Disable', '無効化', '비활성화'],
  '启用': ['啟用', 'Enable', '有効化', '활성화'],
  '重命名': ['重新命名', 'Rename', '名前変更', '이름 변경'],
  '持平': ['持平', 'Even', '同等', '동일'],
  '状态': ['狀態', 'Status', '状態', '상태'],
  '异常': ['異常', 'Error', '異常', '이상'],
  '备注': ['備註', 'Notes', 'メモ', '메모'],
  '名称': ['名稱', 'Name', '名称', '이름'],
  '来源': ['來源', 'Source', '支払元 / 機関', '출처'],
  '金额': ['金額', 'Amount', '金額', '금액'],
  '底线': ['底線', 'Floor', '基準線', '기준선'],
  '一句话极速建模 / 微信支付宝账单 CSV 导入 (Ctrl+K)': [
    '一句話極速建模 / 微信支付寶帳單 CSV 匯入 (Ctrl+K)',
    'Quick NLP Modeling / Local CSV Import (Ctrl+K)',
    '自然文クイック入力 / CSV ローカル取込 (Ctrl+K)',
    '자연어 빠른 모델링 / CSV 로컬 가져오기 (Ctrl+K)',
  ],

  // ===== 2. Overview Hero, Charts, Milestones & DCA =====
  '期望最低可花余额': ['期望最低可動用餘額', 'Expected Min Spendable', '期待最低余剰キャッシュ', '기대 최저 가용현금'],
  '最低可花余额': ['最低可動用餘額', 'Lowest Spendable Cash', '最低余剰キャッシュ', '최저 가용현금'],
  '最低可花': ['最低可花', 'Min Spendable', '最低余剰', '최저 가용'],
  '最低账面余额': ['最低帳面餘額', 'Lowest Cash Balance', '最低現金残高', '최저 현금잔액'],
  '首薪账单后': ['首薪帳單後', 'After 1st Payday', '初回給料日後', '첫 급여일 후'],
  '首薪账单后余额': ['首薪帳單後餘額', 'Balance After 1st Payday', '初回給料後残高', '첫 급여 후 잔액'],
  '稳态月结余': ['穩態月結餘', 'Steady Monthly Net', '定常月収支', '안정기 월 수지'],
  '过渡期末': ['過渡期末', 'Pre-Period End', '移行期末', '전환기 말'],
  '过渡期末余额': ['過渡期末餘額', 'Pre-Period End Cash', '移行期末残高', '전환기 기말 잔액'],
  '过渡期花费': ['過渡期花費', 'Pre-Period Spend', '移行期支出', '전환기 지출'],
  '过渡期日常花费': ['過渡期日常花費', 'Pre-Period Spending', '移行期の日常支出', '전환기 일상 지출'],
  '过渡期收支解剖': ['過渡期收支解剖', 'Pre-Period Breakdown', '移行期の収支詳細', '전환기 수지 상세'],
  '下个释放点': ['下個釋放點', 'Next Relief', '次の解放月', '다음 여력 확보'],
  '暂无分期到期': ['暫無分期到期', 'No installments ending', '終了予定の分割なし', '종료 예정 할부 없음'],
  '余额走势': ['餘額走勢', 'Cash Curve', '残高推移', '잔액 추이'],
  '资产净值': ['資產淨值', 'Net Worth', '純資産推移', '순자산 추이'],
  '月度收支': ['月度收支', 'Cashflow', '月次収支', '월간 수지'],
  '资金去向': ['資金去向', 'Breakdown', '支出内訳', '지출 구성'],
  '余额': ['餘額', 'Cash', '残高', '잔액'],
  '净资产': ['淨資產', 'Net Worth', '純資産', '순자산'],
  '收支': ['收支', 'Flow', '収支', '수지'],
  '去向': ['去向', 'Split', '内訳', '비중'],
  '通胀折现': ['通膨折現', 'Inflation Adj.', 'インフレ割引', '물가 반영'],
  '通胀': ['通膨', 'Real', '実質', '실질'],
  '通胀联动': ['通膨聯動', 'Inflation-Linked', 'インフレ連動', '물가 연동'],
  '现值': ['現值', 'Real', '実質', '실질'],
  '全程': ['全程', 'All', '全期間', '전체'],
  '账面余额': ['帳面餘額', 'Cash Balance', '現金残高', '현금 잔액'],
  '可花余额': ['可動用餘額', 'Spendable Buffer', '余剰キャッシュ', '가용 현금'],
  '月末余额': ['月末餘額', 'Closing Cash', '月末残高', '월말 잔액'],
  '期末余额': ['期末餘額', 'Closing Cash', '期末残高', '기말 잔액'],
  '期末现金余额': ['期末現金餘額', 'Ending Cash', '期末現金残高', '기말 현금 잔액'],
  '期末投资市值': ['期末投資市值', 'Ending Portfolio', '期末投資評価額', '기말 투자 평가액'],
  '期初现金': ['期初現金', 'Opening Cash', '期首残高', '기초 현금'],
  '期初余额': ['期初餘額', 'Opening Cash', '期首残高', '기초 잔액'],
  '当月进账': ['當月進帳', 'Inflow', '当月収入', '당월 유입'],
  '当月支出': ['當月支出', 'Outflow', '当月支出', '당월 지출'],
  '当期支出': ['當期支出', 'Outflow', '当期支出', '당기 지출'],
  '其他支出': ['其他支出', 'Other Expenses', 'その他支出', '기타 지출'],
  '融资欠款': ['融資欠款', 'Loan Debt', '借入残高', '대출 잔액'],
  '自有净结余': ['自有淨結餘', 'Own Net Surplus', '自己純収支', '자체 순수지'],
  '现金': ['現金', 'Cash', '現金', '현금'],
  '投资市值': ['投資市值', 'Investments', '投資評価額', '투자 평가액'],
  '进账': ['進帳', 'Inflow', '収入', '유입'],
  '支出': ['支出', 'Outflow', '支出', '지출'],
  '开支': ['開支', 'Outflow', '支出', '지출'],
  '净结余': ['淨結餘', 'Net', '純収支', '순수지'],
  '加权期望': ['加權期望', 'Expected', '期待値', '기댓값'],
  '乐观分支': ['樂觀分支', 'Optimistic', '楽観', '낙관'],
  '悲观分支': ['悲觀分支', 'Pessimistic', '悲観', '비관'],
  '悲观': ['悲觀', 'Bear', '悲観', '비관'],
  '乐观': ['樂觀', 'Bull', '楽観', '낙관'],
  '含投资': ['含投資', 'Inv.', '投資込', '투자 포함'],
  '月余': ['月餘', 'Monthly', '月収支', '월 수지'],
  '月结余': ['月結餘', 'Monthly', '月収支', '월 수지'],
  '关键里程碑': ['關鍵里程碑', 'Milestones', 'マイルストーン', '주요 마일스톤'],
  '点击图表任意月份可解剖当月流水': ['點擊圖表任意月份可解剖當月流水', 'Click any month on chart to inspect events', 'グラフの月をクリックで明細を表示', '차트의 월을 클릭하면 상세 내역 확인'],
  '点击查看当月收支解剖 →': ['點擊查看當月收支解剖 →', 'Click to inspect monthly breakdown →', 'クリックして当月明細を見る →', '클릭하여 해당 월 상세 보기 →'],
  '点击查看当月收支解剖': ['點擊查看當月收支解剖', 'Click to inspect monthly breakdown', 'クリックして当月明細を見る', '클릭하여 해당 월 상세 보기'],
  '低档': ['低檔', 'Low', '低水準', '절약'],
  '高档': ['高檔', 'High', '高水準', '여유'],
  '低口径': ['低口徑', 'Lean', '節約基準', '절약 기준'],
  '高口径': ['高口徑', 'Full', '標準基準', '표준 기준'],
  '更多设置（名称、生效区间、备注）': ['更多設定（名稱、生效區間、備註）', 'More Options (Name, Active Dates, Notes)', '詳細設定（名称・有効期間・メモ）', '추가 설정 (이름, 적용 기간, 메모)'],
  '释放': ['釋放', 'Relief', '解放', '여력'],
  '安全': ['安全', 'Safe', '安全', '안전'],
  '余额不足': ['餘額不足', 'Deficit', '残高不足', '잔액 부족'],
  '低于备用金': ['低於備用金', 'Below Reserve', '予備費割れ', '비상금 미달'],
  '创建': ['建立', 'Create', '作成', '생성'],
  '测试': ['測試', 'Test', '試算', '테스트'],
  '使用中': ['使用中', 'Active', '使用中', '사용 중'],
  '切换': ['切換', 'Switch', '切替', '전환'],
  '改名': ['改名', 'Rename', '名前変更', '이름 변경'],
  '数据分享、导出与导入': ['資料分享、匯出與匯入', 'Share, Export & Import', 'データ共有・出力・取込', '데이터 공유·내보내기·가져오기'],
  '账本默认存在你的设备本地。生成压缩分享链接或数据包后，可发送给专业分析师查看或在另一台设备无损导入。': [
    '帳本預設存在你的裝置本地。產生壓縮分享連結或資料包後，可傳送給專業分析師查看或在另一台裝置無損匯入。',
    'Ledgers stay locally on your device by default. Generate a compressed share link or archive to share with an advisor or restore losslessly on another device.',
    '帳簿は端末内にローカル保存されます。圧縮共有リンクやバックアップを作成し、別端末への無劣化復元や専門家への共有が可能です。',
    '원장은 기본적으로 기기에 로컬 저장됩니다. 압축 공유 링크나 백업 파일로 다른 기기에 무손실 복원하거나 전문가에게 공유할 수 있습니다.',
  ],
  '复制分享链接': ['複製分享連結', 'Copy Share Link', '共有リンクをコピー', '공유 링크 복사'],
  '已复制分享链接': ['已複製分享連結', 'Share Link Copied', '共有リンクをコピー済', '공유 링크 복사됨'],
  '复制压缩分享码': ['複製壓縮分享碼', 'Copy Share Code', '共有コードをコピー', '공유 코드 복사'],
  '已复制压缩分享码': ['已複製壓縮分享碼', 'Share Code Copied', '共有コードをコピー済', '공유 코드 복사됨'],
  '已复制口令': ['已複製口令', 'Code Copied', 'コードをコピー済', '코드 복사됨'],
  '一键分享给分析师或另一台设备': ['一鍵分享給分析師或另一台裝置', 'Share with an Advisor or Another Device', '専門家や別端末へワンクリック共有', '전문가 또는 다른 기기로 원클릭 공유'],
  '全部条目、概率设置与假设情景已压缩编码，对方打开链接或粘贴分享码即可完整还原。': [
    '全部項目、機率設定與假設情境已壓縮編碼，對方打開連結或貼上分享碼即可完整還原。',
    'All entries, probabilities & scenarios are compressed—open the link or paste the code to restore losslessly.',
    'すべての項目・確率・シナリオを圧縮済み。リンクを開くかコードを貼るだけで完全復元できます。',
    '모든 항목·확률·시나리오가 압축되어 링크를 열거나 코드를 붙여넣으면 그대로 복원됩니다.',
  ],
  '导出压缩数据包': ['匯出壓縮資料包', 'Export Compressed Archive', '圧縮バックアップを保存', '압축 백업 파일 저장'],
  '导出月度明细表': ['匯出月度明細表', 'Export Monthly Table', '月次明細表を出力', '월별 명세표 내보내기'],
  '点击选择 `.yuliu` 压缩包或 JSON 文件': ['點擊選擇 `.yuliu` 壓縮包或 JSON 檔案', 'Click to choose a .yuliu archive or JSON file', 'クリックして .yuliu または JSON を選択', '클릭하여 .yuliu 또는 JSON 파일 선택'],
  '导入数据': ['匯入資料', 'Import Data', 'データ取込', '데이터 가져오기'],
  '导入账本数据包或分享码': ['匯入帳本資料包或分享碼', 'Import Ledger Archive or Share Code', '帳簿ファイル・共有コードを読込', '원장 파일 또는 공유 코드 가져오기'],
  '覆盖当前账本': ['覆蓋目前帳本', 'Replace Current Ledger', '現在の帳簿を上書き', '현재 원장 덮어쓰기'],
  '全程最低点': ['全程最低點', 'Lowest Point', '最低残高点', '최저 잔액 시점'],
  '最低警戒点': ['最低警戒點', 'Lowest Alert', '最低警戒点', '최저 경계 시점'],
  '分期全清': ['分期全清', 'Debt-Free', '分割完済', '할부 완납'],
  '定投达标': ['定投達標', 'Goal Reached', '目標達成', '목표 달성'],
  '已达成': ['已達成', 'Reached', '達成済', '달성 완료'],
  '进入提取期': ['進入提取期', 'Drawdown Starts', '取崩し開始', '인출 시작'],
  '具体概率分支（点击高亮走势）': ['具體機率分支（點擊高亮走勢）', 'Branch Paths (click to highlight)', '分岐一覧（クリックで強調）', '분기 목록 (클릭하여 강조)'],
  '取消高亮': ['取消高亮', 'Clear highlight', '強調解除', '강조 해제'],
  '全部确定': ['全部確定', 'All certain', 'すべて確定', '모두 확정'],
  '设为 100% 确定': ['設為 100% 確定', 'Set 100% Certain', '100% 確定にする', '100% 확정으로 설정'],
  '设为 50%': ['設為 50%', 'Set 50%', '50% に設定', '50% 설정'],
  '+ 将任意条目设为概率分支...': ['+ 將任意項目設為機率分支...', '+ Add item as probability branch...', '+ 確率分岐に項目を追加...', '+ 확률 분기 항목 추가...'],
  '新增定投': ['新增定投', 'Add DCA', '積立を追加', '적립 추가'],
  '定投复利预期': ['定投複利預期', 'DCA Compounding Forecast', '積立複利予測', '적립 복리 예측'],
  '累计本金': ['累計本金', 'Principal', '累計元本', '누적 원금'],
  '复利收益': ['複利收益', 'Gain', '複利収益', '복리 수익'],
  '期末市值': ['期末市值', 'Ending Value', '期末評価額', '기말 평가액'],
  '无定投': ['無定投', 'No DCA', '積立なし', '적립 없음'],
  '管理账本': ['管理帳本', 'Manage Ledger', '帳簿管理', '원장 관리'],
  '还款结束释放': ['還款結束釋放', 'Debt Relief Milestones', '返済完了リリース', '상환 종료 여력'],
  '关键节点': ['關鍵節點', 'Key Checkpoints', '主要チェックポイント', '핵심 체크포인트'],
  '暂无即将结束的固定分期': ['暫無即將結束的固定分期', 'No fixed installments ending in horizon', '期間内に終了する分割払いはありません', '기간 내 종료 예정인 할부가 없습니다'],
  '添加带剩余期数的分期后，会自动识别每月释放节点': [
    '新增帶剩餘期數的分期後，會自動識別每月釋放節點',
    'Add installments with remaining periods to auto-detect monthly relief milestones.',
    '残回数付きの分割払いを追加すると、返済完了による解放月を自動検出します。',
    '잔여 회차가 있는 할부를 추가하면 월별 여력 확보 시점이 자동 계산됩니다.',
  ],
  '账本已就绪': ['帳本已就緒', 'Ledger Ready', '準備完了', '원장 준비 완료'],
  '记下你的第一笔收入或固定开支，走势图与压力节点会立即生成': [
    '記下你的第一筆收入或固定開支，走勢圖與壓力節點會立即產生',
    'Add your first income or fixed expense to generate your cashflow trajectory instantly.',
    '最初の収入または固定費を登録すると、推移グラフと警戒ポイントが即座に表示されます。',
    '첫 수입이나 고정 지출을 입력하면 현금흐름 곡선과 위험 시점이 즉시 계산됩니다.',
  ],

  // ===== 3. Categories & Filter Bar & Ledger Manage =====
  '全部': ['全部', 'All', 'すべて', '전체'],
  '收入入账': ['收入入帳', 'Income', '収入', '수입'],
  '日常固定': ['日常固定', 'Fixed', '固定費', '고정지출'],
  '分期还款': ['分期還款', 'Installments', '分割払い', '할부상환'],
  '单笔计划': ['單筆計畫', 'One-Off', 'スポット支出', '일회성 지출'],
  '借贷周转': ['借貸周轉', 'Financing', '借入・ローン', '대출·융자'],
  '定投理财': ['定投理財', 'Investing', '積立投資', '적립투자'],
  '应急备用金': ['應急備用金', 'Reserve', '緊急予備費', '비상금'],
  '账户基准与应急备用金': ['帳戶基準與應急備用金', 'Baseline & Emergency Reserve', '初期設定と緊急予備費', '계좌 기준 및 비상금'],
  '收入': ['收入', 'Income', '収入', '수입'],
  '固定': ['固定', 'Fixed', '固定', '고정'],
  '分期': ['分期', 'Installment', '分割', '할부'],
  '单笔': ['單筆', 'One-off', '単発', '일회'],
  '周转': ['周轉', 'Loan', '借入', '대출'],
  '定投': ['定投', 'Invest', '投資', '투자'],
  '仅概率项': ['僅機率項', 'Probabilistic', '確率項目のみ', '확률 항목만'],
  '含停用': ['含停用', 'Show Inactive', '無効含む', '비활성 포함'],
  '含提取': ['含提取', 'Drawdown', '取崩あり', '인출 포함'],
  '更多设置': ['更多設定', 'More Settings', '詳細設定', '더보기 설정'],
  '起算现金': ['起算現金', 'Starting Cash', '開始残高', '시작 현금'],
  '首个发薪日': ['首個發薪日', 'First Payday', '初回給料日', '첫 급여일'],
  '推演': ['推演', 'Horizon', '期間', '기간'],
  '推演月数': ['推演月數', 'Horizon (mo)', '予測月数', '예측 개월 수'],
  '基准设置': ['基準設定', 'Baseline', '基準設定', '기준 설정'],
  '搜索收支条目...': ['搜尋收支項目...', 'Search entries...', '項目を検索...', '항목 검색...'],
  '还没有收支条目，点击顶部右上角「+ 记一笔」添加你的收入或支出': [
    '還沒有收支項目，點擊頂部右上角「+ 記一筆」新增你的收入或支出',
    'No entries yet. Click "+ Add Entry" at top right to add income or expenses.',
    '項目がありません。右上の「+ 項目を追加」から登録してください。',
    '항목이 없습니다. 우측 상단 "+ 항목 추가"를 눌러 수입이나 지출을 추가하세요.',
  ],
  '还没有收支条目，点击右上角「+ 记一笔」开始记录': [
    '還沒有收支項目，點擊右上角「+ 記一筆」開始記錄',
    'No entries yet. Tap "+ Add Entry" at top right to begin.',
    '項目がありません。右上の「+ 追加」から始めましょう。',
    '항목이 없습니다. 우측 상단 "+ 추가"로 시작하세요.',
  ],
  '没有匹配的条目': ['沒有符合的項目', 'No matching entries', '該当する項目がありません', '일치하는 항목이 없습니다'],
  '该分类下暂无条目': ['該分類下暫無項目', 'No entries in this category', 'この分類に項目はありません', '이 분류에 항목이 없습니다'],
  '点击切换为 100% 确定项': ['點擊切換為 100% 確定項', 'Click to set 100% certain', 'クリックで100%確定に切替', '클릭하여 100% 확정으로 전환'],
  '点击设为 50% 概率分支项': ['點擊設為 50% 機率分支項', 'Click to set 50% probability branch', 'クリックで50%確率分岐に設定', '클릭하여 50% 확률 분기로 설정'],
  '详情与概率设置': ['詳情與機率設定', 'Details & Probability', '詳細・確率設定', '상세 및 확률 설정'],

  // ===== 4. Day Timeline, Monthly Table, Drilldown & Identity =====
  '日初': ['日初', 'Day Start', '期首残高', '일초 잔액'],
  '日终余额': ['日終餘額', 'Day End Cash', '日末残高', '일말 잔액'],
  '当日无现金流变动': ['當日無現金流變動', 'No cashflow events on this date', 'この日は入出金イベントがありません', '이 날에는 현금흐름 변동이 없습니다'],
  '事件日': ['事件日', 'Event Days', 'イベント日', '이벤트 날짜'],
  '上一个月': ['上一個月', 'Prev Month', '前月', '이전 달'],
  '下一个月': ['下一個月', 'Next Month', '翌月', '다음 달'],
  '在日历查看': ['在日曆查看', 'Open in Calendar', 'カレンダーで見る', '캘린더에서 보기'],
  '进账拆列': ['進帳拆列', 'Split Inflows', '収入内訳', '유입 분리'],
  '开支拆列': ['開支拆列', 'Split Outflows', '支出内訳', '지출 분리'],
  '导出表格 (.csv)': ['匯出表格 (.csv)', 'Export (.csv)', 'CSV 出力', '표 내보내기 (.csv)'],
  '导出 CSV': ['匯出 CSV', 'Export CSV', 'CSV 出力', 'CSV 내보내기'],
  '期次': ['期次', 'Period', '期間', '회차'],
  '期初': ['期初', 'Opening', '期首', '기초'],
  '进账合计': ['進帳合計', 'Total In', '収入合計', '유입 합계'],
  '开支合计': ['開支合計', 'Total Out', '支出合計', '지출 합계'],
  '核对': ['核對', 'Check', '整合', '검증'],
  '账目核对': ['帳目核對', 'Audit Check', '収支整合', '장부 검증'],
  '自有进账': ['自有進帳', 'Own Inflow', '自己収入', '자체 수입'],
  '自有收入': ['自有收入', 'Own Income', '自己収入', '자체 수입'],
  '融资流入': ['融資流入', 'Financing In', '借入流入', '대출 유입'],
  '消费开支': ['消費開支', 'Expense', '支出', '소비 지출'],
  '开支扣款': ['開支扣款', 'Expense', '支出引落', '지출 출금'],
  '还本付息': ['還本付息', 'Repayment', '返済', '원리금 상환'],
  '债务偿还': ['債務償還', 'Debt Repay', '債務返済', '부채 상환'],
  '确定轨迹': ['確定軌跡', 'Baseline Path', '確定推移', '확정 추이'],
  '下月': ['下月', 'Next Mo.', '翌月', '익월'],
  '(现值)': ['(現值)', '(Real)', '(実質)', '(실질)'],
  '第': ['第', 'M', '第', '제'],
  '至': ['至', 'to', '〜', '~'],
  '末': ['末', 'End', '末', '말'],
  '· 维持不变': ['· 維持不變', '· Unchanged', '· 変化なし', '· 변동 없음'],
  '维持不变': ['維持不變', 'Unchanged', '変化なし', '변동 없음'],
  '期末净资产': ['期末淨資產', 'Ending Net Worth', '期末純資産', '기말 순자산'],
  '· 现金': ['· 現金', '· Cash', '· 現金', '· 현금'],
  '最低可动用': ['最低可動用', 'Min Spendable', '最低余剰', '최저 가용'],
  '1/5 账单后': ['1/5 帳單後', 'After 1st Payday', '初回給料日後', '첫 급여 후'],
  '1 月取现': ['1 月取現', 'M1 Cash Advance', '1ヶ月目借入', '1월 현금서비스'],
  '过渡期花费 X': ['過渡期花費 X', 'Pre-Period Spend X', '移行期支出 X', '전환기 지출 X'],
  '融资提款额度': ['融資提款額度', 'Loan Principal', '借入金額', '대출 실행액'],
  '月生活费口径': ['月生活費口徑', 'Monthly Living', '毎月の生活費', '월 생활비'],
  '1 月公积金提取': ['1 月公積金提取', 'M1 Housing Fund', '1月積立金引出', '1월 주택기금'],
  '13 薪到账金额': ['13 薪到帳金額', '13th Salary Bonus', '13ヶ月目賞与', '13월 상여금'],
  '锁定备用金': ['鎖定備用金', 'Locked Reserve', '確保予備費', '확보 비상금'],
  // Category Hints (format.ts)
  '工资、奖金、公积金提取等自有进账': ['工資、獎金、公積金提取等自有進帳', 'Salary, bonus, side income & other own inflows', '給与・賞与・副業などの自己収入', '급여·성과급·부수입 등 자체 수입'],
  '房租、餐饮通勤、订阅等每月规律支出': ['房租、餐飲通勤、訂閱等每月規律支出', 'Rent, dining, transit, subscriptions & recurring bills', '家賃・食費・交通費・サブスク等の固定支出', '월세·식비·교통비·구독료 등 정기 지출'],
  '信用卡分期、车贷房贷，还完自动释放现金流': ['信用卡分期、車貸房貸，還完自動釋放現金流', 'Card installments, auto & home loans—auto-releases cash when paid off', 'カード分割・ローン（完済後に自動でキャッシュ解放）', '카드·자동차·주택 할부 (완납 시 현금 여력 자동 확보)'],
  '红包、年缴保险、大额消费，支持现金或刷卡': ['紅包、年繳保險、大額消費，支援現金或刷卡', 'Travel, annual insurance & one-time bills (cash or credit card)', '旅行・保険・大口単発支出（現金・クレカ対応）', '여행·보험·일회성 대형 지출 (현금/카드 지원)'],
  '借款提款并自动配对每期月供与欠款余额': ['借款提款並自動配對每期月供與欠款餘額', 'Loan drawdown auto-paired with monthly payments & debt balance', '借入と同時に毎月の返済と残債を自動連動', '대출 실행과 매월 상환·잔액을 자동 연동'],
  '按月或按年定期投入，设定年化/月化预期收益与财富目标': ['按月或按年定期投入，設定年化/月化預期收益與財富目標', 'Monthly/yearly DCA with annual/monthly compounding & wealth target', '毎月・毎年の積立投資、複利利回りと目標額を設計', '월/연 정기 적립과 연·월 복리 수익률 및 목표 설정'],
  '账户安全底线，低于此线将标记预警': ['帳戶安全底線，低於此線將標記預警', 'Emergency cash floor—alerts trigger whenever balance dips below', '安全ラインとなる予備費（下回ると警告表示）', '비상 안전 마지노선 (미달 시 경고 표시)'],
  // Decision Sandbox & decisions.ts
  '起始月份': ['起始月份', 'Start Month', '開始月', '시작 월'],
  '首付': ['頭期款', 'Down Payment', '頭金', '선수금'],
  '全款': ['全款', 'Full Cash', '一括払', '전액 현금'],
  '由人生决策沙盘推演生成': ['由人生決策沙盤推演產生', 'Generated by Life Decision Sandbox', '人生決断サンドボックスで生成', '인생 결정 샌드박스에서 생성됨'],
  '由人生决策沙盘生成': ['由人生決策沙盤產生', 'Generated by Decision Sandbox', '決断サンドボックスで生成', '결정 샌드박스에서 생성됨'],
  '恢复收入': ['恢復收入', 'Income Resumes', '収入復帰', '소득 복귀'],
  '过渡精简开支': ['過渡精簡開支', 'Lean Transition Spend', '移行期の節約支出', '전환기 긴축 지출'],
  '闲钱提前还贷': ['閒錢提前還貸', 'Prepay Debt with Cash', '余剰資金で繰上返済', '여유자금 중도상환'],
  '提前还贷等效减息': ['提前還貸等效減息', 'Interest Saved via Prepay', '繰上返済による利息軽減', '중도상환 이자 절감'],
  '还贷本金': ['還貸本金', 'Loan Prepayment', '繰上返済元本', '상환 원금'],
  '闲钱单笔投入理财': ['閒錢單筆投入理財', 'Lump-Sum Cash Investment', '余剰資金を一括投資', '여유자금 일시 투자'],
  '闲钱投入': ['閒錢投入', 'Lump-Sum Invest', '余剰資金投資', '여유자금 투자'],
  '黑天鹅突发支出压测': ['黑天鵝突發支出壓測', 'Black-Swan Emergency Stress Test', 'ブラックスワン突発支出テスト', '블랙스완 돌발 지출 테스트'],
  '市场冲击': ['市場衝擊', 'Market Shock', '市場ショック', '시장 충격'],
  // Quick Command & CSV Import
  '每月10号发薪18000，房租3500，生活费2600，工行分期2400剩9期，每月定投纳指3000年化8%目标50万': [
    '每月10號發薪18000，房租3500，生活費2600，分期2400剩9期，每月定投納指3000年化8%目標50萬',
    'Salary 18000 on day 10, Rent 3500, Living 2600, Installment 2400 x 9 mo, Nasdaq DCA 3000/mo @ 8% goal 500K',
    '毎月10日給料18000、家賃3500、生活費2600、分割2400残9回、毎月積立3000年率8%目標50万',
    '매월 10일 급여 18000, 월세 3500, 생활비 2600, 할부 2400 잔여 9회, 나스닥 적립 3000 연8% 목표 50만',
  ],
  '每年12月年终奖3万 75%概率，明年3月买车15万，年度车险4500': [
    '每年12月年終獎3萬 75%機率，明年3月買車15萬，年度車險4500',
    'Yearly Dec bonus 30K (75% odds), Buy car 150K next Mar, Annual auto insurance 4500',
    '毎年12月賞与3万(75%)、来年3月車購入15万、年間自動車保険4500',
    '매년 12월 상여 3만 (75%), 내년 3월 차량 구매 15만, 연간 자동차보험 4500',
  ],
  '手头现金5万，备用金2万，每月定投沪深300 2000年化7%': [
    '手頭現金5萬，備用金2萬，每月定投指數 2000年化7%',
    'Cash on hand 50K, Reserve 20K, Monthly Index DCA 2000 @ 7%/yr',
    '手元現金5万、予備費2万、毎月インデックス積立2000(年率7%)',
    '보유 현금 5만, 비상금 2만, 매월 지수 적립 2000 연 7%',
  ],
  '未能识别有效交易流水，请确认上传的是微信/支付宝导出的 CSV 账单文件': [
    '未能識別有效交易流水，請確認上傳的是微信/支付寶匯出的 CSV 帳單檔',
    'No valid transactions detected. Please upload an exported CSV statement file.',
    '有効な取引履歴を検出できませんでした。CSV 明細ファイルをご確認ください。',
    '유효한 거래내역을 찾지 못했습니다. 내보낸 CSV 파일인지 확인해 주세요.',
  ],
  '文件读取失败，请重试': ['檔案讀取失敗，請重試', 'Failed to read file. Please try again.', 'ファイルの読み込みに失敗しました。', '파일 읽기에 실패했습니다. 다시 시도해 주세요.'],
  '文件无法读取，请确认是 .yuliu 或 JSON 数据包': ['檔案無法讀取，請確認是 .yuliu 或 JSON 資料包', 'Unable to read file. Please select a valid .yuliu or JSON archive.', '読み込めません。.yuliu または JSON ファイルをご指定ください。', '파일을 읽을 수 없습니다. .yuliu 또는 JSON 파일인지 확인하세요.'],
  '模拟微信账单(2个月).csv': ['模擬帳單(2個月).csv', 'Sample_Statement_(2mo).csv', 'サンプル明細(2ヶ月).csv', '샘플_거래내역(2개월).csv'],
  '更新起始现金': ['更新起始現金', 'Update Starting Cash', '開始残高を更新', '시작 현금 업데이트'],
  '指数定投': ['指數定投', 'Index DCA', 'インデックス積立', '지수 적립'],
  '周转借款': ['周轉借款', 'Bridge Loan', 'つなぎ融資', '단기 대출'],
  '月度收入': ['月度收入', 'Monthly Income', '月次収入', '월간 수입'],
  '月度入账': ['月度入帳', 'Monthly Inflow', '月次入金', '월간 유입'],
  '生活费': ['生活費', 'Living Expenses', '生活費', '생활비'],
  '固定支出': ['固定支出', 'Fixed Expense', '固定支出', '고정 지출'],
  '单笔计划支出': ['單筆計畫支出', 'One-Off Expense', 'スポット支出', '일회성 지출'],
  '日常消费': ['日常消費', 'Daily Spending', '日常支出', '일상 소비'],
  '账单CSV导入': ['帳單CSV匯入', 'CSV Statement Import', 'CSV明細取込', 'CSV 내역 가져오기'],
  '日常消费基线（账单均值）': ['日常消費基線（帳單均值）', 'Daily Baseline (CSV Avg)', '日常消費ベースライン（平均）', '일상 소비 기준선 (평균)'],
  '日常消费基线': ['日常消費基線', 'Daily Spend Baseline', '日常消費ベース', '일상 소비 기준'],
  // ScenariosCompareView
  '条目': ['項目', 'Entry', '項目', '항목'],
  '假设情景': ['假設情境', 'Scenarios', 'シナリオ', '시나리오'],
  '新建情景': ['新建情境', 'New Scenario', '新規シナリオ', '새 시나리오'],
  '情景名称 *': ['情境名稱 *', 'Scenario Name *', 'シナリオ名 *', '시나리오 이름 *'],
  '例如：提前结清分期 / 新增购车计划': ['例如：提前結清分期 / 新增購車計畫', 'e.g. Pay off installments early / Buy a car', '例：分割繰上完済 / 車購入プラン', '예: 할부 조기 상환 / 차량 구매 계획'],
  '基于': ['基於', 'Based on', 'ベース', '기준'],
  '当前真实账本': ['目前真實帳本', 'Current Baseline Ledger', '現在の基準帳簿', '현재 기준 원장'],
  '备注（可选）': ['備註（可選）', 'Notes (Opt.)', 'メモ（任意）', '메모 (선택)'],
  '记录假设前提': ['記錄假設前提', 'Document scenario assumptions', 'シナリオの前提条件を記録', '시나리오 가정 메모'],
  '融资月供 / 总利息': ['融資月供 / 總利息', 'Loan Pmt / Total Interest', 'ローン返済 / 総利息', '대출 월납입 / 총이자'],
  '每月结余': ['每月結餘', 'Monthly Net', '月間収支', '월간 수지'],
  '当前查看': ['目前檢視', 'Viewing', '表示中', '보는 중'],
  '看走势': ['看走勢', 'View Curve', '推移を見る', '추이 보기'],
  '改参数': ['改參數', 'Edit Params', '条件を変更', '매개변수 수정'],
  // Demo Ledger & All 4 Life Templates Entries / Stages / Notes
  '信用卡取现': ['信用卡取現', 'Card Cash Advance', 'キャッシング', '카드 현금서비스'],
  '信用卡周转': ['信用卡周轉', 'Credit Card Float', 'カードつなぎ枠', '카드 회전'],
  '信用卡应急周转': ['信用卡應急周轉', 'Emergency Card Float', '緊急カード枠', '비상 카드 회전'],
  '起算日至首个发薪日前的日常花销': ['起算日至首個發薪日前的日常花銷', 'Daily spending from start date until first payday', '開始日から初回給料日までの日常支出', '시작일부터 첫 급여일까지의 일상 지출'],
  '起算日至首个发薪日前日常花销': ['起算日至首個發薪日前日常花銷', 'Daily spending before first payday', '開始日から初回給料日までの支出', '시작일부터 첫 급여일까지 지출'],
  '稳健现金底盘 + 双概率分支 + 车贷释放拐点 + 阶梯定投达标百万资产示范': [
    '穩健現金底盤 + 雙機率分支 + 車貸釋放拐點 + 階梯定投達標百萬資產示範',
    'Strong cash base, 2 probability branches, debt-relief milestone & tiered DCA building 1M+ net worth.',
    '堅実な現金基盤・2つの確率分岐・完済転換点・段階積立による資産形成デモ。',
    '탄탄한 현금 기반, 2개 확률 분기, 할부 종료 전환점 및 계단식 적립 자산 형성 샘플.',
  ],
  '成长加薪 +8%/年': ['成長加薪 +8%/年', 'Career Growth +8%/yr', '成長昇給 +8%/年', '성장 인상 +8%/년'],
  '稳健递增 +5%/年': ['穩健遞增 +5%/年', 'Steady Raise +5%/yr', '安定昇給 +5%/年', '안정 인상 +5%/년'],
  '按 75% 兑现概率模拟双分支': ['按 75% 兌現機率模擬雙分支', '75% payout odds probability branch', '75% 支給確率の分岐モデル', '75% 지급 확률 분기 모델'],
  '按 75% 兑现概率模拟分支': ['按 75% 兌現機率模擬分支', '75% payout odds branch', '75% 支給確率分岐', '75% 지급 확률 분기'],
  '60% 概率触发的额外季度项目收入': ['60% 機率觸發的額外季度專案收入', 'Extra quarterly consulting deals (60% odds)', '60% 確率の四半期追加案件収入', '60% 확률의 분기 추가 프로젝트 수입'],
  '机酒预订': ['機酒預訂', 'Flights & Hotels', '航空券・ホテル予約', '항공·숙소 예약'],
  '行程尾款': ['行程尾款', 'Trip Balance', '旅行残金', '여행 잔금'],
  '车贷期 ¥4000': ['車貸期 4000', 'Car Loan Phase 4,000', 'ローン期間 4,000', '차량할부기 4,000'],
  '车贷结清加仓至 ¥7000': ['車貸結清加倉至 7000', 'Step-Up After Car Loan 7,000', '完済後増額 7,000', '할부종료 증액 7,000'],
  '工资、分期释放拐点与大额账期时点推演': ['工資、分期釋放拐點與大額帳期時點推演', 'Salary, installment relief milestones & big-bill timing forecast', '給与・分割完済点・大口支払日の資金繰り予測', '급여·할부 종료점 및 대형 결제일 시점 예측'],
  '当前薪资': ['目前薪資', 'Current Salary', '現在の給与', '현재 급여'],
  '次年调薪': ['次年調薪', 'Next-Year Raise', '翌年昇給', '내년 인상'],
  '首年租约': ['首年租約', 'Year-1 Lease', '1年目契約', '1년차 계약'],
  '续约微调': ['續約微調', 'Renewal Adj.', '更新調整', '갱신 조정'],
  '日常餐饮与通勤': ['日常餐飲與通勤', 'Daily Food & Transit', '食費・交通費', '일상 식비·교통비'],
  '数码分期': ['數碼分期', 'Gadget Installment', 'ガジェット分割', '전자기기 할부'],
  '课程/设备分期': ['課程/設備分期', 'Course / Gear Plan', '講座・機材分割', '강의·장비 할부'],
  '年度旅行与体检': ['年度旅行與體檢', 'Annual Trip & Checkup', '年間旅行・健診', '연간 여행·검진'],
  '春节大额开销': ['春節大額開銷', 'Holiday Big Spend', '年末年始の大口支出', '명절 대형 지출'],
  '20 年收入增长、阶梯定投、市场回撤测试与后期 4% 提取回流': ['20 年收入增長、階梯定投、市場回撤測試與後期 4% 提取回流', '20Y income growth, tiered DCA, bear crash shock & 4% retirement drawdown', '20年の昇給・段階積立・下落テスト・後期4%取崩し', '20년 소득 성장, 계단식 적립, 하락장 충격 및 4% 인출'],
  '主业税后收入': ['主業稅後收入', 'Primary Net Income', '本業手取り収入', '본업 세후 소득'],
  '上升期 +8%/年': ['上升期 +8%/年', 'Growth +8%/yr', '成長期 +8%/年', '성장기 +8%/년'],
  '稳态期 +2%/年': ['穩態期 +2%/年', 'Steady +2%/yr', '安定期 +2%/年', '안정기 +2%/년'],
  '第16年起 FIRE 离职': ['第16年起 FIRE 離職', 'FIRE Retirement from Y16', '16年目よりFIRE退職', '16년차 FIRE 은퇴'],
  '居住与房租': ['居住與房租', 'Housing & Rent', '住居費・家賃', '주거 및 월세'],
  '日常生活开支': ['日常生活開支', 'Daily Living Costs', '日常生活費', '일상 생활비'],
  '核心宽基指数定投': ['核心寬基指數定投', 'Core Broad Index DCA', 'コア指数積立投資', '핵심 지수 적립투자'],
  '起步期 ¥4000': ['起步期 4000', 'Starter 4,000', '開始期 4,000', '시작기 4,000'],
  '加速期 ¥7000': ['加速期 7000', 'Ramp-Up 7,000', '加速期 7,000', '가속기 7,000'],
  '冲刺期 ¥9500': ['衝刺期 9500', 'Peak DCA 9,500', 'スパート 9,500', '스퍼트 9,500'],
  '成长期 +8%/年': ['成長期 +8%/年', 'Growth +8%/yr', '成長期 +8%/年', '성장기 +8%/년'],
  '平衡期 +6.5%/年': ['平衡期 +6.5%/年', 'Balanced +6.5%/yr', '均衡期 +6.5%/年', '균형기 +6.5%/년'],
  '稳健提取期 +5%/年': ['穩健提取期 +5%/年', 'Drawdown +5%/yr', '取崩期 +5%/年', '인출기 +5%/년'],
  '模拟熊市回撤 -20%': ['模擬熊市回撤 -20%', 'Simulated Bear Crash -20%', '弱気相場下落 -20%', '하락장 충격 -20%'],
  '双职工家庭、房贷提前还本、育儿分阶段开支与大额购车规划': ['雙職工家庭、房貸提前還本、育兒分階段開支與大額購車規劃', 'Dual-income household, mortgage prepay, staged childcare & car upgrade', '共働き家計・繰上返済・育児段階費・車買替プラン', '맞벌이 가정, 주담대 중도상환, 단계별 육아비 및 차량 교체'],
  '过渡期家庭开支': ['過渡期家庭開支', 'Pre-Period Household Spend', '移行期の家計支出', '전환기 가정 지출'],
  '家庭应急备用金': ['家庭應急備用金', 'Family Emergency Fund', '家族の緊急予備費', '가정 비상금'],
  '家庭月度净收入': ['家庭月度淨收入', 'Household Net Income', '世帯月間手取り', '가정 월 순소득'],
  '稳步增长 +4%/年': ['穩步增長 +4%/年', 'Steady +4%/yr', '堅実成長 +4%/年', '안정 성장 +4%/년'],
  '后5年平稳': ['後5年平穩', 'Final 5Y Flat', '後半5年横ばい', '후반 5년 유지'],
  '家庭房贷月供': ['家庭房貸月供', 'Family Mortgage Payment', '住宅ローン返済', '주택담보대출 월상환'],
  '第5年提前还本': ['第5年提前還本', 'Year-5 Principal Prepay', '5年目繰上返済', '5년차 중도상환'],
  '育儿与教育开支': ['育兒與教育開支', 'Childcare & Education', '育児・教育費', '육아 및 교육비'],
  '0–3岁托育奶粉': ['0–3歲托育奶粉', 'Ages 0–3 Nursery & Baby', '0〜3歳 保育・育児', '0~3세 보육·분유'],
  '幼儿园阶段': ['幼兒園階段', 'Preschool Stage', '幼稚園ステージ', '유치원 단계'],
  '小学兴趣与学杂': ['小學興趣與學雜', 'Primary School & Activities', '小学校・習い事', '초등 학비·예체능'],
  '家庭日常开销': ['家庭日常開銷', 'Household Daily Living', '世帯の日常費', '가정 일상 지출'],
  '年度车险、商保与物业': ['年度車險、商保與物業', 'Annual Auto, Health & HOA', '年間保険・管理費', '연간 보험 및 관리비'],
  '家庭换车计划': ['家庭換車計畫', 'Family Car Upgrade', 'ファミリーカー買替', '가족 차량 교체'],
  '购车定金': ['購車訂金', 'Car Deposit', '車両手付金', '차량 계약금'],
  '提车尾款': ['提車尾款', 'Delivery Balance', '納車残金', '인도 잔금'],
  '子女教育定投基金': ['子女教育定投基金', 'Kids Education DCA Fund', '教育資金積立ファンド', '자녀 교육 적립펀드'],
  '基础顾问费 + 季度大单概率波动 + 6 个月安全底线': ['基礎顧問費 + 季度大單機率波動 + 6 個月安全底線', 'Base retainer + quarterly deal odds + 6-month runway floor', '基本顧問料・四半期案件変動・6ヶ月安全ライン', '기본 자문료 + 분기 수주 변동 + 6개월 안전선'],
  '过渡期开支': ['過渡期開支', 'Pre-Period Spend', '移行期支出', '전환기 지출'],
  '6个月生存安全垫': ['6個月生存安全墊', '6-Month Runway Cushion', '6ヶ月分の生存資金', '6개월 생존 자금'],
  '长期客户月度顾问费': ['長期客戶月度顧問費', 'Retainer Monthly Income', '継続顧客の顧問料', '장기 고객 월 자문료'],
  '季度项目大单回款': ['季度專案大單回款', 'Quarterly Big Project Fee', '四半期大型案件収入', '분기 대형 프로젝트 수입'],
  '旺季大单 70% 概率，淡季保底 ¥8,000': ['旺季大單 70% 機率，淡季保底 8,000', 'Peak deal 70% odds, off-season floor 8,000', '繁忙期案件70%確率、閑散期最低保証8,000', '성수기 수주 70% 확률, 비수기 최저 8,000'],
  '房租与工作室': ['房租與工作室', 'Rent & Studio', '家賃・スタジオ費', '월세 및 작업실'],
  '生活费与订阅工具': ['生活費與訂閱工具', 'Living & SaaS Tools', '生活費・ツール課金', '생활비 및 구독 툴'],
  '年度商业保险与税务预留': ['年度商業保險與稅務預留', 'Annual Insurance & Tax Reserve', '年間保険・税金積立', '연간 보험 및 세금 적립'],
  '稳健债基/指数定投': ['穩健債基/指數定投', 'Balanced Bond / Index DCA', '堅実債券・指数積立', '안정 채권/지수 적립'],

  // ===== 5. EntryEditorDrawer, StageTimelineEditor, RateStagesEditor =====
  '发生概率': ['發生機率', 'Probability', '発生確率', '발생 확률'],
  '概率情景设置': ['機率情境設定', 'Probability Branch', '確率分岐設定', '확률 분기 설정'],
  '100% 确定': ['100% 確定', '100% Certain', '100% 確定', '100% 확정'],
  '预期市值走势': ['預期市值走勢', 'Projected Portfolio', '予想評価額推移', '예상 평가액 추이'],
  '未来走势预览': ['未來走勢預覽', 'Trajectory Preview', '推移プレビュー', '추이 미리보기'],
  '每期现金投入/提取': ['每期現金投入/提取', 'Cash Contribution / Drawdown', '毎期の積立・取崩額', '매기 적립 / 인출액'],
  '本次调整实时影响': ['本次調整即時影響', 'Live Edit Impact', 'リアルタイム影響', '실시간 변경 영향'],
  '市值': ['市值', 'Value', '評価額', '평가액'],
  '投入': ['投入', 'Flow', '積立額', '적립액'],
  '首期': ['首期', 'Start', '初回', '초기'],
  '峰值': ['峰值', 'Peak', '最大', '최고'],
  '末期': ['末期', 'End', '最終', '말기'],
  '期末': ['期末', 'End', '期末', '기말'],
  '长期': ['長期', 'Ongoing', '無期限', '계속'],
  '基础金额': ['基礎金額', 'Base Amount', '基本金額', '기본 금액'],
  '入账周期': ['入帳週期', 'Frequency', '入金周期', '입금 주기'],
  '入账频率': ['入帳頻率', 'Frequency', '入金頻度', '입금 빈도'],
  '入账日': ['入帳日', 'Payday', '入金日', '입금일'],
  '每月几号到账': ['每月幾號到帳', 'Day of Month', '毎月の入金日', '매월 입금일'],
  '到账日期': ['到帳日期', 'Payment Date', '入金予定日', '입금 예정일'],
  '每年几月发放 (1–12)': ['每年幾月發放 (1–12)', 'Payout Month (1–12)', '支給月 (1–12)', '지급 월 (1–12)'],
  '季度首月 (1=1/4/7/10月, 3=3/6/9/12月)': ['季度首月 (1=1/4/7/10月, 3=3/6/9/12月)', 'Quarter Start Mo. (1 or 3)', '四半期開始月 (1 または 3)', '분기 시작월 (1 또는 3)'],
  '起效月份（选填）': ['起效月份（選填）', 'Start Month (Opt.)', '開始月（任意）', '시작 월 (선택)'],
  '终止月份（选填）': ['終止月份（選填）', 'End Month (Opt.)', '終了月（任意）', '종료 월 (선택)'],
  '指定单月金额覆写': ['指定單月金額覆寫', 'Single-Month Override', '特定月の金額上書き', '특정 월 금액 덮어쓰기'],
  '每月入账': ['每月入帳', 'Monthly', '毎月', '매월'],
  '每季入账': ['每季入帳', 'Quarterly', '四半期ごと', '분기별'],
  '每年入账': ['每年入帳', 'Yearly', '毎年', '매년'],
  '单次入账': ['單次入帳', 'One-time', '単発', '1회성'],
  '每月扣款': ['每月扣款', 'Monthly', '毎月', '매월'],
  '每季扣款': ['每季扣款', 'Quarterly', '四半期ごと', '분기별'],
  '每年扣款': ['每年扣款', 'Yearly', '毎年', '매년'],
  '每月定投': ['每月定投', 'Monthly DCA', '毎月積立', '매월 적립'],
  '每年投入': ['每年投入', 'Yearly DCA', '毎年積立', '매년 적립'],
  '每月': ['每月', 'Monthly', '毎月', '매월'],
  '每季': ['每季', 'Quarterly', '四半期', '매분기'],
  '每年': ['每年', 'Yearly', '毎年', '매년'],
  '单次': ['單次', 'Once', '単発', '단건'],
  '每期月供': ['每期月供', 'Monthly Payment', '毎月返済額', '월 상환액'],
  '剩余期数': ['剩餘期數', 'Remaining Periods', '残回数', '남은 회차'],
  '首期扣款月': ['首期扣款月', 'First Payment Mo.', '初回引落月', '첫 상환월'],
  '每月扣款日': ['每月扣款日', 'Billing Day', '毎月の引落日', '매월 결제일'],
  '每年金额': ['每年金額', 'Yearly Amount', '年間金額', '연간 금액'],
  '每季金额': ['每季金額', 'Quarterly Amount', '四半期金額', '분기 금액'],
  '每月金额': ['每月金額', 'Monthly Amount', '月額', '월 금액'],
  '扣款周期': ['扣款週期', 'Billing Cycle', '支払周期', '결제 주기'],
  '每年几月扣款 (1–12)': ['每年幾月扣款 (1–12)', 'Billing Month (1–12)', '引落月 (1–12)', '결제 월 (1–12)'],
  '季度首月 (1–3)': ['季度首月 (1–3)', 'Quarter Start (1–3)', '四半期開始月 (1–3)', '분기 시작월 (1–3)'],
  '扣款日': ['扣款日', 'Day of Month', '引落日', '결제일'],
  '几号扣款': ['幾號扣款', 'Day of Month', '引落日', '결제일'],
  '每年按通胀自动上调': ['每年按通膨自動上調', 'Auto-adjust for inflation yearly', '毎年インフレ率で自動増額', '매년 물가상승률 자동 반영'],
  '每年按通胀 (+2.5%) 自动递增': ['每年按通膨 (+2.5%) 自動遞增', 'Auto-grow +2.5%/yr with inflation', '毎年インフレ (+2.5%) 自動増加', '매년 물가 (+2.5%) 자동 증가'],
  '发生日期': ['發生日期', 'Expense Date', '支出日', '지출 날짜'],
  '刷卡支付': ['刷卡支付', 'Pay by Credit Card', 'クレカ払い', '신용카드 결제'],
  '刷卡（下月还）': ['刷卡（下月還）', 'Credit Card (Next Mo.)', 'クレカ（翌月払）', '카드 결제 (익월 상환)'],
  '可退': ['可退', 'Refundable', '返金可', '환불 가능'],
  '还卡月份': ['還卡月份', 'Card Repay Month', 'カード引落月', '카드 결제월'],
  '还卡日': ['還卡日', 'Card Repay Day', 'カード引落日', '카드 결제일'],
  '提款本金': ['提款本金', 'Loan Principal', '借入元本', '대출 원금'],
  '还款期数': ['還款期數', 'Loan Periods', '返済回数', '상환 기간'],
  '前期月息': ['前期月息', 'Monthly Interest', '初期利息/月', '초기 월 이자'],
  '首期月供(递减)': ['首期月供(遞減)', '1st Payment (Declining)', '初回返済(逓減)', '첫 상환액 (체감)'],
  '配对月供': ['配對月供', 'Paired Monthly', '算出月返済', '계산된 월 상환'],
  '提款日': ['提款日', 'Drawdown Date', '借入日', '대출 실행일'],
  '提款日期': ['提款日期', 'Drawdown Date', '借入日', '대출 실행일'],
  '首期还款月': ['首期還款月', 'First Repay Month', '初回返済月', '첫 상환월'],
  '等额本息': ['等額本息', 'Equal Installment', '元利均等', '원리금균등'],
  '等额本金': ['等額本金', 'Equal Principal', '元金均等', '원금균등'],
  '先息后本': ['先息後本', 'Interest-Only', '利息先払・満期一括', '만기일시상환'],
  '自定义方式': ['自訂方式', 'Custom Schedule', 'カスタム方式', '사용자 지정'],
  '等额本息（每期月供固定）': ['等額本息（每期月供固定）', 'Equal Installment (Fixed Monthly)', '元利均等（毎月定額）', '원리금균등 (매월 동일)'],
  '等额本金（本金固定、月供逐月递减）': ['等額本金（本金固定、月供逐月遞減）', 'Equal Principal (Declining Payment)', '元金均等（毎月減少）', '원금균등 (매월 감소)'],
  '等额本金（月供逐月递减）': ['等額本金（月供逐月遞減）', 'Equal Principal (Declining)', '元金均等（毎月減少）', '원금균등 (매월 감소)'],
  '先息后本（前期还息、末期还本）': ['先息後本（前期還息、末期還本）', 'Interest-Only (Balloon Principal)', '利息のみ・満期元本一括', '만기일시상환 (이자만 납부)'],
  '先息后本（末期还本）': ['先息後本（末期還本）', 'Interest-Only (Balloon)', '満期元本一括', '만기일시상환'],
  '年化利率 APR (%)': ['年化利率 APR (%)', 'Annual APR (%)', '年利率 APR (%)', '연이율 APR (%)'],
  '前期免息月数': ['前期免息月數', 'Interest-Free Mo.', '無利息期間(月)', '무이자 개월 수'],
  '免息月数': ['免息月數', '0% Intro Mo.', '無利息月数', '무이자 개월'],
  '提前结清测算条款': ['提前結清測算條款', 'Early Settlement Rule', '繰上完済ルール', '중도상환 조건'],
  '还剩余本金、免未发生利息': ['還剩餘本金、免未發生利息', 'Remaining principal only (no future interest)', '残元本のみ返済（将来利息免除）', '잔여 원금만 상환 (미래 이자 면제)'],
  '等额本息摊销': ['等額本息攤銷', 'Amortized principal balance', '元利均等償却', '원리금균등 상각'],
  '全额付清剩余本息': ['全額付清剩餘本息', 'Full remaining principal + interest', '残元利金を全額返済', '잔여 원리금 전액 상환'],
  '计划提前结清月（选填）': ['計畫提前結清月（選填）', 'Planned Payoff Mo. (Opt.)', '繰上完済予定月（任意）', '중도상환 예정월 (선택)'],
  '每年投入金额': ['每年投入金額', 'Yearly Contribution', '年間積立額', '연간 적립액'],
  '每月定投金额': ['每月定投金額', 'Monthly DCA Amount', '毎月積立額', '월 적립액'],
  '投入周期': ['投入週期', 'Contribution Cycle', '積立周期', '적립 주기'],
  '预期收益率 (%)': ['預期收益率 (%)', 'Expected Return (%)', '期待利回り (%)', '기대 수익률 (%)'],
  '收益率口径': ['收益率口徑', 'Rate Basis', '利回り基準', '수익률 기준'],
  '年化 (%)': ['年化 (%)', 'Annual (%)', '年率 (%)', '연율 (%)'],
  '月化 (%)': ['月化 (%)', 'Monthly (%)', '月率 (%)', '월율 (%)'],
  '年化 %': ['年化 %', 'Annual %', '年率 %', '연율 %'],
  '月化 %': ['月化 %', 'Monthly %', '月率 %', '월율 %'],
  '年化': ['年化', 'Annual', '年率', '연율'],
  '月化': ['月化', 'Monthly', '月率', '월율'],
  '复利等效折算': ['複利等效折算', 'Compounded Equivalent', '複利換算', '복리 환산'],
  '复利折算': ['複利折算', 'Equivalent', '複利換算', '복리 환산'],
  '已有持仓本金 (选填)': ['已有持倉本金 (選填)', 'Existing Balance (Opt.)', '既存保有額（任意）', '기존 보유액 (선택)'],
  '已有持仓 (选填)': ['已有持倉 (選填)', 'Initial Holdings (Opt.)', '既存保有額（任意）', '기존 보유액 (선택)'],
  '投资目标金额 (选填)': ['投資目標金額 (選填)', 'Target Goal (Opt.)', '目標金額（任意）', '목표 금액 (선택)'],
  '投资目标 (选填)': ['投資目標 (選填)', 'Target Goal (Opt.)', '目標金額（任意）', '목표 금액 (선택)'],
  '每年几月投入 (1-12)': ['每年幾月投入 (1-12)', 'Invest Month (1–12)', '積立月 (1–12)', '적립 월 (1–12)'],
  '每年几月投入': ['每年幾月投入', 'Invest Month', '積立月', '적립 월'],
  '每月几号扣款': ['每月幾號扣款', 'Contribution Day', '毎月の積立日', '매월 적립일'],
  '开始定投月': ['開始定投月', 'Start Month', '積立開始月', '적립 시작월'],
  '提取起始月': ['提取起始月', 'Drawdown Start Mo.', '取崩開始月', '인출 시작월'],
  '每月提取金额 (¥)': ['每月提取金額', 'Monthly Drawdown', '毎月取崩額', '월 인출액'],
  '年化提取比例 (%)': ['年化提取比例 (%)', 'Annual Drawdown %', '年率取崩 (%)', '연간 인출률 (%)'],
  '不提取': ['不提取', 'No Drawdown', '取崩しなし', '인출 안 함'],
  '每月固定提取': ['每月固定提取', 'Fixed Monthly', '毎月定額取崩', '매월 정액 인출'],
  '按年化比例提取': ['按年化比例提取', 'Annual % Rule', '年率％取崩', '연율 % 인출'],
  '遇备用金缺口时自动暂停当月定投': ['遇備用金缺口時自動暫停當月定投', 'Auto-pause DCA when cash dips below reserve', '予備費割れ時は当月の積立を自動一時停止', '비상금 미달 시 해당 월 적립 자동 일시중지'],
  '锁定金额': ['鎖定金額', 'Locked Reserve', '確保金額', '비상금 금액'],
  '底线起始日': ['底線起始日', 'Enforce From', '監視開始日', '기준 적용일'],
  '缺口自动取现': ['缺口自動取現', 'Auto Cash Advance', '不足時自動キャッシング', '부족 시 자동 현금서비스'],
  '生效日': ['生效日', 'Effective From', '開始日', '시작일'],
  '结束日': ['結束日', 'End Date', '終了日', '종료일'],
  '项目名称 *': ['項目名稱 *', 'Entry Name *', '項目名 *', '항목 이름 *'],
  '输入金额': ['輸入金額', 'Enter amount', '金額を入力', '금액 입력'],
  '提款本金 (¥)': ['提款本金', 'Loan Principal', '借入元本', '대출 원금'],
  '每期月供 (¥)': ['每期月供', 'Monthly Payment', '毎月返済額', '월 상환액'],
  '每年投入 (¥)': ['每年投入', 'Yearly Contribution', '年間積立額', '연간 적립액'],
  '每月定投 (¥)': ['每月定投', 'Monthly DCA', '毎月積立額', '월 적립액'],
  '每月金额 (¥)': ['每月金額', 'Monthly Amount', '月額', '월 금액'],
  '金额 (¥)': ['金額', 'Amount', '金額', '금액'],
  '如：每月工资 / 年终奖 / 公积金': ['如：每月工資 / 年終獎 / 公積金', 'e.g. Salary / Bonus / Side Income', '例：月給 / ボーナス / 副業収入', '예: 월급 / 성과급 / 부수입'],
  '如：房租 / 餐饮交通 / 宽带': ['如：房租 / 餐飲交通 / 寬頻', 'e.g. Rent / Groceries / Commute', '例：家賃 / 食費・交通費 / 通信費', '예: 월세 / 식비·교통비 / 통신비'],
  '如：工行信用卡分期 / 车贷': ['如：信用卡分期 / 車貸', 'e.g. Auto Loan / Card Installment', '例：カーローン / 分割払い', '예: 자동차 할부 / 카드 할부'],
  '如：春节红包 / 车险 / 旅游': ['如：春節紅包 / 車險 / 旅遊', 'e.g. Travel / Insurance / Gifts', '例：旅行 / 自動車保険 / 冠婚葬祭', '예: 여행 / 자동차 보험 / 경조사'],
  '如：沪深300定投 / 纳指ETF / 储蓄国债': ['如：大盤指數定投 / 納指ETF / 債券', 'e.g. S&P 500 / Nasdaq ETF / Bonds', '例：全世界株式 / S&P500 積立', '예: S&P500 / 나스닥 ETF 적립'],
  '如：信用周转借款': ['如：信用周轉借款', 'e.g. Personal Loan / Credit Line', '例：つなぎ融資 / ローン', '예: 신용대출 / 비상 대출'],
  '如 4.5': ['如 4.5', 'e.g. 4.5', '例 4.5', '예 4.5'],
  '如 200000': ['如 200000', 'e.g. 200000', '例 200000', '예 200000'],
  '如 3000': ['如 3000', 'e.g. 3000', '例 3000', '예 3000'],
  '如 4': ['如 4', 'e.g. 4', '例 4', '예 4'],
  '如 8': ['如 8', 'e.g. 8', '例 8', '예 8'],
  '例如 2.5（默认 0 不变）': ['例如 2.5（預設 0 不變）', 'e.g. 2.5 (default 0)', '例 2.5（既定 0）', '예 2.5 (기본 0)'],
  // Stage & Accordion Titles
  '进阶规划（分阶段 / 调价 / 特殊规则）': ['進階規劃（分階段 / 調價 / 特殊規則）', 'Advanced Stages & Rules', '詳細プラン（段階・変動・特別ルール）', '고급 계획 (단계 / 가격변동 / 특수규칙)'],
  '进阶规划（分阶段调薪 / 断档 / 单月覆写）': ['進階規劃（分階段調薪 / 斷檔 / 單月覆寫）', 'Advanced (Pay Stages / Pause / Overrides)', '詳細設定（昇給・休職・単月上書き）', '고급 설정 (급여 단계 / 휴직 / 월별 덮어쓰기)'],
  '进阶规划（分阶段调薪 / 涨跌幅 · 可选）': ['進階規劃（分階段調薪 / 漲跌幅 · 可選）', 'Advanced (Pay Stages / Growth · Opt.)', '詳細設定（段階昇給・増減率 · 任意）', '고급 설정 (급여 단계 / 증감률 · 선택)'],
  '进阶规划（提前还本 / LPR 阶段月供调整）': ['進階規劃（提前還本 / LPR 階段月供調整）', 'Advanced (Prepayments / Rate Resets)', '詳細設定（繰上返済・返済額変更）', '고급 설정 (중도상환 / 상환액 변경)'],
  '进阶规划（提前还本 / 阶段月供 · 可选）': ['進階規劃（提前還本 / 階段月供 · 可選）', 'Advanced (Prepayments / Stages · Opt.)', '詳細設定（繰上返済・段階返済 · 任意）', '고급 설정 (중도상환 / 단계 상환 · 선택)'],
  '进阶规划（阶段调价 / 通胀联动 / 起止月）': ['進階規劃（階段調價 / 通膨聯動 / 起止月）', 'Advanced (Price Stages / Inflation / Dates)', '詳細設定（段階価格・インフレ・期間）', '고급 설정 (단계 가격 / 물가 연동 / 기간)'],
  '进阶规划（阶段调价 / 通胀联动 · 可选）': ['進階規劃（階段調價 / 通膨聯動 · 可選）', 'Advanced (Stages / Inflation · Opt.)', '詳細設定（段階価格・インフレ · 任意）', '고급 설정 (단계 가격 / 물가 연동 · 선택)'],
  '进阶规划（分笔节点付款 / 远期价格浮幅）': ['進階規劃（分筆節點付款 / 遠期價格浮幅）', 'Advanced (Split Milestones / Price Growth)', '詳細設定（分割払・将来価格変動）', '고급 설정 (분할 결제 / 미래 가격 변동)'],
  '进阶规划（分笔付款 / 远期调价 · 可选）': ['進階規劃（分筆付款 / 遠期調價 · 可選）', 'Advanced (Milestones / Price Adj. · Opt.)', '詳細設定（分割払・価格調整 · 任意）', '고급 설정 (분할 결제 / 가격 조정 · 선택)'],
  '进阶规划（还款方式 / 免息期 / 计划提前结清）': ['進階規劃（還款方式 / 免息期 / 計畫提前結清）', 'Advanced (Repayment Type / 0% Intro / Payoff)', '詳細設定（返済方式・無利息・繰上完済）', '고급 설정 (상환방식 / 무이자 / 중도완납)'],
  '进阶规划（还款方式 / 年化利率 / 提前结清 · 可选）': ['進階規劃（還款方式 / 年化利率 / 提前結清 · 可選）', 'Advanced (Method / APR / Early Payoff · Opt.)', '詳細設定（方式・金利・繰上完済 · 任意）', '고급 설정 (방식 / 금리 / 중도완납 · 선택)'],
  '进阶规划（阶梯定投 / 多阶段收益 / 冲击与提取）': ['進階規劃（階梯定投 / 多階段收益 / 衝擊與提取）', 'Advanced (Tiered DCA / Multi-Return / Shocks & Drawdown)', '詳細設定（段階積立・複数利回り・取崩）', '고급 설정 (계단식 적립 / 다단계 수익률 / 인출)'],
  '进阶规划（阶梯投入 / 多阶段收益 / 冲击与提取 · 可选）': ['進階規劃（階梯投入 / 多階段收益 / 衝擊與提取 · 可選）', 'Advanced (Tiers / Returns / Drawdown · Opt.)', '詳細設定（段階積立・利回り・取崩 · 任意）', '고급 설정 (단계 적립 / 수익률 / 인출 · 선택)'],
  '多阶段收入计划（金额换挡 / 涨跌幅）': ['多階段收入計畫（金額換檔 / 漲跌幅）', 'Multi-Stage Income Plan (Fixed Tiers / % Growth)', '多段階収入プラン（定額・増減率）', '다단계 수입 계획 (고정 금액 / 증감률)'],
  '可设固定换挡金额（填 0 即停薪/退休）或按年/月比例涨跌': [
    '可設固定換檔金額（填 0 即停薪/退休）或按年/月比例漲跌',
    'Set fixed tiers (0 = sabbatical/retire) or annual/monthly % growth.',
    '固定額（0＝休職/退職）または年率・月率の増減を設定可能。',
    '고정 금액(0=휴직/은퇴) 또는 연·월 증감률을 설정할 수 있습니다.',
  ],
  '阶段月供变化（如 LPR 重定价 / 宽限期）': ['階段月供變化（如利率重定價 / 寬限期）', 'Payment Stages (Rate Resets / Grace Period)', '返済額ステージ（金利見直し・据置）', '상환액 단계 (금리 재산정 / 거치기간)'],
  '默认各期月供一致；房贷/车贷利率调整时可设阶段月供': [
    '預設各期月供一致；房貸/車貸利率調整時可設階段月供',
    'Same monthly payment by default; add stages for rate adjustments.',
    '既定は毎月定額。金利改定時に段階的な返済額を設定できます。',
    '기본은 매월 동일하며 금리 조정 시 단계별 상환액을 설정할 수 있습니다.',
  ],
  '分阶段金额 / 涨跌幅（如房租续约、育儿阶段）': ['分階段金額 / 漲跌幅（如房租續約、育兒階段）', 'Staged Amount / % (Rent Renewal, Childcare)', '段階金額・増減率（家賃更新・育児期など）', '단계별 금액 / 증감률 (월세 갱신, 육아 등)'],
  '可设固定阶梯金额（0 即归零停付）或按比例随通胀增长': [
    '可設固定階梯金額（0 即歸零停付）或按比例隨通膨增長',
    'Set fixed tiers (0 = stop) or grow proportionally with inflation.',
    '固定ステージ（0＝停止）またはインフレ連動を設定可能。',
    '고정 단계(0=종료) 또는 물가 연동 증가를 설정할 수 있습니다.',
  ],
  '定投投入额分阶段（阶梯加仓 / 暂停 / 递增）': ['定投投入額分階段（階梯加倉 / 暫停 / 遞增）', 'Tiered Contributions (Step-up / Pause / Growth)', '積立額ステージ（増額・休止・逓増）', '단계별 적립액 (증액 / 일시중지 / 증가)'],
  '定投投入额分阶段': ['定投投入額分階段', 'Tiered Contributions', '積立額ステージ', '단계별 적립액'],
  '可设置如：前 3 年每月 ¥2000 → 第 4 年起 ¥5000 → 第 11 年暂停(¥0)': [
    '可設定如：前 3 年每月 2000 → 第 4 年起 5000 → 第 11 年暫停(0)',
    'e.g. Y1–3: 2,000/mo → Y4+: 5,000/mo → Y11: pause (0)',
    '例：1〜3年目 2,000/月 → 4年目〜 5,000 → 11年目休止(0)',
    '예: 1~3년 월 2,000 → 4년차 5,000 → 11년차 일시중지(0)',
  ],
  '多阶段收益率（优先于上方单一收益率）': ['多階段收益率（優先於上方單一收益率）', 'Multi-Stage Return Rates (Overrides Base Rate)', '多段階利回り（上の単一利回りより優先）', '다단계 수익률 (상단 기본 수익률 우선 적용)'],
  '多阶段收益率': ['多階段收益率', 'Multi-Stage Returns', '多段階利回り', '다단계 수익률'],
  '未配置阶段时按上方单一收益率复利；可添加多阶段应对不同市场周期': [
    '未配置階段時按上方單一收益率複利；可新增多階段應對不同市場週期',
    'Uses base rate if empty; add stages to model bull/bear market cycles.',
    '未設定時は上の基本利回りで複利計算。相場サイクル別に設定可。',
    '미설정 시 상단 기본 수익률 적용, 시장 사이클별 단계 추가 가능.',
  ],
  '按阶段模拟牛熊周期收益率': ['按階段模擬牛熊週期收益率', 'Simulate bull & bear cycle returns by stage', '相場サイクル別の利回りを設定', '상승·하락 사이클별 수익률 설정'],
  '后期提取回流（选填）': ['後期提取回流（選填）', 'Drawdown Phase (Opt.)', '後期取崩し（任意）', '후기 인출 설정 (선택)'],
  '分阶段金额 / 涨跌幅': ['分階段金額 / 漲跌幅', 'Staged Amount / %', '段階金額・増減率', '단계별 금액 / 증감률'],
  '支持按阶段设固定金额（填 0 即暂停）或按年/月比例涨跌': [
    '支援按階段設固定金額（填 0 即暫停）或按年/月比例漲跌',
    'Configure fixed tiers (0 = pause) or annual/monthly % changes.',
    '段階ごとの定額（0＝休止）または年率・月率変動を設定できます。',
    '단계별 고정 금액(0=중지) 또는 연·월 증감률을 설정할 수 있습니다.',
  ],
  '固定金额': ['固定金額', 'Fixed Amount', '固定額', '고정 금액'],
  '按比例涨跌': ['按比例漲跌', '% Growth/Decline', '増減率 (%)', '비율 증감 (%)'],
  '金额阶段': ['金額階段', 'Amount Stage', '金額ステージ', '금액 단계'],
  '比例涨跌': ['比例漲跌', '% Stage', '増減ステージ', '비율 단계'],
  '起始月': ['起始月', 'From Mo.', '開始月', '시작월'],
  '结束月(空=长期)': ['結束月(空=長期)', 'To Mo. (∞)', '終了月(空=無期限)', '종료월(빈칸=계속)'],
  '阶段金额（0=暂停）': ['階段金額（0=暫停）', 'Amount (0=Pause)', '金額 (0=休止)', '금액 (0=중지)'],
  '涨跌幅 %': ['漲跌幅 %', 'Rate %', '増減率 %', '증감률 %'],
  '口径': ['口徑', 'Basis', '基準', '기준'],
  '年': ['年', 'Yr', '年', '년'],
  '月': ['月', 'Mo', '月', '월'],
  '添加阶段': ['新增階段', 'Add Stage', 'ステージ追加', '단계 추가'],
  '删除阶段': ['刪除階段', 'Remove Stage', 'ステージ削除', '단계 삭제'],
  '点击切换年化 / 月化': ['點擊切換年化 / 月化', 'Toggle Annual / Monthly', '年率・月率を切替', '연율 / 월율 전환'],
  '每年稳涨 5%': ['每年穩漲 5%', 'Steady +5%/yr', '毎年 +5%', '매년 +5% 상승'],
  '前10年+10% → 后降档': ['前10年+10% → 後降檔', 'Y1–10 +10% → Step Down', '10年+10%→減速', '10년 +10% → 둔화'],
  '3年后涨薪30%': ['3年後漲薪30%', '+30% Raise in 3Y', '3年後 +30%', '3년 후 +30% 인상'],
  '通胀 +2.5%/年': ['通膨 +2.5%/年', 'Inflation +2.5%/yr', 'インフレ +2.5%/年', '물가 +2.5%/년'],
  '2年后涨 10%': ['2年後漲 10%', '+10% in 2Y', '2年後 +10%', '2년 후 +10%'],
  '3年后归零': ['3年後歸零', 'Ends in 3Y', '3年後終了', '3년 후 종료'],
  '阶梯加仓 (3年翻倍)': ['階梯加倉 (3年翻倍)', 'Double DCA in 3Y', '3年で倍増', '3년 후 2배 증액'],
  '投入每年+5%': ['投入每年+5%', '+5%/yr Step-up', '毎年 +5% 増額', '매년 +5% 증액'],
  '10年后停止投入': ['10年後停止投入', 'Stop After 10Y', '10年後停止', '10년 후 적립 중지'],
  '第2年起月供降 8%': ['第2年起月供降 8%', '-8% Payment from Y2', '2年目から -8%', '2년차부터 -8%'],
  '市场回撤压测': ['市場回撤壓測', 'Drawdown Shock', '下落テスト', '하락장 충격'],
  '奖金加仓': ['獎金加倉', 'Bonus Top-Up', 'ボーナス追加', '보너스 추가매수'],
  '部分止盈赎回': ['部分止盈贖回', 'Partial Redeem', '一部利確', '일부 환매'],
  '价格波动': ['價格波動', 'Market Shock', '価格変動', '가격 변동'],
  '部分赎回': ['部分贖回', 'Redeem', '一部取崩', '일부 환매'],
  '单次加仓': ['單次加倉', 'Lump Top-Up', 'スポット買付', '일시 추가매수'],
  '提前还本': ['提前還本', 'Prepayment', '繰上返済', '중도상환'],
  '添加提前还本': ['新增提前還本', 'Add Prepayment', '繰上返済を追加', '중도상환 추가'],
  '定金 30%': ['訂金 30%', '30% Deposit', '手付金 30%', '계약금 30%'],
  '尾款 70%': ['尾款 70%', '70% Final', '残金 70%', '잔금 70%'],
  '拆 30%+70%': ['拆 30%+70%', 'Split 30/70', '30%+70% 分割', '30%+70% 분할'],
  '加一笔': ['加一筆', 'Milestone', '1回追加', '분할 추가'],
  '阶段名': ['階段名', 'Stage Name', '段階名', '단계명'],
  '分笔合计（覆盖单笔总额）': ['分筆合計（覆蓋單筆總額）', 'Milestone Total (Overrides Base)', '分割合計（総額を上書き）', '분할 합계 (총액 대체)'],
  '正数=涨价/通胀 · 负数=降价': ['正數=漲價/通膨 · 負數=降價', '+ = price rise / - = drop', '+は値上がり・-は値下がり', '+ 상승 / - 하락'],

  // ===== 6. Power Engine Modals =====
  '人生决策沙盘': ['人生決策沙盤', 'Decision Sandbox', '人生決断サンドボックス', '인생 결정 샌드박스'],
  '人生重大决策沙盘 · 平行宇宙对比': ['人生重大決策沙盤 · 平行宇宙對比', 'Life Decision Sandbox · Parallel Universe', '人生決断サンドボックス・パラレル比較', '인생 결정 샌드박스 · 평행우주 비교'],
  '在不动真实账本的前提下，1 秒测清任何重大决策对未来现金流与净资产的真实影响': [
    '在不動真實帳本的前提下，1 秒測清任何重大決策對未來現金流與淨資產的真實影響',
    'Test major life decisions without touching your real ledger—see cashflow & net worth impact in 1s.',
    '実際の家計簿を変更せず、人生の大きな決断が将来の資金繰りと純資産に与える影響を1秒で試算。',
    '실제 원장을 건드리지 않고 큰 결정이 미래 현금흐름과 순자산에 미치는 영향을 1초 만에 비교합니다.',
  ],
  '买车 / 买房': ['買車 / 買房', 'Car / Home', '車・住宅購入', '차량 / 주택'],
  '裸辞 / 降薪': ['裸辭 / 降薪', 'Sabbatical / Cut', '休職・減収', '휴직 / 감봉'],
  '还贷 vs 投资': ['還貸 vs 投資', 'Prepay vs Invest', '繰上返済 vs 投資', '상환 vs 투자'],
  '结婚 / 育儿': ['結婚 / 育兒', 'Family / Kids', '結婚・育児', '결혼 / 육아'],
  '突发危机': ['突發危機', 'Black Swan', '突発リスク', '돌발 위기'],
  '大额购置': ['大額購置', 'Big Purchase', '大型購入', '대형 구매'],
  '职业变动': ['職業變動', 'Career Shift', 'キャリア変更', '커리어 변동'],
  '闲钱 PK': ['閒錢 PK', 'Cash Battle', '余剰資金比較', '여유자금 비교'],
  '家庭大事': ['家庭大事', 'Family Event', 'ライフイベント', '가정 행사'],
  '黑天鹅': ['黑天鵝', 'Black Swan', 'ブラックスワン', '블랙스완'],
  '购买新能源车': ['購買新能源車', 'Buy Electric Vehicle', 'EV 車購入', '전기차 구매'],
  '迎接新生命': ['迎接新生命', 'New Baby Plan', '出産・育児計画', '출산·육아 계획'],
  '闲钱提前还贷 vs 复利投资': ['閒錢提前還貸 vs 複利投資', 'Prepay Debt vs Compound Investing', '繰上返済 vs 複利投資', '중도상환 vs 복리 투자'],
  '突发医疗/资产冲击': ['突發醫療/資產衝擊', 'Medical / Market Shock', '医療・資産ショック', '의료/자산 충격'],
  '购置项目': ['購置項目', 'Purchase Item', '購入項目', '구매 항목'],
  '购置月份': ['購置月份', 'Purchase Mo.', '購入月', '구매 월'],
  '总价 (¥)': ['總價', 'Total Price', '総額', '총액'],
  '首付 (¥ · 全款填总价)': ['頭期款 (全款填總價)', 'Down Payment', '頭金', '선수금'],
  '贷(期)': ['貸(期)', 'Term (mo)', '回数', '할부(월)'],
  '利率%': ['利率%', 'APR %', '金利%', '금리%'],
  '持续月数': ['持續月數', 'Duration (mo)', '継続月数', '지속 개월'],
  '期间收入保留 % (0=裸辞)': ['期間收入保留 % (0=裸辭)', 'Income Kept % (0=Quit)', '収入維持率 % (0=休職)', '소득 유지율 % (0=휴직)'],
  '非房租开支主动缩减 %': ['非房租開支主動縮減 %', 'Lifestyle Cut %', '生活費削減 %', '생활비 절감 %'],
  '操作月份': ['操作月份', 'Action Month', '実行月', '실행 월'],
  '可用闲钱金额 (¥)': ['可用閒錢金額', 'Available Cash', '余剰資金', '여유 자금'],
  '方案 A：贷款利率 %': ['方案 A：貸款利率 %', 'Option A: Debt APR %', '案A：借入金利 %', '안 A: 대출 금리 %'],
  '方案 B：投资预期年化 %': ['方案 B：投資預期年化 %', 'Option B: Invest Return %', '案B：投資期待年率 %', '안 B: 투자 기대연율 %'],
  '事件名称': ['事件名稱', 'Event Name', 'イベント名', '이벤트 이름'],
  '初期一次性支出 (¥)': ['初期一次性支出', 'Upfront Cost', '初期費用', '초기 일시 지출'],
  '新增月度支出 (¥)': ['新增月度支出', 'Added Monthly Cost', '追加月額支出', '월간 추가 지출'],
  '突发月份': ['突發月份', 'Shock Month', '発生月', '발생 월'],
  '突发大额现金支出 (¥)': ['突發大額現金支出', 'Sudden Cash Expense', '突発現金支出', '돌발 현금 지출'],
  '同步投资市场暴跌 (%)': ['同步投資市場暴跌 (%)', 'Market Crash (%)', '市場急落 (%)', '시장 급락 (%)'],
  '方案 A：提前还贷': ['方案 A：提前還貸', 'Option A: Prepay Debt', '案A：繰上返済', '안 A: 중도상환'],
  '方案 A (还贷)': ['方案 A (還貸)', 'Option A (Prepay)', '案A (返済)', '안 A (상환)'],
  '方案 B（投资）': ['方案 B（投資）', 'Option B (Invest)', '案B (投資)', '안 B (투자)'],
  '方案 B (投资)': ['方案 B (投資)', 'Option B (Invest)', '案B (投資)', '안 B (투자)'],
  '决策后': ['決策後', 'With Decision', '決断後', '결정 후'],
  '仅测算，不改动账本': ['僅測算，不改動帳本', 'Discard Simulation', '試算のみで閉じる', '시뮬레이션만 닫기'],
  '正式写入我的账本': ['正式寫入我的帳本', 'Apply to My Ledger', '家計簿に反映する', '내 원장에 적용'],
  '最低可花余额（斩杀线）': ['最低可動用餘額（底線）', 'Lowest Spendable Floor', '最低余剰キャッシュ', '최저 가용현금 (마지노선)'],
  '期末总净资产': ['期末總淨資產', 'Ending Net Worth', '期末純資産', '기말 총순자산'],
  '资金链穿底检测': ['資金鏈穿底檢測', 'Solvency Check', '資金ショート判定', '자금 고갈 점검'],
  '全程不穿底': ['全程不穿底', 'Always Solvent', '全期間ショートなし', '전 기간 흑자 유지'],
  '原轨迹': ['原軌跡', 'Baseline', '元の推移', '기존 추이'],
  '决策后轨迹': ['決策後軌跡', 'With Decision', '決断後の推移', '결정 후 추이'],
  '总净资产': ['總淨資產', 'Net Worth', '純資産', '총순자산'],
  '现金余额': ['現金餘額', 'Cash Balance', '現金残高', '현금 잔액'],
  '全周期现金流安全，始终守住应急备用金底线': ['全週期現金流安全，始終守住應急備用金底線', 'Cashflow stays safely above your emergency reserve throughout.', '全期間を通じて予備費ラインを安全に維持できます。', '전 기간 동안 비상금 기준선을 안전하게 지킵니다.'],
  '两套方案期末净资产基本持平': ['兩套方案期末淨資產基本持平', 'Both options finish with nearly identical net worth.', '両案の期末純資産はほぼ同等です。', '두 방안의 기말 순자산이 거의 동일합니다.'],

  // Stress Checkup Modal
  '蒙特卡洛 500 次真实波动 & 黑天鹅抗压体检': ['蒙地卡羅 500 次真實波動 & 黑天鵝抗壓健檢', 'Monte Carlo 500-Path & Stress Checkup', 'モンテカルロ500回変動 & 耐久診断', '몬테카를로 500회 변동 & 스트레스 진단'],
  '本地毫秒级完成 500 组随机牛熊波动路径 + 失业生存跑道 + 突发支出承压评估': [
    '本地毫秒級完成 500 組隨機牛熊波動路徑 + 失業生存跑道 + 突發支出承壓評估',
    '500 local market-volatility simulations + unemployment runway + sudden shock stress test.',
    'ローカルで500通りの市場変動・失業時の生存日数・突発支出への耐性を瞬時に診断します。',
    '로컬에서 500회 시장 변동 시뮬레이션, 실직 생존 일수, 돌발 지출 내구도를 즉시 진단합니다.',
  ],
  '稳健债基 5%': ['穩健債基 5%', 'Bonds 5%', '債券 5%', '채권형 5%'],
  '股债平衡 12%': ['股債平衡 12%', 'Balanced 12%', 'バランス 12%', '혼합형 12%'],
  '宽基指数 18%': ['寬基指數 18%', 'Index 18%', 'インデックス 18%', '지수형 18%'],
  '科技成长 26%': ['科技成長 26%', 'Growth 26%', 'グロース 26%', '성장주 26%'],
  '未设目标': ['未設目標', 'No Goal', '目標未設定', '목표 미설정'],
  '在定投条目填目标额即可测算胜率': ['在定投項目填目標額即可測算勝率', 'Set a goal on any DCA entry to compute win odds', '積立項目に目標額を設定すると勝率を算出', '적립 항목에 목표액을 입력하면 승률 계산'],
  '当前假设年化波动率': ['目前假設年化波動率', 'Assumed Annual Volatility', '前提年率ボラティリティ', '가정 연 변동성'],
  '（当前账本暂无定投条目，故呈现确定性现金轨迹）': ['（目前帳本暫無定投項目，故呈現確定性現金軌跡）', '(No DCA entries yet — showing deterministic cash path)', '（積立項目がないため確定現金推移を表示中）', '(적립 항목이 없어 확정 현금 추이를 표시합니다)'],
  'P90 顺风行情': ['P90 順風行情', 'P90 Bull', 'P90 強気相場', 'P90 강세장'],
  'P50 中位预期': ['P50 中位預期', 'P50 Median', 'P50 中央値', 'P50 중앙값'],
  'P10 倒霉行情': ['P10 逆風行情', 'P10 Bear', 'P10 弱気相場', 'P10 약세장'],
  '生成脱敏海报': ['產生脫敏海報', 'Export Poster', 'ポスター出力', '포스터 저장'],
  '账本抗压防弹评级': ['帳本抗壓防彈評級', 'Resilience Grade', '家計耐久ランク', '재무 내구도 등급'],
  '如果今天突然断薪 · 生存跑道': ['如果今天突然斷薪 · 生存跑道', 'If Income Stops Today · Runway', '今日収入が止まったら・生存日数', '오늘 소득이 끊기면 · 생존 기간'],
  '蒙特卡洛目标胜率': ['蒙地卡羅目標勝率', 'Monte Carlo Goal Odds', '目標達成確率 (MC)', '목표 달성 승률 (MC)'],
  '500 次随机市场波动置信扇形（总净资产 P10 / P50 / P90）': ['500 次隨機市場波動信賴扇形（總淨資產 P10 / P50 / P90）', '500-Path Market Volatility Fan (Net Worth P10 / P50 / P90)', '500回ランダム市場変動ファンチャート（純資産 P10 / P50 / P90）', '500회 시장 변동 신뢰 팬 차트 (순자산 P10 / P50 / P90)'],
  'P10 逆风期末净资产': ['P10 逆風期末淨資產', 'P10 Bear Case', 'P10 逆風シナリオ', 'P10 약세장'],
  'P50 中位期末净资产': ['P50 中位期末淨資產', 'P50 Median', 'P50 中央値', 'P50 중앙값'],
  'P90 顺风期末净资产': ['P90 順風期末淨資產', 'P90 Bull Case', 'P90 順風シナリオ', 'P90 강세장'],
  '突发大额支出抗冲击测试（首月突然支出）': ['突發大額支出抗衝擊測試（首月突發支出）', 'Sudden Emergency Expense Shock Test', '突発的な大口支出への耐性テスト', '돌발 대형 지출 충격 테스트'],
  '全周期最脆弱的 3 个资金时点': ['全週期最脆弱的 3 個資金時點', 'Top 3 Tightest Cash Dates', '最も資金が逼迫する上位3時点', '가장 취약한 현금 시점 TOP 3'],
  '安全守住备用金': ['安全守住備用金', 'Reserve intact', '予備費を維持', '비상금 유지'],
  '不穿底，但动用备用金': ['不穿底，但動用備用金', 'Solvent, dips into reserve', '黒字だが予備費を使用', '흑자이나 비상금 사용'],
  '抗风险极强 · 现金流底线稳固，具备充分的突发事件缓冲垫': ['抗風險極強 · 現金流底線穩固，具備充分的突發事件緩衝墊', 'Bulletproof — rock-solid cash floor with deep emergency buffer.', '極めて強固・予備費基盤が安定し突発支出への耐性が十分。', '매우 탄탄함 · 현금흐름 기반이 견고하고 충분한 비상 버퍼 보유.'],
  '结构稳健 · 全程不穿底且具备较好的应急生存跑道': ['結構穩健 · 全程不穿底且具備較好的應急生存跑道', 'Resilient — always solvent with a healthy survival runway.', '堅実な構造・全期間黒字で十分な生存日数を確保。', '안정적 구조 · 전 기간 흑자 및 양호한 생존 런웨이 확보.'],
  '总体可控 · 常规路径达标，但面对大额突发支出存在一定承压点': ['總體可控 · 常規路徑達標，但面對大額突發支出存在一定承壓點', 'Manageable — baseline holds, though large shocks add pressure.', '概ね安定・通常経路は安全だが大口突発支出にやや脆弱。', '대체로 안정 · 기본 경로는 안전하나 대형 돌발 지출에 압박 존재.'],
  '局部紧绷 · 存在低于应急备用金的脆弱窗口，建议重点关注薄弱月份': ['局部緊繃 · 存在低於應急備用金的脆弱窗口，建議重點關注薄弱月份', 'Tight windows — dips below emergency reserve in certain months.', '一部逼迫・予備費を下回る脆弱な月があります。', '일부 긴장 구간 · 비상금 미달 취약 월이 존재합니다.'],
  '高危预警 · 现有轨迹存在现金穿底或极短生存跑道风险': ['高危預警 · 現有軌跡存在現金穿底或極短生存跑道風險', 'High Risk — projected cash deficit or very short runway.', '高リスク警告・資金ショートまたは極端に短い生存期間。', '고위험 경고 · 현금 고갈 또는 매우 짧은 생존 기간 위험.'],
  '抗压体检': ['抗壓健檢', 'Stress Test', '耐久診断', '스트레스 진단'],
  '决策沙盘': ['決策沙盤', 'Decision Lab', '決断試算', '결정 샌드박스'],
  '现实校准': ['現實校準', 'Check-In', '残高同期', '현실 보정'],
  '一句话快记': ['一句話快記', 'Quick Input', 'ひとこと入力', '한줄 빠른입력'],
  '体检海报': ['健檢海報', 'Poster PNG', '診断ポスター', '진단 포스터'],

  // Quick Command, Check-In & Poster Modals
  '极速建模 · 一句话快记 & 账单本地导入': ['極速建模 · 一句話快記 & 帳單本地匯入', 'Quick Command & Local CSV Import', 'クイック入力 & CSV ローカル取込', '빠른 모델링 & CSV 로컬 가져오기'],
  '一句话自然语言建模': ['一句話自然語言建模', 'Natural Language Input', '自然文クイック入力', '자연어 한줄 입력'],
  '微信 / 支付宝账单 CSV 导入': ['微信 / 支付寶帳單 CSV 匯入', 'Import Bill CSV Locally', '取引明細 CSV インポート', '거래내역 CSV 가져오기'],
  '载入模拟账单体验': ['載入模擬帳單體驗', 'Try Sample CSV', 'サンプルCSVで試す', '샘플 CSV 체험'],
  '试试点一句：': ['試試點一句：', 'Try an example:', '例文を試す：', '예시 눌러보기:'],
  '纯本地隐私解析': ['純本地隱私解析', '100% Local Private Parsing', '完全ローカル解析', '100% 로컬 비공개 분석'],
  '选择微信 / 支付宝导出的 .csv 账单文件': ['選擇微信 / 支付寶匯出的 .csv 帳單檔', 'Select exported .csv statement file', 'CSV 明細ファイルを選択', '내보낸 .csv 거래내역 선택'],
  '微信账单': ['微信帳單', 'WeChat Pay CSV', 'WeChat明細', '위챗 내역'],
  '支付宝账单': ['支付寶帳單', 'Alipay CSV', 'Alipay明細', '알리페이 내역'],
  '通用账单': ['通用帳單', 'Generic CSV', '汎用明細', '일반 내역'],
  '识别月均流入': ['識別月均流入', 'Detected Avg Inflow', '検出された月平均収入', '인식된 월평균 유입'],
  '识别月均流出': ['識別月均流出', 'Detected Avg Outflow', '検出された月平均支出', '인식된 월평균 유출'],
  '每月 1 分钟现实校准（预期 vs 现实）': ['每月 1 分鐘現實校準（預期 vs 現實）', '1-Min Reality Check-In (Plan vs Actual)', '月次残高キャリブレーション（予定 vs 実績）', '월간 1분 현실 보정 (예상 vs 실제)'],
  '核对日期': ['核對日期', 'Check-In Date', '確認日', '기준일'],
  '模型推演当日预期余额': ['模型推演當日預期餘額', 'Projected Balance on Date', '当日の予測残高', '해당일 예상 잔액'],
  '今天全部活期/现金账户实际余额 (¥) *': ['今天全部活期/現金帳戶實際餘額 *', 'Actual Liquid Cash Balance Today *', '現在の現金残高（実績） *', '오늘 실제 현금 잔액 *'],
  '一句话复盘备注（选填）': ['一句話復盤備註（選填）', 'Quick Reflection Note (Opt.)', 'ひとことメモ（任意）', '한줄 회고 메모 (선택)'],
  '如：本月少聚餐两次 / 临时收到一笔报销': ['如：本月少聚餐兩次 / 臨時收到一筆報銷', 'e.g. Dining out less / received expense refund', '例：外食を控えた / 経費精算が入った', '예: 외식 줄임 / 경비 환급 입금'],
  '领跑原预期轨迹': ['領跑原預期軌跡', 'Ahead of Plan', '計画より上振れ', '기존 예상보다 앞서감'],
  '暂低于原预期轨迹': ['暫低於原預期軌跡', 'Behind Plan', '計画より下振れ', '기존 예상보다 낮음'],
  '全程最低安全垫变化': ['全程最低安全墊變化', 'Min Safety Floor Shift', '最低安全ライン変化', '최저 안전마진 변화'],
  '期末总净资产蝴蝶效应': ['期末總淨資產蝴蝶效應', 'Ending Net Worth Butterfly Effect', '期末純資産への波及効果', '기말 총순자산 나비효과'],
  '校准账本并记录足迹': ['校準帳本並記錄足跡', 'Sync Balance & Record', '残高を同期して記録', '잔액 보정 및 기록'],
  '高颜值财务体检海报': ['高顏值財務健檢海報', 'Financial Checkup Poster', '家計診断ポスター', '재무 진단 포스터'],
  '2× Retina 高清 PNG · 适配小红书/朋友圈': ['2× Retina 高清 PNG · 適合社群分享', '2× Retina HD PNG · Ready to Share', '2× Retina 高画質 PNG・SNS共有対応', '2× Retina 고화질 PNG · 공유 최적화'],
  '隐私脱敏已开启（隐藏具体金额）': ['隱私脫敏已開啟（隱藏具體金額）', 'Privacy Mode ON (Amounts Hidden)', '金額非表示モード ON', '금액 숨김 모드 ON'],
  '显示完整金额': ['顯示完整金額', 'Show Exact Amounts', '金額を表示中', '전체 금액 표시'],
  '下载高清海报 PNG': ['下載高畫質海報 PNG', 'Download HD PNG', '高画質 PNG を保存', '고화질 PNG 다운로드'],
  '暗黑': ['暗黑', 'Dark', 'ダーク', '다크'],
  '暖白': ['暖白', 'Light', 'ライト', '라이트'],
  '明亮': ['明亮', 'Light', 'ライト', '라이트'],
  '跟随系统': ['跟隨系統', 'System', 'システム', '시스템'],

  // ===== 7. Personal, Settings, Share, Compare, Tools, Onboarding =====
  '我的账本': ['我的帳本', 'My Ledgers', 'マイ帳簿', '내 원장'],
  '对比账本': ['對比帳本', 'Compare', '帳簿比較', '원장 비교'],
  '人生模板': ['人生範本', 'Templates', 'テンプレート', '인생 템플릿'],
  '载入示例': ['載入範例', 'Load Demo', 'サンプル', '샘플 불러오기'],
  '新建账本': ['新建帳本', 'New Ledger', '新規作成', '새 원장'],
  '删除账本': ['刪除帳本', 'Delete Ledger', '帳簿を削除', '원장 삭제'],
  '如：2027 家庭规划': ['如：2027 家庭規劃', 'e.g. 2027 Family Plan', '例：2027年家計プラン', '예: 2027 가족 계획'],
  '精选人生场景模板': ['精選人生場景範本', 'Curated Life Templates', '厳選ライフテンプレート', '엄선된 라이프 템플릿'],
  '一键创建可自由修改的独立账本，不会影响你现有的任何账本': [
    '一鍵建立可自由修改的獨立帳本，不會影響你現有的任何帳本',
    'Creates a standalone editable ledger without touching your existing ledgers.',
    '既存の帳簿に影響せず、自由に編集できる独立帳簿を即作成します。',
    '기존 원장에 영향을 주지 않고 자유롭게 수정 가능한 독립 원장을 만듭니다.',
  ],
  '偏好设置': ['偏好設定', 'Preferences', '環境設定', '환경설정'],
  '外观主题': ['外觀主題', 'Appearance', 'テーマ', '테마'],
  '语言与货币': ['語言與貨幣', 'Language & Currency', '言語と通貨', '언어 및 통화'],
  '界面语言': ['介面語言', 'Language', '表示言語', '표시 언어'],
  '货币单位': ['貨幣單位', 'Currency', '通貨', '통화 단위'],
  '金额小数位柔化显示': ['金額小數點柔化顯示', 'Dim decimal cents', '小数点以下を薄く表示', '소수점 자리 흐리게 표시'],
  '突出整数部分，扫读金额更轻松': ['突出整數部分，掃讀金額更輕鬆', 'Makes large figures easier to scan', '整数部分を強調し金額を見やすく', '정수 부분을 강조해 금액을 읽기 쉽게'],
  '数值变动平滑过渡': ['數值變動平滑過渡', 'Smooth numeral transitions', '数値変化を滑らかに表示', '숫자 변화 부드럽게 전환'],
  '数值变动平滑过渡动画': ['數值變動平滑過渡動畫', 'Smooth numeral transitions', '数値変化のスムーズアニメ', '숫자 변화 부드러운 전환'],
  '长周期通胀折现（今日购买力）': ['長週期通膨折現（今日購買力）', 'Long-Horizon Inflation Adjustment', '長期インフレ割引（実質価値）', '장기 물가 할인 (오늘 구매력)'],
  '拖拽概率滑块时数字丝滑滚动': ['拖曳機率滑桿時數字絲滑滾動', 'Animate balances when dragging sliders', 'スライダー操作時に数字をスムーズ更新', '슬라이더 조작 시 숫자 부드럽게 갱신'],
  '本机浏览器存储': ['本機瀏覽器儲存', 'Local Browser Storage', 'ローカルブラウザ保存', '로컬 브라우저 저장소'],
  '数据备份与分享': ['資料備份與分享', 'Backup & Share', 'バックアップと共有', '백업 및 공유'],
  '备份与分享': ['備份與分享', 'Backup / Share', 'バックアップ・共有', '백업 · 공유'],
  '分享与导出': ['分享與匯出', 'Share & Export', '共有・エクスポート', '공유 및 내보내기'],
  '立即备份': ['立即備份', 'Backup Now', '今すぐ保存', '지금 백업'],
  '导出与分享': ['匯出與分享', 'Export & Share', 'エクスポート・共有', '내보내기·공유'],
  '导出压缩包 (.yuliu)': ['匯出壓縮檔 (.yuliu)', 'Export Archive (.yuliu)', '圧縮バックアップ (.yuliu)', '압축 백업 (.yuliu)'],
  'Gzip 压缩，随时无损还原': ['Gzip 壓縮，隨時無損還原', 'Gzip compressed, lossless restore anytime', 'Gzip圧縮でいつでも無劣化復元', 'Gzip 압축, 언제든 무손실 복원'],
  '.yuliu 压缩文件，随时可无损导入': ['.yuliu 壓縮檔，隨時可無損匯入', '.yuliu archive, lossless import anytime', '.yuliu 圧縮ファイル、いつでも復元可', '.yuliu 압축 파일, 언제든 무손실 복원'],
  '导出月度表格 (.csv)': ['匯出月度表格 (.csv)', 'Export Monthly Table (.csv)', '月次明細表を出力 (.csv)', '월별 표 내보내기 (.csv)'],
  'Excel / Numbers 直接打开': ['Excel / Numbers 直接開啟', 'Opens directly in Excel / Numbers', 'Excel / Numbers で直接開ける', 'Excel / Numbers에서 바로 열기'],
  '通用 .csv 表格，Excel 直接打开': ['通用 .csv 表格，Excel 直接開啟', 'Standard .csv sheet for Excel', '汎用 .csv 表（Excel対応）', '범용 .csv 표 (Excel 지원)'],
  '选择 .yuliu / JSON 文件': ['選擇 .yuliu / JSON 檔案', 'Choose .yuliu / JSON file', '.yuliu / JSON ファイルを選択', '.yuliu / JSON 파일 선택'],
  '或粘贴 YL1:... 分享码 / 链接': ['或貼上 YL1:... 分享碼 / 連結', 'Or paste YL1:... share code / link', 'または YL1:... 共有コードを貼付', '또는 YL1:... 공유코드 / 링크 붙여넣기'],
  '或粘贴分享链接 / 分享码': ['或貼上分享連結 / 分享碼', 'Or paste share link / code', '共有リンク・コードを貼り付け', '공유 링크 / 코드 붙여넣기'],
  '粘贴 YL1:... 或完整分享链接': ['貼上 YL1:... 或完整分享連結', 'Paste YL1:... or full share URL', 'YL1:... または共有URLを貼付', 'YL1:... 또는 전체 공유 URL 입력'],
  '解析成功': ['解析成功', 'Parsed OK', '解析成功', '분석 성공'],
  '解析失败': ['解析失敗', 'Parse Failed', '解析失敗', '분석 실패'],
  '暂无修改记录': ['暫無修改記錄', 'No edit history yet', '変更履歴はまだありません', '아직 변경 기록이 없습니다'],
  '最近修改记录': ['最近修改記錄', 'Recent Edit History', '最近の変更履歴', '최근 수정 기록'],
  '外观与偏好设置': ['外觀與偏好設定', 'Appearance & Preferences', '外観と環境設定', '테마 및 환경설정'],
  '当前': ['目前', 'Current', '現在', '현재'],
  '恢复': ['恢復', 'Restore', '復元', '복원'],
  '恢复此版本': ['恢復此版本', 'Restore Version', 'この時点に戻す', '이 버전 복원'],
  '作为新账本导入': ['作為新帳本匯入', 'Import as New Ledger', '新しい帳簿として取込', '새 원장으로 가져오기'],
  '其他变动指标': ['其他變動指標', 'Other Changed Metrics', 'その他の変動指標', '기타 변동 지표'],
  '未受影响': ['未受影響', 'Unchanged', '影響なし', '변동 없음'],
  '全部期数余额未发生变化': ['全部期數餘額未發生變化', 'All periods remain unchanged', '全期間の残高に変化なし', '모든 기간 잔액 변동 없음'],
  '过渡期保持不变': ['過渡期保持不變', 'Pre-period unchanged', '移行期は変化なし', '전환기 변동 없음'],
  '第 1 月信用卡取现': ['第 1 月信用卡取現', 'M1 Cash Advance', '1ヶ月目キャッシング', '1개월 현금서비스'],
  '第 1 月信用卡总占用': ['第 1 月信用卡總佔用', 'M1 Credit Card Usage', '1ヶ月目カード利用額', '1개월 카드 사용액'],
  '更新数据': ['更新資料', 'Update Data', 'データ更新', '데이터 업데이트'],
  // Edit History / Version Trigger Notes
  '创建账本': ['建立帳本', 'Created ledger', '帳簿を作成', '원장 생성'],
  '载入示例账本': ['載入範例帳本', 'Loaded sample ledger', 'サンプル帳簿を読込', '샘플 원장 불러오기'],
  '导入并覆盖账本': ['匯入並覆蓋帳本', 'Imported & replaced ledger', '帳簿を上書き取込', '원장 덮어쓰기 가져오기'],
  '导入账本': ['匯入帳本', 'Imported ledger', '帳簿をインポート', '원장 가져오기'],
  '更新应急备用金': ['更新應急備用金', 'Updated emergency reserve', '緊急予備費を更新', '비상금 업데이트'],
  '更新起算设置': ['更新起算設定', 'Updated baseline settings', '初期設定を更新', '기준 설정 업데이트'],
  '更新条目': ['更新項目', 'Updated entry', '項目を更新', '항목 수정'],
  '删除条目': ['刪除項目', 'Deleted entry', '項目を削除', '항목 삭제'],
  '还原情景改动': ['還原情境改動', 'Reset scenario edits', 'シナリオ変更をリセット', '시나리오 변경 초기화'],
  '更新情景信息': ['更新情境資訊', 'Updated scenario info', 'シナリオ情報を更新', '시나리오 정보 수정'],
  '删除情景': ['刪除情境', 'Deleted scenario', 'シナリオを削除', '시나리오 삭제'],
  '应用情景到真实账本': ['套用情境到真實帳本', 'Applied scenario to baseline', 'シナリオを基準帳簿へ反映', '시나리오를 기준 원장에 적용'],
  '恢复历史版本': ['恢復歷史版本', 'Restored earlier version', '履歴バージョンを復元', '이전 버전 복원'],
  '当前状态': ['目前狀態', 'Current state', '現在の状態', '현재 상태'],
  '极速建模': ['極速建模', 'Quick modeling', 'クイック入力', '빠른 모델링'],
  '上一步操作': ['上一步操作', 'Last edit', '直前の操作', '이전 작업'],
  '重做操作': ['重做操作', 'Redo edit', 'やり直し操作', '다시 실행'],
  '尚未导出本地备份，建议定期保存 .yuliu 防止清缓存丢失': [
    '尚未匯出本地備份，建議定期儲存 .yuliu 防止清快取遺失',
    'No local backup exported yet. Save a .yuliu file periodically to stay safe.',
    'まだバックアップ未作成です。キャッシュ消去対策に定期保存を推奨します。',
    '아직 로컬 백업이 없습니다. 캐시 삭제 대비를 위해 정기 저장을 권장합니다.',
  ],
  '清空本机全部账本': ['清空本機全部帳本', 'Clear all local ledgers', 'すべての帳簿を削除', '모든 로컬 원장 삭제'],
  '清空本机全部账本数据': ['清空本機全部帳本資料', 'Wipe all local ledger data', '全ローカル帳簿データを削除', '모든 로컬 원장 데이터 초기화'],
  '确认清空？建议先导出备份': ['確認清空？建議先匯出備份', 'Confirm wipe? Export backup first', '削除しますか？事前バックアップ推奨', '삭제할까요? 먼저 백업을 권장합니다'],
  '确认清空': ['確認清空', 'Confirm Clear', '削除実行', '삭제 확인'],
  '只读预览': ['唯讀預覽', 'Read-Only Preview', '閲覧プレビュー', '읽기 전용 미리보기'],
  '只读预览模式': ['唯讀預覽模式', 'Read-Only Preview Mode', '閲覧専用プレビュー', '읽기 전용 미리보기 모드'],
  '只读预览分享账本': ['唯讀預覽分享帳本', 'Preview Shared Ledger', '共有帳簿をプレビュー', '공유 원장 미리보기'],
  '先只读预览': ['先唯讀預覽', 'Preview Read-Only', 'まずプレビュー', '읽기 전용 미리보기'],
  '保存到我的账本': ['儲存到我的帳本', 'Save to My Ledgers', 'マイ帳簿に保存', '내 원장에 저장'],
  '退出预览': ['退出預覽', 'Exit Preview', 'プレビュー終了', '미리보기 종료'],
  '历史版本回溯': ['歷史版本回溯', 'Version History', '変更履歴', '변경 이력'],
  '方案 A（基准）': ['方案 A（基準）', 'Plan A (Baseline)', '案 A（基準）', '방안 A (기준)'],
  '方案 B（对比）': ['方案 B（對比）', 'Plan B (Compare)', '案 B（比較）', '방안 B (비교)'],
  '指标': ['指標', 'Metric', '指標', '지표'],
  '方案 A': ['方案 A', 'Plan A', '案 A', '방안 A'],
  '方案 B': ['方案 B', 'Plan B', '案 B', '방안 B'],
  'B 相对 A 差额': ['B 相對 A 差額', 'Delta (B − A)', '差分 (B − A)', '차이 (B − A)'],
  '借款额度': ['借款額度', 'Loan Principal', '借入額', '대출 금액'],
  '月生活费': ['月生活費', 'Monthly Living', '毎月の生活費', '월 생활비'],
  '公积金': ['公積金', 'Housing Fund', '住宅積立金', '주택기금'],
  '13 薪': ['13 薪', '13th Salary', '13ヶ月目賞与', '13월 급여'],
  '备用金': ['備用金', 'Reserve', '予備費', '비상금'],
  '压力测试': ['壓力測試', 'Sensitivity Scan', '感度テスト', '민감도 테스트'],
  '日均': ['日均', 'Daily Avg', '日平均', '일평균'],
  '第 1 月取现': ['第 1 月取現', 'M1 Cash Advance', '1ヶ月目借入', '1월 현금서비스'],
  '第 3 月可花': ['第 3 月可花', 'M3 Spendable', '3ヶ月目余剰', '3월 가용'],
  '自定义取值，如 0, 500, 1000, 1500': ['自訂取值，如 0, 500, 1000, 1500', 'Custom values, e.g. 0, 500, 1000, 1500', 'カスタム値（例：0, 500, 1000）', '사용자 값 (예: 0, 500, 1000)'],
  '提前结清试算': ['提前結清試算', 'Early Payoff Calculator', '繰上完済試算', '중도상환 시산'],
  '暂无启用中的融资方案': ['暫無啟用中的融資方案', 'No active financing plans', '有効な借入プランはありません', '활성화된 대출 항목이 없습니다'],
  '结清后余额': ['結清後餘額', 'Cash After Payoff', '完済後残高', '상환 후 잔액'],
  '已付利息': ['已付利息', 'Interest Paid', '支払済利息', '기납부 이자'],
  '可省利息': ['可省利息', 'Interest Saved', '節約できる利息', '절감 이자'],

  // Onboarding
  '从你的真实数字开始': ['從你的真實數字開始', 'Start With Your Real Numbers', 'あなたのリアルな数字から始めよう', '나의 실제 숫자로 시작하세요'],
  '创建账本，开始记账': ['建立帳本，開始記帳', 'Create Ledger & Start', '帳簿を作成して開始', '원장 만들고 시작하기'],
  '导入压缩包 / 分享码': ['匯入壓縮檔 / 分享碼', 'Import Backup / Share Code', 'バックアップ・共有コード読込', '백업 / 공유코드 가져오기'],
  '导入备份 / 分享码': ['匯入備份 / 分享碼', 'Import Backup / Share', 'バックアップ・共有読込', '백업 / 공유 가져오기'],
  '先用示例账本逛逛': ['先用範例帳本逛逛', 'Explore Sample Ledger', 'サンプル帳簿を体験', '샘플 원장 둘러보기'],
  '或选一套精选人生模板，3 秒开始规划': ['或選一套精選人生範本，3 秒開始規劃', 'Or launch a curated life scenario template in 1 click', 'または厳選テンプレートから3秒で開始', '또는 엄선된 인생 템플릿으로 3초 만에 시작'],
  '纯本地计算 · 零推销 · 日级恒等核平': ['純本地計算 · 零推銷 · 日級恆等核平', '100% Local · Zero Sales · Daily Exact', 'ローカル計算・勧誘なし・日次整合', '100% 로컬 · 광고 없음 · 일별 정산'],
  '不预填陌生数据，填 2 个起点数字，立刻算出未来每一天的余额底线与自由拐点。': ['不預填陌生資料，填 2 個起點數字，立刻算出未來每一天的餘額底線與自由拐點。', 'Zero pre-filled clutter. Enter 2 numbers to map your daily cash floor and freedom milestones.', '初期データなし。2つの数字を入れるだけで将来の残高底値と転換点を即座に算出。', '초기 데이터 없이 숫자 2개만 입력하면 미래 일별 최저 잔액과 전환점을 즉시 계산합니다.'],
  '本机隐私存储 · 日级余额推演 · 30 秒建账': ['本機隱私儲存 · 日級餘額推演 · 30 秒建帳', 'Local Privacy · Daily Forecast · 30s Setup', '端末内保存・日次予測・30秒作成', '로컬 저장 · 일별 예측 · 30초 시작'],
  '新建我的账本': ['新建我的帳本', 'Create Ledger', '新規作成', '새 원장 만들기'],
  '模板与示例': ['範本與範例', 'Templates & Demo', 'テンプレート・例', '템플릿 · 샘플'],
  '账本名称': ['帳本名稱', 'Ledger Name', '帳簿名', '원장 이름'],
  '我的现金流账本': ['我的現金流帳本', 'My Cashflow Ledger', 'マイ家計キャッシュフロー', '나의 현금흐름 원장'],
  '手头现有现金': ['手頭現有現金', 'Cash on Hand', '手元の現金', '현재 보유 현금'],
  '应急备用金（选填）': ['應急備用金（選填）', 'Safety Reserve (Opt.)', '緊急予備費（任意）', '비상금 (선택)'],
  '推演周期': ['推演週期', 'Projection Horizon', '予測期間', '예측 기간'],
  '更多参数': ['更多參數', 'More Options', '詳細設定', '더보기'],
  '起算日期': ['起算日期', 'Start Date', '開始日', '시작일'],
  '每月发薪日': ['每月發薪日', 'Payday', '給料日', '월급일'],
  '自定义月数': ['自訂月數', 'Custom Mo.', '月数指定', '개월 직접입력'],
  '数据仅留本机': ['資料僅留本機', 'Stored Locally Only', '端末内のみ保存', '기기에만 저장'],
  '不想从零填起？3 秒套用精选模板': ['不想從零填起？3 秒套用精選範本', 'Skip setup — launch a template in 3s', 'ゼロから入力せず3秒でテンプレート開始', '처음부터 쓰기 귀찮다면 3초 템플릿 시작'],
  '一键生成独立账本，全部金额、阶段与概率随时自由修改': ['一鍵產生獨立帳本，全部金額、階段與機率隨時自由修改', 'Creates an independent ledger where every number, stage & odd is editable.', '独立した帳簿を即作成。金額・段階・確率はいつでも編集可能。', '독립 원장을 즉시 생성하며 금액·단계·확률을 자유롭게 수정할 수 있습니다.'],
  '随时可删改': ['隨時可刪改', 'Fully Editable', 'いつでも編集可', '자유 편집'],
  '先逛逛示例': ['先逛逛範例', 'Featured Demo', 'おすすめデモ', '추천 샘플'],
  '5 年资产跃迁（示例账本）': ['5 年資產躍遷（範例帳本）', '5-Year Wealth Leap (Sample)', '5年資産ステップアップ（デモ）', '5년 자산 도약 (샘플 원장)'],
  '5年资产跃迁（示例账本）': ['5年資產躍遷（範例帳本）', '5-Year Wealth Leap (Sample)', '5年資産ステップアップ（デモ）', '5년 자산 도약 (샘플 원장)'],
  '体验完整决策沙盘、蒙特卡洛 500 次压测、阶梯定投复利与双概率分支': ['體驗完整決策沙盤、蒙地卡羅 500 次壓測、階梯定投複利與雙機率分支', 'Explore Decision Sandbox, 500-path Monte Carlo, tiered DCA & probability branches.', '意思決定サンドボックス・500回モンテカルロ・段階積立・確率分岐を一括体験。', '의사결정 샌드박스, 500회 몬테카를로, 계단식 적립과 확률 분기를 체험하세요.'],
  '一键载入体验': ['一鍵載入體驗', 'Load Sample', 'サンプルを開く', '샘플 열기'],

  // ===== 8. Mobile App Specific =====
  '收支账本': ['收支帳本', 'Ledger', '家計簿', '가계부'],
  '每日流水': ['每日流水', 'Daily Events', '日別明細', '일별 내역'],
  '我的与设置': ['我的與設定', 'Profile & Settings', 'マイ設定', '마이 및 설정'],
  '去账本看': ['去帳本看', 'View Ledger', '帳簿を見る', '원장 보기'],
  '当前可花': ['當前可花', 'Spendable Now', '現在余剰', '현재 가용'],
  '平行宇宙对比': ['平行宇宙對比', 'What-If Compare', 'パラレル比較', '평행우주 비교'],
  '波动胜率 · 跑道': ['波動勝率 · 跑道', 'Odds & Runway', '勝率・生存日数', '승률 · 생존일수'],
  '自然语言 / CSV': ['自然語言 / CSV', 'NLP / Bill CSV', '自然文 / CSV', '자연어 / CSV'],
  '蝴蝶效应核对': ['蝴蝶效應核對', 'Butterfly Effect', '将来への影響確認', '나비효과 확인'],
  '脱敏 PNG 导出': ['脫敏 PNG 匯出', 'Private PNG Card', '金額非表示PNG', '비공개 PNG 저장'],
  '+ 收入入账': ['+ 收入入帳', '+ Income', '+ 収入', '+ 수입'],
  '+ 日常固定': ['+ 日常固定', '+ Fixed', '+ 固定費', '+ 고정지출'],
  '+ 分期还款': ['+ 分期還款', '+ Installment', '+ 分割払', '+ 할부'],
  '+ 单笔计划': ['+ 單筆計畫', '+ One-Off', '+ 単発支出', '+ 일회지출'],
  '+ 定投理财': ['+ 定投理財', '+ Invest', '+ 積立投資', '+ 적립투자'],

  // ===== 9. Curated Templates & Showcase Demo Ledger Entries =====
  '职场现金流避坑': ['職場現金流避坑', 'Career Cashflow Shield', '会社員キャッシュフロー防衛', '직장인 현금흐름 방어'],
  '职场现金流避坑（2年）': ['職場現金流避坑（2年）', 'Career Cashflow Shield (2Y)', '会社員キャッシュフロー防衛（2年）', '직장인 현금흐름 방어 (2년)'],
  '薪资浮动 + 多笔分期拐点 + 公积金池 + 刷卡/日常预算，看清资金最紧日': [
    '薪資浮動 + 多筆分期拐點 + 公積金池 + 刷卡/日常預算，看清資金最緊日',
    'Salary variance, installment relief, housing fund pool & daily budget—spot tightest dates fast.',
    '給与変動・複数分割完済・住宅積立・日常予算を統合し、資金最逼迫日を可視化。',
    '급여 변동·다중 할부 전환점·공적금 풀·일상 예산으로 자금 최저일을 한눈에 파악.',
  ],
  '公积金缓冲': ['公積金緩衝', 'Housing Fund', '住宅積立', '공적금 버퍼'],
  '日常预算': ['日常預算', 'Daily Budget', '日常予算', '일상 예산'],
  '早退 FIRE & 养老金规划': ['早退 FIRE & 養老金規劃', 'Early FIRE & Pension Plan', '早期FIRE & 年金設計', '조기 FIRE & 연금 설계'],
  '早退 FIRE & 养老金规划（20年）': ['早退 FIRE & 養老金規劃（20年）', 'Early FIRE & Pension (20Y)', '早期FIRE & 年金設計（20年）', '조기 FIRE & 연금 (20년)'],
  '20 年收入增长 + 个人养老金与公积金曲线 + 阶梯定投 + 45 岁早退提取': [
    '20 年收入增長 + 個人養老金與公積金曲線 + 階梯定投 + 45 歲早退提取',
    '20-year income growth, pension & provident curves, tiered DCA & age-45 FIRE drawdown.',
    '20年収入成長・年金/住宅積立カーブ・段階積立・45歳早期退職の取崩しを設計。',
    '20년 소득 성장·연금/공적금 곡선·계단식 적립·45세 조기은퇴 인출 시뮬레이션.',
  ],
  '养老金曲线': ['養老金曲線', 'Pension Curve', '年金カーブ', '연금 곡선'],
  '叠加账本内养老保险/个人养老金累积余额曲线': [
    '疊加帳本內養老保險/個人養老金累積餘額曲線',
    'Overlay accumulated pension & retirement account balance curve from ledger',
    '帳簿内の年金・個人年金口座の累積残高カーブを重ねて表示',
    '원장 내 연금·개인연금 계좌의 누적 잔액 곡선을 겹쳐 표시',
  ],
  '45岁早退': ['45歲早退', 'Retire @ 45', '45歳早期退職', '45세 조기은퇴'],
  '15 年双薪家庭 + 提前还本 + 育儿阶梯 + 换车做/不做抉择 + 双人养老储备': [
    '15 年雙薪家庭 + 提前還本 + 育兒階梯 + 換車做/不做抉擇 + 雙人養老儲備',
    '15-year dual-income plan, mortgage prepay, childcare stages, Buy/Skip car choice & pension reserve.',
    '15年共働き計画・繰上返済・育児段階費・車の購入有無分岐・夫婦年金積立。',
    '15년 맞벌이 계획·중도상환·육아 단계·차량 구매 선택 분기·부부 연금 적립.',
  ],
  '做/不做抉择': ['做/不做抉擇', 'Do vs Skip', 'する/しない分岐', '실행/보류 분기'],
  '家庭养老金': ['家庭養老金', 'Family Pension', '世帯年金', '가족 연금'],
  '宽幅回款波动 + 季度大单概率 + 灵活就业养老 + 6 个月安全垫与缺口停投': [
    '寬幅回款波動 + 季度大單機率 + 靈活就業養老 + 6 個月安全墊與缺口停投',
    'Income swing bounds, quarterly deal odds, self-employed pension & 6-mo safety runway.',
    '収入変動幅・四半期大型案件・個人年金積立・6ヶ月防衛線と自動積立停止。',
    '수입 변동폭·분기 대형계약·개인 연금 적립·6개월 안전쿠션 및 부족 시 자동 중지.',
  ],
  '波动区间': ['波動區間', 'Swing Range', '変動レンジ', '변동 구간'],
  '灵活就业养老': ['靈活就業養老', 'Self-Employed Pension', '個人年金積立', '개인 연금'],
  '含养老金曲线、公积金池、薪资波动、日常预算与抉择/概率分支': [
    '含養老金曲線、公積金池、薪資波動、日常預算與抉擇/機率分支',
    'Includes pension curve, housing fund pool, pay variance, daily budget & choice/odds branches.',
    '年金カーブ・住宅積立・給与変動・日常予算・選択/確率分岐をすべて体験。',
    '연금 곡선·공적금 풀·급여 변동·일상 예산·선택/확률 분기를 한 번에 체험.',
  ],
  '个人养老金账户': ['個人養老金帳戶', 'Personal Pension Account', '個人年金口座', '개인연금 계좌'],
  '住房公积金账户': ['住房公積金帳戶', 'Housing Provident Fund', '住宅積立口座', '주택공적금 계좌'],
  '家庭双人养老金': ['家庭雙人養老金', 'Joint Family Pension', '夫婦年金積立', '부부 공동 연금'],
  '灵活就业养老保险': ['靈活就業養老保險', 'Self-Employed Pension Plan', '個人加入年金保険', '자영업자 연금보험'],
  '货币基金/定期存单': ['貨幣基金/定期存單', 'Money Market / Term Deposit', 'MMF・定期預金', 'MMF / 정기예금'],
  '工作日简餐': ['工作日簡餐', 'Weekday Lunch', '平日ランチ', '평일 점심'],
  '周末朋友聚餐': ['週末朋友聚餐', 'Weekend Dinner w/ Friends', '週末ディナー', '주말 모임 식사'],
  '咖啡与简餐': ['咖啡與簡餐', 'Coffee & Lunch', 'コーヒー・軽食', '커피 및 점심'],
  '换季买衣': ['換季買衣', 'Seasonal Apparel', '衣類購入', '계절 의류'],
  '外食与咖啡': ['外食與咖啡', 'Dining & Coffee', '外食・カフェ', '외식 및 커피'],
  '云服务与工具订阅': ['雲服務與工具訂閱', 'Cloud & Tool Subscriptions', 'クラウド・ツール課金', '클라우드·툴 구독'],
  '工资 + 年终奖概率 + 多笔分期拐点 + 信用账期，一眼看清哪天资金最紧': [
    '工資 + 年終獎機率 + 多筆分期拐點 + 信用帳期，一眼看清哪天資金最緊',
    'Salary, bonus odds, installment relief milestones & card cycles—spot tight dates at a glance.',
    '給与・賞与確率・分割完済・カード支払日を一括管理し資金逼迫日を可視化。',
    '급여·상여 확률·할부 종료·카드 결제일을 한눈에 파악해 자금 압박일을 대비합니다.',
  ],
  '分期释放拐点': ['分期釋放拐點', 'Debt Relief', '分割完済点', '할부 여력'],
  '年终奖概率': ['年終獎機率', 'Bonus Odds', '賞与確率', '상여 확률'],
  '底线预警': ['底線預警', 'Floor Alerts', '底値警告', '하한 경보'],
  '阶梯定投 & FIRE 规划': ['階梯定投 & FIRE 規劃', 'Tiered DCA & FIRE Plan', '段階積立 & FIRE 設計', '계단식 적립 & FIRE 설계'],
  '阶梯定投 & FIRE 规划（20年）': ['階梯定投 & FIRE 規劃（20年）', 'Tiered DCA & FIRE (20Y)', '段階積立 & FIRE 設計（20年）', '계단식 적립 & FIRE (20년)'],
  '20 年职业收入曲线 + 阶梯加仓定投 + 市场回撤模拟 + 后期 4% 提取回流': [
    '20 年職業收入曲線 + 階梯加倉定投 + 市場回撤模擬 + 後期 4% 提取回流',
    '20-year income curve, tiered DCA step-ups, crash stress test & 4% retirement drawdown.',
    '20年の収入曲線・段階積立増額・下落テスト・後期4%取崩しを網羅。',
    '20년 소득 곡선, 계단식 적립, 하락장 시뮬레이션 및 후기 4% 인출 설계.',
  ],
  '阶梯定投': ['階梯定投', 'Tiered DCA', '段階積立', '계단식 적립'],
  '4% 提取回流': ['4% 提取回流', '4% Drawdown', '4% 取崩し', '4% 인출'],
  '回撤压测': ['回撤壓測', 'Crash Test', '下落耐性', '하락 압박'],
  '家庭房贷 & 育儿长周期': ['家庭房貸 & 育兒長週期', 'Family Mortgage & Childcare', '住宅ローン & 育児長期計画', '가족 주담대 & 육아 장기계획'],
  '家庭房贷 & 育儿规划（15年）': ['家庭房貸 & 育兒規劃（15年）', 'Family Mortgage & Kids (15Y)', '住宅ローン & 育児計画（15年）', '가족 주담대 & 육아 (15년)'],
  '15 年双薪家庭 + 房贷第 5 年提前还本 + 育儿分阶段开支 + 换车分期付款': [
    '15 年雙薪家庭 + 房貸第 5 年提前還本 + 育兒分階段開支 + 換車分期付款',
    '15-year dual-income household, Year-5 mortgage prepay, staged childcare & car milestones.',
    '15年共働き家計・5年目繰上返済・育児段階支出・車買替の分割払いを設計。',
    '15년 맞벌이 가정, 5년차 주담대 중도상환, 단계별 육아비 및 차량 교체 계획.',
  ],
  '育儿阶梯开支': ['育兒階梯開支', 'Childcare Tiers', '育児段階費', '육아 단계비'],
  '分笔购车': ['分筆購車', 'Split Car Buy', '車分割購入', '차량 분할구매'],
  '自由职业防断流储备': ['自由職業防斷流儲備', 'Freelancer Runway Buffer', 'フリーランス資金防衛', '프리랜서 런웨이 방어'],
  '自由职业防断流储备（3年）': ['自由職業防斷流儲備（3年）', 'Freelancer Buffer (3Y)', 'フリーランス防衛（3年）', '프리랜서 방어 (3년)'],
  '底薪顾问费 + 季度大单概率分支 + 年度社保商保 + 缺口自动暂停定投': [
    '底薪顧問費 + 季度大單機率分支 + 年度社保商保 + 缺口自動暫停定投',
    'Base retainer, quarterly deal odds, annual insurance & reserve-guard auto-pause DCA.',
    '基本顧問料・四半期案件確率・年間保険・予備費割れ時の積立自動停止。',
    '기본 자문료, 분기 대형 수주 확률, 연간 보험 및 비상금 보호 자동 적립중지.',
  ],
  '季度大单概率': ['季度大單機率', 'Quarterly Odds', '四半期案件確率', '분기 수주 확률'],
  '6个月安全垫': ['6個月安全墊', '6-Mo Cushion', '6ヶ月安全資金', '6개월 안전자금'],
  '缺口停投': ['缺口停投', 'Auto-Pause DCA', '不足時休止', '부족 시 중지'],
  // Demo ledger entry titles
  '税后月薪': ['稅後月薪', 'Net Monthly Salary', '手取り月給', '세후 월급'],
  '年度绩效奖金': ['年度績效獎金', 'Annual Performance Bonus', '年間業績賞与', '연간 성과급'],
  '季度专业顾问/副业回款': ['季度專業顧問/副業回款', 'Quarterly Consulting Income', '四半期副業・顧問収入', '분기 자문/부수입'],
  '品质公寓房租': ['品質公寓房租', 'Apartment Rent', 'マンション家賃', '아파트 월세'],
  '餐饮、社交与通勤': ['餐飲、社交與通勤', 'Dining, Social & Commute', '食費・交際・交通費', '식비·교제·교통비'],
  '新能源车免息分期': ['新能源車免息分期', '0% EV Car Installment', 'EV車無利息分割', '전기차 무이자 할부'],
  '办公设备免息分期': ['辦公設備免息分期', '0% Tech Gear Installment', 'PC機材無利息分割', '장비 무이자 할부'],
  '年度体检与保险': ['年度體檢與保險', 'Annual Health & Insurance', '年間健診・保険料', '연간 검진 및 보험'],
  '欧洲深度自由行计划': ['歐洲深度自由行計畫', 'Europe Travel Plan', 'ヨーロッパ自由旅行', '유럽 자유여행 계획'],
  '核心宽基 + 纳指阶梯定投': ['核心寬基 + 納指階梯定投', 'Core Index + Nasdaq Tiered DCA', '全世界株＋ナスダック段階積立', '지수 + 나스닥 계단식 적립'],
  '房租': ['房租', 'Rent', '家賃', '월세'],
  '年终奖': ['年終獎', 'Year-End Bonus', '年末賞与', '연말 상여금'],
  '宽基指数定投': ['寬基指數定投', 'Broad Index DCA', 'インデックス積立', '지수 적립투자'],

  // Rich Income Sub-Categories (Beyond 13th Salary)
  '收入类型': ['收入類型', 'Income Type', '収入タイプ', '수입 유형'],
  '工资薪金': ['工資薪金', 'Salary / Wages', '給与・月給', '급여 / 월급'],
  '工资': ['工資', 'Salary', '給与', '급여'],
  '年终奖 / 13薪': ['年終獎 / 13薪', 'Year-End Bonus / 13th', '年末賞与・13ヶ月給与', '연말 상여 / 13월 급여'],
  '项目奖金 / 绩效提成': ['專案獎金 / 績效提成', 'Project Bonus / Commission', 'プロジェクト賞与・歩合', '프로젝트 보너스 / 인센티브'],
  '项目奖金': ['專案獎金', 'Project Bonus', 'プロジェクト賞与', '프로젝트 보너스'],
  '副业 / 咨询 / 兼职': ['副業 / 顧問 / 兼職', 'Side Hustle / Consulting', '副業・コンサル・兼業', '부업 / 자문 / 프리랜서'],
  '副业': ['副業', 'Side Income', '副業', '부업'],
  '股息 / 利息 / 分红': ['股息 / 利息 / 分紅', 'Dividends / Interest', '配当・利息・分配金', '배당 / 이자 / 분배금'],
  '分红': ['分紅', 'Dividend', '配当', '배당'],
  '中奖 / 礼金 / 意外之财': ['中獎 / 禮金 / 意外之財', 'Windfall / Lottery / Gift', '当選・祝儀・臨時収入', '당첨 / 축의금 / 횡재'],
  '中奖/意外': ['中獎/意外', 'Windfall', '臨時・当選', '당첨/횡재'],
  '中奖/意外之财': ['中獎/意外之財', 'Windfall / Lottery', '当選・臨時収入', '당첨 / 횡재'],
  '公积金提取': ['公積金提取', 'Housing Fund Withdrawal', '住宅積立引出', '주택기금 인출'],
  '报销 / 退税 / 回款': ['報銷 / 退稅 / 回款', 'Reimbursement / Tax Refund', '還付・経費精算・回収', '환급 / 정산 / 회수'],
  '退税/回款': ['退稅/回款', 'Refund / Rebate', '還付・回収', '환급/회수'],
  '其他收入': ['其他收入', 'Other Income', 'その他収入', '기타 수입'],
  '如：月薪 / 项目奖金 / 年终奖 / 中奖 / 副业': [
    '如：月薪 / 專案獎金 / 年終獎 / 中獎 / 副業',
    'e.g. Salary / Project Bonus / Year-End / Lottery / Side Hustle',
    '例：月給・プロジェクト賞与・年末賞与・当選・副業',
    '예: 월급 / 프로젝트 보너스 / 연말 상여 / 당첨 / 부업',
  ],

  // Choice (Do vs Skip) vs Probability Branch Modeling
  '分支模式': ['分支模式', 'Branch Mode', '分岐モード', '분기 모드'],
  '确定发生': ['確定發生', 'Certain', '確定', '확정'],
  '做 / 不做': ['做 / 不做', 'Do / Skip', 'する・しない', '실행 / 보류'],
  '做/不做': ['做/不做', 'Do / Skip', 'する/しない', '실행/보류'],
  '做与不做 · 抉择': ['做與不做 · 抉擇', 'Do vs Skip · Choice', 'する・しない（選択）', '실행 vs 보류 · 선택'],
  '做 / 不做（抉择分支）': ['做 / 不做（抉擇分支）', 'Do vs Skip (Choice Branch)', 'する・しない（選択分岐）', '실행 / 보류 (선택 분기)'],
  '概率事件': ['機率事件', 'Odds', '確率イベント', '확률 이벤트'],
  '适合自主决定的选项（如买不买车、接不接项目）。系统将并行算出「做」与「不做」两条完整轨迹与差额，不做 50% 混合平均。': [
    '適合自主決定的選項（如買不買車、接不接專案）。系統將並行算出「做」與「不做」兩條完整軌跡與差額，不做 50% 混合平均。',
    'Best for your own choices (e.g. buy a car, take a project). Computes both "Do" and "Skip" paths & exact delta—never a 50% blended average.',
    'ご自身の選択（車購入・案件受注など）に最適。「する」と「しない」の2経路と差額を並列算出し、50%平均は行いません。',
    '직접 결정하는 선택지(차량 구매, 프로젝트 수주 등)에 적합합니다. 50% 평균 대신 "실행"과 "보류" 두 경로와 차이를 나란히 계산합니다.',
  ],
  '并行对比「做」与「不做」两条轨迹及差额，不做 50% 混合平均': [
    '並行對比「做」與「不做」兩條軌跡及差額，不做 50% 混合平均',
    'Compares "Do" vs "Skip" paths & exact delta—never blends as 50%.',
    '「する」と「しない」の2経路と差額を並列比較（50%平均なし）。',
    '50% 평균 없이 "실행"과 "보류" 두 경로와 차이를 직접 비교합니다.',
  ],
  '不做时的替代金额（默认 ¥0）': [
    '不做時的替代金額（預設 ¥0）',
    'Alternative amount if skipped (default ¥0)',
    'しない場合の代替金額（既定 ¥0）',
    '보류 시 대체 금액 (기본 ¥0)',
  ],
  '抉择与概率分支': ['抉擇與機率分支', 'Choices & Probability', '選択と確率分岐', '선택 및 확률 분기'],
  '抉择分支（做 / 不做）': ['抉擇分支（做 / 不做）', 'Choice Branches (Do / Skip)', '選択分岐（する / しない）', '선택 분기 (실행 / 보류)'],
  '并行对比「做」与「不做」真实轨迹': [
    '並行對比「做」與「不做」真實軌跡',
    'Comparing Exact "Do" vs "Skip" Paths',
    '「する」と「しない」の実軌跡を並列比較',
    '"실행" vs "보류" 실제 경로 직접 비교',
  ],
  '点击下方任意方案即可在左侧曲线高亮对应轨迹，决断后可一键拍板锁定。': [
    '點擊下方任意方案即可在左側曲線高亮對應軌跡，決斷後可一鍵拍板鎖定。',
    'Click any option below to spotlight its curve, or lock in your final choice in 1 click.',
    '下の選択肢をクリックすると左グラフに強調表示され、決断後はワンクリックで確定できます。',
    '아래 선택안을 클릭해 곡선을 강조하거나, 결정 후 원클릭으로 확정할 수 있습니다.',
  ],
  '做（执行）': ['做（執行）', 'Do (Commit)', 'する（実行）', '실행'],
  '不做（放弃）': ['不做（放棄）', 'Skip (Pass)', 'しない（見送り）', '보류 (미실행)'],
  '做 vs 不做：': ['做 vs 不做：', 'Do vs Skip: ', 'する vs しない：', '실행 vs 보류: '],
  '拍板：选做': ['拍板：選做', 'Lock: Do', '確定：する', '확정: 실행'],
  '放弃': ['放棄', 'Skip', '見送る', '포기'],
  '将任意条目设为「做/不做」抉择或 1%–99% 概率事件，即可在此实时对比多条平行轨迹': [
    '將任意項目設為「做/不做」抉擇或 1%–99% 機率事件，即可在此即時對比多條平行軌跡',
    'Mark any item as a "Do/Skip" choice or a 1%–99% odds event to compare parallel cashflow paths.',
    '任意の項目を「する/しない」選択または 1%–99% 確率に設定すると、並行軌跡をリアルタイム比較できます。',
    '임의 항목을 "실행/보류" 선택 또는 1%–99% 확률로 설정하면 병렬 현금흐름 경로를 실시간 비교합니다.',
  ],
  '全部决策组合（点击高亮走势）': [
    '全部決策組合（點擊高亮走勢）',
    'Decision Paths (click to spotlight)',
    '選択組み合わせ一覧（クリックで強調）',
    '선택 조합 목록 (클릭하여 강조)',
  ],
  '具体分支（点击高亮走势）': [
    '具體分支（點擊高亮走勢）',
    'Branch Paths (click to spotlight)',
    '分岐一覧（クリックで強調）',
    '분기 경로 (클릭하여 강조)',
  ],
  '方案': ['方案', 'Option', '案', '선택'],
  '抉择方案': ['抉擇方案', 'Choice Path', '選択案', '선택안'],
  '设为「做/不做」': ['設為「做/不做」', 'Set Do / Skip', 'する/しないに設定', '실행/보류 설정'],
  '设为概率事件': ['設為機率事件', 'Set Odds %', '確率に設定', '확률로 설정'],
  '+ 选择条目设为「做/不做」抉择...': [
    '+ 選擇項目設為「做/不做」抉擇...',
    '+ Pick item as Do / Skip choice...',
    '+ 項目を「する/しない」選択に追加...',
    '+ 항목을 실행/보류 선택으로 추가...',
  ],
  '+ 选择条目设为概率事件...': [
    '+ 選擇項目設為機率事件...',
    '+ Pick item as probability event...',
    '+ 項目を確率イベントに追加...',
    '+ 항목을 확률 이벤트로 추가...',
  ],
  '选中方案最低可花': ['選中方案最低可花', 'Selected Path Min Buffer', '選択案の最低可処分', '선택안 최저 가용현금'],
  '保守方案最低可花': ['保守方案最低可花', 'Conservative Path Min Buffer', '保守案の最低可処分', '보수안 최저 가용현금'],
  '最优方案': ['最優方案', 'Best Path', '最良案', '최적안'],
  '保守方案': ['保守方案', 'Conservative', '保守案', '보수안'],
  '点击切换为概率分支项': ['點擊切換為機率分支項', 'Click to switch to probability %', 'クリックで確率分岐に切替', '클릭하여 확률 분기로 전환'],
  '点击设为「做/不做」抉择分支': ['點擊設為「做/不做」抉擇分支', 'Click to set as Do / Skip choice', 'クリックで「する/しない」選択に設定', '클릭하여 실행/보류 선택 분기로 설정'],
  '详情与分支设置': ['詳情與分支設定', 'Details & Branching', '詳細・分岐設定', '상세 및 분기 설정'],

  // Dynamic Any-Entry Sensitivity Scanner
  '压力测试（任意条目扫描）': ['壓力測試（任意項目掃描）', 'Stress Scanner (Any Entry)', 'ストレステスト（任意項目）', '스트레스 스캐너 (전체 항목)'],

  // Full Excel, 1-Click PDF & Standalone Read-Only HTML / Online Read-Only Mode
  '全细节 Excel (.xlsx)': ['全細節 Excel (.xlsx)', 'Full Excel (.xlsx)', '詳細 Excel (.xlsx)', '전체 상세 Excel (.xlsx)'],
  '一键导出 PDF': ['一鍵匯出 PDF', 'Export PDF', 'PDF 出力', 'PDF 내보내기'],
  '一键导出 PDF 报告': ['一鍵匯出 PDF 報告', '1-Click PDF Report', 'PDF レポート出力', '원클릭 PDF 보고서'],
  '只读网页 (.html)': ['唯讀網頁 (.html)', 'Read-Only HTML', '閲覧専用 HTML', '읽기 전용 HTML'],
  '导出只读网页 (.html)': ['匯出唯讀網頁 (.html)', 'Export Read-Only Page (.html)', '閲覧専用ページ (.html)', '읽기 전용 웹페이지 (.html)'],
  '6张表：概览/条目/月度/流水/分支/定投': [
    '6張表：概覽/項目/月度/流水/分支/定投',
    '6 sheets: Overview, Entries, Monthly, Daily, Branches, DCA',
    '6シート：概要・項目・月次・日次・分岐・積立',
    '6개 시트: 개요/항목/월간/일별/분기/적립',
  ],
  '6 张工作表：概览/条目/月度/流水/分支/定投': [
    '6 張工作表：概覽/項目/月度/流水/分支/定投',
    '6 worksheets: Overview, Entries, Monthly, Daily, Branches & DCA',
    '6シート構成：概要・項目・月次・日次・分岐・積立',
    '6개 워크시트: 개요/항목/월간/일별/분기/적립',
  ],
  '含走势图、抉择分支与全部明细': [
    '含走勢圖、抉擇分支與全部明細',
    'Charts, choices, branches & complete tables',
    '推移グラフ・選択分岐・全明細を収録',
    '차트, 선택 분기 및 전체 상세 내역 포함',
  ],
  'A4 排版，含走势图与全部明细': [
    'A4 排版，含走勢圖與全部明細',
    'Print-ready A4 layout with charts & full tables',
    'A4 レイアウト・グラフと全明細付き',
    'A4 레이아웃, 차트 및 전체 내역 포함',
  ],
  '纯展示无编辑，发给任何人双击离线看': [
    '純展示無編輯，發給任何人雙擊離線看',
    'Zero edit controls — offline single-file viewer',
    '編集UIゼロ・誰でもオフライン閲覧可能',
    '편집 UI 없음 · 누구나 오프라인 열람 가능',
  ],
  '零编辑控件，离线双击直接展示': [
    '零編輯控制項，離線雙擊直接展示',
    'Zero edit controls — open offline in any browser',
    '編集機能なし・オフラインで即閲覧',
    '편집 컨트롤 없음 · 오프라인 즉시 열람',
  ],
  '导出压缩数据包 (.yuliu)': ['匯出壓縮資料包 (.yuliu)', 'Compressed Backup (.yuliu)', '圧縮バックアップ (.yuliu)', '압축 백업 (.yuliu)'],
  '随时可无损导入还原': ['隨時可無損匯入還原', 'Lossless backup & restore anytime', 'いつでも無劣化で復元可能', '언제든 무손실 복원 가능'],
  '导出轻量月度表 (.csv)': ['匯出輕量月度表 (.csv)', 'Lightweight Monthly CSV', '軽量月次テーブル (.csv)', '경량 월간 표 (.csv)'],
  '单表纯文本 CSV，任意表格软件打开': [
    '單表純文字 CSV，任意試算表軟體開啟',
    'Single plain CSV sheet for any spreadsheet app',
    '単一 CSV シート（各種表計算ソフト対応）',
    '단일 CSV 파일 (모든 스프레드시트 호환)',
  ],
  '复制只读链接': ['複製唯讀連結', 'Copy Read-Only Link', '閲覧専用リンクをコピー', '읽기 전용 링크 복사'],
  '已复制只读链接': ['已複製唯讀連結', 'Read-Only Link Copied', '閲覧専用リンクをコピー済', '읽기 전용 링크 복사됨'],
  '只读展示视图': ['唯讀展示檢視', 'Read-Only View', '閲覧専用ビュー', '읽기 전용 보기'],
  '· 仅用于审阅与报表导出，不包含任何编辑控件': [
    '· 僅用於審閱與報表匯出，不包含任何編輯控制項',
    '· Review & export only — zero editing controls',
    '・閲覧と出力専用（編集機能なし）',
    '· 열람 및 내보내기 전용 (편집 기능 없음)',
  ],
  '只读展示页面 · 不含编辑功能': [
    '唯讀展示頁面 · 不含編輯功能',
    'Read-Only View · No Editing',
    '閲覧専用ページ・編集不可',
    '읽기 전용 페이지 · 편집 불가',
  ],
  '只读视图 · 不可编辑': ['唯讀檢視 · 不可編輯', 'Read-Only · View Only', '閲覧専用・編集不可', '읽기 전용 · 편집 불가'],
  '只读视图': ['唯讀檢視', 'Read-Only', '閲覧専用', '읽기 전용'],
  '只读分析报告（纯客观算账，不含任何编辑项）': [
    '唯讀分析報告（純客觀算帳，不含任何編輯項）',
    'Read-Only Analytical Report (Pure Math · Zero Edit Controls)',
    '閲覧専用分析レポート（客観試算・編集不可）',
    '읽기 전용 분석 보고서 (객관 계산 · 편집 불가)',
  ],
  '独立只读报告页面（不含任何编辑功能）': [
    '獨立唯讀報告頁面（不含任何編輯功能）',
    'Standalone Read-Only Page (Zero Edit Controls)',
    '独立閲覧専用レポート（編集機能なし）',
    '독립 읽기 전용 페이지 (편집 기능 없음)',
  ],
  '预流全细节报表': ['預流全細節報表', 'Yuliu_Full_Report', 'Yuliu_詳細レポート', 'Yuliu_전체상세보고서'],
  '预流只读报告': ['預流唯讀報告', 'Yuliu_ReadOnly', 'Yuliu_閲覧専用', 'Yuliu_읽기전용'],
  '全细节现金流预测报告': ['全細節現金流預測報告', 'Full-Detail Cashflow Forecast Report', '詳細キャッシュフロー予測レポート', '전체 상세 현금흐름 예측 보고서'],
  '现金流预测全细节报告': ['現金流預測全細節報告', 'Full-Detail Cashflow Report', 'キャッシュフロー詳細レポート', '현금흐름 전체 상세 보고서'],
  '概览与指标': ['概覽與指標', 'Overview & KPIs', '概要・主要指標', '개요 및 지표'],
  '条目全量配置': ['項目全量配置', 'All Entries', '全項目設定', '전체 항목 설정'],
  '月度全明细表': ['月度全明細表', 'Monthly Full Detail', '月次全明細', '월간 전체 상세'],
  '逐日事件流水': ['逐日事件流水', 'Daily Event Ledger', '日次イベント明細', '일별 이벤트 내역'],
  '定投与假设清单': ['定投與假設清單', 'DCA & Assumptions', '積立・前提一覧', '적립 및 가정 목록'],
  '核心指标': ['核心指標', 'Key Metric', '主要指標', '핵심 지표'],
  '数值': ['數值', 'Value', '数値', '수치'],
  '补充说明': ['補充說明', 'Notes', '補足', '비고'],
  '导出时间': ['匯出時間', 'Exported', '出力日時', '내보낸 시간'],
  '生成时间': ['產生時間', 'Generated', '生成日時', '생성 시간'],
  '币种': ['幣種', 'Currency', '通貨', '통화'],
  '全部通过': ['全部通過', 'All Passed', 'すべて合格', '모두 통과'],
  '存在异常': ['存在異常', 'Discrepancy', '不一致あり', '불일치 발생'],
  '还款释放拐点': ['還款釋放拐點', 'Debt Relief Turning Points', '返済完了の転換点', '상환 종료 전환점'],
  '释放金额/月': ['釋放金額/月', 'Monthly Released', '月間解放額', '월 해방액'],
  '释放后月结余': ['釋放後月結餘', 'Post-Release Monthly Net', '解放後の月間収支', '해방 후 월수지'],
  '累计释放/月': ['累計釋放/月', 'Cumulative Released/mo', '累計解放額/月', '누적 월 해방액'],
  '子类型': ['子類型', 'Sub-Type', 'サブ種別', '세부 유형'],
  '启用状态': ['啟用狀態', 'Status', '状態', '상태'],
  '启用中': ['啟用中', 'Active', '有効', '활성'],
  '已停用': ['已停用', 'Paused', '停止中', '중지됨'],
  '备选金额': ['備選金額', 'Alt Amount', '代替金額', '대체 금액'],
  '金额/月供': ['金額/月供', 'Amount / Payment', '金額・月額', '금액 / 월납'],
  '周期与日期': ['週期與日期', 'Schedule & Dates', '周期・日付', '주기 및 날짜'],
  '进阶规则（分阶段/提前还本/提取）': [
    '進階規則（分階段/提前還本/提取）',
    'Advanced Rules (Stages / Prepay / Drawdown)',
    '高度設定（段階・繰上・取崩）',
    '고급 규칙 (단계 / 중도상환 / 인출)',
  ],
  '进阶规则与备注': ['進階規則與備註', 'Advanced Rules & Notes', '高度設定・メモ', '고급 규칙 및 메모'],
  '当期净现金流': ['當期淨現金流', 'Net Cashflow', '当期純収支', '당기 순현금흐름'],
  '投资本金': ['投資本金', 'Inv. Principal', '投資元本', '투자 원금'],
  '投资收益': ['投資收益', 'Inv. Gain', '運用益', '투자 수익'],
  '总资产': ['總資產', 'Total Assets', '総資産', '총자산'],
  '日内最低余额': ['日內最低餘額', 'Min Intraday Bal.', '日中最低残高', '일중 최저 잔액'],
  '最低余额日期': ['最低餘額日期', 'Min Balance Date', '最低残高日', '최저 잔액일'],
  '恒等式核对': ['恆等式核對', 'Audit', '検算', '검증'],
  '通过': ['通過', 'Pass', '合格', '통과'],
  '资金性质': ['資金性質', 'Flow Type', '資金区分', '자금 성격'],
  '归属列': ['歸屬列', 'Category', '区分', '항목열'],
  '现金变动': ['現金變動', 'Cash Delta', '現金増減', '현금 변동'],
  '变动后余额': ['變動後餘額', 'Balance After', '変動後残高', '변동 후 잔액'],
  '债务变动': ['債務變動', 'Debt Delta', '残債増減', '부채 변동'],
  '变动后欠款': ['變動後欠款', 'Debt After', '変動後残債', '변동 후 부채'],
  '确定性': ['確定性', 'Certainty', '確実性', '확실성'],
  '分支/待定': ['分支/待定', 'Branch / Assumed', '分岐・未確定', '분기 / 미확정'],
  '抉择分支对比（做 vs 不做）': [
    '抉擇分支對比（做 vs 不做）',
    'Choice Comparison (Do vs Skip)',
    '選択比較（する vs しない）',
    '선택 비교 (실행 vs 보류)',
  ],
  '抉择分支（做 / 不做）与概率分支汇总': [
    '抉擇分支（做 / 不做）與機率分支彙總',
    'Choice (Do vs Skip) & Probability Branches',
    '選択（する/しない）・確率分岐サマリー',
    '선택 (실행/보류) 및 확률 분기 요약',
  ],
  '抉择项': ['抉擇項', 'Choice Item', '選択項目', '선택 항목'],
  '做 · 最低可花': ['做 · 最低可花', 'Do · Min Buffer', 'する・最低可処分', '실행 · 최저 가용'],
  '不做 · 最低可花': ['不做 · 最低可花', 'Skip · Min Buffer', 'しない・最低可処分', '보류 · 최저 가용'],
  '最低可花差额': ['最低可花差額', 'Min Buffer Delta', '最低可処分差額', '최저 가용 차이'],
  '做 · 期末净资产': ['做 · 期末淨資產', 'Do · End Net Worth', 'する・期末純資産', '실행 · 기말 순자산'],
  '不做 · 期末净资产': ['不做 · 期末淨資產', 'Skip · End Net Worth', 'しない・期末純資産', '보류 · 기말 순자산'],
  '净资产差额': ['淨資產差額', 'Net Worth Delta', '純資産差額', '순자산 차이'],
  '做 · 安全率': ['做 · 安全率', 'Do · Safe %', 'する・安全率', '실행 · 안전율'],
  '不做 · 安全率': ['不做 · 安全率', 'Skip · Safe %', 'しない・安全率', '보류 · 안전율'],
  '分支编号': ['分支編號', 'Branch ID', '分岐ID', '분기 ID'],
  '分支组合': ['分支組合', 'Branch Combination', '分岐組み合わせ', '분기 조합'],
  '权重/概率': ['權重/機率', 'Weight / Odds', '確率', '가중치 / 확률'],
  '最低余额日': ['最低餘額日', 'Min Date', '最低日', '최저일'],
  '期末现金': ['期末現金', 'Ending Cash', '期末現金', '기말 현금'],
  '备用金状态': ['備用金狀態', 'Reserve Status', '予備費状態', '비상금 상태'],
  '现金穿底': ['現金穿底', 'Negative Cash', '資金ショート', '현금 부족'],
  '定投账户': ['定投帳戶', 'DCA Account', '積立口座', '적립 계좌'],
  '期初持仓': ['期初持倉', 'Initial Principal', '初期保有額', '초기 보유액'],
  '累计投入本金': ['累計投入本金', 'Total Contributed', '累計積立元本', '누적 투입 원금'],
  '年化收益率': ['年化收益率', 'Annual Return', '年率利回り', '연 수익률'],
  '财富目标': ['財富目標', 'Target Goal', '目標金額', '목표 금액'],
  '预计达标月': ['預計達標月', 'Est. Target Month', '達成見込月', '달성 예상월'],
  '假设与待确认项': ['假設與待確認項', 'Assumptions & Unconfirmed', '前提・未確定項目', '가정 및 미확정 항목'],
  '当前值': ['目前值', 'Current Value', '現在値', '현재값'],
  '潜在影响': ['潛在影響', 'Impact Range', '影響範囲', '예상 영향'],
  '数据基准': ['資料基準', 'Data Baseline', 'データ基準', '데이터 기준'],
  '全程生效': ['全程生效', 'Active Full Horizon', '全期間適用', '전 기간 적용'],
  '融资总利息': ['融資總利息', 'Total Loan Interest', '総支払利息', '총 대출 이자'],
  '含投资市值': ['含投資市值', 'Incl. Investments', '投資評価額含む', '투자 평가액 포함'],
  '资金走势与安全底线': ['資金走勢與安全底線', 'Cashflow Trajectory & Safety Floor', '資金推移と安全ライン', '자금 추이 및 안전 마지노선'],
  '绿色实线': ['綠色實線', 'Teal Solid', '緑実線', '청록 실선'],
  '紫色虚线': ['紫色虛線', 'Violet Dashed', '紫破線', '보라 점선'],
  '全部收支与规则明细': ['全部收支與規則明細', 'Complete Entries & Rules', '全項目・ルール明細', '전체 수지 및 규칙 상세'],
  '全部条目与规则明细（只读）': ['全部項目與規則明細（唯讀）', 'All Entries & Rules (Read-Only)', '全項目・ルール一覧（閲覧専用）', '전체 항목 및 규칙 (읽기 전용)'],
  '全部分支轨迹': ['全部分支軌跡', 'All Branch Trajectories', '全分岐シミュレーション', '전체 분기 경로'],
  '切换明暗': ['切換明暗', 'Toggle Theme', 'テーマ切替', '테마 전환'],
  '打印 / 存为 PDF': ['列印 / 存為 PDF', 'Print / Save PDF', '印刷 / PDF 保存', '인쇄 / PDF 저장'],
  '将鼠标移至曲线节点查看各月精确数据': [
    '將滑鼠移至曲線節點檢視各月精確資料',
    'Hover over chart points to inspect exact monthly figures',
    'グラフの点にカーソルを合わせると各月の詳細が表示されます',
    '차트 포인트에 마우스를 올려 월별 상세 수치를 확인하세요',
  ],
  '当日余额': ['當日餘額', 'Day Balance', '当日残高', '당일 잔액'],
  '欠款余额': ['欠款餘額', 'Debt Balance', '残債', '부채 잔액'],
  '当月新增释放': ['當月新增釋放', 'Monthly Released', '当月解放額', '해당 월 해방액'],
  '累计月释放': ['累計月釋放', 'Cumulative / mo', '累計解放/月', '누적 월 해방'],
  '该月后月结余': ['該月後月結餘', 'Monthly Net After', '解放後の月収支', '해방 후 월수지'],
  '单月覆写': ['單月覆寫', 'Monthly Override', '単月指定', '특정 월 지정'],
  '调供': ['調供', 'Pmt Stages', '返済段階', '상환 단계'],
  '调价': ['調價', 'Price Adj.', '価格変動', '가격 변동'],
  '阶段收益': ['階段收益', 'Return Stages', '段階利回り', '단계 수익률'],
  '投入阶段': ['投入階段', 'Contrib. Stages', '積立段階', '적립 단계'],
  '提取': ['提取', 'Drawdown', '取崩し', '인출'],
  '融': ['融', 'Loan', '借', '대출'],
  '只读分享链接解析失败': ['唯讀分享連結解析失敗', 'Failed to parse read-only share link', '閲覧専用リンクの解析に失敗しました', '읽기 전용 공유 링크 분석 실패'],
  '核对异常': ['核對異常', 'Audit Error', '検算異常', '검증 오류'],

  // Quick Spend Safety Check ("能花吗") & Unexpected Friction Buffer ("意外支出冗余")
  '能花吗 · 快捷安全判断': ['能花嗎 · 快捷安全判斷', 'Can I Spend This? · Quick Check', '使って大丈夫？・安全クイック診断', '써도 될까? · 빠른 안전 진단'],
  '能花吗 · 快捷判断': ['能花嗎 · 快捷判斷', 'Can I Spend This?', '使って大丈夫？', '써도 될까?'],
  '输入日期与金额，立即用当前账本日级流水精算是否安全与风险在哪': [
    '輸入日期與金額，立即用目前帳本日級流水精算是否安全與風險在哪',
    'Enter date & amount to run an exact day-level check on safety and risk timing.',
    '日付と金額を入力し、現在の帳簿の日次明細から安全性とリスク日を即座に算出します。',
    '날짜와 금액을 입력하면 현재 원장의 일별 흐름으로 안전 여부와 리스크 시점을 즉시 계산합니다.',
  ],
  '输入日期金额 · 3秒查风险': ['輸入日期金額 · 3秒查風險', 'Date & amount · 3s risk check', '日付と金額で3秒リスク診断', '날짜·금액 · 3초 리스크 확인'],
  '输入消费日期与金额，3 秒查安全线与风险日': [
    '輸入消費日期與金額，3 秒查安全線與風險日',
    'Enter date & amount for a 3-second floor & risk date check',
    '日付と金額を入力して3秒で安全ラインとリスク日を確認',
    '소비 날짜와 금액 입력, 3초 만에 안전선과 위험일 확인',
  ],
  '预期支出金额 *': ['預期支出金額 *', 'Planned Spend Amount *', '予定支出金額 *', '예상 지출 금액 *'],
  '输入计划花费金额': ['輸入計畫花費金額', 'Enter planned amount', '予定金額を入力', '예상 지출액 입력'],
  '计划消费日期': ['計畫消費日期', 'Planned Date', '予定支出日', '예상 소비일'],
  '当前日': ['當前日', 'Today', '基準日', '기준일'],
  '一周后': ['一週後', '+1 Week', '1週間後', '1주 후'],
  '下个发薪日': ['下個發薪日', 'Next Payday', '次の給料日', '다음 월급일'],
  '支付方式': ['支付方式', 'Payment Method', '支払方法', '결제 방식'],
  '现金直付': ['現金直付', 'Cash Now', '現金一括', '현금 즉시'],
  '刷卡下月还': ['刷卡下月還', 'Card Next Mo.', 'カード翌月払', '카드 익월결제'],
  '分期付款': ['分期付款', 'Installments', '分割払い', '할부 결제'],
  '还卡账单月份': ['還卡帳單月份', 'Card Repayment Month', 'カード引落月', '카드 결제월'],
  '分期期数': ['分期期數', 'Periods', '分割回数', '할부 개월'],
  '年化费率 %': ['年化費率 %', 'APR %', '年率 %', '연이율 %'],
  '消费名称（选填，保存时使用）': ['消費名稱（選填，儲存時使用）', 'Item Name (Optional, used if saved)', '支出名（任意・保存時に使用）', '지출 이름 (선택, 저장 시 사용)'],
  '如：换手机 / 短途旅行 / 体检': ['如：換手機 / 短途旅行 / 體檢', 'e.g. New Phone / Short Trip / Checkup', '例：スマホ買替・小旅行・人間ドック', '예: 휴대폰 교체 / 단기 여행 / 건강검진'],
  '叠加意外支出冗余': ['疊加意外支出冗餘', 'Include Unexpected Buffer', '突発支出バッファを重ねる', '예상 외 지출 버퍼 반영'],
  '开启后按更贴近现实的每月意外开销从严评估': [
    '開啟後按更貼近現實的每月意外開銷從嚴評估',
    'Stress-test against realistic monthly unexpected friction',
    '毎月の突発的な出費を加味して厳しめに安全判定',
    '현실적인 월간 돌발 지출을 반영해 보수적으로 평가',
  ],
  '已同步当前账本日级流水': ['已同步目前帳本日級流水', 'Synced with Daily Ledger Timeline', '現在の帳簿の日次明細と同期済', '현재 원장 일별 흐름 동기화 완료'],
  '在左侧输入金额，立即定位这笔支出是否安全与风险落点': [
    '在左側輸入金額，立即定位這筆支出是否安全與風險落點',
    'Enter an amount to inspect safety status, risk dates & limits',
    '左に金額を入力すると、安全判定とリスク日を即座に特定します',
    '금액을 입력하면 안전 판정과 리스크 시점을 즉시 확인합니다',
  ],
  '该日期最高安全额度': ['該日期最高安全額度', 'Max Safe Spend on This Date', 'この日の安全支出上限', '해당일 최대 안전 한도'],
  '当日当前账面余额': ['當日目前帳面餘額', 'Current Balance on This Date', 'この日の現在予測残高', '해당일 현재 예상 잔액'],
  '仅做客观日级现金流精算与风险归因，绝不自动写入账本，也不做消费或借贷推荐。': [
    '僅做客觀日級現金流精算與風險歸因，絕不自動寫入帳本，也不做消費或借貸推薦。',
    'Objective day-level cashflow math only — never auto-saves and gives zero spending or loan advice.',
    '客観的な日次キャッシュフロー試算のみ行い、自動保存や消費・借入の推奨は一切行いません。',
    '객관적 일별 현금흐름 정산과 리스크 분석만 수행하며 자동 저장이나 소비·대출 권유를 하지 않습니다.',
  ],
  '安全 · 全程守住备用金底线': ['安全 · 全程守住備用金底線', 'Safe · Reserve Floor Stays Intact', '安全・全期間で予備費ラインを維持', '안전 · 전 기간 비상금 기준 유지'],
  '按当前账本与日级流水测算，这笔支出不会击穿备用金安全线': [
    '按目前帳本與日級流水測算，這筆支出不會擊穿備用金安全線',
    'Across every day in the forecast, this spend keeps your reserve floor intact.',
    '全期間の日次予測において、この支出は予備費ラインを下回りません。',
    '전체 기간 일별 예측에서 이 지출은 비상금 안전선을 침범하지 않습니다.',
  ],
  '触及备用金 · 不断流但跌破安全线': ['觸及備用金 · 不斷流但跌破安全線', 'Caution · Solvent, Dips Into Reserve', '注意・黒字だが予備費ライン割れ', '주의 · 흑자이나 비상금 기준 미달'],
  '账面余额仍为正，但会在部分日期动用锁定备用金': [
    '帳面餘額仍為正，但會在部分日期動用鎖定備用金',
    'Cash stays positive, but dips into your locked emergency reserve on some dates.',
    '残高はプラスを維持しますが、一部の日付で緊急予備費を取り崩します。',
    '현금 잔액은 플러스지만 일부 날짜에 잠금 비상금을 사용하게 됩니다.',
  ],
  '现金穿底风险 · 余额转负或触发取现': ['現金穿底風險 · 餘額轉負或觸發取現', 'Cash Deficit Risk · Goes Negative or Triggers Advance', '資金ショート警告・残高マイナスまたは借入発生', '현금 고갈 위험 · 잔액 마이너스 또는 현금서비스'],
  '将在特定日期出现现金缺口，请重点核对下方风险日期与叠加账单': [
    '將在特定日期出現現金缺口，請重點核對下方風險日期與疊加帳單',
    'Cash runs short on specific dates — check the risk window and colliding bills below.',
    '特定日に資金不足が発生します。下のリスク日と重複する支出を確認してください。',
    '특정 날짜에 현금 부족이 발생합니다. 아래 위험일과 겹치는 지출을 확인하세요.',
  ],
  '消费当日账面余额': ['消費當日帳面餘額', 'Spend-Day Balance', '支出当日の残高変化', '소비 당일 잔액 변화'],
  '新全程最低可花': ['新全程最低可花', 'New Min Spendable', '新しい最低余剰', '새 최저 가용현금'],
  '当日最高安全额度': ['當日最高安全額度', 'Max Safe on Date', '当日の安全上限', '당일 최대 안전액'],
  '填入': ['填入', 'Fill', '入力', '적용'],
  '最早安全日期': ['最早安全日期', 'Earliest Safe Date', '最短の安全日', '최단 안전 날짜'],
  '当日已安全': ['當日已安全', 'Safe Today', '当日で安全', '당일 안전'],
  '周期内仍偏紧': ['週期內仍偏緊', 'Tight Across Horizon', '期間内は余裕不足', '기간 내 여유 부족'],
  '无需延期消费': ['無需延期消費', 'No need to delay', '延期不要', '지연 불필요'],
  '点击一键切至该日验证': ['點擊一鍵切至該日驗證', 'Click to test on this date', 'クリックしてこの日で再検証', '클릭해 해당 날짜로 확인'],
  '可尝试刷卡/分期或下调金额': ['可嘗試刷卡/分期或下調金額', 'Compare card/installment or lower amount', 'カード・分割・金額調整を比較可能', '카드·할부 또는 금액 조정을 비교해 보세요'],
  '风险落点与叠加账单': ['風險落點與疊加帳單', 'Risk Window & Colliding Bills', 'リスク時点と重複する支出', '리스크 시점 및 겹치는 지출'],
  '支付方式横向对比（点击切换）': ['支付方式橫向對比（點擊切換）', 'Compare Payment Methods (Click to Switch)', '支払方法の比較（クリックで切替）', '결제 방식 비교 (클릭하여 전환)'],
  '触备用金': ['觸備用金', 'Dips Reserve', '予備費割れ', '비상금 미달'],
  '穿底风险': ['穿底風險', 'Deficit Risk', 'ショート警告', '고갈 위험'],
  '余额轨迹对比（原轨迹 vs 本笔支出后）': ['餘額軌跡對比（原軌跡 vs 本筆支出後）', 'Balance Curve (Baseline vs After Spend)', '残高推移比較（元推移 vs 支出後）', '잔액 추이 비교 (기존 vs 지출 후)'],
  '支出后': ['支出後', 'After Spend', '支出後', '지출 후'],
  '原余额': ['原餘額', 'Baseline', '元の残高', '기존 잔액'],
  '逐期恒等式校验通过': ['逐期恆等式校驗通過', 'All Period Identities Verified', '全期間の収支整合チェック通過', '전 기간 항등식 검증 통과'],
  '恒等式校验异常': ['恆等式校驗異常', 'Identity Check Mismatch', '整合チェック異常', '항등식 검증 오류'],
  '无痕关闭': ['無痕關閉', 'Close Without Saving', '保存せず閉じる', '저장 없이 닫기'],
  '加入「做/不做」抉择': ['加入「做/不做」抉擇', 'Add as Do / Skip Choice', '「する/しない」選択に追加', '실행/보류 선택에 추가'],
  '直接记入账本': ['直接記入帳本', 'Save to Ledger', '帳簿に記録', '원장에 바로 기록'],
  '意外支出冗余': ['意外支出冗餘', 'Unexpected Buffer', '突発支出バッファ', '예상 외 지출 버퍼'],
  '意外冗余': ['意外冗餘', 'Unexpected Buffer', '突発バッファ', '돌발 버퍼'],
  '意外': ['意外', 'Buffer', '突発', '돌발'],
  '意外冗余后': ['意外冗餘後', 'With Buffer', 'バッファ込', '버퍼 반영'],
  '含意外冗余余额': ['含意外冗餘餘額', 'With Unexpected Buffer', '突発バッファ込残高', '돌발 버퍼 반영 잔액'],
  '给理想生活费叠加每月意外支出冗余，实时对比现实轨迹': [
    '給理想生活費疊加每月意外支出冗餘，即時對比現實軌跡',
    'Overlay a monthly unexpected-expense buffer to compare ideal vs realistic cashflow.',
    '理想の生活費に毎月の突発支出バッファを重ね、現実的な推移と比較します。',
    '이상적인 생활비에 월간 돌발 지출 버퍼를 더해 현실적인 현금흐름을 비교합니다.',
  ],
  '按生活费 %': ['按生活費 %', '% of Living', '生活費の %', '생활비 %'],
  '每月固定额': ['每月固定額', 'Fixed / Mo', '毎月定額', '매월 고정'],
  '当前无生活费条目，请切固定额': ['目前無生活費項目，請切固定額', 'No living item yet — use Fixed', '生活費項目なし・定額へ切替', '생활비 항목 없음 · 고정액 선택'],
  '自定义': ['自訂', 'Custom', '自由入力', '직접입력'],
  '含冗余最低可花': ['含冗餘最低可花', 'Min Spendable w/ Buffer', 'バッファ込最低余剰', '버퍼 반영 최저 가용'],
  '固化为账本条目': ['固化為帳本項目', 'Save as Ledger Entry', '帳簿項目として確定', '원장 항목으로 고정'],
  '每月固定意外冗余': ['每月固定意外冗餘', 'Fixed Monthly Buffer', '毎月定額の突発予備', '매월 고정 돌발 버퍼'],
  '计划支出': ['計畫支出', 'Planned Spend', '予定支出', '계획 지출'],
  '快捷安全判断': ['快捷安全判斷', 'Quick Spend Check', '安全クイック診断', '빠른 안전 진단'],

  // Kill-Line Defense, Liquidity Buffer Pool, Ideal Solver & Real Financing Rescue
  '斩杀线防御与流动性缓冲': ['斬殺線防禦與流動性緩衝', 'Kill-Line Defense & Liquidity Buffers', '資金ショート防衛 & 流動性バッファ', '킬라인 방어 및 유동성 버퍼'],
  '自动核算斩杀线与月刚性底线，联立公积金、自有缓冲与融资反推/真实授信精算': [
    '自動核算斬殺線與月剛性底線，聯立公積金、自有緩衝與融資反推/真實授信精算',
    'Auto-computes your personal kill-line & rigid monthly floor, combining housing fund, own buffers, ideal loan bounds & real credit offers.',
    '個人の資金ショート線と毎月の固定支出ラインを自動算出し、積立金・自己バッファ・理想融資逆算・実融資試算を統合分析します。',
    '개인 킬라인과 월 고정 지출선을 자동 산출하고 주택기금·자체 버퍼·이상적 대출 역산·실제 승인 조건 정밀 분석을 통합 제공합니다.',
  ],
  '斩杀线与缓冲': ['斬殺線與緩衝', 'Kill-Line & Buffers', '防衛・流動性', '킬라인 · 버퍼'],
  '公积金 · 融资反推精算': ['公積金 · 融資反推精算', 'Housing Fund & Loan Solver', '積立金・融資逆算', '주택기금 · 대출 역산'],
  '公积金 · 融资反推': ['公積金 · 融資反推', 'Fund & Loan Solver', '積立金・融資逆算', '기금 · 대출 역산'],
  '已触及 · 查看解危': ['已觸及 · 查看解危', 'Breached · Open Rescue', '危険・対策を見る', '도달 · 대응 보기'],
  '3秒查风险与上限': ['3秒查風險與上限', '3s risk & max limit', '3秒リスク＆上限診断', '3초 리스크·한도 확인'],
  '触及斩杀线 · 查看公积金与融资缓冲方案': [
    '觸及斬殺線 · 查看公積金與融資緩衝方案',
    'Kill-Line Breached · View Liquidity & Financing Rescue',
    '資金ショート到達・積立金と融資バッファ案を見る',
    '킬라인 도달 · 주택기금 및 대출 버퍼 방안 보기',
  ],
  '触及备用金 · 查看流动性缓冲方案': [
    '觸及備用金 · 查看流動性緩衝方案',
    'Reserve Dipped · View Liquidity Buffer Options',
    '予備費割れ・流動性バッファ案を見る',
    '비상금 미달 · 유동성 버퍼 방안 보기',
  ],
  '斩杀线判定': ['斬殺線判定', 'Kill-Line Status', 'ショート判定', '킬라인 판정'],
  '触及斩杀线': ['觸及斬殺線', 'Breached', 'ショート', '킬라인 도달'],
  '触及警戒线': ['觸及警戒線', 'Caution', '警戒線割れ', '경계선 도달'],
  '安全通过': ['安全通過', 'Healthy', '安全', '안전 통과'],
  '自动月刚性必付线': ['自動月剛性必付線', 'Auto Monthly Rigid Floor', '月次固定支出ライン', '월 필수 고정지출선'],
  '含自有缓冲综合余量': ['含自有緩衝綜合餘量', 'Total Cushion w/ Own Pool', '自己バッファ込余力', '자체 버퍼 포함 여력'],
  '自有缓冲池已可兜底，无需恐慌': [
    '自有緩衝池已可兜底，無需恐慌',
    'Own buffer pool covers the gap — not truly insolvent',
    '自己バッファで吸収可能・資金ショート回避可',
    '자체 버퍼로 충분히 방어 가능 · 과도한 불안 불필요',
  ],
  '尚未登记公积金或自有缓冲': ['尚未登記公積金或自有緩衝', 'No housing fund or own assets added yet', '積立金や自己資産は未登録', '주택기금 또는 자체 자산 미등록'],
  '自然回血拐点': ['自然回血拐點', 'Natural Relief Turning Point', '自然回復の転換点', '자연 회복 전환점'],
  '自有缓冲池（公积金/变现）': ['自有緩衝池（公積金/變現）', 'Own Buffers (Fund / Assets)', '自己バッファ（積立・資産）', '자체 버퍼 (기금/자산)'],
  '理想融资反推（可行矩阵）': ['理想融資反推（可行矩陣）', 'Ideal Loan Solver (Matrix)', '理想融資逆算（可行一覧）', '이상적 대출 역산 (매트릭스)'],
  '真实授信二次精算': ['真實授信二次精算', 'Real Credit Offer Analysis', '実融資条件の精密試算', '실제 승인 조건 정밀 분석'],
  '现金硬斩杀线阈值（默认 ¥0 归零断流）': [
    '現金硬斬殺線閾值（預設 ¥0 歸零斷流）',
    'Hard Cash Kill-Line Floor (Default ¥0)',
    'ハード資金ショート線（既定 ¥0）',
    '하드 현금 킬라인 기준 (기본 ¥0)',
  ],
  '无需懂金融：系统默认以余额归零作为硬断流斩杀线；也可自定义更高的硬底线': [
    '無需懂金融：系統預設以餘額歸零作為硬斷流斬殺線；也可自訂更高的硬底線',
    'Auto-calculated from zero cash by default — optionally raise this floor if you always want a minimum cash balance.',
    '専門知識不要：既定は残高ゼロを資金ショート線と自動判定。任意の最低残高に引き上げも可能です。',
    '금융 지식 불필요: 기본으로 잔액 0원을 킬라인으로 자동 계산하며, 원하면 더 높은 하한선도 지정할 수 있습니다.',
  ],
  '公积金可提缓冲（优先 · 零利息）': ['公積金可提緩衝（優先 · 零利息）', 'Housing Fund Pool (Priority · 0% Cost)', '住宅積立金バッファ（優先・無利息）', '주택기금 인출 버퍼 (우선 · 무이자)'],
  '仅用于应急解危测算，未写入前不影响账本余额': [
    '僅用於應急解危測算，未寫入前不影響帳本餘額',
    'Simulation only — never alters ledger balances until you explicitly save.',
    '試算専用：帳簿へ書き込むまで残高には反映されません。',
    '시뮬레이션 전용: 원장에 직접 기록하기 전까지 잔액에 영향을 주지 않습니다.',
  ],
  '纳入测算': ['納入測算', 'Include', '試算に含める', '분석 포함'],
  '账本中已有公积金入账条目，请只填写尚未入账的剩余可提额度，避免重复计算': [
    '帳本中已有公積金入帳項目，請只填寫尚未入帳的剩餘可提額度，避免重複計算',
    'Your ledger already includes a housing fund entry — enter only unscheduled remaining balance to avoid double-counting.',
    '帳簿に既に積立金収入が登録されています。二重計上を防ぐため未反映の残額のみ入力してください。',
    '원장에 이미 주택기금 수입이 등록되어 있습니다. 중복 계산을 피하려면 미반영 잔액만 입력하세요.',
  ],
  '当前可提余额': ['目前可提餘額', 'Withdrawable Balance', '現在引出可能額', '현재 인출 가능액'],
  '每月新增缴存（选填）': ['每月新增繳存（選填）', 'Monthly Accrual (Opt.)', '毎月積立額（任意）', '월 신규 적립 (선택)'],
  '提取频次': ['提取頻次', 'Cadence', '引出頻度', '인출 주기'],
  '按季': ['按季', 'Quarterly', '四半期', '분기별'],
  '最早到账日': ['最早到帳日', 'Earliest Arrival Date', '最短入金日', '최단 입금일'],
  '其他自有可变现缓冲': ['其他自有可變現緩衝', 'Other Liquid Own Assets', 'その他の換金可能資産', '기타 현금화 가능 자산'],
  '定期存款、押金可退、应急储蓄或闲置变现': [
    '定期存款、押金可退、應急儲蓄或閒置變現',
    'Time deposits, refundable deposits, cash savings or sellable items',
    '定期預金・敷金返還・予備貯蓄・売却可能資産など',
    '정기예금, 환급 가능 보증금, 비상 저축 또는 처분 가능 자산',
  ],
  '添加一项': ['新增一項', 'Add Item', '項目を追加', '항목 추가'],
  '暂未登记其他可变现缓冲资产，点击右上角按需添加': [
    '暫未登記其他可變現緩衝資產，點擊右上角按需新增',
    'No other liquid assets added yet — click Add Item above if needed.',
    'その他の流動資産は未登録です。必要に応じて右上から追加してください。',
    '등록된 기타 유동 자산이 없습니다. 필요 시 위 버튼으로 추가하세요.',
  ],
  '如：定期/押金': ['如：定期/押金', 'e.g. Deposit / CD', '例：定期・敷金', '예: 예금/보증금'],
  '可变现比例 %': ['可變現比例 %', 'Realizable %', '換金率 %', '현금화 비율 %'],
  '缺口期自动暂停定投扣款': ['缺口期自動暫停定投扣款', 'Auto-Pause DCA During Tight Months', '資金逼迫時に積立を自動一時停止', '자금 부족 시 적립 자동 일시중지'],
  '余额紧张时优先保现金，不强行定投': [
    '餘額緊張時優先保現金，不強行定投',
    'Prioritizes liquid cash when balance dips below reserve',
    '残高逼迫時は積立を一時停止して現金を優先防衛',
    '잔액이 부족할 때 현금 방어를 우선하여 적립 일시중지',
  ],
  '自有缓冲已足够守住备用金底线，无需额外有息融资': [
    '自有緩衝已足夠守住備用金底線，無需額外有息融資',
    'Your own liquidity pool already protects your reserve floor — no interest-bearing loan needed.',
    '自己バッファだけで予備費ラインを防衛できます。有償の借入は不要です。',
    '자체 버퍼만으로 비상금 기준을 지킬 수 있어 추가 유이자 대출이 필요 없습니다.',
  ],
  '查看理想融资反推': ['查看理想融資反推', 'Open Ideal Loan Solver', '理想融資逆算へ', '이상적 대출 역산 보기'],
  '解危目标水位': ['解危目標水位', 'Rescue Target Floor', '防衛ターゲット', '방어 목표 수위'],
  '守住备用金': ['守住備用金', 'Keep Reserve Intact', '予備費を維持', '비상금 유지'],
  '仅保不断流': ['僅保不斷流', 'Stay Above Kill-Line', 'ショート回避のみ', '적자 방지 (킬라인)'],
  '放款日期（自动卡在缺口前）': ['放款日期（自動卡在缺口前）', 'Drawdown Date (Auto Pre-Gap)', '借入実行日（不足直前）', '대출 실행일 (부족 직전 자동)'],
  '参考年化利率 %': ['參考年化利率 %', 'Reference APR %', '参照年率 %', '기준 연이율 %'],
  '调整缓冲池': ['調整緩衝池', 'Edit Pool', 'バッファ調整', '버퍼 조정'],
  '当前轨迹已满足目标防线，无需新增有息融资': [
    '目前軌跡已滿足目標防線，無需新增有息融資',
    'Your cashflow already meets the target floor — no new loan required.',
    '現在の推移は目標防衛ラインを満たしており、新規借入は不要です。',
    '현재 현금흐름이 이미 목표 방어선을 충족하여 신규 대출이 필요 없습니다.',
  ],
  '若想测试某笔真实授信或提前演练极端缺口，仍可直接切至「真实授信二次精算」': [
    '若想測試某筆真實授信或提前演練極端缺口，仍可直接切至「真實授信二次精算」',
    'You can still switch to Real Credit Offer Analysis to stress-test a real offer.',
    '実融資条件のテストや事前シミュレーションは「実融資条件の精密試算」から行えます。',
    '실제 대출 조건 테스트가 필요하면 "실제 승인 조건 정밀 분석" 탭에서 바로 시뮬레이션할 수 있습니다.',
  ],
  '进入真实授信演练': ['進入真實授信演練', 'Test Real Credit Offer', '実融資テストへ', '실제 승인 조건 테스트'],
  '可行解': ['可行解', 'Feasible', '実行可能', '실행 가능'],
  '无可行解 · 月供反噬': ['無可行解 · 月供反噬', 'Infeasible · Payment Backlash', '不可・返済負担で再ショート', '불가 · 월 상환 역풍'],
  '最低必要借款本金（已计入月供反噬）': [
    '最低必要借款本金（已計入月供反噬）',
    'Min Principal Needed (Incl. Repayment Feedback)',
    '必要最小借入元本（返済負担込）',
    '최소 필요 원금 (월 상환 부담 반영)',
  ],
  '对应月供': ['對應月供', 'Monthly Pmt', '月次返済', '월 상환액'],
  '满期总息': ['滿期總息', 'Total Interest', '総利息', '총 이자'],
  '利率上限': ['利率上限', 'Max APR', '上限年率', '최대 연이율'],
  '以此带入真实授信精算': ['以此帶入真實授信精算', 'Load into Real Offer Analysis', 'この条件で実融資試算へ', '이 조건으로 실제 분석 불러오기'],
  '请拉长分期期数，或先在「自有缓冲池」叠加公积金降低借款本金': [
    '請拉長分期期數，或先在「自有緩衝池」疊加公積金降低借款本金',
    'Try a longer term, or add Housing Fund / own assets in Own Buffers to cut needed principal.',
    '返済期間を延ばすか、自己バッファで積立金を重ねて必要元本を下げてください。',
    '상환 기간을 늘리거나 자체 버퍼에서 주택기금을 더해 필요 원금을 낮춰보세요.',
  ],
  '仅做纯数学日级现金流可行域反推，不推荐任何金融机构或借贷产品。真实获批额度/利率受限时，请切至「真实授信二次精算」。': [
    '僅做純數學日級現金流可行域反推，不推薦任何金融機構或借貸產品。真實獲批額度/利率受限時，請切至「真實授信二次精算」。',
    'Pure mathematical feasibility bounds — zero lender recommendations. If your real approved limit or rate differs, switch to Real Credit Offer Analysis.',
    '純粋な日次キャッシュフローの数理逆算であり金融商品推奨は行いません。実際の条件が異なる場合は「実融資条件の精密試算」へ切り替えてください。',
    '순수 일별 현금흐름 수학 역산이며 금융 상품 추천은 하지 않습니다. 실제 승인 조건이 다르면 "실제 승인 조건 정밀 분석" 탭에서 확인하세요.',
  ],
  '填入真实能拿到的授信条件（1–2 笔）': ['填入真實能拿到的授信條件（1–2 筆）', 'Enter Your Real Credit Offers (1–2 Channels)', '実際に借りられる融資条件を入力（1〜2口）', '실제 승인 가능한 대출 조건 입력 (1~2건)'],
  '新增组合通道': ['新增組合通道', 'Add 2nd Offer', '2口目を追加', '2번째 조건 추가'],
  '真实融资通道 A': ['真實融資通道 A', 'Real Offer A', '実融資口 A', '실제 대출 A'],
  '真实融资通道 B': ['真實融資通道 B', 'Real Offer B', '実融資口 B', '실제 대출 B'],
  '实际可借本金 *': ['實際可借本金 *', 'Approved Principal *', '借入可能元本 *', '실제 대출 원금 *'],
  '实际期数（月）': ['實際期數（月）', 'Periods (Mo)', '返済回数（月）', '상환 기간 (개월)'],
  '实际利率/费率口径': ['實際利率/費率口徑', 'Rate / Fee Quote Type', '金利・手数料の表記', '금리/수수료 기준'],
  '年化 APR %': ['年化 APR %', 'APR %', '年率 APR %', '연이율 APR %'],
  '每万元月供': ['每萬元月供', 'Pmt / 10K', '1万毎の月返済', '만 단위 월납입'],
  '月费率 %': ['月費率 %', 'Mo. Fee %', '月手数料 %', '월 수수료 %'],
  '如 491.67（每借1万每月还）': ['如 491.67（每借1萬每月還）', 'e.g. 491.67 (monthly per 10,000)', '例：491.67（1万借入の月返済）', '예: 491.67 (1만당 월 상환액)'],
  '如 0.45（每月费率 %）': ['如 0.45（每月費率 %）', 'e.g. 0.45 (flat monthly fee %)', '例：0.45（月手数料率 %）', '예: 0.45 (월 고정 수수료율 %)'],
  '实际放款日': ['實際放款日', 'Drawdown Date', '実行日', '실행일'],
  '支持提前结清': ['支援提前結清', 'Allow Early Payoff', '繰上完済可', '중도상환 가능'],
  '违约金 %': ['違約金 %', 'Penalty %', '違約金 %', '수수료 %'],
  '叠加自有缓冲：': ['疊加自有緩衝：', 'Combine Own Pool:', '自己バッファ併用：', '자체 버퍼 결합:'],
  '可变现资产': ['可變現資產', 'Liquid Assets', '換金資産', '유동 자산'],
  '缺口停定投': ['缺口停定投', 'Pause DCA', '積立一時停止', '적립 중지'],
  '配置缓冲池': ['配置緩衝池', 'Configure Pool', 'バッファ設定', '버퍼 설정'],
  '在左侧填入真实获批金额与报价，即可执行二次深度精算': [
    '在左側填入真實獲批金額與報價，即可執行二次深度精算',
    'Enter your real approved principal & quote on the left for deep day-level evaluation',
    '左側に実際の借入可能額と金利条件を入力すると精密診断を実行します',
    '왼쪽에 실제 승인 금액과 조건을 입력하면 정밀 2차 분석을 실행합니다',
  ],
  '支持年化 APR / 每万元月供 / 月费率自动换算真实年化，自动检测月供二次反噬、定位残余缺口与拐点提前结清省息路线': [
    '支援年化 APR / 每萬元月供 / 月費率自動換算真實年化，自動檢測月供二次反噬、定位殘餘缺口與拐點提前結清省息路線',
    'Auto-converts APR, payment-per-10K & flat monthly fee into true IRR, detects secondary repayment backlash, locates residual gaps & calculates turning-point early payoff savings.',
    '年率・1万毎返済・月手数料から実質年率を自動換算し、返済による二次ショート・残余不足・転換点での繰上完済節約額を自動算出します。',
    '연이율·만당 월납입·월 수수료를 실질 연이율로 자동 환산하고 월 상환 역풍, 잔여 부족분 및 전환점 중도상환 이자 절감 경로를 자동 분석합니다.',
  ],
  '完全解危 · 全程守住备用金与斩杀线': ['完全解危 · 全程守住備用金與斬殺線', 'Fully Resolved · Reserve & Kill-Line Both Safe', '完全解消・予備費とショート線を全期間防衛', '완전 해소 · 비상금과 킬라인 모두 방어'],
  '当前真实融资条件（含已勾选自有缓冲）已彻底消除现金缺口且不反噬后续月份': [
    '目前真實融資條件（含已勾選自有緩衝）已徹底消除現金缺口且不反噬後續月份',
    'Your real financing terms (plus selected own buffers) eliminate the cash deficit without triggering later repayment backlash.',
    '入力された実融資条件（選択済バッファ含む）で資金不足が解消し、後月の再ショートも発生しません。',
    '입력한 실제 대출 조건(선택 버퍼 포함)으로 현금 부족이 해소되며 이후 월 상환 역풍도 발생하지 않습니다.',
  ],
  '保住不断流 · 但仍触及备用金底线': ['保住不斷流 · 但仍觸及備用金底線', 'Solvent · Dips Into Emergency Reserve', '黒字維持・一部で予備費を使用', '적자 방지 · 비상금 기준 일부 미달'],
  '二次月供反噬预警 · 眼前渡过但后续穿底': ['二次月供反噬預警 · 眼前渡過但後續穿底', 'Secondary Backlash · Survives Now, Breaches Later', '二次ショート警告・当座は凌ぐが返済で後月破綻', '2차 상환 역풍 경고 · 당장은 넘기나 추후 적자'],
  '真实额度仍有残余缺口 · 需补充缓冲或组合通道': ['真實額度仍有殘餘缺口 · 需補充緩衝或組合通道', 'Residual Gap Remains · Add Own Buffers or 2nd Offer', '残余不足あり・自己バッファ併用または2口目を検討', '잔여 부족 존재 · 자체 버퍼 결합 또는 2차 조건 필요'],
  '真实融资总本金': ['真實融資總本金', 'Total Real Principal', '実融資元本合計', '실제 대출 총원금'],
  '峰值新增月供': ['峰值新增月供', 'Peak Added Payment', '最大追加月返済', '최대 추가 월상환'],
  '解危后全程最低余额': ['解危後全程最低餘額', 'Min Cash After Rescue', '対策後の最低残高', '조치 후 최저 현금'],
  '解危后最低可花缓冲': ['解危後最低可花緩衝', 'Min Spendable After Rescue', '対策後の最低余剰', '조치 후 최저 가용'],
  '残余缺口定位与叠加账单': ['殘餘缺口定位與疊加帳單', 'Residual Gap & Colliding Bills', '残余不足と重複する支出', '잔여 부족 시점 및 겹치는 지출'],
  '拐点提前结清省息路线': ['拐點提前結清省息路線', 'Turning-Point Early Payoff Route', '転換点での繰上完済ルート', '전환점 중도상환 이자 절감 경로'],
  '结清需付': ['結清需付', 'Payoff Needed', '完済必要額', '완납 필요액'],
  '三轨余额对比（原轨迹 vs 自有缓冲 vs 真实融资方案）': [
    '三軌餘額對比（原軌跡 vs 自有緩衝 vs 真實融資方案）',
    '3-Curve Comparison (Baseline vs Own Pool vs Real Rescue)',
    '3経路比較（元推移 vs 自己バッファ vs 実融資対策）',
    '3경로 비교 (기존 vs 자체 버퍼 vs 실제 해소안)',
  ],
  '自有缓冲': ['自有緩衝', 'Own Pool', '自己バッファ', '자체 버퍼'],
  '自有缓冲后': ['自有緩衝後', 'w/ Own Pool', '自己バッファ後', '자체 버퍼 후'],
  '解危方案': ['解危方案', 'Rescue Plan', '対策案', '해소 방안'],
  '公积金应急提取': ['公積金應急提取', 'Emergency Housing Fund Withdrawal', '積立金緊急引出', '주택기금 비상 인출'],
  '自有流动性缓冲池': ['自有流動性緩衝池', 'Own Liquidity Pool', '自己流動性バッファ', '자체 유동성 버퍼'],
  '真实融资缓冲': ['真實融資緩衝', 'Real Financing Buffer', '実融資バッファ', '실제 대출 버퍼'],
  '斩杀线解危反推': ['斬殺線解危反推', 'Kill-Line Solver', '防衛逆算', '킬라인 역산'],
  '最低余额': ['最低餘額', 'Min Cash', '最低残高', '최저 잔액'],
  '斩杀线': ['斬殺線', 'Kill-Line', 'ショート線', '킬라인'],
  '距斩杀线': ['距斬殺線', 'vs Kill-Line', 'ショート余裕', '킬라인 대비'],
  '含自有缓冲': ['含自有緩衝', 'w/ Own Pool', '自己バッファ込', '자체 버퍼 포함'],
  '含自有缓冲余额': ['含自有緩衝餘額', 'Balance w/ Own Pool', '自己バッファ込残高', '자체 버퍼 반영 잔액'],
  '自有缓冲池': ['自有緩衝池', 'Own Pool', '自己バッファ', '자체 버퍼'],
  '理想融资反推': ['理想融資反推', 'Ideal Solver', '理想融資逆算', '이상 역산'],
  '真实授信精算': ['真實授信精算', 'Real Offers', '実融資試算', '실제 정산'],
  '自动计算个人斩杀线': ['自動計算個人斬殺線', 'Auto Personal Kill-Line', '自動算出ショート線', '자동 산출 킬라인'],
  '个人斩杀线计算口径（根据账本实时自动算出）': [
    '個人斬殺線計算口徑（根據帳本即時自動算出）',
    'Kill-Line Calculation Formula (Auto-Computed From Ledger)',
    '資金ショート線の算出方式（帳簿からリアルタイム自動計算）',
    '개인 킬라인 산출 기준 (원장 기반 실시간 자동 계산)',
  ],
  '1个月基本生存开支（房租+生活费）': [
    '1個月基本生存開支（房租+生活費）',
    '1-Mo Basic Survival (Rent + Living)',
    '1ヶ月基本生活費（家賃＋生活費）',
    '1개월 기본 생존비 (월세+생활비)',
  ],
  '半个月刚性必付开支': ['半個月剛性必付開支', '0.5-Mo Rigid Outflow', '半月分の固定支出', '반개월 고정 지출'],
  '1个月全刚性开支（生存+全部月供）': [
    '1個月全剛性開支（生存+全部月供）',
    '1-Mo Full Rigid (Survival + All Debt)',
    '1ヶ月全固定支出（生活＋全返済）',
    '1개월 전체 고정지출 (생존+전액 상환)',
  ],
  '现金归零硬断流线': ['現金歸零硬斷流線', 'Zero Cash Hard Floor', '残高ゼロのハード下限', '현금 0원 하드 하한선'],
  '自定义斩杀线阈值': ['自訂斬殺線閾值', 'Custom Kill-Line Floor', 'カスタム下限ライン', '사용자 지정 킬라인'],
  '基本生存线（推荐）': ['基本生存線（推薦）', 'Basic Survival (Rec.)', '基本生活線（推奨）', '기본 생존선 (추천)'],
  '全刚性防断供': ['全剛性防斷供', 'Full Rigid + Debt', '全固定・返済防衛', '전체 고정·상환선'],
  '极限归零线': ['極限歸零線', 'Zero Cash Floor', '残高ゼロ線', '현금 0원선'],
  '自定义斩杀线': ['自訂斬殺線', 'Custom Floor', 'カスタム下限', '직접 지정'],
  '自定义底线金额': ['自訂底線金額', 'Custom Floor Amount', 'カスタム金額', '직접 지정 금액'],
  '守住斩杀线': ['守住斬殺線', 'Above Kill-Line', 'ショート線防衛', '킬라인 방어'],
  '仅保不归零': ['僅保不歸零', 'Above ¥0', '残高ゼロ回避', '0원 이상 유지'],
  '搜索账本名称...': ['搜尋帳本名稱...', 'Search ledgers...', '帳簿を検索...', '원장 검색...'],
  '收起列表': ['收起列表', 'Collapse list', 'リストを閉じる', '목록 접기'],
  // === Auth, Cloud Sync, Multi-Device Merge & Legal ===
  '登录 / 注册': ['登入 / 註冊', 'Sign In / Up', 'ログイン / 登録', '로그인 / 가입'],
  '登录 / 云同步': ['登入 / 雲同步', 'Sign In · Sync', 'ログイン / 同期', '로그인 · 동기화'],
  '登录 / 注册开启多端云同步': ['登入 / 註冊開啟多端雲同步', 'Sign in or register for multi-device cloud sync', 'ログイン・登録で複数端末クラウド同期を有効化', '로그인·회원가입으로 멀티기기 클라우드 동기화 시작'],
  '云端同步管理': ['雲端同步管理', 'Cloud sync settings', 'クラウド同期管理', '클라우드 동기화 관리'],
  '云同步': ['雲同步', 'Cloud Sync', 'クラウド同期', '클라우드 동기화'],
  '登录': ['登入', 'Sign In', 'ログイン', '로그인'],
  '已同步': ['已同步', 'Synced', '同期済', '동기화됨'],
  '登录同步云端账本': ['登入同步雲端帳本', 'Sign in to sync cloud ledgers', 'ログインしてクラウド帳簿を同期', '로그인하여 클라우드 장부 동기화'],
  '云端账号与多端同步': ['雲端帳號與多端同步', 'Cloud Account & Multi-Device Sync', 'クラウドアカウントと複数端末同期', '클라우드 계정 및 멀티기기 동기화'],
  '同步中...': ['同步中...', 'Syncing...', '同期中...', '동기화 중...'],
  '离线模式': ['離線模式', 'Offline', 'オフライン', '오프라인'],
  '待重试': ['待重試', 'Retry needed', '再試行待ち', '재시도 필요'],
  '已云端同步': ['已雲端同步', 'Cloud Synced', 'クラウド同期済', '클라우드 동기화됨'],
  '登录后可将本机账本加密备份至云端 PostgreSQL；在手机或另一台电脑登录时，新旧本地账本会自动无损合并，不丢失任何记录。': [
    '登入後可將本機帳本加密備份至雲端 PostgreSQL；在手機或另一台電腦登入時，新舊本機帳本會自動無損合併，不遺失任何紀錄。',
    'Sign in to back up local ledgers to PostgreSQL cloud storage. When signing in on another phone or computer with new local ledgers, everything merges automatically with zero data loss.',
    'ログインするとローカル帳簿を PostgreSQL クラウドにバックアップできます。別端末で作成した新しい帳簿も自動で無損失マージされます。',
    '로그인하면 로컬 장부를 PostgreSQL 클라우드에 백업할 수 있습니다. 다른 기기에서 새로 만든 로컬 장부도 기존 데이터와 무손실 자동 병합됩니다.',
  ],
  '账号登录': ['帳號登入', 'Sign In', 'ログイン', '로그인'],
  '免费注册': ['免費註冊', 'Sign Up', '無料登録', '무료 회원가입'],
  '登录账号': ['登入帳號', 'Sign In', 'ログイン', '로그인'],
  '云端账号 · 多设备同步': ['雲端帳號 · 多裝置同步', 'Cloud Account · Multi-Device Sync', 'クラウドアカウント・複数端末同期', '클라우드 계정 · 멀티기기 동기화'],
  '换设备登录自动同步账本': ['換裝置登入自動同步帳本', 'Sign in on any device to sync ledgers', '別端末でもログインで自動同期', '다른 기기에서도 로그인으로 자동 동기화'],
  '已有云端账本？登录或注册账号': ['已有雲端帳本？登入或註冊帳號', 'Sync ledgers across devices', 'クラウド同期で複数端末から利用', '클라우드 원장이 있나요? 로그인 또는 가입'],
  '登录后支持多设备云端同步，自动合并本机已有账本，随时换机不丢数据。': [
    '登入後支援多裝置雲端同步，自動合併本機已有帳本，隨時換機不丟資料。',
    'Back up to the cloud and automatically merge local ledgers whenever you sign in on a new device.',
    'ログインすると複数端末で自動同期でき、ローカル帳簿も安全に統合されます。',
    '로그인하면 여러 기기에서 클라우드 동기화되며 로컬 원장도 자동으로 안전하게 병합됩니다.',
  ],
  '填 2 个起点数字，看清未来每一天余额与拐点': [
    '填 2 個起點數字，看清未來每一天餘額與拐點',
    'Enter 2 starting numbers to forecast daily cash & milestones',
    '2つの初期値だけで将来の日次残高と転換点を予測',
    '초기값 2개만으로 미래 일별 잔액과 전환점을 예측',
  ],
  '填 2 个起点数字，即可推演未来每一天的余额底线、还款释放拐点与资产趋势。': [
    '填 2 個起點數字，即可推演未來每一天的餘額底線、還款釋放拐點與資產趨勢。',
    'Enter 2 starting numbers to forecast daily cash floors, debt-free milestones, and net-worth trajectories.',
    '2つの初期値を入力するだけで、将来の日次残高下限・完済転換点・資産推移を即座に試算できます。',
    '초기값 2개만 입력하면 미래 일별 잔액 하한, 상환 완료 전환점, 자산 추이를 즉시 예측합니다.',
  ],
  '未登录时数据仅留本机': ['未登入時資料僅留本機', 'Stored locally until you sign in', '未ログイン時は端末内のみ保存', '미로그인 시 로컬 기기에만 저장'],
  '或从精选模板开始': ['或從精選模板開始', 'Or start from a template', 'またはテンプレートから開始', '또는 추천 템플릿으로 시작'],
  '一键生成 · 随时可改': ['一鍵產生 · 隨時可改', '1-click setup · fully editable', 'ワンクリック作成・編集自由', '원클릭 생성 · 자유 편집'],
  '推荐体验': ['推薦體驗', 'Recommended', 'おすすめ', '추천'],
  '完整体验决策沙盘、阶梯定投复利与概率分支': [
    '完整體驗決策沙盤、階梯定投複利與機率分支',
    'Explore decision sandbox, tiered DCA compounding, and probability branches',
    '決断サンドボックス・積立複利・確率分岐をまとめて体験',
    '의사결정 샌드박스·단계별 적립 복리·확률 분기를 한 번에 체험',
  ],
  '载入': ['載入', 'Open', '開く', '열기'],
  '先不建账，快速试算：': ['先不建帳，快速試算：', 'Quick calculators (no setup):', '帳簿なしでクイック試算：', '원장 없이 빠른 시뮬레이션:'],
  '30 秒财务命运签': ['30 秒財務命運籤', '30s Financial Fate Quiz', '30秒・財務診断', '30초 재무 운세 테스트'],
  '早退与养老金试算': ['早退與養老金試算', 'Early Retirement & Pension', '早期退職・年金試算', '조기 은퇴·연금 시뮬레이터'],
  '立即同步合并': ['立即同步合併', 'Sync & Merge Now', '今すぐ同期・統合', '지금 동기화·병합'],
  '退出登录': ['登出', 'Sign Out', 'ログアウト', '로그아웃'],
  '修改账本后自动同步云端': ['修改帳本後自動同步雲端', 'Auto-sync changes to cloud', '変更時に自動でクラウド同期', '장부 수정 시 클라우드 자동 동기화'],
  '修改昵称 / 密码或注销云账号': ['修改暱稱 / 密碼或註銷雲帳號', 'Edit nickname, password or delete cloud account', '表示名・パスワード変更／アカウント削除', '닉네임·비밀번호 변경 또는 계정 삭제'],
  '显示昵称': ['顯示暱稱', 'Display name', '表示名', '표시 닉네임'],
  '原密码（改密必填）': ['原密碼（改密必填）', 'Current password (if changing)', '現在のパスワード（変更時）', '현재 비밀번호 (변경 시)'],
  '新密码（至少8位）': ['新密碼（至少8位）', 'New password (min 8 chars)', '新パスワード（8文字以上）', '새 비밀번호 (8자 이상)'],
  '保存账号修改': ['儲存帳號修改', 'Save Account Changes', 'アカウント変更を保存', '계정 변경 저장'],
  '账号信息已更新': ['帳號資訊已更新', 'Account updated', 'アカウント情報を更新しました', '계정 정보가 업데이트되었습니다'],
  '更新失败': ['更新失敗', 'Update failed', '更新に失敗しました', '업데이트 실패'],
  '永久注销账号并清空云端数据': ['永久註銷帳號並清空雲端資料', 'Permanently delete account & cloud data', 'アカウントとクラウドデータを永久削除', '계정 및 클라우드 데이터 영구 삭제'],
  '请输入登录密码确认永久注销': ['請輸入登入密碼確認永久註銷', 'Enter password to confirm permanent deletion', '確認のためログインパスワードを入力', '영구 삭제 확인을 위해 비밀번호 입력'],
  '确认永久注销': ['確認永久註銷', 'Delete Permanently', '永久削除を確定', '영구 삭제 확인'],
  '注销失败': ['註銷失敗', 'Deletion failed', '削除に失敗しました', '삭제 실패'],
  '云端账号与云存储数据已永久清除（本机数据已保留）': [
    '雲端帳號與雲儲存資料已永久清除（本機資料已保留）',
    'Cloud account & cloud data permanently erased (local data kept)',
    'クラウドアカウントとデータを完全削除しました（端末データは保持）',
    '클라우드 계정 및 데이터가 영구 삭제되었습니다 (로컬 데이터 유지)',
  ],
  '服务与合规条款': ['服務與合規條款', 'Legal & Compliance', '規約・プライバシー', '약관 및 개인정보'],
  '《用户协议》': ['《用戶協議》', 'Terms of Service', '利用規約', '이용약관'],
  '《隐私政策》': ['《隱私政策》', 'Privacy Policy', 'プライバシーポリシー', '개인정보 처리방침'],
  '登录预流云同步': ['登入預流雲同步', 'Sign In to Yuliu Cloud', 'Yuliu クラウドにログイン', 'Yuliu 클라우드 로그인'],
  '注册预流账号': ['註冊預流帳號', 'Create Yuliu Account', 'Yuliu アカウント登録', 'Yuliu 계정 만들기'],
  '跨设备云存储 · 多端新增账本自动无损合并': [
    '跨裝置雲端儲存 · 多端新增帳本自動無損合併',
    'Cross-device cloud storage · Lossless multi-device merge',
    '複数端末クラウド保存 · 新規帳簿も自動で無損失統合',
    '멀티기기 클라우드 저장 · 새 로컬 장부 자동 무손실 병합',
  ],
  '登录后将自动拉取你云端保存的全部账本，随时随地无缝继续推演。': [
    '登入後將自動拉取你雲端儲存的全部帳本，隨時隨地無縫繼續推演。',
    'All your cloud-saved ledgers will pull down automatically upon sign-in so you can continue seamlessly.',
    'ログインするとクラウドに保存されたすべての帳簿が自動で読み込まれます。',
    '로그인하면 클라우드에 저장된 모든 장부를 자동으로 불러옵니다.',
  ],
  '昵称（选填）': ['暱稱（選填）', 'Display Name (Optional)', '表示名（任意）', '닉네임 (선택)'],
  '例如：阿明': ['例如：阿明', 'e.g. Alex', '例：たろう', '예: 민수'],
  '电子邮箱': ['電子信箱', 'Email Address', 'メールアドレス', '이메일 주소'],
  '密码': ['密碼', 'Password', 'パスワード', '비밀번호'],
  '至少 8 位字符': ['至少 8 位字元', 'At least 8 characters', '8文字以上', '8자 이상 입력'],
  '确认密码': ['確認密碼', 'Confirm Password', 'パスワード確認', '비밀번호 확인'],
  '请再次输入密码': ['請再次輸入密碼', 'Re-enter your password', 'パスワードを再入力', '비밀번호를 다시 입력'],
  '我已阅读并同意': ['我已閱讀並同意', 'I have read and agree to', '以下に同意します：', '다음을 읽고 동의합니다:'],
  '和': ['和', 'and', 'および', '및'],
  '登录即表示你已知悉并同意': ['登入即表示你已知悉並同意', 'By signing in, you agree to', 'ログインすることで以下に同意したものとみなされます：', '로그인 시 다음에 동의한 것으로 간주됩니다:'],
  '正在验证并同步云端...': ['正在驗證並同步雲端...', 'Verifying & syncing cloud...', '認証およびクラウド同期中...', '인증 및 클라우드 동기화 중...'],
  '登录并合并云端账本': ['登入並合併雲端帳本', 'Sign In & Merge Ledgers', 'ログインして帳簿を統合', '로그인 및 클라우드 장부 병합'],
  '注册并开启云存储': ['註冊並開啟雲端儲存', 'Register & Enable Cloud Sync', '登録してクラウド同期を開始', '가입 및 클라우드 저장 시작'],
  '请输入有效的电子邮箱地址': ['請輸入有效的電子信箱地址', 'Please enter a valid email address', '有効なメールアドレスを入力してください', '유효한 이메일 주소를 입력해 주세요'],
  '密码长度需为 8 至 128 位': ['密碼長度需為 8 至 128 位', 'Password must be 8–128 characters', 'パスワードは8〜128文字で入力してください', '비밀번호는 8~128자여야 합니다'],
  '两次输入的密码不一致': ['兩次輸入的密碼不一致', 'Passwords do not match', 'パスワードが一致しません', '비밀번호가 일치하지 않습니다'],
  '请先阅读并勾选同意《用户协议》和《隐私政策》': [
    '請先閱讀並勾選同意《用戶協議》和《隱私政策》',
    'Please read and accept the Terms of Service and Privacy Policy',
    '利用規約とプライバシーポリシーに同意してください',
    '이용약관 및 개인정보 처리방침에 먼저 동의해 주세요',
  ],
  '该邮箱已注册，请直接登录': ['該信箱已註冊，請直接登入', 'This email is already registered — please sign in', 'このメールは登録済みです。ログインしてください', '이미 가입된 이메일입니다. 로그인해 주세요'],
  '邮箱或密码不正确': ['信箱或密碼不正確', 'Incorrect email or password', 'メールアドレスまたはパスワードが正しくありません', '이메일 또는 비밀번호가 올바르지 않습니다'],
  '当前密码不正确': ['目前密碼不正確', 'Current password is incorrect', '現在のパスワードが正しくありません', '현재 비밀번호가 올바르지 않습니다'],
  '操作过于频繁，请稍后再试': ['操作過於頻繁，請稍後再試', 'Too many requests — please try again shortly', 'リクエストが多すぎます。しばらくしてから再試行してください', '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요'],
  '登录状态已失效，请重新登录': ['登入狀態已失效，請重新登入', 'Session expired — please sign in again', 'セッションが期限切れです。再ログインしてください', '로그인 세션이 만료되었습니다. 다시 로그인해 주세요'],
  '云服务请求失败，请稍后重试': ['雲端服務請求失敗，請稍後重試', 'Cloud request failed — please try again', 'クラウド通信に失敗しました。再試行してください', '클라우드 요청 실패. 잠시 후 다시 시도해 주세요'],
  '无法连接云端服务，当前已安全保存在本机': [
    '無法連接雲端服務，目前已安全儲存在本機',
    'Cloud unreachable — safely saved locally on this device',
    'クラウドに接続できません（端末ローカルに安全保存済）',
    '클라우드에 연결할 수 없습니다 (기기에 안전하게 저장됨)',
  ],
  '操作失败，请稍后再试': ['操作失敗，請稍後再試', 'Action failed — please try again', '処理に失敗しました。再試行してください', '작업 실패. 다시 시도해 주세요'],
  '同步合并副本': ['同步合併副本', 'Sync Copy', '同期マージコピー', '동기화 병합 사본'],
  '已登录云端账号': ['已登入雲端帳號', 'Signed in to cloud account', 'クラウドアカウントにログインしました', '클라우드 계정에 로그인되었습니다'],
  '解剖': ['解剖', 'Details', '詳細', '상세'],
  '含意外': ['含意外', 'w/ Buffer', '予備込', '예비포함'],
  '含缓冲': ['含緩衝', 'w/ Pool', '資産込', '풀포함'],
  '再点或点此查看解剖': ['再點或點此查看解剖', 'Tap again or here for details', '再タップまたはここを押して詳細', '다시 탭하거나 여기를 눌러 상세'],
  '收起明细': ['收起明細', 'Collapse months', '内訳を折りたたむ', '상세 접기'],
  '命运签': ['命運籤', 'Fate Card', '運命カード', '운명 카드'],
  '生成命运签海报或 30 秒快测分享': [
    '產生命運籤海報或 30 秒快測分享',
    'Generate Fate Card poster or 30s quiz link',
    '運命カード作成・30秒診断を共有',
    '운명 카드 생성 또는 30초 테스트 공유',
  ],
  '30 秒测测你的财务命运签': [
    '30 秒測測你的財務命運籤',
    '30-Sec Financial Fate Check',
    '30秒で財務運命カード診断',
    '30초 재무 운명 카드 테스트',
  ],
  '5 题出图 · 免建账': [
    '5 題出圖 · 免建帳',
    '5 Qs · Instant Card',
    '5問で即診断・登録不要',
    '5문항 즉시 결과 · 가입 불필요',
  ],
  '按你现在的活法，多久触及现金暗礁、何时资产跃阶、裸辞能撑几天？测完可一键转完整账本': [
    '照你現在的活法，多久觸及現金暗礁、何時資產躍階、裸辭能撐幾天？測完可一鍵轉完整帳本',
    'At your pace, when do you hit a cash reef, cross your next wealth tier, or run out of runway? Convert to a full ledger in 1 click.',
    '今のペースでいつ資金暗礁・資産到達・退職耐久が来るか即計算。結果からそのまま本帳簿へ変換可能。',
    '지금 페이스대로면 언제 현금 암초·자산 도약·퇴사 한계가 올지 즉시 계산. 원클릭으로 정식 장부 변환.',
  ],
  '立即快测': ['立即快測', 'Start Quiz', '今すぐ診断', '지금 테스트'],
  '生成命运签海报 · 晒暗礁/跃阶倒计时': [
    '產生命運籤海報 · 曬暗礁/躍階倒數',
    'Fate Card Poster · Reef & Wealth ETA',
    '運命カード作成 · 暗礁/躍進カウントダウン',
    '운명 카드 생성 · 암초/자산 도약 D-Day',
  ],
  '默认隐藏金额 · 带扫码快测二维码': [
    '預設隱藏金額 · 帶掃碼快測 QR Code',
    'Amounts masked by default · Scannable QR included',
    '金額はデフォルト非表示 · QR診断コード付き',
    '금액 기본 숨김 · QR 코드 포함',
  ],
  '已将命运签转为完整账本，可继续精确规划每一天': [
    '已將命運籤轉為完整帳本，可繼續精確規劃每一天',
    'Converted Fate Quiz into your full ledger — now refine every day',
    '診断結果を本帳簿に変換しました。日次で精密に計画できます',
    '운명 카드를 정식 장부로 변환했습니다. 하루 단위로 정밀 계획해 보세요',
  ],
  '由 30 秒命运签生成账本': [
    '由 30 秒命運籤產生帳本',
    'Created from 30-Sec Fate Quiz',
    '30秒運命診断から作成',
    '30초 운명 테스트로 생성',
  ],
  '我的命运签账本': ['我的命運籤帳本', 'My Fate Plan', 'マイ運命プラン', '나의 운명 플랜'],
  '每月稳定收入': ['每月穩定收入', 'Steady Monthly Income', '毎月の安定収入', '월 정기 수입'],
  '房租与生活固定开支': [
    '房租與生活固定開支',
    'Rent & Fixed Living',
    '家賃・固定生活費',
    '월세 및 고정 생활비',
  ],
  '分期 / 贷款月供': [
    '分期 / 貸款月付',
    'Installment / Loan',
    '分割・ローン返済',
    '할부 · 대출 상환',
  ],
  '每月复利定投': ['每月複利定期定額', 'Monthly Compound DCA', '毎月複利積立', '월 복리 적립투자'],
  '计划大额支出': ['計畫大額支出', 'Planned Major Spend', '予定大口支出', '예정 목돈 지출'],
  '安全备用金': ['安全備用金', 'Safety Reserve', '安全予備費', '안전 비상금'],
  '快测问卷': ['快測問卷', 'Quick Quiz', 'クイック診断', '빠른 테스트'],
  '起算日至首个发薪日过渡期': [
    '起算日至首個發薪日過渡期',
    'Bridge period before first payday',
    '開始日から初回給料日までの移行期間',
    '시작일부터 첫 급여일까지 전환 기간',
  ],
  '手机端也可直接长按上方海报保存到相册': [
    '手機端也可直接長按上方海報儲存至相簿',
    'On mobile, press & hold the poster above to save to Photos',
    'スマホでは上の画像を長押しして写真に保存できます',
    '모바일에서는 위 포스터를 길게 눌러 앨범에 저장할 수 있습니다',
  ],
  '已保存海报': ['已儲存海報', 'Poster Saved', '保存しました', '저장 완료'],
  '退休规划': ['退休規劃', 'Retire Plan', 'リタイア計画', '은퇴 플래너'],
  '早退与退休金规划': [
    '早退與退休金規劃',
    'Early Retirement & Pension',
    '早期リタイア＆年金設計',
    '조기 은퇴 & 연금 플래너',
  ],
  '早退与退休金规划 · 任意岁数与目标反推': [
    '早退與退休金規劃 · 任意歲數與目標反推',
    'Retire at any age · Bridge gap & 4-lever reverse solver',
    '任意年齢リタイア・空白期と4レバー逆算',
    '원하는 나이 은퇴 · 공백기 & 4레버 역산',
  ],
  '任意岁数 · 目标反推': [
    '任意歲數 · 目標反推',
    'Any Age · Reverse Solver',
    '任意年齢・目標逆算',
    '자유 나이 · 목표 역산',
  ],
  '测暗礁倒计时、资产跃阶日与裸辞续航，可一键转完整账本': [
    '測暗礁倒數、資產躍階日與裸辭續航，可一鍵轉完整帳本',
    'Reef countdown, wealth leap ETA & quit-job runway — 1-click ledger import',
    '暗礁日・資産到達・退職耐久を即診断し本帳簿へワンクリック変換',
    '암초 D-Day · 자산 도약 · 퇴사 생존력 측정 후 원클릭 장부 변환',
  ],
  '30–65 岁任意停工 · 算清领养老金空窗期与停工后资产维持': [
    '30–65 歲任意停工 · 算清領退休金空窗期與停工後資產維持',
    'Stop work at 30–65 · Pension bridge gap, survival odds & 4 action levers',
    '30〜65歳いつでも退職試算・年金空白期と資産維持を算出',
    '30~65세 자유 은퇴 · 연금 공백기와 은퇴 후 자산 유지 계산',
  ],
  '命运签海报': ['命運籤海報', 'Fate Card Poster', '運命カード', '운명 카드'],
  '暗礁/跃阶 · 脱敏出图': [
    '暗礁/躍階 · 脫敏出圖',
    'Reef / Leap · Masked PNG',
    '暗礁/躍進・金額非表示',
    '암초/도약 · 금액 숨김',
  ],
  '退休金规划': ['退休金規劃', 'Retirement Plan', 'リタイア計画', '은퇴·연금 설계'],
  '任意岁数 · 空窗与反推': [
    '任意歲數 · 空窗與反推',
    'Any Age · Gap & Solver',
    '任意年齢・空白期逆算',
    '자유 나이 · 공백기 역산',
  ],
  '已写入退休规划': [
    '已寫入退休規劃',
    'Added retirement plan',
    'リタイア計画を追加しました',
    '은퇴 계획이 장부에 반영됨',
  ],
  '账本全局分析': ['帳本全局分析', 'Global Ledger Analysis', '帳簿グローバル分析', '장부 통합 분석'],
  '实时联动当前账本': [
    '即時聯動目前帳本',
    'Live-synced with active ledger',
    '現在の帳簿とリアルタイム連動',
    '현재 장부와 실시간 연동',
  ],
  '实时联动': ['即時聯動', 'Live Sync', '連動中', '실시간'],
  '进入全局分析': ['進入全局分析', 'Open Global Analysis', 'グローバル分析へ', '통합 분석 열기'],
  '← 返回概览': ['← 返回概覽', '← Back to Overview', '← 概要に戻る', '← 개요로 돌아가기'],
  '基于当前账本的真实余额、月收支、分期与定投统一计算，修改任意一条收支后所有分析同步更新': [
    '基於目前帳本的真實餘額、月收支、分期與定投統一計算，修改任意一條收支後所有分析同步更新',
    'Unified calculations driven by your live ledger balances, cashflows, debts & investments — every edit updates all insights instantly.',
    '現在の帳簿の残高・収支・分割・積立から一括算出し、1件変更するだけで全分析が即座に連動更新されます。',
    '현재 장부의 실제 잔고·수지·할부·적립을 통합 계산하며, 항목 하나만 수정해도 모든 분석이 즉시 갱신됩니다.',
  ],
  '退休与终身维持': ['退休與終身維持', 'Retirement & Life', 'リタイア＆生涯維持', '은퇴 및 평생 유지'],
  '斩杀线与压力测试': ['斬殺線與壓力測試', 'Kill-Line & Stress', '限界ライン＆負荷検証', '한계선 및 스트레스'],
  '能花吗与决策沙盘': ['能花嗎與決策沙盤', 'Spend Check & Sandbox', '支出判定＆意思決定', '지출 판단 및 시나리오'],
  '现实校准与命运签': ['現實校準與命運籤', 'Check-In & Fate Card', '現実較正＆運命カード', '현실 보정 및 운명 카드'],
  '斩杀线防线': ['斬殺線防線', 'Kill-Line Guard', '資金限界ライン', '현금 한계선'],
  '已触及预警': ['已觸及預警', 'Alert Triggered', '警戒到達', '경고 도달'],
  '抗压韧性与续航': ['抗壓韌性與續航', 'Resilience & Runway', '耐性＆退職耐久', '회복력 및 생존력'],
  '校准与脱敏晒图': ['校準與脫敏曬圖', 'Check-In & Share', '較正＆カード共有', '보정 및 카드 공유'],
  '命运签 / 校准': ['命運籤 / 校準', 'Fate Card / Check-In', '運命カード / 較正', '운명 카드 / 보정'],
  '决策与命运签': ['決策與命運籤', 'Decisions & Share', '意思決定＆共有', '결정 및 공유'],
  '能花吗 · 沙盘 · 晒图': [
    '能花嗎 · 沙盤 · 曬圖',
    'Spend · Sandbox · Share',
    '支出判定・比較・共有',
    '지출·시나리오·공유',
  ],
  '平行宇宙对比 · 现实校准与海报': [
    '平行宇宙對比 · 現實校準與海報',
    'Parallel-universe sims · Check-in & posters',
    '並行世界比較・現実較正・ポスター',
    '평행우주 비교 · 현실 보정 · 포스터',
  ],
  '退休与终局': ['退休與終局', 'Retirement', 'リタイア設計', '은퇴·연금'],
  '斩杀线与压测': ['斬殺線與壓測', 'Risk & Stress', '限界・負荷検証', '위험·압력'],
  '能花吗 · 沙盘': ['能花嗎 · 沙盤', 'Spend & Sim', '支出・比較', '지출·결정'],
  '校准 · 命运签': ['校準 · 命運籤', 'Check-In & Card', '較正・カード', '보정·카드'],
  '一句话记': ['一句話記', 'Quick Add', '一言入力', '한줄입력'],
  '续航 / 评级': ['續航 / 評級', 'Runway / Grade', '耐久 / ランク', '생존 / 등급'],
  '触及预警': ['觸及預警', 'Alert', '警戒', '경고'],
  '斩杀线防御与流动性缓冲池': [
    '斬殺線防禦與流動性緩衝池',
    'Kill-Line Defense & Liquidity Pool',
    '限界ライン防衛＆流動性プール',
    '한계선 방어 및 유동성 풀',
  ],
  '联立公积金、自有变现缓冲、理想融资反推与真实授信精算': [
    '聯立公積金、自有變現緩衝、理想融資反推與真實授信精算',
    'Combines housing fund, liquid assets, ideal credit sizing & real loan offers',
    '住宅積立・換金資産・融資逆算を統合シミュレーション',
    '주택기금·유동자산·최적 대출 역산 및 실대출 정밀 계산',
  ],
  '进入斩杀线与解危缓冲配置': [
    '進入斬殺線與解危緩衝配置',
    'Configure Kill-Line & Rescue Pool',
    '限界ラインと防衛プールを設定',
    '한계선 및 비상 버퍼 설정 열기',
  ],
  '蒙特卡洛 500 次波动 & 黑天鹅体检': [
    '蒙特卡洛 500 次波動 & 黑天鵝體檢',
    '500-Run Monte Carlo & Black-Swan Checkup',
    '500回モンテカルロ＆ブラックスワン診断',
    '500회 몬테카를로 & 블랙스완 진단',
  ],
  '模拟牛熊随机波动、失业生存跑道与大额医疗突发承压': [
    '模擬牛熊隨機波動、失業生存跑道與大額醫療突發承壓',
    'Simulates random market cycles, job-loss runway & sudden shock stress',
    '相場変動・失業耐久・突発支出への耐性を一括テスト',
    '시장 변동성·실직 생존 기간·돌발 지출 내성 테스트',
  ],
  '综合韧性评级': ['綜合韌性評級', 'Resilience Grade', '総合耐性ランク', '종합 회복력 등급'],
  '零收入体面续航': ['零收入體面續航', 'Zero-Income Runway', '無収入サバイバル', '무수입 생존 기간'],
  '展开 500 次随机波动全景体检': [
    '展開 500 次隨機波動全景體檢',
    'Open Full 500-Run Stress Checkup',
    '500回ランダム変動の詳細診断を開く',
    '500회 변동성 상세 진단 열기',
  ],
  '这笔钱能花吗？单笔消费安全反推': [
    '這筆錢能花嗎？單筆消費安全反推',
    'Can I Afford This? Single-Spend Safety Check',
    'この出費は安全？単発支出の限界逆算',
    '이 돈 써도 될까? 단건 지출 안전 역산',
  ],
  '输入预期日期与金额，3 秒算出是否会击穿安全垫、最大安全上限以及最早安全购买日期': [
    '輸入預期日期與金額，3 秒算出是否會擊穿安全墊、最大安全上限以及最早安全購買日期',
    'Enter date & amount to compute breach risk, max safe cap & earliest safe buy date in seconds.',
    '日付と金額から予備線割れリスク・最大安全額・最短購入日を即算出。',
    '날짜와 금액을 입력하면 위험 여부·최대 안전 한도·최단 안전 시점을 즉시 계산합니다.',
  ],
  '立即测一笔支出': ['立即測一筆支出', 'Test a Spend Now', '支出を今すぐ判定', '지출 즉시 테스트'],
  '人生重大决策沙盘（平行宇宙对比）': [
    '人生重大決策沙盤（平行宇宙對比）',
    'Major Life Decision Sandbox (Parallel Universes)',
    '人生の重大決断サンドボックス（並行比較）',
    '인생 주요 결정 샌드박스 (평행우주 비교)',
  ],
  '不改动当前真实账本，直接对比重大决策对未来现金流与净资产的影响': [
    '不改動目前真實帳本，直接對比重大決策對未來現金流與淨資產的影響',
    'Compare major life choices against your baseline without touching your real ledger.',
    '本帳簿を変更せず、重大決断が将来の資金と純資産に与える影響を比較します。',
    '실제 장부를 건드리지 않고 주요 결정이 미래 현금흐름과 순자산에 미치는 영향을 비교합니다.',
  ],
  '打开沙盘推演': ['打開沙盤推演', 'Launch Sandbox', 'サンドボックスを開く', '샌드박스 열기'],
  '脱敏命运签 & 分享海报': [
    '脫敏命運籤 & 分享海報',
    'Masked Fate Cards & Share Posters',
    '金額非表示の運命カード＆共有ポスター',
    '금액 숨김 운명 카드 & 공유 포스터',
  ],
  '默认隐藏真实金额，只展示暗礁倒计时、跃阶日期、裸辞续航与回流二维码': [
    '預設隱藏真實金額，只展示暗礁倒數、躍階日期、裸辭續航與回流 QR Code',
    'Masks exact balances by default — shares reef countdowns, milestones, runway & scannable QR.',
    '金額を非表示にしたまま暗礁日・目標到達・退職耐久・QRコードを共有できます。',
    '실제 금액을 숨기고 암초 D-Day·목표 시점·퇴사 생존력·QR 코드만 안전하게 공유합니다.',
  ],
  '生成现金流命运签': ['產生現金流命運籤', 'Cashflow Fate Card', '資金運命カード作成', '현금흐름 운명 카드'],
  '开始现实校准': ['開始現實校準', 'Start Reality Check-In', '現実較正を開始', '현실 보정 시작'],
  '暂未记录校准，点下方 1 分钟完成首次核对': [
    '暫未記錄校準，點下方 1 分鐘完成首次核對',
    'No check-ins yet — log today’s real cash in 1 minute to track drift.',
    'まだ較正履歴がありません。1分で初回チェックを完了できます。',
    '아직 보정 기록이 없습니다. 1분 만에 첫 잔고 점검을 시작해 보세요.',
  ],
  '公积金与缓冲': ['公積金與緩衝', 'Housing Fund & Buffers', '住宅積立・予備資金', '주택기금·버퍼'],
  '500次压测': ['500次壓測', '500-Run Stress', '500回負荷検証', '500회 스트레스'],
  '零收入跑道': ['零收入跑道', 'Zero-Income Runway', '無収入耐久', '무수입 생존력'],
  '零金额脱敏海报': ['零金額脫敏海報', 'Masked Posters', '金額非表示ポスター', '금액 숨김 포스터'],
  '现实核对': ['現實核對', 'Reality Check-In', '現実残高照合', '현실 잔액 점검'],
  '上次校准': ['上次校準', 'Last Check-In', '前回較正', '최근 보정'],
  '脱敏海报分享': ['脫敏海報分享', 'Masked Poster Share', '金額非表示シェア', '금액 숨김 공유'],
  '首付 + 分期对比': ['頭期款 + 分期對比', 'Down Payment + Loan', '頭金＋分割比較', '계약금 + 할부 비교'],
  '空窗期现金韧性': ['空窗期現金韌性', 'Gap-Period Resilience', '無収入期の耐性', '공백기 현금 내구성'],
  '闲钱最优配置 PK': ['閒錢最優配置 PK', 'Optimal Surplus Split', '余剰資金の最適配分', '여유자금 최적 배분'],
  '家庭新增开支曲线': ['家庭新增開支曲線', 'Family Expense Curve', '家族増加の支出推移', '가족 추가 지출 곡선'],
  '突发黑天鹅': ['突發黑天鵝', 'Black Swan Shock', '突発ショック', '돌발 블랙스완'],
  '大额支出 + 回撤': ['大額支出 + 回撤', 'Shock + Drawdown', '大口出費＋下落', '대형 지출 + 하락'],
  '财务体检海报': ['財務體檢海報', 'Checkup Poster', '財務診断ポスター', '재무 검진 포스터'],
  '每月 1 分钟现实校准': ['每月 1 分鐘現實校準', '1-Min Monthly Check-In', '月1分の現実較正', '월 1분 현실 보정'],
  '当前个人斩杀线': ['目前個人斬殺線', 'Personal Kill-Line', '現在の資金限界線', '현재 개인 한계선'],
  '全程最低水位': ['全程最低水位', 'Lowest Projected Cash', '期間中の最低残高', '전 기간 최저 잔액'],
  '填入今天真实账户余额，立即看见预期偏差及对未来目标的蝴蝶效应': [
    '填入今天真實帳戶餘額，立即看見預期偏差及對未來目標的蝴蝶效應',
    'Enter today’s real cash balance to see drift & its butterfly effect on future goals.',
    '今日の実際の現金残高を入力すると、計画差と将来目標への波及効果が分かります。',
    '오늘 실제 계좌 잔액을 입력하면 예상과의 차이 및 미래 목표에 대한 나비효과를 바로 확인합니다.',
  ],
  '资产归属（自动联动主图曲线）': [
    '資產歸屬（自動聯動主圖曲線）',
    'Asset Category (Auto-Linked to Chart)',
    '資産区分（グラフに自動連動）',
    '자산 분류 (메인 차트 자동 연동)',
  ],
  '资产归属（自动联动曲线）': [
    '資產歸屬（自動聯動曲線）',
    'Asset Category (Auto-Linked)',
    '資産区分（自動連動）',
    '자산 분류 (자동 연동)',
  ],
  '普通定投': ['普通定投', 'General DCA', '一般積立', '일반 적립'],
  '养老保险': ['養老保險', 'Pension', '年金・老後', '연금·노후'],
  '公积金储备': ['公積金儲備', 'Housing Fund', '住宅積立', '주택기금'],
  '已归入养老账户：主图「养老金」曲线与可安全停工维持点将自动实时联动': [
    '已歸入養老帳戶：主圖「養老金」曲線與可安全停工維持點將自動即時聯動',
    'Linked to Pension: updates the main Pension curve & safe stop-work milestone live.',
    '年金区分に連携済：メイングラフの年金推移と安全リタイア節目を自動更新します。',
    '연금 계좌 연동됨: 메인 차트의 연금 곡선과 안전 은퇴 시점이 실시간 반영됩니다.',
  ],
  '已归入公积金储备：可在主图与风险防线中单独追踪累积余额': [
    '已歸入公積金儲備：可在主圖與風險防線中單獨追蹤累積餘額',
    'Linked to Housing Fund: tracked separately across charts & liquidity defenses.',
    '住宅積立に連携済：グラフや防衛ラインで残高を個別追跡できます。',
    '주택기금으로 분류됨: 차트와 유동성 방어선에서 별도 추적됩니다.',
  ],
  '提前结清省息测算（当前条目）': [
    '提前結清省息測算（目前項目）',
    'Early Payoff Savings (This Loan)',
    '繰上完済の利息節約（この項目）',
    '중도완납 이자 절감 (현재 항목)',
  ],
  '金额变动敏感度影响（当前条目）': [
    '金額變動敏感度影響（目前項目）',
    'Amount Sensitivity Impact (This Entry)',
    '金額変動の感度テスト（この項目）',
    '금액 변동 민감도 영향 (현재 항목)',
  ],
  '展开测算': ['展開測算', 'Analyze', '試算を開く', '시산 펼치기'],
  '收起': ['收起', 'Hide', '閉じる', '접기'],
  '测试结清月份': ['測試結清月份', 'Payoff Month', '完済テスト月', '완납 테스트 월'],
  '一次性结清金额': ['一次性結清金額', 'Lump-Sum Payoff', '一括完済額', '일시 완납 금액'],
  '该月份无剩余未还本金': [
    '該月份無剩餘未還本金',
    'No remaining principal in this month',
    'この月に残元本はありません',
    '해당 월에 남은 원금이 없습니다',
  ],
  '当前条目暂无金额敏感度曲线': [
    '目前項目暫無金額敏感度曲線',
    'No sensitivity range available for this entry',
    'この項目の感度データはありません',
    '이 항목의 민감도 곡선이 없습니다',
  ],
  '一句话快记 / CSV': ['一句話快記 / CSV', 'Quick NLP / CSV', '一言入力 / CSV', '한줄입력 / CSV'],
  '如：职工社保养老 / 个人养老金': [
    '如：職工社保養老 / 個人養老金',
    'e.g. Public Pension / Personal IRA / 401(k)',
    '例：厚生年金 / iDeCo 個人年金',
    '예: 국민연금 / 개인연금저축 / IRP',
  ],
  '如：住房公积金账户': [
    '如：住房公積金帳戶',
    'e.g. Housing Provident Fund',
    '例：財形住宅貯蓄・住宅積立',
    '예: 주택청약·주택기금 계좌',
  ],
  '核对今日余额': ['核對今日餘額', 'Check-In Balance', '今日の残高を照合', '오늘 잔액 보정'],
  '走势': ['走勢', 'Chart', '推移', '추이'],
  '晒图': ['曬圖', 'Share Card', 'シェア画像', '카드 공유'],
  '养老金': ['養老金', 'Pension', '年金', '연금'],
  '抗压波动': ['抗壓波動', 'Stress Band', '変動帯', '변동성 대역'],
  '抗压': ['抗壓', 'Stress', '耐性', '압력'],
  '养老金线': ['養老金線', 'Pension Line', '年金ライン', '연금선'],
  '自动节点': ['自動節點', 'Milestones', '自動節目', '자동 시점'],
  '暗礁解危': ['暗礁解危', 'Rescue Buffers', '危機回避策', '위기 방어'],
  '调整岁数与社保反推': [
    '調整歲數與社保反推',
    'Tune Ages & Reverse Solver',
    '年齢・年金条件を調整',
    '연령·연금 조건 조정',
  ],
  '调整参数': ['調整參數', 'Tune', '条件調整', '조건 조정'],
  '假设花一笔': ['假設花一筆', 'What-If Spend', 'もし出費したら', '가정 지출'],
  '输入金额叠加虚线': [
    '輸入金額疊加虛線',
    'Amount to preview line',
    '金額で破線比較',
    '금액 입력 시 점선 비교',
  ],
  '输入金额实时叠虚线': [
    '輸入金額即時疊虛線',
    'Enter amount to preview',
    '金額を入力して比較',
    '금액 입력 후 즉시 비교',
  ],
  '记入账本': ['記入帳本', 'Add to Ledger', '帳簿に記録', '장부에 기록'],
  '分期/刷卡反推': ['分期/刷卡反推', 'Card / Split Check', '分割・カード判定', '할부·카드 역산'],
  '买车/裸辞沙盘': ['買車/裸辭沙盤', 'Car / Gap Sandbox', '購入・休職比較', '차량·퇴사 시나리오'],
  '防线缓冲': ['防線緩衝', 'Safety Pool', '防衛プール', '방어 버퍼'],
  '假设方案余额': ['假設方案餘額', 'What-If Balance', '仮定後の残高', '가정 시 잔액'],
  '养老金账户余额': ['養老金帳戶餘額', 'Pension Account', '年金口座残高', '연금 계좌 잔액'],
  '养老金账户': ['養老金帳戶', 'Pension Account', '年金口座', '연금 계좌'],
  '剩余净资产 (今日现值)': [
    '剩餘淨資產 (今日現值)',
    'Remaining Assets (Today $)',
    '残余純資産（現在価値）',
    '잔여 순자산 (오늘 가치)',
  ],
  '月领养老金 (今日现值)': [
    '月領養老金 (今日現值)',
    'Monthly Pension (Today $)',
    '月額年金（現在価値）',
    '월 연금 (오늘 가치)',
  ],
  '未到领龄': ['未到領齡', 'Not Yet Claimable', '受給開始前', '수령 연령 전'],
  '积累期': ['積累期', 'Accumulating', '積立期', '적립기'],
  '空窗桥接期': ['空窗橋接期', 'Bridge Gap', '年金前の橋渡し期', '연금 공백기'],
  '养老金领取期': ['養老金領取期', 'Pension Phase', '年金受給期', '연금 수령기'],
  '核对今日真实余额（1 分钟现实校准）': [
    '核對今日真實餘額（1 分鐘現實校準）',
    'Verify Today’s Real Cash (1-Min Check-In)',
    '今日の実際残高を照合（1分較正）',
    '오늘 실제 잔액 확인 (1분 현실 보정)',
  ],
  '全程守住备用金底线': [
    '全程守住備用金底線',
    'Stays above emergency reserve throughout',
    '全期間で予備費ラインを維持',
    '전 기간 비상금 기준선 유지',
  ],
  '临时试算支出': ['臨時試算支出', 'What-If Spend', '仮定支出', '가정 지출'],
  '波动区间 (P10–P90)': [
    '波動區間 (P10–P90)',
    'Volatility Band (P10–P90)',
    '変動幅 (P10–P90)',
    '변동성 구간 (P10–P90)',
  ],
  '年终奖 / 多薪奖金': [
    '年終獎 / 多薪獎金',
    'Year-End / Multi-Month Bonus',
    '年末賞与・ボーナス',
    '연말 상여금 / 보너스',
  ],
  '房租 / 物业 / 房贷杂费': [
    '房租 / 物業 / 房貸雜費',
    'Rent / HOA / Housing',
    '家賃・管理費・住居費',
    '월세 / 관리비 / 주거비',
  ],
  '日常消费 / 餐饮生活费': [
    '日常消費 / 餐飲生活費',
    'Daily Living / Dining / Groceries',
    '食費・日用品・生活費',
    '식비 / 일상 생활비',
  ],
  '交通 / 通勤 / 养车': [
    '交通 / 通勤 / 養車',
    'Commute / Transit / Auto',
    '交通費・通勤・車両費',
    '교통비 / 통근 / 차량 유지',
  ],
  '订阅 / 通信 / 其他固定': [
    '訂閱 / 通信 / 其他固定',
    'Subscriptions / Bills / Other',
    '通信・サブスク・その他固定費',
    '구독 / 통신 / 기타 고정비',
  ],
  '大额账单 / 保险 / 体检': [
    '大額帳單 / 保險 / 體檢',
    'Bills / Insurance / Health',
    '大型請求・保険・健診',
    '대형 청구서 / 보험 / 검진',
  ],
  '旅游 / 出行 / 交通': [
    '旅遊 / 出行 / 交通',
    'Travel / Trips / Transit',
    '旅行・レジャー・移動',
    '여행 / 이동 / 교통',
  ],
  '人情 / 红包 / 礼金': [
    '人情 / 紅包 / 禮金',
    'Gifts / Holidays / Family',
    '慶弔・贈答・お年玉',
    '경조사 / 선물 / 용돈',
  ],
  '购物 / 教育 / 其他计划': [
    '購物 / 教育 / 其他計畫',
    'Shopping / Education / Other',
    '買い物・教育・その他予定',
    '쇼핑 / 교육 / 기타 계획',
  ],
  '出行': ['出行', 'Travel', '旅行', '여행'],
  '人情': ['人情', 'Gifts', '贈答', '선물'],
  '计划': ['計畫', 'Plan', '予定', '계획'],
  '支出分类': ['支出分類', 'Expense Category', '支出カテゴリ', '지출 분류'],
  '剩余总待还估算': ['剩餘總待還估算', 'Est. Remaining Total', '残返済総額（目安）', '잔여 총 상환 예상'],
  '机构 / 信用卡（选填）': ['機構 / 信用卡（選填）', 'Bank / Card (Opt.)', '金融機関・カード（任意）', '은행 / 카드사 (선택)'],
  '如：招行信用卡 / 房贷 / 花呗': [
    '如：銀行信用卡 / 房貸 / 分期',
    'e.g. Chase / Mortgage / Apple Card',
    '例：楽天カード / 住宅ローン',
    '예: 신한카드 / 주담대 / 할부',
  ],
  '如：招行 / 花呗 / 房贷': [
    '如：信用卡 / 房貸 / 車貸',
    'e.g. Card / Mortgage / Auto Loan',
    '例：カード / ローン',
    '예: 카드 / 주담대 / 대출',
  ],
  '0 表示免息': ['0 表示免息', '0 = Interest-Free', '0 で無利息', '0 입력 시 무이자'],
  '0 表示免息，如 4.5': [
    '0 表示免息，如 4.5',
    '0 = 0% APR, e.g. 4.5',
    '0 で無利息（例：4.5）',
    '0 = 무이자, 예: 4.5',
  ],
  '预计总利息参考': ['預計總利息參考', 'Est. Total Interest', '総利息の目安', '예상 총 이자 참고'],
  '每月还款日': ['每月還款日', 'Payment Day', '毎月返済日', '매월 상환일'],
  '银行固定月供覆写（选填 · 若按固定月供/费率报价可直接填此项）': [
    '銀行固定月供覆寫（選填 · 若按固定月供/費率報價可直接填此項）',
    'Fixed Monthly Payment Override (Opt. — overrides APR)',
    '固定返済額の上書き（任意・定額提示がある場合）',
    '고정 월납 직접 입력 (선택 · APR 계산 대신 적용)',
  ],
  '留空则按上方 APR 自动计算': [
    '留空則按上方 APR 自動計算',
    'Leave blank to compute from APR above',
    '空欄なら上の APR から自動計算',
    '비워두면 위 APR로 자동 계산',
  ],
  '进阶规划（免息期 / 计划提前结清 / 违约金）': [
    '進階規劃（免息期 / 計畫提前結清 / 違約金）',
    'Advanced (Grace / Early Payoff / Penalty)',
    '詳細設定（無利息・繰上完済・手数料）',
    '고급 설정 (무이자 / 중도완납 / 수수료)',
  ],
  '提前结清违约金 (%)': ['提前結清違約金 (%)', 'Early Payoff Penalty (%)', '繰上完済手数料 (%)', '중도상환 수수료 (%)'],
  '可退/报销': ['可退/報銷', 'Refundable', '返金/精算可', '환급/정산 가능'],
  '手动月供覆写（选填）': ['手動月供覆寫（選填）', 'Fixed Payment (Opt.)', '固定月額上書（任意）', '월납 직접입력 (선택)'],
  '留空按 APR 算': ['留空按 APR 算', 'Auto from APR', '空欄はAPR計算', '비우면 APR 계산'],
  '预计月供': ['預計月供', 'Est. Monthly Payment', '月額返済の目安', '예상 월 상환액'],
  '进阶规划（免息期 / 提前结清 / 违约金 · 可选）': [
    '進階規劃（免息期 / 提前結清 / 違約金 · 可選）',
    'Advanced (Grace / Early Payoff / Penalty · Opt.)',
    '詳細設定（無利息・繰上完済・手数料・任意）',
    '고급 설정 (무이자 / 중도완납 / 수수료 · 선택)',
  ],
  '进阶规划（分阶段调薪 / 起止月 · 可选）': [
    '進階規劃（分階段調薪 / 起止月 · 可選）',
    'Advanced (Stages / Active Months · Opt.)',
    '詳細設定（段階昇給・有効期間・任意）',
    '고급 설정 (단계 변동 / 기간 · 선택)',
  ],
  '进阶规划（阶段调价 / 通胀联动 / 起止月 · 可选）': [
    '進階規劃（階段調價 / 通膨聯動 / 起止月 · 可選）',
    'Advanced (Stages / Inflation / Months · Opt.)',
    '詳細設定（段階変動・インフレ・期間・任意）',
    '고급 설정 (단계 변동 / 물가 / 기간 · 선택)',
  ],
  '含起止月': ['含起止月', 'Date Range', '期間指定', '기간 지정'],
  '月均收入': ['月均收入', 'Avg Monthly Income', '月平均収入', '월평균 수입'],
  '月固定与还债': ['月固定與還債', 'Fixed & Debt / Mo', '固定費・返済/月', '월 고정·상환'],
  '月定投储备': ['月定投儲備', 'Invest & Pension / Mo', '積立・年金/月', '월 적립·연금'],
  '月均净留存': ['月均淨留存', 'Net Monthly Surplus', '月平均純余剰', '월평균 순여유'],
  '收入来源': ['收入來源', 'Income Sources', '収入源', '수입원'],
  '固定开支与负债': ['固定開支與負債', 'Fixed Expenses & Debt', '固定費・ローン返済', '고정 지출 및 부채'],
  '单笔大额计划': ['單筆大額計畫', 'One-Off & Major Plans', '単発・大型予定', '단건 대형 계획'],
  '投资与长期储备': ['投資與長期儲備', 'Investments & Reserves', '投資・年金・積立', '투자 및 장기 적립'],
  '添加收入': ['新增收入', 'Add Income', '収入を追加', '수입 추가'],
  '固定开支': ['固定開支', 'Fixed', '固定費', '고정지출'],
  '定投 / 养老': ['定投 / 養老', 'DCA / Pension', '積立・年金', '적립·연금'],
  '固定月供': ['固定月供', 'Fixed Payment', '固定返済額', '고정 월납'],
  '费率计息': ['費率計息', 'Rate Quoted', '料率計算', '요율 계산'],
  '0% 免息': ['0% 免息', '0% APR', '無利息 0%', '무이자 0%'],
  '转为 APR 计息': ['轉為 APR 計息', 'Convert to APR', 'APR計算へ変換', 'APR로 전환'],
  '计息依据：0% 免息分摊': [
    '計息依據：0% 免息分攤',
    'Basis: 0% Interest-Free Split',
    '算出根拠：無利息 0% 均等割',
    '산출 기준: 0% 무이자 분할',
  ],
  '月度波动范围（选填）': [
    '月度波動範圍（選填）',
    'Monthly Fluctuation Range (Opt.)',
    '月次変動幅（任意）',
    '월별 변동 범위 (선택)',
  ],
  '固定无波动': ['固定無波動', 'Fixed (0%)', '固定（変動なし）', '고정 (변동 없음)'],
  '或自定义最低额': ['或自訂最低額', 'Or Custom Min', 'または下限額', '또는 최소 금액'],
  '自定义最高额': ['自訂最高額', 'Custom Max', '上限額', '최대 금액'],
  '最低': ['最低', 'Min', '下限', '최소'],
  '最高': ['最高', 'Max', '上限', '최대'],
  '工资绩效/提成或浮动开支可设区间，自动接入主图「抗压」波动模拟': [
    '薪資績效/抽成或浮動開支可設區間，自動接入主圖「抗壓」波動模擬',
    'Set a range for variable pay or spending — feeds directly into the chart’s Stress volatility band.',
    '歩合給や変動費の幅を設定すると、メイングラフの「耐性」変動帯に自動反映されます。',
    '성과급·변동 지출 범위를 설정하면 메인 차트의 스트레스 변동성 대역에 자동 반영됩니다.',
  ],
  '本月日常预算': ['本月日常預算', 'Monthly Daily Budget', '今月の日常予算', '이번 달 일상 예산'],
  '未设生活费预算 · 记账直接计入流水': [
    '未設生活費預算 · 記帳直接計入流水',
    'No living budget set — logs deduct directly from cashflow',
    '生活費予算なし・記録はそのまま収支に反映',
    '생활비 예산 미설정 · 기록 즉시 현금흐름에 반영',
  ],
  '自定义本月日常预算上限': [
    '自訂本月日常預算上限',
    'Customize monthly daily budget cap',
    '今月の日常予算上限をカスタマイズ',
    '이번 달 일상 예산 한도 설정',
  ],
  '恢复按账本生活费': [
    '恢復按帳本生活費',
    'Reset to Ledger Living Budget',
    '帳簿の生活費予算に戻す',
    '장부 생활비 예산으로 복원',
  ],
  '记一笔花销，如：午饭 38 或 25': [
    '記一筆花銷，如：午飯 38 或 25',
    'Quick log, e.g. Lunch 18 or 25',
    'クイック記録（例：ランチ 1200）',
    '간편 기록 (예: 점심 12000)',
  ],
  '消费日期': ['消費日期', 'Spend Date', '支出日', '지출 날짜'],
  '记消费': ['記消費', 'Log Spend', '支出を記録', '지출 기록'],
  '预算内不重复扣减未来余额；超出预算时自动计入现金流曲线': [
    '預算內不重複扣減未來餘額；超出預算時自動計入現金流曲線',
    'In-budget logs never double-count; overspend spills automatically into your forecast curve.',
    '予算内なら二重計上せず、超過分のみ将来の残高グラフへ自動反映されます。',
    '예산 내 지출은 중복 차감되지 않으며, 초과분만 미래 잔액 곡선에 자동 반영됩니다.',
  ],
  '餐饮': ['餐飲', 'Dining', '食費', '식비'],
  '交通': ['交通', 'Transit', '交通', '교통'],
  '购物': ['購物', 'Shopping', '買物', '쇼핑'],
  '娱乐': ['娛樂', 'Leisure', '娯楽', '여가'],
  '医疗': ['醫療', 'Medical', '医療', '의료'],
  '其他': ['其他', 'Other', 'その他', '기타'],
  '回到今天': ['回到今天', 'Today', '今日へ戻る', '오늘로'],
  '今天': ['今天', 'Today', '今日', '오늘'],
  '今': ['今', 'T', '今', '오늘'],
  '当日日常花销': ['當日日常花銷', 'Daily Spending Logs', '当日の日常支出', '당일 일상 지출'],
  '归入当月生活费预算池，预算内不重复扣款': [
    '歸入當月生活費預算池，預算內不重複扣款',
    'Reconciles against monthly living budget — zero double-counting.',
    '今月の生活費予算に集計（予算内は二重計上なし）',
    '이번 달 생활비 예산에 합산 (예산 내 중복 차감 없음)',
  ],
  '归入本月生活费预算': [
    '歸入本月生活費預算',
    'Counts toward monthly living budget',
    '今月の生活費予算に集計',
    '이번 달 생활비 예산에 합산',
  ],
  '当日无固定收支变动': [
    '當日無固定收支變動',
    'No scheduled cashflow events on this date',
    'この日の固定収支イベントはありません',
    '이 날짜에 예정된 고정 현금흐름이 없습니다',
  ],
  '记当日花销，如：午饭 38': [
    '記當日花銷，如：午飯 38',
    'Log spend for this day, e.g. Lunch 18',
    'この日の支出を記録（例：ランチ 1200）',
    '이날 지출 기록 (예: 점심 12000)',
  ],
  '记当日花销': ['記當日花銷', 'Add Spend', '支出追加', '지출 추가'],
  '选择日期': ['選擇日期', 'Pick Date', '日付を選択', '날짜 선택'],
  '抗压 · 含浮动': ['抗壓 · 含浮動', 'Stress · Var.', '耐性・変動込', '압력 · 변동'],
  '抗压·浮动': ['抗壓·浮動', 'Stress·Var', '耐性·変動', '압력·변동'],
  '直接在主图叠加 500 次蒙特卡洛 P10–P90 随机波动区间（含收入/支出月度波动与投资波动）': [
    '直接在主圖疊加 500 次蒙特卡洛 P10–P90 隨機波動區間（含收入/支出月度波動與投資波動）',
    'Overlays a 500-run Monte Carlo P10–P90 band (including income/expense & market volatility).',
    'メイングラフに500回モンテカルロP10–P90変動帯（収入・支出および投資変動）を重ねます。',
    '메인 차트에 500회 몬테카를로 P10–P90 변동성 구간(수입·지출 및 투자 변동 포함)을 표시합니다.',
  ],
  '已计入曲线': ['已計入曲線', 'Applied to Curve', 'グラフ反映済', '곡선 반영됨'],
  '刷卡': ['刷卡', 'Card', 'カード', '카드'],
  '计入下月还卡': ['計入下月還卡', 'Billed Next Mo', '翌月カード請求', '다음 달 카드결제'],
  '记花销，如：午饭 38 或 聚餐 260 刷卡': [
    '記花銷，如：午飯 38 或 聚餐 260 刷卡',
    'Log spend, e.g. Lunch 18 or Dinner 80 card',
    '記録（例：ランチ 1200 / 会食 5000 カード）',
    '기록 (예: 점심 12000 / 회식 50000 카드)',
  ],
  '预算内不重复扣款；现金超支扣当月，刷卡超支自动计入下月还卡': [
    '預算內不重複扣款；現金超支扣當月，刷卡超支自動計入下月還卡',
    'In-budget logs never double-count; cash overspend deducts now, card overspend bills next month.',
    '予算内は二重計上なし。現金超過は今月、カード超過は翌月返済へ自動計上。',
    '예산 내 중복 차감 없음 · 현금 초과는 당월, 카드 초과는 다음 달 결제로 자동 반영됩니다.',
  ],
  '日常刷卡超支还款（过渡期）': [
    '日常刷卡超支還款（過渡期）',
    'Daily Card Overspend Repayment (Pre-Period)',
    '日常カード超過返済（移行期）',
    '일상 카드 초과 상환 (전환기)',
  ],
  '日常消费核销': ['日常消費核銷', 'Daily Overspend', '日常支出超過', '일상 지출 초과'],
  '日常消费超支': ['日常消費超支', 'Daily Overspend', '日常支出超過', '일상 지출 초과'],
  '记一笔 / 支持 Ctrl+K 一句话快记与 CSV 导入': [
    '記一筆 / 支援 Ctrl+K 一句話快記與 CSV 匯入',
    'Add entry · Press Ctrl+K for quick NLP & CSV import',
    '項目を追加（Ctrl+K で一言入力・CSV取込対応）',
    '항목 추가 · Ctrl+K로 한줄 입력 및 CSV 가져오기 지원',
  ],
  '生成脱敏命运签与财务体检海报': [
    '產生脫敏命運籤與財務體檢海報',
    'Generate masked fate card & financial health poster',
    '金額非表示の運命カード・財務診断ポスターを作成',
    '금액 숨김 운명 카드 및 재무 건강 포스터 생성',
  ],
  '系统根据当前账本自动测算：达到该年龄后停工，资产与养老金可维持至 90 岁': [
    '系統根據目前帳本自動測算：達到該年齡後停工，資產與養老金可維持至 90 歲',
    'Auto-estimated from this ledger: stopping work at this age sustains assets & pension to age 90.',
    '現在の帳簿から自動試算：この年齢で退職しても90歳まで資産と年金を維持できます。',
    '현재 장부 기준 자동 시산: 이 나이에 은퇴해도 90세까지 자산과 연금을 유지할 수 있습니다.',
  ],
  '点击展开 500 次蒙特卡洛随机波动与黑天鹅体检': [
    '點擊展開 500 次蒙地卡羅隨機波動與黑天鵝體檢',
    'Open 500-run Monte Carlo volatility & black-swan stress checkup',
    '500回モンテカルロ変動＆ブラックスワン耐性診断を開く',
    '500회 몬테카를로 변동성 및 블랙스완 스트레스 진단 열기',
  ],
  '支持四则运算': ['支援四則運算', 'Math (+ − × ÷)', '四則演算対応', '사칙연산 지원'],
  '支持四则运算，如 18+12 或 360/4': [
    '支援四則運算，如 18+12 或 360/4',
    'Supports math, e.g. 18+12 or 360/4',
    '計算式対応（例：1200+500 / 8000/4）',
    '사칙연산 지원 (예: 12000+5000, 36000/4)',
  ],
  '支持直接输入四则运算，如 900+300+200 或 360/4': [
    '支援直接輸入四則運算，如 900+300+200 或 360/4',
    'Supports math expressions, e.g. 900+300+200 or 360/4',
    '四則演算の直接入力に対応（例：900+300+200）',
    '사칙연산 직접 입력 지원 (예: 900+300+200)',
  ],
  '如：午饭 18+12 或 360/4 刷卡': [
    '如：午飯 18+12 或 360/4 刷卡',
    'e.g. Lunch 12+6 or Dinner 80/2 card',
    '例：ランチ 800+300 / 会食 6000/2 カード',
    '예: 점심 9000+3000 / 회식 60000/2 카드',
  ],
  '如：午饭 18+12 或 260 刷卡': [
    '如：午飯 18+12 或 260 刷卡',
    'e.g. Lunch 12+6 or 80 card',
    '例：ランチ 800+300 / 2600 カード',
    '예: 점심 9000+3000 / 26000 카드',
  ],
  '输入金额或算式，实时叠虚线': [
    '輸入金額或算式，即時疊虛線',
    'Amount or math (e.g. 500+300)',
    '金額または計算式で破線比較',
    '금액 또는 수식 입력 (실시간 점선)',
  ],
  '输入金额或算式': ['輸入金額或算式', 'Amount or math', '金額または計算式', '금액 또는 수식'],
  '输入金额或算式，如 900+300': [
    '輸入金額或算式，如 900+300',
    'Amount or math, e.g. 900+300',
    '金額や計算式（例：900+300）',
    '금액 또는 수식 (예: 900+300)',
  ],
  '输入金额或算式，如 2800+650': [
    '輸入金額或算式，如 2800+650',
    'Amount or math, e.g. 2800+650',
    '金額や計算式（例：2800+650）',
    '금액 또는 수식 (예: 2800+650)',
  ],
  '如 5000 或 微信+银行卡': [
    '如 5000 或 多帳戶相加',
    'e.g. 5000 or 2000+3000',
    '例：5000 または 口座合算',
    '예: 5000 또는 계좌 합산',
  ],
  '如 2000': ['如 2000', 'e.g. 2000', '例：2000', '예: 2000'],
  '斩杀线口径（默认按日实扣后跌破 ¥0 断流）': [
    '斬殺線口徑（預設按日實扣後跌破 ¥0 斷流）',
    'Kill-Line Basis (Defaults to ¥0 Cash-Out After All Bills)',
    '限界線の基準（既定：全支払後の残高 ¥0 割れ）',
    '한계선 기준 (기본: 당월 필수지출 차감 후 ¥0 미만)',
  ],
  '硬断流线（默认）': ['硬斷流線（預設）', 'Hard Cash-Out (Default)', '残高ゼロ線（既定）', '현금 고갈선 (기본)'],
  '月生存斩杀线（默认）': ['月生存斬殺線（預設）', 'Monthly Survival (Default)', '月間生存限界線（既定）', '월 생존 킬라인 (기본)'],
  '全刚性严格压测': ['全剛性嚴格壓測', 'Full Rigid Stress', '全固定・厳格テスト', '전고정 엄격 스트레스'],
  '仅看归零线': ['僅看歸零線', 'Zero Cash Only', '残高ゼロ線のみ', '현금 0원만 보기'],
  '斩杀线口径（按账本月生存支出自动测算，出现资金断层即触发报警）': [
    '斬殺線口徑（按帳本月生存支出自動測算，出現資金斷層即觸發報警）',
    'Kill-Line Basis (auto-computed monthly survival cost; alerts on real cashflow gaps)',
    '限界線の基準（月間生存支出を自動算出・資金ショート発生時に警告）',
    '킬라인 기준 (월 생존지출 자동 계산 · 실제 자금 공백 발생 시 경고)',
  ],
  '月基本生存支出（房租+生活费，断层触发）': [
    '月基本生存支出（房租+生活費，斷層觸發）',
    'Monthly Survival Cost (Rent + Living, cash-gap trigger)',
    '月間基本生存支出（家賃＋生活費、ショート警告）',
    '월 기본 생존지출 (주거+생활비, 자금공백 경고)',
  ],
  '月半刚性生存支出（断层触发）': [
    '月半剛性生存支出（斷層觸發）',
    'Half-Rigid Monthly Survival (cash-gap trigger)',
    '月間準固定生存支出（ショート警告）',
    '월 준고정 생존지출 (자금공백 경고)',
  ],
  '月全刚性支出（生存+全部月供，严格压测）': [
    '月全剛性支出（生存+全部月供，嚴格壓測）',
    'Full Rigid Monthly Outflow (Survival + Debt, strict)',
    '月間全固定支出（生活費＋全返済、厳格）',
    '월 전체 고정지출 (생존+전액 상환, 엄격)',
  ],
  '断薪1月生存垫': ['斷薪1月生存墊', '1-Mo Survival Stress', '無収入1ヶ月生存線', '무수입 1개월 생존선'],
  '断薪1月全刚性': ['斷薪1月全剛性', '1-Mo Full Rigid Stress', '無収入1ヶ月全固定', '무수입 1개월 전고정'],
  '自定义硬底线': ['自訂硬底線', 'Custom Hard Floor', 'カスタム限界線', '사용자 지정 하한선'],
  '现金归零硬断流线（当月必付已按日扣除）': [
    '現金歸零硬斷流線（當月必付已按日扣除）',
    'Hard ¥0 Cash-Out Floor (all monthly bills already deducted)',
    '残高ゼロ限界線（当月必須支出は日別控除済）',
    '현금 0원 고갈선 (당월 필수지출 일별 차감 완료)',
  ],
  '断薪 1 个月基本生存垫（房租+生活费）': [
    '斷薪 1 個月基本生存墊（房租+生活費）',
    '1-Mo No-Income Survival Stress (Rent + Living)',
    '無収入1ヶ月生存クッション（家賃＋生活費）',
    '무수입 1개월 기본 생존선 (월세+생활비)',
  ],
  '断薪半个月刚性垫（压测口径）': [
    '斷薪半個月剛性墊（壓測口徑）',
    '0.5-Mo No-Income Rigid Stress',
    '無収入半月固定クッション（負荷検証）',
    '무수입 보름 고정비 스트레스 기준',
  ],
  '断薪 1 个月全刚性垫（生存+全部月供）': [
    '斷薪 1 個月全剛性墊（生存+全部月供）',
    '1-Mo No-Income Full Rigid Stress (Living + All Debt)',
    '無収入1ヶ月全固定費（生活費＋全返済）',
    '무수입 1개월 전고정 지출 (생활비+전 상환)',
  ],
  '最紧日还可花': ['最緊日還可花', 'Lowest Free Cash', '最逼迫時の余剰', '최저 가용 현금'],
  '最紧日还可花（加权）': [
    '最緊日還可花（加權）',
    'Lowest Free Cash (Weighted)',
    '最逼迫時の余剰（加重）',
    '최저 가용 현금 (가중)',
  ],
  '选中方案最紧日可花': [
    '選中方案最緊日可花',
    'Selected Branch Lowest Free',
    '選択案の最逼迫余剰',
    '선택 시나리오 최저 가용',
  ],
  '保守方案最紧日可花': [
    '保守方案最緊日可花',
    'Conservative Lowest Free',
    '保守案の最逼迫余剰',
    '보수 시나리오 최저 가용',
  ],
  '最紧日': ['最緊日', 'Tightest Day', '最逼迫日', '최저일'],
  '断流线': ['斷流線', 'Cash-Out Floor', '残高ゼロ線', '고갈선'],
  // === 1-Click Re-Enable, Modular Overlay Plan Groups & 100-Year Horizon ===
  '推演周期（6–1200 个月）': ['推演週期（6–1200 個月）', 'Horizon (6–1200 Months)', '予測期間（6〜1200ヶ月）', '예측 기간 (6–1200개월)'],
  '50年': ['50年', '50y', '50年', '50년'],
  '100年': ['100年', '100y', '100年', '100년'],
  '50 年': ['50 年', '50 yr', '50年', '50년'],
  '100 年': ['100 年', '100 yr', '100年', '100년'],
  '前30年': ['前30年', 'First 30y', '最初の30年', '첫 30년'],
  '前50年': ['前50年', 'First 50y', '最初の50年', '첫 50년'],
  '恢复启用': ['恢復啟用', 'Re-enable', '再有効化', '다시 활성화'],
  '全部恢复': ['全部恢復', 'Restore All', 'すべて復元', '모두 복원'],
  '随时一键恢复参与计算': ['隨時一鍵恢復參與計算', 'Re-enable any item in 1 click', 'ワンクリックで計算に復帰', '원클릭으로 계산에 다시 포함'],
  '当前基础条目均已停用，可在下方一键恢复启用': [
    '目前基礎項目均已停用，可在下方一鍵恢復啟用',
    'All base entries are currently paused — restore any item in 1 click below',
    '基礎項目はすべて停止中です。下からワンクリックで復元できます',
    '모든 기본 항목이 중지되어 있습니다. 아래에서 원클릭으로 복원하세요',
  ],
  '叠加规划组': ['疊加規劃組', 'Overlay Plan Groups', '重畳計画グループ', '중첩 계획 그룹'],
  '默认参与全账本推演 · 图表可按需排除': [
    '預設參與全帳本推演 · 圖表可按需排除',
    'Active by default · Exclude anytime on charts',
    '既定で全試算に参加・グラフで任意除外可',
    '기본 전체 반영 · 차트에서 자유롭게 제외 가능',
  ],
  '基础生活条目继续平铺；把投资规划、买车方案等成套条目建组管理，自动体检叠加后是否会触发资金断层或跌破斩杀线': [
    '基礎生活項目繼續平鋪；把投資規劃、買車方案等成套項目建組管理，自動體檢疊加後是否會觸發資金斷層或跌破斬殺線',
    'Keep base living entries flat; group modular plans (investing, buying a car, etc.) to auto-audit cash-gap and Kill-Line safety.',
    '基本の生活項目はそのまま平置き。投資計画や車購入案などをグループ管理し、資金ショートや生存ライン割れを自動診断します。',
    '기본 생활 항목은 그대로 두고, 투자 계획·차량 구매 등 묶음 항목을 그룹으로 관리하여 자금 공백 및 킬라인 안전성을 자동 점검합니다.',
  ],
  '新建规划组': ['新建規劃組', 'New Plan Group', '新規グループ', '새 계획 그룹'],
  '快速预设：': ['快速預設：', 'Quick presets:', 'クイック作成：', '빠른 프리셋:'],
  '投资规划': ['投資規劃', 'Investment Plan', '投資計画', '투자 계획'],
  '买车方案': ['買車方案', 'Car Purchase Plan', 'マイカー計画', '차량 구매안'],
  '副业拓展': ['副業拓展', 'Side Hustle Plan', '副業プラン', '부업 계획'],
  '大额消费计划': ['大額消費計畫', 'Major Purchase Plan', '大型支出計画', '대형 소비 계획'],
  '+ 投资规划': ['+ 投資規劃', '+ Investment Plan', '+ 投資計画', '+ 투자 계획'],
  '+ 买车方案': ['+ 買車方案', '+ Car Purchase Plan', '+ マイカー計画', '+ 차량 구매안'],
  '+ 副业拓展': ['+ 副業拓展', '+ Side Hustle Plan', '+ 副業プラン', '+ 부업 계획'],
  '+ 大额消费计划': ['+ 大額消費計畫', '+ Major Purchase Plan', '+ 大型支出計画', '+ 대형 소비 계획'],
  '输入规划组名称，如：投资规划 / 买车方案': [
    '輸入規劃組名稱，如：投資規劃 / 買車方案',
    'Plan group name, e.g. Investment Plan / Car Plan',
    'グループ名を入力（例：投資計画 / マイカー案）',
    '그룹 이름 입력 (예: 투자 계획 / 차량 구매안)',
  ],
  '尚未创建叠加规划组。需要成套试算「投资规划」「买车方案」并体检是否跌破斩杀线时，点击右上角「+ 新建规划组」即可。': [
    '尚未建立疊加規劃組。需要成套試算「投資規劃」「買車方案」並體檢是否跌破斬殺線時，點擊右上角「+ 新建規劃組」即可。',
    'No overlay plan groups yet. Click "+ New Plan Group" above to group investing or major plans and audit Kill-Line impact.',
    '重畳計画グループはまだありません。投資計画や大型支出をまとめて試算するには右上の「+ 新規グループ」を押してください。',
    '아직 중첩 계획 그룹이 없습니다. 투자 계획이나 대형 지출을 묶어 킬라인 영향을 점검하려면 오른쪽 상단의 "+ 새 계획 그룹"을 누르세요.',
  ],
  '整组已停用': ['整組已停用', 'Group Paused', 'グループ停止中', '그룹 중지됨'],
  '往组里加条目': ['往組裡加項目', 'Add Entry', '項目を追加', '항목 추가'],
  '暂停整组': ['暫停整組', 'Pause Group', 'グループ停止', '그룹 중지'],
  '解散分组（组内条目保留回基础账本）': [
    '解散分組（組內項目保留回基礎帳本）',
    'Dissolve group (keep all entries in base ledger)',
    'グループを解散（項目は基礎帳簿へ戻す）',
    '그룹 해제 (내부 항목은 기본 장부로 복귀)',
  ],
  '查看该日流水': ['查看該日流水', 'Inspect Date', 'この日の明細を見る', '해당 날짜 내역 보기'],
  '组内暂无条目，点上方「+ 往组里加条目」，或在已有条目的编辑抽屉里将其归入此组': [
    '組內暫無項目，點上方「+ 往組裡加項目」，或在已有項目的編輯抽屜裡將其歸入此組',
    'No entries in this group yet. Click "+ Add Entry" above or assign an existing entry from its editor drawer.',
    '項目がありません。上の「+ 項目を追加」を押すか、既存項目の編集画面から割り当ててください。',
    '그룹에 항목이 없습니다. 위의 "+ 항목 추가"를 누르거나 기존 항목 편집 화면에서 이 그룹에 배정하세요.',
  ],
  '移回基础账本': ['移回基礎帳本', 'Move to Base Ledger', '基礎帳簿へ戻す', '기본 장부로 이동'],
  '归属规划组': ['歸屬規劃組', 'Plan Group', '所属グループ', '소속 계획 그룹'],
  '基础生活（不分组）': ['基礎生活（不分組）', 'Base Living (Ungrouped)', '基礎生活（グループなし）', '기본 생활 (그룹 없음)'],
  '点击重新并入当前视图': ['點擊重新併入目前視圖', 'Click to re-include in view', 'クリックで表示に再合算', '클릭하여 현재 보기에 다시 포함'],
  '点击先排除此组，仅看基础生活影响': [
    '點擊先排除此組，僅看基礎生活影響',
    'Click to exclude this group from view',
    'クリックでこのグループを表示から除外',
    '클릭하여 이 그룹을 보기에서 임시 제외',
  ],
  '全部恢复显示': ['全部恢復顯示', 'Show All Groups', 'すべて再表示', '모두 다시 표시'],
  '底盘对比线': ['底盤對比線', 'Baseline Curve', '基礎比較線', '기본 추이선'],
  '纯基础底盘（不含规划组）': [
    '純基礎底盤（不含規劃組）',
    'Pure Base (Excl. Plan Groups)',
    '基礎推移のみ（計画グループ除外）',
    '기본 생활 추이 (계획 그룹 제외)',
  ],
  '定位风险日': ['定位風險日', 'Jump to Risk Date', 'リスク日へ移動', '리스크 날짜로 이동'],
  '假设支出后': ['假設支出後', 'After What-If', '仮支出後', '가정 지출 후'],
  // === Dynamic Surplus-Percentage & Excess-Cash Sweep Investing ===
  '投入方式': ['投入方式', 'Contribution Mode', '積立方式', '투자 방식'],
  '月余比例': ['月餘比例', '% of Surplus', '月余剰の割合', '월 잉여 비율'],
  '超备用金归集': ['超備用金歸集', 'Excess Cash Sweep', '予備費超過スイープ', '비상금 초과 자동이체'],
  '投入月余比例 (%)': ['投入月餘比例 (%)', 'Monthly Surplus (%)', '月余剰の積立率 (%)', '월 잉여 투자 비율 (%)'],
  '归集闲钱比例 (%)': ['歸集閒錢比例 (%)', 'Excess Cash Sweep (%)', '超過現金の積立率 (%)', '초과 현금 이체 비율 (%)'],
  '结算周期': ['結算週期', 'Settlement Cycle', '精算サイクル', '정산 주기'],
  '每月末结算': ['每月末結算', 'Every Month-End', '毎月末に自動精算', '매월 말 자동 정산'],
  '每年指定月末': ['每年指定月末', 'Yearly Month-End', '毎年指定月末に精算', '매년 지정 월말 정산'],
  '扣款时机': ['扣款時機', 'Execution Timing', '実行タイミング', '실행 시점'],
  '月末自动结算': ['月末自動結算', 'Auto at Month-End', '月末に自動精算', '월말 자동 정산'],
  '单月投入上限 (选填)': ['單月投入上限 (選填)', 'Monthly Cap (Opt.)', '月間上限 (任意)', '월 투자 상한 (선택)'],
  '起投门槛 (选填)': ['起投門檻 (選填)', 'Min Threshold (Opt.)', '最低投資額 (任意)', '최소 투자 기준 (선택)'],
  '不限': ['不限', 'No cap', '上限なし', '제한 없음'],
  '如 500': ['如 500', 'e.g. 500', '例：500', '예: 500'],
  '如 50': ['如 50', 'e.g. 50', '例：50', '예: 50'],
  '含上下限': ['含上下限', 'Cap / Min set', '上限/下限あり', '상·하한 설정'],
  '超备': ['超備', 'Sweep', '超過', '초과'],
  '单月上限': ['單月上限', 'Monthly Cap', '月上限', '월 상한'],
  '每月末按净结余结算': ['每月末按淨結餘結算', 'Auto month-end (% of net surplus)', '毎月末・純余剰から自動積立', '매월 말 순잉여 비율 자동 투자'],
  '每月末超备用金归集': ['每月末超備用金歸集', 'Auto month-end (excess cash sweep)', '毎月末・予備費超過分を自動帰集', '매월 말 비상금 초과분 자동 이체'],
  '月末净结余动态投': ['月末淨結餘動態投', 'Month-end surplus %', '月末純余剰の割合積立', '월말 순잉여 비율 투자'],
  '月末超备用金归集': ['月末超備用金歸集', 'Month-end excess sweep', '月末超過現金スイープ', '월말 비상금 초과 이체'],
  '进阶规划（单月上限 / 起投门槛 / 多阶段收益 / 提取）': [
    '進階規劃（單月上限 / 起投門檻 / 多階段收益 / 提取）',
    'Advanced (Cap / Min / Return Stages / Drawdown)',
    '詳細設定（上限 / 最低額 / 段階利回り / 取崩）',
    '고급 설정 (상한 / 최소액 / 구간 수익률 / 인출)',
  ],
  '进阶规划（单月上限 / 起投门槛 / 多阶段收益 / 提取 · 可选）': [
    '進階規劃（單月上限 / 起投門檻 / 多階段收益 / 提取 · 可選）',
    'Advanced (Cap / Min / Return Stages / Drawdown · Opt.)',
    '詳細設定（上限 / 最低額 / 段階利回り / 取崩・任意）',
    '고급 설정 (상한 / 최소액 / 구간 수익률 / 인출 · 선택)',
  ],
  '扣款后若跌破备用金，自动缩减至守住备用金的额度': [
    '扣款後若跌破備用金，自動縮減至守住備用金的額度',
    'Auto-trim contribution if needed to keep emergency reserve intact',
    '予備費を下回る場合、予備費を守る額まで自動減額',
    '비상금이 깨지지 않도록 필요 시 투자액을 자동 축소',
  ],
  '月末自动结算：按当月净结余（自有进账 − 全部支出/分期/固定定投/超支核销）的对应比例投入；结余 ≤ 0 自动投 ¥0': [
    '月末自動結算：按當月淨結餘（自有進帳 − 全部支出/分期/固定定投/超支核銷）的對應比例投入；結餘 ≤ 0 自動投 ¥0',
    'Settled at month-end: invests a % of real net surplus (own income minus all bills, debt, fixed DCA & daily overspend); invests 0 if surplus ≤ 0.',
    '月末に自動精算：当月の純余剰（自己収入 − 全支出・返済・固定積立・超過精算）の指定割合を積立。余剰 ≤ 0 なら 0 円。',
    '월말 자동 정산: 당월 순잉여(자체 수입 − 모든 지출·할부·고정적립·초과지출)의 지정 비율만큼 투자하며, 잉여 ≤ 0이면 0원 투자.',
  ],
  '月末自动归集：账面余额超出应急备用金的闲钱，按比例自动扫入投资账户，始终守住备用金': [
    '月末自動歸集：帳面餘額超出應急備用金的閒錢，按比例自動掃入投資帳戶，始終守住備用金',
    'Month-end cash sweep: automatically invests a % of cash above your emergency reserve while always keeping your reserve intact.',
    '月末自動スイープ：緊急予備費を上回る余剰現金の指定割合を自動で投資口座へ移し、予備費は常に維持します。',
    '월말 자동 이체: 비상금을 초과하는 여유 현금의 지정 비율을 자동으로 투자 계좌로 옮기며 비상금은 항상 지킵니다.',
  ],
  '月末自动按当月真实净结余比例投入；花超或结余 ≤ 0 自动少投/停投，不破底线': [
    '月末自動按當月真實淨結餘比例投入；花超或結餘 ≤ 0 自動少投/停投，不破底線',
    'Auto-invests a % of real monthly surplus at month-end; trims or skips when tight.',
    '月末の純余剰に応じて自動積立。超過や赤字月は自動で減額・停止します。',
    '매월 말 실제 순잉여 비율로 자동 투자하며, 과소비·적자 월에는 자동 축소/중단합니다.',
  ],
  '月末自动把账面超出应急备用金的闲钱按比例扫入投资账户': [
    '月末自動把帳面超出應急備用金的閒錢按比例掃入投資帳戶',
    'Auto-sweeps a % of month-end cash above your emergency reserve into this investment.',
    '月末に予備費を超えた余剰現金の指定割合を自動で投資口座へ移します。',
    '매월 말 비상금을 초과한 여유 현금의 지정 비율을 자동으로 투자 계좌에 적립합니다.',
  ],
  // === Zero-Jitter Mobile Calculator, Text Spotlight, Health Radar, Debt Roadmap & Daily Review ===
  '= 确认填入': ['= 確認填入', '= Confirm', '= 確定して入力', '= 계산 후 적용'],
  '完成': ['完成', 'Done', '完了', '완료'],
  '退格': ['退格', 'Backspace', '削除', '지우기'],
  '正在输入': ['正在輸入', 'Typing', '入力中', '입력 중'],
  '请开始输入...': ['請開始輸入...', 'Start typing...', '入力してください...', '입력해 주세요...'],
  '记日常消费': ['記日常消費', 'Quick Daily Spend', '日常支出を記録', '일상 지출 기록'],
  '本月日常': ['本月日常', 'Daily Budget', '今月の日常', '이번 달 일상'],
  '复盘': ['復盤', 'Review', '振り返り', '리뷰'],
  '复盘 · 可校准': ['復盤 · 可校準', 'Review · Calibrate', '振り返り・補正可', '리뷰 · 보정 가능'],
  '月度实花分类复盘': ['月度實花分類復盤', 'Monthly Spending Breakdown', '月別カテゴリ実支出', '월별 카테고리 실지출 리뷰'],
  '图面叠加': ['圖面疊加', 'Overlays', 'グラフ重ね表示', '차트 중첩'],
  '已开': ['已開', 'ON', 'ON', '켜짐'],
  '抗压波动带 · 含浮动': ['抗壓波動帶 · 含浮動', 'Stress Band · Var.', '耐性変動帯・変動込', '스트레스 대역 · 변동'],
  '抗压波动带 (500次)': ['抗壓波動帶 (500次)', 'Stress Band (500 runs)', '耐性変動帯 (500回)', '스트레스 대역 (500회)'],
  '叠加养老金曲线': ['疊加養老金曲線', 'Overlay Pension Curve', '年金推移を重ね表示', '연금 추이 곡선 중첩'],
  '纯基础底盘对比线': ['純基礎底盤對比線', 'Pure Base Curve', '基礎推移比較線', '기본 생활 추이선'],
  '当下核心洞察': ['當下核心洞察', 'Key Insights Now', '現在の重要インサイト', '현재 핵심 인사이트'],
  '最紧日水位': ['最緊日水位', 'Tightest Day Cash', '最逼迫日の残高', '최저일 현금 수위'],
  '下个释放拐点': ['下個釋放拐點', 'Next Relief Milestone', '次の解放転換点', '다음 여력 전환점'],
  '去账本查看': ['去帳本查看', 'View in Ledger', '帳簿で確認', '장부에서 보기'],
  '可在下方将任意条目设为「做/不做」抉择或概率分支': [
    '可在下方將任意項目設為「做/不做」抉擇或機率分支',
    'Set any entry below as a Do/Skip choice or probability branch.',
    '下から任意の項目を「する/しない」選択や確率分岐に設定できます。',
    '아래에서 원하는 항목을 실행/보류 선택이나 확률 분기로 설정할 수 있습니다.',
  ],
  '账本自检健康 · 结构无隐患': [
    '帳本自檢健康 · 結構無隱患',
    'Ledger Health Check · All Clear',
    '帳簿ヘルスチェック・問題なし',
    '장부 자가진단 양호 · 이상 없음',
  ],
  '查看并一键修复': ['查看並一鍵修復', 'Inspect & 1-Click Fix', '確認・ワンクリック修正', '확인 및 원클릭 수정'],
  '债务清偿路线图': ['債務清償路線圖', 'Debt Payoff Roadmap', '返済最適化ロードマップ', '부채 상환 로드맵'],
  '尚未设置应急备用金安全垫': [
    '尚未設定應急備用金安全墊',
    'Emergency reserve floor not set yet',
    '緊急予備費ラインが未設定です',
    '비상금 안전선이 아직 설정되지 않았습니다',
  ],
  '一键合并至起算现金': ['一鍵合併至起算現金', 'Merge to Start Cash', '開始残高へ統合', '시작 현금으로 병합'],
  '去基准设置填写': ['去基準設定填寫', 'Open Baseline Setup', '初期設定で入力', '기준 설정으로 이동'],
  '填上出生年月日后，主图会自动按真实年龄标注「可安全停工岁数」与养老金领取节点': [
    '填上出生年月日後，主圖會自動按真實年齡標註「可安全停工歲數」與養老金領取節點',
    'Add your birth date so the chart auto-marks your exact safe retirement & pension ages.',
    '生年月日を入力すると、実年齢で安全な退職可能年齢や年金開始点を自動表示します。',
    '생년월일을 입력하면 차트에 실제 나이 기준 안전 은퇴·연금 수령 시점이 자동 표시됩니다.',
  ],
  // === Feedback Modal, Telemetry & Admin Console ===
  '反馈': ['回饋', 'Feedback', 'ご意見', '피드백'],
  '意见反馈': ['意見回饋', 'Feedback', 'ご意見・要望', '의견 보내기'],
  '意见反馈与建议': ['意見回饋與建議', 'Feedback & Suggestions', 'ご意見・ご要望', '피드백 및 제안'],
  '你的每一条真实声音都会直接送达开发者': [
    '你的每一條真實聲音都會直接送達開發者',
    'Every message goes directly to the developer',
    'いただいた声はすべて開発者へ直接届きます',
    '남겨주신 모든 의견은 개발자에게 직접 전달됩니다',
  ],
  '遇到计算问题、手机适配异常或想要新功能，欢迎直接告诉开发者': [
    '遇到計算問題、手機適配異常或想要新功能，歡迎直接告訴開發者',
    'Found a calculation issue, mobile glitch, or feature idea? Tell the developer directly.',
    '計算の不備やスマホ表示の不具合、新機能のご要望などをお気軽にどうぞ。',
    '계산 오류, 모바일 화면 이상 또는 원하는 기능이 있다면 개발자에게 바로 알려주세요.',
  ],
  '提交反馈': ['提交回饋', 'Send Feedback', 'フィードバック送信', '피드백 보내기'],
  '正在提交...': ['正在提交...', 'Submitting...', '送信中...', '제출 중...'],
  '反馈类型': ['回饋類型', 'Category', 'カテゴリ', '유형'],
  '功能建议': ['功能建議', 'Feature Idea', '機能要望', '기능 제안'],
  '问题反馈': ['問題回饋', 'Bug Report', '不具合報告', '오류 제보'],
  '体验优化': ['體驗優化', 'UX Polish', 'UI/UX改善', '사용성 개선'],
  '合作联系': ['合作聯繫', 'Partnership', '提携・連絡', '제휴 문의'],
  '整体体验评分': ['整體體驗評分', 'Overall Rating', '総合評価', '전반적 만족도'],
  '待改进': ['待改進', 'Needs Work', '改善希望', '개선 필요'],
  '一般': ['一般', 'Okay', '普通', '보통'],
  '还不错': ['還不錯', 'Good', '良い', '좋음'],
  '很好用': ['很好用', 'Great', 'とても良い', '매우 좋음'],
  '非常推荐': ['非常推薦', 'Love It', '大満足', '강력 추천'],
  '详细内容 *': ['詳細內容 *', 'Details *', '詳細内容 *', '상세 내용 *'],
  '欢迎描述你遇到的具体问题、想要的新能力或任何改进建议...': [
    '歡迎描述你遇到的具體問題、想要的新能力或任何改進建議...',
    'Share a bug, a feature you wish existed, or anything we can improve...',
    'お困りの点、欲しい機能、改善案などを自由にご記入ください...',
    '겪으신 문제, 원하시는 기능, 개선 아이디어를 자유롭게 남겨주세요...',
  ],
  '联系方式（选填）': ['聯繫方式（選填）', 'Contact (Optional)', '連絡先（任意）', '연락처 (선택)'],
  '邮箱 / 微信号 / 手机号，方便我们回复跟进': [
    '信箱 / 微信號 / 手機號，方便我們回覆跟進',
    'Email or handle if you would like a reply',
    '返信をご希望の場合、メールやSNS IDをご記入ください',
    '답변을 원하시면 이메일 또는 연락처를 남겨주세요',
  ],
  '仅附带当前语言与屏幕设备类型以便定位适配问题，绝不会上传你的账本金额与财务数据。': [
    '僅附帶目前語言與螢幕裝置類型以便定位適配問題，絕不會上傳你的帳本金額與財務數據。',
    'Only your language and screen type are attached for troubleshooting. Your financial data is never sent.',
    '不具合調査のため言語と画面種別のみ添付されます。家計や資産データは一切送信されません。',
    '문제 파악을 위해 현재 언어와 화면 유형만 함께 전송되며, 장부 금액·재무 데이터는 절대 전송되지 않습니다.',
  ],
  '已收到你的反馈，感谢支持！': [
    '已收到你的回饋，感謝支援！',
    'Feedback received — thank you!',
    'フィードバックを受け付けました。ありがとうございます！',
    '소중한 피드백이 접수되었습니다. 감사합니다!',
  ],
  '我们会认真阅读并尽快优化迭代；如留有联系方式，处理进展会及时同步给你。': [
    '我們會認真閱讀並盡快優化迭代；如留有聯繫方式，處理進展會及時同步給你。',
    'We review every note carefully. If you left a contact, we will follow up with updates.',
    'すべて丁寧に拝見し改善に活かします。連絡先をご記入の場合は進捗をお知らせします。',
    '모든 의견을 꼼꼼히 검토해 빠르게 반영하겠습니다. 연락처를 남기시면 진행 상황을 안내해 드립니다.',
  ],
  '再提一条': ['再提一條', 'Send Another', 'もう1件送る', '하나 더 작성'],
  '请至少输入 4 个字的反馈内容': [
    '請至少輸入 4 個字的回饋內容',
    'Please enter at least 4 characters',
    '4文字以上でご入力ください',
    '최소 4자 이상 입력해 주세요',
  ],
  '提交过于频繁，请稍后再试': [
    '提交過於頻繁，請稍後再試',
    'Too many submissions — please try again later',
    '送信回数が上限に達しました。しばらくしてからお試しください',
    '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요',
  ],
  '反馈内容长度需在 4 至 2000 字之间': [
    '回饋內容長度需在 4 至 2000 字之間',
    'Feedback must be between 4 and 2000 characters',
    '4〜2000文字の範囲でご入力ください',
    '피드백은 4~2000자 사이로 입력해 주세요',
  ],
  '发送失败，请检查网络连接后重试': [
    '發送失敗，請檢查網路連線後重試',
    'Failed to send — please check your connection and retry',
    '送信に失敗しました。通信環境をご確認のうえ再試行してください',
    '전송에 실패했습니다. 네트워크 상태를 확인 후 다시 시도해 주세요',
  ],
  '正在验证管理员会话...': ['正在驗證管理員會話...', 'Verifying admin session...', '管理者セッション確認中...', '관리자 세션 확인 중...'],
  '返回预流': ['返回預流', 'Back to Yuliu', 'Yuliuへ戻る', '위류로 돌아가기'],
  '返回前台': ['返回前台', 'Back to App', 'アプリへ戻る', '앱으로 돌아가기'],
  '切换主题': ['切換主題', 'Toggle Theme', 'テーマ切替', '테마 전환'],
  '预流 · 运营管理后台': ['預流 · 營運管理後台', 'Yuliu · Admin Console', 'Yuliu・運営管理コンソール', '위류 · 운영 관리 콘솔'],
  '访问量统计 · 推广渠道转化 · 用户反馈工单': [
    '訪問量統計 · 推廣管道轉化 · 使用者回饋工單',
    'Traffic Analytics · Campaign Funnels · Feedback Inbox',
    'アクセス解析・流入経路・フィードバック管理',
    '방문 통계 · 유입 채널 전환 · 사용자 피드백 관리',
  ],
  '管理员账号': ['管理員帳號', 'Admin Username', '管理者ID', '관리자 계정'],
  '请输入管理员账号': ['請輸入管理員帳號', 'Enter admin username', '管理者IDを入力', '관리자 계정을 입력하세요'],
  '管理员密码': ['管理員密碼', 'Admin Password', '管理者パスワード', '관리자 비밀번호'],
  '请输入管理员密码': ['請輸入管理員密碼', 'Enter admin password', '管理者パスワードを入力', '관리자 비밀번호를 입력하세요'],
  '显示或隐藏密码': ['顯示或隱藏密碼', 'Toggle password visibility', 'パスワード表示切替', '비밀번호 표시 전환'],
  '在本设备保持登录状态（7 天）': [
    '在本裝置保持登入狀態（7 天）',
    'Keep signed in on this device (7 days)',
    'この端末でログインを維持（7日間）',
    '이 기기에서 로그인 유지 (7일)',
  ],
  '登录管理后台': ['登入管理後台', 'Sign In to Admin', '管理コンソールへログイン', '관리 콘솔 로그인'],
  '正在登录...': ['正在登入...', 'Signing in...', 'ログイン中...', '로그인 중...'],
  '管理员账号或密码错误': ['管理員帳號或密碼錯誤', 'Invalid admin username or password', '管理者IDまたはパスワードが違います', '관리자 계정 또는 비밀번호가 올바르지 않습니다'],
  '登录尝试过于频繁，请稍后再试': [
    '登入嘗試過於頻繁，請稍後再試',
    'Too many login attempts — please try again later',
    'ログイン試行が多すぎます。しばらくお待ちください',
    '로그인 시도가 너무 많습니다. 잠시 후 다시 시도해 주세요',
  ],
  '无法连接服务器，请稍后重试': [
    '無法連接伺服器，請稍後重試',
    'Cannot reach server — please retry shortly',
    'サーバーに接続できませんでした。後ほど再試行してください',
    '서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요',
  ],
  '运营管理后台': ['營運管理後台', 'Admin Console', '運営管理コンソール', '운영 관리 콘솔'],
  '刷新数据': ['重新整理數據', 'Refresh', '更新', '새로고침'],
  '数据总览': ['數據總覽', 'Analytics', '分析サマリー', '데이터 개요'],
  '用户反馈': ['使用者回饋', 'Feedbacks', 'フィードバック', '사용자 피드백'],
  '访客与用户': ['訪客與使用者', 'Visits & Users', '訪問・会員', '방문자 및 회원'],
  '今日': ['今日', 'Today', '今日', '오늘'],
  '近 7 天': ['近 7 天', '7 Days', '7日間', '최근 7일'],
  '近 30 天': ['近 30 天', '30 Days', '30日間', '최근 30일'],
  '近 90 天': ['近 90 天', '90 Days', '90日間', '최근 90일'],
  '区间访问 (PV)': ['區間訪問 (PV)', 'Page Views (PV)', 'ページビュー (PV)', '기간 조회수 (PV)'],
  '独立访客 (UV)': ['獨立訪客 (UV)', 'Unique Visitors (UV)', 'ユニーク訪問者 (UV)', '순 방문자 (UV)'],
  '访问会话': ['訪問會話', 'Sessions', 'セッション数', '방문 세션'],
  '注册账号': ['註冊帳號', 'Registered Users', '登録アカウント', '가입 회원'],
  '待处理反馈': ['待處理回饋', 'Pending Feedback', '未対応フィードバック', '미처리 피드백'],
  '平均满意度': ['平均滿意度', 'Avg Rating', '平均評価', '평균 만족도'],
  '满分 5.0 分': ['滿分 5.0 分', 'Out of 5.0', '5.0 点満点', '5.0 만점 기준'],
  '每日访问量趋势（PV / UV）': ['每日訪問量趨勢（PV / UV）', 'Daily Traffic Trend (PV / UV)', '日別アクセス推移（PV / UV）', '일별 방문 추이 (PV / UV)'],
  '柱状为页面访问量 PV，曲线为独立访客数 UV（按北京时间自然日统计）': [
    '柱狀為頁面訪問量 PV，曲線為獨立訪客數 UV（按台北/北京自然日統計）',
    'Bars show page views (PV); line shows unique visitors (UV) per UTC+8 calendar day.',
    '棒グラフがPV、折れ線がUV（UTC+8 暦日集計）です。',
    '막대는 페이지뷰(PV), 선은 순 방문자(UV)입니다 (UTC+8 기준).',
  ],
  '访问量 PV': ['訪問量 PV', 'Page Views (PV)', 'ページビュー PV', '조회수 PV'],
  '独立访客 UV': ['獨立訪客 UV', 'Unique Visitors (UV)', 'ユニーク訪問者 UV', '순 방문자 UV'],
  '新增注册': ['新增註冊', 'New Signups', '新規登録', '신규 가입'],
  '新增反馈': ['新增回饋', 'New Feedbacks', '新規フィードバック', '신규 피드백'],
  '推广渠道来源': ['推廣管道來源', 'Traffic Channels', '流入チャネル', '유입 채널'],
  '自动识别 UTM 与来源域名': ['自動識別 UTM 與來源網域', 'Auto-tracks UTM & referrers', 'UTM・リファラ自動集計', 'UTM 및 유입 도메인 자동 추적'],
  '暂无访问来源记录': ['暫無訪問來源記錄', 'No traffic sources recorded yet', 'まだ流入記録がありません', '유입 기록이 아직 없습니다'],
  '直接访问': ['直接訪問', 'Direct', '直接アクセス', '직접 방문'],
  '快速生成推广追踪链接': ['快速產生推廣追蹤連結', 'Promo UTM Link Builder', 'プロモーション用UTMリンク生成', '홍보용 UTM 추적 링크 생성'],
  '微信朋友圈 / 群': ['微信朋友圈 / 群', 'WeChat', 'WeChat', '위챗'],
  '小红书': ['小紅書', 'Xiaohongshu', '小紅書', '샤오홍슈'],
  'B站': ['B站', 'Bilibili', 'Bilibili', '빌리빌리'],
  '知乎': ['知乎', 'Zhihu', 'Zhihu', '즈후'],
  '抖音': ['抖音', 'Douyin', 'Douyin', '도우인'],
  '渠道标识 (utm_source)': ['管道標識 (utm_source)', 'Source (utm_source)', '媒体 (utm_source)', '채널 (utm_source)'],
  '活动批次 (utm_campaign)': ['活動批次 (utm_campaign)', 'Campaign (utm_campaign)', '施策 (utm_campaign)', '캠페인 (utm_campaign)'],
  '关键行为转化漏斗': ['關鍵行為轉化漏斗', 'Conversion Funnel', '主要アクション転換ファネル', '핵심 행동 전환 퍼널'],
  '按区间独立访客去重统计': ['按區間獨立訪客去重統計', 'Deduplicated by unique visitors', '期間内ユニーク訪問者ベース', '기간 내 순 방문자 기준'],
  '页面访问': ['頁面訪問', 'Page Views', 'ページ訪問', '페이지 방문'],
  '载入示例 / 模板': ['載入範例 / 範本', 'Template / Demo Loaded', 'テンプレ・デモ読込', '템플릿/데모 불러오기'],
  '自建账本': ['自建帳本', 'Ledger Created', '帳簿を新規作成', '장부 생성'],
  '完成命运签测评': ['完成命運籤測評', 'Fate Quiz Completed', '運命診断を完了', '운명 진단 완료'],
  '生成晒图海报': ['產生曬圖海報', 'Poster Exported', 'ポスター出力', '포스터 저장'],
  '注册云同步账号': ['註冊雲同步帳號', 'Account Registered', 'アカウント登録', '클라우드 계정 가입'],
  '提交意见反馈': ['提交意見回饋', 'Feedback Submitted', 'フィードバック送信', '피드백 제출'],
  '设备形态': ['裝置形態', 'Devices', 'デバイス形態', '기기 유형'],
  '操作系统': ['作業系統', 'OS', 'OS', '운영체제'],
  '浏览器 / 客户端': ['瀏覽器 / 客戶端', 'Browsers / Clients', 'ブラウザ・アプリ', '브라우저 / 앱'],
  '桌面端': ['桌面端', 'Desktop', 'デスクトップ', '데스크톱'],
  '手机端': ['手機端', 'Mobile', 'モバイル', '모바일'],
  '折叠屏 / Duo': ['摺疊屏 / Duo', 'Foldable / Duo', '折りたたみ / Duo', '폴더블 / Duo'],
  '平板端': ['平板端', 'Tablet', 'タブレット', '태블릿'],
  '待处理': ['待處理', 'New', '未対応', '대기'],
  '处理中': ['處理中', 'In Progress', '対応中', '처리 중'],
  '已解决': ['已解決', 'Resolved', '解決済', '해결됨'],
  '已忽略': ['已忽略', 'Ignored', '対象外', '무시됨'],
  '全部类型': ['全部類型', 'All Categories', '全カテゴリ', '모든 유형'],
  '搜索反馈内容或联系方式': ['搜尋回饋內容或聯繫方式', 'Search feedback or contact...', '内容や連絡先で検索...', '피드백 내용 또는 연락처 검색...'],
  '当前筛选条件下暂无用户反馈': [
    '目前篩選條件下暫無使用者回饋',
    'No feedback matches the current filter',
    '該当するフィードバックはありません',
    '조건에 맞는 사용자 피드백이 없습니다',
  ],
  '联系方式：': ['聯繫方式：', 'Contact: ', '連絡先：', '연락처: '],
  '登录账号：': ['登入帳號：', 'Account: ', 'アカウント：', '계정: '],
  '填写处理备注...': ['填寫處理備註...', 'Add internal note...', '対応メモを入力...', '처리 메모 입력...'],
  '保存备注': ['儲存備註', 'Save Note', 'メモ保存', '메모 저장'],
  '确认删': ['確認刪', 'Confirm', '削除確定', '삭제 확인'],
  '已保存反馈处理状态': ['已儲存回饋處理狀態', 'Feedback status saved', '対応状況を保存しました', '피드백 처리 상태가 저장되었습니다'],
  '保存失败，请重试': ['儲存失敗，請重試', 'Save failed — please retry', '保存に失敗しました', '저장에 실패했습니다'],
  '最近访问流水（最新 30 条）': ['最近訪問流水（最新 30 條）', 'Recent Visits (Latest 30)', '最近の訪問ログ（最新30件）', '최근 방문 기록 (최신 30건)'],
  '不含后台自身访问': ['不含後台自身訪問', 'Excludes admin visits', '管理画面の訪問を除く', '관리자 방문 제외'],
  '暂无访问记录': ['暫無訪問記錄', 'No visits yet', 'まだ訪問記録がありません', '방문 기록이 없습니다'],
  '注册用户列表（最新 25 位）': ['註冊使用者列表（最新 25 位）', 'Registered Users (Latest 25)', '登録ユーザー一覧（最新25名）', '가입 회원 목록 (최신 25명)'],
  '暂无注册用户': ['暫無註冊使用者', 'No registered users yet', '登録ユーザーはまだいません', '가입된 회원이 없습니다'],
  '加载后台数据失败': ['載入後台數據失敗', 'Failed to load admin analytics', '管理データの取得に失敗しました', '관리자 데이터 로드 실패'],
  '一键合并现金至起算现金': ['一鍵合併現金至起算現金', 'Merge cash into Starting Cash', '現金を開始残高へ統合', '현금을 시작 현금으로 병합'],
  '更新过渡期花费': ['更新過渡期花費', 'Update Pre-Period Spend', '移行期支出を更新', '전환기 지출 업데이트'],
  '全貌': ['全貌', 'Panorama', '全体像', '전체 현황'],
  '纯基础底盘': ['純基礎底盤', 'Base Only', '基礎推移', '기본 생활선'],
  '下探拐点': ['下探拐點', 'Cash Dip', '下降ポイント', '하락 변곡점'],
  '假设支出后总资产': ['假設支出後總資產', 'Wealth After What-If', '仮定支出後の総資産', '가정 지출 후 총자산'],
  '过渡期日常': ['過渡期日常', 'Pre-Period Spend', '移行期支出', '전환기 일상'],
  '预算内 · 不重复扣余额': ['預算內 · 不重複扣餘額', 'In budget · No double-deduct', '予算内・二重控除なし', '예산 내 · 중복 차감 없음'],
  '直扣现金（过渡预算 ¥0）': ['直扣現金（過渡預算 0）', 'Direct cash (Pre-budget 0)', '現金直引き（移行予算0）', '현금 직접 차감 (전환 예산 0)'],
  '设过渡预算': ['設過渡預算', 'Set Pre-Budget', '移行予算を設定', '전환 예산 설정'],
  '未设月生活费 · 记账直扣余额': ['未設月生活費 · 記帳直扣餘額', 'No monthly budget · Deducts cash', '月予算未設定・残高直引き', '월 생활비 미설정 · 잔액 직접 차감'],
  '发薪日已预扣整月生活费，预算内记账仅追踪剩余额度，不会二次扣减可用余额': [
    '發薪日已預扣整月生活費，預算內記帳僅追蹤剩餘額度，不會二次扣減可用餘額',
    'Monthly living cost is pre-deducted on payday; logging within budget tracks remaining allowance without deducting cash twice.',
    '給料日に月間生活費を先行控除済みのため、予算内の記録は残枠追跡のみで二重引き落としされません。',
    '급여일에 월 생활비가 선차감되므로 예산 내 지출 기록은 잔여 한도만 추적하며 잔액이 중복 차감되지 않습니다.',
  ],
  '过渡期预算内记账仅追踪剩余额度，不会二次扣减起算现金': [
    '過渡期預算內記帳僅追蹤剩餘額度，不會二次扣減起算現金',
    'Logging within the pre-period budget tracks remaining allowance without deducting starting cash twice.',
    '移行期予算内の記録は残枠追跡のみで開始残高から二重控除されません。',
    '전환기 예산 내 기록은 잔여 한도만 추적하며 시작 현금이 중복 차감되지 않습니다.',
  ],
  '尚未到首次发薪扣生活费日，且过渡期预算为 0，每笔消费会直接扣减起算现金': [
    '尚未到首次發薪扣生活費日，且過渡期預算為 0，每筆消費會直接扣減起算現金',
    'Before your first payday living deduction (with 0 pre-period budget), each logged expense directly deducts from starting cash.',
    '初回給料日の生活費控除前で移行予算が0のため、記録ごとに開始残高から直接差し引かれます。',
    '첫 급여 생활비 차감 전이며 전환 예산이 0원이므로, 기록할 때마다 시작 현금에서 직접 차감됩니다.',
  ],
  '随时可离职 · 扛3月空窗': ['隨時可離職 · 扛3月空窗', 'Resign-Ready · 3m Gap', 'いつでも退職可・3ヶ月耐性', '퇴사 가능 · 3개월 버팀'],
  '设目标资产': ['設目標資產', 'Set Wealth Goal', '目標資産を設定', '목표 자산 설정'],
  '空窗目标：': ['空窗目標：', 'Gap Target:', '無職期間：', '공백 기간:'],
  '3个月换工作': ['3個月換工作', '3m Job Switch', '3ヶ月転職', '3개월 이직'],
  '6个月休整': ['6個月休整', '6m Recharge', '6ヶ月休養', '6개월 휴식'],
  '12个月 Gap': ['12個月 Gap', '12m Gap Year', '12ヶ月Gap', '12개월 갭이어'],
  '主动裸辞': ['主動裸辭', 'Voluntary Quit', '自己都合退職', '자발적 퇴사'],
  '含 N+1 赔偿': ['含 N+1 賠償', 'With N+1 Severance', '退職補償 N+1 あり', 'N+1 퇴직보상 포함'],
  '空窗期暂停定投': ['空窗期暫停定投', 'Pause DCA During Gap', '無職期間は積立停止', '공백기 적립 일시중지'],
  '离职起始月': ['離職起始月', 'Departure Month', '退職月', '퇴사 월'],
  '空窗月数': ['空窗月數', 'Gap (mo)', '無職月数', '공백 개월'],
  '离职补偿 / N+1': ['離職補償 / N+1', 'Severance / N+1', '退職補償 / N+1', '퇴직 보상 / N+1'],
  '期间收入保留 %': ['期間收入保留 %', 'Income Kept %', '収入維持率 %', '소득 유지율 %'],
  '非房租开支缩减 %': ['非房租開支縮減 %', 'Living Cut %', '生活費削減 %', '생활비 절감 %'],
  '填入该月验证': ['填入該月驗證', 'Test This Month', 'この月で検証', '이 달로 검증'],
  '薪资政策变动 / 未来调薪': ['薪資政策變動 / 未來調薪', 'Salary Shifts & Policy Changes', '給与改定・社会保険変動', '급여 변동 / 보험·세금 변경'],
  '记录调薪 / 社保变动': ['記錄調薪 / 社保變動', 'Add Salary / Policy Shift', '昇給・社保変更を記録', '급여/보험 변동 기록'],
  '社保上调 -¥500': ['社保上調 -500', 'Payroll Tax -500', '社保増 -500', '보험료 인상 -500'],
  '降薪 -15%': ['降薪 -15%', 'Pay Cut -15%', '減給 -15%', '감봉 -15%'],
  '跳槽 +20%': ['跳槽 +20%', 'Job Hop +20%', '転職 +20%', '이직 +20%'],
  '每年普调 +5%': ['每年普調 +5%', 'Annual +5%/yr', '年率 +5%', '매년 +5%'],
  '生效月份（保留历史月）': ['生效月份（保留歷史月）', 'Effective Month (Keeps Past)', '適用開始月（過去保持）', '적용 월 (과거 유지)'],
  '每月变动额（负=减少）': ['每月變動額（負=減少）', 'Monthly Delta (- = Cut)', '月額変動（負＝減額）', '월 변동액 (- 감소)'],
  '-500 或 +1500': ['-500 或 +1500', '-500 or +1500', '-500 または +1500', '-500 또는 +1500'],
  '变动原因（如：7月社保基数上调 / 晋升调薪）': [
    '變動原因（如：7月社保基數上調 / 晉升調薪）',
    'Reason (e.g. Social security hike / Raise)',
    '理由（例：社会保険料改定・昇給）',
    '사유 (예: 4대보험 인상 / 연봉 인상)',
  ],
  '应用此薪资变动': ['套用此薪資變動', 'Apply Salary Shift', 'この給与変動を適用', '급여 변동 적용'],
  '社保/政策调整': ['社保/政策調整', 'Payroll / Policy Shift', '社保・制度改定', '보험/정책 조정'],
  '社保/个税上调': ['社保/個稅上調', 'Payroll Tax Hike', '社保・税率引上げ', '보험/세금 인상'],
  '行业降薪 -15%': ['行業降薪 -15%', 'Pay Cut -15%', '減給 -15%', '감봉 -15%'],
  '跳槽涨薪 +20%': ['跳槽漲薪 +20%', 'Job Hop +20%', '転職昇給 +20%', '이직 인상 +20%'],
  '年度普调 +5%/年': ['年度普調 +5%/年', 'Annual Raise +5%/yr', '年次昇給 +5%/年', '연간 인상 +5%/년'],
  '岁': ['歲', 'yrs', '歳', '세'],
  '目标资产导航 · 投资节奏反推': ['目標資產導航 · 投資節奏反推', 'Wealth Goal Navigator · Pacing Solver', '目標資産ナビ・投資ペース逆算', '목표 자산 내비게이터 · 투자 페이스 역산'],
  '基于真实日级账本与债务周期，在全程不断流前提下反推可达标的投资节奏': [
    '基於真實日級帳本與債務週期，在全程不斷流前提下反推可達標的投資節奏',
    'Reverse-solves cashflow-safe investment pacing around your real debts and living bills.',
    '実際の債務や生活費を踏まえ、資金ショートなしで目標達成する投資ペースを逆算します。',
    '실제 부채와 생활비 흐름을 반영해 자금 공백 없이 목표에 도달하는 투자 페이스를 역산합니다.',
  ],
  '预期达成年龄': ['預期達成年齡', 'Target Age', '目標年齢', '목표 연령'],
  '预期达成月份（在起算设置填生日可按岁数）': [
    '預期達成月份（在起算設定填生日可按歲數）',
    'Target Month (Add birth date in Baseline for age)',
    '目標月（初期設定で生年月日を入れると年齢指定可）',
    '목표 월 (기준 설정에 생일 입력 시 나이 지정 가능)',
  ],
  '预期总净资产目标': ['預期總淨資產目標', 'Target Total Net Worth', '目標純資産額', '목표 총순자산'],
  '现金 + 投资 − 负债': ['現金 + 投資 − 負債', 'Cash + Investments − Debt', '現金＋投資−負債', '현금 + 투자 − 부채'],
  '目标总资产': ['目標總資產', 'Target Net Worth', '目標純資産', '목표 총자산'],
  '当前轨迹预计': ['目前軌跡預計', 'Current Trajectory', '現ペース予測', '현재 추이 예상'],
  '自然达标时点': ['自然達標時點', 'Natural Reach', '自然達成時期', '자연 달성 시점'],
  '超出推演': ['超出推演', 'Beyond Horizon', '予測範囲外', '예측 범위 초과'],
  '需调节奏': ['需調節奏', 'Needs Pacing', 'ペース調整要', '페이스 조정 필요'],
  '方案 A · 债务感知阶梯定投': ['方案 A · 債務感知階梯定投', 'Plan A · Debt-Aware Staged DCA', '案A・債務連動ステップ積立', '안 A · 부채 연동 단계별 적립'],
  '全程不断流': ['全程不斷流', 'Always Solvent', 'ショートなし', '전 기간 흑자'],
  '需补缓冲': ['需補緩衝', 'Needs Buffer', '緩衝が必要', '버퍼 필요'],
  '一键应用到「投资规划」': ['一鍵套用到「投資規劃」', 'Apply to Investment Plan', '「投資計画」へ一括反映', '「투자 계획」에 일괄 적용'],
  '方案 B · 结余比例动态定投': ['方案 B · 結餘比例動態定投', 'Plan B · Dynamic Surplus % DCA', '案B・余剰比率ダイナミック積立', '안 B · 월 잉여 비율 자동 투자'],
  '随月结余自动伸缩': ['隨月結餘自動伸縮', 'Auto-Scales With Surplus', '余剰に応じて自動調整', '잉여에 따라 자동 조절'],
  '建议月末结余投入比例': ['建議月末結餘投入比例', 'Recommended Surplus Ratio', '推奨する月末余剰の積立比率', '권장 월말 잉여 투자 비율'],
  '方案 C · 调整投资组合年化': ['方案 C · 調整投資組合年化', 'Plan C · Target Annual Return', '案C・期待利回りの見直し', '안 C · 목표 연 수익률 조정'],
  '当前投入下所需年化': ['目前投入下所需年化', 'Required Annual Return', '現積立で必要な年率', '현재 적립 기준 필요 연율'],
  '稳健固收': ['穩健固收', 'Conservative', '堅実・債券型', '안정 채권형'],
  '股债宽基平衡': ['股債寬基平衡', 'Balanced Index', '株債バランス', '주식·채권 균형'],
  '进取权益 · 波动较大': ['進取權益 · 波動較大', 'Growth · Volatile', '積極株式・変動大', '성장주 · 변동성 큼'],
  '高风险 · 不建议单靠收益硬赌': ['高風險 · 不建議單靠收益硬賭', 'High Risk · Do Not Chase Yield', '高リスク・利回り頼み非推奨', '고위험 · 수익률 의존 비권장'],
  '方案 D · 稳健收益 + 增收/节流': ['方案 D · 穩健收益 + 增收/節流', 'Plan D · Steady Return + Boost Savings', '案D・堅実利回り＋増収/節約', '안 D · 안정 수익 + 저축 증액'],
  '每月需多留出结余': ['每月需多留出結餘', 'Extra Monthly Savings Needed', '毎月さらに必要な余剰', '월 추가 저축 필요액'],
  '当前收支结余已足够支撑该目标': ['目前收支結餘已足夠支撐該目標', 'Your current cashflow already supports this goal', '現在の収支で目標達成可能です', '현재 현금흐름으로 충분히 달성 가능합니다'],
  '建议组合提升收入与适当延长目标年限': ['建議組合提升收入與適當延長目標年限', 'Combine income growth with a longer timeline', '収入増と目標時期の調整を併用推奨', '소득 증대와 목표 기간 연장을 병행 권장'],
  '清除目标靶点': ['清除目標靶點', 'Clear Goal Pin', '目標ピンを削除', '목표 핀 제거'],
  '钉上目标后，全貌主图会实时显示金色靶点与达成进度': [
    '釘上目標後，全貌主圖會即時顯示金色靶點與達成進度',
    'Pinning adds a gold target marker directly on your Panorama chart.',
    'ピン留めすると全体像チャート上に金色ターゲットが表示されます。',
    '고정하면 전체 현황 차트에 골드 목표 마커가 표시됩니다.',
  ],
  '钉在全貌主图上': ['釘在全貌主圖上', 'Pin on Panorama Chart', '全体像チャートに固定', '전체 현황 차트에 고정'],
  '清债高压期': ['清債高壓期', 'Debt-Payoff Phase', '返済集中期', '부채 상환 집중기'],
  '减负爬坡期': ['減負爬坡期', 'Debt-Relief Phase', '返済軽減期', '부채 완화기'],
  '无债冲刺期': ['無債衝刺期', 'Debt-Free Sprint', '無借金加速期', '무부채 가속기'],
  '清债后冲刺期': ['清債後衝刺期', 'Post-Debt Sprint', '完済後加速期', '상환 후 가속기'],
  '分期过渡期': ['分期過渡期', 'Installment Phase', '分割払い期', '할부 전환기'],
  '全程定投期': ['全程定投期', 'Full-Horizon DCA', '全期間積立', '전 기간 적립'],
  '已钉上目标资产靶点': ['已釘上目標資產靶點', 'Wealth goal pinned to Panorama chart', '目標資産ピンを設定しました', '목표 자산 핀이 고정되었습니다'],
  '已清除目标资产靶点': ['已清除目標資產靶點', 'Wealth goal pin removed', '目標資産ピンを削除しました', '목표 자산 핀이 해제되었습니다'],
  '已应用目标投资节奏到「投资规划」': [
    '已套用目標投資節奏到「投資規劃」',
    'Applied goal investment pacing to Investment Plan',
    '目標投資ペースを「投資計画」に反映しました',
    '목표 투자 페이스가 「투자 계획」에 적용되었습니다',
  ],
  '已将调薪与定投组合写入账本（可随时撤销）': [
    '已將調薪與定投組合寫入帳本（可隨時撤銷）',
    'Applied salary + DCA combo plan (1-click Undo available)',
    '昇給＋積立プランを反映しました（いつでも元に戻せます）',
    '급여 인상 + 적립 조합을 원장에 적용했습니다 (실행 취소 가능)',
  ],
  '节奏已达标': ['節奏已達標', 'On Track', '順調に達成見込み', '순조롭게 달성 가능'],
  '资金利用率可提升': ['資金利用率可提升', 'Idle Cash Opportunity', '余剰資金の活用余地あり', '유휴 현금 활용 여력'],
  '收入天花板': ['收入天花板', 'Income Ceiling', '収入の上限ボトルネック', '소득 상한선 병목'],
  '开支占比偏高': ['開支佔比偏高', 'High Spend Ratio', '支出比率が高め', '지출 비중 높음'],
  '收入与定投双杠杆': ['收入與定投雙槓桿', 'Income + DCA Dual Lever', '収入・積立の両輪が必要', '소득·적립 동시 레버'],
  '总到手入账': ['總到手入帳', 'Total Take-Home', '総手取り収入', '총 실수령 수입'],
  '− 清完负债': ['− 清完負債', '− Debt Payoff', '− 債務完済', '− 부채 상환'],
  '− 房租生活': ['− 房租生活', '− Rent & Living', '− 家賃・生活費', '− 주거·생활비'],
  '− 礼节/特殊': ['− 禮節/特殊', '− Gifts & Special', '− 特別・交際費', '− 특별/경조사비'],
  '= 纯本金上限': ['= 純本金上限', '= Principal Cap', '= 元本上限', '= 순 원금 상한'],
  '实战破局组合路径（经全账本实算可真正达标）': [
    '實戰破局組合路徑（經全帳本實算可真正達標）',
    'Verified Breakthrough Combo Paths (Reaches Goal)',
    '目標達成できる実践コンボ案（全帳簿検証済）',
    '실제 달성 가능한 돌파 조합 경로 (전 원장 검증 완료)',
  ],
  '一键写入后均支持撤销': ['一鍵寫入後均支援撤銷', 'All 1-click actions support Undo', '反映後もワンクリックで取消可', '적용 후 언제든 실행 취소 가능'],
  '组合 1 · 跳槽/晋升 + 均衡定投': ['組合 1 · 跳槽/晉升 + 均衡定投', 'Combo 1 · Raise / Job Hop + Balanced DCA', 'コンボ1・昇給/転職＋バランス積立', '조합 1 · 이직/승진 + 균형 적립'],
  '组合 2 · 年度涨薪 + 稳健复利': ['組合 2 · 年度漲薪 + 穩健複利', 'Combo 2 · Annual Raise + Steady DCA', 'コンボ2・毎年昇給＋堅実複利', '조합 2 · 연간 인상 + 안정 복리'],
  '组合 3 · 不强卷，用时间换空间': ['組合 3 · 不強捲，用時間換空間', 'Combo 3 · Keep Pace, Trade Time', 'コンボ3・無理せず時間を味方に', '조합 3 · 무리 없이 시간 활용'],
  '一键写入试算': ['一鍵寫入試算', 'Apply & Preview', '一括反映して試算', '일괄 적용해 시뮬레이션'],
  '一键写入年度涨薪': ['一鍵寫入年度漲薪', 'Apply Annual Raise', '年次昇給を反映', '연간 인상 적용'],
  '零压力稳步跨线': ['零壓力穩步跨線', 'Zero-stress steady crossing', '無理なく着実に達成', '부담 없이 안정적 달성'],
  '单项投资与收支杠杆参考': ['單項投資與收支槓桿參考', 'Single-Lever Breakdown Reference', '単一レバー別の試算参考', '단일 레버별 시산 참고'],
  '你的收入底子足够达标，只需提高清债后的结余定投比例（或启用阶梯定投）即可在不断流前提下冲线': [
    '你的收入底子足夠達標，只需提高清債後的結餘定投比例（或啟用階梯定投）即可在不斷流前提下衝線',
    'Your income already supports this goal — raising post-debt surplus DCA hits the mark without running dry.',
    '現在の収入基盤で達成可能です。完済後の余剰積立比率を上げるだけでショートなく到達できます。',
    '현재 소득 기반으로도 충분합니다. 부채 상환 후 잉여 적립 비율을 높이면 자금 공백 없이 달성 가능합니다.',
  ],
  '阶段目标反推': ['階段目標反推', 'Goal Planner', '目標資産プラン', '목표 자산 플랜'],
  '早退与养老金': ['早退與養老金', 'Early Retire & Pension', '早期リタイア・年金', '조기 은퇴·연금'],
  '刷卡/分期能花吗': ['刷卡/分期能花嗎', 'Card / Installment Check', '分割・カード可否診断', '카드·할부 가능 진단'],
  '买车/裸辞/大额沙盘': ['買車/裸辭/大額沙盤', 'Big Move / Quit Sandbox', '大型出費・退職試算', '큰 지출·퇴사 시뮬레이션'],
  '节点': ['節點', 'Nodes', '節目', '시점'],
  '其他自动轨迹节点（点按解剖）': ['其他自動軌跡節點（點按解剖）', 'More milestones (click to inspect)', 'その他の節目（クリックで詳細）', '기타 자동 시점 (클릭해 상세)'],
  '其他自动轨迹节点': ['其他自動軌跡節點', 'More milestones', 'その他の節目', '기타 자동 시점'],
  '消费/大额沙盘': ['消費/大額沙盤', 'Spend & Move Sandbox', '出費・決断サンドボックス', '소비·결정 시뮬레이터'],
  '输金额秒看虚线': ['輸金額秒看虛線', 'Type amount for live line', '金額入力で即プレビュー', '금액 입력 시 즉시 점선 비교'],
  '薪资变动与调薪计划': ['薪資變動與調薪計畫', 'Salary Shifts & Raises', '給与変動・昇給プラン', '급여 변동 및 인상 계획'],
  '添加调薪 / 断档': ['新增調薪 / 斷檔', 'Add Shift / Gap', '昇給・休職を追加', '인상 / 공백 추가'],
  '停薪断档 ¥0': ['停薪斷檔 ¥0', 'Unpaid Gap ¥0', '無給期間 ¥0', '무급 공백 ¥0'],
  '停薪/退休断档': ['停薪/退休斷檔', 'Unpaid / Retire Gap', '休職・退職期間', '무급/은퇴 공백'],
  '停薪 ¥0': ['停薪 ¥0', 'Paused ¥0', '無給 ¥0', '무급 ¥0'],
  '结束月份（留空=长期）': ['結束月份（留空=長期）', 'End Month (blank = ongoing)', '終了月（空欄=継続）', '종료월 (비우면 계속)'],
  '变动说明': ['變動說明', 'Note', '変動メモ', '변동 사유'],
  '如：社保上调 / 调薪': ['如：社保上調 / 調薪', 'e.g. Tax / Raise', '例：社保改定・昇給', '예: 보험료 인상 / 연봉 조정'],
  '进阶规划（起止月份 / 单月覆写）': ['進階規劃（起止月份 / 單月覆寫）', 'Advanced (Active Range / Month Overrides)', '詳細設定（期間・単月上書き）', '고급 설정 (적용 기간 / 월별 덮어쓰기)'],
  '已设区间': ['已設區間', 'Date range set', '期間設定済', '기간 설정됨'],
  '账本健康 · 无隐患': ['帳本健康 · 無隱患', 'Ledger Healthy', '帳簿ヘルス良好', '원장 상태 양호'],
  '展开体检与清偿': ['展開體檢與清償', 'Audit & Payoff', '診断・完済計画を開く', '진단 및 상환 계획 열기'],
  '债务省息路线': ['債務省息路線', 'Debt Payoff Plan', '債務節約プラン', '부채 절약 로드맵'],
  '债务清偿优先级路线图': ['債務清償優先級路線圖', 'Debt Payoff Priority Roadmap', '債務完済優先ロードマップ', '부채 상환 우선순위 로드맵'],
  '随时可离职': ['隨時可離職', 'Ready to Quit', 'いつでも退職可', '언제든 퇴사 가능'],
  '方案 PK 对比': ['方案 PK 對比', 'Compare Plans', 'プラン比較', '플랜 비교'],
  '平行宇宙方案 PK': ['平行宇宙方案 PK', 'Parallel Scenario PK', 'パラレルプラン比較', '평행 시나리오 비교'],
  '拍板采用此方案': ['拍板採用此方案', 'Adopt This Plan', 'この案を採用', '이 플랜 채택'],
  '联动/互斥': ['聯動/互斥', 'Link / Mutex', '連動・排他', '연동/배타'],
  '互斥方案组（同组内只能启用一个，如买房 vs 租房）': [
    '互斥方案組（同組內只能啟用一個，如買房 vs 租房）',
    'Exclusive Set (only 1 active, e.g. Buy vs Rent)',
    '排他グループ（同グループ内1案のみ有効）',
    '배타 시나리오 그룹 (한 번에 1개만 활성)',
  ],
  '不设互斥（可自由叠加）': ['不設互斥（可自由疊加）', 'Independent (stack freely)', '排他なし（重ね掛け可）', '배타 없음 (자유 중첩)'],
  '互斥组 A（住房/买房决策）': ['互斥組 A（住房/買房決策）', 'Exclusive Set A (Housing)', '排他グループA（住宅）', '배타 그룹 A (주거/매수)'],
  '互斥组 B（购车/大额决策）': ['互斥組 B（購車/大額決策）', 'Exclusive Set B (Vehicle / Major)', '排他グループB（車・大型）', '배타 그룹 B (차량/대형)'],
  '互斥组 C（职业/投资路线）': ['互斥組 C（職業/投資路線）', 'Exclusive Set C (Career / Investing)', '排他グループC（仕事・投資）', '배타 그룹 C (커리어/투자)'],
  '替代生效月份（留空=自动按本组最早条目月份）': [
    '替代生效月份（留空=自動按本組最早條目月份）',
    'Replace From Month (blank = auto earliest in group)',
    '置換開始月（空欄=グループ最古月に自動連動）',
    '대체 시작월 (비우면 그룹 최초 항목월 자동 적용)',
  ],
  '启用本规划组时，自动停用以下基础条目（如开启买房方案自动停付房租）：': [
    '啟用本規劃組時，自動停用以下基礎條目（如開啟買房方案自動停付房租）：',
    'Auto-suppress these base entries when this group is ON (e.g. stop Rent when buying a home):',
    'このグループ有効時に自動停止する基本項目（例：マイホーム案ONで家賃停止）：',
    '이 그룹 활성화 시 자동 중지할 기본 항목 (예: 매수 플랜 ON 시 월세 중지):',
  ],
  '滚动推演 · 现实校准与偏差复盘': [
    '滾動推演 · 現實校準與偏差復盤',
    'Rolling Forecast · Balance Calibration & Variance',
    'ローリング予測・残高キャリブレーション',
    '롤링 예측 · 실제 잔액 보정 및 편차 복기',
  ],
  '填今天实际余额，保留历史轨迹并从真实余额无缝向前滚动推演': [
    '填今天實際餘額，保留歷史軌跡並從真實餘額無縫向前滾動推演',
    'Enter today’s real balance to freeze history and roll future forecasts forward seamlessly',
    '本日の実残高を入力し、履歴を保持したまま未来予測をシームレスに更新',
    '오늘 실제 잔액을 입력하면 과거 이력을 유지한 채 미래 예측이 자동 롤링됩니다',
  ],
  '清除滚动锚点': ['清除滾動錨點', 'Clear Anchor', 'アンカー解除', '앵커 삭제'],
  '滚动锚点（冻结历史 · 推荐）': ['滾動錨點（凍結歷史 · 推薦）', 'Rolling Anchor (Freeze History · Recommended)', 'ローリング基準点（履歴保持・推奨）', '롤링 앵커 (이력 유지 · 추천)'],
  '直接调整起算现金': ['直接調整起算現金', 'Shift Starting Cash', '開始残高を直接調整', '시작 현금 직접 조정'],
  '原计划当日预期余额': ['原計畫當日預期餘額', 'Planned Balance on Date', '当初予測残高', '원래 계획 예상 잔액'],
  '偏差归因备注（选填）': ['偏差歸因備註（選填）', 'Variance Note (Optional)', '差異メモ（任意）', '편차 사유 메모 (선택)'],
  '如：本月少聚餐两次 / 临时修车多花 2400 / 收到项目奖金': [
    '如：本月少聚餐兩次 / 臨時修車多花 2400 / 收到項目獎金',
    'e.g. Car repair 2,400 / project bonus received',
    '例：車の修理2,400 / プロジェクト賞与',
    '예: 차량 수리 2,400 / 프로젝트 보너스 수령',
  ],
  '期间已记日常消费': ['期間已記日常消費', 'Logged Daily Spend', '期間内の記録支出', '기간 내 기록 일상지출'],
  '滚动锚点': ['滾動錨點', 'Rolling Anchor', 'ローリング点', '롤링 앵커'],
  '锁定锚点并滚动推演': ['鎖定錨點並滾動推演', 'Lock Anchor & Roll Forward', '基準点を確定し更新', '앵커 확정 및 롤링 예측'],
  '已清除滚动推演锚点': ['已清除滾動推演錨點', 'Rolling forecast anchor cleared', 'ローリング基準点を解除しました', '롤링 예측 앵커가 삭제되었습니다'],
  '已更新串联多阶段目标时间线': ['已更新串聯多階段目標時間線', 'Chained life goals updated', '連続ライフ目標を更新しました', '연쇄 생애 목표 타임라인이 업데이트되었습니다'],
  '单目标破局反推': ['單目標破局反推', 'Single Goal Solver', '単一目標逆算', '단일 목표 역산'],
  '串联多目标时间线': ['串聯多目標時間線', 'Chained Multi-Goals', '連続ライフ目標', '연쇄 다중 목표'],
  '把人生连续阶段的大目标（如「30岁 留15万买车/结婚（扣现金）→ 34岁 攒60万首付 → 45岁 200万自由垫」）串在一条时间线上：前序专项支出扣除现金流后，系统自动测算对后续每一个目标的多米诺推迟效应。': [
    '把人生連續階段的大目標（如「30歲 留15萬買車/結婚（扣現金）→ 34歲 攢60萬首付 → 45歲 200萬自由墊」）串在一條時間線上：前序專項支出扣除現金流後，系統自動測算對後續每一個目標的多米諾推遲效應。',
    'Chain sequential life milestones (e.g. Car/Wedding -> Downpayment -> Financial Cushion) on one timeline: earlier cash spends automatically ripple into exact domino delays on later goals.',
    '人生の連続マイルストーン（車・結婚→頭金→自由資金）を1本の軸で管理。先行支出による後続目標へのドミノ遅延を自動算出します。',
    '인생의 연속 목표(결혼/차량 → 계약금 → 자유 자금)를 한 타임라인에 연결합니다. 선행 현금 지출이 후속 목표에 미치는 도미노 지연을 자동 계산합니다.',
  ],
  '专项扣现金': ['專項扣現金', 'Cash Spend (Deducted)', '現金控除あり', '현금 차감'],
  '现金检验': ['現金檢驗', 'Cash Check', '現金チェック', '현금 점검'],
  '按期可达成': ['按期可達成', 'On Schedule', '予定通り達成', '예정대로 달성'],
  '此笔扣款当月将触发活期断流': ['此筆扣款當月將觸發活期斷流', 'Cash spend triggers negative cashflow in target month', 'この支出月に現金不足が発生します', '이 지출월에 현금 부족이 발생합니다'],
  '快速添加阶段目标：': ['快速新增階段目標：', 'Quick presets:', 'クイック追加：', '빠른 프리셋:'],
  '买车/结婚基金': ['買車/結婚基金', 'Car / Wedding Fund', '車・結婚資金', '차량/결혼 자금'],
  '买房首付目标': ['買房首付目標', 'Home Downpayment', '住宅頭金', '주택 계약금'],
  '百万净资产里程碑': ['百萬淨資產里程碑', '1M Net Worth Milestone', '純資産100万達成', '순자산 100만 달성'],
  '目标名称，如：买房首付': ['目標名稱，如：買房首付', 'Goal name, e.g. Home Downpayment', '目標名（例：住宅頭金）', '목표 이름 (예: 주택 계약금)'],
  '目标金额 (¥)': ['目標金額 (¥)', 'Target Amount', '目標額', '목표 금액'],
  '岁达成': ['歲達成', 'yrs old', '歳で達成', '세 달성'],
  '专项现金支出': ['專項現金支出', 'Cash Spend Goal', '現金支出目標', '현금 지출 목표'],
  '总净资产里程碑': ['總淨資產里程碑', 'Net Worth Milestone', '純資産目標', '순자산 목표'],
  '实扣现金流（测多米诺推迟）': ['實扣現金流（測多米諾推遲）', 'Deduct from cashflow (domino test)', '現金控除して連鎖遅延を試算', '현금 흐름 차감 (도미노 테스트)'],
  '加入时间线': ['加入時間線', 'Add to Timeline', 'タイムライン追加', '타임라인에 추가'],
  '进阶规划（专业房贷本息 / LPR / 提前还本 / 阶段月供）': [
    '進階規劃（專業房貸本息 / LPR / 提前還本 / 階段月供）',
    'Advanced (Pro Mortgage / LPR / Prepayment / Payment Stages)',
    '詳細設定（住宅ローン元利・LPR・繰上返済・段階支払）',
    '고급 설정 (주택담보대출 원리금 / LPR / 중도상환 / 단계 납부)',
  ],
  '本息精算': ['本息精算', 'Amortized', '元利精算', '원리금 정산'],
  'LPR分段': ['LPR分段', 'LPR Stages', 'LPR段階', 'LPR 단계'],
  '房贷 / 贷款本息精算（选填 · 填剩余本金即启用）': [
    '房貸 / 貸款本息精算（選填 · 填剩餘本金即啟用）',
    'Pro Mortgage Amortization (Optional · enter principal to enable)',
    '住宅ローン元利精算（任意・残元本入力で有効化）',
    '전문 대출 원리금 정산 (선택 · 잔여 원금 입력 시 활성)',
  ],
  '剩余本金 (¥)': ['剩餘本金 (¥)', 'Remaining Principal', '残元本', '잔여 원금'],
  '留空=按上方固定月供': ['留空=按上方固定月供', 'Blank = fixed monthly payment', '空欄=上の固定月額を使用', '비우면 위 고정 월납부액 사용'],
  '如 3.6': ['如 3.6', 'e.g. 3.6', '例 3.6', '예: 3.6'],
  '等额本金（月供递减）': ['等額本金（月供遞減）', 'Equal Principal (Declining)', '元金均等（月額逓減）', '원금균등 (월납 감소)'],
  '公积金月冲抵 (¥)': ['公積金月沖抵 (¥)', 'Housing Fund Monthly Offset', '公積金月額充当', '주택기금 월 상계'],
  'LPR 利率分段调整（选填）': ['LPR 利率分段調整（選填）', 'LPR Rate Stages (Optional)', 'LPR段階金利（任意）', 'LPR 단계별 금리 (선택)'],
  '默认按上方单一利率；如预计 LPR 下调可添加新阶段利率': [
    '預設按上方單一利率；如預計 LPR 下調可新增新階段利率',
    'Uses single APR above by default; add stages for expected LPR repricing',
    '既定は上の単一金利。LPR変動を見込む場合は段階を追加できます',
    '기본은 위 단일 금리 적용. 향후 금리 조정 예정 시 단계를 추가하세요',
  ],
  '提前还本「缩期 vs 减月供」对比': [
    '提前還本「縮期 vs 減月供」對比',
    'Prepay Compare: Shorten Term vs Reduce Payment',
    '繰上返済「期間短縮 vs 返済額軽減」比較',
    '중도상환 「기간 단축 vs 월납 감액」 비교',
  ],
  '缩短年限（更省息）': ['縮短年限（更省息）', 'Shorten Term (Max Interest Saved)', '期間短縮（利息節約大）', '기간 단축 (이자 절약 최대)'],
  '减少月供（现金流更松）': ['減少月供（現金流更鬆）', 'Reduce Payment (Easier Cashflow)', '返済額軽減（資金繰り楽）', '월납 감액 (현금흐름 여유)'],
  '选择信用卡（自动按账单日/还款日算免息期）': [
    '選擇信用卡（自動按帳單日/還款日算免息期）',
    'Select Credit Card (Auto statement/due grace period)',
    'クレジットカード選択（締日・支払日から自動算出）',
    '신용카드 선택 (결제일·상환일 자동 계산)',
  ],
  '手动指定还卡月份/日期': ['手動指定還卡月份/日期', 'Manual repay month/day', '返済月・日を手動指定', '상환월/일 직접 지정'],
  '进阶资产与账户': ['進階資產與帳戶', 'Advanced Assets & Accounts', '詳細資産・口座管理', '고급 자산 및 계좌'],
  '房产 · 公积金 · 信用卡 · 定期 · 伴侣': [
    '房產 · 公積金 · 信用卡 · 定期 · 伴侶',
    'Property · Fund · Cards · Deposits · Partner',
    '不動産・公積金・カード・定期・配偶者',
    '부동산 · 기금 · 카드 · 예금 · 배우자',
  ],
  '房产估值 / 公积金自动提取 / 多张信用卡账单日 / 定期存款 / 家庭伴侣': [
    '房產估值 / 公積金自動提取 / 多張信用卡帳單日 / 定期存款 / 家庭伴侶',
    'Property equity / Auto Housing Fund / Multi-card billing cycles / Term deposits / Household partner',
    '不動産評価 / 公積金自動引出 / 複数カード締日 / 定期預金 / 世帯パートナー',
    '부동산 자산 / 기금 자동 인출 / 다중 카드 결제일 / 정기예금 / 가구 배우자',
  ],
  '公积金自动提取': ['公積金自動提取', 'Auto Housing Fund', '公積金自動引出', '기금 자동 인출'],
  '家庭双成员': ['家庭雙成員', 'Household Couple', '世帯2名モード', '부부/2인 가구'],
  '按需配置': ['按需配置', 'Configure', '設定を開く', '선택 설정'],
  '房产/固定资产': ['房產/固定資產', 'Property / Assets', '不動産・固定資産', '부동산/고정자산'],
  '公积金账户': ['公積金帳戶', 'Housing Fund', '公積金口座', '주택기금 계좌'],
  '多张信用卡': ['多張信用卡', 'Credit Cards', 'クレジットカード', '다중 신용카드'],
  '定期/锁定资金': ['定期/鎖定資金', 'Term Deposits', '定期・ロック資金', '정기예금/잠금자금'],
  '开': ['開', 'ON', 'ON', 'ON'],
  '房产': ['房產', 'Property', '不動産', '부동산'],
  '车辆': ['車輛', 'Vehicle', '車両', '차량'],
  '其他资产': ['其他資產', 'Other Asset', 'その他資産', '기타 자산'],
  '暂停': ['暫停', 'Pause', '一時停止', '일시중지'],
  '资产名，如：广州自住房': ['資產名，如：廣州自住房', 'Asset name, e.g. Primary Home', '資産名（例：マイホーム）', '자산명 (예: 자가 주택)'],
  '当前估值 (¥)': ['當前估值 (¥)', 'Market Value', '現在評価額', '현재 평가액'],
  '年涨跌% (如1.5/-12)': ['年漲跌% (如1.5/-12)', 'Annual % (e.g. 1.5 / -12)', '年率% (例 1.5 / -12)', '연 변동% (예: 1.5 / -12)'],
  '购入月（空=已持有）': ['購入月（空=已持有）', 'Buy Month (blank = owned)', '取得月（空欄=保有済）', '취득월 (비우면 보유 중)'],
  '月租金/收益（选填）': ['月租金/收益（選填）', 'Monthly Rent/Yield (Opt.)', '月額賃料・収益（任意）', '월 임대/배당 수익 (선택)'],
  '不绑定规划组': ['不綁定規劃組', 'No Plan Group', 'グループ連携なし', '플랜 그룹 미연동'],
  '添加资产': ['新增資產', 'Add Asset', '資産追加', '자산 추가'],
  '录入房产、车辆等固定资产后，全貌净资产会自动计入估值涨跌与房贷本金偿还形成的真实净值；还可绑定「规划组」做买房方案联动。': [
    '錄入房產、車輛等固定資產後，全貌淨資產會自動計入估值漲跌與房貸本金償還形成的真實淨值；還可綁定「規劃組」做買房方案聯動。',
    'Add properties or vehicles to reflect real Balance Sheet equity (valuation changes minus amortized mortgage principal) and optionally link them to a Plan Group.',
    '不動産や車を追加すると評価変動とローン元本返済を反映した純資産を算出でき、プラン組との連動も可能です。',
    '부동산·차량 등 고정자산을 등록하면 가치 변동과 대출 원금 상환이 반영된 실제 순자산을 계산하며 플랜 그룹과 연동할 수 있습니다.',
  ],
  '开启自动运转后，每月双边缴存会自动累积进公积金余额，并按你设定的周期自动提取回流活期现金或冲抵房贷月供。': [
    '開啟自動運轉後，每月雙邊繳存會自動累積進公積金餘額，並按你設定的週期自動提取回流活期現金或沖抵房貸月供。',
    'When enabled, monthly deposits accrue automatically and withdraw into spendable cash on your cadence or offset monthly mortgage payments.',
    '有効化すると毎月の積立が自動累積し、設定周期で現金へ還流または住宅ローンへ充当されます。',
    '활성화하면 매월 납입액이 자동 누적되고 설정 주기에 따라 현금으로 인출되거나 대출 월납에 상계됩니다.',
  ],
  '开启自动累积与提取': ['開啟自動累積與提取', 'Enable Auto Accrual & Withdraw', '自動積立・引出を有効化', '자동 누적 및 인출 켜기'],
  '当前账户余额 (¥)': ['當前帳戶餘額 (¥)', 'Current Balance', '現在残高', '현재 잔액'],
  '双边月缴存额 (¥/月)': ['雙邊月繳存額 (¥/月)', 'Monthly Accrual', '月額積立合計', '월 납입 합계'],
  '自动提取频率': ['自動提取頻率', 'Withdrawal Cadence', '引出頻度', '자동 인출 주기'],
  '每月自动提取': ['每月自動提取', 'Monthly', '毎月', '매월'],
  '每季提取（3/6/9/12月）': ['每季提取（3/6/9/12月）', 'Quarterly (Mar/Jun/Sep/Dec)', '四半期（3/6/9/12月）', '분기별 (3/6/9/12월)'],
  '仅一次性提取': ['僅一次性提取', 'One-time Lump Sum', '一括1回のみ', '1회 일괄 인출'],
  '单次提取上限 (空=全额)': ['單次提取上限 (空=全額)', 'Max per Withdrawal (blank=all)', '1回上限（空欄=全額）', '1회 인출 상한 (비우면 전액)'],
  '录入各张信用卡的账单日、还款日与信用额度。刷卡消费绑定卡片后，系统按真实账单日精确推算还款日（最长 50 天免息期）并预警爆卡风险。': [
    '錄入各張信用卡的帳單日、還款日與信用額度。刷卡消費綁定卡片後，系統按真實帳單日精確推算還款日（最長 50 天免息期）並預警爆卡風險。',
    'Configure statement day, due day, and credit limit per card for exact grace-period repayment dates and over-limit alerts.',
    '各カードの締日・支払日・利用枠を設定すると、正確な支払日と枠超過アラートを自動計算します。',
    '카드별 결제일·상환일·한도를 등록하면 정확한 상환일과 한도 초과 경고를 자동 계산합니다.',
  ],
  '卡名，如：招行信用卡': ['卡名，如：招行信用卡', 'Card name, e.g. Visa Gold', 'カード名（例：楽天カード）', '카드명 (예: 현대카드)'],
  '账单日 (1-28)': ['帳單日 (1-28)', 'Statement Day', '締日 (1-28)', '결제일 (1-28)'],
  '还款日 (1-28)': ['還款日 (1-28)', 'Due Day', '支払日 (1-28)', '상환일 (1-28)'],
  '额度 (¥)': ['額度 (¥)', 'Credit Limit', '利用枠', '신용한도'],
  '添加卡片': ['新增卡片', 'Add Card', 'カード追加', '카드 추가'],
  '把未到期的定期存单、大额存单或暂不可动用的资金录在这里：到期前计入「全貌总资产」但不虚增眼前可花活期，到期日自动解锁回流活期池。': [
    '把未到期的定期存單、大額存單或暫不可動用的資金錄在這裡：到期前計入「全貌總資產」但不虛增眼前可花活期，到期日自動解鎖回流活期池。',
    'Track locked term deposits here: counted in Total Wealth before maturity without inflating liquid cash, then automatically released into cash on maturity date.',
    '満期前の定期預金などを登録すると、総資産に含めつつ手元現金を過大評価せず、満期日に自動で現金へ解放されます。',
    '만기 전 정기예금을 등록하면 총자산에는 반영하되 가용 현금을 부풀리지 않으며, 만기일에 자동으로 현금으로 해제됩니다.',
  ],
  '名称，如：1年期大额存单': ['名稱，如：1年期大額存單', 'Name, e.g. 1-Yr Term Deposit', '名称（例：1年定期預金）', '이름 (예: 1년 정기예금)'],
  '锁定金额 (¥)': ['鎖定金額 (¥)', 'Locked Amount', 'ロック金額', '잠금 금액'],
  '选择到期日': ['選擇到期日', 'Maturity Date', '満期日を選択', '만기일 선택'],
  '到期转活期': ['到期轉活期', 'Auto-release', '満期時現金化', '만기 시 현금화'],
  '开启家庭双成员后，早退与养老金规划会自动并入伴侣到达法定领龄后的第二份养老金流，按双方真实年龄差联动计算。': [
    '開啟家庭雙成員後，早退與養老金規劃會自動併入伴侶到達法定領齡後的第二份養老金流，按雙方真實年齡差聯動計算。',
    'Include a household partner’s statutory pension stream aligned by real age difference inside Early Retirement & Pension planning.',
    '有効化すると配偶者の年金受給開始年齢と年齢差を連動させ、世帯合算の退職計画を自動試算します。',
    '활성화하면 배우자의 연금 수령 시기와 연령 차이를 연동하여 부부 합산 은퇴 플랜을 자동 계산합니다.',
  ],
  '启用家庭双成员': ['啟用家庭雙成員', 'Enable Partner', '世帯2名を有効化', '2인 가구 켜기'],
  '伴侣': ['伴侶', 'Partner', '配偶者', '배우자'],
  '成员称呼': ['成員稱呼', 'Member Name', '呼び名', '호칭'],
  '伴侣出生日期': ['伴侶出生日期', 'Partner Birth Date', '配偶者生年月日', '배우자 생년월일'],
  '选填出生日期': ['選填出生日期', 'Optional birth date', '生年月日（任意）', '생년월일 (선택)'],
  '伴侣领养老金岁数': ['伴侶領養老金歲數', 'Partner Pension Age', '配偶者受給年齢', '배우자 연금 수령 연령'],
  '预估伴侣月养老金 (现值 ¥)': ['預估伴侶月養老金 (現值 ¥)', 'Est. Partner Pension / mo', '配偶者月額年金（現在価値）', '배우자 예상 월 연금 (현재가치)'],
  // === Workplace Anti-Shock, Loan Truth Mirror, Plain Language & Social Charter ===
  '利率照妖镜': ['利率照妖鏡', 'True IRR Mirror', '実質金利チェック', '실질금리 감별기'],
  '消费贷 / 分期真实利率照妖镜': [
    '消費貸 / 分期真實利率照妖鏡',
    'Loan & Installment True IRR Mirror',
    'ローン・分割払いの実質年率チェック',
    '대출·할부 실질 연이율 감별기',
  ],
  '揭穿「日息万五 / 月费率 0.65% / 等本等息」背后的真实年化 IRR · 纯本地计算零推销': [
    '揭穿「日息萬五 / 月費率 0.65% / 等本等息」背後的真實年化 IRR · 純本地計算零推銷',
    'Expose the true annualized IRR behind flat monthly fees & daily rates · 100% local, zero loan ads',
    '「日利0.05%」「月手数料0.65%」の裏にある本当の実質年率IRRをローカル算出・広告なし',
    '일이자 0.05% · 월 수수료 0.65% 뒤에 숨은 진짜 실질 연이율 IRR을 로컬 계산 · 대출 광고 없음',
  ],
  '常见话术实测：': ['常見話術實測：', 'Common pitch traps:', 'よくある宣伝文句を検証：', '흔한 홍보 문구 실측:'],
  '月费率 0.65% × 12期': ['月費率 0.65% × 12期', '0.65%/mo flat × 12', '月手数料0.65% × 12回', '월 수수료 0.65% × 12개월'],
  '日息万五 (0.05%/天)': ['日息萬五 (0.05%/天)', '0.05%/day rate', '日利0.05%（万分の5）', '일이자 0.05%'],
  '借1万分12期还920': ['借1萬分12期還920', '10k ÷ 12 × 920/mo', '1万借入・12回×920', '1만 대출 12개월×920'],
  '按月费率 %': ['按月費率 %', 'Monthly Fee %', '月手数料率 %', '월 수수료율 %'],
  '按日息 %': ['按日息 %', 'Daily Rate %', '日利率 %', '일이자율 %'],
  '按每期还款': ['按每期還款', 'By Monthly Pay', '毎月返済額から', '월 상환액 기준'],
  '按年化 APR': ['按年化 APR', 'By APR %', '年率 APR %', '연이율 APR'],
  '分期期数 (月)': ['分期期數 (月)', 'Term (Months)', '返済回数（ヶ月）', '상환 기간 (개월)'],
  '宣传月费率 (%)': ['宣傳月費率 (%)', 'Quoted Monthly Fee (%)', '表示月手数料率 (%)', '홍보 월 수수료율 (%)'],
  '宣传日利率 (%)': ['宣傳日利率 (%)', 'Quoted Daily Rate (%)', '表示日利率 (%)', '홍보 일이자율 (%)'],
  '年化利率 (%)': ['年化利率 (%)', 'Annual APR (%)', '年率 APR (%)', '연이율 (%)'],
  '你的税后月薪 (换算工时)': [
    '你的稅後月薪 (換算工時)',
    'Net Monthly Pay (Workdays)',
    '手取り月収（労働日数換算）',
    '세후 월급 (근무일 환산)',
  ],
  '选填': ['選填', 'Optional', '任意', '선택'],
  '利率较合理': ['利率較合理', 'Fair Interest Rate', '適正な金利水準', '합리적인 금리 구간'],
  '属于常规银行消费贷或低息分期区间，仍需量力而行、守住应急底线。': [
    '屬於常規銀行消費貸或低息分期區間，仍需量力而行、守住應急底線。',
    'Within normal bank consumer-loan range. Still borrow prudently and protect your emergency buffer.',
    '一般的な銀行ローン・低金利分割の範囲です。無理のない範囲で予備費を守りましょう。',
    '일반 은행 저금리 대출 구간이지만 무리하지 말고 비상금 선을 지키세요.',
  ],
  '中等偏贵': ['中等偏貴', 'Moderately Costly', 'やや割高な金利', '다소 높은 금리'],
  '高于常见稳健理财收益，有余钱建议优先提前还清，避免长期利息吞噬结余。': [
    '高於常見穩健理財收益，有餘錢建議優先提前還清，避免長期利息吞噬結餘。',
    'Higher than typical conservative yields. Prioritize early payoff when spare cash allows.',
    '一般的な堅実運用の利回りを上回ります。余剰資金があれば繰上返済を優先しましょう。',
    '일반 안전 자산 수익률보다 높습니다. 여유 자금이 생기면 조기 상환을 우선 권장합니다.',
  ],
  '高息警惕': ['高息警惕', 'High-Interest Warning', '高金利注意', '고금리 주의'],
  '真实年化已显著高于宣传费率，切忌用于日常消费或职场空窗期硬撑。': [
    '真實年化已顯著高於宣傳費率，切忌用於日常消費或職場空窗期硬撐。',
    'True IRR is far above the headline quote. Avoid using this for routine living or layoff gaps.',
    '実質年率は表示より大幅に高めです。日常消費や無職期間の補填には絶対に使わないでください。',
    '실질 연이율이 홍보 수치보다 훨씬 높습니다. 일상 소비나 공백기 버티기 용도로는 피하세요.',
  ],
  '高息陷阱 · 接近司法红线': [
    '高息陷阱 · 接近司法紅線',
    'High-Rate Trap · Near Statutory Cap',
    '高金利トラップ・法定上限付近',
    '고금리 함정 · 법정 상한선 근접',
  ],
  '已逼近或超过 LPR 四倍高息警戒线！强烈建议停止新增、优先止血结清，严防以贷养贷。': [
    '已逼近或超過 LPR 四倍高息警戒線！強烈建議停止新增、優先止血結清，嚴防以貸養貸。',
    'Approaching or exceeding high-rate statutory warning levels! Stop borrowing, prioritize payoff, and never roll debt into new loans.',
    '高金利の警戒水準に達しています！新規借入を止め、最優先で完済し、自転車操業を防ぎましょう。',
    '법정 고금리 경고선에 근접했습니다! 추가 대출을 중단하고 최우선 상환하여 돌려막기를 막으세요.',
  ],
  '累计多交利息': ['累計多交利息', 'Total Interest Cost', '総支払利息', '총 누적 이자'],
  '利息折合白干': ['利息折合白幹', 'Workdays Burned', '利息＝無給労働', '이자로 날리는 근무일'],
  '本息合计': ['本息合計', 'Total Repayment', '元利合計', '원리금 합계'],
  '预流承诺：永不做网贷与分期导流，只提供客观数学真相': [
    '預流承諾：永不做網貸與分期導流，只提供客觀數學真相',
    'Yuliu Pledge: Zero loan ads or referrals — pure, objective math only',
    '予流の約束：ローン誘導・広告は一切なし、客観的な数値の真実のみを提供',
    '예류 약속: 대출·할부 광고 유입 절대 없음, 오직 객관적 수학 진실만 제공합니다',
  ],
  '已接近高息警戒线，建议避免借新还旧并优先规划提前结清。': [
    '已接近高息警戒線，建議避免借新還舊並優先規劃提前結清。',
    'Near high-interest warning level — avoid rolling debt and prioritize early payoff.',
    '高金利警戒水準に近づいています。借り換え連鎖を避け、繰上完済を優先してください。',
    '고금리 경고선에 근접했습니다. 돌려막기를 피하고 조기 상환을 우선 계획하세요.',
  ],
  '职场抗冲击实算（4 剧本）': [
    '職場抗衝擊實算（4 劇本）',
    'Workplace Shock Shield (4 Scenarios)',
    'キャリア衝撃シミュレーション（4シナリオ）',
    '직장 충격 방어 시뮬레이션 (4가지 시나리오)',
  ],
  '突然被裁 (N+1+失业金)': [
    '突然被裁 (N+1+失業金)',
    'Sudden Layoff (Severance + UI)',
    '突然のリストラ（退職金＋失業手当）',
    '갑작스러운 퇴사 (퇴직금+실업급여)',
  ],
  'AI/结构降薪': ['AI/結構降薪', 'AI / Structural Pay Cut', 'AI・構造的減給', 'AI·구조적 연봉 삭감'],
  'AI转型 J 型曲线': ['AI轉型 J 型曲線', 'AI Pivot J-Curve', 'AI転職 Jカーブ', 'AI 직무전환 J커브'],
  '家庭单支柱失速': ['家庭單支柱失速', 'Single-Earner Shock', '世帯片働きショック', '가구 외벌이 전환 충격'],
  '覆盖房租、基本生活与必还月供的最低到手线——看清底线，就不必被未知焦虑绑架': [
    '覆蓋房租、基本生活與必還月供的最低到手線——看清底線，就不必被未知焦慮綁架',
    'Minimum net monthly pay covering rent, essentials, and debt — once you see the real floor, fear loses its grip.',
    '家賃・基本生活費・必須返済を賄う最低手取りライン。底が見えれば漠然とした不安から解放されます。',
    '월세·기본 생활비·필수 상환을 감당하는 최소 실수령선 — 바닥을 정확히 알면 막연한 불안이 줄어듭니다.',
  ],
  '失业保险金 (¥/月)': ['失業保險金 (¥/月)', 'Unemployment Benefit / mo', '失業給付 (月額)', '실업급여 (월)'],
  '领取失业金月数': ['領取失業金月數', 'Benefit Months', '受給月数', '수급 개월 수'],
  '自缴医保社保 (¥/月)': ['自繳醫保社保 (¥/月)', 'Self-Paid Health & Social / mo', '自己負担保険料 (月額)', '자비 건보·연금 (월)'],
  '动用公积金兜底': ['動用公積金兜底', 'Tap Housing Fund Cushion', '住宅積立金を充当', '주택기금 비상 활용'],
  '永久结构性降薪幅度：': ['永久結構性降薪幅度：', 'Permanent pay-cut depth:', '恒久的な減給幅：', '영구적 급여 삭감 폭:'],
  '脱产学习 (月)': ['脫產學習 (月)', 'Full-Time Study (mo)', '専念学習 (ヶ月)', '전업 학습 (개월)'],
  '爬坡期 (月)': ['爬坡期 (月)', 'Ramp-Up (mo)', '立ち上げ期 (ヶ月)', '적응기 (개월)'],
  '爬坡收入 %': ['爬坡收入 %', 'Ramp Income %', '移行期収入 %', '적응기 수입 %'],
  '转型后收入 %': ['轉型後收入 %', 'Post-Pivot Income %', '転換後収入 %', '전환 후 수입 %'],
  '学习/设备投入': ['學習/設備投入', 'Reskill / Gear Cost', '学習・機材費', '학습·장비 투자'],
  '单方停薪占家庭月收入比例：': [
    '單方停薪占家庭月收入比例：',
    'Lost share of household income:',
    '世帯収入に占める喪失割合：',
    '가구 월소득 중 상실 비율:',
  ],
  '裁员 N+1 过渡求职跑道': [
    '裁員 N+1 過渡求職跑道',
    'Layoff N+1 Job-Hunt Runway',
    'リストラ退職金・転職ランウェイ',
    '권고사직·이직 안전 런웨이',
  ],
  'N+1 赔偿金 + 6 个月失业金 + 灵活就业不断医保 + 支出分级压缩，算清能安心求职几个月': [
    'N+1 賠償金 + 6 個月失業金 + 靈活就業不斷醫保 + 支出分級壓縮，算清能安心求職幾個月',
    'Severance + 6-mo UI + self-paid health coverage + tiered spend trim to know your exact calm job-hunt window',
    '退職金＋失業給付6ヶ月＋国保維持＋支出圧縮で、焦らず転職活動できる期間を正確に試算',
    '퇴직금 + 실업급여 6개월 + 지역건보 유지 + 지출 압축으로 여유 있는 이직 기간을 계산',
  ],
  'N+1赔偿': ['N+1賠償', 'Severance', '退職金', '퇴직금'],
  '失业金+自缴医保': ['失業金+自繳醫保', 'UI + Health Cov.', '失業給付+保険', '실업급여+건보'],
  '防恐慌跑道': ['防恐慌跑道', 'Calm Runway', '安心ランウェイ', '안심 런웨이'],
  '裁员 N+1 过渡跑道': [
    '裁員 N+1 過渡跑道',
    'Layoff N+1 Runway',
    'リストラ過渡ランウェイ',
    '퇴사 과도기 런웨이',
  ],
  'AI 转型 / 降薪换赛道重启': [
    'AI 轉型 / 降薪換賽道重啟',
    'AI Pivot / Career Track Reset',
    'AIキャリア転換・再起プラン',
    'AI 직무전환 / 커리어 리셋',
  ],
  '4 个月脱产重塑技能 + 中期副业/新岗 J 型爬坡 + 守住生存底线，验证能否安全穿越低谷': [
    '4 個月脫產重塑技能 + 中期副業/新崗 J 型爬坡 + 守住生存底線，驗證能否安全穿越低谷',
    '4-mo full-time reskilling + J-curve ramp-up + survival floor check to verify a safe valley crossing',
    '4ヶ月間の専念リスキル＋Jカーブ回復＋生活防衛ライン検証で、移行期の谷を安全に乗り切る試算',
    '4개월 집중 리스킬링 + J커브 수입 회복 + 생존 마지노선 검증으로 저점을 안전하게 통과',
  ],
  'AI技能重塑': ['AI技能重塑', 'AI Reskilling', 'AIリスキル', 'AI 리스킬링'],
  'J型爬坡': ['J型爬坡', 'J-Curve Ramp', 'Jカーブ回復', 'J커브 회복'],
  '保命底线': ['保命底線', 'Survival Floor', '生活防衛ライン', '생존 마지노선'],
  '财务体检签': ['財務體檢籤', 'Health Check Card', '財務診断カード', '재무 진단 카드'],
  '职场底气签': ['職場底氣籤', 'Career Shield', 'キャリア底力', '커리어 방어력'],
  '月必需+月供': ['月必需+月供', 'Essentials + Debt', '基本生活費+返済', '필수 생활비+상환'],
  '无月供纯刚需': ['無月供純剛需', 'Debt-Free Essentials', '返済なし基本生活費', '무부채 순수 생활비'],
  '降薪不破生存线': ['降薪不破生存線', 'Pay-Cut Safety Margin', '減給耐性マージン', '감봉 안전 여유'],
  '大白话模式（去专业术语）': [
    '大白話模式（去專業術語）',
    'Plain Language Mode (No Jargon)',
    'やさしい言葉モード（専門用語オフ）',
    '쉬운 말 모드 (금융 용어 풀이)',
  ],
  '自动将界面中的金融专业词转为通俗好懂的日常表达': [
    '自動將介面中的金融專業詞轉為通俗好懂的日常表達',
    'Automatically replace finance jargon with clear everyday wording across the app',
    '画面内の難しい金融用語をわかりやすい日常表現に自動変換します',
    '화면의 어려운 금융 전문 용어를 이해하기 쉬운 일상 표현으로 자동 변환합니다',
  ],
  '先不建账，免费公用工具：': [
    '先不建帳，免費公用工具：',
    'Try free public tools first:',
    '帳簿作成前に無料ツールを試す：',
    '가계부 없이 무료 도구 체험:',
  ],
  '预流四不做原则': ['預流四不做原則', 'Yuliu Four-Don’ts Charter', '予流の4つの誓い', '예류 4가지 원칙'],
  '不导流网贷': ['不導流網貸', 'No Loan Ads', 'ローン誘導なし', '대출 광고 없음'],
  '不卖理财课': ['不賣理財課', 'No Paid Courses', '高額商材なし', '유료 강의 판매 없음'],
  '不贩卖焦虑': ['不販賣焦慮', 'No Fear-Mongering', '不安煽りなし', '불안 마케팅 없음'],
  '纯本地算力隐私优先': ['純本地算力隱私優先', 'Local-First Privacy', 'ローカル計算・プライバシー優先', '로컬 계산 · 프라이버시 우선'],
  '不导流任何网贷': ['不導流任何網貸', 'Zero Loan Referrals', 'ローン勧誘一切なし', '대출 중개·광고 절대 없음'],
  '不卖理财焦虑课': ['不賣理財焦慮課', 'No Fear-Based Courses', '不安商法の講座なし', '불안 조장 유료 강의 없음'],
  '不贩卖情绪恐慌': ['不販賣情緒恐慌', 'Zero Panic Marketing', 'パニック煽りなし', '공포 마케팅 없음'],
  // === Cohesive Profile View & Sponsor Modal ===
  '快捷分享': ['快捷分享', 'Quick Share', 'クイック共有', '빠른 공유'],
  '导出报表': ['匯出報表', 'Export Reports', 'レポート出力', '리포트 내보내기'],
  '导入还原': ['匯入還原', 'Import & Restore', 'インポート・復元', '가져오기·복원'],
  '账本默认存在你的设备本地。生成压缩分享链接或只读链接，可发给朋友/分析师查看或跨设备无损传输。': [
    '帳本預設存在你的裝置本地。產生壓縮分享連結或唯讀連結，可發給朋友/分析師檢視或跨裝置無損傳輸。',
    'Ledgers stay locally on your device by default. Create a compressed link or read-only snapshot to share or transfer seamlessly across devices.',
    '帳簿はデフォルトで端末ローカルに保存されます。圧縮リンクや閲覧専用リンクを生成し、共有や端末間移行がロスレスで行えます。',
    '장부는 기본적으로 기기 로컬에 저장됩니다. 압축 공유 링크나 읽기 전용 링크로 공유하거나 기기 간 무손실 전송할 수 있습니다.',
  ],
  '已复制链接': ['已複製連結', 'Link Copied', 'リンクをコピー済', '링크 복사됨'],
  '已复制只读': ['已複製唯讀', 'Read-Only Copied', '閲覧専用をコピー済', '읽기 전용 복사됨'],
  '已复制分享码': ['已複製分享碼', 'Code Copied', 'コードをコピー済', '코드 복사됨'],
  '最近修改记录与本机存储': [
    '最近修改記錄與本機儲存',
    'Recent Snapshots & Local Storage',
    '変更履歴とローカル保存',
    '최근 수정 기록 및 로컬 저장소',
  ],
  '收起记录': ['收起記錄', 'Collapse History', '履歴を折りたたむ', '기록 접기'],
  '预流四不做原则 · 支持与公益': [
    '預流四不做原則 · 支持與公益',
    'Yuliu Charter · Support & Tools',
    '予流の4つの誓い・応援と無料ツール',
    '예류 4가지 원칙 · 후원 및 무료 도구',
  ],
  '免费开源': ['免費開源', 'Free & Open Source', '無料・OSS', '무료 오픈소스'],
  '请作者喝杯咖啡 · 打赏支持': [
    '請作者喝杯咖啡 · 打賞支持',
    'Buy the Creator a Coffee · Sponsor',
    '開発者にコーヒーを奢る・応援',
    '개발자에게 커피 한 잔 · 후원하기',
  ],
  '请作者喝杯咖啡 · 支持预流持续开源': [
    '請作者喝杯咖啡 · 支持預流持續開源',
    'Support Yuliu’s Open-Source Development',
    '予流のオープンソース開発を応援する',
    '예류의 오픈소스 개발을 응원해 주세요',
  ],
  '坚持四不做原则：不导流网贷 · 不卖理财课 · 不贩卖焦虑 · 免费透明': [
    '堅持四不做原則：不導流網貸 · 不賣理財課 · 不販賣焦慮 · 免費透明',
    'Zero loan ads · Zero paid courses · Zero fear-mongering · Free & transparent',
    'ローン勧誘なし・高額商材なし・不安煽りなし・完全無料で透明',
    '대출 광고 없음 · 유료 강의 없음 · 불안 조장 없음 · 무료 투명 공개',
  ],
  '支持微信 / 支付宝 / PayPal，随心自愿': [
    '支援微信 / 支付寶 / PayPal，隨心自願',
    'PayPal, WeChat Pay & Alipay — completely optional',
    'PayPal・WeChat Pay・Alipay 対応（完全任意）',
    'PayPal · 위챗페이 · 알리페이 지원 (완전 자발적)',
  ],
  '支持微信 / 支付宝 / 爱发电 / PayPal，随心自愿': [
    '支援微信 / 支付寶 / 愛發電 / PayPal，隨心自願',
    'PayPal, Afdian, WeChat Pay & Alipay — completely optional',
    'PayPal・Afdian・WeChat・Alipay 対応（完全任意）',
    'PayPal · Afdian · 위챗 · 알리페이 지원 (완전 자발적)',
  ],
  '微信': ['微信', 'WeChat', 'WeChat', '위챗'],
  '爱发电': ['愛發電', 'Afdian', 'Afdian', 'Afdian'],
  '爱发电 · 创作者主页': ['愛發電 · 創作者主頁', 'Afdian · Creator Page', 'Afdian クリエイターページ', 'Afdian 크리에이터 페이지'],
  '支持微信 / 支付宝': ['支援微信 / 支付寶', 'WeChat & Alipay', 'WeChat / Alipay 対応', '위챗 / 알리페이 지원'],
  '爱发电主页网址': ['愛發電主頁網址', 'Afdian Page URL', 'Afdian ページURL', 'Afdian 페이지 주소'],
  '复制网址': ['複製網址', 'Copy URL', 'URLをコピー', '주소 복사'],
  '前往爱发电「预流」创作者主页，可自选单次或按月随心发电支持开源维护，全程支持微信与支付宝。': [
    '前往愛發電「預流」創作者主頁，可自選單次或按月隨心發電支持開源維護，全程支援微信與支付寶。',
    'Visit Yuliu’s Afdian creator page to support open-source maintenance with a one-time or monthly tip via WeChat Pay or Alipay.',
    'Afdian の「予流」ページから、WeChat Pay や Alipay で単発または月額の応援ができます。',
    'Afdian 예류 크리에이터 페이지에서 위챗페이·알리페이로 일회성 또는 월간 후원을 하실 수 있습니다.',
  ],
  '前往爱发电主页支持': ['前往愛發電主頁支持', 'Open Afdian Page', 'Afdian ページを開く', 'Afdian 페이지 열기'],
  // === Local BYOK AI Copilot ===
  'AI 副驾': ['AI 副駕', 'AI Copilot', 'AI 副操縦士', 'AI 코파일럿'],
  'AI 对话建账': ['AI 對話建帳', 'AI Chat Setup', 'AI 対話で作成', 'AI 대화로 생성'],
  '本地 AI 财务副驾': ['本地 AI 財務副駕', 'Local AI Financial Copilot', 'ローカル AI 財務コパイロット', '로컬 AI 재무 코파일럿'],
  '本地 AI 财务副驾（自带密钥）': ['本地 AI 財務副駕（自帶密鑰）', 'Local AI Copilot (BYOK)', 'ローカル AI 副操縦士 (BYOK)', '로컬 AI 코파일럿 (BYOK)'],
  '本地 AI 财务副驾（自带密钥 · 仅存本机）': [
    '本地 AI 財務副駕（自帶密鑰 · 僅存本機）',
    'Local AI Copilot (BYOK · Stored Locally Only)',
    'ローカル AI コパイロット（BYOK・端末保存のみ）',
    '로컬 AI 코파일럿 (BYOK · 기기 로컬 전용)',
  ],
  '仅存本机浏览器 · 不同步云端 · 支持对话建账与诊断优化': [
    '僅存本機瀏覽器 · 不同步雲端 · 支援對話建帳與診斷優化',
    'Stored locally only · Never synced · Chat setup & ledger optimization',
    '端末ローカル保存のみ・同期なし・対話作成と診断最適化に対応',
    '브라우저 로컬 전용 · 클라우드 미동기화 · 대화형 생성 및 진단 최적화',
  ],
  '已就绪': ['已就緒', 'Ready', '準備完了', '준비됨'],
  '去配置': ['去配置', 'Configure', '設定する', '설정'],
  '自带密钥 · 仅存本机浏览器不同步 · 精准算力引擎直连驱动': [
    '自帶密鑰 · 僅存本機瀏覽器不同步 · 精準算力引擎直連驅動',
    'Bring Your Own Key · Local-only (never synced) · Powered by exact decimal.js math',
    '自分のAPIキーで動作・端末保存のみ同期なし・高精度演算エンジン連動',
    '내 API 키 직접 연결 · 로컬 전용 미동기화 · 정밀 연산 엔진 연동',
  ],
  '未配置本机密钥': ['未配置本機密鑰', 'No Local Key Yet', 'ローカルキー未設定', '로컬 키 미설정'],
  '诊断与优化': ['診斷與優化', 'Diagnose & Optimize', '診断・最適化', '진단 및 최적화'],
  '对话建账': ['對話建帳', 'Chat Builder', '対話で建帳', '대화형 가계부 생성'],
  '本机模型配置': ['本機模型配置', 'Local Model Setup', 'ローカルモデル設定', '로컬 모델 설정'],
  '隐私铁律：密钥与端点 100% 仅存本机浏览器': [
    '隱私鐵律：密鑰與端點 100% 僅存本機瀏覽器',
    'Privacy Guarantee: Your API key stays 100% local in this browser',
    'プライバシー鉄則：APIキーは100%この端末のブラウザ内のみ保存',
    '프라이버시 원칙: API 키와 엔드포인트는 100% 현재 브라우저에만 저장됩니다',
  ],
  '你的 API Key 单独隔离在当前设备的本地存储中，绝不上传至预流服务器，也绝不进入云同步、.yuliu 备份或分享码。请求由你的浏览器直连所选模型厂商。': [
    '你的 API Key 單獨隔離在當前裝置的本地儲存中，絕不上傳至預流伺服器，也絕不進入雲同步、.yuliu 備份或分享碼。請求由你的瀏覽器直連所選模型廠商。',
    'Your API key is isolated in local browser storage — never sent to Yuliu servers, never included in cloud sync, .yuliu backups, or share links. Requests go directly from your browser to your chosen LLM.',
    'APIキーは端末内の専用ストレージに隔離され、予流サーバー送信・クラウド同期・バックアップ・共有リンクには一切含まれません。通信はブラウザから直接モデル提供元へ送られます。',
    'API 키는 현재 기기 로컬 저장소에만 격리되며 예류 서버 업로드, 클라우드 동기화, .yuliu 백업 및 공유 코드에 절대 포함되지 않습니다.',
  ],
  '1. 选择模型服务预设（支持 OpenAI 兼容协议）': [
    '1. 選擇模型服務預設（支援 OpenAI 相容協議）',
    '1. Choose a Provider Preset (OpenAI-Compatible)',
    '1. モデルプロバイダを選択（OpenAI 互換）',
    '1. 모델 서비스 프리셋 선택 (OpenAI 호환)',
  ],
  '硅基流动': ['矽基流動', 'SiliconFlow', 'SiliconFlow', 'SiliconFlow'],
  '通义千问': ['通義千問', 'Qwen (DashScope)', 'Qwen (通義千問)', 'Qwen (통의천문)'],
  '智谱 GLM': ['智譜 GLM', 'Zhipu GLM', 'Zhipu GLM', 'Zhipu GLM'],
  '本地 Ollama': ['本地 Ollama', 'Local Ollama', 'ローカル Ollama', '로컬 Ollama'],
  '自定义兼容': ['自訂相容', 'Custom Compatible', 'カスタム互換', '사용자 지정'],
  '性价比极高，支持浏览器直连': ['性價比極高，支援瀏覽器直連', 'Cost-effective with direct browser CORS support', '高コスパ・ブラウザ直接接続対応', '가성비 우수 · 브라우저 직접 연결 지원'],
  '国内多模型聚合，免费额度友好': ['國內多模型聚合，免費額度友善', 'Multi-model hub with generous free tier', 'マルチモデル統合・無料枠あり', '멀티 모델 허브 · 무료 크레딧 지원'],
  '阿里云 DashScope OpenAI 兼容接口': ['阿里雲 DashScope OpenAI 相容介面', 'Alibaba DashScope OpenAI-compatible endpoint', 'Alibaba DashScope OpenAI 互換 API', '알리바바 DashScope OpenAI 호환 API'],
  'glm-4-flash 响应极快': ['glm-4-flash 回應極快', 'Fast responses on glm-4-flash', 'glm-4-flash は超高速応答', 'glm-4-flash 초고속 응답'],
  '长上下文中文理解优秀': ['長上下文中文理解優秀', 'Strong long-context reasoning', '長文コンテキストに強い', '긴 컨텍스트 이해력 우수'],
  '官方 OpenAI 接口': ['官方 OpenAI 介面', 'Official OpenAI API endpoint', '公式 OpenAI API', '공식 OpenAI API'],
  '海外全模型统一入口': ['海外全模型統一入口', 'Unified gateway to global top models', '世界の主要モデルへ一括接続', '글로벌 주요 모델 통합 게이트웨이'],
  '100% 离线零出网（需设置 OLLAMA_ORIGINS=*）': [
    '100% 離線零出網（需設定 OLLAMA_ORIGINS=*）',
    '100% offline on localhost (requires OLLAMA_ORIGINS=*)',
    '完全オフライン動作（OLLAMA_ORIGINS=* の設定が必要）',
    '100% 오프라인 로컬 실행 (OLLAMA_ORIGINS=* 설정 필요)',
  ],
  '任意 OpenAI /v1/chat/completions 兼容服务': [
    '任意 OpenAI /v1/chat/completions 相容服務',
    'Any OpenAI /v1/chat/completions compatible server',
    '任意の OpenAI /v1/chat/completions 互換エンドポイント',
    '모든 OpenAI /v1/chat/completions 호환 서버',
  ],
  '模型名称 (Model)': ['模型名稱 (Model)', 'Model Name', 'モデル名 (Model)', '모델 이름 (Model)'],
  'API Key（仅存本机）': ['API Key（僅存本機）', 'API Key (Local Only)', 'API Key（端末のみ保存）', 'API Key (로컬 전용)'],
  '本地 Ollama 可留空': ['本地 Ollama 可留空', 'Optional for local Ollama', 'ローカル Ollama は空欄可', '로컬 Ollama는 비워도 됨'],
  '发送给模型前自动隐藏机构名与账本标题': [
    '發送給模型前自動隱藏機構名與帳本標題',
    'Mask ledger title & bank/institution names before sending',
    '送信前に帳簿名・金融機関名を自動マスク',
    '전송 전 장부 제목 및 금융기관명 자동 마스킹',
  ],
  '仅传输结构化数值与精准算力摘要，保护个人隐私': [
    '僅傳輸結構化數值與精準算力摘要，保護個人隱私',
    'Sends only structured amounts & exact engine summary for privacy',
    '構造化数値と正確な演算要約のみを送信しプライバシーを保護',
    '구조화된 수치와 정밀 연산 요약만 전송해 프라이버시를 보호합니다',
  ],
  '保存本机配置': ['儲存本機配置', 'Save Locally', 'ローカル保存', '로컬 저장'],
  '已保存至本机': ['已儲存至本機', 'Saved Locally', '保存完了', '로컬 저장됨'],
  '测试连通性': ['測試連通性', 'Test Connection', '接続テスト', '연결 테스트'],
  '测试中...': ['測試中...', 'Testing...', 'テスト中...', '테스트 중...'],
  '清除本机密钥': ['清除本機密鑰', 'Clear Local Key', 'キーを削除', '로컬 키 삭제'],
  '开始 AI 账本诊断与优化 →': ['開始 AI 帳本診斷與優化 →', 'Start AI Diagnosis & Optimization →', 'AI 帳簿診断・最適化へ →', 'AI 장부 진단 및 최적화 시작 →'],
  '开始 AI 对话式建账 →': ['開始 AI 對話式建帳 →', 'Start AI Chat Ledger Builder →', 'AI 対話式建帳を始める →', 'AI 대화형 가계부 만들기 →'],
  '查看摘要': ['檢視摘要', 'Inspect Summary', '要約を表示', '요약 보기'],
  '先配置你自己的大模型 API Key': ['先配置你自己的大模型 API Key', 'Configure Your Own LLM API Key First', 'まずご自身の LLM API キーを設定してください', '먼저 본인의 LLM API 키를 설정해 주세요'],
  '支持 DeepSeek / 硅基流动 / 通义千问 / 智谱 / OpenAI / 本地 Ollama 等全部 OpenAI 兼容模型。密钥仅存本机，绝不上传预流服务器。': [
    '支援 DeepSeek / 矽基流動 / 通義千問 / 智譜 / OpenAI / 本地 Ollama 等全部 OpenAI 相容模型。密鑰僅存本機，絕不上傳預流伺服器。',
    'Works with DeepSeek, OpenAI, OpenRouter, Qwen, GLM, SiliconFlow, local Ollama, and any OpenAI-compatible API. Your key stays strictly in your browser.',
    'DeepSeek / OpenAI / OpenRouter / Qwen / ローカル Ollama など全 OpenAI 互換モデル対応。キーは端末内のみ保存されます。',
    'DeepSeek, OpenAI, OpenRouter, Qwen, 로컬 Ollama 등 모든 OpenAI 호환 모델을 지원하며 키는 브라우저에만 보관됩니다.',
  ],
  '立即配置本机模型 →': ['立即配置本機模型 →', 'Configure Local Model →', '今すぐモデルを設定 →', '지금 로컬 모델 설정 →'],
  'AI 账本诊断与优化军师已就绪': ['AI 帳本診斷與優化軍師已就緒', 'AI Ledger Advisor & Optimizer Ready', 'AI 帳簿診断・最適化アドバイザー準備完了', 'AI 장부 진단·최적화 어드바이저 준비 완료'],
  'AI 多轮对话式建账采访师已就绪': ['AI 多輪對話式建帳採訪師已就緒', 'AI Conversational Ledger Builder Ready', 'AI 対話式建帳インタビュー準備完了', 'AI 대화형 가계부 생성 도우미 준비 완료'],
  '所有数字已由本地精确引擎核算完毕。你可以直接追问分析，也可以让我直接帮你增改条目、建规划组或设提前结清——每套方案都会先跑本地精准预演，确认后再一键写入。': [
    '所有數字已由本地精確引擎核算完畢。你可以直接追問分析，也可以讓我直接幫你增改項目、建規劃組或設提前結清——每套方案都會先跑本地精準預演，確認後再一鍵寫入。',
    'All numbers are pre-verified by the local decimal.js engine. Ask deep questions or request ledger edits, Plan Groups, or early payoffs — every proposal runs an exact Before→After dry-run before you apply.',
    '全数値はローカル高精度エンジンで検証済みです。分析質問はもちろん、項目追加・修正や繰上完済の提案も事前にシミュレーション確認してワンクリック反映できます。',
    '모든 수치는 로컬 정밀 엔진으로 사전 계산되었습니다. 진단 질문은 물론 항목 추가·수정·조기상환 제안까지 사전 시뮬레이션 검증 후 원클릭으로 반영할 수 있습니다.',
  ],
  '不需要填复杂表单，聊 3 分钟告诉我你的现金、工资、房租开销和分期情况，我会在本地跑完会计恒等式校验后，为你一键生成可继续微调的专属账本。': [
    '不需要填複雜表單，聊 3 分鐘告訴我你的現金、工資、房租開銷和分期情況，我會在本地跑完會計恆等式校驗後，為你一鍵產生可繼續微調的專屬帳本。',
    'Skip complex forms: chat for 3 minutes about your cash, income, rent, and installments, and I will verify everything locally and generate a ready-to-use ledger.',
    '複雑なフォーム入力は不要。現金・収入・家賃・分割払いを3分ほど対話で伝えるだけで、恒等式検証済みの専用帳簿をワンクリック生成します。',
    '복잡한 입력 없이 현금·급여·월세·할부를 3분간 대화로 알려주시면 로컬 항등식 검증을 거쳐 바로 쓸 수 있는 가계부를 원클릭 생성해 드립니다.',
  ],
  '快捷开场提问：': ['快捷開場提問：', 'Quick starter prompts:', 'クイック質問：', '빠른 시작 질문:'],
  '帮我做一次全面财务体检：指出最危险的时间点、斩杀线隐患和前 3 个最高杠杆优化动作': [
    '幫我做一次全面財務體檢：指出最危險的時間點、斬殺線隱患和前 3 個最高槓桿優化動作',
    'Run a full financial checkup: pinpoint my tightest cash date, survival-floor risks, and top 3 highest-leverage optimizations.',
    '総合診断をして：最も資金が厳しい日付、生活防衛ラインのリスク、最も効果の高い改善策トップ3を教えて。',
    '종합 재무 진단을 해줘: 가장 위험한 시점, 생존선 리스크, 가장 효과적인 상위 3가지 개선안을 알려줘.',
  ],
  '结合我的高息负债路线图，对比「优先提前结清高息债」和「先攒够应急备用金」哪种更划算？并直接给出可落地动作': [
    '結合我的高息負債路線圖，對比「優先提前結清高息債」和「先攢夠應急備用金」哪種更划算？並直接給出可落地動作',
    'Compare paying off high-APR debt early vs building my emergency reserve first based on my debt roadmap, and propose concrete actions.',
    '高金利ローンの繰上完済と緊急予備費の確保、どちらを優先すべきか比較し、具体的な適用案を作って。',
    '고금리 부채 조기 상환과 비상금 확보 중 무엇이 유리한지 비교하고 바로 적용할 수 있는 방안을 제안해 줘.',
  ],
  '结合我的保命最低月薪红线与裁员/降薪测算，如果突然降薪 30% 或被裁，我该怎么调整账本提前布防？': [
    '結合我的保命最低月薪紅線與裁員/降薪測算，如果突然降薪 30% 或被裁，我該怎麼調整帳本提前布防？',
    'Based on my survival salary floor and shock runway, how should I fortify my ledger against a sudden 30% pay cut or layoff?',
    '生活防衛月収と衝撃試算をもとに、突然の30%減給やリストラに備える帳簿調整案を提案して。',
    '생존 최소 월급선과 충격 시뮬레이션을 바탕으로 갑작스러운 30% 감봉·퇴사에 대비할 조정안을 제안해 줘.',
  ],
  '帮我新建一个「稳健结余定投」规划组，把每月结余的 35% 拿去做年化 6% 定投，并验证会不会踩破资金底线': [
    '幫我新建一個「穩健結餘定投」規劃組，把每月結餘的 35% 拿去做年化 6% 定投，並驗證會不會踩破資金底線',
    'Create a "Steady Surplus DCA" Plan Group investing 35% of monthly surplus at 6% annual return, and verify it stays safely above my cash floor.',
    '毎月の余剰資金の35%を年利6%で積立するプラン・グループを作成し、資金ショートしないか検証して。',
    '매월 잉여금의 35%를 연 6%로 적립 투자하는 플랜 그룹을 만들고 자금 바닥을 뚫지 않는지 검증해 줘.',
  ],
  '我是上班族，请分轮问我几个简单问题，3 分钟帮我建立我的现金流基准账本': [
    '我是上班族，請分輪問我幾個簡單問題，3 分鐘幫我建立我的現金流基準帳本',
    'I am a salaried worker — ask me a few quick questions to build my baseline cashflow ledger in 3 minutes.',
    '会社員です。いくつか質問して3分で基本キャッシュフロー帳簿を作って。',
    '직장인입니다. 몇 가지 간단한 질문으로 3분 만에 기본 현금흐름 가계부를 만들어 줘.',
  ],
  '我有房租、日常开销和几笔消费分期，帮我一步步录成账本并算出最紧日和上岸时间': [
    '我有房租、日常開銷和幾筆消費分期，幫我一步步錄成帳本並算出最緊日和上岸時間',
    'I have rent, living expenses, and a few installments — guide me to build a ledger and find my tightest date and debt-free timeline.',
    '家賃・生活費・いくつかの分割払いがあります。対話で帳簿を作って最短完済日を算出して。',
    '월세·생활비·할부가 몇 건 있는데 대화로 가계부를 만들고 가장 빠듯한 날과 완납 시점을 계산해 줘.',
  ],
  '请引导我建立一个双薪家庭含房贷与育儿储备的长期账本': [
    '請引導我建立一個雙薪家庭含房貸與育兒儲備的長期帳本',
    'Guide me to build a long-term dual-income family ledger with a mortgage and childcare savings.',
    '共働き世帯向けの住宅ローン・育児資金を含む長期帳簿を対話で作って。',
    '맞벌이 가구의 주택담보대출과 육아 자금이 포함된 장기 가계부 생성을 안내해 줘.',
  ],
  '我担心裁员或想换赛道，请引导我建立一个含 N+1 赔偿与支出压缩的过渡求职跑道账本': [
    '我擔心裁員或想換賽道，請引導我建立一個含 N+1 賠償與支出壓縮的過渡求職跑道帳本',
    'Help me build a layoff / career-pivot transition runway ledger with severance and lean spending.',
    'リストラや転職に備え、退職金と支出圧縮を含む過渡期ランウェイ帳簿を作って。',
    '퇴사·이직을 대비해 퇴직금과 지출 압축이 반영된 과도기 런웨이 가계부를 만들어 줘.',
  ],
  '思考过程（点击展开）': ['思考過程（點擊展開）', 'Reasoning Trace (Expand)', '思考プロセス（クリックで展開）', '추론 과정 (클릭하여 펼치기)'],
  '正在结合账本精确数据推演思考...': ['正在結合帳本精確數據推演思考...', 'Analyzing exact ledger data...', '正確な帳簿データをもとに分析中...', '정확한 장부 데이터를 바탕으로 분석 중...'],
  '正在生成并校验可执行账本方案...': [
    '正在產生並校驗可執行帳本方案...',
    'Generating & verifying executable ledger plan...',
    '適用可能な帳簿プランを生成・検証中...',
    '적용 가능한 장부 플랜을 생성·검증 중...',
  ],
  '导入朋友分享的密钥': [
    '匯入朋友分享的金鑰',
    'Import Friend’s Key',
    '友人の共有キーを取込',
    '친구 공유 키 가져오기',
  ],
  '本地加密分享给朋友': [
    '本機加密分享給朋友',
    'Encrypt & Share to Friend',
    'ローカル暗号化して友人に共有',
    '로컬 암호화로 친구에게 공유',
  ],
  '导入朋友本地加密分享的密钥': [
    '匯入朋友本機加密分享的金鑰',
    'Import Locally Encrypted Key from Friend',
    '友人がローカル暗号化したキーを取り込む',
    '친구가 로컬 암호화한 키 가져오기',
  ],
  '粘贴以 YULIU-AI1: 开头的分享码（或整段聊天/导入链接），输入朋友给你的解密口令即可在本机解密启用。': [
    '貼上以 YULIU-AI1: 開頭的分享碼（或整段聊天/匯入連結），輸入朋友給你的解密口令即可在本機解密啟用。',
    'Paste a YULIU-AI1: share code (or full message / invite link) and enter the passphrase from your friend to decrypt locally.',
    'YULIU-AI1: で始まる共有コード（またはリンク全体）を貼り付け、合言葉を入力するとブラウザ内で復号されます。',
    'YULIU-AI1: 로 시작하는 공유 코드(또는 링크 전체)를 붙여넣고 친구에게 받은 암호를 입력하면 기기에서 바로 복호화됩니다.',
  ],
  '加密分享码或链接': [
    '加密分享碼或連結',
    'Encrypted Share Code or Link',
    '暗号化共有コードまたはリンク',
    '암호화된 공유 코드 또는 링크',
  ],
  '粘贴 YULIU-AI1:... 分享码或完整导入链接': [
    '貼上 YULIU-AI1:... 分享碼或完整匯入連結',
    'Paste YULIU-AI1:... share code or invite link',
    'YULIU-AI1:... コードまたは共有リンクを貼り付け',
    'YULIU-AI1:... 공유 코드 또는 링크 붙여넣기',
  ],
  '解密口令': ['解密口令', 'Decryption Passphrase', '復号合言葉', '복호화 암호'],
  '输入朋友告知你的口令': [
    '輸入朋友告知你的口令',
    'Enter passphrase from your friend',
    '友人から受け取った合言葉を入力',
    '친구에게 받은 암호 입력',
  ],
  '解密完全在你的浏览器本地完成，不会向预流发送任何密钥': [
    '解密完全在你的瀏覽器本機完成，不會向預流傳送任何金鑰',
    'Decryption runs 100% locally in your browser — no key ever touches Yuliu servers.',
    '復号はブラウザ内のみで完結し、Yuliuサーバーへキーは送信されません。',
    '복호화는 브라우저 내부에서만 처리되며 Yuliu 서버로 키가 전송되지 않습니다.',
  ],
  '解密中...': ['解密中...', 'Decrypting...', '復号中...', '복호화 중...'],
  '解密并立即启用': [
    '解密並立即啟用',
    'Decrypt & Enable Now',
    '復号してすぐ使う',
    '복호화하고 바로 사용',
  ],
  '本地加密分享当前 AI 配置': [
    '本機加密分享目前 AI 設定',
    'Locally Encrypt & Share Current AI Config',
    '現在のAI設定をローカル暗号化して共有',
    '현재 AI 설정 로컬 암호화 공유',
  ],
  '将当前接口地址、模型名称与 API Key 在本机用 AES-256-GCM 加密为分享码，朋友输入口令即可快速使用。': [
    '將目前介面位址、模型名稱與 API Key 在本機用 AES-256-GCM 加密為分享碼，朋友輸入口令即可快速使用。',
    'Encrypts your Base URL, model, and API Key locally via AES-256-GCM so a friend can start chatting with the passphrase.',
    '接続先・モデル名・API Key をブラウザ内で AES-256-GCM 暗号化し、友人が合言葉ですぐ使える共有コードを作成します。',
    '현재 Base URL, 모델명, API Key를 브라우저에서 AES-256-GCM으로 암호화해 친구가 암호 입력만으로 바로 쓸 수 있게 합니다.',
  ],
  '加密口令（至少 4 位）': [
    '加密口令（至少 4 位）',
    'Passphrase (min 4 chars)',
    '暗号化合言葉（4文字以上）',
    '암호화 암호 (최소 4자)',
  ],
  '随机口令': ['隨機口令', 'Random', 'ランダム生成', '랜덤 생성'],
  '设置分享口令': ['設定分享口令', 'Set passphrase', '合言葉を設定', '공유 암호 설정'],
  '分享备注（选填）': ['分享備註（選填）', 'Label (Optional)', 'メモ（任意）', '메모 (선택)'],
  '例如：朋友体验用 · DeepSeek': [
    '例如：朋友體驗用 · DeepSeek',
    'e.g. Shared for friend · DeepSeek',
    '例：友人体験用・DeepSeek',
    '예: 친구 체험용 · DeepSeek',
  ],
  '导入提醒有效期（仅前端校验）': [
    '匯入提醒有效期（僅前端校驗）',
    'Client-Side Expiry Reminder',
    '取込時の有効期限（フロント側のみ）',
    '가져오기 만료 알림 (클라이언트 확인 전용)',
  ],
  '24 小时': ['24 小時', '24 Hours', '24時間', '24시간'],
  '7 天': ['7 天', '7 Days', '7日間', '7일'],
  '30 天': ['30 天', '30 Days', '30日間', '30일'],
  '生成本地加密分享码': [
    '產生本機加密分享碼',
    'Generate Encrypted Share Code',
    'ローカル暗号化コードを生成',
    '로컬 암호화 공유 코드 생성',
  ],
  '安全风险二次确认：即便本地加密，依然不可靠且存在泄露风险': [
    '安全風險二次確認：即便本機加密，依然不可靠且存在外洩風險',
    'Security Risk Confirmation: Even with Local Encryption, Sharing Remains Unreliable & Risky',
    'セキュリティ再確認：ローカル暗号化しても安全は保証されず漏洩リスクがあります',
    '보안 위험 2차 확인: 로컬 암호화를 해도 완벽히 안전하지 않으며 유출 위험이 존재합니다',
  ],
  '本地加密不等于绝对安全：': [
    '本機加密不等於絕對安全：',
    'Local encryption is NOT foolproof: ',
    'ローカル暗号化は絶対安全ではありません：',
    '로컬 암호화는 절대 안전하지 않습니다: ',
  ],
  '一旦口令较短，或分享码与口令经同一聊天渠道发出，仍可能被截获或离线暴力破解。': [
    '一旦口令較短，或分享碼與口令經同一聊天管道發出，仍可能被截獲或離線暴力破解。',
    'Short passphrases or sending code and passphrase in the same chat can still be intercepted or brute-forced offline.',
    '短い合言葉や同一チャットでの送信は、傍受やオフライン総当たり攻撃のリスクがあります。',
    '짧은 암호를 쓰거나 코드와 암호를 같은 메신저로 보내면 탈취되거나 오프라인 무차별 대입 공격에 노출될 수 있습니다.',
  ],
  '朋友解密后即持有明文 API Key：': [
    '朋友解密後即持有明文 API Key：',
    'Your friend holds the plaintext API Key after decryption: ',
    '復号後は友人側に平文API Keyが保存されます：',
    '친구가 복호화하면 평문 API Key를 보유하게 됩니다: ',
  ],
  '对方设备、浏览器插件或二次转发都可能导致你的密钥泄露并产生不可控计费。': [
    '對方裝置、瀏覽器外掛或二次轉發都可能導致你的金鑰外洩並產生不可控計費。',
    'Their device, browser extensions, or re-sharing could expose your key and incur unexpected billing.',
    '相手の端末・拡張機能・再共有によってキーが流出し、予期せぬ課金が発生する恐れがあります。',
    '상대 기기, 브라우저 확장 프로그램, 재전달 등으로 키가 유출되어 예상치 못한 과금이 발생할 수 있습니다.',
  ],
  '有效期仅为前端提醒：': [
    '有效期僅為前端提醒：',
    'Expiry is only a client-side reminder: ',
    '有効期限はフロント側の目安に過ぎません：',
    '만료 기간은 프론트엔드 알림일 뿐입니다: ',
  ],
  '无法从服务端强制收回权限。强烈建议在模型商后台单独新建带消费限额的子 Key，停用时务必去后台吊销或重置。': [
    '無法從伺服器端強制收回權限。強烈建議在模型商後台單獨新建帶消費限額的子 Key，停用時務必去後台吊銷或重設。',
    'It cannot revoke access remotely. Strongly create a dedicated capped sub-key in your provider console and revoke/rotate it when done.',
    'サーバー側での無効化はできません。上限付きのサブキーを作成し、不要になったら必ずプロバイダー側で失効・再発行してください。',
    '서버에서 강제 회수할 수 없습니다. 반드시 제공사 콘솔에서 한도가 설정된 별도 서브 키를 발급하고 사용 종료 시 폐기·재발급하세요.',
  ],
  '我已明确知晓即便本地加密仍不可靠、存在 API Key 泄露与计费风险，愿意自行承担并继续生成': [
    '我已明確知曉即便本機加密仍不可靠、存在 API Key 外洩與計費風險，願意自行承擔並繼續產生',
    'I understand local encryption is still unreliable, accept the API Key leak & billing risks, and wish to continue',
    'ローカル暗号化でも漏洩・課金リスクがあることを理解し、自己責任で生成を続行します',
    '로컬 암호화에도 키 유출 및 과금 위험이 있음을 명확히 이해했으며 본인 책임하에 생성을 계속합니다',
  ],
  '取消分享': ['取消分享', 'Cancel', 'キャンセル', '취소'],
  '本地加密中...': ['本機加密中...', 'Encrypting locally...', '暗号化中...', '로컬 암호화 중...'],
  '确认知晓风险，生成分享码': [
    '確認知曉風險，產生分享碼',
    'I Accept Risk — Generate Code',
    'リスクを承知して生成',
    '위험 감수 및 코드 생성',
  ],
  '已生成本地加密分享码（AES-256-GCM）': [
    '已產生本機加密分享碼（AES-256-GCM）',
    'Encrypted Share Code Ready (AES-256-GCM)',
    '暗号化共有コードを生成しました（AES-256-GCM）',
    '로컬 암호화 공유 코드 생성 완료 (AES-256-GCM)',
  ],
  '复制加密分享码': ['複製加密分享碼', 'Copy Share Code', '共有コードをコピー', '공유 코드 복사'],
  '复制一键导入链接': [
    '複製一鍵匯入連結',
    'Copy 1-Click Invite Link',
    'ワンクリック取込リンクをコピー',
    '원클릭 가져오기 링크 복사',
  ],
  '已复制导入链接': ['已複製匯入連結', 'Link Copied', 'リンクをコピー済', '링크 복사됨'],
  '复制口令': ['複製口令', 'Copy Passphrase', '合言葉をコピー', '암호 복사'],
  '导入链接仅含 # 哈希密文（绝不经过服务器，也不含口令）。请务必将分享码/链接与口令通过不同渠道分开发送。': [
    '匯入連結僅含 # 雜湊密文（絕不經過伺服器，也不含口令）。請務必將分享碼/連結與口令透過不同管道分開發送。',
    'The link stores ciphertext only in the # hash fragment (never sent to servers, no passphrase included). Always send the passphrase over a separate channel.',
    'リンクには # ハッシュ内の暗号文のみ含まれます（サーバー非送信・合言葉なし）。合言葉は必ず別経路で伝えてください。',
    '링크에는 # 해시 암호문만 포함됩니다(서버 전송 안 됨, 암호 미포함). 공유 코드/링크와 암호는 반드시 서로 다른 채널로 보내세요.',
  ],
  '已解密启用朋友共享配置': [
    '已解密啟用朋友共享設定',
    'Friend’s Shared AI Config Enabled Locally',
    '友人の共有AI設定をローカルで有効化しました',
    '친구가 공유한 AI 설정이 로컬에 적용되었습니다',
  ],
  '请先填写完整的 API Base URL 和模型名称': [
    '請先填寫完整的 API Base URL 和模型名稱',
    'Please fill in both API Base URL and Model name first.',
    '先に API Base URL とモデル名を入力してください。',
    '먼저 API Base URL과 모델 이름을 모두 입력해 주세요.',
  ],
  '请设置至少 4 位加密口令（建议 6 位以上字母与数字组合）': [
    '請設定至少 4 位加密口令（建議 6 位以上字母與數字組合）',
    'Please set a passphrase of at least 4 characters (6+ letters & digits recommended).',
    '4文字以上の合言葉を設定してください（英数字6文字以上推奨）。',
    '최소 4자 이상의 암호를 설정해 주세요 (영문·숫자 6자 이상 권장).',
  ],
  '当前环境不支持本地 Web Crypto 加密，请在 HTTPS 或 localhost 下使用': [
    '目前環境不支援本機 Web Crypto 加密，請在 HTTPS 或 localhost 下使用',
    'Web Crypto API is unavailable here — please use HTTPS or localhost.',
    'この環境では Web Crypto が利用できません。HTTPS または localhost で開いてください。',
    '현재 환경에서 Web Crypto를 지원하지 않습니다. HTTPS 또는 localhost에서 사용해 주세요.',
  ],
  '当前环境不支持本地 Web Crypto 解密，请在 HTTPS 或 localhost 下使用': [
    '目前環境不支援本機 Web Crypto 解密，請在 HTTPS 或 localhost 下使用',
    'Web Crypto API is unavailable here — please use HTTPS or localhost.',
    'この環境では Web Crypto が利用できません。HTTPS または localhost で開いてください。',
    '현재 환경에서 Web Crypto를 지원하지 않습니다. HTTPS 또는 localhost에서 사용해 주세요.',
  ],
  '生成加密分享码失败，请检查配置后重试': [
    '產生加密分享碼失敗，請檢查設定後重試',
    'Failed to encrypt share code — please check your config and retry.',
    '暗号化コードの生成に失敗しました。設定を確認してください。',
    '암호화 코드 생성에 실패했습니다. 설정을 확인 후 다시 시도해 주세요.',
  ],
  '请输入朋友给你的解密口令': [
    '請輸入朋友給你的解密口令',
    'Please enter the decryption passphrase from your friend.',
    '友人から受け取った復号合言葉を入力してください。',
    '친구에게 받은 복호화 암호를 입력해 주세요.',
  ],
  '未识别到有效的 YULIU-AI1 加密分享码，请检查是否粘贴完整': [
    '未識別到有效的 YULIU-AI1 加密分享碼，請檢查是否貼上完整',
    'No valid YULIU-AI1 encrypted share code found — please paste the full code.',
    '有効な YULIU-AI1 暗号化コードが見つかりません。全文を貼り付けてください。',
    '유효한 YULIU-AI1 암호화 코드를 찾을 수 없습니다. 전체 코드를 붙여넣어 주세요.',
  ],
  '该分享码已超过分享者设定的有效期，请向朋友重新获取': [
    '該分享碼已超過分享者設定的有效期，請向朋友重新取得',
    'This share code has passed the sender’s expiry reminder — please ask your friend for a new one.',
    '共有コードの有効期限が切れています。友人から新しいコードを受け取ってください。',
    '공유자가 설정한 유효기간이 만료되었습니다. 친구에게 새 코드를 요청해 주세요.',
  ],
  '口令错误或分享码已损坏，请向朋友核对口令': [
    '口令錯誤或分享碼已損壞，請向朋友核對口令',
    'Wrong passphrase or corrupted share code — please double-check with your friend.',
    '合言葉が違うかコードが破損しています。友人に確認してください。',
    '암호가 틀렸거나 코드가 손상되었습니다. 친구에게 암호를 다시 확인해 주세요.',
  ],
  'AI 建账草稿（基于上轮累计）· 本地精准预演': [
    'AI 建帳草稿（基於上輪累計）· 本機精準預演',
    'AI Builder Draft (Cumulative Update) · Exact Dry-Run',
    'AI帳簿ドラフト（前ターンから累積更新）・精密試算',
    'AI 장부 초안 (이전 턴 누적 반영) · 정밀 시뮬레이션',
  ],
  '记一笔日常消费': ['記一筆日常消費', 'Log Daily Expense', '日常支出を記録', '일상 소비 기록'],
  '改记计划收支 →': ['改記計畫收支 →', 'Add Planned Entry →', '予定収支を追加 →', '계획 항목 추가 →'],
  '消费内容与金额（支持四则运算）': [
    '消費內容與金額（支援四則運算）',
    'Note & Amount (supports +, -, ×, ÷)',
    '内容と金額（四則演算に対応）',
    '내용 및 금액 (사칙연산 지원)',
  ],
  '保存消费': ['儲存消費', 'Save Expense', '支出を保存', '소비 저장'],
  '记条目': ['記項目', 'Add Entry', '項目追加', '항목 추가'],
  '昨天': ['昨天', 'Yesterday', '昨日', '어제'],
  '默认次月还卡': ['預設次月還卡', 'Default Next Month', '既定（翌月引き落とし）', '기본 다음 달 결제'],
  'AI 建账草稿 · 本地精准预演': ['AI 建帳草稿 · 本地精準預演', 'AI Ledger Draft · Local Dry-Run', 'AI 建帳ドラフト・ローカル検証済', 'AI 가계부 초안 · 로컬 정밀 검증'],
  'AI 优化方案 · 本地精准预演': ['AI 優化方案 · 本地精準預演', 'AI Optimization Plan · Local Dry-Run', 'AI 最適化プラン・ローカル検証済', 'AI 최적화 방안 · 로컬 정밀 검증'],
  '恒等式 100% 核平': ['恆等式 100% 核平', 'Identity 100% Verified', '恒等式 100% 整合', '항등식 100% 일치'],
  '需核对': ['需核對', 'Check Needed', '要確認', '확인 필요'],
  '起算现金 / 周期': ['起算現金 / 週期', 'Start Cash / Horizon', '開始残高 / 期間', '시작 현금 / 기간'],
  '最紧日可花缓冲': ['最緊日可花緩衝', 'Tightest Buffer', '最逼迫日余力', '최저 가용 버퍼'],
  '预估最低可花': ['預估最低可花', 'Est. Min Buffer', '予想最低余力', '예상 최저 가용액'],
  '资金链状态': ['資金鏈狀態', 'Solvency Status', '資金繰り状態', '자금 흐름 상태'],
  '已写入账本': ['已寫入帳本', 'Applied to Ledger', '帳簿に適用済', '장부에 적용됨'],
  '一键创建为新账本': ['一鍵建立為新帳本', 'Create as New Ledger', '新規帳簿として作成', '새 가계부로 생성'],
  '清空当前对话': ['清空當前對話', 'Clear Chat', '会話をクリア', '대화 초기화'],
  '追问诊断，或直接说「把房租改成 2800，再加一笔月定投 1500」...': [
    '追問診斷，或直接說「把房租改成 2800，再加一筆月定投 1500」...',
    'Ask a follow-up, or say "Change rent to 2800 and add 1500/mo DCA"...',
    '質問するか、「家賃を2800に変更し、毎月1500の積立を追加して」と入力...',
    '추가 질문하거나 "월세를 2800으로 바꾸고 월 1500 적립 투자 추가해 줘"라고 입력...',
  ],
  '告诉我你的手头现金、月薪、房租或分期，随时开始建账...': [
    '告訴我你的手頭現金、月薪、房租或分期，隨時開始建帳...',
    'Tell me your cash, monthly pay, rent, or installments to begin...',
    '手元現金・月収・家賃・分割払いなどを教えてスタート...',
    '보유 현금, 월급, 월세, 할부 내역을 알려주시면 시작합니다...',
  ],
  '请先在上方「本机模型配置」填写你自己的 API Key': [
    '請先在上方「本機模型配置」填寫你自己的 API Key',
    'Enter your own API Key under "Local Model Setup" above first',
    'まず上の「ローカルモデル設定」で API キーを入力してください',
    '먼저 위 "로컬 모델 설정"에서 본인의 API 키를 입력해 주세요',
  ],
  '停止': ['停止', 'Stop', '停止', '중지'],
  '发送': ['發送', 'Send', '送信', '전송'],
  '已应用 AI 优化方案（支持撤销）': ['已應用 AI 優化方案（支援撤銷）', 'AI optimization applied (Undo supported)', 'AI 最適化案を適用しました（元に戻せます）', 'AI 최적화 방안 적용됨 (실행 취소 가능)'],
  '赞赏': ['讚賞', 'Sponsor', '応援', '후원'],
  '打赏支持': ['打賞支持', 'Sponsor', '開発を応援', '후원하기'],
  '微信赞赏': ['微信讚賞', 'WeChat Pay', 'WeChat Pay', '위챗페이'],
  '支付宝': ['支付寶', 'Alipay', 'Alipay', '알리페이'],
  'PayPal (国际)': ['PayPal (國際)', 'PayPal (Global)', 'PayPal (海外)', 'PayPal (해외)'],
  '微信扫一扫 · 随心赞赏': ['微信掃一掃 · 隨心讚賞', 'Scan with WeChat Pay', 'WeChat でスキャンして応援', '위챗 스캔으로 자유 후원'],
  '支付宝扫一扫 · 随心赞赏': ['支付寶掃一掃 · 隨心讚賞', 'Scan with Alipay', 'Alipay でスキャンして応援', '알리페이 스캔으로 자유 후원'],
  '保存微信收款码': ['儲存微信收款碼', 'Save WeChat QR', 'WeChat QR を保存', '위챗 QR 저장'],
  '保存支付宝收款码': ['儲存支付寶收款碼', 'Save Alipay QR', 'Alipay QR を保存', '알리페이 QR 저장'],
  '手机端可长按图片或保存后，在微信扫一扫相册识别': [
    '手機端可長按圖片或儲存後，在微信掃一掃相簿識別',
    'On mobile, long-press or save the QR image, then scan it from your gallery in WeChat',
    'スマホでは画像を長押しまたは保存し、WeChat のスキャンから読み取れます',
    '모바일에서는 이미지를 길게 누르거나 저장한 뒤 위챗 스캔 앨범에서 인식하세요',
  ],
  '手机端可长按图片或保存后，在支付宝扫一扫相册识别': [
    '手機端可長按圖片或儲存後，在支付寶掃一掃相簿識別',
    'On mobile, long-press or save the QR image, then scan it from your gallery in Alipay',
    'スマホでは画像を長押しまたは保存し、Alipay のスキャンから読み取れます',
    '모바일에서는 이미지를 길게 누르거나 저장한 뒤 알리페이 스캔 앨범에서 인식하세요',
  ],
  'PayPal 国际赞赏通道': ['PayPal 國際讚賞通道', 'PayPal Global Sponsorship', 'PayPal グローバル応援', 'PayPal 글로벌 후원'],
  'PayPal 收款邮箱': ['PayPal 收款信箱', 'PayPal Recipient Email', 'PayPal 宛先メールアドレス', 'PayPal 수취 이메일'],
  '复制邮箱': ['複製信箱', 'Copy Email', 'メールをコピー', '이메일 복사'],
  '已复制邮箱': ['已複製信箱', 'Email Copied', 'コピー済', '복사됨'],
  '复制上方邮箱后，前往 PayPal 转账页面输入该邮箱即可随心赞助任意金额（一杯咖啡的心意就足够温暖）。': [
    '複製上方信箱後，前往 PayPal 轉帳頁面輸入該信箱即可隨心贊助任意金額（一杯咖啡的心意就足夠溫暖）。',
    'Copy the email above and paste it on PayPal Send Money to tip any amount you like — even a single coffee means the world.',
    '上のメールアドレスをコピーして PayPal 送金ページに入力すると、任意の金額で応援いただけます。',
    '위 이메일을 복사해 PayPal 송금 페이지에 입력하면 원하는 금액으로 자유롭게 후원하실 수 있습니다.',
  ],
  '打开 PayPal 转账页面': ['開啟 PayPal 轉帳頁面', 'Open PayPal Send Money', 'PayPal 送金ページを開く', 'PayPal 송금 페이지 열기'],
  '您的每一份心意，都将直接用于服务器运维与开源版本迭代。打赏完全自愿，即便不打赏，预流的全部核心功能也永远免费开放。': [
    '您的每一份心意，都將直接用於伺服器維運與開源版本迭代。打賞完全自願，即便不打賞，預流的全部核心功能也永遠免費開放。',
    'Every contribution goes directly toward hosting costs and open-source development. Sponsoring is 100% optional — all core features of Yuliu remain free forever.',
    'いただいたご支援はサーバー運用費とオープンソース開発に直接充てられます。応援は完全任意であり、予流のすべてのコア機能は今後も無料でご利用いただけます。',
    '모든 후원금은 서버 운영과 오픈소스 기능 개발에 직접 사용됩니다. 후원은 100% 자발적이며, 예류의 모든 핵심 기능은 영원히 무료로 개방됩니다.',
  ],
};

// Compact Simplified -> Traditional character pair table
const S2T_PAIRS =
  '预預账帳总總览覽历曆细細测測记記笔筆余餘额額备備线線势勢阶階涨漲动動产產净淨资資项項确確变變调調实實时時响響滚滾还還贷貸财財单單计計划劃转轉险險压壓体體检檢胜勝断斷发發机機脱脫报報简簡语語货貨幣幣设設数數据據导導仅僅创創载載范範场場职職儿兒长長储儲户戶现現标標达達档檔节節点點销銷删刪复複制製启啟滤濾关關键鍵个個为為从從来來会會对對与與无無间間后後将將经經过過进進开開门門问問题題说說話話请請让讓给給统統续續级級组組结結构構规規則則选選擇擇录錄万萬亿億号號满滿买買卖賣车車钱錢银銀债債费費税稅损損风風评評鉴鑑验驗证證护護卫衛稳穩乐樂观觀权權离離辞辭换換扫掃仪儀盘盤样樣图圖叠疊减減杂雜极極轻輕松鬆优優显顯隐隱码碼链鏈传傳输輸缩縮云雲页頁栏欄钮鈕击擊画畫随隨应應該該条條类類种種别別属屬状狀態態误誤错錯败敗毕畢终終暂暫继繼迟遲领領准準际際拟擬区區围圍临臨补補释釋归歸积積质質价價宽寬广廣浅淺远遠里裡边邊头頭顶頂层層骤驟筛篩寻尋阅閱讀讀写寫编編輯輯签簽注註详詳况況绍紹帮幫见見馈饋议議于於们們这這谁誰么麼几幾没沒须須却卻虽雖尽儘论論凭憑汇匯购購奖獎红紅礼禮医醫療療养養学學游遊饮飲装裝仓倉赎贖亏虧荡盪冲衝弹彈轨軌迹跡带帶环環饼餅轴軸视視屉屜悬懸触觸势勢丝絲畅暢洁潔专專業業识識纳納较較负負军軍异異浏瀏缓緩丢丟维維独獨立立师師团團隊隊协協员員订訂閱閱宝寶网網絡絡务務诊診处處绝絕纯純锚錨灯燈蝴蝴应應鹅鵝紧緊绷繃跃躍迁遷垫墊气氣虑慮担擔';

const S2T_MAP: Record<string, string> = {};
for (let i = 0; i + 1 < S2T_PAIRS.length; i += 2) {
  S2T_MAP[S2T_PAIRS[i]] = S2T_PAIRS[i + 1];
}

export function toTraditionalChinese(text: string): string {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    out += S2T_MAP[ch] ?? ch;
  }
  return out;
}

const LANG_INDEX: Record<Exclude<LangMode, 'zh-CN'>, 0 | 1 | 2 | 3> = {
  'zh-TW': 0,
  'en-US': 1,
  'ja-JP': 2,
  'ko-KR': 3,
};

function formatCompactWan(prefix: string, numStr: string, lang: Exclude<LangMode, 'zh-CN'>): string {
  if (lang === 'zh-TW') return `${prefix}${numStr}萬`;
  if (lang === 'ja-JP') return `${prefix}${numStr}万`;
  if (lang === 'ko-KR') return `${prefix}${numStr}만`;
  // en-US: convert 10,000 unit (万) cleanly into K / M!
  const n = Number(numStr.replace(/,/g, ''));
  if (!Number.isFinite(n)) return `${prefix}${numStr}×10k`;
  const val = n * 10000;
  if (Math.abs(val) >= 1_000_000) {
    return `${prefix}${(val / 1_000_000).toFixed(2)}M`;
  }
  return `${prefix}${(val / 1_000).toFixed(1)}K`;
}

// Ordered longest-first fallback glossary for arbitrary dynamic/compound phrases (Layer 3)
const LEXICON: Array<[string, Quad]> = [
  ['办公设备免息分期', ['辦公設備免息分期', 'Tech Gear 0% Plan', 'PC機材無利息分割', '장비 무이자 할부']],
  ['新能源车免息分期', ['新能源車免息分期', 'EV Car 0% Plan', 'EV車無利息分割', '전기차 무이자 할부']],
  ['季度专业顾问/副业回款', ['季度專業顧問/副業回款', 'Quarterly Consulting', '四半期副業収入', '분기 자문수입']],
  ['年度绩效奖金', ['年度績效獎金', 'Annual Bonus', '年間業績賞与', '연간 성과급']],
  ['税后月薪', ['稅後月薪', 'Net Salary', '手取り月給', '세후 월급']],
  ['品质公寓房租', ['品質公寓房租', 'Apartment Rent', 'マンション家賃', '아파트 월세']],
  ['餐饮、社交与通勤', ['餐飲、社交與通勤', 'Dining & Commute', '食費・交通費', '식비·교통비']],
  ['年度体检与保险', ['年度體檢與保險', 'Health & Insurance', '健診・保険料', '검진·보험료']],
  ['欧洲深度自由行计划', ['歐洲深度自由行計畫', 'Europe Trip', '欧州旅行計画', '유럽 여행']],
  ['核心宽基 + 纳指阶梯定投', ['核心寬基 + 納指階梯定投', 'Core + Nasdaq DCA', '全世界＋ナス積立', '지수+나스닥 적립']],
  ['按年化', ['按年化', 'At annual', '年率', '연율']],
  ['自动暂停', ['自動暫停', 'auto-pause', '自動一時停止', '자동 일시중지']],
  ['提前还本', ['提前還本', 'prepayment', '繰上返済', '중도상환']],
  ['提前结清', ['提前結清', 'early payoff', '繰上完済', '중도완납']],
  ['累计每月少还', ['累計每月少還', 'Total monthly relief', '累計月間軽減', '누적 월 경감액']],
  ['每月释放', ['每月釋放', 'monthly relief', '毎月解放', '매월 여력']],
  ['还款结束', ['還款結束', 'Paid off', '返済完了', '상환 완료']],
  ['概率分支', ['機率分支', 'prob. branch', '確率分岐', '확률 분기']],
  ['概率因子', ['機率因子', 'prob. factors', '確率要因', '확률 요인']],
  ['概率情景', ['機率情境', 'Prob. Scenarios', '確率シナリオ', '확률 시나리오']],
  ['概率项', ['機率項', 'Probabilistic', '確率項目', '확률 항목']],
  ['达标概率', ['達標機率', 'Safe Odds', '安全確率', '안전 확률']],
  ['不断流概率', ['不斷流機率', 'Solvent Odds', '黒字確率', '흑자 확률']],
  ['起算现金', ['起算現金', 'Start Cash', '開始残高', '시작 현금']],
  ['过渡期花费', ['過渡期花費', 'Pre-Period Spend', '移行期支出', '전환기 지출']],
  ['过渡期末', ['過渡期末', 'Pre-Period End', '移行期末', '전환기 말']],
  ['应急备用金', ['應急備用金', 'Reserve', '緊急予備費', '비상금']],
  ['期末进度', ['期末進度', 'End Progress', '期末進捗', '기말 진행률']],
  ['底线保护暂停', ['底線保護暫停', 'Guard paused', '保護停止', '보호 중지']],
  ['累计提取回流', ['累計提取回流', 'Withdrawn', '累計取崩', '누적 인출']],
  ['缺口保护', ['缺口保護', 'Reserve Guard', '予備費保護', '비상금 보호']],
  ['现金支出', ['現金支出', 'Cash', '現金払', '현금 지출']],
  ['账目异常', ['帳目異常', 'Mismatch', '整合エラー', '잔액 불일치']],
  ['单次入账', ['單次入帳', 'One-time', '単発入金', '단건 입금']],
  ['节点付款', ['節點付款', 'milestones', '分割払', '분할 결제']],
  ['刷卡占用', ['刷卡占用', 'Card used', 'カード利用', '카드 사용']],
  ['通胀联动', ['通膨聯動', 'Inflation-linked', 'インフレ連動', '물가 연동']],
  ['等额本息', ['等額本息', 'Equal Pmt', '元利均等', '원리금균등']],
  ['等额本金', ['等額本金', 'Equal Prin.', '元金均等', '원금균등']],
  ['先息后本', ['先息後本', 'Int-Only', '利息先払', '만기일시']],
  ['起提取', ['起提取', 'drawdown', '取崩開始', '인출 시작']],
  ['还完', ['還完', 'paid off', '完済', '완납']],
  ['刷卡', ['刷卡', 'Card', 'クレカ', '카드']],
  ['结清', ['結清', 'payoff', '完済', '완납']],
  ['调供', ['調供', 'Pmt tiers', '返済変更', '상환 변경']],
  ['调价', ['調價', 'Price adj.', '価格変動', '가격 변동']],
  ['阶段', ['階段', 'stages', '段階', '단계']],
  ['覆写', ['覆寫', 'overrides', '上書き', '덮어쓰기']],
  ['事件', ['事件', 'events', 'イベント', '이벤트']],
  ['过渡期', ['過渡期', 'Pre-period', '移行期', '전환기']],
  ['起算', ['起算', 'Start', '開始', '시작']],
  ['备用金', ['備用金', 'Reserve', '予備費', '비상금']],
  ['备用线', ['備用線', 'Reserve', '予備費', '비상금']],
  ['最低日', ['最低日', 'Min Date', '最低日', '최저일']],
  ['最低', ['最低', 'Min', '最低', '최저']],
  ['首期', ['首期', 'Start', '初回', '초기']],
  ['峰值', ['峰值', 'Peak', '最大', '최고']],
  ['末期', ['末期', 'End', '最終', '말기']],
  ['期末', ['期末', 'End', '期末', '기말']],
  ['含投资', ['含投資', 'Inv.', '投資込', '투자 포함']],
  ['年化', ['年化', 'Annual', '年率', '연율']],
  ['月化', ['月化', 'Monthly', '月率', '월율']],
  ['月供', ['月供', 'Monthly', '月返済', '월 상환']],
  ['月均', ['月均', 'Avg/mo', '月平均', '월평균']],
  ['月余', ['月餘', 'Net/mo', '月収支', '월 수지']],
  ['日均', ['日均', 'Daily', '日平均', '일평균']],
  ['本金', ['本金', 'Principal', '元本', '원금']],
  ['收益', ['收益', 'Gain', '収益', '수익']],
  ['目标', ['目標', 'Goal', '目標', '목표']],
  ['进度', ['進度', 'Progress', '進捗', '진행률']],
  ['达成', ['達成', 'reached', '達成', '달성']],
  ['可花', ['可花', 'Spendable', '余剰', '가용']],
  ['账面', ['帳面', 'Cash', '現金', '현금']],
  ['入账', ['入帳', 'inflow', '入金', '입금']],
  ['扣款', ['扣款', 'debit', '引落', '출금']],
  ['定投', ['定投', 'DCA', '積立', '적립']],
  ['投入', ['投入', 'Contrib.', '積立', '적립']],
  ['通胀', ['通膨', 'Inflation', 'インフレ', '물가']],
  ['分支', ['分支', 'branches', '分岐', '분기']],
  ['突发', ['突發', 'Shock', '突発', '돌발']],
  ['每月', ['每月', 'Monthly', '毎月', '매월']],
  ['每季', ['每季', 'Quarterly', '四半期', '매분기']],
  ['每年', ['每年', 'Yearly', '毎年', '매년']],
  ['/年', ['/年', '/yr', '/年', '/년']],
  ['/月', ['/月', '/mo', '/月', '/월']],
  ['/天', ['/天', '/day', '/日', '/일']],
];

function translatePattern(trimmed: string, lang: Exclude<LangMode, 'zh-CN'>): string | null {
  const idx = LANG_INDEX[lang];
  let m: RegExpMatchArray | null;

  // 1. Compact money with 万 (e.g. "¥2.20万", "+¥120.00万", "¥160.10万")
  if ((m = trimmed.match(/^([+-]?(?:NT\$|HK\$|[¥$€₩])?)([\d,.]+)万$/))) {
    return formatCompactWan(m[1], m[2], lang);
  }

  // 2. Period / Month labels (specific compound forms FIRST — never greedy!)
  // "第 48 月 (2030-12)" or "第 108 月 (2035-12 · 37岁)"
  if ((m = trimmed.match(/^第\s*(\d+)\s*月\s*\(([^)]+)\)$/))) {
    const [, n, ym] = m;
    const inner = translateText(ym, lang);
    const out: Quad = [`第 ${n} 月 (${inner})`, `M${n} (${inner})`, `${n}ヶ月目 (${inner})`, `${n}개월 (${inner})`];
    return out[idx];
  }
  // "第 0 月（最低）" / "第 3 月（最低）"
  if ((m = trimmed.match(/^第\s*(\d+)\s*月[（(]最低[）)]$/))) {
    const [, n] = m;
    const out: Quad = [
      `第 ${n} 月（最低）`,
      n === '0' ? 'Pre-Period (Min)' : `Month ${n} (Min)`,
      n === '0' ? '移行期（最低）' : `${n}ヶ月目（最低）`,
      n === '0' ? '전환기 (최저)' : `${n}개월 (최저)`,
    ];
    return out[idx];
  }
  // "第 60 月期末"
  if ((m = trimmed.match(/^第\s*(\d+)\s*月期末$/))) {
    const [, n] = m;
    const out: Quad = [`第 ${n} 月期末`, `End of M${n}`, `${n}ヶ月末`, `${n}개월 기말`];
    return out[idx];
  }
  // "第 1 月末" / "第 12 月末"
  if ((m = trimmed.match(/^第\s*(\d+)\s*月末$/))) {
    const [, n] = m;
    const out: Quad = [`第 ${n} 月末`, `End of M${n}`, `${n}ヶ月末`, `${n}개월 말`];
    return out[idx];
  }
  // "第 11 月" / "第 13 月"
  if ((m = trimmed.match(/^第\s*(\d+)\s*月$/))) {
    const [, n] = m;
    const out: Quad = [`第 ${n} 月`, `Month ${n}`, `${n}ヶ月目`, `${n}개월`];
    return out[idx];
  }
  // "第11月释放" / "11月释放"
  if ((m = trimmed.match(/^第?\s*(\d+)\s*月释放$/))) {
    const [, n] = m;
    const out: Quad = [`第${n}月釋放`, `M${n} Relief`, `${n}ヶ月目解放`, `${n}월 여력`];
    return out[idx];
  }
  // "第 13 月收支解剖"
  if ((m = trimmed.match(/^第\s*(\d+)\s*月收支解剖$/))) {
    const [, n] = m;
    const out: Quad = [`第 ${n} 月收支解剖`, `Month ${n} Breakdown`, `${n}ヶ月目の収支詳細`, `${n}개월 수지 상세`];
    return out[idx];
  }
  // "60 月期末净资产" / "26 月期末 (现值)"
  if ((m = trimmed.match(/^(\d+)\s*月期末(净资产)?(\s*\(现值\))?$/))) {
    const [, n, isNw, isReal] = m;
    const out: Quad = [
      `${n} 月期末${isNw ? '淨資產' : ''}${isReal ? ' (現值)' : ''}`,
      `M${n} ${isNw ? 'Net Worth' : 'Ending'}${isReal ? ' (Real)' : ''}`,
      `${n}ヶ月末${isNw ? '純資産' : '残高'}${isReal ? ' (実質)' : ''}`,
      `${n}개월 기말${isNw ? ' 순자산' : ''}${isReal ? ' (실질)' : ''}`,
    ];
    return out[idx];
  }
  // "60 月累计去向"
  if ((m = trimmed.match(/^(\d+)\s*月累计去向$/))) {
    const [, n] = m;
    const out: Quad = [`${n} 月累計去向`, `${n}-Mo Total Split`, `${n}ヶ月累計内訳`, `${n}개월 누적 구성`];
    return out[idx];
  }
  // "60 月 (5年)" / "60 个月 (5年)" / "26 个月" / "24 月"
  if ((m = trimmed.match(/^(\d+)\s*个?月(?:\s*\((\d+(?:\.\d+)?)年\))?$/))) {
    const [, mo, yr] = m;
    if (lang === 'zh-TW') return `${mo} 個月${yr ? ` (${yr}年)` : ''}`;
    if (lang === 'en-US') return `${mo} mo${yr ? ` (${yr}y)` : ''}`;
    if (lang === 'ja-JP') return `${mo}ヶ月${yr ? ` (${yr}年)` : ''}`;
    return `${mo}개월${yr ? ` (${yr}년)` : ''}`;
  }
  // "(60个月)"
  if ((m = trimmed.match(/^\((\d+)\s*个?月\)$/))) {
    const [, mo] = m;
    const out: Quad = [`(${mo}個月)`, `(${mo} mo)`, `(${mo}ヶ月)`, `(${mo}개월)`];
    return out[idx];
  }
  // "12月" / "5月" (calendar month pill or chart x-tick)
  if ((m = trimmed.match(/^(\d+)月$/))) {
    const [, n] = m;
    const out: Quad = [`${n}月`, `M${n}`, `${n}月`, `${n}월`];
    return out[idx];
  }
  // "前1年" / "前 3 年"
  if ((m = trimmed.match(/^前\s*(\d+)\s*年$/))) {
    const [, yr] = m;
    const out: Quad = [`前${yr}年`, `${yr}Y`, `${yr}年`, `${yr}년`];
    return out[idx];
  }
  // "前6月"
  if ((m = trimmed.match(/^前\s*(\d+)\s*月$/))) {
    const [, mo] = m;
    const out: Quad = [`前${mo}月`, `${mo}M`, `${mo}ヶ月`, `${mo}개월`];
    return out[idx];
  }
  // "2 年 · 24 个月"
  if ((m = trimmed.match(/^(\d+)\s*年\s*·\s*(\d+)\s*个月$/))) {
    const [, y, mo] = m;
    const out: Quad = [`${y} 年 · ${mo} 個月`, `${y}y · ${mo} mo`, `${y}年・${mo}ヶ月`, `${y}년 · ${mo}개월`];
    return out[idx];
  }
  // "1 年" / "20 年" / "5年"
  if ((m = trimmed.match(/^(.+?)[（(]月余\s*([\d.]+)%\s*投入[）)]$/))) {
    const [, base, pct] = m;
    const b = translateText(base.trim(), lang);
    const out: Quad = [
      `${b}（月餘 ${pct}% 投入）`,
      `${b} (${pct}% Surplus)`,
      `${b}（月余剰 ${pct}%）`,
      `${b} (월 잉여 ${pct}%)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^(.+?)[（(]超备用金\s*([\d.]+)%\s*归集[）)]$/))) {
    const [, base, pct] = m;
    const b = translateText(base.trim(), lang);
    const out: Quad = [
      `${b}（超備用金 ${pct}% 歸集）`,
      `${b} (${pct}% Sweep)`,
      `${b}（超過 ${pct}% スイープ）`,
      `${b} (초과 ${pct}% 이체)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^当月净结余\s*([^×]+)\s*×\s*([\d.]+)%(?:\s*·\s*备用金保底缩减)?$/))) {
    const [, base, pct] = m;
    const trimmedGuard = trimmed.includes('备用金保底缩减');
    const out: Quad = [
      `當月淨結餘 ${base.trim()} × ${pct}%${trimmedGuard ? ' · 備用金保底縮減' : ''}`,
      `Net surplus ${base.trim()} × ${pct}%${trimmedGuard ? ' · trimmed for reserve' : ''}`,
      `当月純余剰 ${base.trim()} × ${pct}%${trimmedGuard ? '・予備費保護減額' : ''}`,
      `당월 순잉여 ${base.trim()} × ${pct}%${trimmedGuard ? ' · 비상금 보호 축소' : ''}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^超备用金闲钱\s*([^×]+)\s*×\s*([\d.]+)%$/))) {
    const [, base, pct] = m;
    const out: Quad = [
      `超備用金閒錢 ${base.trim()} × ${pct}%`,
      `Excess above reserve ${base.trim()} × ${pct}%`,
      `予備費超過現金 ${base.trim()} × ${pct}%`,
      `비상금 초과 현금 ${base.trim()} × ${pct}%`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^月末按净结余\s*([\d.]+)%\s*投入$/))) {
    const [, pct] = m;
    const out: Quad = [
      `月末按淨結餘 ${pct}% 投入`,
      `Month-end ${pct}% of net surplus`,
      `月末純余剰の ${pct}% を積立`,
      `월말 순잉여 ${pct}% 투자`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^月末按超备用金\s*([\d.]+)%\s*归集$/))) {
    const [, pct] = m;
    const out: Quad = [
      `月末按超備用金 ${pct}% 歸集`,
      `Month-end ${pct}% excess sweep`,
      `月末予備費超過の ${pct}% を帰集`,
      `월말 비상금 초과 ${pct}% 이체`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^月余\s*([\d.]+)%$/))) {
    const [, pct] = m;
    const out: Quad = [`月餘 ${pct}%`, `${pct}% Surplus`, `月余剰 ${pct}%`, `월 잉여 ${pct}%`];
    return out[idx];
  }
  if ((m = trimmed.match(/^超备\s*([\d.]+)%$/))) {
    const [, pct] = m;
    const out: Quad = [`超備 ${pct}%`, `${pct}% Sweep`, `超過 ${pct}%`, `초과 ${pct}%`];
    return out[idx];
  }
  if ((m = trimmed.match(/^超备用金\s*([\d.]+)%$/))) {
    const [, pct] = m;
    const out: Quad = [`超備用金 ${pct}%`, `${pct}% Excess`, `超過 ${pct}%`, `비상금 초과 ${pct}%`];
    return out[idx];
  }
  if ((m = trimmed.match(/^月均\s+([^\u4e00-\u9fff]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`月均 ${amt}`, `Avg ${amt}/mo`, `月平均 ${amt}`, `월평균 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^上限\s+([^\u4e00-\u9fff]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`上限 ${amt}`, `Cap ${amt}`, `上限 ${amt}`, `상한 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^同口径多笔比例合计\s*(\d+)%，月末将按比例自动封顶至\s*100%$/))) {
    const [, sum] = m;
    const out: Quad = [
      `同口徑多筆比例合計 ${sum}%，月末將按比例自動封頂至 100%`,
      `Combined total is ${sum}% — month-end allocations will scale proportionally to 100%`,
      `同方式の合計が ${sum}% のため、月末に自動で合計 100% へ按分調整されます`,
      `동일 방식 합계가 ${sum}%이므로 월말에 비례하여 100%로 자동 조정됩니다`,
    ];
    return out[idx];
  }

  if ((m = trimmed.match(/^通胀折现\s*\(-([\d.]+)%\)$/))) {
    const [, rate] = m;
    const out: Quad = [
      `通膨折現 (-${rate}%)`,
      `Inflation (-${rate}%/yr)`,
      `インフレ割引 (-${rate}%)`,
      `물가 할인 (-${rate}%)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^账本自检\s*·\s*发现\s*(\d+)\s*项优化建议$/))) {
    const [, n] = m;
    const out: Quad = [
      `帳本自檢 · 發現 ${n} 項優化建議`,
      `Ledger Audit · ${n} suggestion(s)`,
      `帳簿チェック・${n}件の改善提案`,
      `장부 자가진단 · ${n}개 개선 제안`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)分$/))) {
    const [, s] = m;
    const out: Quad = [`${s}分`, `${s} pts`, `${s}点`, `${s}점`];
    return out[idx];
  }
  if ((m = trimmed.match(/^检测到「(.+)」录为收入，而起算现金为\s*¥0$/))) {
    const [, name] = m;
    const b = translateText(name, lang);
    const out: Quad = [
      `檢測到「${b}」錄為收入，而起算現金為 ¥0`,
      `"${b}" is logged as income while starting cash is 0`,
      `開始残高が0のまま「${b}」が収入として登録されています`,
      `시작 현금이 0원인데 "${b}" 항목이 수입으로 기록되어 있습니다`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^建议把\s*([^\s]+)\s*合并到顶部「起算现金」基准中，避免核对余额和统计收入时混淆$/))) {
    const [, amt] = m;
    const out: Quad = [
      `建議把 ${amt} 合併到頂部「起算現金」基準中，避免核對餘額和統計收入時混淆`,
      `Merge ${amt} into Starting Cash so balance checks and income stats stay accurate`,
      `${amt} を開始残高へ統合すると残高照合や収入集計が正確になります`,
      `잔액 대조와 수입 통계 혼동을 막기 위해 ${amt}을(를) 시작 현금에 병합하세요`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^按你当前每月基本生存开支（房租\+生活费）测算，建议至少锁定\s*([^\s]+)\s*作为预警底线$/))) {
    const [, amt] = m;
    const out: Quad = [
      `按你目前每月基本生存開支（房租+生活費）測算，建議至少鎖定 ${amt} 作為預警底線`,
      `Based on your monthly survival cost (rent + living), lock at least ${amt} as your safety floor`,
      `毎月の基本生存支出から、最低 ${amt} を予備費ラインに設定することを推奨します`,
      `월 기본 생존비(월세+생활비) 기준 최소 ${amt}을(를) 비상금 선으로 권장합니다`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^一键设为\s*(.+)$/))) {
    const [, amt] = m;
    const out: Quad = [`一鍵設為 ${amt}`, `Set to ${amt}`, `${amt}に設定`, `${amt} 설정`];
    return out[idx];
  }
  if ((m = trimmed.match(/^过渡期（(\d+)\s*天）尚未预留日常花销$/))) {
    const [, d] = m;
    const out: Quad = [
      `過渡期（${d} 天）尚未預留日常花銷`,
      `No daily spending budgeted for the ${d}-day pre-period`,
      `移行期（${d}日間）の日常支出が未設定です`,
      `전환기(${d}일) 일상 지출 예산이 비어 있습니다`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^发薪前这\s*(\d+)\s*天的零散吃饭通勤若未预留，每记一笔日常消费都会直接压低起算余额$/))) {
    const [, d] = m;
    const out: Quad = [
      `發薪前這 ${d} 天的零散吃飯通勤若未預留，每記一筆日常消費都會直接壓低起算餘額`,
      `Without a ${d}-day pre-payday allowance, every daily expense logged deducts directly from starting cash`,
      `給料日前 ${d}日間の生活費を未設定だと、日常記録のたびに開始残高が減ります`,
      `급여 전 ${d}일 생활비를 미설정하면 일상 지출 기록마다 시작 현금이 바로 차감됩니다`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^预留\s*(.+)$/))) {
    const [, amt] = m;
    const out: Quad = [`預留 ${amt}`, `Budget ${amt}`, `${amt}を計上`, `${amt} 반영`];
    return out[idx];
  }
  if ((m = trimmed.match(/^高息负债「(.+)」\(([\d.]+)%\)\s*可提前结清省息$/))) {
    const [, name, apr] = m;
    const b = translateText(name, lang);
    const out: Quad = [
      `高息負債「${b}」(${apr}%) 可提前結清省息`,
      `High-APR loan "${b}" (${apr}%) can be paid off early to save interest`,
      `高金利ローン「${b}」(${apr}%) は繰上完済で利息節約可能`,
      `고금리 대출 "${b}" (${apr}%) 조기 상환으로 이자 절감 가능`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^最早可在\s*([\d-]+)\s*一次性结清（需付\s*([^）]+)），预计省息\s*([^\s]+)\s*且不破底线$/))) {
    const [, ym, pay, save] = m;
    const out: Quad = [
      `最早可在 ${ym} 一次性結清（需付 ${pay}），預計省息 ${save} 且不破底線`,
      `Earliest safe payoff in ${ym} (${pay} needed), saving ~${save} interest without dipping reserve`,
      `最短 ${ym} に一括完済可能（必要額 ${pay}・約 ${save} の利息節約・予備費維持）`,
      `최단 ${ym} 일시 상환 가능 (필요액 ${pay}, 약 ${save} 이자 절감 · 비상금 유지)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^设为\s*([\d-]+)\s*(?:提前)?结清$/))) {
    const [, ym] = m;
    const out: Quad = [`設為 ${ym} 結清`, `Set payoff ${ym}`, `${ym}完済に設定`, `${ym} 상환 설정`];
    return out[idx];
  }
  if ((m = trimmed.match(/^已计划于\s*([\d-]+)\s*提前结清$/))) {
    const [, ym] = m;
    const out: Quad = [
      `已計畫於 ${ym} 提前結清`,
      `Scheduled for early payoff in ${ym}`,
      `${ym} に繰上完済を設定済`,
      `${ym} 조기 상환 예정됨`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^已推演\s*(\d+)\s*年，建议补充出生日期$/))) {
    const [, yrs] = m;
    const out: Quad = [
      `已推演 ${yrs} 年，建議補充出生日期`,
      `${yrs}-year horizon active — add your birth date`,
      `${yrs}年予測中・生年月日の登録を推奨`,
      `${yrs}년 예측 중 · 생년월일 입력 권장`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^总待还\s*([^·]+)\s*·\s*月供合计\s*(.+)$/))) {
    const [, tot, mp] = m;
    const out: Quad = [
      `總待還 ${tot.trim()} · 月供合計 ${mp.trim()}`,
      `Remaining ${tot.trim()} · ${mp.trim()}/mo`,
      `残債計 ${tot.trim()}・月返済 ${mp.trim()}`,
      `총 잔액 ${tot.trim()} · 월 상환 ${mp.trim()}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^待还\s*([^·]+)\s*·\s*月供\s*(.+)$/))) {
    const [, tot, mp] = m;
    const out: Quad = [
      `待還 ${tot.trim()} · 月供 ${mp.trim()}`,
      `Debt ${tot.trim()} · ${mp.trim()}/mo`,
      `残債 ${tot.trim()}・月 ${mp.trim()}`,
      `잔액 ${tot.trim()} · 월 ${mp.trim()}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^最高年化\s*([\d.]+)%$/))) {
    const [, apr] = m;
    const out: Quad = [`最高年化 ${apr}%`, `Max ${apr}% APR`, `最大年率 ${apr}%`, `최고 연 ${apr}%`];
    return out[idx];
  }
  if ((m = trimmed.match(/^可提前省息\s*(.+)$/))) {
    const [, amt] = m;
    const out: Quad = [`可提前省息 ${amt}`, `Save ${amt} int.`, `最大 ${amt} 節約`, `${amt} 이자 절감`];
    return out[idx];
  }
  if ((m = trimmed.match(/^最早安全结清：([\d-]+)（需付\s*([^）]+)）·\s*预计省息\s*(.+)$/))) {
    const [, ym, pay, save] = m;
    const out: Quad = [
      `最早安全結清：${ym}（需付 ${pay}）· 預計省息 ${save}`,
      `Earliest safe payoff: ${ym} (${pay}) · Save ~${save}`,
      `最短安全完済：${ym}（${pay}）・約 ${save} 節約`,
      `최단 안전 상환: ${ym} (${pay}) · 약 ${save} 절감`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^(.+?)\s*\(([\d.]+)%\)\s*可于\s*([\d-]+)\s*结清省息\s*(.+)$/))) {
    const [, name, apr, ym, save] = m;
    const b = translateText(name.trim(), lang);
    const out: Quad = [
      `${b} (${apr}%) 可於 ${ym} 結清省息 ${save}`,
      `${b} (${apr}%) payoff in ${ym} saves ${save}`,
      `${b} (${apr}%) は ${ym} 完済で ${save} 節約`,
      `${b} (${apr}%) ${ym} 상환 시 ${save} 절감`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^近期月均实花\s*([^，]+)，与当前生活费预算\s*([^\s]+)\s*存在偏差$/))) {
    const [, avg, bud] = m;
    const out: Quad = [
      `近期月均實花 ${avg}，與目前生活費預算 ${bud} 存在偏差`,
      `Recent avg spend (${avg}/mo) differs from your living budget (${bud})`,
      `直近の月平均実支出（${avg}）が生活費予算（${bud}）と乖離しています`,
      `최근 월평균 실지출(${avg})이 현재 생활비 예산(${bud})과 차이가 있습니다`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^一键校准生活费为\s*(.+)$/))) {
    const [, amt] = m;
    const out: Quad = [
      `一鍵校準生活費為 ${amt}`,
      `Calibrate Living to ${amt}`,
      `生活費を ${amt} に補正`,
      `생활비 ${amt}로 보정`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^已将生活费预算校准为\s*([^/]+)\/月$/))) {
    const [, amt] = m;
    const out: Quad = [
      `已將生活費預算校準為 ${amt}/月`,
      `Living budget calibrated to ${amt}/mo`,
      `生活費予算を ${amt}/月 に補正しました`,
      `생활비 예산을 ${amt}/월로 보정했습니다`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^剩\s*([^·]+)\s*·\s*([^/]+)\/天$/))) {
    const [, rem, daily] = m;
    const out: Quad = [
      `剩 ${rem.trim()} · ${daily.trim()}/天`,
      `${rem.trim()} left · ${daily.trim()}/d`,
      `残 ${rem.trim()}・${daily.trim()}/日`,
      `잔여 ${rem.trim()} · ${daily.trim()}/일`,
    ];
    return out[idx];
  }

  if ((m = trimmed.match(/^今日\s*\+(\d+)\s*·\s*累计\s*(\d+)$/))) {
    const [, td, tot] = m;
    const out: Quad = [
      `今日 +${td} · 累計 ${tot}`,
      `Today +${td} · Total ${tot}`,
      `今日 +${td}・累計 ${tot}`,
      `오늘 +${td} · 누적 ${tot}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^今日\s*\+(\d+)\s*·\s*回访\s*(\d+)$/))) {
    const [, td, ret] = m;
    const out: Quad = [
      `今日 +${td} · 回訪 ${ret}`,
      `Today +${td} · Returning ${ret}`,
      `今日 +${td}・リピート ${ret}`,
      `오늘 +${td} · 재방문 ${ret}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^累计访客\s*([\d,]+)$/))) {
    const [, n] = m;
    const out: Quad = [`累計訪客 ${n}`, `All-time UV ${n}`, `累計訪問者 ${n}`, `누적 방문자 ${n}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^区间新增\s*\+(\d+)\s*·\s*云账本\s*(\d+)$/))) {
    const [, nu, cl] = m;
    const out: Quad = [
      `區間新增 +${nu} · 雲帳本 ${cl}`,
      `+${nu} in range · ${cl} cloud ledgers`,
      `期間増 +${nu}・クラウド帳簿 ${cl}`,
      `기간 신규 +${nu} · 클라우드 장부 ${cl}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^累计反馈\s*(\d+)\s*条$/))) {
    const [, n] = m;
    const out: Quad = [`累計回饋 ${n} 條`, `${n} total feedbacks`, `累計 ${n} 件`, `누적 피드백 ${n}건`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*人\s*·\s*(\d+)\s*次\s*\((\d+%)\)$/))) {
    const [, u, c, p] = m;
    const out: Quad = [
      `${u} 人 · ${c} 次 (${p})`,
      `${u} users · ${c} events (${p})`,
      `${u}人・${c}回 (${p})`,
      `${u}명 · ${c}회 (${p})`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^共\s*(\d+)\s*位$/))) {
    const [, n] = m;
    const out: Quad = [`共 ${n} 位`, `${n} total`, `計 ${n} 名`, `총 ${n}명`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*个云账本$/))) {
    const [, n] = m;
    const out: Quad = [`${n} 個雲帳本`, `${n} cloud ledgers`, `クラウド帳簿 ${n} 件`, `클라우드 장부 ${n}개`];
    return out[idx];
  }

  if ((m = trimmed.match(/^(\d+)\s*年$/))) {
    const [, y] = m;
    const out: Quad = [`${y} 年`, `${y}Y`, `${y}年`, `${y}년`];
    return out[idx];
  }
  // "每月 5 号"
  if ((m = trimmed.match(/^每月\s*(\d+)\s*号$/))) {
    const [, d] = m;
    const out: Quad = [`每月 ${d} 號`, `Day ${d}`, `毎月${d}日`, `매월 ${d}일`];
    return out[idx];
  }
  // "2026-12-25 起算 · 每月 5 号发薪"
  if ((m = trimmed.match(/^(\d{4}-\d{2}-\d{2})\s*起算\s*·\s*每月\s*(\d+)\s*号发薪$/))) {
    const [, dt, d] = m;
    const out: Quad = [
      `${dt} 起算 · 每月 ${d} 號發薪`,
      `From ${dt} · Payday Day ${d}`,
      `${dt} 開始・毎月${d}日給料`,
      `${dt} 시작 · 매월 ${d}일 월급`,
    ];
    return out[idx];
  }
  // "起算现金 (12-25)"
  if ((m = trimmed.match(/^起算现金\s*\(([^)]+)\)$/))) {
    const [, dt] = m;
    const out: Quad = [`起算現金 (${dt})`, `Start Cash (${dt})`, `開始残高 (${dt})`, `시작 현금 (${dt})`];
    return out[idx];
  }
  // "过渡期（起算至首薪日，共 16 天）"
  if ((m = trimmed.match(/^过渡期[（(]起算至首薪日，共\s*(\d+)\s*天[）)]$/))) {
    const [, d] = m;
    const out: Quad = [
      `過渡期（起算至首薪日，共 ${d} 天）`,
      `Pre-Period (Start to 1st Payday, ${d} days)`,
      `移行期（開始日〜初回給料日、${d}日間）`,
      `전환기 (시작일~첫 급여일, ${d}일)`,
    ];
    return out[idx];
  }
  // "距发薪(16天)"
  if ((m = trimmed.match(/^距发薪\s*[（(](\d+)天[）)]$/))) {
    const [, d] = m;
    const out: Quad = [`距發薪(${d}天)`, `Payday (${d}d)`, `給料日まで(${d}日)`, `급여까지(${d}일)`];
    return out[idx];
  }
  // "16 天" / "169 天"
  if ((m = trimmed.match(/^(\d+)\s*天$/))) {
    const [, d] = m;
    const out: Quad = [`${d} 天`, `${d}d`, `${d}日`, `${d}일`];
    return out[idx];
  }
  // "最低日 01-09" / "最低日 2027-01-09"
  if ((m = trimmed.match(/^最低日\s+([\d-]+)$/))) {
    const [, d] = m;
    const out: Quad = [`最低日 ${d}`, `Min ${d}`, `最低日 ${d}`, `최저일 ${d}`];
    return out[idx];
  }
  // "下个释放点 · 11月"
  if ((m = trimmed.match(/^下个释放点\s*·\s*(\d+)月$/))) {
    const [, n] = m;
    const out: Quad = [`下個釋放點 · ${n}月`, `Next Relief · M${n}`, `次の解放 · ${n}ヶ月目`, `다음 여력 · ${n}개월`];
    return out[idx];
  }
  // "定投目标与复利预期（60 个月）"
  if ((m = trimmed.match(/^定投目标与复利预期[（(](\d+)\s*个月[）)]$/))) {
    const [, n] = m;
    const out: Quad = [
      `定投目標與複利預期（${n} 個月）`,
      `DCA Goals & Compounding (${n} mo)`,
      `積立目標と複利予測（${n}ヶ月）`,
      `적립 목표 및 복리 예측 (${n}개월)`,
    ];
    return out[idx];
  }
  // "期末进度 99.7%" / "进度 99.7%"
  if ((m = trimmed.match(/^(?:期末)?进度\s*([\d.]+)%$/))) {
    const [, p] = m;
    const out: Quad = [`期末進度 ${p}%`, `${p}% of Goal`, `進捗 ${p}%`, `진행률 ${p}%`];
    return out[idx];
  }
  // "2031-05 (第53月) 达成" / "2031-05 达成"
  if ((m = trimmed.match(/^([\d-]+)(?:\s*\(第(\d+)月\))?\s*达成$/))) {
    const [, ym, p] = m;
    const out: Quad = [
      `${ym}${p ? ` (第${p}月)` : ''} 達成`,
      `Goal by ${ym}${p ? ` (M${p})` : ''}`,
      `${ym}${p ? ` (${p}ヶ月目)` : ''} 達成`,
      `${ym}${p ? ` (${p}개월)` : ''} 달성`,
    ];
    return out[idx];
  }
  // "底线保护暂停 3 期"
  if ((m = trimmed.match(/^底线保护暂停\s*(\d+)\s*期$/))) {
    const [, n] = m;
    const out: Quad = [`底線保護暫停 ${n} 期`, `Guard paused ${n} mo`, `保護一時停止 ${n}回`, `보호 일시중지 ${n}회`];
    return out[idx];
  }
  // "余额分支 (4)" / "概率情景（4 分支）" / "4 分支"
  if ((m = trimmed.match(/^余额分支\s*\((\d+)\)$/))) {
    const [, n] = m;
    const out: Quad = [`餘額分支 (${n})`, `Branches (${n})`, `分岐推移 (${n})`, `분기 추이 (${n})`];
    return out[idx];
  }
  if ((m = trimmed.match(/^概率情景[（(](\d+)\s*分支[）)]$/))) {
    const [, n] = m;
    const out: Quad = [`機率情境（${n} 分支）`, `Probabilities (${n})`, `確率分岐（${n}分岐）`, `확률 시나리오 (${n}분기)`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*分支$/))) {
    const [, n] = m;
    const out: Quad = [`${n} 分支`, `${n} branches`, `${n} 分岐`, `${n} 분기`];
    return out[idx];
  }
  if ((m = trimmed.match(/^选中分支\s*\(([\d.]+)%\)$/))) {
    const [, p] = m;
    const out: Quad = [`選中分支 (${p}%)`, `Selected (${p}%)`, `選択分岐 (${p}%)`, `선택 분기 (${p}%)`];
    return out[idx];
  }
  if ((m = trimmed.match(/^概率项\s*\((\d+)\)$/))) {
    const [, n] = m;
    const out: Quad = [`機率項 (${n})`, `Probabilistic (${n})`, `確率項目 (${n})`, `확률 항목 (${n})`];
    return out[idx];
  }
  if ((m = trimmed.match(/^概率与待确认\s*\((\d+)\)$/))) {
    const [, n] = m;
    const out: Quad = [`機率與待確認 (${n})`, `Assumptions (${n})`, `確率・仮定 (${n})`, `확률·가정 (${n})`];
    return out[idx];
  }
  if ((m = trimmed.match(/^历史版本\s*\((\d+)\)$/))) {
    const [, n] = m;
    const out: Quad = [`歷史版本 (${n})`, `History (${n})`, `履歴 (${n})`, `변경 이력 (${n})`];
    return out[idx];
  }
  if ((m = trimmed.match(/^已停用\s*\((\d+)\)$/))) {
    const [, n] = m;
    const out: Quad = [`已停用 (${n})`, `Disabled (${n})`, `無効 (${n})`, `비활성 (${n})`];
    return out[idx];
  }
  // "达标概率 100%" / "达标 100%" / "不断流概率 100.0%"
  if ((m = trimmed.match(/^达标(?:概率)?\s*([\d.]+)%$/))) {
    const [, p] = m;
    const out: Quad = [`達標機率 ${p}%`, `Safe ${p}%`, `安全確率 ${p}%`, `안전 확률 ${p}%`];
    return out[idx];
  }
  if ((m = trimmed.match(/^不断流概率\s*([\d.]+)%$/))) {
    const [, p] = m;
    const out: Quad = [`不斷流機率 ${p}%`, `Solvent ${p}%`, `黒字確率 ${p}%`, `흑자 확률 ${p}%`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*项概率因子$/))) {
    const [, n] = m;
    const out: Quad = [`${n} 項機率因子`, `${n} prob. factors`, `${n}件の確率要因`, `확률 요인 ${n}개`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)%\s*概率分支$/))) {
    const [, p] = m;
    const out: Quad = [`${p}% 機率分支`, `${p}% Branch`, `${p}% 確率分岐`, `${p}% 확률 분기`];
    return out[idx];
  }
  // "今日购买力 (-2.5%/年)"
  if ((m = trimmed.match(/^今日购买力\s*\(-?([\d.]+)%\/年\)$/))) {
    const [, r] = m;
    const out: Quad = [`今日購買力 (-${r}%/年)`, `Real (-${r}%/yr)`, `実質 (-${r}%/年)`, `실질 (-${r}%/년)`];
    return out[idx];
  }
  // "2 阶段" / "阶段 1" / "3 覆写" / "2 次还本" / "2 笔节点" / "3 项" / "2 笔" / "2 个" / "2 事件"
  if ((m = trimmed.match(/^阶段\s*(\d+)$/))) {
    const [, n] = m;
    const out: Quad = [`階段 ${n}`, `Stage ${n}`, `ステージ ${n}`, `단계 ${n}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*阶段$/))) {
    const [, n] = m;
    const out: Quad = [`${n} 階段`, `${n} stages`, `${n}段階`, `${n}단계`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*覆写$/))) {
    const [, n] = m;
    const out: Quad = [`${n} 覆寫`, `${n} overrides`, `${n}件上書`, `${n}개 덮어쓰기`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*次还本$/))) {
    const [, n] = m;
    const out: Quad = [`${n} 次還本`, `${n} prepays`, `${n}回繰上`, `${n}회 중도상환`];
    return out[idx];
  }
  if ((m = trimmed.match(/^第\s*(\d+)\s*笔$/))) {
    const [, n] = m;
    const out: Quad = [`第${n}筆`, `Split #${n}`, `第${n}回`, `${n}회차`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*笔(?:节点)?$/))) {
    const [, n] = m;
    const out: Quad = [`${n} 筆`, `${n} splits`, `${n}回分割`, `${n}회 분할`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*项$/))) {
    const [, n] = m;
    const out: Quad = [`${n} 項`, `${n} rules`, `${n}項目`, `${n}개`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*事件$/))) {
    const [, n] = m;
    const out: Quad = [`${n} 事件`, `${n} events`, `${n}イベント`, `${n}건`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*个$/))) {
    const [, n] = m;
    const out: Quad = [`${n} 個`, `${n}`, `${n}件`, `${n}개`];
    return out[idx];
  }
  if ((m = trimmed.match(/^等\s*(\d+)\s*笔$/))) {
    const [, n] = m;
    const out: Quad = [`等 ${n} 筆`, `(${n} items)`, `ほか${n}件`, `외 ${n}건`];
    return out[idx];
  }
  if ((m = trimmed.match(/^查看全部\s*(\d+)\s*条记录$/))) {
    const [, n] = m;
    const out: Quad = [`查看全部 ${n} 條記錄`, `View all ${n} entries`, `全 ${n} 件を表示`, `전체 ${n}개 항목 보기`];
    return out[idx];
  }
  // "过渡" / "过渡期"
  if (trimmed === '过渡' || trimmed === '过渡期') {
    const out: Quad = [trimmed === '过渡' ? '過渡' : '過渡期', 'Pre', '移行期', '전환기'];
    return out[idx];
  }
  // "已保存 2 个账本 · 占用 14.2 KB"
  if ((m = trimmed.match(/^已保存\s*(\d+)\s*个账本\s*·\s*占用\s*([\d.]+)\s*KB$/))) {
    const [, n, kb] = m;
    const out: Quad = [
      `已儲存 ${n} 個帳本 · 佔用 ${kb} KB`,
      `${n} ledger(s) · ${kb} KB stored locally`,
      `${n}件の帳簿・${kb} KB ローカル保存`,
      `원장 ${n}개 · ${kb} KB 로컬 저장`,
    ];
    return out[idx];
  }
  // "全部 60 期收支已核平" / "1 期存在差额"
  if ((m = trimmed.match(/^全部\s*(\d+)\s*期收支已核平$/))) {
    const [, n] = m;
    const out: Quad = [`全部 ${n} 期收支已核平`, `All ${n} periods balanced`, `全${n}期間 収支整合済`, `전체 ${n}기간 검증 완료`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*期存在差额$/))) {
    const [, n] = m;
    const out: Quad = [`${n} 期存在差額`, `${n} period(s) mismatched`, `${n}期間に差額あり`, `${n}기간 차액 발생`];
    return out[idx];
  }
  // "分期全清 19月" / "全程最低点 过渡期" / "全程最低点 3月"
  if ((m = trimmed.match(/^分期全清\s*(\d+)月$/))) {
    const [, n] = m;
    const out: Quad = [`分期全清 ${n}月`, `Debt-Free M${n}`, `完済 ${n}ヶ月目`, `완납 ${n}월`];
    return out[idx];
  }
  if ((m = trimmed.match(/^全程最低点\s+(.+)$/))) {
    const inner = translateText(m[1], lang);
    const out: Quad = [`全程最低點 ${inner}`, `Lowest ${inner}`, `最低点 ${inner}`, `최저점 ${inner}`];
    return out[idx];
  }
  // "突发 ¥1 万" / "突发 ¥10 万"
  if ((m = trimmed.match(/^突发\s*¥?(\d+)\s*万$/))) {
    const [, n] = m;
    const out: Quad = [
      `突發 ¥${n} 萬`,
      `Shock ¥${Number(n) * 10}K`,
      `突発 ¥${n}万`,
      `돌발 ¥${n}만`,
    ];
    return out[idx];
  }
  // "提前 3 个月达成" / "推迟 2 个月达成" / "提前 3 个月" / "推迟 2 个月"
  if ((m = trimmed.match(/^(提前|推迟)\s*(\d+)\s*个月(达成)?$/))) {
    const [, dir, n, done] = m;
    const earlier = dir === '提前';
    const out: Quad = [
      `${earlier ? '提前' : '推遲'} ${n} 個月${done ? '達成' : ''}`,
      `${n} mo ${earlier ? 'earlier' : 'later'}`,
      `${n}ヶ月${earlier ? '短縮' : '遅延'}`,
      `${n}개월 ${earlier ? '단축' : '지연'}`,
    ];
    return out[idx];
  }
  // "裸辞休息 6 个月" / "降薪至 70%（6 个月）"
  if ((m = trimmed.match(/^裸辞休息\s*(\d+)\s*个月$/))) {
    const [, n] = m;
    const out: Quad = [`裸辭休息 ${n} 個月`, `Sabbatical (${n} mo)`, `休職 ${n}ヶ月`, `휴직 ${n}개월`];
    return out[idx];
  }
  if ((m = trimmed.match(/^降薪至\s*(\d+)%[（(](\d+)\s*个月[）)]$/))) {
    const [, r, n] = m;
    const out: Quad = [`降薪至 ${r}%（${n} 個月）`, `Pay cut to ${r}% (${n} mo)`, `減収 ${r}%（${n}ヶ月）`, `감봉 ${r}% (${n}개월)`];
    return out[idx];
  }
  // "约 5.6 个月安全垫" / "约 169 天"
  if ((m = trimmed.match(/^约\s*([\d.]+)\s*个月(?:安全垫)?$/))) {
    const [, n] = m;
    const out: Quad = [`約 ${n} 個月安全墊`, `~${n} mo cushion`, `約 ${n}ヶ月分`, `약 ${n}개월 여력`];
    return out[idx];
  }
  // "500 次模拟达 ¥55.00万"
  if ((m = trimmed.match(/^500\s*次模拟达\s*(.+)$/))) {
    const val = translateText(m[1], lang);
    const out: Quad = [`500 次模擬達 ${val}`, `500-sim odds for ${val}`, `500回試算で ${val} 到達`, `500회 시뮬레이션 ${val} 달성`];
    return out[idx];
  }
  // "会穿底 (-¥1.20万)"
  if ((m = trimmed.match(/^会穿底\s*\(([^)]+)\)$/))) {
    const val = translateText(m[1], lang);
    const out: Quad = [`會穿底 (${val})`, `Deficit (${val})`, `資金不足 (${val})`, `적자 (${val})`];
    return out[idx];
  }
  // "已撤销：..." / "已重做：..." / "撤销「...」(Ctrl+Z)" / "重做「...」(Ctrl+Shift+Z)"
  if ((m = trimmed.match(/^已撤销：(.+)$/))) {
    const inner = translateText(m[1], lang);
    const out: Quad = [`已復原：${inner}`, `Undone: ${inner}`, `元に戻しました: ${inner}`, `실행 취소됨: ${inner}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^已重做：(.+)$/))) {
    const inner = translateText(m[1], lang);
    const out: Quad = [`已重做：${inner}`, `Redone: ${inner}`, `やり直しました: ${inner}`, `다시 실행됨: ${inner}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^撤销：(.+)$/))) {
    const inner = translateText(m[1], lang);
    const out: Quad = [`復原：${inner}`, `Undo: ${inner}`, `元に戻す：${inner}`, `실행 취소: ${inner}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^重做：(.+)$/))) {
    const inner = translateText(m[1], lang);
    const out: Quad = [`重做：${inner}`, `Redo: ${inner}`, `やり直し：${inner}`, `다시 실행: ${inner}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^撤销「(.+)」\(Ctrl\+Z\)$/))) {
    const inner = translateText(m[1], lang);
    const out: Quad = [`復原「${inner}」(Ctrl+Z)`, `Undo "${inner}" (Ctrl+Z)`, `「${inner}」を戻す (Ctrl+Z)`, `"${inner}" 취소 (Ctrl+Z)`];
    return out[idx];
  }
  if ((m = trimmed.match(/^重做「(.+)」\(Ctrl\+Shift\+Z\)$/))) {
    const inner = translateText(m[1], lang);
    const out: Quad = [`重做「${inner}」(Ctrl+Shift+Z)`, `Redo "${inner}" (Ctrl+Shift+Z)`, `「${inner}」をやり直す (Ctrl+Shift+Z)`, `"${inner}" 다시 실행 (Ctrl+Shift+Z)`];
    return out[idx];
  }
  // Edit History & Change Diff dynamic patterns
  if ((m = trimmed.match(/^保留最近\s*(\d+)\s*次$/))) {
    const [, n] = m;
    const out: Quad = [`保留最近 ${n} 次`, `Last ${n} edits`, `直近 ${n} 件を保持`, `최근 ${n}건 보관`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*个账本$/))) {
    const [, n] = m;
    const out: Quad = [`${n} 個帳本`, `${n} ledger(s)`, `${n}件の帳簿`, `원장 ${n}개`];
    return out[idx];
  }
  if ((m = trimmed.match(/^共影响\s*(\d+)\s*项指标$/))) {
    const [, n] = m;
    const out: Quad = [`共影響 ${n} 項指標`, `${n} metric(s) affected`, `${n}件の指標に影響`, `지표 ${n}개 영향`];
    return out[idx];
  }
  if ((m = trimmed.match(/^共\s*(\d+)\s*期余额保持不变$/))) {
    const [, n] = m;
    const out: Quad = [`共 ${n} 期餘額保持不變`, `${n} period(s) unchanged`, `${n}期間は残高変化なし`, `${n}개 기간 잔액 변동 없음`];
    return out[idx];
  }
  if ((m = trimmed.match(/^过渡期及第\s*1[–-](\d+)\s*期余额保持不变$/))) {
    const [, n] = m;
    const out: Quad = [`過渡期及第 1–${n} 期餘額保持不變`, `Pre-period & M1–M${n} unchanged`, `移行期〜${n}ヶ月目は変化なし`, `전환기 및 1~${n}개월 변동 없음`];
    return out[idx];
  }
  if ((m = trimmed.match(/^第\s*(\d+)\s*月月末余额$/))) {
    const [, n] = m;
    const out: Quad = [`第 ${n} 月月末餘額`, `M${n} Ending Cash`, `${n}ヶ月末残高`, `${n}개월 말 잔액`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(最低账面余额|全程最低余额)[（(]([^）)]+)[）)]$/))) {
    const [, , dt] = m;
    const out: Quad = [`最低帳面餘額（${dt}）`, `Lowest Cash (${dt})`, `最低現金残高 (${dt})`, `최저 현금잔액 (${dt})`];
    return out[idx];
  }
  if ((m = trimmed.match(/^期末余额[（(]([^）)]+)[）)]$/))) {
    const [, ym] = m;
    const out: Quad = [`期末餘額（${ym}）`, `Ending Cash (${ym})`, `期末残高 (${ym})`, `기말 잔액 (${ym})`];
    return out[idx];
  }
  if ((m = trimmed.match(/^期末投资市值[（(]([^）)]+)[）)]$/))) {
    const [, ym] = m;
    const out: Quad = [`期末投資市值（${ym}）`, `Ending Portfolio (${ym})`, `期末投資評価額 (${ym})`, `기말 투자 평가액 (${ym})`];
    return out[idx];
  }
  if ((m = trimmed.match(/^期末净资产[（(]([^）)]+)[）)]$/))) {
    const [, ym] = m;
    const out: Quad = [`期末淨資產（${ym}）`, `Ending Net Worth (${ym})`, `期末純資産 (${ym})`, `기말 순자산 (${ym})`];
    return out[idx];
  }
  if ((m = trimmed.match(/^创建模板账本：(.+)$/))) {
    const inner = translateText(m[1], lang);
    const out: Quad = [`建立範本帳本：${inner}`, `Created from template: ${inner}`, `テンプレート作成：${inner}`, `템플릿 원장 생성: ${inner}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^载入模板：(.+)$/))) {
    const inner = translateText(m[1], lang);
    const out: Quad = [`載入範本：${inner}`, `Loaded template: ${inner}`, `テンプレート読込：${inner}`, `템플릿 불러오기: ${inner}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^新增「(.+)」$/))) {
    const inner = translateText(m[1], lang);
    const out: Quad = [`新增「${inner}」`, `Added "${inner}"`, `「${inner}」を追加`, `"${inner}" 추가`];
    return out[idx];
  }
  if ((m = trimmed.match(/^在情景新增「(.+)」$/))) {
    const inner = translateText(m[1], lang);
    const out: Quad = [`在情境新增「${inner}」`, `Added "${inner}" to scenario`, `シナリオに「${inner}」を追加`, `시나리오에 "${inner}" 추가`];
    return out[idx];
  }
  if ((m = trimmed.match(/^新建情景「(.+)」$/))) {
    const inner = translateText(m[1], lang);
    const out: Quad = [`新建情境「${inner}」`, `Created scenario "${inner}"`, `シナリオ「${inner}」を作成`, `시나리오 "${inner}" 생성`];
    return out[idx];
  }
  if ((m = trimmed.match(/^调整情景「(.+)」起算参数$/))) {
    const inner = translateText(m[1], lang);
    const out: Quad = [`調整情境「${inner}」起算參數`, `Updated "${inner}" baseline`, `「${inner}」の初期設定を変更`, `"${inner}" 기준 설정 수정`];
    return out[idx];
  }
  if ((m = trimmed.match(/^调整情景「(.+)」过渡期$/))) {
    const inner = translateText(m[1], lang);
    const out: Quad = [`調整情境「${inner}」過渡期`, `Updated "${inner}" pre-period`, `「${inner}」の移行期を変更`, `"${inner}" 전환기 수정`];
    return out[idx];
  }
  if ((m = trimmed.match(/^调整情景「(.+)」$/))) {
    const inner = translateText(m[1], lang);
    const out: Quad = [`調整情境「${inner}」`, `Updated scenario "${inner}"`, `シナリオ「${inner}」を変更`, `시나리오 "${inner}" 수정`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(?:决策写入|已写入决策)：(.+)$/))) {
    const inner = translateText(m[1], lang);
    const out: Quad = [`決策寫入：${inner}`, `Applied decision: ${inner}`, `決断を反映：${inner}`, `결정 반영: ${inner}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(?:极速建模写入|已写入)\s*(\d+)\s*项(?:建模指令)?$/))) {
    const [, n] = m;
    const out: Quad = [`極速建模寫入 ${n} 項`, `Quick-added ${n} item(s)`, `クイック入力で ${n} 件追加`, `빠른 입력으로 ${n}건 추가`];
    return out[idx];
  }
  if ((m = trimmed.match(/^现实余额校准\s*\(([^)]+)\)$/))) {
    const [, dt] = m;
    const out: Quad = [`現實餘額校準 (${dt})`, `Reality Check-In (${dt})`, `残高キャリブレーション (${dt})`, `현실 잔액 보정 (${dt})`];
    return out[idx];
  }
  if ((m = trimmed.match(/^已完成\s*([\d-]+)\s*现实校准$/))) {
    const [, dt] = m;
    const out: Quad = [`已完成 ${dt} 現實校準`, `Synced reality balance (${dt})`, `${dt} の残高を同期しました`, `${dt} 현실 잔액 보정 완료`];
    return out[idx];
  }
  if ((m = trimmed.match(/^最低可花\s+([^\u4e00-\u9fff]+)$/))) {
    const [, v] = m;
    const out: Quad = [`最低可花 ${v}`, `Min Spendable ${v}`, `最低余剰 ${v}`, `최저 가용 ${v}`];
    return out[idx];
  }
  // "上次备份：..."
  if ((m = trimmed.match(/^上次备份：(.+)$/))) {
    const out: Quad = [`上次備份：${m[1]}`, `Last backup: ${m[1]}`, `前回バックアップ：${m[1]}`, `최근 백업: ${m[1]}`];
    return out[idx];
  }
  // "方案 B：投入复利 (7%)"
  if ((m = trimmed.match(/^方案\s*B：投入复利\s*\(([\d.]+)%\)$/))) {
    const [, r] = m;
    const out: Quad = [`方案 B：投入複利 (${r}%)`, `Option B: Invest (${r}%)`, `案B：複利投資 (${r}%)`, `안 B: 복리 투자 (${r}%)`];
    return out[idx];
  }
  // "还款结束，每月释放 +¥1,200.00"
  if ((m = trimmed.match(/^还款结束，每月释放\s*(.+)$/))) {
    const out: Quad = [`還款結束，每月釋放 ${m[1]}`, `Paid off: ${m[1]}/mo freed`, `完済により毎月 ${m[1]} 解放`, `상환 완료, 월 ${m[1]} 여력`];
    return out[idx];
  }
  // "按年化 2.5% 通胀将未来金额折算为今日购买力（可在「我的」修改通胀率）"
  if ((m = trimmed.match(/^按年化\s*([\d.]+)%\s*通胀将未来金额折算为今日购买力/))) {
    const [, r] = m;
    const out: Quad = [
      `按年化 ${r}% 通膨將未來金額折算為今日購買力`,
      `Discount future values to today's purchasing power at ${r}%/yr inflation`,
      `年率 ${r}% のインフレ率で将来金額を現在価値に換算`,
      `연 ${r}% 물가상승률로 미래 금액을 오늘 구매력으로 환산`,
    ];
    return out[idx];
  }
  // "累计每月少还 ¥4,400.00"
  if ((m = trimmed.match(/^累计每月少还\s+([^\u4e00-\u9fff]+)$/))) {
    const out: Quad = [`累計每月少還 ${m[1]}`, `Total relief ${m[1]}/mo`, `累計軽減 ${m[1]}/月`, `누적 경감 ${m[1]}/월`];
    return out[idx];
  }

  // "2028-07 起所有分期月供归零（本月释放 +¥3200.00/月）"
  if ((m = trimmed.match(/^([\d-]+)\s*起所有分期月供归零[（(]本月释放\s*\+([^）)]+)\/月[）)]$/))) {
    const [, ym, amt] = m;
    const out: Quad = [
      `${ym} 起所有分期月供歸零（本月釋放 +${amt}/月）`,
      `All installment payments drop to 0 from ${ym} (+${amt}/mo freed)`,
      `${ym} より全分割返済が完了（月 +${amt} 解放）`,
      `${ym}부터 모든 할부 종료 (월 +${amt} 여력 확보)`,
    ];
    return out[idx];
  }

  // "2028-07 起所有分期月供归零"
  if ((m = trimmed.match(/^([\d-]+)\s*起所有分期月供归零$/))) {
    const [, ym] = m;
    const out: Quad = [
      `${ym} 起所有分期月供歸零`,
      `All installment payments drop to 0 from ${ym}`,
      `${ym} より全分割返済が完了`,
      `${ym}부터 모든 할부 상환 종료`,
    ];
    return out[idx];
  }
  // "2027-01 起"
  if ((m = trimmed.match(/^([\d-]+)\s*起$/))) {
    const [, ym] = m;
    const out: Quad = [`${ym} 起`, `From ${ym}`, `${ym}〜`, `${ym}부터`];
    return out[idx];
  }
  // "压缩后 2.5 KB" / "已压缩 2.5 KB"
  if ((m = trimmed.match(/^(?:压缩后|已压缩)\s*([\d.]+)\s*KB$/))) {
    const [, kb] = m;
    const out: Quad = [`壓縮後 ${kb} KB`, `${kb} KB compressed`, `圧縮後 ${kb} KB`, `압축 후 ${kb} KB`];
    return out[idx];
  }
  // "10 条记录" / "2 个情景"
  if ((m = trimmed.match(/^(\d+)\s*条记录$/))) {
    const [, n] = m;
    const out: Quad = [`${n} 條記錄`, `${n} entries`, `${n}件の項目`, `항목 ${n}개`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*个情景$/))) {
    const [, n] = m;
    const out: Quad = [`${n} 個情境`, `${n} scenarios`, `${n}シナリオ`, `시나리오 ${n}개`];
    return out[idx];
  }
  // "临界 90000.00 元" / "临界 1302.38"
  if ((m = trimmed.match(/^临界\s*([\d.,-]+)\s*元?$/))) {
    const [, v] = m;
    const out: Quad = [`臨界 ${v}`, `Critical ${v}`, `臨界値 ${v}`, `임계값 ${v}`];
    return out[idx];
  }
  // "起算 2026-12-25" / "现金 ¥68,000.00" / "推演 60 月"
  if ((m = trimmed.match(/^起算\s+([^\u4e00-\u9fff]+)$/))) {
    const out: Quad = [`起算 ${m[1]}`, `Start ${m[1]}`, `開始 ${m[1]}`, `시작 ${m[1]}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^现金\s+([^\u4e00-\u9fff]+)$/))) {
    const out: Quad = [`現金 ${m[1]}`, `Cash ${m[1]}`, `現金 ${m[1]}`, `현금 ${m[1]}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^推演\s*(\d+)\s*个?月$/))) {
    const [, n] = m;
    const out: Quad = [`推演 ${n} 個月`, `${n}-mo horizon`, `予測 ${n}ヶ月`, `예측 ${n}개월`];
    return out[idx];
  }
  // Event titles with parenthetical suffixes (Calendar list, Day detail, Drilldown):
  // "过渡期 (12-25–01-09)" or "过渡期 (12-25–01-04 · 28岁)"
  if ((m = trimmed.match(/^过渡期\s*[（(]([^）)]+)[）)]$/))) {
    const [, range] = m;
    const inner = translateText(range, lang);
    const out: Quad = [`過渡期 (${inner})`, `Pre-Period (${inner})`, `移行期 (${inner})`, `전환기 (${inner})`];
    return out[idx];
  }
  // "过渡期花费（16天，12-25–01-09）"
  if ((m = trimmed.match(/^(.+?)[（(](\d+)天[，,]\s*([^）)]+)[）)]$/))) {
    const [, base, days, range] = m;
    const b = translateText(base, lang);
    const out: Quad = [`${b}（${days}天，${range}）`, `${b} (${days}d, ${range})`, `${b}（${days}日間・${range}）`, `${b} (${days}일, ${range})`];
    return out[idx];
  }
  // "新能源车免息分期月供（第 1/18 期）" / "新能源车免息分期（第 1/18 期）"
  if ((m = trimmed.match(/^(.+?)(?:月供)?[（(]第\s*(\d+)\/(\d+)\s*期[）)]$/))) {
    const [, base, cur, total] = m;
    const b = translateText(base, lang);
    const out: Quad = [`${b}（第 ${cur}/${total} 期）`, `${b} (${cur}/${total})`, `${b}（${cur}/${total}回目）`, `${b} (${cur}/${total}회차)`];
    return out[idx];
  }
  // "${name}（月度定投）" / "（年度定投）" / "（投资提取回流）" / "（计划提取）" / "（提前结清）" / "（刷卡支出）" / "（部分赎回）" / "（单次加仓）" / "（机酒预订）" / "（行程尾款）" / "（低口径）" / "（高口径）" / "（初期支出）" / "（月度新增开支）" / "（突发支出）"
  if ((m = trimmed.match(/^(.+?)[（(](月度定投|年度定投|投资提取回流|计划提取|提前结清|刷卡支出|部分赎回|单次加仓|机酒预订|行程尾款|低口径|高口径|初期支出|月度新增开支|突发支出|购车定金|提车尾款|模拟熊市回撤 -20%)[）)]$/))) {
    const [, base, tag] = m;
    const tagMap: Record<string, Quad> = {
      '月度定投': ['月度定投', 'Monthly DCA', '毎月積立', '월 적립'],
      '年度定投': ['年度定投', 'Yearly DCA', '年間積立', '연 적립'],
      '投资提取回流': ['投資提取回流', 'Drawdown', '投資取崩', '투자 인출'],
      '计划提取': ['計畫提取', 'Withdrawal', '計画引出', '계획 인출'],
      '提前结清': ['提前結清', 'Early Payoff', '繰上完済', '중도완납'],
      '刷卡支出': ['刷卡支出', 'Card Charge', 'カード利用', '카드 결제'],
      '部分赎回': ['部分贖回', 'Redeem', '一部取崩', '일부 환매'],
      '单次加仓': ['單次加倉', 'Top-Up', 'スポット買付', '추가 매수'],
      '机酒预订': ['機酒預訂', 'Flights & Hotels', '航空券・ホテル', '항공·숙소'],
      '行程尾款': ['行程尾款', 'Trip Balance', '旅行残金', '여행 잔금'],
      '低口径': ['低口徑', 'Lean', '節約基準', '절약 기준'],
      '高口径': ['高口徑', 'Full', '標準基準', '표준 기준'],
      '初期支出': ['初期支出', 'Upfront', '初期費用', '초기 지출'],
      '月度新增开支': ['月度新增開支', 'Monthly Added', '月額追加', '월간 추가'],
      '突发支出': ['突發支出', 'Shock', '突発支出', '돌발 지출'],
      '购车定金': ['購車訂金', 'Deposit', '手付金', '계약금'],
      '提车尾款': ['提車尾款', 'Balance', '残金', '잔금'],
      '模拟熊市回撤 -20%': ['模擬熊市回撤 -20%', 'Bear Crash -20%', '下落 -20%', '하락 -20%'],
    };
    const b = translateText(base, lang);
    const tLabel = tagMap[tag]?.[idx] ?? translateText(tag, lang);
    const out: Quad = [`${b}（${tLabel}）`, `${b} (${tLabel})`, `${b}（${tLabel}）`, `${b} (${tLabel})`];
    return out[idx];
  }
  // "${name}（提前还本...）" / "${name}（第N笔）"
  if ((m = trimmed.match(/^(.+?)[（(]提前还本(?:·(.+))?[）)]$/))) {
    const [, base, sub] = m;
    const b = translateText(base, lang);
    const s = sub ? ` · ${translateText(sub, lang)}` : '';
    const out: Quad = [`${b}（提前還本${s}）`, `${b} (Prepay${s})`, `${b}（繰上返済${s}）`, `${b} (중도상환${s})`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(.+?)[（(]第(\d+)笔[）)]$/))) {
    const [, base, n] = m;
    const b = translateText(base, lang);
    const out: Quad = [`${b}（第${n}筆）`, `${b} (#${n})`, `${b}（第${n}回）`, `${b} (${n}회차)`];
    return out[idx];
  }
  // "信用卡刷卡（...）" / "还信用卡（...）"
  if ((m = trimmed.match(/^(信用卡刷卡|还信用卡)[（(](.+)[）)]$/))) {
    const [, act, inner] = m;
    const tInner = translateText(inner, lang);
    if (act === '信用卡刷卡') {
      const out: Quad = [`信用卡刷卡（${tInner}）`, `Card Charge (${tInner})`, `カード決済（${tInner}）`, `카드 결제 (${tInner})`];
      return out[idx];
    }
    const out: Quad = [`還信用卡（${tInner}）`, `Card Repay (${tInner})`, `カード引落（${tInner}）`, `카드 상환 (${tInner})`];
    return out[idx];
  }
  // "${name}（补足 YYYY-MM 现金缺口）" / "YYYY-MM 取现本金" / "信用卡取现利息（...）"
  if ((m = trimmed.match(/^(.+?)[（(]补足\s*([\d-]+)\s*现金缺口[）)]$/))) {
    const [, base, ym] = m;
    const b = translateText(base, lang);
    const out: Quad = [`${b}（補足 ${ym} 現金缺口）`, `${b} (Cover ${ym} shortfall)`, `${b}（${ym} 不足分補填）`, `${b} (${ym} 부족분 보전)`];
    return out[idx];
  }
  if ((m = trimmed.match(/^([\d-]+)\s*取现本金$/))) {
    const [, ym] = m;
    const out: Quad = [`${ym} 取現本金`, `${ym} cash advance principal`, `${ym} キャッシング元本`, `${ym} 현금서비스 원금`];
    return out[idx];
  }
  if (trimmed.startsWith('信用卡取现利息')) {
    const out: Quad = [toTraditionalChinese(trimmed), 'Credit Card Cash-Advance Interest', 'キャッシング利息', '카드 현금서비스 이자'];
    return out[idx];
  }
  // Decision Sandbox verdicts & notes
  if ((m = trimmed.match(/^(投资方案胜出|提前还贷胜出)：期末净资产多出\s*(.+)$/))) {
    const [, winner, amt] = m;
    const invWins = winner === '投资方案胜出';
    const out: Quad = [
      `${invWins ? '投資方案勝出' : '提前還貸勝出'}：期末淨資產多出 ${amt}`,
      `${invWins ? 'Investing wins' : 'Prepaying wins'}: +${amt} higher ending net worth`,
      `${invWins ? '投資案が優位' : '繰上返済が優位'}：期末純資産 +${amt}`,
      `${invWins ? '투자안 우세' : '중도상환 우세'}: 기말 순자산 +${amt}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^资金链预警：将在\s*([\d-]+)\s*首次穿底为负$/))) {
    const [, dt] = m;
    const out: Quad = [
      `資金鏈預警：將在 ${dt} 首次穿底為負`,
      `Cash Deficit Alert: first drops below zero on ${dt}`,
      `資金ショート警告：${dt} に初めてマイナス転落`,
      `자금 고갈 경고: ${dt}에 처음 마이너스 진입`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^底线承压：最低将跌破应急备用金\s*(.+)$/))) {
    const [, amt] = m;
    const out: Quad = [
      `底線承壓：最低將跌破應急備用金 ${amt}`,
      `Reserve Alert: dips ${amt} below emergency floor`,
      `予備費割れ警告：最低で予備費を ${amt} 下回る`,
      `비상금 압박: 최저 비상금 대비 ${amt} 미달`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^持续\s*(\d+)\s*个月$/))) {
    const [, n] = m;
    const out: Quad = [`持續 ${n} 個月`, `For ${n} mo`, `${n}ヶ月継続`, `${n}개월 지속`];
    return out[idx];
  }
  if ((m = trimmed.match(/^≈\s*(年化|月化)\s*([\d.-]+)%$/))) {
    const [, unit, r] = m;
    const ann = unit === '年化';
    const out: Quad = [`≈ ${unit} ${r}%`, `≈ ${ann ? 'Annual' : 'Monthly'} ${r}%`, `≈ ${ann ? '年率' : '月率'} ${r}%`, `≈ ${ann ? '연율' : '월율'} ${r}%`];
    return out[idx];
  }
  // "${name}（...） 等 N 笔" (Calendar Event Days right-hand list!)
  if ((m = trimmed.match(/^(.+?)\s+等\s*(\d+)\s*笔$/))) {
    const [, firstEv, n] = m;
    const f = translateText(firstEv, lang);
    const out: Quad = [`${f} 等 ${n} 筆`, `${f} (+${Number(n) - 1} more)`, `${f} ほか${Number(n) - 1}件`, `${f} 외 ${Number(n) - 1}건`];
    return out[idx];
  }
  // "${name}达标" / "${name}结清" / "${name}提款" / "${name} 开始回流现金" / "结清支出 ..." / "市值突破目标 ..."
  if ((m = trimmed.match(/^(.+?)\s*开始回流现金$/))) {
    const b = translateText(m[1], lang);
    const out: Quad = [`${b} 開始回流現金`, `${b} drawdown starts`, `${b} 取崩し開始`, `${b} 인출 시작`];
    return out[idx];
  }
  if ((m = trimmed.match(/^结清支出\s+(.+)$/))) {
    const out: Quad = [`結清支出 ${m[1]}`, `Payoff ${m[1]}`, `完済支出 ${m[1]}`, `완납 지출 ${m[1]}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^市值突破目标\s+([^·]+)$/))) {
    const out: Quad = [`市值突破目標 ${m[1].trim()}`, `Value passes goal ${m[1].trim()}`, `評価額が目標 ${m[1].trim()} を突破`, `평가액 목표 ${m[1].trim()} 돌파`];
    return out[idx];
  }
  if ((m = trimmed.match(/^([^·]+?)结束，月释放\s*\+([^·/]+)\/月$/))) {
    const [, rawItems, amt] = m;
    const sep = lang === 'en-US' || lang === 'ko-KR' ? ', ' : '、';
    const items = rawItems
      .split('、')
      .map((part) => translateText(part.trim(), lang))
      .join(sep);
    const out: Quad = [
      `${items}結束，月釋放 +${amt}/月`,
      `${items} ends, freeing +${amt}/mo`,
      `${items}終了、毎月 +${amt} 解放`,
      `${items} 종료, 매월 +${amt} 여력 확보`,
    ];
    return out[idx];
  }
  if (!/(?:可达标|自然达标|顺利达标)$/.test(trimmed) && (m = trimmed.match(/^(.+?)达标$/))) {
    const b = translateText(m[1], lang);
    const out: Quad = [`${b}達標`, `${b} Goal Hit`, `${b}目標達成`, `${b} 목표 달성`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(.+?)结清$/))) {
    const b = translateText(m[1], lang);
    const out: Quad = [`${b}結清`, `${b} Paid Off`, `${b}完済`, `${b} 완납`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(.+?)提款$/))) {
    const b = translateText(m[1], lang);
    const out: Quad = [`${b}提款`, `${b} Drawdown`, `${b}借入`, `${b} 대출 실행`];
    return out[idx];
  }

  // Quick Command, Assumptions, Stress Checkup, Drilldown, Decision Sandbox dynamic patterns
  if ((m = trimmed.match(/^当前假设年化波动率\s*([\d.]+)%$/))) {
    const [, v] = m;
    const out: Quad = [
      `目前假設年化波動率 ${v}%`,
      `Assumed Annual Volatility ${v}%`,
      `前提年率ボラティリティ ${v}%`,
      `가정 연 변동성 ${v}%`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^账单识别月均收入\s*([^（(]+)[（(]出现\s*(\d+)\s*个月[）)]$/))) {
    const [, amt, mo] = m;
    const out: Quad = [
      `帳單識別月均收入 ${amt}（出現 ${mo} 個月）`,
      `Detected avg income ${amt} (seen in ${mo} mo)`,
      `明細検出の月平均収入 ${amt}（${mo}ヶ月）`,
      `거래내역 월평균 수입 ${amt} (${mo}개월)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^账单识别固定支出\s*([^（(]+?)(?:\/月)?[（(]出现\s*(\d+)\s*个月[）)]$/))) {
    const [, amt, mo] = m;
    const out: Quad = [
      `帳單識別固定支出 ${amt}/月（出現 ${mo} 個月）`,
      `Detected recurring expense ${amt}/mo (seen in ${mo} mo)`,
      `明細検出の固定支出 ${amt}/月（${mo}ヶ月）`,
      `거래내역 고정 지출 ${amt}/월 (${mo}개월)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^其余零散消费月均\s*([^\u4e00-\u9fff]+)\/月$/))) {
    const [, amt] = m;
    const out: Quad = [
      `其餘零散消費月均 ${amt}/月`,
      `Other variable spend avg ${amt}/mo`,
      `その他変動支出の月平均 ${amt}/月`,
      `기타 변동 소비 월평균 ${amt}/월`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^每期\s*([^\u4e00-\u9fff]+)\s*×\s*剩\s*(\d+)\s*期$/))) {
    const [, amt, n] = m;
    const out: Quad = [`每期 ${amt} × 剩 ${n} 期`, `${amt}/mo × ${n} mo left`, `毎月 ${amt} × 残 ${n} 回`, `월 ${amt} × 잔여 ${n}회`];
    return out[idx];
  }
  if ((m = trimmed.match(/^起算现金调整为\s+(.+)$/))) {
    const [, amt] = m;
    const out: Quad = [
      `起算現金調整為 ${amt}`,
      `Set starting cash to ${amt}`,
      `開始残高を ${amt} に設定`,
      `시작 현금을 ${amt}(으)로 설정`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^应急备用金底线设为\s+(.+)$/))) {
    const [, amt] = m;
    const out: Quad = [
      `應急備用金底線設為 ${amt}`,
      `Set emergency reserve floor to ${amt}`,
      `緊急予備費ラインを ${amt} に設定`,
      `비상금 기준선을 ${amt}(으)로 설정`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^(每月|每年)定投\s+([^·]+?)\s*·\s*(年化|月化)\s*([+-]?[\d.]+)%(?:\s*·\s*目标\s+(.+))?$/))) {
    const [, freq, amt, rateUnit, rate, goal] = m;
    const isYr = freq === '每年';
    const isMoRate = rateUnit === '月化';
    const out: Quad = [
      `${freq}定投 ${amt} · ${rateUnit} ${rate}%${goal ? ` · 目標 ${goal}` : ''}`,
      `${isYr ? 'Yearly' : 'Monthly'} DCA ${amt} · ${rate}%/${isMoRate ? 'mo' : 'yr'}${goal ? ` · Goal ${goal}` : ''}`,
      `${isYr ? '毎年' : '毎月'}積立 ${amt}・${isMoRate ? '月率' : '年率'} ${rate}%${goal ? `・目標 ${goal}` : ''}`,
      `${isYr ? '매년' : '매월'} 적립 ${amt} · ${isMoRate ? '월' : '연'} ${rate}%${goal ? ` · 목표 ${goal}` : ''}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^借入\s+([^·]+?)\s*·\s*(\d+)期\s*·\s*年化\s*([\d.]+)%$/))) {
    const [, amt, p, apr] = m;
    const out: Quad = [
      `借入 ${amt} · ${p}期 · 年化 ${apr}%`,
      `Loan ${amt} · ${p} mo · ${apr}% APR`,
      `借入 ${amt}・${p}回・年率 ${apr}%`,
      `대출 ${amt} · ${p}개월 · 연 ${apr}%`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d{4}-\d{2}-\d{2})\s+单笔支出\s+([^\s(·]+)(?:\s*\(刷卡\))?(?:\s*·\s*(\d+)%概率)?$/))) {
    const [, dt, amt, prob] = m;
    const hasCard = trimmed.includes('(刷卡)');
    const out: Quad = [
      `${dt} 單筆支出 ${amt}${hasCard ? ' (刷卡)' : ''}${prob ? ` · ${prob}%機率` : ''}`,
      `${dt} · One-off ${amt}${hasCard ? ' (Card)' : ''}${prob ? ` · ${prob}% odds` : ''}`,
      `${dt}・スポット支出 ${amt}${hasCard ? ' (カード)' : ''}${prob ? `・確率 ${prob}%` : ''}`,
      `${dt} · 일회성 지출 ${amt}${hasCard ? ' (카드)' : ''}${prob ? ` · 확률 ${prob}%` : ''}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^每月\s*(\d+)\s*号(固定支出|入账)\s+([^\s·]+)(?:\s*·\s*(\d+)%概率)?$/))) {
    const [, d, kind, amt, prob] = m;
    const isInc = kind === '入账';
    const out: Quad = [
      `每月 ${d} 號${isInc ? '入帳' : '固定支出'} ${amt}${prob ? ` · ${prob}%機率` : ''}`,
      `Day ${d} · ${isInc ? 'Inflow' : 'Fixed'} ${amt}${prob ? ` · ${prob}% odds` : ''}`,
      `毎月${d}日・${isInc ? '入金' : '固定支出'} ${amt}${prob ? `・確率 ${prob}%` : ''}`,
      `매월 ${d}일 · ${isInc ? '유입' : '고정 지출'} ${amt}${prob ? ` · 확률 ${prob}%` : ''}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^每年\s*(\d+)\s*月(固定支出|入账)\s+([^\s·]+)(?:\s*·\s*(\d+)%概率)?$/))) {
    const [, mo, kind, amt, prob] = m;
    const isInc = kind === '入账';
    const out: Quad = [
      `每年 ${mo} 月${isInc ? '入帳' : '固定支出'} ${amt}${prob ? ` · ${prob}%機率` : ''}`,
      `Yearly M${mo} · ${isInc ? 'Inflow' : 'Fixed'} ${amt}${prob ? ` · ${prob}% odds` : ''}`,
      `毎年${mo}月・${isInc ? '入金' : '固定支出'} ${amt}${prob ? `・確率 ${prob}%` : ''}`,
      `매년 ${mo}월 · ${isInc ? '유입' : '고정 지출'} ${amt}${prob ? ` · 확률 ${prob}%` : ''}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^(每季|单次)(固定支出|入账)\s+([^\s·]+)(?:\s*·\s*(\d+)%概率)?$/))) {
    const [, freq, kind, amt, prob] = m;
    const isQ = freq === '每季';
    const isInc = kind === '入账';
    const out: Quad = [
      `${isQ ? '每季' : '單次'}${isInc ? '入帳' : '固定支出'} ${amt}${prob ? ` · ${prob}%機率` : ''}`,
      `${isQ ? 'Quarterly' : 'One-time'} · ${isInc ? 'Inflow' : 'Fixed'} ${amt}${prob ? ` · ${prob}% odds` : ''}`,
      `${isQ ? '四半期' : '単発'}・${isInc ? '入金' : '固定支出'} ${amt}${prob ? `・確率 ${prob}%` : ''}`,
      `${isQ ? '분기' : '단발'} · ${isInc ? '유입' : '고정 지출'} ${amt}${prob ? ` · 확률 ${prob}%` : ''}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^示例\s*(\d+)：(.+)$/))) {
    const [, n, sample] = m;
    const sampleShort: Record<string, Quad> = {
      '1': ['範例 1：發薪+房租+分期+定投…', 'Example 1: Salary + Rent + DCA…', '例文 1：給与・家賃・分割・積立…', '예시 1: 급여+월세+할부+적립…'],
      '2': ['範例 2：年終獎+購車+車險…', 'Example 2: Bonus + Car + Ins…', '例文 2：賞与・車購入・保険…', '예시 2: 상여+차량구매+보험…'],
      '3': ['範例 3：現金+備用金+指數定投…', 'Example 3: Cash + Reserve + ETF…', '例文 3：現金・予備費・積立…', '예시 3: 현금+비상금+지수적립…'],
    };
    return sampleShort[n]?.[idx] ?? `Example ${n}: ${translateText(sample, lang)}`;
  }
  if ((m = trimmed.match(/^(\d+)\s*笔\s*\/\s*(\d+)\s*月$/))) {
    const [, rows, mo] = m;
    const out: Quad = [`${rows} 筆 / ${mo} 月`, `${rows} txns / ${mo} mo`, `${rows}件 / ${mo}ヶ月`, `${rows}건 / ${mo}개월`];
    return out[idx];
  }
  if ((m = trimmed.match(/^已智能识别\s*(\d+)\s*项[（(]勾选后一键写入账本[）)]$/))) {
    const [, n] = m;
    const out: Quad = [
      `已智慧識別 ${n} 項（勾選後一鍵寫入帳本）`,
      `Detected ${n} item(s) — check to apply to ledger`,
      `${n} 件を自動検出（選択して一括反映）`,
      `${n}개 항목 인식됨 (선택 후 원장에 적용)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^已选\s*(\d+)\s*项$/))) {
    const [, n] = m;
    const out: Quad = [`已選 ${n} 項`, `${n} selected`, `${n} 件選択中`, `${n}개 선택됨`];
    return out[idx];
  }
  if ((m = trimmed.match(/^一键写入已选\s*(\d+)\s*项并重算$/))) {
    const [, n] = m;
    const out: Quad = [
      `一鍵寫入已選 ${n} 項並重算`,
      `Apply ${n} Selected Item(s) & Recalculate`,
      `選択した ${n} 件を反映して再計算`,
      `선택한 ${n}개 적용 및 재계산`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^已选：(.+)[（(]点击重新选择[）)]$/))) {
    const fn = translateText(m[1], lang);
    const out: Quad = [`已選：${fn}（點擊重新選擇）`, `Selected: ${fn} (click to change)`, `選択済：${fn}（クリックで変更）`, `선택됨: ${fn} (클릭해 변경)`];
    return out[idx];
  }
  // Assumptions modal & engine.ts assumption descriptions
  if ((m = trimmed.match(/^(\d+)\s*项已确定$/))) {
    const [, n] = m;
    const out: Quad = [`${n} 項已確定`, `${n} confirmed`, `${n}件 確定`, `${n}개 확정`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*项待确认$/))) {
    const [, n] = m;
    const out: Quad = [`${n} 項待確認`, `${n} assumed`, `${n}件 未確定`, `${n}개 미확정`];
    return out[idx];
  }
  if ((m = trimmed.match(/^潜在影响\s+(.+)$/))) {
    const out: Quad = [`潛在影響 ${m[1]}`, `Impact range ${m[1]}`, `影響範囲 ${m[1]}`, `예상 영향 ${m[1]}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^过渡期花费[（(](\d+)天[）)]$/))) {
    const [, d] = m;
    const out: Quad = [`過渡期花費（${d}天）`, `Pre-Period Spend (${d}d)`, `移行期支出（${d}日間）`, `전환기 지출 (${d}일)`];
    return out[idx];
  }
  if ((m = trimmed.match(/^([^\u4e00-\u9fff]+)[（(]日均\s*([^\u4e00-\u9fff]+)[）)]$/))) {
    const [, amt, daily] = m;
    const out: Quad = [`${amt}（日均 ${daily}）`, `${amt} (${daily}/day)`, `${amt}（日平均 ${daily}）`, `${amt} (일평균 ${daily})`];
    return out[idx];
  }
  if ((m = trimmed.match(/^([^\u4e00-\u9fff]+)[（(]一次性[）)]$/))) {
    const [, amt] = m;
    const out: Quad = [`${amt}（一次性）`, `${amt} (One-off)`, `${amt}（単発）`, `${amt} (1회성)`];
    return out[idx];
  }
  if ((m = trimmed.match(/^([^\u4e00-\u9fff]+)\s*×\s*(\d+)\s*期$/))) {
    const [, amt, n] = m;
    const out: Quad = [`${amt} × ${n} 期`, `${amt} × ${n} mo`, `${amt} × ${n}回`, `${amt} × ${n}회`];
    return out[idx];
  }
  if ((m = trimmed.match(/^([^\u4e00-\u9fff]+)\/月[（(](低口径|高口径)[）)]$/))) {
    const [, amt, tier] = m;
    const tl = translateText(tier, lang);
    const out: Quad = [`${amt}/月（${tl}）`, `${amt}/mo (${tl})`, `${amt}/月（${tl}）`, `${amt}/월 (${tl})`];
    return out[idx];
  }
  if ((m = trimmed.match(/^([^\u4e00-\u9fff]+)[（(]([\d-]+)\s*起考核[）)]$/))) {
    const [, amt, dt] = m;
    const out: Quad = [`${amt}（${dt} 起考核）`, `${amt} (from ${dt})`, `${amt}（${dt} より監視）`, `${amt} (${dt}부터 적용)`];
    return out[idx];
  }
  if ((m = trimmed.match(/^影响\s+([^\u4e00-\u9fff]+)$/))) {
    const out: Quad = [`影響 ${m[1]}`, `Impact ${m[1]}`, `影響 ${m[1]}`, `영향 ${m[1]}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^变动\s*1\s*期影响\s+([^\u4e00-\u9fff]+)$/))) {
    const out: Quad = [`變動 1 期影響 ${m[1]}`, `±1 period impact: ${m[1]}`, `1回変動の影響 ${m[1]}`, `1회 변동 영향 ${m[1]}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^切至(高|低)口径(多|少)支出\s+([^\u4e00-\u9fff]+)\/月$/))) {
    const [, tier, dir, amt] = m;
    const high = tier === '高';
    const out: Quad = [
      `切至${tier}口徑${dir}支出 ${amt}/月`,
      `Switch to ${high ? 'Full' : 'Lean'}: ${high ? '+' : '-'}${amt}/mo`,
      `${high ? '標準' : '節約'}基準へ切替: ${high ? '+' : '-'}${amt}/月`,
      `${high ? '표준' : '절약'} 기준 전환 시 ${high ? '+' : '-'}${amt}/월`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^提款\s*([^\u4e00-\u9fff]+)\s*\/\s*(\d+)\s*期[（(]月供\s*([^\u4e00-\u9fff]+)[）)]$/))) {
    const [, prin, n, mp] = m;
    const out: Quad = [`提款 ${prin} / ${n} 期（月供 ${mp}）`, `Loan ${prin} / ${n} mo (${mp}/mo)`, `借入 ${prin} / ${n}回（月 ${mp}）`, `대출 ${prin} / ${n}회 (월 ${mp})`];
    return out[idx];
  }
  // Stress checkup, Decision Sandbox, Check-In, Drilldown, Early Settlement patterns
  if ((m = trimmed.match(/^(\d+)\s*分$/))) {
    const out: Quad = [`${m[1]} 分`, `${m[1]} pts`, `${m[1]} 点`, `${m[1]}점`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+\+?)\s*天$/))) {
    const out: Quad = [`${m[1]} 天`, `${m[1]} d`, `${m[1]} 日`, `${m[1]}일`];
    return out[idx];
  }
  if ((m = trimmed.match(/^不停定投可撑\s*(\d+)\s*天\s*·\s*停定投保现金可撑\s*(\d+)\s*天$/))) {
    const [, d1, d2] = m;
    const out: Quad = [
      `不停定投可撐 ${d1} 天 · 停定投保現金可撐 ${d2} 天`,
      `With DCA: ${d1}d · Pause DCA: ${d2}d`,
      `積立継続 ${d1}日 · 積立停止 ${d2}日`,
      `적립 유지 ${d1}일 · 적립 중지 ${d2}일`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^历史现实足迹\s*\((\d+)\s*次校准\)$/))) {
    const out: Quad = [`歷史現實足跡 (${m[1]} 次校準)`, `Check-In History (${m[1]} syncs)`, `残高キャリブレーション履歴 (${m[1]}回)`, `현실 보정 기록 (${m[1]}회)`];
    return out[idx];
  }
  if ((m = trimmed.match(/^领先\s+([^\u4e00-\u9fff]+)$/))) {
    const out: Quad = [`領先 ${m[1]}`, `Leads by ${m[1]}`, `${m[1]} 優位`, `${m[1]} 우세`];
    return out[idx];
  }
  if ((m = trimmed.match(/^⚠️\s*([\d-]+)\s*穿底$/))) {
    const out: Quad = [`⚠️ ${m[1]} 穿底`, `⚠️ Deficit on ${m[1]}`, `⚠️ ${m[1]} 資金不足`, `⚠️ ${m[1]} 적자`];
    return out[idx];
  }
  if ((m = trimmed.match(/^推演周期\s*(\d+)\s*个月$/))) {
    const out: Quad = [`推演週期 ${m[1]} 個月`, `Horizon: ${m[1]} mo`, `予測期間 ${m[1]}ヶ月`, `예측 기간 ${m[1]}개월`];
    return out[idx];
  }
  if ((m = trimmed.match(/^共\s*(\d+)\s*笔流水$/))) {
    const out: Quad = [`共 ${m[1]} 筆流水`, `${m[1]} events`, `計 ${m[1]} 件`, `총 ${m[1]}건`];
    return out[idx];
  }
  if ((m = trimmed.match(/^当月日内最低\s+([^\u4e00-\u9fff]+)$/))) {
    const out: Quad = [`當月日內最低 ${m[1]}`, `Intraday Low ${m[1]}`, `当月最低 ${m[1]}`, `당월 일중 최저 ${m[1]}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^剩余本金\s*·\s*剩\s*(\d+)\s*期$/))) {
    const out: Quad = [`剩餘本金 · 剩 ${m[1]} 期`, `Remaining Principal · ${m[1]} mo left`, `残元本・残 ${m[1]} 回`, `잔여 원금 · ${m[1]}회 남음`];
    return out[idx];
  }
  if ((m = trimmed.match(/^已还\s*(\d+)\s*期$/))) {
    const out: Quad = [`已還 ${m[1]} 期`, `${m[1]} paid`, `${m[1]} 回済`, `${m[1]}회 상환`];
    return out[idx];
  }
  if ((m = trimmed.match(/^第\s*(\d+)[–-](\d+|末)\s*月$/))) {
    const [, a, b] = m;
    const endTw = b === '末' ? '末' : b;
    const endEn = b === '末' ? 'End' : `M${b}`;
    const endJa = b === '末' ? '末' : `${b}ヶ月目`;
    const endKo = b === '末' ? '말' : `${b}개월`;
    const out: Quad = [`第 ${a}–${endTw} 月`, `M${a}–${endEn}`, `${a}〜${endJa}`, `${a}~${endKo}`];
    return out[idx];
  }

  // STRICT non-greedy numeric-value prefix matchers (ONLY match when value has NO Chinese characters!)
  const prefixRules: Array<[RegExp, Quad]> = [
    [/^例如\s+([^\u4e00-\u9fff]+)$/, ['例如 $1', 'e.g. $1', '例 $1', '예: $1']],
    [/^如\s+([^\u4e00-\u9fff]+)$/, ['如 $1', 'e.g. $1', '例 $1', '예: $1']],
    [/^预期\s+([^\u4e00-\u9fff]+)$/, ['預期 $1', 'Plan $1', '予定 $1', '예상 $1']],
    [/^实测\s+([^\u4e00-\u9fff]+)$/, ['實測 $1', 'Actual $1', '実績 $1', '실제 $1']],
    [/^原轨迹\s+([^\u4e00-\u9fff]+)$/, ['原軌跡 $1', 'Baseline $1', '元の推移 $1', '기존 $1']],
    [/^期末净资产\s+([^\u4e00-\u9fff]+)$/, ['期末淨資產 $1', 'Net Worth $1', '期末純資産 $1', '기말 순자산 $1']],
    [/^全程最低可花\s+([^\u4e00-\u9fff]+)$/, ['全程最低可花 $1', 'Min Spendable $1', '最低余剰 $1', '최저 가용 $1']],
    [/^可花余额\s+([^\u4e00-\u9fff]+)$/, ['可花餘額 $1', 'Spendable $1', '余剰 $1', '가용 $1']],
    [/^月末投资市值\s+([^\u4e00-\u9fff]+)$/, ['月末投資市值 $1', 'Portfolio $1', '投資評価額 $1', '투자 평가액 $1']],
    [/^需支付\s+([^\u4e00-\u9fff]+)$/, ['需支付 $1', 'Payoff $1', '支払総額 $1', '상환 총액 $1']],
    [/^备用线\s+([^\u4e00-\u9fff]+)$/, ['備用線 $1', 'Reserve $1', '予備費 $1', '비상금 $1']],
    [/^投资目标\s+(.+)$/, ['投資目標 $1', 'Goal $1', '投資目標 $1', '투자목표 $1']],
    [/^含投资\s+([^\u4e00-\u9fff]+)$/, ['含投資 $1', 'Inv. $1', '投資込 $1', '투자 포함 $1']],
    [/^过渡期\s+([^\u4e00-\u9fff]+)$/, ['過渡期 $1', 'Pre $1', '移行期 $1', '전환기 $1']],
    [/^月(?:结)?余\s+([^\u4e00-\u9fff]+)$/, ['月結餘 $1', 'Monthly $1', '月収支 $1', '월 수지 $1']],
    [/^月均\s+([^\u4e00-\u9fff]+)$/, ['月均 $1', 'Avg $1/mo', '月平均 $1', '월평균 $1']],
    [/^悲观\s+([^\u4e00-\u9fff]+)$/, ['悲觀 $1', 'Bear $1', '悲観 $1', '비관 $1']],
    [/^乐观\s+([^\u4e00-\u9fff]+)$/, ['樂觀 $1', 'Bull $1', '楽観 $1', '낙관 $1']],
    [/^目标\s+([^\u4e00-\u9fff]+)$/, ['目標 $1', 'Goal $1', '目標 $1', '목표 $1']],
    [/^收益\s+([^\u4e00-\u9fff]+)$/, ['收益 $1', 'Gain $1', '収益 $1', '수익 $1']],
    [/^本金\s+([^\u4e00-\u9fff]+)$/, ['本金 $1', 'Principal $1', '元本 $1', '원금 $1']],
    [/^可花\s+([^\u4e00-\u9fff]+)$/, ['可動用 $1', 'Spendable $1', '余剰 $1', '가용 $1']],
    [/^期末\s+([^\u4e00-\u9fff]+)$/, ['期末 $1', 'Ending $1', '期末 $1', '기말 $1']],
    [/^账面\s+([^\u4e00-\u9fff]+)$/, ['帳面 $1', 'Cash $1', '現金 $1', '현금 $1']],
    [/^备用金\s+([^\u4e00-\u9fff]+)$/, ['備用金 $1', 'Reserve $1', '予備費 $1', '비상금 $1']],
    [/^刷卡占用\s+([^\u4e00-\u9fff]+)$/, ['刷卡佔用 $1', 'Card $1', 'カード $1', '카드 $1']],
    [/^首期\s+([^\u4e00-\u9fff]+)$/, ['首期 $1', 'Start $1', '初回 $1', '초기 $1']],
    [/^峰值\s+([^\u4e00-\u9fff]+)$/, ['峰值 $1', 'Peak $1', '最大 $1', '최고 $1']],
    [/^末期\s+([^\u4e00-\u9fff]+)$/, ['末期 $1', 'End $1', '最終 $1', '말기 $1']],
    [/^最低\s+([^\u4e00-\u9fff]+)$/, ['最低 $1', 'Min $1', '最低 $1', '최저 $1']],
    [/^余\s+([^\u4e00-\u9fff]+)$/, ['餘 $1', 'Bal $1', '残 $1', '잔액 $1']],
    [/^欠\s+([^\u4e00-\u9fff]+)$/, ['欠 $1', 'Debt $1', '残債 $1', '잔채 $1']],
    [/^年化\s*([\d.-]+)%$/, ['年化 $1%', 'APR $1%', '年率 $1%', '연율 $1%']],
    [/^月化\s*([\d.-]+)%$/, ['月化 $1%', 'Mo. $1%', '月率 $1%', '월율 $1%']],
    [/^通胀\s*\+?([\d.-]+)%\/年$/, ['通膨 +$1%/年', 'Inflation +$1%/yr', 'インフレ +$1%/年', '물가 +$1%/년']],
    [/^调价\s*([+-]?[\d.]+)%\/年$/, ['調價 $1%/年', 'Price $1%/yr', '価格 $1%/年', '가격 $1%/년']],
  ];

  for (const [re, q] of prefixRules) {
    if (re.test(trimmed)) {
      const res = trimmed.replace(re, q[idx]);
      // Also convert any embedded 万 inside numeric value (e.g. "投资目标 ¥55.00万")
      return res.replace(/([+-]?(?:NT\$|HK\$|[¥$€₩])?)([\d,.]+)万/g, (_, p, n) =>
        formatCompactWan(p, n, lang),
      );
    }
  }

  // Sensitivity critical thresholds & unit suffixes (元 / 元/月 / 元/年)
  if ((m = trimmed.match(/^临界\s*([\d.,]+)\s*(元\/月|元\/年|元)(?:\s*·\s*日均\s*(.+))?$/))) {
    const [, val, unit, daily] = m;
    const uQuad: Record<string, Quad> = {
      '元': ['元', '', '円', '원'],
      '元/月': ['元/月', '/mo', '円/月', '/월'],
      '元/年': ['元/年', '/yr', '円/年', '/년'],
    };
    const u = uQuad[unit]?.[idx] ?? '';
    const dOut: Quad = daily
      ? [` · 日均 ${daily}`, ` · Avg ${daily}/day`, `・日平均 ${daily}`, ` · 일평균 ${daily}`]
      : ['', '', '', ''];
    const out: Quad = [
      `臨界 ${val}${u ? ` ${u}` : ''}${dOut[0]}`,
      `Critical ${val}${u}${dOut[1]}`,
      `臨界 ${val}${u}${dOut[2]}`,
      `임계 ${val}${u}${dOut[3]}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^([\d.,]+)\s*(元\/月|元\/年|元)$/))) {
    const [, val, unit] = m;
    const uQuad: Record<string, Quad> = {
      '元': ['元', '', '円', '원'],
      '元/月': ['元/月', '/mo', '円/月', '/월'],
      '元/年': ['元/年', '/yr', '円/年', '/년'],
    };
    const u = uQuad[unit]?.[idx] ?? '';
    return `${val}${u}`;
  }

  // Choice & Branch dynamic patterns
  if ((m = trimmed.match(/^(\d+)\s*抉择方案$/))) {
    const [, n] = m;
    const out: Quad = [`${n} 個抉擇方案`, `${n} Choice Paths`, `${n}件の選択肢`, `${n}개 선택안`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*项分支因子$/))) {
    const [, n] = m;
    const out: Quad = [`${n} 項分支因子`, `${n} branch factor(s)`, `${n}件の分岐要因`, `${n}개 분기 요인`];
    return out[idx];
  }
  if ((m = trimmed.match(/^分支项\s*\((\d+)\)$/))) {
    const [, n] = m;
    const out: Quad = [`分支項 (${n})`, `Branches (${n})`, `分岐項目 (${n})`, `분기 항목 (${n})`];
    return out[idx];
  }
  if ((m = trimmed.match(/^抉择分支（(\d+)\s*方案）$/))) {
    const [, n] = m;
    const out: Quad = [`抉擇分支（${n} 方案）`, `Choice Branches (${n} options)`, `選択分岐（${n}案）`, `선택 분기 (${n}안)`];
    return out[idx];
  }
  if ((m = trimmed.match(/^分支推演（(\d+)\s*分支）$/))) {
    const [, n] = m;
    const out: Quad = [`分支推演（${n} 分支）`, `Branch Forecast (${n} paths)`, `分岐予測（${n}経路）`, `분기 예측 (${n}개 경로)`];
    return out[idx];
  }
  if ((m = trimmed.match(/^已选：(.+)$/))) {
    const inner = translateText(m[1], lang);
    const out: Quad = [`已選：${inner}`, `Selected: ${inner}`, `選択中：${inner}`, `선택됨: ${inner}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^维持全程不跌破备用金线，(.+?)\s*至少需要达到\s*(.+?)。$/))) {
    const [, item, val] = m;
    const trItem = translateText(item, lang);
    const out: Quad = [
      `維持全程不跌破備用金線，${trItem} 至少需要達到 ${val}。`,
      `To stay above reserve floor across the horizon, ${trItem} must be at least ${val}.`,
      `全期間で予備費を下回らないためには、${trItem} は最低 ${val} 必要です。`,
      `전 기간 비상금 방어를 위해 ${trItem}은(는) 최소 ${val} 이상이어야 합니다.`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^维持全程不跌破备用金线，(.+?)\s*最高可承受\s*(.+?)。$/))) {
    const [, item, val] = m;
    const trItem = translateText(item, lang);
    const out: Quad = [
      `維持全程不跌破備用金線，${trItem} 最高可承受 ${val}。`,
      `To stay above reserve floor across the horizon, ${trItem} can be at most ${val}.`,
      `全期間で予備費を下回らないためには、${trItem} の上限は ${val} です。`,
      `전 기간 비상금 방어를 위해 ${trItem}의 최대 한도는 ${val}입니다.`,
    ];
    return out[idx];
  }

  // Kill-Line Defense & Financing Rescue dynamic patterns
  if ((m = trimmed.match(/^当前口径：(.+?)\s*=\s*([^\u4e00-\u9fff]+)\s*·\s*无收入可撑约\s*(\d+)\s*天$/))) {
    const [, formula, amt, days] = m;
    const f = translateText(formula, lang);
    const out: Quad = [
      `目前口徑：${f} = ${amt} · 無收入可撐約 ${days} 天`,
      `Active: ${f} = ${amt} · ~${days}d zero-income runway`,
      `適用中：${f} = ${amt}・無収入耐性 約${days}日`,
      `적용 기준: ${f} = ${amt} · 무소득 버팀 약 ${days}일`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^展开全部\s*(\d+)\s*个账本$/))) {
    const [, n] = m;
    const out: Quad = [`展開全部 ${n} 個帳本`, `Show all ${n} ledgers`, `全 ${n} 件の帳簿を表示`, `전체 원장 ${n}개 보기`];
    return out[idx];
  }
  if ((m = trimmed.match(/^已新增「(.+)」$/))) {
    const inner = translateText(m[1], lang);
    const out: Quad = [`已新增「${inner}」`, `Added "${inner}"`, `「${inner}」を追加しました`, `"${inner}" 추가됨`];
    return out[idx];
  }
  if ((m = trimmed.match(/^斩杀线\s+([^\u4e00-\u9fff]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`斬殺線 ${amt}`, `Kill-Line ${amt}`, `ショート線 ${amt}`, `킬라인 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^首破\s*([\d-]+)\s*·\s*缺口\s*(\d+)\s*天$/))) {
    const [, dt, days] = m;
    const out: Quad = [`首破 ${dt} · 缺口 ${days} 天`, `1st breach ${dt} · ${days}d`, `初回 ${dt}・不足 ${days}日`, `최초 ${dt} · 부족 ${days}일`];
    return out[idx];
  }
  if ((m = trimmed.match(/^无收入可撑约\s*(\d+)\s*天\s*·\s*警戒线\s+([^\u4e00-\u9fff]+)$/))) {
    const [, days, ref] = m;
    const out: Quad = [
      `無收入可撐約 ${days} 天 · 警戒線 ${ref}`,
      `~${days}d runway · Caution ${ref}`,
      `無収入耐性 約${days}日・警戒 ${ref}`,
      `무소득 버팀 약 ${days}일 · 경계 ${ref}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^已登记自有缓冲\s+([^\u4e00-\u9fff]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`已登記自有緩衝 ${amt}`, `Registered own pool ${amt}`, `登録済自己バッファ ${amt}`, `등록 자체 버퍼 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^第\s*(\d+)\s*月释放$/))) {
    const [, n] = m;
    const out: Quad = [`第 ${n} 月釋放`, `Month ${n} Relief`, `${n}ヶ月目解放`, `${n}개월 여력`];
    return out[idx];
  }
  if ((m = trimmed.match(/^每月少还\s*\+([^\u4e00-\u9fff]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`每月少還 +${amt}`, `+${amt}/mo freed`, `毎月 +${amt} 軽減`, `월 +${amt} 경감`];
    return out[idx];
  }
  if ((m = trimmed.match(/^当前硬斩杀线\s+([^\u4e00-\u9fff]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`目前硬斬殺線 ${amt}`, `Hard kill-line ${amt}`, `ハード下限 ${amt}`, `하드 킬라인 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^可暂停\s*(\d+)\s*期，释放现金\s+([^\u4e00-\u9fff]+)$/))) {
    const [, n, amt] = m;
    const out: Quad = [`可暫停 ${n} 期，釋放現金 ${amt}`, `Pauses ${n} mo, frees ${amt}`, `${n}回一時停止で ${amt} 確保`, `${n}회 일시중지로 ${amt} 확보`];
    return out[idx];
  }
  if ((m = trimmed.match(/^自有缓冲已避免穿底，仅触及备用金（差额\s+([^\u4e00-\u9fff]+)）$/))) {
    const [, amt] = m;
    const out: Quad = [
      `自有緩衝已避免穿底，僅觸及備用金（差額 ${amt}）`,
      `Own pool avoids deficit; only dips reserve by ${amt}`,
      `自己バッファでショート回避（予備費差額 ${amt}）`,
      `자체 버퍼로 적자 회피 (비상금 차액 ${amt})`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^盘活自有缓冲后仍有现金缺口\s+([^\u4e00-\u9fff]+)$/))) {
    const [, amt] = m;
    const out: Quad = [
      `盤活自有緩衝後仍有現金缺口 ${amt}`,
      `Cash gap of ${amt} remains after own pool`,
      `自己バッファ活用後も ${amt} の不足が残存`,
      `자체 버퍼 활용 후에도 현금 부족 ${amt} 잔존`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^释放现金\s*\+([^\u4e00-\u9fff]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`釋放現金 +${amt}`, `Cash freed +${amt}`, `確保額 +${amt}`, `확보 현금 +${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^已先扣除自有缓冲释放\s*\+([^\u4e00-\u9fff]+)，以下为剩余净缺口的最小融资解$/))) {
    const [, amt] = m;
    const out: Quad = [
      `已先扣除自有緩衝釋放 +${amt}，以下為剩餘淨缺口的最小融資解`,
      `After +${amt} from your own buffers, below are minimum loan bounds for the remaining net gap`,
      `自己バッファ +${amt} を差し引いた残余不足に対する最小融資解です`,
      `자체 버퍼 +${amt} 차감 후 남은 순부족분의 최소 대출 해법입니다`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^分\s*(\d+)\s*期方案$/))) {
    const [, n] = m;
    const out: Quad = [`分 ${n} 期方案`, `${n}-Month Plan`, `${n}回分割プラン`, `${n}개월 플랜`];
    return out[idx];
  }
  if ((m = trimmed.match(/^该期数月供过重，继续加借仍会在\s*([\d-]+)\s*压穿防线$/))) {
    const [, dt] = m;
    const out: Quad = [
      `該期數月供過重，繼續加借仍會在 ${dt} 壓穿防線`,
      `Monthly payments are too heavy — borrowing more still breaches on ${dt}`,
      `月次返済が重すぎ、増額しても ${dt} に再び下回ります`,
      `월 상환 부담이 커서 증액해도 ${dt}에 다시 방어선을 이탈합니다`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^真实融资通道\s*(\d+)$/))) {
    const [, n] = m;
    const out: Quad = [`真實融資通道 ${n}`, `Real Offer ${n}`, `実融資口 ${n}`, `실제 대출 ${n}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^折算真实年化\s*([\d.]+)%$/))) {
    const [, r] = m;
    const out: Quad = [`折算真實年化 ${r}%`, `True APR ${r}%`, `実質年率 ${r}%`, `실질 연이율 ${r}%`];
    return out[idx];
  }
  if ((m = trimmed.match(/^加权真实年化\s*([\d.]+)%$/))) {
    const [, r] = m;
    const out: Quad = [`加權真實年化 ${r}%`, `Weighted APR ${r}%`, `加重実質年率 ${r}%`, `가중 실질 연이율 ${r}%`];
    return out[idx];
  }
  if ((m = trimmed.match(/^满期总利息\s+([^\u4e00-\u9fff]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`滿期總利息 ${amt}`, `Full-term interest ${amt}`, `満期総利息 ${amt}`, `만기 총이자 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^备用金线\s+([^\u4e00-\u9fff]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`備用金線 ${amt}`, `Reserve line ${amt}`, `予備費ライン ${amt}`, `비상금 선 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^全程余额不穿底，但仍有\s*(\d+)\s*天动用备用金（备用差额\s+([^\u4e00-\u9fff]+)）$/))) {
    const [, d, amt] = m;
    const out: Quad = [
      `全程餘額不穿底，但仍有 ${d} 天動用備用金（備用差額 ${amt}）`,
      `Cash stays positive, dipping into reserve for ${d}d (shortfall ${amt})`,
      `残高はプラス維持、予備費を ${d}日間使用（差額 ${amt}）`,
      `잔액 흑자 유지, 비상금 ${d}일 사용 (부족분 ${amt})`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^原有缺口日已缓解，但新增月供将在\s*([\d-]+)\s*把现金再次压穿斩杀线$/))) {
    const [, dt] = m;
    const out: Quad = [
      `原有缺口日已緩解，但新增月供將在 ${dt} 把現金再次壓穿斬殺線`,
      `Initial gap heals, but added monthly payments breach the kill-line again on ${dt}`,
      `当初の不足は解消されますが、追加返済により ${dt} に再ショートします`,
      `초기 부족은 해소되나 추가 월 상환으로 ${dt}에 다시 킬라인을 이탈합니다`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^距硬斩杀线仍差\s+([^\u4e00-\u9fff]+)，可叠加公积金\/自有缓冲或新增第\s*2\s*笔通道$/))) {
    const [, amt] = m;
    const out: Quad = [
      `距硬斬殺線仍差 ${amt}，可疊加公積金/自有緩衝或新增第 2 筆通道`,
      `Still ${amt} short of kill-line — combine Housing Fund / own assets or add a 2nd offer`,
      `ショート線まであと ${amt} 不足。積立金等の併用または2口目追加を検討してください`,
      `킬라인까지 ${amt} 부족 · 주택기금/자체 버퍼 결합 또는 2번째 조건 추가를 검토하세요`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^还差\s+([^\u4e00-\u9fff]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`還差 ${amt}`, `${amt} short`, `不足 ${amt}`, `${amt} 부족`];
    return out[idx];
  }
  if ((m = trimmed.match(/^预计省息\s+([^\u4e00-\u9fff]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`預計省息 ${amt}`, `Saves ${amt} interest`, `利息節約 ${amt}`, `이자 절감 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^第\s*(\d+)\s*月\s*\(([\d-]+)\)\s*现金充裕后可提前结清，结清后全程仍守住备用金$/))) {
    const [, n, ym] = m;
    const out: Quad = [
      `第 ${n} 月 (${ym}) 現金充裕後可提前結清，結清後全程仍守住備用金`,
      `Settle early in Month ${n} (${ym}) once cashflow recovers — reserve stays intact afterwards`,
      `${n}ヶ月目 (${ym}) に繰上完済すると、その後も全期間で予備費を維持できます`,
      `${n}개월 (${ym}) 현금 회복 시 중도상환하면 이후에도 비상금 기준을 유지합니다`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^写入账本\s*\((\d+)\s*项\)$/))) {
    const [, n] = m;
    const out: Quad = [`寫入帳本 (${n} 項)`, `Save to Ledger (${n})`, `帳簿に記録 (${n}件)`, `원장에 기록 (${n}건)`];
    return out[idx];
  }
  if ((m = trimmed.match(/^已加入「做\/不做」抉择\s*\((\d+)\s*项\)$/))) {
    const [, n] = m;
    const out: Quad = [`已加入「做/不做」抉擇 (${n} 項)`, `Added ${n} Do/Skip choice(s)`, `選択分岐に ${n}件追加`, `실행/보류 선택에 ${n}건 추가`];
    return out[idx];
  }
  if ((m = trimmed.match(/^已写入解危方案\s*\((\d+)\s*项\)$/))) {
    const [, n] = m;
    const out: Quad = [`已寫入解危方案 (${n} 項)`, `Saved ${n} rescue item(s) to ledger`, `対策案 ${n}件を帳簿に反映`, `해소 방안 ${n}건을 원장에 기록함`];
    return out[idx];
  }
  if ((m = trimmed.match(/^([^\u4e00-\u9fff]+)\/月$/))) {
    const [, amt] = m;
    const out: Quad = [`${amt}/月`, `${amt}/mo`, `${amt}/月`, `${amt}/월`];
    return out[idx];
  }

  // Quick Spend Safety Check & Unexpected Friction Buffer dynamic patterns
  if ((m = trimmed.match(/^已计入每月\s*-([^\u4e00-\u9fff]+?)\s*现实浮动$/))) {
    const [, amt] = m;
    const out: Quad = [
      `已計入每月 -${amt} 現實浮動`,
      `Includes -${amt}/mo unexpected buffer`,
      `毎月 -${amt} の突発バッファを反映済`,
      `매월 -${amt} 돌발 버퍼 반영됨`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^意外冗余\s*-([^\u4e00-\u9fff]+)\/月$/))) {
    const [, amt] = m;
    const out: Quad = [`意外冗餘 -${amt}/月`, `Buffer -${amt}/mo`, `突発 -${amt}/月`, `돌발 -${amt}/월`];
    return out[idx];
  }
  if ((m = trimmed.match(/^生活费\s*\+(\d+(?:\.\d+)?)%$/))) {
    const [, pct] = m;
    const out: Quad = [`生活費 +${pct}%`, `Living +${pct}%`, `生活費 +${pct}%`, `생활비 +${pct}%`];
    return out[idx];
  }
  if ((m = trimmed.match(/^按生活费\s*\+(\d+(?:\.\d+)?)%\s*浮动$/))) {
    const [, pct] = m;
    const out: Quad = [`按生活費 +${pct}% 浮動`, `+${pct}% of living spend`, `生活費の +${pct}% 予備`, `생활비 +${pct}% 변동`];
    return out[idx];
  }
  if ((m = trimmed.match(/^不断流上限\s+([^\u4e00-\u9fff]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`不斷流上限 ${amt}`, `Solvent limit ${amt}`, `黒字上限 ${amt}`, `흑자 한도 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^当前全程最低可花\s+([^\u4e00-\u9fff]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`目前全程最低可花 ${amt}`, `Current min spendable ${amt}`, `現在の最低余剰 ${amt}`, `현재 최저 가용 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^延至\s*([\d-]+)\s*还卡$/))) {
    const [, ym] = m;
    const out: Quad = [`延至 ${ym} 還卡`, `Repays on ${ym}`, `${ym} 引落予定`, `${ym} 결제 예정`];
    return out[idx];
  }
  if ((m = trimmed.match(/^分\s*(\d+)\s*期按月扣款$/))) {
    const [, n] = m;
    const out: Quad = [`分 ${n} 期按月扣款`, `Split into ${n} monthly payments`, `${n}回分割で毎月引落`, `${n}개월 분할 매월 출금`];
    return out[idx];
  }
  if ((m = trimmed.match(/^消费日\s*([\d-]+)$/))) {
    const [, dt] = m;
    const out: Quad = [`消費日 ${dt}`, `Spend date ${dt}`, `支出日 ${dt}`, `소비일 ${dt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^首次穿底\s*([\d-]+)$/))) {
    const [, dt] = m;
    const out: Quad = [`首次穿底 ${dt}`, `First deficit ${dt}`, `初回マイナス ${dt}`, `최초 적자 ${dt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^低于备用线\s*(\d+)\s*天$/))) {
    const [, d] = m;
    const out: Quad = [`低於備用線 ${d} 天`, `${d}d below reserve`, `予備費割れ ${d}日間`, `비상금 미달 ${d}일`];
    return out[idx];
  }
  if ((m = trimmed.match(/^恢复日\s*([\d-]+)$/))) {
    const [, dt] = m;
    const out: Quad = [`恢復日 ${dt}`, `Recovers ${dt}`, `回復日 ${dt}`, `회복일 ${dt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^触发取现\s+([^\u4e00-\u9fff]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`觸發取現 ${amt}`, `Cash advance ${amt}`, `キャッシング ${amt}`, `현금서비스 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^最低点\s*([\d-]+)\s*前后\s*(\d+)\s*天内叠加扣款$/))) {
    const [, dt, days] = m;
    const out: Quad = [
      `最低點 ${dt} 前後 ${days} 天內疊加扣款`,
      `Colliding outflows within ±${days}d of ${dt}`,
      `最低日 ${dt} 前後${days}日間の重複支出`,
      `최저일 ${dt} 전후 ${days}일 내 겹치는 출금`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^最低点位于\s*([\d-]+)，前后\s*(\d+)\s*天无其它大额叠加扣款$/))) {
    const [, dt, days] = m;
    const out: Quad = [
      `最低點位於 ${dt}，前後 ${days} 天無其它大額疊加扣款`,
      `Lowest point on ${dt} — no other outflows within ±${days} days`,
      `最低日は ${dt}（前後${days}日間に他の大口支出なし）`,
      `최저일은 ${dt}이며 전후 ${days}일 내 다른 대형 출금 없음`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^分\s*(\d+)\s*期$/))) {
    const [, n] = m;
    const out: Quad = [`分 ${n} 期`, `${n}-Mo Split`, `${n}回分割`, `${n}개월 할부`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*期$/))) {
    const [, n] = m;
    const out: Quad = [`${n}期`, `${n} mo`, `${n}回`, `${n}개월`];
    return out[idx];
  }
  if ((m = trimmed.match(/^([\d-]+)\s*扣款$/))) {
    const [, dt] = m;
    const out: Quad = [`${dt} 扣款`, `Debits ${dt}`, `${dt} 引落`, `${dt} 출금`];
    return out[idx];
  }
  if ((m = trimmed.match(/^([\d-]+)\s*还卡$/))) {
    const [, ym] = m;
    const out: Quad = [`${ym} 還卡`, `Repays ${ym}`, `${ym} 引落`, `${ym} 결제`];
    return out[idx];
  }
  if ((m = trimmed.match(/^约\s*([^\u4e00-\u9fff]+)\/月$/))) {
    const [, amt] = m;
    const out: Quad = [`約 ${amt}/月`, `~${amt}/mo`, `約 ${amt}/月`, `약 ${amt}/월`];
    return out[idx];
  }
  if ((m = trimmed.match(/^分\s*(\d+)\s*期（免息）$/))) {
    const [, n] = m;
    const out: Quad = [`分 ${n} 期（免息）`, `${n}-mo split (0% APR)`, `${n}回分割（無利息）`, `${n}개월 무이자 할부`];
    return out[idx];
  }
  if ((m = trimmed.match(/^分\s*(\d+)\s*期（年化\s*([\d.]+)%）$/))) {
    const [, n, apr] = m;
    const out: Quad = [`分 ${n} 期（年化 ${apr}%）`, `${n}-mo split (${apr}% APR)`, `${n}回分割（年率 ${apr}%）`, `${n}개월 할부 (연 ${apr}%)`];
    return out[idx];
  }
  if ((m = trimmed.match(/^刷卡消费，([\d-]+)\s*还卡$/))) {
    const [, ym] = m;
    const out: Quad = [`刷卡消費，${ym} 還卡`, `Credit card, repays ${ym}`, `カード払・${ym}引落`, `카드 결제, ${ym} 상환`];
    return out[idx];
  }
  if ((m = trimmed.match(/^已加入「做\/不做」抉择：(.+)$/))) {
    const inner = translateText(m[1], lang);
    const out: Quad = [`已加入「做/不做」抉擇：${inner}`, `Added Do/Skip choice: ${inner}`, `選択分岐に追加：${inner}`, `실행/보류 선택에 추가: ${inner}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^已记入账本：(.+)$/))) {
    const inner = translateText(m[1], lang);
    const out: Quad = [`已記入帳本：${inner}`, `Saved to ledger: ${inner}`, `帳簿に記録しました：${inner}`, `원장에 기록됨: ${inner}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^已固化为账本条目：(.+)$/))) {
    const inner = translateText(m[1], lang);
    const out: Quad = [`已固化為帳本項目：${inner}`, `Solidified into ledger: ${inner}`, `帳簿項目として確定：${inner}`, `원장 항목으로 고정됨: ${inner}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^展开全部\s*(\d+)\s*期$/))) {
    const [, n] = m;
    const out: Quad = [`展開全部 ${n} 期`, `Show all ${n} periods`, `全 ${n} 期間を表示`, `전체 ${n}개월 펼치기`];
    return out[idx];
  }
  if ((m = trimmed.match(/^当前本机已有\s*(\d+)\s*个账本，登录后会自动上传云端并与你其他设备的账本无损合并。$/))) {
    const [, n] = m;
    const out: Quad = [
      `目前本機已有 ${n} 個帳本，登入後會自動上傳雲端並與你其他裝置的帳本無損合併。`,
      `This device has ${n} local ledger(s). Signing in automatically uploads and merges them losslessly with your other devices.`,
      `この端末には ${n} 件のローカル帳簿があります。ログイン後に自動でクラウドへアップロードし、別端末の帳簿と無損失統合します。`,
      `이 기기에 ${n}개의 로컬 장부가 있습니다. 로그인 시 자동으로 업로드되어 다른 기기의 장부와 무손실 병합됩니다.`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^云端\s*(\d+)\s*个账本$/))) {
    const [, n] = m;
    const out: Quad = [`雲端 ${n} 個帳本`, `${n} cloud ledgers`, `クラウド ${n} 件`, `클라우드 ${n}개`];
    return out[idx];
  }
  if ((m = trimmed.match(/^已登录\s+(.+)$/))) {
    const [, email] = m;
    const out: Quad = [`已登入 ${email}`, `Signed in: ${email}`, `ログイン中: ${email}`, `로그인됨: ${email}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^已登录云端账号（云端\s*(\d+)\s*个账本已同步）$/))) {
    const [, n] = m;
    const out: Quad = [
      `已登入雲端帳號（雲端 ${n} 個帳本已同步）`,
      `Signed in (${n} cloud ledgers synced)`,
      `ログイン完了（クラウド ${n} 件同期済）`,
      `로그인 완료 (클라우드 ${n}개 장부 동기화됨)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^云端合并完成：上传\s*(\d+)\s*个\s*·\s*拉取\s*(\d+)\s*个\s*·\s*共\s*(\d+)\s*个账本$/))) {
    const [, up, down, total] = m;
    const out: Quad = [
      `雲端合併完成：上傳 ${up} 個 · 拉取 ${down} 個 · 共 ${total} 個帳本`,
      `Cloud merged: ↑${up} uploaded · ↓${down} downloaded · ${total} total`,
      `クラウド統合完了：送信 ${up} 件 · 取得 ${down} 件 · 計 ${total} 件`,
      `클라우드 병합 완료: 업로드 ${up} · 다운로드 ${down} · 총 ${total}개`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^云端合并完成：共\s*(\d+)\s*个账本（保留\s*(\d+)\s*个同步合并副本）$/))) {
    const [, total, dup] = m;
    const out: Quad = [
      `雲端合併完成：共 ${total} 個帳本（保留 ${dup} 個同步合併副本）`,
      `Cloud merged: ${total} ledgers (${dup} sync copy preserved)`,
      `クラウド統合完了：計 ${total} 件（競合コピー ${dup} 件を保持）`,
      `클라우드 병합 완료: 총 ${total}개 (병합 사본 ${dup}개 보존)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^云端同步完成：上传\s*(\d+)\s*·\s*拉取\s*(\d+)\s*·\s*共\s*(\d+)\s*个账本$/))) {
    const [, up, down, total] = m;
    const out: Quad = [
      `雲端同步完成：上傳 ${up} · 拉取 ${down} · 共 ${total} 個帳本`,
      `Synced: ↑${up} pushed · ↓${down} pulled · ${total} ledgers`,
      `同期完了：送信 ${up} · 取得 ${down} · 計 ${total} 件`,
      `동기화 완료: 업로드 ${up} · 다운로드 ${down} · 총 ${total}개`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^已同步合并（云端\s*(\d+)\s*个\s*·\s*保留\s*(\d+)\s*个冲突副本）$/))) {
    const [, total, dup] = m;
    const out: Quad = [
      `已同步合併（雲端 ${total} 個 · 保留 ${dup} 個衝突副本）`,
      `Merged (${total} in cloud · ${dup} conflict copy kept)`,
      `統合完了（クラウド ${total} 件 · 競合コピー ${dup} 件保持）`,
      `병합 완료 (클라우드 ${total}개 · 충돌 사본 ${dup}개 보존)`,
    ];
    return out[idx];
  }
  // Global Analysis unified coordinates dynamic patterns
  if ((m = trimmed.match(/^(\d+)\s*岁退休可月领$/))) {
    const [, age] = m;
    const out: Quad = [
      `${age}歲退休可月領`,
      `Retire @ ${age} / Mo`,
      `${age}歳リタイア月額`,
      `${age}세 은퇴 월 수령`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*岁月领$/))) {
    const [, age] = m;
    const out: Quad = [
      `${age}歲月領`,
      `Age ${age}/Mo`,
      `${age}歳月額`,
      `${age}세 월액`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^最早安全退\s*(\d+)\s*岁$/))) {
    const [, age] = m;
    const out: Quad = [
      `最早安全退 ${age}歲`,
      `Safe @ ${age}`,
      `最短安全 ${age}歳`,
      `최단 안전 ${age}세`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^90岁(?:存活)?胜率\s*(\d+)%$/))) {
    const [, pct] = m;
    const out: Quad = [
      `90歲勝率 ${pct}%`,
      `Age-90 Odds ${pct}%`,
      `90歳生存率 ${pct}%`,
      `90세 생존율 ${pct}%`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^底线\s+([^·]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`底線 ${amt}`, `Floor ${amt}`, `限界線 ${amt}`, `한계선 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^最低\s+([\d-]+)$/))) {
    const [, dt] = m;
    const out: Quad = [`最低 ${dt}`, `Low ${dt}`, `最低 ${dt}`, `최저 ${dt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^([A-Z][+-]?)\s*级\s*\((\d+\/\d+)\)$/))) {
    const [, grade, score] = m;
    const out: Quad = [
      `${grade} 級 (${score})`,
      `Grade ${grade} (${score})`,
      `ランク ${grade} (${score})`,
      `${grade}등급 (${score})`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^([A-Z][+-]?)\s*级$/))) {
    const [, grade] = m;
    const out: Quad = [`${grade} 級`, `Grade ${grade}`, `ランク ${grade}`, `${grade}등급`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*天$/))) {
    const [, days] = m;
    const out: Quad = [`${days} 天`, `${days}d`, `${days}日`, `${days}일`];
    return out[idx];
  }
  if ((m = trimmed.match(/^健康评分\s*(\d+\/\d+)$/))) {
    const [, score] = m;
    const out: Quad = [
      `健康評分 ${score}`,
      `Score ${score}`,
      `健全スコア ${score}`,
      `건전성 ${score}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^最近校准\s+([\d-]+)$/))) {
    const [, dt] = m;
    const out: Quad = [
      `最近校準 ${dt}`,
      `Checked ${dt}`,
      `最新較正 ${dt}`,
      `최근 보정 ${dt}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^实盘\s+([^·]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`實盤 ${amt}`, `Actual ${amt}`, `実績 ${amt}`, `실제 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^已校准\s*(\d+)\s*次$/))) {
    const [, n] = m;
    const out: Quad = [
      `已校準 ${n} 次`,
      `${n} check-in(s)`,
      `較正 ${n} 回済`,
      `보정 ${n}회 완료`,
    ];
    return out[idx];
  }
  // Unified living timeline & organic milestone dynamic patterns
  if ((m = trimmed.match(/^核对余额\s*\(([\d-]+)\)$/))) {
    const [, dt] = m;
    const out: Quad = [`核對餘額 (${dt})`, `Check-In (${dt})`, `残高照合 (${dt})`, `잔액 보정 (${dt})`];
    return out[idx];
  }
  if ((m = trimmed.match(/^核对今日余额（上次校准\s*([\d-]+)）$/))) {
    const [, dt] = m;
    const out: Quad = [
      `核對今日餘額（上次校準 ${dt}）`,
      `Check-In Today (Last ${dt})`,
      `今日の残高を照合（前回 ${dt}）`,
      `오늘 잔액 확인 (최근 ${dt})`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^可停工维持\s*(\d+)\s*岁$/))) {
    const [, age] = m;
    const out: Quad = [
      `可停工維持 ${age}歲`,
      `Stop-Work @ ${age}`,
      `リタイア可能 ${age}歳`,
      `은퇴 가능 ${age}세`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^停工\s*(\d+)\s*岁$/))) {
    const [, age] = m;
    const out: Quad = [`停工 ${age}歲`, `Retire @ ${age}`, `退職 ${age}歳`, `은퇴 ${age}세`];
    return out[idx];
  }
  if ((m = trimmed.match(/^领养老金\s*(\d+)\s*岁$/))) {
    const [, age] = m;
    const out: Quad = [`領養老金 ${age}歲`, `Pension @ ${age}`, `年金開始 ${age}歳`, `연금 개시 ${age}세`];
    return out[idx];
  }
  if ((m = trimmed.match(/^可安全停工\s*(\d+)\s*岁$/))) {
    const [, age] = m;
    const out: Quad = [`可安全停工 ${age}歲`, `Safe @ ${age}`, `安全退職 ${age}歳`, `안전 은퇴 ${age}세`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*岁\s*\((\d{4})\)$/))) {
    const [, age, yr] = m;
    const out: Quad = [`${age}歲 (${yr})`, `Age ${age} (${yr})`, `${age}歳 (${yr})`, `${age}세 (${yr})`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*岁$/))) {
    const [, age] = m;
    const out: Quad = [`${age}歲`, `Age ${age}`, `${age}歳`, `${age}세`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*岁停工可月领$/))) {
    const [, age] = m;
    const out: Quad = [`${age}歲停工可月領`, `Retire @ ${age}: `, `${age}歳退職月額 `, `${age}세 은퇴 월액 `];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*岁起领养老金$/))) {
    const [, age] = m;
    const out: Quad = [`${age}歲起領養老金`, `Pension @ ${age}: `, `${age}歳〜年金 `, `${age}세~ 연금 `];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*岁停工月领\s+([^·]+)$/))) {
    const [, age, amt] = m;
    const out: Quad = [
      `${age}歲停工月領 ${amt}`,
      `Retire @ ${age}: ${amt}/mo`,
      `${age}歳退職 ${amt}/月`,
      `${age}세 은퇴 ${amt}/월`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^胜率\s*(\d+)%$/))) {
    const [, pct] = m;
    const out: Quad = [`勝率 ${pct}%`, `Odds ${pct}%`, `生存率 ${pct}%`, `생존율 ${pct}%`];
    return out[idx];
  }
  if ((m = trimmed.match(/^抗压\s*([A-Z][+-]?)级$/))) {
    const [, grade] = m;
    const out: Quad = [`抗壓 ${grade}級`, `Resilience ${grade}`, `耐性 ${grade}`, `회복력 ${grade}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^假设花\s+([^·]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`假設花 ${amt}`, `What-If ${amt}`, `仮定支出 ${amt}`, `가정 지출 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^假设后最低可花\s+([^·]+)$/))) {
    const [, amt] = m;
    const out: Quad = [
      `假設後最低可花 ${amt}`,
      `Min After: ${amt}`,
      `仮定後の最低余剰 ${amt}`,
      `가정 후 최저 가용 ${amt}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^计划支出\s*\(([\d-]+)\)$/))) {
    const [, dt] = m;
    const out: Quad = [`計畫支出 (${dt})`, `Planned Spend (${dt})`, `予定支出 (${dt})`, `예정 지출 (${dt})`];
    return out[idx];
  }
  if ((m = trimmed.match(/^现值\s*\(-([\d.]+)%\)$/))) {
    const [, pct] = m;
    const out: Quad = [`現值 (-${pct}%)`, `Real (-${pct}%)`, `実質 (-${pct}%)`, `실질 (-${pct}%)`];
    return out[idx];
  }
  if ((m = trimmed.match(/^未来\s*(\d+)\s*个月安全运行$/))) {
    const [, mo] = m;
    const out: Quad = [
      `未來 ${mo} 個月安全運行`,
      `Safe over next ${mo} mo`,
      `今後 ${mo} ヶ月は安全推移`,
      `향후 ${mo}개월 안전 운행`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^预计\s*(\d+)\s*岁\s*起可安全停工维持$/))) {
    const [, age] = m;
    const out: Quad = [
      `預計 ${age}歲 起可安全停工維持`,
      `Projected safe stop-work @ Age ${age}`,
      `${age}歳から安全リタイア可能見込`,
      `${age}세부터 안전 은퇴 유지 예상`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^预警：([\d-]+)\s*将触及现金底线，点下方红点查看缓冲方案$/))) {
    const [, dt] = m;
    const out: Quad = [
      `預警：${dt} 將觸及現金底線，點下方紅點查看緩衝方案`,
      `Alert: Cash breaches safety floor on ${dt} — tap red pill for rescue buffers`,
      `警戒：${dt} に限界線へ到達します。下の赤い節目をタップして防衛策を確認`,
      `경고: ${dt}에 현금 한계선에 도달합니다. 아래 빨간 시점을 눌러 방어안을 확인하세요`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^注意：([\d-]+)\s*余额低于应急备用金，其余月份平稳运行$/))) {
    const [, dt] = m;
    const out: Quad = [
      `注意：${dt} 餘額低於應急備用金，其餘月份平穩運行`,
      `Notice: Below emergency reserve on ${dt}; remaining months stay steady`,
      `注意：${dt} に予備費を下回りますが、他の月は安定推移します`,
      `주의: ${dt}에 비상금 아래로 내려가며 나머지 기간은 안정적입니다`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)月释放\s*\+([^·]+)$/))) {
    const [, mo, amt] = m;
    const out: Quad = [
      `${mo}月釋放 +${amt}`,
      `M${mo} Relief +${amt}`,
      `${mo}ヶ月目解放 +${amt}`,
      `${mo}개월 여력 +${amt}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^余额\s*\((\d+)\)$/))) {
    const [, n] = m;
    const out: Quad = [`餘額 (${n})`, `Cash (${n})`, `残高 (${n})`, `잔액 (${n})`];
    return out[idx];
  }
  if ((m = trimmed.match(/^意外\s*(-[^·]+)\/月$/))) {
    const [, amt] = m;
    const out: Quad = [`意外 ${amt}/月`, `Shock ${amt}/mo`, `突発 ${amt}/月`, `돌발 ${amt}/월`];
    return out[idx];
  }
  // Grouped P&L Ledger subtotals & financing details
  if ((m = trimmed.match(/^月均\s*([+-][^·]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`月均 ${amt}`, `Avg ${amt}/mo`, `月平均 ${amt}`, `월평균 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^待还\s+([^·]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`待還 ${amt}`, `Owed ${amt}`, `残債 ${amt}`, `잔액 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^共\s*(\d+)\s*笔$/))) {
    const [, n] = m;
    const out: Quad = [`共 ${n} 筆`, `${n} item(s)`, `計 ${n} 件`, `총 ${n}건`];
    return out[idx];
  }
  if ((m = trimmed.match(/^合计\s*(-[^·（(]+)[（(]归入月度生活费预算[）)]$/))) {
    const [, amt] = m;
    const out: Quad = [
      `合計 ${amt}（歸入月度生活費預算）`,
      `Total ${amt} (in monthly living pool)`,
      `合計 ${amt}（今月の生活費予算に集計）`,
      `합계 ${amt} (월 생활비 예산 합산)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^合计\s*(-[^·]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`合計 ${amt}`, `Total ${amt}`, `合計 ${amt}`, `합계 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^月投\s+([^·]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`月投 ${amt}`, `${amt}/mo`, `月積立 ${amt}`, `월 적립 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^持仓\s+([^·]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`持倉 ${amt}`, `Holdings ${amt}`, `保有 ${amt}`, `보유 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^免息(\d+)期$/))) {
    const [, n] = m;
    const out: Quad = [`免息${n}期`, `${n} mo 0%`, `無利息${n}回`, `무이자 ${n}회`];
    return out[idx];
  }
  if ((m = trimmed.match(/^每月\s*(\d+)\s*日还\s+([^·]+)$/))) {
    const [, day, amt] = m;
    const out: Quad = [
      `每月 ${day} 日還 ${amt}`,
      `Day ${day} · ${amt}/mo`,
      `毎月${day}日 ${amt}`,
      `매월 ${day}일 ${amt}`,
    ];
    return out[idx];
  }
  // Monthly fluctuation, daily budget pool, and transparent financing rate basis patterns
  if ((m = trimmed.match(/^浮动\s+±([\d.]+)%$/))) {
    const [, pct] = m;
    const out: Quad = [`浮動 ±${pct}%`, `Var ±${pct}%`, `変動 ±${pct}%`, `변동 ±${pct}%`];
    return out[idx];
  }
  if ((m = trimmed.match(/^浮动\s+([^·]+)$/))) {
    const [, range] = m;
    const out: Quad = [`浮動 ${range}`, `Range ${range}`, `変動 ${range}`, `변동 ${range}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^预计波动区间\s+([^·]+)$/))) {
    const [, range] = m;
    const out: Quad = [
      `預計波動區間 ${range}`,
      `Est. range ${range}`,
      `想定変動幅 ${range}`,
      `예상 변동 범위 ${range}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^自动联动主图「抗压」带$/))) {
    const out: Quad = [
      '自動聯動主圖「抗壓」帶',
      'Auto-linked to Stress band',
      '「耐性」帯へ自動連動',
      '「압력」 변동대 자동 연동',
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^今日已花\s+([^·]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`今日已花 ${amt}`, `Today ${amt}`, `本日 ${amt}`, `오늘 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^已花\s+([^·]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`已花 ${amt}`, `Spent ${amt}`, `支出 ${amt}`, `지출 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^还剩\s+([^·]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`還剩 ${amt}`, `Left ${amt}`, `残り ${amt}`, `잔액 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^日均还能花\s+([^·]+)\/天$/))) {
    const [, amt] = m;
    const out: Quad = [
      `日均還能花 ${amt}/天`,
      `${amt}/day left`,
      `1日あたり ${amt}`,
      `일평균 ${amt}/일 가능`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^已超支\s+([^·]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`已超支 ${amt}`, `Over by ${amt}`, `${amt} 超過`, `${amt} 초과`];
    return out[idx];
  }
  if ((m = trimmed.match(/^含刷卡\s+([^·]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`含刷卡 ${amt}`, `Card ${amt}`, `カード ${amt}`, `카드 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^当月\s+([^·]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`當月 ${amt}`, `Now ${amt}`, `今月 ${amt}`, `당월 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^下月还卡\s+([^·]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`下月還卡 ${amt}`, `Next-Mo Card ${amt}`, `翌月カード ${amt}`, `익월 카드 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^日常刷卡超支还款（([\d-]+)）$/))) {
    const [, mk] = m;
    const out: Quad = [
      `日常刷卡超支還款（${mk}）`,
      `Daily Card Overspend Repayment (${mk})`,
      `日常カード超過返済（${mk}）`,
      `일상 카드 초과 상환 (${mk})`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^过渡期现金消费超出过渡预算\s+([^·]+)$/))) {
    const [, ov] = m;
    const out: Quad = [
      `過渡期現金消費超出過渡預算 ${ov}`,
      `Pre-period cash spend exceeded budget by ${ov}`,
      `移行期の現金支出が予算を ${ov} 超過`,
      `전환기 현금 지출이 예산을 ${ov} 초과`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^过渡期日常刷卡共\s*(\d+)\s*笔，超预算部分于\s*([\d-]+)\s*还卡$/))) {
    const [, n, mk] = m;
    const out: Quad = [
      `過渡期日常刷卡共 ${n} 筆，超預算部分於 ${mk} 還卡`,
      `${n} pre-period card spend(s); overspend billed in ${mk}`,
      `移行期カード支出 ${n}件の予算超過分を ${mk} に返済`,
      `전환기 일상 카드 ${n}건 중 예산 초과분 ${mk} 결제`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^([\d-]+)\s*日常刷卡共\s*(\d+)\s*笔，超预算部分于\s*([\d-]+)\s*还卡$/))) {
    const [, srcMk, n, mk] = m;
    const out: Quad = [
      `${srcMk} 日常刷卡共 ${n} 筆，超預算部分於 ${mk} 還卡`,
      `${srcMk}: ${n} card spend(s); overspend billed in ${mk}`,
      `${srcMk} カード支出 ${n}件の予算超過分を ${mk} に返済`,
      `${srcMk} 일상 카드 ${n}건 중 예산 초과분 ${mk} 결제`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^算式结果\s+([^·]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`算式結果 ${amt}`, `Result ${amt}`, `計算結果 ${amt}`, `계산 결과 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^例如\s+([\d,.]+)\s+或\s+微信\+银行卡相加$/))) {
    const [, num] = m;
    const out: Quad = [
      `例如 ${num} 或 多帳戶相加`,
      `e.g. ${num} or sum accounts (1200+3800)`,
      `例：${num} または 口座残高を合算`,
      `예: ${num} 또는 여러 계좌 합산`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^当前口径：([^=]+?)\s*=\s*([^·]+)$/))) {
    const [, formula, amt] = m;
    const translatedFormula = translateText(formula.trim(), lang);
    const out: Quad = [
      `目前口徑：${translatedFormula} = ${amt.trim()}`,
      `Active: ${translatedFormula} = ${amt.trim()}`,
      `現在の基準：${translatedFormula} = ${amt.trim()}`,
      `현재 기준: ${translatedFormula} = ${amt.trim()}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^断薪参考\s*1\s*月生存费\s+([^（(]+)[（(]可扛约\s*(\d+)\s*天[）)]$/))) {
    const [, amt, days] = m;
    const out: Quad = [
      `斷薪參考 1 月生存費 ${amt}（可扛約 ${days} 天）`,
      `No-income ref: 1-mo survival ${amt} (~${days}d runway)`,
      `無収入参考：1ヶ月生存費 ${amt}（約${days}日耐性）`,
      `무수입 참고: 1개월 생존비 ${amt} (약 ${days}일 버팀)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^当前\s*(\d+)\s*岁\s*·\s*自动同步退休节点$/))) {
    const [, age] = m;
    const out: Quad = [
      `目前 ${age} 歲 · 自動同步退休節點`,
      `Age ${age} · synced to retirement`,
      `現在 ${age}歳・退職試算と自動連動`,
      `현재 ${age}세 · 은퇴 계산 자동 연동`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^已按出生日期自动计算为\s*(\d+)\s*岁$/))) {
    const [, age] = m;
    const out: Quad = [
      `已按出生日期自動計算為 ${age} 歲`,
      `Auto-calculated as age ${age} from birth date`,
      `生年月日から ${age}歳 として自動算出済`,
      `생년월일 기준 ${age}세로 자동 계산됨`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^基准设置\s*·\s*(\d+)\s*岁$/))) {
    const [, age] = m;
    const out: Quad = [
      `基準設定 · ${age}歲`,
      `Baseline · Age ${age}`,
      `初期設定・${age}歳`,
      `기준 설정 · ${age}세`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^最紧日\s+([\d-]+)[（(]盘中低谷[）)]$/))) {
    const [, dt] = m;
    const out: Quad = [
      `最緊日 ${dt}（盤中低谷）`,
      `Tightest ${dt} (Intraday Dip)`,
      `最逼迫 ${dt}（月中ボトム）`,
      `최저일 ${dt} (월중 최저)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^最紧日\s+([\d-]+)$/))) {
    const [, dt] = m;
    const out: Quad = [`最緊日 ${dt}`, `Tightest ${dt}`, `最逼迫 ${dt}`, `최저일 ${dt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^加权账面\s+([^−-]+)\s*[−-]\s*备用金\s+([^·]+)$/))) {
    const [, cash, res] = m;
    const out: Quad = [
      `加權帳面 ${cash.trim()} − 備用金 ${res.trim()}`,
      `Weighted Cash ${cash.trim()} − Reserve ${res.trim()}`,
      `加重残高 ${cash.trim()} − 予備費 ${res.trim()}`,
      `가중 잔액 ${cash.trim()} − 비상금 ${res.trim()}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^加权账面\s+([^（(]+)[（(]未设备用金[）)]$/))) {
    const [, cash] = m;
    const out: Quad = [
      `加權帳面 ${cash.trim()}（未設備用金）`,
      `Weighted cash ${cash.trim()} (no reserve set)`,
      `加重残高 ${cash.trim()}（予備費未設定）`,
      `가중 잔액 ${cash.trim()} (비상금 미설정)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^盘中最低\s*[（(]([^）)]+)[）)]$/))) {
    const [, dt] = m;
    const out: Quad = [
      `盤中最低 (${dt})`,
      `Intraday Low (${dt})`,
      `月中最低 (${dt})`,
      `월중 최저 (${dt})`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^悲观\s+([^~]+)\s*~\s*乐观\s+([^·]+)$/))) {
    const [, pess, opt] = m;
    const out: Quad = [
      `悲觀 ${pess.trim()} ~ 樂觀 ${opt.trim()}`,
      `Pessimistic ${pess.trim()} ~ Optimistic ${opt.trim()}`,
      `悲観 ${pess.trim()} ~ 楽観 ${opt.trim()}`,
      `비관 ${pess.trim()} ~ 낙관 ${opt.trim()}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^当日账面\s+([^−-]+)\s*[−-]\s*备用金\s+([^·]+)$/))) {
    const [, cash, res] = m;
    const out: Quad = [
      `當日帳面 ${cash.trim()} − 備用金 ${res.trim()}`,
      `Cash ${cash.trim()} − Reserve ${res.trim()}`,
      `残高 ${cash.trim()} − 予備費 ${res.trim()}`,
      `잔액 ${cash.trim()} − 비상금 ${res.trim()}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^当日账面最低\s+([^（(]+)[（(]未设备用金[）)]$/))) {
    const [, cash] = m;
    const out: Quad = [
      `當日帳面最低 ${cash.trim()}（未設備用金）`,
      `Lowest cash ${cash.trim()} (no reserve set)`,
      `最低残高 ${cash.trim()}（予備費未設定）`,
      `최저 잔액 ${cash.trim()} (비상금 미설정)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^断流线\s+([^·]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`斷流線 ${amt}`, `Cash-Out ${amt}`, `残高ゼロ ${amt}`, `고갈선 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^可停工\s*(\d+)\s*岁$/))) {
    const [, age] = m;
    const out: Quad = [`可停工 ${age}歲`, `Stop-Work ${age}`, `退職可能 ${age}歳`, `은퇴 가능 ${age}세`];
    return out[idx];
  }
  if ((m = trimmed.match(/^计划退休\s*(\d+)\s*岁$/))) {
    const [, age] = m;
    const out: Quad = [`計畫退休 ${age}歲`, `Retire @ ${age}`, `退職予定 ${age}歳`, `은퇴 계획 ${age}세`];
    return out[idx];
  }
  if ((m = trimmed.match(/^释放\s*\+([^·/]+)\/月$/))) {
    const [, amt] = m;
    const out: Quad = [`釋放 +${amt}/月`, `Relief +${amt}/mo`, `解放 +${amt}/月`, `여력 +${amt}/월`];
    return out[idx];
  }
  if ((m = trimmed.match(/^([^·]+?)还清$/))) {
    const [, name] = m;
    const inner = translateText(name.trim(), lang);
    const out: Quad = [`${inner}還清`, `${inner} Paid`, `${inner}完済`, `${inner} 완납`];
    return out[idx];
  }
  if ((m = trimmed.match(/^明细\s*(\d+)\s*笔$/))) {
    const [, n] = m;
    const out: Quad = [`明細 ${n}筆`, `${n} log(s)`, `履歴 ${n}件`, `내역 ${n}건`];
    return out[idx];
  }
  if ((m = trimmed.match(/^剩余\s*(\d+)\s*天$/))) {
    const [, n] = m;
    const out: Quad = [`剩餘 ${n} 天`, `${n}d left`, `残り ${n}日`, `${n}일 남음`];
    return out[idx];
  }
  if ((m = trimmed.match(/^费率折算\s+APR\s+~([\d.]+)%$/))) {
    const [, pct] = m;
    const out: Quad = [
      `費率折算 APR ~${pct}%`,
      `Eff. APR ~${pct}%`,
      `実質APR 約${pct}%`,
      `환산 APR ~${pct}%`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^费率折算约\s+([\d.]+)%$/))) {
    const [, pct] = m;
    const out: Quad = [
      `費率折算約 ${pct}%`,
      `Rate ~${pct}% APR`,
      `実質約 ${pct}%`,
      `요율 환산 ~${pct}%`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^覆写折算约\s+([\d.]+)%$/))) {
    const [, pct] = m;
    const out: Quad = [
      `覆寫折算約 ${pct}%`,
      `Override ~${pct}% APR`,
      `上書換算 約${pct}%`,
      `고정납 환산 ~${pct}%`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^固定月供\s*\(~([\d.]+)%\)$/))) {
    const [, pct] = m;
    const out: Quad = [
      `固定月供 (~${pct}%)`,
      `Fixed Pmt (~${pct}% APR)`,
      `固定返済 (約${pct}%)`,
      `고정 월납 (~${pct}%)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^计息依据：每元费率\s+([\d.]+)$/))) {
    const [, r] = m;
    const out: Quad = [
      `計息依據：每元費率 ${r}`,
      `Basis: Per-unit rate ${r}`,
      `根拠：単価料率 ${r}`,
      `기준: 단위 요율 ${r}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^折算实际年化\s+([\d.]+)%$/))) {
    const [, pct] = m;
    const out: Quad = [
      `折算實際年化 ${pct}%`,
      `Eff. IRR ${pct}% APR`,
      `実質年率 ${pct}%`,
      `실질 연율 ${pct}%`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^折算年化约\s+([\d.]+)%$/))) {
    const [, pct] = m;
    const out: Quad = [
      `折算年化約 ${pct}%`,
      `Eff. ~${pct}% APR`,
      `実質年率 約${pct}%`,
      `환산 연율 ~${pct}%`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^计息依据：固定月供覆写$/))) {
    const out: Quad = [
      '計息依據：固定月供覆寫',
      'Basis: Fixed Monthly Override',
      '根拠：固定返済額の上書き',
      '기준: 고정 월납 직접 입력',
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^计息依据：年化利率\s+([\d.]+)%$/))) {
    const [, pct] = m;
    const out: Quad = [
      `計息依據：年化利率 ${pct}%`,
      `Basis: ${pct}% APR`,
      `根拠：年率 ${pct}%`,
      `기준: 연율 ${pct}%`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^日常消费超支核销（已记\s+([^/]+)\s*\/\s*预算\s+([^）]+)）$/))) {
    const [, spent, bud] = m;
    const out: Quad = [
      `日常消費超支核銷（已記 ${spent} / 預算 ${bud}）`,
      `Daily Overspend Reconciliation (Spent ${spent} / Budget ${bud})`,
      `日常支出の予算超過精算（支出 ${spent} / 予算 ${bud}）`,
      `일상 지출 초과 정산 (지출 ${spent} / 예산 ${bud})`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^日常消费超支核销（已记\s+([^）]+)）$/))) {
    const [, spent] = m;
    const out: Quad = [
      `日常消費超支核銷（已記 ${spent}）`,
      `Daily Overspend Reconciliation (${spent})`,
      `日常支出の超過精算（${spent}）`,
      `일상 지출 초과 정산 (${spent})`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^日常随手记消费（共\s*(\d+)\s*笔）$/))) {
    const [, n] = m;
    const out: Quad = [
      `日常隨手記消費（共 ${n} 筆）`,
      `Daily Quick-Log Spend (${n} item(s))`,
      `日常クイック支出（計 ${n}件）`,
      `일상 간편 지출 (총 ${n}건)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^本月共记\s*(\d+)\s*笔日常消费$/))) {
    const [, n] = m;
    const out: Quad = [
      `本月共記 ${n} 筆日常消費`,
      `${n} daily expense(s) logged this month`,
      `今月 ${n}件の日常支出を記録`,
      `이번 달 일상 지출 ${n}건 기록`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^过渡期实记\s*(\d+)\s*笔消费，超出过渡预算\s+([^·]+)$/))) {
    const [, n, ov] = m;
    const out: Quad = [
      `過渡期實記 ${n} 筆消費，超出過渡預算 ${ov}`,
      `${n} pre-period spend(s) logged, ${ov} over pre-period budget`,
      `移行期に ${n}件記録、移行予算を ${ov} 超過`,
      `전환기 ${n}건 기록, 전환 예산 ${ov} 초과`,
    ];
    return out[idx];
  }

  if ((m = trimmed.match(/^已停用条目\s*\((\d+)\)$/))) {
    const [, n] = m;
    const out: Quad = [
      `已停用條目 (${n})`,
      `Paused Entries (${n})`,
      `停止中の項目 (${n})`,
      `중지된 항목 (${n})`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*条$/))) {
    const [, n] = m;
    const out: Quad = [`${n} 條`, `${n} items`, `${n}件`, `${n}개`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(.+?)[（(]已暂停[）)]$/))) {
    const [, name] = m;
    const inner = translateText(name.trim(), lang);
    const out: Quad = [
      `${inner}（已暫停）`,
      `${inner} (Paused)`,
      `${inner}（停止中）`,
      `${inner} (일시중지)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^加入此组后\s*([\d-]*)\s*将触发资金断层[（(]缺口\s*-([^）)]+)[）)]，可能导致资金见底$/))) {
    const [, dt, gap] = m;
    const d = dt.trim();
    const out: Quad = [
      `加入此組後 ${d} 將觸發資金斷層（缺口 -${gap}），可能導致資金見底`,
      `Adding this group triggers a cash gap${d ? ` on ${d}` : ''} (-${gap} shortfall)`,
      `この組を加えると${d ? ` ${d} に` : ''}資金ショート（不足 -${gap}）が発生します`,
      `이 그룹을 추가하면${d ? ` ${d}에` : ''} 자금 공백(부족 -${gap})이 발생합니다`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^加入此组后\s*([\d-]*)\s*现金压低至月生存斩杀线以下[（(]余\s*([^<]+)\s*<\s*([^）)]+)[）)]$/))) {
    const [, dt, bal, floor] = m;
    const d = dt.trim();
    const out: Quad = [
      `加入此組後 ${d} 現金壓低至月生存斬殺線以下（餘 ${bal.trim()} < ${floor.trim()}）`,
      `Adding this group pushes cash below monthly survival floor${d ? ` on ${d}` : ''} (${bal.trim()} < ${floor.trim()})`,
      `この組を加えると${d ? ` ${d} に` : ''}月間生存ラインを下回ります（残 ${bal.trim()} < ${floor.trim()}）`,
      `이 그룹을 추가하면${d ? ` ${d}에` : ''} 현금이 월 생존 킬라인 아래로 내려갑니다 (${bal.trim()} < ${floor.trim()})`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^加入此组后\s*([\d-]*)\s*将挤压应急备用金[（(]最低可花\s*([^）)]+)[）)]$/))) {
    const [, dt, amt] = m;
    const d = dt.trim();
    const out: Quad = [
      `加入此組後 ${d} 將擠壓應急備用金（最低可花 ${amt}）`,
      `Adding this group dips into emergency reserve${d ? ` on ${d}` : ''} (min free ${amt})`,
      `この組を加えると${d ? ` ${d} に` : ''}緊急予備費を圧迫します（最低余剰 ${amt}）`,
      `이 그룹을 추가하면${d ? ` ${d}에` : ''} 비상금을 압박합니다 (최저 가용 ${amt})`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^安全叠加\s*·\s*不断流不破(?:生存线|底线)\s*·\s*最紧日\s*([^·]+)\s*·\s*期末净资产\s*(.+)$/))) {
    const [, dMin, dNw] = m;
    const out: Quad = [
      `安全疊加 · 不斷流不破底線 · 最緊日 ${dMin.trim()} · 期末淨資產 ${dNw.trim()}`,
      `Safe overlay · No cash gap · Tightest ${dMin.trim()} · Ending Net Worth ${dNw.trim()}`,
      `安全に重畳可能・ショートなし・最逼迫 ${dMin.trim()}・期末純資産 ${dNw.trim()}`,
      `안전 중첩 · 자금 공백 없음 · 최저일 ${dMin.trim()} · 기말 순자산 ${dNw.trim()}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^安全叠加\s*·\s*当月必付已扣全程不断流[（(]最紧日余\s*([^·]+)\s*·\s*期末净资产\s*([^）)]+)[）)]$/))) {
    const [, minBal, dNw] = m;
    const out: Quad = [
      `安全疊加 · 當月必付已扣全程不斷流（最緊日餘 ${minBal.trim()} · 期末淨資產 ${dNw.trim()}）`,
      `Safe overlay · Bills covered, always solvent (tightest ${minBal.trim()} · Net Worth ${dNw.trim()})`,
      `安全重畳・必須支出控除後もショートなし（最逼迫残 ${minBal.trim()}・期末純資産 ${dNw.trim()}）`,
      `안전 중첩 · 필수 지출 차감 후 전 기간 흑자 (최저 잔액 ${minBal.trim()} · 기말 순자산 ${dNw.trim()})`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^安全叠加[（(]全程不断流\s*·\s*最紧日\s*([^·]+)\s*·\s*净资产\s*([^）)]+)[）)]$/))) {
    const [, dMin, dNw] = m;
    const out: Quad = [
      `安全疊加（全程不斷流 · 最緊日 ${dMin.trim()} · 淨資產 ${dNw.trim()}）`,
      `Safe overlay (always solvent · Tightest ${dMin.trim()} · Net Worth ${dNw.trim()})`,
      `安全重畳（ショートなし・最逼迫 ${dMin.trim()}・純資産 ${dNw.trim()}）`,
      `안전 중첩 (전 기간 흑자 · 최저일 ${dMin.trim()} · 순자산 ${dNw.trim()})`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^加入此组后\s*([\d-]*)\s*现金触及严格压测底线[（(]余\s*([^<]+)\s*<\s*([^）)]+)[）)]$/))) {
    const [, dt, bal, floor] = m;
    const d = dt.trim();
    const out: Quad = [
      `加入此組後 ${d} 現金觸及嚴格壓測底線（餘 ${bal.trim()} < ${floor.trim()}）`,
      `Adding this group breaches strict stress floor${d ? ` on ${d}` : ''} (${bal.trim()} < ${floor.trim()})`,
      `この組を加えると${d ? ` ${d} に` : ''}厳格ストレステスト下限を下回ります（残 ${bal.trim()} < ${floor.trim()}）`,
      `이 그룹을 추가하면${d ? ` ${d}에` : ''} 엄격 스트레스 하한선을 하회합니다 (${bal.trim()} < ${floor.trim()})`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^叠加规划组后\s*([\d-]*)\s*现金触及严格压测底线[（(]([^）)]+)[）)]，可点上方规划组对比基础底盘$/))) {
    const [, dt, floor] = m;
    const d = dt.trim();
    const out: Quad = [
      `疊加規劃組後 ${d} 現金觸及嚴格壓測底線（${floor}），可點上方規劃組對比基礎底盤`,
      `Included plan groups breach strict stress floor (${floor})${d ? ` on ${d}` : ''} — click a group above to compare baseline`,
      `計画グループ重畳により${d ? ` ${d} に` : ''}厳格テスト下限（${floor}）割れ・上のタグで基礎推移と比較可能`,
      `계획 그룹 중첩 시${d ? ` ${d}에` : ''} 엄격 스트레스 하한선(${floor}) 하회 · 위 그룹으로 비교하세요`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^下探主因：(.+?)\s*\((-[^)]+)\)$/))) {
    const [, driver, amt] = m;
    const trDriver = translateText(driver.trim(), lang);
    const out: Quad = [
      `下探主因：${trDriver} (${amt})`,
      `Dip driver: ${trDriver} (${amt})`,
      `下降主因：${trDriver} (${amt})`,
      `하락 주원인: ${trDriver} (${amt})`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^当月特殊支出：(.+?)\s*\((-[^)]+)\)$/))) {
    const [, driver, amt] = m;
    const cleaned = driver.trim().replace(/\s*等(\d+)项$/, (_, n) => {
      const q: Quad = [` 等${n}項`, ` +${n} items`, ` 他${n}件`, ` 외 ${n}건`];
      return q[idx];
    });
    const trDriver = translateText(cleaned, lang);
    const out: Quad = [
      `當月特殊支出：${trDriver} (${amt})`,
      `Special outflow: ${trDriver} (${amt})`,
      `当月の特別支出：${trDriver} (${amt})`,
      `당월 특별 지출: ${trDriver} (${amt})`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^互斥组\s*·\s*(.+)$/))) {
    const [, s] = m;
    const out: Quad = [`互斥組 · ${s}`, `Exclusive · ${s}`, `排他・${s}`, `배타 · ${s}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^联动替代\s*(\d+)\s*项$/))) {
    const [, n] = m;
    const out: Quad = [`聯動替代 ${n} 項`, `Replaces ${n}`, `${n}件を置換`, `${n}개 대체`];
    return out[idx];
  }
  if ((m = trimmed.match(/^净资产差额\s*\(A−B\)：(.+)$/))) {
    const [, d] = m;
    const out: Quad = [`淨資產差額 (A−B)：${d}`, `Net Worth Delta (A−B): ${d}`, `純資産差 (A−B)：${d}`, `순자산 차이 (A−B): ${d}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^方案\s*([AB])\s*·\s*(.+)$/))) {
    const [, ab, name] = m;
    const out: Quad = [`方案 ${ab} · ${name}`, `Plan ${ab} · ${name}`, `プラン${ab}・${name}`, `플랜 ${ab} · ${name}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^断流\s*(\d{4}-\d{2}-\d{2})?$/))) {
    const [, dt] = m;
    const out: Quad = [`斷流 ${dt ?? ''}`.trim(), `Cash Gap ${dt ?? ''}`.trim(), `資金不足 ${dt ?? ''}`.trim(), `자금 공백 ${dt ?? ''}`.trim()];
    return out[idx];
  }
  if ((m = trimmed.match(/^串联多目标\s*\((\d+)\)$/))) {
    const [, n] = m;
    const out: Quad = [`串聯多目標 (${n})`, `Chained Goals (${n})`, `連続目標 (${n})`, `연쇄 목표 (${n})`];
    return out[idx];
  }
  if ((m = trimmed.match(/^前序目标支出致推迟\s*(\d+)\s*个月$/))) {
    const [, n] = m;
    const out: Quad = [
      `前序目標支出致推遲 ${n} 個月`,
      `Delayed +${n} mo by earlier goal spend`,
      `先行目標の支出で ${n}ヶ月遅延`,
      `선행 목표 지출로 ${n}개월 지연`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^固定资产\s*(.+)$/))) {
    const [, v] = m;
    const out: Quad = [`固定資產 ${v}`, `Assets ${v}`, `固定資産 ${v}`, `고정자산 ${v}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*张信用卡$/))) {
    const [, n] = m;
    const out: Quad = [`${n} 張信用卡`, `${n} ${Number(n) === 1 ? 'Card' : 'Cards'}`, `カード${n}枚`, `카드 ${n}장`];
    return out[idx];
  }
  if ((m = trimmed.match(/^锁定定期\s*(.+)$/))) {
    const [, v] = m;
    const out: Quad = [`鎖定定期 ${v}`, `Locked ${v}`, `定期 ${v}`, `정기 ${v}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*笔超额预警$/))) {
    const [, n] = m;
    const out: Quad = [`${n} 筆超額預警`, `${n} Over-Limit Alert`, `${n}件枠超過`, `${n}건 한도초과`];
    return out[idx];
  }
  if ((m = trimmed.match(/^已锚定\s*(\d{4}-\d{2}-\d{2})\s*实测余额\s*([^（]+)（偏差\s*([^）]+)）$/))) {
    const [, dt, bal, v] = m;
    const out: Quad = [
      `已錨定 ${dt} 實測餘額 ${bal.trim()}（偏差 ${v.trim()}）`,
      `Anchored ${dt} actual ${bal.trim()} (drift ${v.trim()})`,
      `${dt} 実残高 ${bal.trim()} を基準化（差 ${v.trim()}）`,
      `${dt} 실제 잔액 ${bal.trim()} 앵커 고정 (편차 ${v.trim()})`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^历史校准与偏差复盘\s*\((\d+)\s*次\)$/))) {
    const [, n] = m;
    const out: Quad = [`歷史校準與偏差復盤 (${n} 次)`, `Calibration & Variance History (${n})`, `残高履歴・差異レビュー (${n}件)`, `보정 및 편차 이력 (${n}회)`];
    return out[idx];
  }
  if ((m = trimmed.match(/^已锚定\s*(\d{4}-\d{2}-\d{2})\s*余额并开启滚动推演$/))) {
    const [, dt] = m;
    const out: Quad = [
      `已錨定 ${dt} 餘額並開啟滾動推演`,
      `Anchored ${dt} balance — rolling forecast active`,
      `${dt} の実残高でローリング予測を開始しました`,
      `${dt} 잔액 앵커 고정 및 롤링 예측 활성화`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^家庭双成员\s*·\s*含(.+?)养老金$/))) {
    const [, name] = m;
    const tn = translateText(name, lang);
    const out: Quad = [
      `家庭雙成員 · 含${tn}養老金`,
      `Couple Mode · Incl. ${tn} Pension`,
      `世帯2名・${tn}の年金を含む`,
      `2인 가구 · ${tn} 연금 포함`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^账单日\s*(\d+)\s*号\s*·\s*还款日\s*(\d+)\s*号\s*·\s*额度\s*(.+)$/))) {
    const [, s, r, lim] = m;
    const out: Quad = [
      `帳單日 ${s} 號 · 還款日 ${r} 號 · 額度 ${lim}`,
      `Stmt day ${s} · Due day ${r} · Limit ${lim}`,
      `締日${s}日・支払${r}日・枠 ${lim}`,
      `결제일 ${s}일 · 상환일 ${r}일 · 한도 ${lim}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^省息\s*([^·]+?)\s*·\s*少还\s*(\d+)\s*期$/))) {
    const [, saved, mos] = m;
    const out: Quad = [
      `省息 ${saved.trim()} · 少還 ${mos} 期`,
      `Save ${saved.trim()} · ${mos} mo shorter`,
      `利息 ${saved.trim()} 節約・${mos}ヶ月短縮`,
      `이자 ${saved.trim()} 절약 · ${mos}개월 단축`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^月供\s*([^·]+?)\s*·\s*省息\s*(.+)$/))) {
    const [, red, saved] = m;
    const out: Quad = [
      `月供 ${red.trim()} · 省息 ${saved.trim()}`,
      `Payment ${red.trim()} · Save ${saved.trim()}`,
      `月額 ${red.trim()}・利息 ${saved.trim()} 節約`,
      `월납 ${red.trim()} · 이자 ${saved.trim()} 절약`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^伴侣出生日期\s*\((\d+)岁\)$/))) {
    const [, a] = m;
    const out: Quad = [`伴侶出生日期 (${a}歲)`, `Partner Birth Date (Age ${a})`, `配偶者生年月日 (${a}歳)`, `배우자 생년월일 (${a}세)`];
    return out[idx];
  }
  if ((m = trimmed.match(/^可安全离职\s*(\d{2}-\d{2})$/))) {
    const [, ym] = m;
    const out: Quad = [
      `可安全離職 ${ym}`,
      `Safe Quit ${ym}`,
      `退職目安 ${ym}`,
      `안전 퇴사 ${ym}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^刷卡\s*\(([^)]+?)\s*还\)$/))) {
    const [, repay] = m;
    const trRepay = repay === '下月' ? translateText('下月', lang) : repay;
    const out: Quad = [
      `刷卡 (${trRepay} 還)`,
      `Card (due ${trRepay})`,
      `クレカ (${trRepay}払)`,
      `카드 (${trRepay} 상환)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^\+(\d+)\s*节点$/))) {
    const [, n] = m;
    const out: Quad = [`+${n} 節點`, `+${n} more`, `+${n} 節目`, `+${n}개 더`];
    return out[idx];
  }
  if ((m = trimmed.match(/^账本自检\s*·\s*(\d+)\s*项建议$/))) {
    const [, n] = m;
    const out: Quad = [
      `帳本自檢 · ${n} 項建議`,
      `Ledger Audit · ${n} ${Number(n) === 1 ? 'tip' : 'tips'}`,
      `帳簿診断・${n}件の提案`,
      `원장 점검 · ${n}건 제안`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^待还\s*([^·]+?)\s*·\s*月供\s*(.+)$/))) {
    const [, rem, mo] = m;
    const out: Quad = [
      `待還 ${rem.trim()} · 月供 ${mo.trim()}`,
      `Debt ${rem.trim()} · ${mo.trim()}/mo`,
      `残債 ${rem.trim()}・月額 ${mo.trim()}`,
      `잔액 ${rem.trim()} · 월납 ${mo.trim()}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^待还\s*([^\s·]+)$/))) {
    const [, rem] = m;
    const out: Quad = [`待還 ${rem}`, `Debt ${rem}`, `残債 ${rem}`, `잔액 ${rem}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^可省息\s*(.+)$/))) {
    const [, amt] = m;
    const out: Quad = [
      `可省息 ${amt.trim()}`,
      `Save ${amt.trim()} interest`,
      `利息 ${amt.trim()} 節約可`,
      `이자 ${amt.trim()} 절약 가능`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d{4}-\d{2})\s*~\s*(\d{4}-\d{2})\s*·\s*(.+?)\s*·\s*(.+)$/))) {
    const [, s, e, lbl, desc] = m;
    const tl = translateText(lbl.trim(), lang);
    const td = translateText(desc.trim(), lang);
    const out: Quad = [
      `${s} ~ ${e} · ${tl} · ${td}`,
      `${s}–${e} · ${tl} · ${td}`,
      `${s}〜${e}・${tl}・${td}`,
      `${s}~${e} · ${tl} · ${td}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d{4}-\d{2})\s*起$/))) {
    const [, ym] = m;
    const out: Quad = [`${ym} 起`, `From ${ym}`, `${ym}〜`, `${ym}부터`];
    return out[idx];
  }
  if ((m = trimmed.match(/^核心瓶颈：(.+)$/))) {
    const [, b] = m;
    const tb = translateText(b.trim(), lang);
    const out: Quad = [`核心瓶頸：${tb}`, `Bottleneck: ${tb}`, `主要ボトルネック：${tb}`, `핵심 병목: ${tb}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^未来\s*(\d+)\s*个月本金天花板透视（不计涨薪与收益）$/))) {
    const [, n] = m;
    const out: Quad = [
      `未來 ${n} 個月本金天花板透視（不計漲薪與收益）`,
      `Next ${n}-mo principal ceiling (before raises & returns)`,
      `今後 ${n}ヶ月の元本上限内訳（昇給・運用益除く）`,
      `향후 ${n}개월 원금 상한 분석 (임금 상승·수익 제외)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^清债后储蓄率\s*~(\d+)%$/))) {
    const [, pct] = m;
    const out: Quad = [
      `清債後儲蓄率 ~${pct}%`,
      `Post-debt savings rate ~${pct}%`,
      `完済後の貯蓄率 約${pct}%`,
      `부채 상환 후 저축률 ~${pct}%`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^当前收支与投资节奏已足够达标（稳态储蓄率约\s*(\d+)%），保持纪律并守住应急底线即可$/))) {
    const [, pct] = m;
    const out: Quad = [
      `目前收支與投資節奏已足夠達標（穩態儲蓄率約 ${pct}%），保持紀律並守住應急底線即可`,
      `Current pace already meets your goal (~${pct}% steady savings rate) — stay disciplined and guard your reserve.`,
      `現在のペースで達成見込み（定常貯蓄率 約${pct}%）。規律と予備費を維持しましょう。`,
      `현재 페이스로 달성 가능합니다 (안정 저축률 약 ${pct}%). 규율과 비상금만 지켜주세요.`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^你的节流已接近极限（清债后储蓄率约\s*(\d+)%），单靠省钱或定投比例已触顶——破局主力杠杆是提升收入（跳槽\/涨薪\/副业），或放宽达成岁数$/))) {
    const [, pct] = m;
    const out: Quad = [
      `你的節流已接近極限（清債後儲蓄率約 ${pct}%），單靠省錢或定投比例已觸頂——破局主力槓桿是提升收入（跳槽/漲薪/副業），或放寬達成歲數`,
      `You are already saving ~${pct}% post-debt — cutting expenses or raising DCA alone hits a math ceiling. Your main lever is raising income (job hop / raise / side income) or extending the target age.`,
      `完済後の貯蓄率が既に約${pct}%と節約は限界に近く、積立比率調整だけでは上限に達します。突破口は収入アップ（転職・昇給・副業）または目標年齢の調整です。`,
      `부채 상환 후 저축률이 이미 약 ${pct}%로 절약은 한계에 가깝습니다. 주력 돌파구는 소득 증대(이직/연봉 인상/부업) 또는 목표 연령 조정입니다.`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^当前稳态储蓄率约\s*(\d+)%，建议同步优化非刚性开支、提高定投比例并结合涨薪加速冲线$/))) {
    const [, pct] = m;
    const out: Quad = [
      `目前穩態儲蓄率約 ${pct}%，建議同步優化非剛性開支、提高定投比例並結合漲薪加速衝線`,
      `Steady savings rate is ~${pct}% — combine trimming discretionary spend, higher DCA, and raises to close the gap.`,
      `定常貯蓄率は約${pct}%です。裁量支出の見直し・積立比率アップ・昇給の併用を推奨します。`,
      `안정 저축률이 약 ${pct}%입니다. 선택 지출 절감, 적립 확대, 소득 증대를 병행하세요.`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^单靠调定投比例尚有缺口（稳态储蓄率\s*(\d+)%），建议结合下方「涨薪 \+ 均衡定投」组合方案同步推进$/))) {
    const [, pct] = m;
    const out: Quad = [
      `單靠調定投比例尚有缺口（穩態儲蓄率 ${pct}%），建議結合下方「漲薪 + 均衡定投」組合方案同步推進`,
      `Adjusting DCA alone leaves a gap (~${pct}% savings rate) — pair a raise with balanced DCA below to cross the line.`,
      `積立比率調整のみでは不足（貯蓄率 約${pct}%）。下の「昇給＋バランス積立」コンボ案の併用を推奨します。`,
      `적립 비율 조정만으로는 부족합니다 (저축률 약 ${pct}%). 아래 '임금 인상 + 균형 적립' 조합을 함께 적용해 보세요.`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d{4}-\d{2})\s*起月薪\s*→\s*(.+)$/))) {
    const [, ym, amt] = m;
    const out: Quad = [
      `${ym} 起月薪 → ${amt}`,
      `${ym}+ Salary → ${amt}/mo`,
      `${ym}〜 月給 → ${amt}`,
      `${ym}부터 월급 → ${amt}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^涨薪\s*\+(\d+)%\s*·\s*结余\s*(\d+)%\s*投\s*([\d.]+)%\s*均衡$/))) {
    const [, r, p, apr] = m;
    const out: Quad = [
      `漲薪 +${r}% · 結餘 ${p}% 投 ${apr}% 均衡`,
      `+${r}% raise · ${p}% surplus @ ${apr}% APR`,
      `昇給 +${r}%・余剰 ${p}% を年${apr}%運用`,
      `+${r}% 인상 · 잉여 ${p}% 연 ${apr}% 운용`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^届时预计\s*([^·]+?)(?:\s*·\s*可达标)?$/))) {
    const [, nw] = m;
    const hit = trimmed.includes('可达标');
    const out: Quad = [
      `屆時預計 ${nw.trim()}${hit ? ' · 可達標' : ''}`,
      `Est. ${nw.trim()}${hit ? ' · Hits goal' : ''}`,
      `予測 ${nw.trim()}${hit ? '・達成可' : ''}`,
      `예상 ${nw.trim()}${hit ? ' · 달성 가능' : ''}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d{4}-\d{2})\s*起每年涨薪\s*\+([\d.]+)%$/))) {
    const [, ym, r] = m;
    const out: Quad = [
      `${ym} 起每年漲薪 +${r}%`,
      `${ym}+ Annual raise +${r}%/yr`,
      `${ym}〜 毎年 +${r}% 昇給`,
      `${ym}부터 매년 +${r}% 인상`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^或副业\s*\+([^/]+)\/月\s*·\s*维持\s*([\d.]+)%\s*稳健$/))) {
    const [, amt, apr] = m;
    const out: Quad = [
      `或副業 +${amt}/月 · 維持 ${apr}% 穩健`,
      `Or +${amt}/mo side income @ ${apr}% steady`,
      `または副業 +${amt}/月・年${apr}%堅実`,
      `또는 부업 +${amt}/월 · 연 ${apr}% 안정`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)岁\s*\((\d{4}-\d{2})\)\s*自然达标$/))) {
    const [, age, ym] = m;
    const out: Quad = [
      `${age}歲 (${ym}) 自然達標`,
      `Age ${age} (${ym}) naturally`,
      `${age}歳 (${ym}) に自然達成`,
      `${age}세 (${ym}) 자연 달성`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d{4}-\d{2})\s*自然达标$/))) {
    const [, ym] = m;
    const out: Quad = [`${ym} 自然達標`, `Hits naturally in ${ym}`, `${ym} に自然達成`, `${ym} 자연 달성`];
    return out[idx];
  }
  if ((m = trimmed.match(/^不涨薪维持现状\s*·\s*仅比原目标晚\s*(.+)$/))) {
    const [, dur] = m;
    const trDur = dur
      .replace(/(\d+)年(\d+)个月/, (_, y, mo) => (lang === 'en-US' ? `${y}y ${mo}m` : lang === 'ja-JP' ? `${y}年${mo}ヶ月` : lang === 'ko-KR' ? `${y}년 ${mo}개월` : `${y}年${mo}個月`))
      .replace(/(\d+)年$/, (_, y) => (lang === 'en-US' ? `${y}y` : lang === 'ko-KR' ? `${y}년` : `${y}年`))
      .replace(/(\d+)个月$/, (_, mo) => (lang === 'en-US' ? `${mo}m` : lang === 'ja-JP' ? `${mo}ヶ月` : lang === 'ko-KR' ? `${mo}개월` : `${mo}個月`));
    const out: Quad = [
      `不漲薪維持現狀 · 僅比原目標晚 ${trDur}`,
      `No raise needed · only ${trDur} later`,
      `昇給なしで維持・目標より ${trDur} 後`,
      `임금 동결 유지 · 목표보다 ${trDur} 여유`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^目标改钉为\s*(\d+)岁$/))) {
    const [, age] = m;
    const out: Quad = [`目標改釘為 ${age}歲`, `Repin Goal to Age ${age}`, `目標を ${age}歳 に変更`, `목표를 ${age}세로 변경`];
    return out[idx];
  }
  if ((m = trimmed.match(/^目标改钉为\s*(\d{4}-\d{2})$/))) {
    const [, ym] = m;
    const out: Quad = [`目標改釘為 ${ym}`, `Repin Goal to ${ym}`, `目標を ${ym} に変更`, `목표를 ${ym}로 변경`];
    return out[idx];
  }
  if ((m = trimmed.match(/^第\s*(\d+)\s*月\s*\((\d{4}-\d{2})\s*·\s*(\d+)岁\)$/))) {
    const [, p, ym, age] = m;
    const out: Quad = [
      `第 ${p} 月 (${ym} · ${age}歲)`,
      `M${p} (${ym} · Age ${age})`,
      `${p}ヶ月目 (${ym}・${age}歳)`,
      `${p}개월 (${ym} · ${age}세)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^过渡期\s*\(([^)·]+)\s*·\s*(\d+)岁\)$/))) {
    const [, span, age] = m;
    const out: Quad = [
      `過渡期 (${span.trim()} · ${age}歲)`,
      `Pre-Period (${span.trim()} · Age ${age})`,
      `移行期 (${span.trim()}・${age}歳)`,
      `전환기 (${span.trim()} · ${age}세)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d{4}-\d{2}|\d{2}-\d{2}|\d{2}-\d{2}[–-]\d{2}-\d{2})\s*·\s*(\d+)岁$/))) {
    const [, dt, age] = m;
    const out: Quad = [
      `${dt} · ${age}歲`,
      `${dt} · Age ${age}`,
      `${dt}・${age}歳`,
      `${dt} · ${age}세`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^([\d-]+)\s*~\s*([\d-]+)\s*·\s*(\d+)岁\s*·\s*共\s*(\d+)\s*笔流水$/))) {
    const [, s, e, age, n] = m;
    const out: Quad = [
      `${s} ~ ${e} · ${age}歲 · 共 ${n} 筆流水`,
      `${s} ~ ${e} · Age ${age} · ${n} events`,
      `${s} ~ ${e}・${age}歳・計 ${n} 件`,
      `${s} ~ ${e} · ${age}세 · 총 ${n}건`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d{2}-\d{2})起享\s*([^/]+)\/月池$/))) {
    const [, dt, amt] = m;
    const out: Quad = [
      `${dt}起享 ${amt}/月池`,
      `${amt}/mo pool from ${dt}`,
      `${dt}から月${amt}枠`,
      `${dt}부터 월 ${amt} 예산`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^已超支\s*([^·]+)\s*·\s*已扣减余额$/))) {
    const [, amt] = m;
    const out: Quad = [
      `已超支 ${amt.trim()} · 已扣減餘額`,
      `Over by ${amt.trim()} · Deducted from cash`,
      `${amt.trim()} 超過・残高に反映済`,
      `${amt.trim()} 초과 · 잔액 차감됨`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^已记「(.+)」\s*·\s*预算内，可用余额不变$/))) {
    const [, tag] = m;
    const trTag = translateText(tag, lang);
    const out: Quad = [
      `已記「${trTag}」· 預算內，可用餘額不變`,
      `Logged "${trTag}" · Within budget, cash unchanged`,
      `「${trTag}」を記録・予算内のため残高変動なし`,
      `'${trTag}' 기록 · 예산 내 지출로 잔액 변동 없음`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^已记「(.+)」\s*·\s*过渡期直扣现金\s*(-.+)$/))) {
    const [, tag, amt] = m;
    const trTag = translateText(tag, lang);
    const out: Quad = [
      `已記「${trTag}」· 過渡期直扣現金 ${amt}`,
      `Logged "${trTag}" · Pre-period direct cash ${amt}`,
      `「${trTag}」を記録・移行期現金から直接 ${amt}`,
      `'${trTag}' 기록 · 전환기 현금 직접 차감 ${amt}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^已记「(.+)」\s*·\s*超预算扣减余额\s*(-.+)$/))) {
    const [, tag, amt] = m;
    const trTag = translateText(tag, lang);
    const out: Quad = [
      `已記「${trTag}」· 超預算扣減餘額 ${amt}`,
      `Logged "${trTag}" · Over budget, cash ${amt}`,
      `「${trTag}」を記録・予算超過分 ${amt} を残高控除`,
      `'${trTag}' 기록 · 예산 초과분 ${amt} 잔액 차감`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^已记刷卡「(.+)」\s*·\s*超预算\s*(.+?)\s*下月还卡$/))) {
    const [, tag, amt] = m;
    const trTag = translateText(tag, lang);
    const out: Quad = [
      `已記刷卡「${trTag}」· 超預算 ${amt} 下月還卡`,
      `Card "${trTag}" · ${amt} overspend billed next month`,
      `カード「${trTag}」・超過 ${amt} は翌月引落`,
      `카드 '${trTag}' · 초과 ${amt} 익월 결제`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^可安全离职\s*([\d-]+)\s*\((\d+)月\)$/))) {
    const [, ym, mo] = m;
    const out: Quad = [
      `可安全離職 ${ym} (${mo}月)`,
      `Safe Quit ${ym} (M${mo})`,
      `安全退職 ${ym} (${mo}ヶ月目)`,
      `안전 퇴사 ${ym} (${mo}개월)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^现在即可安全离职\s*·\s*扛住\s*(\d+)\s*个月空窗[（(]最低仍余\s*([^）)]+)[）)]$/))) {
    const [, mo, min] = m;
    const out: Quad = [
      `現在即可安全離職 · 扛住 ${mo} 個月空窗（最低仍餘 ${min}）`,
      `Resign-ready now · Survives ${mo}-mo gap (min ${min} left)`,
      `今すぐ安全退職可・${mo}ヶ月無職でも最低 ${min} 残存`,
      `지금 안전 퇴사 가능 · ${mo}개월 공백 버팀 (최저 ${min} 잔여)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^最早安全离职窗口：(\d{4}-\d{2})(?:\s*\((\d+)岁\))?\s*·\s*第\s*(\d+)\s*月$/))) {
    const [, ym, age, mo] = m;
    const out: Quad = [
      `最早安全離職窗口：${ym}${age ? ` (${age}歲)` : ''} · 第 ${mo} 月`,
      `Earliest safe quit: ${ym}${age ? ` (Age ${age})` : ''} · M${mo}`,
      `最短安全退職：${ym}${age ? ` (${age}歳)` : ''}・${mo}ヶ月目`,
      `최단 안전 퇴사: ${ym}${age ? ` (${age}세)` : ''} · ${mo}개월`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^未来扫描期内暂无法仅靠现金扛住\s*(\d+)\s*个月空窗$/))) {
    const [, mo] = m;
    const out: Quad = [
      `未來掃描期內暫無法僅靠現金扛住 ${mo} 個月空窗`,
      `Cash alone cannot cover a ${mo}-mo gap within scan horizon yet`,
      `対象期間内では現金のみで ${mo}ヶ月無職を賄えません`,
      `탐색 기간 내 현금만으로 ${mo}개월 공백을 버티기 어렵습니다`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^当月手头现金可覆盖连续\s*(\d+)\s*个月无薪开销且全程不断流$/))) {
    const [, mo] = m;
    const out: Quad = [
      `當月手頭現金可覆蓋連續 ${mo} 個月無薪開銷且全程不斷流`,
      `Current cash covers ${mo} consecutive unpaid months without running dry`,
      `手元資金で連続 ${mo}ヶ月分の無収入支出をショートなしで賄えます`,
      `현재 현금으로 ${mo}개월 무급 지출을 자금 공백 없이 버틸 수 있습니다`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^若立刻离职还差\s*([^\s]+)\s*缓冲；到\s*(\d{4}-\d{2})\s*手头将有\s*([^，]+)，全程不断流$/))) {
    const [, gap, ym, cash] = m;
    const out: Quad = [
      `若立刻離職還差 ${gap} 緩衝；到 ${ym} 手頭將有 ${cash}，全程不斷流`,
      `Short ${gap} if quitting today; by ${ym} you hold ${cash} and stay fully solvent`,
      `今日退職だと ${gap} 不足・${ym} には ${cash} 保有で全期間ショートなし`,
      `오늘 퇴사 시 ${gap} 부족 · ${ym}에는 ${cash} 보유로 전 기간 흑자 유지`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^若今日离职空窗\s*(\d+)\s*个月，现金缺口约\s*([^，]+)，可勾选 N\+1 赔偿或降低开支$/))) {
    const [, mo, gap] = m;
    const out: Quad = [
      `若今日離職空窗 ${mo} 個月，現金缺口約 ${gap}，可勾選 N+1 賠償或降低開支`,
      `Quitting today for ${mo} mo leaves a ~${gap} gap — try adding N+1 severance or trimming spend`,
      `今日退職し ${mo}ヶ月空けると約 ${gap} 不足・N+1補償や支出削減を試してください`,
      `오늘 퇴사해 ${mo}개월 공백 시 약 ${gap} 부족 · N+1 보상이나 지출 절감을 반영해 보세요`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d{4}-\d{2})\s*起月薪\s*→\s*([^·]+)\s*·\s*最紧日\s*([^·]+)\s*·\s*期末净资产\s*(.+)$/))) {
    const [, ym, amt, dMin, dNw] = m;
    const out: Quad = [
      `${ym} 起月薪 → ${amt.trim()} · 最緊日 ${dMin.trim()} · 期末淨資產 ${dNw.trim()}`,
      `From ${ym}: ${amt.trim()}/mo · Tightest ${dMin.trim()} · Ending NW ${dNw.trim()}`,
      `${ym}〜 月給 ${amt.trim()}・最逼迫 ${dMin.trim()}・期末純資産 ${dNw.trim()}`,
      `${ym}부터 월급 ${amt.trim()} · 최저일 ${dMin.trim()} · 기말 순자산 ${dNw.trim()}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^预警：此变动将导致\s*([\d-]+)\s*首次出现资金断层$/))) {
    const [, dt] = m;
    const out: Quad = [
      `預警：此變動將導致 ${dt} 首次出現資金斷層`,
      `Alert: This shift triggers a cash gap on ${dt}`,
      `警戒：この変動により ${dt} に資金ショートが発生します`,
      `경고: 이 변동으로 ${dt}에 최초 자금 공백이 발생합니다`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d{4}-\d{2})\s*起\s*·\s*(.+?)\s*·\s*月入\s*→\s*(.+)$/))) {
    const [, ym, lbl, amt] = m;
    const trLbl = translateText(lbl.trim(), lang);
    const out: Quad = [
      `${ym} 起 · ${trLbl} · 月入 → ${amt.trim()}`,
      `From ${ym} · ${trLbl} · → ${amt.trim()}/mo`,
      `${ym}〜・${trLbl}・月 ${amt.trim()}`,
      `${ym}부터 · ${trLbl} · 월 ${amt.trim()}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d{4}-\d{2})\s*起\s*·\s*(.+?)\s*·\s*([+-]?[\d.]+%\/(?:年|月))$/))) {
    const [, ym, lbl, rate] = m;
    const trLbl = translateText(lbl.trim(), lang);
    const trRate = rate.replace('/年', lang === 'en-US' ? '/yr' : lang === 'ko-KR' ? '/년' : '/年').replace('/月', lang === 'en-US' ? '/mo' : lang === 'ko-KR' ? '/월' : '/月');
    const out: Quad = [
      `${ym} 起 · ${trLbl} · ${trRate}`,
      `From ${ym} · ${trLbl} · ${trRate}`,
      `${ym}〜・${trLbl}・${trRate}`,
      `${ym}부터 · ${trLbl} · ${trRate}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^(★\s*)?目标\s*(\d+)岁\s*(.+)$/))) {
    const [, star, age, amt] = m;
    const s = star ? '★ ' : '';
    const out: Quad = [
      `${s}目標 ${age}歲 ${amt.trim()}`,
      `${s}Goal Age ${age} ${amt.trim()}`,
      `${s}目標 ${age}歳 ${amt.trim()}`,
      `${s}목표 ${age}세 ${amt.trim()}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^(★\s*)?目标\s*(\d{4}-\d{2})\s*(.+)$/))) {
    const [, star, ym, amt] = m;
    const s = star ? '★ ' : '';
    const out: Quad = [
      `${s}目標 ${ym} ${amt.trim()}`,
      `${s}Goal ${ym} ${amt.trim()}`,
      `${s}目標 ${ym} ${amt.trim()}`,
      `${s}목표 ${ym} ${amt.trim()}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^对应\s*(\d{4}-\d{2})[（(]第\s*(\d+)\s*月[）)]$/))) {
    const [, ym, mo] = m;
    const out: Quad = [
      `對應 ${ym}（第 ${mo} 月）`,
      `Maps to ${ym} (M${mo})`,
      `${ym}（${mo}ヶ月目）`,
      `${ym} (${mo}개월)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^按当前账本节奏，(\d+)岁\s*可顺利达标$/))) {
    const [, age] = m;
    const out: Quad = [
      `按目前帳本節奏，${age}歲 可順利達標`,
      `On track to hit target by Age ${age}`,
      `現ペースで ${age}歳 までに達成見込み`,
      `현재 페이스로 ${age}세 달성 가능`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^按当前账本节奏，(\d{4}-\d{2})\s*可顺利达标$/))) {
    const [, ym] = m;
    const out: Quad = [
      `按目前帳本節奏，${ym} 可順利達標`,
      `On track to hit target by ${ym}`,
      `現ペースで ${ym} までに達成見込み`,
      `현재 페이스로 ${ym} 달성 가능`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^当前节奏距目标尚有缺口\s*(.+)$/))) {
    const [, gap] = m;
    const out: Quad = [
      `目前節奏距目標尚有缺口 ${gap}`,
      `Current pace is ${gap} short of goal`,
      `現ペースでは目標まで ${gap} 不足`,
      `현재 페이스 기준 목표까지 ${gap} 부족`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^延展推演至\s*(\d{4}-\d{2})$/))) {
    const [, ym] = m;
    const out: Quad = [`延展推演至 ${ym}`, `Extend to ${ym}`, `${ym}まで延長`, `${ym}까지 연장`];
    return out[idx];
  }
  if ((m = trimmed.match(/^预计届时净资产\s*([^·]+)\s*·\s*(顺利达标|已达安全定投上限)$/))) {
    const [, nw, st] = m;
    const hit = st === '顺利达标';
    const out: Quad = [
      `預計屆時淨資產 ${nw.trim()} · ${hit ? '順利達標' : '已達安全定投上限'}`,
      `Est. Net Worth ${nw.trim()} · ${hit ? 'Hits goal' : 'Max safe DCA cap'}`,
      `予測純資産 ${nw.trim()}・${hit ? '達成可' : '安全積立上限'}`,
      `예상 순자산 ${nw.trim()} · ${hit ? '목표 달성' : '안전 적립 한도'}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d{4}-\d{2})\s*起按月余自动投\s*·\s*届时预计\s*(.+)$/))) {
    const [, ym, nw] = m;
    const out: Quad = [
      `${ym} 起按月餘自動投 · 屆時預計 ${nw}`,
      `Auto-invest surplus from ${ym} · Est. ${nw}`,
      `${ym}から余剰自動積立・予測 ${nw}`,
      `${ym}부터 잉여 자동 투자 · 예상 ${nw}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^设为结余\s*(\d+)%\s*定投$/))) {
    const [, pct] = m;
    const out: Quad = [`設為結餘 ${pct}% 定投`, `Set ${pct}% Surplus DCA`, `余剰 ${pct}% 積立に設定`, `잉여 ${pct}% 투자 적용`];
    return out[idx];
  }
  if ((m = trimmed.match(/^当前基准\s*([\d.]+)%\s*·\s*200\s*次市场波动达成胜率约\s*(\d+)%$/))) {
    const [, base, win] = m;
    const out: Quad = [
      `目前基準 ${base}% · 200 次市場波動達成勝率約 ${win}%`,
      `Current ${base}% · ~${win}% odds across 200 market paths`,
      `現基準 ${base}%・200回市場変動での達成確率 約${win}%`,
      `현재 ${base}% · 200회 시장 변동 달성 승률 약 ${win}%`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^当前基准\s*([\d.]+)%\s*·\s*单靠收益率难度过高，建议结合加仓或涨薪$/))) {
    const [, base] = m;
    const out: Quad = [
      `目前基準 ${base}% · 單靠收益率難度過高，建議結合加倉或漲薪`,
      `Current ${base}% · Chasing yield alone is unrealistic — pair with higher savings`,
      `現基準 ${base}%・利回り単独は非現実的、積立増額や昇給併用を推奨`,
      `현재 ${base}% · 수익률만으로는 무리이므로 적립 증액·소득 증대 병행 권장`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^采用\s*([\d.]+)%\s*预期年化$/))) {
    const [, r] = m;
    const out: Quad = [`採用 ${r}% 預期年化`, `Apply ${r}% APR`, `期待年率 ${r}% を適用`, `연 ${r}% 수익률 적용`];
    return out[idx];
  }
  if ((m = trimmed.match(/^维持\s*([\d.]+)%\s*稳健$/))) {
    const [, r] = m;
    const out: Quad = [`維持 ${r}% 穩健`, `Keep ${r}% Steady`, `${r}% 堅実維持`, `${r}% 안정 유지`];
    return out[idx];
  }
  if ((m = trimmed.match(/^等效每年涨薪\s*\+([\d.]+)%，或通过控支\/副业补齐缺口$/))) {
    const [, r] = m;
    const out: Quad = [
      `等效每年漲薪 +${r}%，或透過控支/副業補齊缺口`,
      `Equivalent to +${r}%/yr raise, or trim spend / add side income`,
      `毎年 +${r}% の昇給相当、または支出見直し・副業で補填`,
      `매년 +${r}% 연봉 인상 상당, 또는 지출 절감·부업으로 보완`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^([^\s()]+)\s*\((\d{4}-\d{2})(?:–(\d{4}-\d{2})|\s*起)\)$/))) {
    const [, lbl, s, e] = m;
    const trLbl = translateText(lbl, lang);
    const span = e ? `${s}–${e}` : lang === 'en-US' ? `${s}+` : lang === 'ko-KR' ? `${s}부터` : `${s} 起`;
    const out: Quad = [`${trLbl} (${span})`, `${trLbl} (${span})`, `${trLbl} (${span})`, `${trLbl} (${span})`];
    return out[idx];
  }
  if ((m = trimmed.match(/^叠加规划组后\s*([\d-]*)\s*将出现资金断层[（(]缺口\s*-([^）)]+)[）)]，可点上方规划组先排除排查$/))) {
    const [, dt, gap] = m;
    const d = dt.trim();
    const out: Quad = [
      `疊加規劃組後 ${d} 將出現資金斷層（缺口 -${gap}），可點上方規劃組先排除排查`,
      `Included plan groups cause a cash gap${d ? ` on ${d}` : ''} (-${gap}) — click a group above to exclude`,
      `計画グループ重畳により${d ? ` ${d} に` : ''}資金ショート（-${gap}）発生・上のタグで除外できます`,
      `계획 그룹 중첩 시${d ? ` ${d}에` : ''} 자금 공백(-${gap}) 발생 · 위 그룹을 눌러 제외해 보세요`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^叠加规划组后\s*([\d-]*)\s*现金跌破月生存斩杀线[（(]([^）)]+)[）)]，可点上方规划组对比基础底盘$/))) {
    const [, dt, floor] = m;
    const d = dt.trim();
    const out: Quad = [
      `疊加規劃組後 ${d} 現金跌破月生存斬殺線（${floor}），可點上方規劃組對比基礎底盤`,
      `Included plan groups drop cash below survival Kill-Line (${floor})${d ? ` on ${d}` : ''} — click a group above to compare baseline`,
      `計画グループ重畳により${d ? ` ${d} に` : ''}月間生存ライン（${floor}）割れ・上のタグで基礎推移と比較可能`,
      `계획 그룹 중첩 시${d ? ` ${d}에` : ''} 현금이 월 생존 킬라인(${floor}) 미만으로 하락 · 위 그룹으로 비교하세요`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^叠加影响：最紧日\s*([^·]+)\s*·\s*净资产\s*(.+)$/))) {
    const [, dMin, dNw] = m;
    const out: Quad = [
      `疊加影響：最緊日 ${dMin.trim()} · 淨資產 ${dNw.trim()}`,
      `Overlay impact: Tightest ${dMin.trim()} · Net Worth ${dNw.trim()}`,
      `重畳影響：最逼迫 ${dMin.trim()}・純資産 ${dNw.trim()}`,
      `중첩 영향: 최저일 ${dMin.trim()} · 순자산 ${dNw.trim()}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^前(\d+)年$/))) {
    const [, n] = m;
    const out: Quad = [`前${n}年`, `First ${n}y`, `最初の${n}年`, `첫 ${n}년`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(.+?)[（(]月余\s*([\d.]+)%\s*投入[）)]$/))) {
    const [, base, pct] = m;
    const b = translateText(base.trim(), lang);
    const out: Quad = [
      `${b}（月餘 ${pct}% 投入）`,
      `${b} (${pct}% Surplus)`,
      `${b}（月余剰 ${pct}%）`,
      `${b} (월 잉여 ${pct}%)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^(.+?)[（(]超备用金\s*([\d.]+)%\s*归集[）)]$/))) {
    const [, base, pct] = m;
    const b = translateText(base.trim(), lang);
    const out: Quad = [
      `${b}（超備用金 ${pct}% 歸集）`,
      `${b} (${pct}% Sweep)`,
      `${b}（超過 ${pct}% スイープ）`,
      `${b} (초과 ${pct}% 이체)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^当月净结余\s*([^×]+)\s*×\s*([\d.]+)%(?:\s*·\s*备用金保底缩减)?$/))) {
    const [, base, pct] = m;
    const trimmedGuard = trimmed.includes('备用金保底缩减');
    const out: Quad = [
      `當月淨結餘 ${base.trim()} × ${pct}%${trimmedGuard ? ' · 備用金保底縮減' : ''}`,
      `Net surplus ${base.trim()} × ${pct}%${trimmedGuard ? ' · trimmed for reserve' : ''}`,
      `当月純余剰 ${base.trim()} × ${pct}%${trimmedGuard ? '・予備費保護減額' : ''}`,
      `당월 순잉여 ${base.trim()} × ${pct}%${trimmedGuard ? ' · 비상금 보호 축소' : ''}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^超备用金闲钱\s*([^×]+)\s*×\s*([\d.]+)%$/))) {
    const [, base, pct] = m;
    const out: Quad = [
      `超備用金閒錢 ${base.trim()} × ${pct}%`,
      `Excess above reserve ${base.trim()} × ${pct}%`,
      `予備費超過現金 ${base.trim()} × ${pct}%`,
      `비상금 초과 현금 ${base.trim()} × ${pct}%`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^月末按净结余\s*([\d.]+)%\s*投入$/))) {
    const [, pct] = m;
    const out: Quad = [
      `月末按淨結餘 ${pct}% 投入`,
      `Month-end ${pct}% of net surplus`,
      `月末純余剰の ${pct}% を積立`,
      `월말 순잉여 ${pct}% 투자`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^月末按超备用金\s*([\d.]+)%\s*归集$/))) {
    const [, pct] = m;
    const out: Quad = [
      `月末按超備用金 ${pct}% 歸集`,
      `Month-end ${pct}% excess sweep`,
      `月末予備費超過の ${pct}% を帰集`,
      `월말 비상금 초과 ${pct}% 이체`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^月余\s*([\d.]+)%$/))) {
    const [, pct] = m;
    const out: Quad = [`月餘 ${pct}%`, `${pct}% Surplus`, `月余剰 ${pct}%`, `월 잉여 ${pct}%`];
    return out[idx];
  }
  if ((m = trimmed.match(/^超备\s*([\d.]+)%$/))) {
    const [, pct] = m;
    const out: Quad = [`超備 ${pct}%`, `${pct}% Sweep`, `超過 ${pct}%`, `초과 ${pct}%`];
    return out[idx];
  }
  if ((m = trimmed.match(/^超备用金\s*([\d.]+)%$/))) {
    const [, pct] = m;
    const out: Quad = [`超備用金 ${pct}%`, `${pct}% Excess`, `超過 ${pct}%`, `비상금 초과 ${pct}%`];
    return out[idx];
  }
  if ((m = trimmed.match(/^月均\s+([^\u4e00-\u9fff]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`月均 ${amt}`, `Avg ${amt}/mo`, `月平均 ${amt}`, `월평균 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^上限\s+([^\u4e00-\u9fff]+)$/))) {
    const [, amt] = m;
    const out: Quad = [`上限 ${amt}`, `Cap ${amt}`, `上限 ${amt}`, `상한 ${amt}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^同口径多笔比例合计\s*(\d+)%，月末将按比例自动封顶至\s*100%$/))) {
    const [, sum] = m;
    const out: Quad = [
      `同口徑多筆比例合計 ${sum}%，月末將按比例自動封頂至 100%`,
      `Combined total is ${sum}% — month-end allocations will scale proportionally to 100%`,
      `同方式の合計が ${sum}% のため、月末に自動で合計 100% へ按分調整されます`,
      `동일 방식 합계가 ${sum}%이므로 월말에 비례하여 100%로 자동 조정됩니다`,
    ];
    return out[idx];
  }

  if ((m = trimmed.match(/^通胀折现\s*\(-([\d.]+)%\)$/))) {
    const [, rate] = m;
    const out: Quad = [
      `通膨折現 (-${rate}%)`,
      `Inflation (-${rate}%/yr)`,
      `インフレ割引 (-${rate}%)`,
      `물가 할인 (-${rate}%)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^账本自检\s*·\s*发现\s*(\d+)\s*项优化建议$/))) {
    const [, n] = m;
    const out: Quad = [
      `帳本自檢 · 發現 ${n} 項優化建議`,
      `Ledger Audit · ${n} suggestion(s)`,
      `帳簿チェック・${n}件の改善提案`,
      `장부 자가진단 · ${n}개 개선 제안`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)分$/))) {
    const [, s] = m;
    const out: Quad = [`${s}分`, `${s} pts`, `${s}点`, `${s}점`];
    return out[idx];
  }
  if ((m = trimmed.match(/^检测到「(.+)」录为收入，而起算现金为\s*¥0$/))) {
    const [, name] = m;
    const b = translateText(name, lang);
    const out: Quad = [
      `檢測到「${b}」錄為收入，而起算現金為 ¥0`,
      `"${b}" is logged as income while starting cash is 0`,
      `開始残高が0のまま「${b}」が収入として登録されています`,
      `시작 현금이 0원인데 "${b}" 항목이 수입으로 기록되어 있습니다`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^建议把\s*([^\s]+)\s*合并到顶部「起算现金」基准中，避免核对余额和统计收入时混淆$/))) {
    const [, amt] = m;
    const out: Quad = [
      `建議把 ${amt} 合併到頂部「起算現金」基準中，避免核對餘額和統計收入時混淆`,
      `Merge ${amt} into Starting Cash so balance checks and income stats stay accurate`,
      `${amt} を開始残高へ統合すると残高照合や収入集計が正確になります`,
      `잔액 대조와 수입 통계 혼동을 막기 위해 ${amt}을(를) 시작 현금에 병합하세요`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^按你当前每月基本生存开支（房租\+生活费）测算，建议至少锁定\s*([^\s]+)\s*作为预警底线$/))) {
    const [, amt] = m;
    const out: Quad = [
      `按你目前每月基本生存開支（房租+生活費）測算，建議至少鎖定 ${amt} 作為預警底線`,
      `Based on your monthly survival cost (rent + living), lock at least ${amt} as your safety floor`,
      `毎月の基本生存支出から、最低 ${amt} を予備費ラインに設定することを推奨します`,
      `월 기본 생존비(월세+생활비) 기준 최소 ${amt}을(를) 비상금 선으로 권장합니다`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^一键设为\s*(.+)$/))) {
    const [, amt] = m;
    const out: Quad = [`一鍵設為 ${amt}`, `Set to ${amt}`, `${amt}に設定`, `${amt} 설정`];
    return out[idx];
  }
  if ((m = trimmed.match(/^过渡期（(\d+)\s*天）尚未预留日常花销$/))) {
    const [, d] = m;
    const out: Quad = [
      `過渡期（${d} 天）尚未預留日常花銷`,
      `No daily spending budgeted for the ${d}-day pre-period`,
      `移行期（${d}日間）の日常支出が未設定です`,
      `전환기(${d}일) 일상 지출 예산이 비어 있습니다`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^发薪前这\s*(\d+)\s*天的零散吃饭通勤若未预留，每记一笔日常消费都会直接压低起算余额$/))) {
    const [, d] = m;
    const out: Quad = [
      `發薪前這 ${d} 天的零散吃飯通勤若未預留，每記一筆日常消費都會直接壓低起算餘額`,
      `Without a ${d}-day pre-payday allowance, every daily expense logged deducts directly from starting cash`,
      `給料日前 ${d}日間の生活費を未設定だと、日常記録のたびに開始残高が減ります`,
      `급여 전 ${d}일 생활비를 미설정하면 일상 지출 기록마다 시작 현금이 바로 차감됩니다`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^预留\s*(.+)$/))) {
    const [, amt] = m;
    const out: Quad = [`預留 ${amt}`, `Budget ${amt}`, `${amt}を計上`, `${amt} 반영`];
    return out[idx];
  }
  if ((m = trimmed.match(/^高息负债「(.+)」\(([\d.]+)%\)\s*可提前结清省息$/))) {
    const [, name, apr] = m;
    const b = translateText(name, lang);
    const out: Quad = [
      `高息負債「${b}」(${apr}%) 可提前結清省息`,
      `High-APR loan "${b}" (${apr}%) can be paid off early to save interest`,
      `高金利ローン「${b}」(${apr}%) は繰上完済で利息節約可能`,
      `고금리 대출 "${b}" (${apr}%) 조기 상환으로 이자 절감 가능`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^最早可在\s*([\d-]+)\s*一次性结清（需付\s*([^）]+)），预计省息\s*([^\s]+)\s*且不破底线$/))) {
    const [, ym, pay, save] = m;
    const out: Quad = [
      `最早可在 ${ym} 一次性結清（需付 ${pay}），預計省息 ${save} 且不破底線`,
      `Earliest safe payoff in ${ym} (${pay} needed), saving ~${save} interest without dipping reserve`,
      `最短 ${ym} に一括完済可能（必要額 ${pay}・約 ${save} の利息節約・予備費維持）`,
      `최단 ${ym} 일시 상환 가능 (필요액 ${pay}, 약 ${save} 이자 절감 · 비상금 유지)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^设为\s*([\d-]+)\s*(?:提前)?结清$/))) {
    const [, ym] = m;
    const out: Quad = [`設為 ${ym} 結清`, `Set payoff ${ym}`, `${ym}完済に設定`, `${ym} 상환 설정`];
    return out[idx];
  }
  if ((m = trimmed.match(/^已计划于\s*([\d-]+)\s*提前结清$/))) {
    const [, ym] = m;
    const out: Quad = [
      `已計畫於 ${ym} 提前結清`,
      `Scheduled for early payoff in ${ym}`,
      `${ym} に繰上完済を設定済`,
      `${ym} 조기 상환 예정됨`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^已推演\s*(\d+)\s*年，建议补充出生日期$/))) {
    const [, yrs] = m;
    const out: Quad = [
      `已推演 ${yrs} 年，建議補充出生日期`,
      `${yrs}-year horizon active — add your birth date`,
      `${yrs}年予測中・生年月日の登録を推奨`,
      `${yrs}년 예측 중 · 생년월일 입력 권장`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^总待还\s*([^·]+)\s*·\s*月供合计\s*(.+)$/))) {
    const [, tot, mp] = m;
    const out: Quad = [
      `總待還 ${tot.trim()} · 月供合計 ${mp.trim()}`,
      `Remaining ${tot.trim()} · ${mp.trim()}/mo`,
      `残債計 ${tot.trim()}・月返済 ${mp.trim()}`,
      `총 잔액 ${tot.trim()} · 월 상환 ${mp.trim()}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^待还\s*([^·]+)\s*·\s*月供\s*(.+)$/))) {
    const [, tot, mp] = m;
    const out: Quad = [
      `待還 ${tot.trim()} · 月供 ${mp.trim()}`,
      `Debt ${tot.trim()} · ${mp.trim()}/mo`,
      `残債 ${tot.trim()}・月 ${mp.trim()}`,
      `잔액 ${tot.trim()} · 월 ${mp.trim()}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^最高年化\s*([\d.]+)%$/))) {
    const [, apr] = m;
    const out: Quad = [`最高年化 ${apr}%`, `Max ${apr}% APR`, `最大年率 ${apr}%`, `최고 연 ${apr}%`];
    return out[idx];
  }
  if ((m = trimmed.match(/^可提前省息\s*(.+)$/))) {
    const [, amt] = m;
    const out: Quad = [`可提前省息 ${amt}`, `Save ${amt} int.`, `最大 ${amt} 節約`, `${amt} 이자 절감`];
    return out[idx];
  }
  if ((m = trimmed.match(/^最早安全结清：([\d-]+)（需付\s*([^）]+)）·\s*预计省息\s*(.+)$/))) {
    const [, ym, pay, save] = m;
    const out: Quad = [
      `最早安全結清：${ym}（需付 ${pay}）· 預計省息 ${save}`,
      `Earliest safe payoff: ${ym} (${pay}) · Save ~${save}`,
      `最短安全完済：${ym}（${pay}）・約 ${save} 節約`,
      `최단 안전 상환: ${ym} (${pay}) · 약 ${save} 절감`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^(.+?)\s*\(([\d.]+)%\)\s*可于\s*([\d-]+)\s*结清省息\s*(.+)$/))) {
    const [, name, apr, ym, save] = m;
    const b = translateText(name.trim(), lang);
    const out: Quad = [
      `${b} (${apr}%) 可於 ${ym} 結清省息 ${save}`,
      `${b} (${apr}%) payoff in ${ym} saves ${save}`,
      `${b} (${apr}%) は ${ym} 完済で ${save} 節約`,
      `${b} (${apr}%) ${ym} 상환 시 ${save} 절감`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^近期月均实花\s*([^，]+)，与当前生活费预算\s*([^\s]+)\s*存在偏差$/))) {
    const [, avg, bud] = m;
    const out: Quad = [
      `近期月均實花 ${avg}，與目前生活費預算 ${bud} 存在偏差`,
      `Recent avg spend (${avg}/mo) differs from your living budget (${bud})`,
      `直近の月平均実支出（${avg}）が生活費予算（${bud}）と乖離しています`,
      `최근 월평균 실지출(${avg})이 현재 생활비 예산(${bud})과 차이가 있습니다`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^一键校准生活费为\s*(.+)$/))) {
    const [, amt] = m;
    const out: Quad = [
      `一鍵校準生活費為 ${amt}`,
      `Calibrate Living to ${amt}`,
      `生活費を ${amt} に補正`,
      `생활비 ${amt}로 보정`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^已将生活费预算校准为\s*([^/]+)\/月$/))) {
    const [, amt] = m;
    const out: Quad = [
      `已將生活費預算校準為 ${amt}/月`,
      `Living budget calibrated to ${amt}/mo`,
      `生活費予算を ${amt}/月 に補正しました`,
      `생활비 예산을 ${amt}/월로 보정했습니다`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^剩\s*([^·]+)\s*·\s*([^/]+)\/天$/))) {
    const [, rem, daily] = m;
    const out: Quad = [
      `剩 ${rem.trim()} · ${daily.trim()}/天`,
      `${rem.trim()} left · ${daily.trim()}/d`,
      `残 ${rem.trim()}・${daily.trim()}/日`,
      `잔여 ${rem.trim()} · ${daily.trim()}/일`,
    ];
    return out[idx];
  }

  if ((m = trimmed.match(/^今日\s*\+(\d+)\s*·\s*累计\s*(\d+)$/))) {
    const [, td, tot] = m;
    const out: Quad = [
      `今日 +${td} · 累計 ${tot}`,
      `Today +${td} · Total ${tot}`,
      `今日 +${td}・累計 ${tot}`,
      `오늘 +${td} · 누적 ${tot}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^今日\s*\+(\d+)\s*·\s*回访\s*(\d+)$/))) {
    const [, td, ret] = m;
    const out: Quad = [
      `今日 +${td} · 回訪 ${ret}`,
      `Today +${td} · Returning ${ret}`,
      `今日 +${td}・リピート ${ret}`,
      `오늘 +${td} · 재방문 ${ret}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^累计访客\s*([\d,]+)$/))) {
    const [, n] = m;
    const out: Quad = [`累計訪客 ${n}`, `All-time UV ${n}`, `累計訪問者 ${n}`, `누적 방문자 ${n}`];
    return out[idx];
  }
  if ((m = trimmed.match(/^区间新增\s*\+(\d+)\s*·\s*云账本\s*(\d+)$/))) {
    const [, nu, cl] = m;
    const out: Quad = [
      `區間新增 +${nu} · 雲帳本 ${cl}`,
      `+${nu} in range · ${cl} cloud ledgers`,
      `期間増 +${nu}・クラウド帳簿 ${cl}`,
      `기간 신규 +${nu} · 클라우드 장부 ${cl}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^累计反馈\s*(\d+)\s*条$/))) {
    const [, n] = m;
    const out: Quad = [`累計回饋 ${n} 條`, `${n} total feedbacks`, `累計 ${n} 件`, `누적 피드백 ${n}건`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*人\s*·\s*(\d+)\s*次\s*\((\d+%)\)$/))) {
    const [, u, c, p] = m;
    const out: Quad = [
      `${u} 人 · ${c} 次 (${p})`,
      `${u} users · ${c} events (${p})`,
      `${u}人・${c}回 (${p})`,
      `${u}명 · ${c}회 (${p})`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^共\s*(\d+)\s*位$/))) {
    const [, n] = m;
    const out: Quad = [`共 ${n} 位`, `${n} total`, `計 ${n} 名`, `총 ${n}명`];
    return out[idx];
  }
  if ((m = trimmed.match(/^(\d+)\s*个云账本$/))) {
    const [, n] = m;
    const out: Quad = [`${n} 個雲帳本`, `${n} cloud ledgers`, `クラウド帳簿 ${n} 件`, `클라우드 장부 ${n}개`];
    return out[idx];
  }

  if ((m = trimmed.match(/^已将\s*(.+?)\s*合并至起算现金，并停用「(.+)」$/))) {
    const [, amt, name] = m;
    const trName = translateText(name, lang);
    const out: Quad = [
      `已將 ${amt} 合併至起算現金，並停用「${trName}」`,
      `Merged ${amt} into Starting Cash & paused "${trName}"`,
      `${amt} を開始残高へ統合し、「${trName}」を停止しました`,
      `${amt}을(를) 시작 현금에 병합하고 '${trName}' 항목을 중지했습니다`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^已将应急备用金设为\s*(.+)$/))) {
    const [, amt] = m;
    const out: Quad = [
      `已將應急備用金設為 ${amt}`,
      `Emergency reserve set to ${amt}`,
      `緊急予備費を ${amt} に設定しました`,
      `비상금을 ${amt}(으)로 설정했습니다`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^已预留过渡期花销\s*(.+)$/))) {
    const [, amt] = m;
    const out: Quad = [
      `已預留過渡期花銷 ${amt}`,
      `Pre-period buffer set to ${amt}`,
      `移行期の支出予算を ${amt} に設定しました`,
      `전환기 지출 예산을 ${amt}(으)로 설정했습니다`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^已设为\s*(\d{4}-\d{2})\s*提前结清$/))) {
    const [, ym] = m;
    const out: Quad = [
      `已設為 ${ym} 提前結清`,
      `Early payoff scheduled for ${ym}`,
      `${ym} の繰上完済を設定しました`,
      `${ym} 조기 완납으로 설정했습니다`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^已恢复启用\s*(\d+)\s*条停用条目$/))) {
    const [, n] = m;
    const out: Quad = [
      `已恢復啟用 ${n} 條停用項目`,
      `Restored ${n} paused entries`,
      `停止中の ${n} 件を再有効化しました`,
      `중지된 ${n}개 항목을 복원했습니다`,
    ];
    return out[idx];
  }

  // === Career Shield, Survival Floor & Loan Truth Mirror Patterns ===
  if ((m = trimmed.match(/^借款本金\s*\((.+)\)$/))) {
    const [, sym] = m;
    const out: Quad = [
      `借款本金 (${sym})`,
      `Principal (${sym})`,
      `借入元本 (${sym})`,
      `대출 원금 (${sym})`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^每期真实月供\s*\((.+)\)$/))) {
    const [, sym] = m;
    const out: Quad = [
      `每期真實月供 (${sym})`,
      `Monthly Payment (${sym})`,
      `毎月の実返済額 (${sym})`,
      `월 실제 상환액 (${sym})`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^真实年化\s*IRR\s*([\d.]+)%$/))) {
    const [, pct] = m;
    const out: Quad = [
      `真實年化 IRR ${pct}%`,
      `True IRR ${pct}%`,
      `実質年率 IRR ${pct}%`,
      `실질 연이율 IRR ${pct}%`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^利率照妖镜：真实年化\s*IRR\s*([\d.]+)%$/))) {
    const [, pct] = m;
    const out: Quad = [
      `利率照妖鏡：真實年化 IRR ${pct}%`,
      `IRR Mirror: True Effective APR ${pct}%`,
      `実質金利チェック：実質年率 IRR ${pct}%`,
      `실질금리 감별: 진짜 연이율 IRR ${pct}%`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^利息约白干\s*([\d.]+)\s*天$/))) {
    const [, d] = m;
    const out: Quad = [
      `利息約白幹 ${d} 天`,
      `~${d} workdays burned on interest`,
      `利息で約 ${d} 日分の労働`,
      `이자로 약 ${d}일 무급 근무`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^([\d.]+)\s*个工作日$/))) {
    const [, d] = m;
    const out: Quad = [`${d} 個工作日`, `${d} workdays`, `${d} 営業日`, `${d} 근무일`];
    return out[idx];
  }
  if (
    (m = trimmed.match(
      /^话术拆穿：表面看似年息\s*([\d.]+)%，但因为本金逐月归还却全程按全额收手续费，真实资金成本是表面费率的\s*([\d.]+)\s*倍！$/,
    ))
  ) {
    const [, nom, mult] = m;
    const out: Quad = [
      `話術拆穿：表面看似年息 ${nom}%，但因為本金逐月歸還卻全程按全額收手續費，真實資金成本是表面費率的 ${mult} 倍！`,
      `Pitch exposed: Looks like ${nom}%/yr on paper, but because flat fees charge full principal while you repay monthly, the true cost is ${mult}× higher!`,
      `宣伝の罠：見かけは年率 ${nom}% でも、元本が減るのに全額へ手数料が掛かり続けるため、実質コストは表示の ${mult} 倍です！`,
      `함정 주의: 겉보기엔 연 ${nom}% 같지만 원금이 줄어도 전체 금액에 수수료를 매겨 실제 비용은 표시 금리의 ${mult}배입니다!`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^你的保命最低月薪红线：当前\s*(.+?)\s*→\s*清债后仅需\s*(.+)$/))) {
    const [, cur, post] = m;
    const out: Quad = [
      `你的保命最低月薪紅線：當前 ${cur} → 清債後僅需 ${post}`,
      `Survival Salary Floor: ${cur}/mo now → only ${post}/mo once debt clears`,
      `最低限の生活防衛月収：現在 ${cur} → 完済後はわずか ${post}`,
      `생존 최소 월급선: 현재 ${cur} → 부채 완납 후 단 ${post}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^你的保命最低月薪红线：(.+?)\s*\/\s*月$/))) {
    const [, cur] = m;
    const out: Quad = [
      `你的保命最低月薪紅線：${cur} / 月`,
      `Your Survival Salary Floor: ${cur} / mo`,
      `最低限の生活防衛月収：${cur} / 月`,
      `생존 최소 월급선: ${cur} / 월`,
    ];
    return out[idx];
  }
  if (
    (m = trimmed.match(
      /^清债后哪怕被迫降薪换岗，只要税后拿到当前薪资的\s*(\d+)%\s*就能稳稳活下去、不抽干存款$/,
    ))
  ) {
    const [, pct] = m;
    const out: Quad = [
      `清債後哪怕被迫降薪換崗，只要稅後拿到當前薪資的 ${pct}% 就能穩穩活下去、不抽乾存款`,
      `Once debt clears, even a role switch paying just ${pct}% of your current salary covers living costs without draining savings.`,
      `完済後なら減給・転職しても、現在月収の ${pct}% の手取りがあれば貯蓄を減らさず暮らせます。`,
      `부채 완납 후에는 이직·감봉을 겪어도 현재 월급의 ${pct}%만 받으면 저축을 까먹지 않고 버틸 수 있습니다.`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^安全穿越冲击\s*·\s*全程不断流（最低仍余\s*(.+)）$/))) {
    const [, minC] = m;
    const out: Quad = [
      `安全穿越衝擊 · 全程不斷流（最低仍餘 ${minC}）`,
      `Survives shock solvent (lowest cash ${minC})`,
      `衝撃を資金ショートなしで通過（最低残高 ${minC}）`,
      `충격 구간 흑자 통과 (최저 잔액 ${minC})`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^当前账本可稳扛\s*(\d+)\s*天（约\s*([\d.]+)\s*个月）·\s*(.*?)\s*见底$/))) {
    const [, d, mo, dt] = m;
    const out: Quad = [
      `當前帳本可穩扛 ${d} 天（約 ${mo} 個月）· ${dt} 見底`,
      `Current runway: ${d} days (~${mo} mo) · hits 0 on ${dt}`,
      `現在の帳簿で ${d} 日間（約 ${mo} ヶ月）耐えられます・${dt} に枯渇`,
      `현재 장부 기준 ${d}일(약 ${mo}개월) 버팀 · ${dt} 소진`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^止血三件套多撑\s*\+(\d+)\s*天$/))) {
    const [, d] = m;
    const out: Quad = [
      `止血三件套多撐 +${d} 天`,
      `Lean kit adds +${d}d`,
      `止血モード +${d}日`,
      `지출 절감 시 +${d}일`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^冲击期月均现金流\s*([^·]+?)\s*·\s*期末净资产影响\s*(.+)$/))) {
    const [, flow, nw] = m;
    const out: Quad = [
      `衝擊期月均現金流 ${flow} · 期末淨資產影響 ${nw}`,
      `Avg shock cashflow ${flow}/mo · Ending net worth ${nw}`,
      `衝撃期月平均収支 ${flow}・期末純資産への影響 ${nw}`,
      `충격기 월평균 현금흐름 ${flow} · 기말 순자산 영향 ${nw}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^冲击期月均失血\s*([^·]+?)\s*·\s*补足\s*([^\s]+)\s*缓冲即可彻底不断流$/))) {
    const [, burn, need] = m;
    const out: Quad = [
      `衝擊期月均失血 ${burn} · 補足 ${need} 緩衝即可徹底不斷流`,
      `Monthly burn ${burn} · Add ${need} buffer to stay 100% solvent`,
      `衝撃期月間赤字 ${burn}・${need} の予備費追加でショート回避`,
      `충격기 월평균 적자 ${burn} · ${need} 비상금 보충 시 완전 방어`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^降薪\s*-(\d+)%$/))) {
    const [, pct] = m;
    const out: Quad = [`降薪 -${pct}%`, `Pay cut -${pct}%`, `減給 -${pct}%`, `감봉 -${pct}%`];
    return out[idx];
  }
  if ((m = trimmed.match(/^失去\s*(\d+)%\s*收入$/))) {
    const [, pct] = m;
    const out: Quad = [
      `失去 ${pct}% 收入`,
      `Lose ${pct}% income`,
      `収入 ${pct}% 喪失`,
      `소득 ${pct}% 상실`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^约现薪\s*(\d+)%$/))) {
    const [, pct] = m;
    const out: Quad = [`約現薪 ${pct}%`, `~${pct}% of pay`, `現月収の約${pct}%`, `현 월급의 약 ${pct}%`];
    return out[idx];
  }
  if ((m = trimmed.match(/^展开全部\s*(\d+)\s*条修改记录$/))) {
    const [, n] = m;
    const out: Quad = [
      `展開全部 ${n} 條修改記錄`,
      `Show all ${n} snapshots`,
      `全 ${n} 件の履歴を表示`,
      `전체 ${n}개 수정 기록 보기`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^一键应用\s*\((\d+)\s*项\)$/))) {
    const [, n] = m;
    const out: Quad = [
      `一鍵應用 (${n} 項)`,
      `Apply (${n} items)`,
      `一括適用 (${n}件)`,
      `원클릭 적용 (${n}건)`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^共\s*(\d+)\s*条账本明细$/))) {
    const [, n] = m;
    const out: Quad = [
      `共 ${n} 條帳本明細`,
      `${n} ledger entries`,
      `計 ${n} 件の明細`,
      `총 ${n}개 항목`,
    ];
    return out[idx];
  }
  if (
    (m = trimmed.match(
      /^已同步精确算力：(\d+)\s*条明细\s*·\s*最低可花\s*([^·]+?)\s*·\s*保命月薪\s*(.+)$/,
    ))
  ) {
    const [, n, minB, floor] = m;
    const out: Quad = [
      `已同步精確算力：${n} 條明細 · 最低可花 ${minB} · 保命月薪 ${floor}`,
      `Synced exact math: ${n} entries · Min buffer ${minB} · Survival floor ${floor}`,
      `高精度演算同期済：${n}件・最低余力 ${minB}・生活防衛月収 ${floor}`,
      `정밀 연산 동기화됨: ${n}개 항목 · 최저 버퍼 ${minB} · 생존 월급선 ${floor}`,
    ];
    return out[idx];
  }
  if (
    (m = trimmed.match(
      /^当前累计草稿：(\d+)\s*条明细\s*·\s*起算\s*([^·]+?)\s*·\s*最低可花\s*(.+)$/,
    ))
  ) {
    const [, n, startCash, minB] = m;
    const out: Quad = [
      `目前累計草稿：${n} 條明細 · 起算 ${startCash} · 最低可花 ${minB}`,
      `Live cumulative draft: ${n} entries · Start ${startCash} · Min buffer ${minB}`,
      `現在の累積ドラフト：${n}件・開始 ${startCash}・最低余力 ${minB}`,
      `현재 누적 초안: ${n}개 항목 · 시작 ${startCash} · 최저 버퍼 ${minB}`,
    ];
    return out[idx];
  }
  if ((m = trimmed.match(/^AI 已为你创建新账本「(.+)」$/))) {
    const [, name] = m;
    const out: Quad = [
      `AI 已為你建立新帳本「${name}」`,
      `AI created new ledger "${name}"`,
      `AI が新しい帳簿「${name}」を作成しました`,
      `AI가 새 가계부 "${name}"을(를) 생성했습니다`,
    ];
    return out[idx];
  }

  if ((m = trimmed.match(/^(\d+)\s*年$/))) {
    const [, n] = m;
    const out: Quad = [`${n}年`, `${n}y`, `${n}年`, `${n}년`];
    return out[idx];
  }

  // Branch factor labels: "做购车计划" / "不做购车计划" / "含年度绩效奖金" / "无年度绩效奖金"
  if ((m = trimmed.match(/^(不做|做|含|无)([^\s].+)$/))) {
    const [, flag, rest] = m;
    const inner = translateText(rest, lang);
    if (flag === '做') {
      const out: Quad = [`做${inner}`, `Do ${inner}`, `${inner}する`, `${inner} 실행`];
      return out[idx];
    }
    if (flag === '不做') {
      const out: Quad = [`不做${inner}`, `Skip ${inner}`, `${inner}しない`, `${inner} 보류`];
      return out[idx];
    }
    if (flag === '含') {
      const out: Quad = [`含${inner}`, `With ${inner}`, `${inner}あり`, `${inner} 포함`];
      return out[idx];
    }
    const out: Quad = [`無${inner}`, `No ${inner}`, `${inner}なし`, `${inner} 미포함`];
    return out[idx];
  }

  return null;
}

function translateComposite(trimmed: string, lang: Exclude<LangMode, 'zh-CN'>): string {
  const idx = LANG_INDEX[lang];

  // If composed via standard separators (" · ", " → ", "｜"), translate each segment cleanly!
  if (trimmed.includes(' · ')) {
    return trimmed
      .split(' · ')
      .map((part) => translateText(part, lang))
      .join(' · ');
  }
  if (trimmed.includes(' → ')) {
    return trimmed
      .split(' → ')
      .map((part) => translateText(part, lang))
      .join(' → ');
  }
  if (trimmed.includes('：') && !EXACT_PHRASES[trimmed]) {
    const colonPos = trimmed.indexOf('：');
    const left = trimmed.slice(0, colonPos);
    const right = trimmed.slice(colonPos + 1);
    const sep = lang === 'en-US' || lang === 'ko-KR' ? ': ' : '：';
    return `${translateText(left, lang)}${sep}${translateText(right, lang)}`;
  }

  let out = trimmed;

  // Convert compact 万 numbers first
  out = out.replace(/([+-]?(?:NT\$|HK\$|[¥$€₩])?)([\d,.]+)万/g, (_, p, n) =>
    formatCompactWan(p, n, lang),
  );

  // Convert "每月 D 日" / "每年 M 月 D 日" / "每年 M 月" / "每季 D 日"
  out = out.replace(/每年\s*(\d+)\s*月\s*(\d+)\s*日/g, (_, mo, d) => {
    const q: Quad = [`每年 ${mo} 月 ${d} 日`, `Yearly ${mo}/${d}`, `毎年${mo}月${d}日`, `매년 ${mo}월 ${d}일`];
    return q[idx];
  });
  out = out.replace(/每年\s*(\d+)\s*月/g, (_, mo) => {
    const q: Quad = [`每年 ${mo} 月`, `Yearly M${mo}`, `毎年${mo}月`, `매년 ${mo}월`];
    return q[idx];
  });
  out = out.replace(/每月\s*(\d+)\s*[日号]/g, (_, d) => {
    const q: Quad = [`每月 ${d} 日`, `Day ${d}`, `毎月${d}日`, `매월 ${d}일`];
    return q[idx];
  });
  out = out.replace(/每季\s*(\d+)\s*日/g, (_, d) => {
    const q: Quad = [`每季 ${d} 日`, `Quarterly Day ${d}`, `四半期${d}日`, `매분기 ${d}일`];
    return q[idx];
  });
  out = out.replace(/第\s*(\d+)\s*月/g, (_, n) => {
    const q: Quad = [`第 ${n} 月`, `M${n}`, `${n}ヶ月目`, `${n}개월`];
    return q[idx];
  });
  out = out.replace(/剩\s*(\d+)\s*期/g, (_, n) => {
    const q: Quad = [`剩 ${n} 期`, `${n} mo left`, `残${n}回`, `잔여 ${n}회`];
    return q[idx];
  });
  out = out.replace(/分\s*(\d+)\s*笔(?:节点)?付款/g, (_, n) => {
    const q: Quad = [`分 ${n} 筆付款`, `${n} split payments`, `${n}回分割払`, `${n}회 분할 결제`];
    return q[idx];
  });
  out = out.replace(/(\d+)\s*阶段/g, (_, n) => {
    const q: Quad = [`${n} 階段`, `${n} stages`, `${n}段階`, `${n}단계`];
    return q[idx];
  });
  out = out.replace(/(\d+)\s*个月/g, (_, n) => {
    const q: Quad = [`${n} 個月`, `${n} mo`, `${n}ヶ月`, `${n}개월`];
    return q[idx];
  });

  // Apply longest-match financial lexicon replacement
  if (/[\u4e00-\u9fff]/.test(out)) {
    for (const [zh, quad] of LEXICON) {
      if (out.includes(zh)) {
        const rep = quad[idx];
        out = out.split(zh).join(lang === 'en-US' ? ` ${rep} ` : rep);
      }
    }
    if (lang === 'en-US') {
      out = out
        .replace(/\s{2,}/g, ' ')
        .replace(/\s+([,.)%:：/])/g, '$1')
        .replace(/([(（])\s+/g, '$1')
        .replace(/\s*\/\s*(yr|mo|day)\b/g, '/$1')
        .trim();
    }
  }

  return out;
}

/**
 * Translates any UI text, placeholder, title, or dynamic engine label from zh-CN
 * into zh-TW / en-US / ja-JP / ko-KR with zero greedy partial-match glitches.
 */
export function translateText(raw: string, lang: LangMode): string {
  if (lang === 'zh-CN' || !raw) return raw;
  const trimmed = raw.trim();
  if (!trimmed) return raw;
  // Fast exit if text has zero CJK characters
  if (!/[\u4e00-\u9fff]/.test(trimmed)) return raw;

  const lead = raw.slice(0, raw.indexOf(trimmed));
  const trail = raw.slice(raw.indexOf(trimmed) + trimmed.length);
  const idx = LANG_INDEX[lang];

  // Layer 1: Exact curated phrase lookup
  const exact = EXACT_PHRASES[trimmed];
  if (exact) return `${lead}${exact[idx]}${trail}`;

  // Layer 2: Structured non-greedy pattern matcher
  const pat = translatePattern(trimmed, lang);
  if (pat !== null) return `${lead}${pat}${trail}`;

  // Traditional Chinese automatic character conversion for any remaining string
  if (lang === 'zh-TW') {
    return `${lead}${toTraditionalChinese(trimmed)}${trail}`;
  }

  // Layer 3: Composable segment & longest-match lexicon fallback
  const comp = translateComposite(trimmed, lang);
  return `${lead}${comp}${trail}`;
}
