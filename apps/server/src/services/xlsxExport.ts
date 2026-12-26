import ExcelJS from 'exceljs';
import { D, toMoney2, type FullRunResponse, type Ledger } from '@yuliu/shared';

function numVal(v: string | undefined | null): number {
  return Number(D(v ?? '0').toDecimalPlaces(2).toFixed(2));
}

export async function buildLedgerXlsxBuffer(
  ledger: Ledger,
  runData: FullRunResponse,
  scenarioName?: string,
): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = '预流 (Yuliu)';
  wb.created = new Date();

  const { run, columns, monthlyViews, events } = runData;
  const ownInCols = columns.filter((c) => c.group === 'own_inflow');
  const finInCols = columns.filter((c) => c.group === 'financing_inflow');
  const outCols = columns.filter((c) => c.group === 'outflow');

  // ==================== Sheet 1: 月度现金流明细表 ====================
  const wsMonthly = wb.addWorksheet('月度现金流明细', {
    views: [{ state: 'frozen', xSplit: 2, ySplit: 2 }],
  });

  wsMonthly.addRow([
    `预流现金流明细 — ${ledger.name}${scenarioName ? ` [${scenarioName}]` : ''}`,
    `Run: ${run.id}`,
    `恒等式校验: ${run.identityPassed ? '全部通过' : '存在异常'}`,
    `全程最低余额: ¥${toMoney2(run.summary.globalMinBalance)} (${run.summary.globalMinDate})`,
    `最低可动用缓冲: ¥${toMoney2(run.summary.globalMinAvailableBuffer)}`,
  ]);
  wsMonthly.getRow(1).font = { bold: true, size: 11 };

  const headers = [
    '期次',
    '日期区间',
    '期初资金',
    ...ownInCols.map((c) => c.label),
    '自有进账小计',
    ...finInCols.map((c) => `${c.label}(融资)`),
    '进账合计',
    ...outCols.map((c) => c.label),
    '开支合计',
    '期末余额',
    '锁定备用金',
    '可动用缓冲',
    '期末融资欠款',
    '恒等式校验',
  ];
  const headerRow = wsMonthly.addRow(headers);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0F172A' },
  };

  for (const mv of monthlyViews) {
    const row = wsMonthly.addRow([
      mv.label,
      `${mv.startDate} ~ ${mv.endDate}`,
      numVal(mv.openingBalance),
      ...ownInCols.map((c) => numVal(mv.inflowByColumn[c.key])),
      numVal(mv.ownInflowTotal),
      ...finInCols.map((c) => numVal(mv.inflowByColumn[c.key])),
      numVal(mv.totalInflow),
      ...outCols.map((c) => numVal(mv.outflowByColumn[c.key])),
      numVal(mv.totalOutflow),
      numVal(mv.closingBalance),
      numVal(mv.reserveAmount),
      numVal(mv.availableBuffer),
      numVal(mv.endingFinancingDebt),
      mv.identityPassed ? 'PASS' : `FAIL (${mv.identityDiff})`,
    ]);
    row.eachCell((cell, colNum) => {
      if (colNum >= 3 && colNum <= headers.length - 1) {
        cell.numFmt = '#,##0.00';
      }
    });
    if (mv.reserveViolation) {
      row.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFFEE2E2' },
      };
    } else if (mv.periodIndex === run.summary.globalMinPeriodIndex) {
      row.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFFEF3C7' },
      };
    }
  }

  wsMonthly.columns.forEach((col, i) => {
    col.width = i === 0 ? 22 : i === 1 ? 24 : 14;
  });

  // ==================== Sheet 2: 日级事件流水 ====================
  const wsEvents = wb.addWorksheet('日级事件流水', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  const evHeaders = [
    '序号',
    '日期',
    '期次',
    '事件名称',
    '流向分类',
    '科目列',
    '现金变动',
    '变动后现金余额',
    '变动后融资欠款',
    '确定性',
    '备注',
  ];
  const evHeaderRow = wsEvents.addRow(evHeaders);
  evHeaderRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  evHeaderRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };

  const flowLabels: Record<string, string> = {
    own_inflow: '自有收入',
    financing_inflow: '融资流入',
    outflow: '日常/分期开支',
    repayment: '债务偿还',
  };

  for (const ev of events) {
    const r = wsEvents.addRow([
      ev.sequence,
      ev.date,
      ev.monthKey,
      ev.title,
      flowLabels[ev.flowType] ?? ev.flowType,
      ev.columnLabel,
      numVal(ev.signedCashDelta),
      numVal(ev.balanceAfter),
      numVal(ev.debtAfter),
      ev.confirmedStatus === 'confirmed' ? '已确认' : '待定',
      ev.notes,
    ]);
    r.getCell(7).numFmt = '+#,##0.00;-#,##0.00;0.00';
    r.getCell(8).numFmt = '#,##0.00';
    r.getCell(9).numFmt = '#,##0.00';
  }
  wsEvents.columns.forEach((col, i) => {
    col.width = i === 3 ? 34 : i === 10 ? 36 : 15;
  });

  // ==================== Sheet 3: 口径与假设清单 ====================
  const wsAssump = wb.addWorksheet('口径与假设清单');
  const aHeader = wsAssump.addRow(['条目名称', '类别', '当前取值', '状态', '影响说明', '备注']);
  aHeader.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  aHeader.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
  for (const item of run.summary.assumptions.items) {
    wsAssump.addRow([
      item.name,
      item.kind,
      item.currentValue,
      item.confirmedStatus === 'confirmed' ? '已确认' : '待定',
      item.impactDescription,
      item.notes,
    ]);
  }
  wsAssump.columns.forEach((col, i) => {
    col.width = i === 0 ? 24 : i === 4 || i === 5 ? 36 : 18;
  });

  // ==================== Sheet 4: 拐点与恒等式校验 ====================
  const wsMeta = wb.addWorksheet('拐点与校验');
  wsMeta.addRow(['拐点月份', '释放额/月', '累计释放/月', '该月后自有月净', '到期条目']).font = {
    bold: true,
  };
  for (const tp of run.summary.turningPoints) {
    wsMeta.addRow([
      tp.label,
      numVal(tp.releasedAmount),
      numVal(tp.cumulativeReleased),
      numVal(tp.monthlyNetAfter),
      tp.endedItems.map((e) => `${e.name}(${toMoney2(e.amount)})`).join('、'),
    ]);
  }
  wsMeta.addRow([]);
  wsMeta.addRow(['恒等式校验总结', run.identityPassed ? '全部通过' : '失败', `共 ${run.identityCheck.totalPeriods} 期`]).font = {
    bold: true,
  };
  wsMeta.columns.forEach((col) => {
    col.width = 22;
  });

  const arrayBuffer = await wb.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
