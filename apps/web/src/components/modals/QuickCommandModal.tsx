import { useMemo, useRef, useState } from 'react';
import {
  Check,
  FileSpreadsheet,
  Lock,
  Sparkles,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import {
  parseBillCsvLocally,
  parseNaturalLanguageCommands,
  type CsvBillAnalysisResult,
  type ParsedCommandItem,
} from '@yuliu/shared';
import { ENTRY_KIND_META, fmtMoney } from '../../lib/format.js';
import { useDismissTransition } from '../../hooks/useDismissTransition.js';
import { usePreferences, type LangMode } from '../../lib/preferences.js';

interface QuickCommandModalProps {
  initialTab?: 'nlp' | 'csv';
  baseDate: string;
  firstMonthKey: string;
  paydayDay: number;
  onExecuteItems: (items: ParsedCommandItem[]) => void;
  onClose: () => void;
}

const NLP_EXAMPLES_BY_LANG: Record<LangMode, string[]> = {
  'zh-CN': [
    '每月10号发薪18000，房租3500，生活费2600，工行分期2400剩9期，每月定投纳指3000年化8%目标50万',
    '每年12月年终奖3万 75%概率，明年3月买车15万，年度车险4500',
    '手头现金5万，备用金2万，每月定投沪深300 2000年化7%',
  ],
  'zh-TW': [
    '每月10號發薪18000，房租3500，生活費2600，分期2400剩9期，每月定投納指3000年化8%目標50萬',
    '每年12月年終獎3萬 75%機率，明年3月買車15萬，年度車險4500',
    '手頭現金5萬，備用金2萬，每月定投指數 2000年化7%',
  ],
  'en-US': [
    'Salary 18000 on day 10, Rent 3500, Living 2600, Installment 2400 x 9 mo, Nasdaq DCA 3000/mo @ 8% goal 500K',
    'Yearly Dec bonus 30K (75% odds), Buy car 150K next Mar, Annual auto insurance 4500',
    'Cash on hand 50K, Reserve 20K, Monthly Index DCA 2000 @ 7%/yr',
  ],
  'ja-JP': [
    '毎月10日給料18000、家賃3500、生活費2600、分割2400残9回、毎月積立3000年率8%目標50万',
    '毎年12月賞与3万(75%)、来年3月車購入15万、年間自動車保険4500',
    '手元現金5万、予備費2万、毎月インデックス積立2000(年率7%)',
  ],
  'ko-KR': [
    '매월 10일 급여 18000, 월세 3500, 생활비 2600, 할부 2400 잔여 9회, 나스닥 적립 3000 연8% 목표 50만',
    '매년 12월 상여 3만 (75%), 내년 3월 차량 구매 15만, 연간 자동차보험 4500',
    '보유 현금 5만, 비상금 2만, 매월 지수 적립 2000 연 7%',
  ],
};

const DEMO_CSV_BY_LANG: Record<LangMode, { fileName: string; content: string }> = {
  'zh-CN': {
    fileName: '模拟微信账单(2个月).csv',
    content: [
      '微信支付账单明细',
      '----------------------',
      '交易时间,交易类型,交易对方,商品,收/支,金额(元),支付方式,当前状态',
      '2026-10-10 09:00:00,转账,公司月薪发放,十月工资,收入,¥16500.00,零钱,已存入',
      '2026-10-12 10:00:00,商户消费,链家房租,月度房租,支出,¥3600.00,招商银行,支付成功',
      '2026-10-15 12:30:00,商户消费,美团外卖,午餐,支出,¥48.00,零钱,支付成功',
      '2026-10-18 19:20:00,商户消费,山姆会员店,采购,支出,¥680.00,零钱,支付成功',
      '2026-10-22 08:15:00,商户消费,地铁出行,通勤,支出,¥180.00,零钱,支付成功',
      '2026-11-10 09:00:00,转账,公司月薪发放,十一月工资,收入,¥16500.00,零钱,已存入',
      '2026-11-12 10:00:00,商户消费,链家房租,月度房租,支出,¥3600.00,招商银行,支付成功',
      '2026-11-16 12:20:00,商户消费,盒马鲜生,生鲜,支出,¥520.00,零钱,支付成功',
      '2026-11-24 20:00:00,商户消费,餐饮聚会,晚餐,支出,¥410.00,零钱,支付成功',
    ].join('\n'),
  },
  'zh-TW': {
    fileName: '模擬帳單(2個月).csv',
    content: [
      '交易時間,交易類型,交易對方,商品,收/支,金額,支付方式,狀態',
      '2026-10-10 09:00:00,轉帳,公司月薪發放,十月薪資,收入,16500.00,銀行,已完成',
      '2026-10-12 10:00:00,消費,住宅房租,月度房租,支出,3600.00,銀行,已完成',
      '2026-10-15 12:30:00,消費,外送午餐,午餐,支出,48.00,帳戶,已完成',
      '2026-10-18 19:20:00,消費,量販採購,採買,支出,680.00,帳戶,已完成',
      '2026-10-22 08:15:00,消費,捷運通勤,交通,支出,180.00,帳戶,已完成',
      '2026-11-10 09:00:00,轉帳,公司月薪發放,十一月薪資,收入,16500.00,銀行,已完成',
      '2026-11-12 10:00:00,消費,住宅房租,月度房租,支出,3600.00,銀行,已完成',
      '2026-11-16 12:20:00,消費,超市生鮮,生鮮,支出,520.00,帳戶,已完成',
      '2026-11-24 20:00:00,消費,晚餐聚會,晚餐,支出,410.00,帳戶,已完成',
    ].join('\n'),
  },
  'en-US': {
    fileName: 'Sample_Statement_(2mo).csv',
    content: [
      'Date,Type,Merchant,Item,Direction,Amount',
      '2026-10-10 09:00:00,Direct Deposit,Company Payroll,October Salary,Income,16500.00',
      '2026-10-12 10:00:00,Auto Debit,Apartment Rent,Monthly Rent,Expense,3600.00',
      '2026-10-15 12:30:00,Card,Coffee & Lunch,Weekday Lunch,Expense,48.00',
      '2026-10-18 19:20:00,Card,Grocery Store,Weekly Groceries,Expense,680.00',
      '2026-10-22 08:15:00,Card,Metro Transit,Commute Pass,Expense,180.00',
      '2026-11-10 09:00:00,Direct Deposit,Company Payroll,November Salary,Income,16500.00',
      '2026-11-12 10:00:00,Auto Debit,Apartment Rent,Monthly Rent,Expense,3600.00',
      '2026-11-16 12:20:00,Card,Supermarket,Fresh Food,Expense,520.00',
      '2026-11-24 20:00:00,Card,Dinner Out,Friends Dinner,Expense,410.00',
    ].join('\n'),
  },
  'ja-JP': {
    fileName: 'サンプル明細(2ヶ月).csv',
    content: [
      '日付,種別,取引先,内容,入出金,金額',
      '2026-10-10 09:00:00,振込,会社給与振込,10月給与,入金,16500.00',
      '2026-10-12 10:00:00,引落,マンション家賃,家賃,支出,3600.00',
      '2026-10-15 12:30:00,カード,ランチデリバリー,昼食,支出,48.00',
      '2026-10-18 19:20:00,カード,スーパー買出し,食料品,支出,680.00',
      '2026-10-22 08:15:00,カード,定期交通費,通勤,支出,180.00',
      '2026-11-10 09:00:00,振込,会社給与振込,11月給与,入金,16500.00',
      '2026-11-12 10:00:00,引落,マンション家賃,家賃,支出,3600.00',
      '2026-11-16 12:20:00,カード,食料品スーパー,生鮮,支出,520.00',
      '2026-11-24 20:00:00,カード,ディナー会食,夕食,支出,410.00',
    ].join('\n'),
  },
  'ko-KR': {
    fileName: '샘플_거래내역(2개월).csv',
    content: [
      '거래일,유형,거래처,내용,구분,금액',
      '2026-10-10 09:00:00,이체,회사 급여 이체,10월 급여,수입,16500.00',
      '2026-10-12 10:00:00,자동이체,아파트 월세,월세,지출,3600.00',
      '2026-10-15 12:30:00,카드,점심 배달,점심,지출,48.00',
      '2026-10-18 19:20:00,카드,마트 장보기,장보기,지출,680.00',
      '2026-10-22 08:15:00,카드,지하철 교통비,교통,지출,180.00',
      '2026-11-10 09:00:00,이체,회사 급여 이체,11월 급여,수입,16500.00',
      '2026-11-12 10:00:00,자동이체,아파트 월세,월세,지출,3600.00',
      '2026-11-16 12:20:00,카드,식료품 마트,식료품,지출,520.00',
      '2026-11-24 20:00:00,카드,저녁 모임,저녁,지출,410.00',
    ].join('\n'),
  },
};

export function QuickCommandModal({
  initialTab = 'nlp',
  baseDate,
  firstMonthKey,
  paydayDay,
  onExecuteItems,
  onClose,
}: QuickCommandModalProps) {
  const { prefs } = usePreferences();
  const nlpExamples = NLP_EXAMPLES_BY_LANG[prefs.lang] ?? NLP_EXAMPLES_BY_LANG['zh-CN'];
  const demoCsv = DEMO_CSV_BY_LANG[prefs.lang] ?? DEMO_CSV_BY_LANG['zh-CN'];
  const [tab, setTab] = useState<'nlp' | 'csv'>(initialTab);
  const [text, setText] = useState('');
  const [deselected, setDeselected] = useState<Record<string, boolean>>({});
  const [csvAnalysis, setCsvAnalysis] = useState<CsvBillAnalysisResult | null>(null);
  const [csvFileName, setCsvFileName] = useState<string | null>(null);
  const [csvError, setCsvError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const ctx = useMemo(
    () => ({ baseDate, firstMonthKey, paydayDay }),
    [baseDate, firstMonthKey, paydayDay],
  );

  const nlpItems = useMemo(
    () => (text.trim() ? parseNaturalLanguageCommands(text, ctx) : []),
    [text, ctx],
  );

  const activeItems = tab === 'nlp' ? nlpItems : csvAnalysis?.suggestedItems ?? [];
  const selectedItems = activeItems.filter((it) => !deselected[it.id]);

  const toggleItem = (id: string) => {
    setDeselected((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCsvFile = async (file: File | undefined) => {
    if (!file) return;
    setCsvError(null);
    setCsvFileName(file.name);
    try {
      const buf = await file.arrayBuffer();
      let decoded = new TextDecoder('utf-8').decode(buf);
      // WeChat/Alipay Windows exports are often GBK/GB18030 encoded — auto-detect replacement chars & retry GBK!
      if (decoded.includes('\uFFFD') || (!/交易|日期|金额|date|amount/i.test(decoded))) {
        try {
          const gbk = new TextDecoder('gb18030').decode(buf);
          if (/交易|日期|金额/.test(gbk)) decoded = gbk;
        } catch {
          // keep utf-8
        }
      }
      const res = parseBillCsvLocally(decoded, ctx);
      if (res.totalRowsParsed === 0) {
        setCsvAnalysis(null);
        setCsvError('未能识别有效交易流水，请确认上传的是微信/支付宝导出的 CSV 账单文件');
      } else {
        setCsvAnalysis(res);
        setDeselected({});
      }
    } catch {
      setCsvError('文件读取失败，请重试');
    }
  };

  const { closing, requestClose, backdropRef, panelRef, panelStyle, backdropStyle } =
    useDismissTransition(onClose);

  const handleApply = () => {
    if (selectedItems.length === 0) return;
    onExecuteItems(selectedItems);
    requestClose();
  };

  return (
    <div
      ref={backdropRef}
      style={backdropStyle}
      onClick={requestClose}
      className={`${closing ? 'animate-backdrop-out' : 'animate-backdrop-in'} mobile-sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/55 p-0 backdrop-blur-xs sm:items-center sm:p-4`}
    >
      <div
        ref={(el) => {
          panelRef.current = el;
        }}
        style={panelStyle}
        onClick={(e) => e.stopPropagation()}
        className={`${closing ? 'animate-slide-down-sheet sm:animate-modal-pop-out' : 'animate-slide-up-sheet sm:animate-pop-in'} mobile-sheet-panel surface-elevated flex max-h-[78dvh] w-full flex-col overflow-hidden rounded-t-3xl sm:max-h-[88dvh] sm:max-w-[660px] sm:rounded-2xl`}
      >
        <div data-sheet-handle className="shrink-0">
          <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          </div>
          {/* Header */}
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                <Zap className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  极速建模 · 一句话快记 & 账单本地导入
                </h3>
                <p className="text-[11px] text-zinc-400">
                  快捷键 Ctrl/⌘+K 随时唤起 · 全程本地解析，零延迟生成现金流条目
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={requestClose}
              className="btn-icon rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mode Switch */}
        <div className="flex gap-2 border-b border-zinc-100 bg-zinc-50/70 px-5 py-2.5 dark:border-zinc-800 dark:bg-zinc-900/50">
          <button
            type="button"
            onClick={() => setTab('nlp')}
            className={`btn-press inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
              tab === 'nlp'
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                : 'bg-white text-zinc-600 ring-1 ring-zinc-200/80 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-800'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>一句话自然语言建模</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('csv')}
            className={`btn-press inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
              tab === 'csv'
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                : 'bg-white text-zinc-600 ring-1 ring-zinc-200/80 dark:bg-zinc-900 dark:text-zinc-300 dark:ring-zinc-800'
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>微信 / 支付宝账单 CSV 导入</span>
          </button>
        </div>

        {/* Body */}
        <div className="sheet-scroll flex-1 space-y-4 overflow-y-auto p-5 text-xs">
          {tab === 'nlp' ? (
            <>
              <div className="space-y-2">
                <textarea
                  rows={3}
                  autoFocus
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value);
                    setDeselected({});
                  }}
                  placeholder="直接像聊天一样写，逗号分隔可一次建多条：&#10;例如：每月10号发薪18000，房租3500，工行分期2400剩9期，每月定投纳指3000年化8%目标50万"
                  className="w-full rounded-xl border border-zinc-200 bg-white p-3.5 text-sm leading-relaxed text-zinc-900 focus:border-zinc-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] text-zinc-400">试试点一句：</span>
                  {nlpExamples.map((ex, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setText(ex);
                        setDeselected({});
                      }}
                      className="btn-press rounded-full bg-zinc-100 px-2.5 py-1 text-[10px] font-medium text-zinc-600 hover:bg-zinc-200/80 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                    >
                      {`示例 ${i + 1}：${ex.slice(0, 18)}…`}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2 rounded-xl bg-teal-50/70 px-3.5 py-2.5 text-[11px] text-teal-800 dark:bg-teal-500/10 dark:text-teal-300">
                <Lock className="h-3.5 w-3.5 shrink-0" />
                <span>
                  <strong className="mr-1">纯本地隐私解析</strong>
                  <span>账单 CSV 仅在你的浏览器内存中聚类分析，绝不上传任何云端服务器，自动兼容 UTF-8 与 GBK 编码。</span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,.txt"
                  className="hidden"
                  onChange={(e) => void handleCsvFile(e.target.files?.[0])}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="btn-press flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-dashed border-zinc-300 bg-zinc-50/80 px-4 py-5 text-xs font-semibold text-zinc-700 hover:border-zinc-500 hover:bg-zinc-100/70 dark:border-zinc-700 dark:bg-zinc-900/50 dark:text-zinc-200 dark:hover:border-zinc-500"
                >
                  <Upload className="h-4 w-4" />
                  <span>{csvFileName ? `已选：${csvFileName}（点击重新选择）` : '选择微信 / 支付宝导出的 .csv 账单文件'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCsvFileName(demoCsv.fileName);
                    setCsvError(null);
                    setCsvAnalysis(parseBillCsvLocally(demoCsv.content, ctx));
                    setDeselected({});
                  }}
                  className="btn-press rounded-xl bg-violet-50 px-3.5 py-5 text-xs font-semibold text-violet-700 hover:bg-violet-100 dark:bg-violet-500/15 dark:text-violet-300 dark:hover:bg-violet-500/25"
                >
                  载入模拟账单体验
                </button>
              </div>

              {csvError && (
                <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                  {csvError}
                </div>
              )}

              {csvAnalysis && (
                <div className="grid grid-cols-3 gap-2.5 rounded-xl bg-zinc-50 p-3 text-center tabular-nums dark:bg-zinc-900/70">
                  <div>
                    <div className="text-[10px] text-zinc-400">
                      {csvAnalysis.sourceDetected === 'wechat'
                        ? '微信账单'
                        : csvAnalysis.sourceDetected === 'alipay'
                          ? '支付宝账单'
                          : '通用账单'}
                    </div>
                    <div className="mt-0.5 font-bold text-zinc-900 dark:text-zinc-100">
                      {`${csvAnalysis.totalRowsParsed} 笔 / ${csvAnalysis.monthsCovered} 月`}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-zinc-400">识别月均流入</div>
                    <div className="mt-0.5 font-bold text-teal-700 dark:text-teal-400">
                      +{fmtMoney(csvAnalysis.avgMonthlyInflow)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-zinc-400">识别月均流出</div>
                    <div className="mt-0.5 font-bold text-rose-600 dark:text-rose-400">
                      -{fmtMoney(csvAnalysis.avgMonthlyOutflow)}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Parsed Structured Preview List */}
          {activeItems.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] text-zinc-500">
                <span className="font-semibold">
                  {`已智能识别 ${activeItems.length} 项（勾选后一键写入账本）`}
                </span>
                <span className="tabular-nums">{`已选 ${selectedItems.length} 项`}</span>
              </div>

              <div className="space-y-1.5">
                {activeItems.map((it) => {
                  const checked = !deselected[it.id];
                  const badge =
                    it.action === 'create_entry'
                      ? ENTRY_KIND_META[it.kind].short
                      : it.action === 'update_reserve'
                        ? '底线'
                        : '现金';
                  return (
                    <button
                      key={it.id}
                      type="button"
                      onClick={() => toggleItem(it.id)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${
                        checked
                          ? 'border-teal-300/80 bg-teal-50/40 dark:border-teal-500/35 dark:bg-teal-500/10'
                          : 'border-zinc-200/80 bg-white opacity-55 dark:border-zinc-800 dark:bg-zinc-950/60'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                            checked
                              ? 'border-teal-600 bg-teal-600 text-white'
                              : 'border-zinc-300 bg-white dark:border-zinc-700 dark:bg-zinc-900'
                          }`}
                        >
                          {checked && <Check className="h-3.5 w-3.5" />}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="rounded bg-zinc-200/75 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                              {badge}
                            </span>
                            <span className="truncate font-semibold text-zinc-900 dark:text-zinc-100">
                              {it.label}
                            </span>
                          </div>
                          <div className="mt-0.5 truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                            {it.summary}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-zinc-100 px-5 py-3.5 dark:border-zinc-800">
          <button
            type="button"
            onClick={onClose}
            className="btn-press rounded-xl px-4 py-2 text-xs font-medium text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            取消
          </button>
          <button
            type="button"
            disabled={selectedItems.length === 0}
            onClick={handleApply}
            className="btn-press rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
          >
            {`一键写入已选 ${selectedItems.length} 项并重算`}
          </button>
        </div>
      </div>
    </div>
  );
}
