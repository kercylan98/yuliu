import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Columns3,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
} from 'lucide-react';
import { D, computeAgeAtMonthKey, type FullRunResponse } from '@yuliu/shared';
import { fmtMoney } from '../../lib/format.js';

interface MonthlyTableViewProps {
  runData: FullRunResponse;
  birthDate?: string | null;
  onExportCsv: () => void;
  onExportExcel?: () => void;
  onExportPdf?: () => void;
  onExportReadOnlyHtml?: () => void;
  onJumpToDate: (date: string) => void;
}

export function MonthlyTableView({
  runData,
  birthDate = null,
  onExportCsv,
  onExportExcel,
  onExportPdf,
  onExportReadOnlyHtml,
  onJumpToDate,
}: MonthlyTableViewProps) {
  const { run, columns, monthlyViews } = runData;
  const [expandInflows, setExpandInflows] = useState(false);
  const [expandOutflows, setExpandOutflows] = useState(false);

  const ownInCols = columns.filter((c) => c.group === 'own_inflow');
  const finInCols = columns.filter((c) => c.group === 'financing_inflow');
  const outCols = columns.filter((c) => c.group === 'outflow');
  const tpSet = new Set(run.summary.turningPoints.map((t) => t.periodIndex));
  const hasInv = Boolean(run.summary.investmentSummary?.hasInvestments);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setExpandInflows((v) => !v)}
            className={`btn-press inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium ${
              expandInflows
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                : 'surface-card text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50'
            }`}
          >
            <Columns3 className="h-3.5 w-3.5" />
            <span>进账拆列</span>
          </button>
          <button
            type="button"
            onClick={() => setExpandOutflows((v) => !v)}
            className={`btn-press inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-medium ${
              expandOutflows
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                : 'surface-card text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-50'
            }`}
          >
            <Columns3 className="h-3.5 w-3.5" />
            <span>开支拆列</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {onExportExcel && (
            <button
              type="button"
              onClick={onExportExcel}
              className="btn-press inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>全细节 Excel (.xlsx)</span>
            </button>
          )}
          {onExportPdf && (
            <button
              type="button"
              onClick={onExportPdf}
              className="btn-press surface-card inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
            >
              <FileText className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
              <span>一键导出 PDF</span>
            </button>
          )}
          {onExportReadOnlyHtml && (
            <button
              type="button"
              onClick={onExportReadOnlyHtml}
              className="btn-press surface-card inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
            >
              <FileCode2 className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
              <span>只读网页 (.html)</span>
            </button>
          )}
          <button
            type="button"
            onClick={onExportCsv}
            className="btn-press surface-card inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>CSV</span>
          </button>
        </div>
      </div>

      <div className="surface-card overflow-x-auto rounded-2xl">
        <table className="w-full border-collapse text-right text-xs tabular-nums">
          <thead>
            <tr className="border-b border-zinc-200/80 bg-zinc-50/90 text-[11px] font-medium text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-400">
              <th className="sticky left-0 z-20 bg-zinc-50/95 px-4 py-3 text-left whitespace-nowrap dark:bg-zinc-900">
                期次
              </th>
              <th className="px-3 py-3 whitespace-nowrap">期初</th>

              {expandInflows &&
                ownInCols.map((c) => (
                  <th key={c.key} className="px-2.5 py-3 text-teal-700 dark:text-teal-400 whitespace-nowrap">
                    {c.label}
                  </th>
                ))}
              {expandInflows &&
                finInCols.map((c) => (
                  <th key={c.key} className="px-2.5 py-3 text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                    {c.label}
                  </th>
                ))}
              <th className="px-3 py-3 text-teal-800 dark:text-teal-400 whitespace-nowrap">进账合计</th>

              {expandOutflows &&
                outCols.map((c) => (
                  <th key={c.key} className="px-2.5 py-3 whitespace-nowrap">
                    {c.label}
                  </th>
                ))}
              <th className="px-3 py-3 whitespace-nowrap">开支合计</th>

              <th className="px-3 py-3 text-zinc-900 dark:text-zinc-100 whitespace-nowrap">月末余额</th>
              <th className="px-3 py-3 whitespace-nowrap">可花余额</th>
              {hasInv && (
                <>
                  <th className="px-3 py-3 text-violet-600 dark:text-violet-400 whitespace-nowrap">投资市值</th>
                  <th className="px-3 py-3 text-zinc-900 dark:text-zinc-100 whitespace-nowrap">总净资产</th>
                </>
              )}
              <th className="px-3 py-3 whitespace-nowrap">融资欠款</th>
              <th className="px-3 py-3 text-center whitespace-nowrap">核对</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {monthlyViews.map((mv) => {
              const isMin = mv.periodIndex === run.summary.globalMinPeriodIndex;
              const isTp = tpSet.has(mv.periodIndex);
              const rowBg = mv.reserveViolation
                ? 'bg-rose-50/45 dark:bg-rose-950/25'
                : isMin
                  ? 'bg-amber-50/40 dark:bg-amber-950/20'
                  : isTp
                    ? 'bg-teal-50/25 dark:bg-teal-950/20'
                    : 'bg-[var(--surface)]';

              return (
                <tr
                  key={mv.monthKey}
                  onClick={() => onJumpToDate(mv.minIntradayDate)}
                  className={`${rowBg} cursor-pointer transition hover:bg-zinc-50 dark:hover:bg-zinc-800/40`}
                >
                  <td
                    className={`sticky left-0 z-10 border-r border-zinc-100 px-4 py-2.5 text-left font-medium text-zinc-900 whitespace-nowrap dark:border-zinc-800 dark:text-zinc-100 ${rowBg}`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span>{mv.periodIndex === 0 ? '过渡期' : `第 ${mv.periodIndex} 月`}</span>
                      <span className="text-[11px] font-normal text-zinc-400">
                        {(() => {
                          const base = mv.periodIndex === 0 ? mv.startDate.slice(5) : mv.monthKey;
                          const age = computeAgeAtMonthKey(birthDate, mv.monthKey, mv.endDate || mv.startDate);
                          return age !== null ? `${base} · ${age}岁` : base;
                        })()}
                      </span>
                      {isMin && (
                        <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 dark:bg-rose-500/20 dark:text-rose-300">
                          最低
                        </span>
                      )}
                      {isTp && (
                        <span className="rounded bg-teal-100 px-1.5 py-0.5 text-[10px] font-semibold text-teal-800 dark:bg-teal-500/20 dark:text-teal-300">
                          释放
                        </span>
                      )}
                    </div>
                  </td>

                  <td className="px-3 py-2.5 text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                    {fmtMoney(mv.openingBalance)}
                  </td>

                  {expandInflows &&
                    ownInCols.map((c) => {
                      const v = mv.inflowByColumn[c.key];
                      return (
                        <td key={c.key} className="px-2.5 py-2.5 text-teal-700 dark:text-teal-400 whitespace-nowrap">
                          {v && D(v).gt(0) ? fmtMoney(v) : <span className="text-zinc-300 dark:text-zinc-700">—</span>}
                        </td>
                      );
                    })}

                  {expandInflows &&
                    finInCols.map((c) => {
                      const v = mv.inflowByColumn[c.key];
                      return (
                        <td key={c.key} className="px-2.5 py-2.5 text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                          {v && D(v).gt(0) ? fmtMoney(v) : <span className="text-zinc-300 dark:text-zinc-700">—</span>}
                        </td>
                      );
                    })}

                  <td className="px-3 py-2.5 font-medium text-teal-700 dark:text-teal-400 whitespace-nowrap">
                    {fmtMoney(mv.totalInflow)}
                  </td>

                  {expandOutflows &&
                    outCols.map((c) => {
                      const v = mv.outflowByColumn[c.key];
                      return (
                        <td key={c.key} className="px-2.5 py-2.5 text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                          {v && D(v).gt(0) ? fmtMoney(v) : <span className="text-zinc-300 dark:text-zinc-700">—</span>}
                        </td>
                      );
                    })}

                  <td className="px-3 py-2.5 text-zinc-700 dark:text-zinc-300 whitespace-nowrap">
                    {fmtMoney(mv.totalOutflow)}
                  </td>

                  <td className="px-3 py-2.5 font-bold text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                    {fmtMoney(mv.closingBalance)}
                  </td>

                  <td
                    className={`px-3 py-2.5 font-semibold whitespace-nowrap ${
                      D(mv.availableBuffer).lt(0)
                        ? mv.reserveCheckActive
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-amber-700 dark:text-amber-400'
                        : 'text-teal-700 dark:text-teal-400'
                    }`}
                  >
                    {fmtMoney(mv.availableBuffer)}
                  </td>

                  {hasInv && (
                    <>
                      <td className="px-3 py-2.5 font-semibold text-violet-600 dark:text-violet-400 whitespace-nowrap">
                        {fmtMoney(mv.endingInvestmentBalance ?? '0')}
                      </td>
                      <td className="px-3 py-2.5 font-bold text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                        {fmtMoney(mv.endingNetWorth ?? mv.closingBalance)}
                      </td>
                    </>
                  )}

                  <td className="px-3 py-2.5 whitespace-nowrap">
                    {D(mv.endingFinancingDebt).gt(0) ? (
                      <span className="text-rose-600 dark:text-rose-400">{fmtMoney(mv.endingFinancingDebt)}</span>
                    ) : (
                      <span className="text-zinc-300 dark:text-zinc-700">—</span>
                    )}
                  </td>

                  <td className="px-3 py-2.5 text-center">
                    {mv.identityPassed ? (
                      <Check className="mx-auto h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                    ) : (
                      <AlertTriangle className="mx-auto h-3.5 w-3.5 text-rose-600" />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
