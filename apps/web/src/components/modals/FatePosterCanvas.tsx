import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import type { FateCardKind, FateCardReport } from '@yuliu/shared';
import {
  formatPosterAmount,
  getFateLocale,
  type PosterAspect,
  type PosterPrivacyMode,
} from '../../lib/fateCopy.js';
import type { LangMode } from '../../lib/preferences.js';

interface FatePosterCanvasProps {
  report: FateCardReport;
  cardKind: FateCardKind;
  privacy: PosterPrivacyMode;
  aspect: PosterAspect;
  theme: 'dark' | 'light';
  lang: LangMode;
  currencySymbol: string;
  quizShareUrl: string;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2,
): string[] {
  const chars = Array.from(text);
  const lines: string[] = [];
  let line = '';
  for (let i = 0; i < chars.length; i++) {
    const test = line + chars[i];
    if (ctx.measureText(test).width > maxWidth && line.length > 0) {
      lines.push(line.trim());
      line = chars[i];
      if (lines.length === maxLines - 1) {
        let rest = line + chars.slice(i + 1).join('');
        while (ctx.measureText(rest).width > maxWidth && rest.length > 3) {
          rest = rest.slice(0, -1);
        }
        if (rest.length < (line + chars.slice(i + 1).join('')).length) {
          rest = rest.slice(0, -1) + '…';
        }
        lines.push(rest.trim());
        return lines;
      }
    } else {
      line = test;
    }
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}

function drawQrMatrix(
  ctx: CanvasRenderingContext2D,
  url: string,
  x: number,
  y: number,
  size: number,
) {
  try {
    const qr = QRCode.create(url, { errorCorrectionLevel: 'M' });
    const count = qr.modules.size;
    const pad = 8;
    drawRoundedRect(ctx, x, y, size, size, 12);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    const inner = size - pad * 2;
    const cell = inner / count;
    ctx.fillStyle = '#09090B';
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.modules.get(r, c)) {
          ctx.fillRect(
            x + pad + c * cell,
            y + pad + r * cell,
            Math.ceil(cell),
            Math.ceil(cell),
          );
        }
      }
    }
  } catch {
    // Graceful silent fallback if QR fails
  }
}

export function FatePosterCanvas({
  report,
  cardKind,
  privacy,
  aspect,
  theme,
  lang,
  currencySymbol,
  quizShareUrl,
  canvasRef,
}: FatePosterCanvasProps) {
  const renderKey = `${report.generatedAt}-${cardKind}-${privacy}-${aspect}-${theme}-${lang}-${currencySymbol}-${quizShareUrl}`;
  const lastKeyRef = useRef('');
  const [previewDataUrl, setPreviewDataUrl] = useState<string>('');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    lastKeyRef.current = renderKey;

    const pack = getFateLocale(lang);
    const isSquare = aspect === 'square';
    const W = isSquare ? 880 : 750;
    const H = isSquare ? 880 : 1220;
    const dpr = 2;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const dark = theme === 'dark';
    const bg = dark ? '#09090D' : '#FAF8F4';
    const cardBg = dark ? '#13131A' : '#FFFFFF';
    const subCardBg = dark ? '#1A1A24' : '#F4F2EC';
    const borderCol = dark ? 'rgba(255,255,255,0.09)' : 'rgba(24,24,27,0.08)';
    const textMain = dark ? '#FAFAFA' : '#18181B';
    const textMuted = dark ? '#A1A1AA' : '#71717A';

    const accentMap: Record<FateCardKind, { primary: string; glow: string; soft: string }> = {
      reef: {
        primary: report.reef.willGoNegative
          ? dark ? '#FB7185' : '#E11D48'
          : report.reef.willBreachReserve
            ? dark ? '#FBBF24' : '#D97706'
            : dark ? '#2DD4BF' : '#0F766E',
        glow: report.reef.willGoNegative
          ? 'rgba(244,63,94,0.22)'
          : 'rgba(45,212,191,0.18)',
        soft: report.reef.willGoNegative
          ? dark ? 'rgba(244,63,94,0.14)' : 'rgba(225,29,72,0.09)'
          : dark ? 'rgba(45,212,191,0.14)' : 'rgba(15,118,110,0.09)',
      },
      leap: {
        primary: dark ? '#2DD4BF' : '#0F766E',
        glow: 'rgba(45,212,191,0.20)',
        soft: dark ? 'rgba(45,212,191,0.14)' : 'rgba(15,118,110,0.09)',
      },
      runway: {
        primary: dark ? '#A78BFA' : '#7C3AED',
        glow: 'rgba(167,139,250,0.20)',
        soft: dark ? 'rgba(167,139,250,0.14)' : 'rgba(124,58,237,0.09)',
      },
      freedom: {
        primary: dark ? '#38BDF8' : '#0284C7',
        glow: 'rgba(56,189,248,0.20)',
        soft: dark ? 'rgba(56,189,248,0.14)' : 'rgba(2,132,199,0.09)',
      },
    };
    const accent = accentMap[cardKind];
    const fontSans =
      '"Plus Jakarta Sans", "PingFang SC", "Noto Sans SC", "Hiragino Sans", "Malgun Gothic", system-ui, sans-serif';

    // 1. Background + Atmospheric Ambient Glow
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W * 0.25, 130, 10, W * 0.25, 130, 480);
    glow.addColorStop(0, accent.glow);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    const padX = isSquare ? 48 : 44;
    const contentW = W - padX * 2;

    // 2. Top Brand Row + Archetype Pill
    let y = isSquare ? 38 : 44;
    drawRoundedRect(ctx, padX, y, 42, 42, 12);
    const markGrad = ctx.createLinearGradient(padX, y, padX + 42, y + 42);
    markGrad.addColorStop(0, '#122229');
    markGrad.addColorStop(1, '#19192A');
    ctx.fillStyle = markGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(45,212,191,0.32)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Brand wave mark inside badge
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(padX + 9, y + 29);
    ctx.bezierCurveTo(padX + 16, y + 29, padX + 19, y + 15, padX + 25, y + 18);
    ctx.bezierCurveTo(padX + 29, y + 20, padX + 31, y + 12, padX + 34, y + 12);
    ctx.strokeStyle = '#2DD4BF';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(padX + 34, y + 12, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = '#5EEAD4';
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = textMain;
    ctx.font = `700 20px ${fontSans}`;
    ctx.textAlign = 'left';
    ctx.fillText(pack.brandName, padX + 54, y + 19);
    ctx.fillStyle = textMuted;
    ctx.font = `500 13px ${fontSans}`;
    ctx.fillText(pack.quizBadge, padX + 54, y + 38);

    // Grade pill on top right
    const gradeText = `${pack.gradeLabel} · ${report.grade}`;
    ctx.font = `700 14px ${fontSans}`;
    const pillW = ctx.measureText(gradeText).width + 32;
    drawRoundedRect(ctx, W - padX - pillW, y + 5, pillW, 32, 16);
    ctx.fillStyle = accent.soft;
    ctx.fill();
    ctx.fillStyle = accent.primary;
    ctx.textAlign = 'center';
    ctx.fillText(gradeText, W - padX - pillW / 2, y + 26);
    ctx.textAlign = 'left';

    // 3. Hero Fate Card
    y += isSquare ? 62 : 70;
    const arch = pack.archetypes[report.archetypeId];
    const heroH = isSquare ? 248 : 300;
    drawRoundedRect(ctx, padX, y, contentW, heroH, 26);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Accent strip on left edge of hero card
    drawRoundedRect(ctx, padX, y + 28, 5, heroH - 56, 3);
    ctx.fillStyle = accent.primary;
    ctx.fill();

    // Card Category Badge + Species Badge
    const tabMeta = pack.tabs[cardKind];
    const tagStr = `${tabMeta.tag}  ·  ${arch.name}`;
    ctx.font = `700 14px ${fontSans}`;
    const tagW = ctx.measureText(tagStr).width + 26;
    drawRoundedRect(ctx, padX + 28, y + 26, Math.min(tagW, contentW - 56), 30, 15);
    ctx.fillStyle = accent.soft;
    ctx.fill();
    ctx.fillStyle = accent.primary;
    ctx.fillText(tagStr, padX + 41, y + 46);

    // Compute Headline, Subtitle, and Bottom Insight Note for Selected Card
    let headline = '';
    let subline = '';
    let insightNote = '';
    const fmt = (val: string | number) => formatPosterAmount(val, privacy, lang, currencySymbol);

    if (cardKind === 'reef') {
      if (report.reef.willGoNegative && report.reef.daysUntilNegative !== null && report.reef.firstNegativeDate) {
        headline = pack.cardCopy.reefDangerTitle(report.reef.daysUntilNegative);
        subline = pack.cardCopy.reefDangerSub(report.reef.firstNegativeDate);
        insightNote =
          privacy === 'zero_money'
            ? pack.cardCopy.reefRescueZeroMoney
            : pack.cardCopy.reefRescueMonthly(fmt(report.reef.monthlyFixToSurvive));
      } else if (
        report.reef.willBreachReserve &&
        report.reef.daysUntilReserveBreach !== null &&
        report.reef.firstReserveBreachDate
      ) {
        headline = pack.cardCopy.reefTightTitle(report.reef.daysUntilReserveBreach);
        subline = pack.cardCopy.reefTightSub(report.reef.firstReserveBreachDate);
        insightNote = arch.desc;
      } else {
        headline = pack.cardCopy.reefSafeTitle;
        subline = pack.cardCopy.reefSafeSub;
        insightNote = arch.desc;
      }
    } else if (cardKind === 'leap') {
      const zeroMoneyMilestoneLabel =
        lang === 'en-US'
          ? 'next wealth tier'
          : lang === 'ja-JP'
            ? '次の資産ステージ'
            : lang === 'ko-KR'
              ? '다음 자산 구간'
              : lang === 'zh-TW'
                ? '下一資產目標'
                : '下一资产目标';
      const targetStr =
        privacy === 'zero_money'
          ? zeroMoneyMilestoneLabel
          : privacy === 'fuzzy_tier'
            ? pack.fuzzyAmount(Number(report.leap.targetNetWorth))
            : pack.formatTierLabel(
                report.leap.targetTierKey,
                Number(report.leap.targetNetWorth),
                currencySymbol,
              );
      if (report.leap.reachable && report.leap.monthsUntilLeap !== null && report.leap.leapDate) {
        headline = pack.cardCopy.leapReachedTitle(
          pack.formatDurationMonths(report.leap.monthsUntilLeap),
        );
        subline = pack.cardCopy.leapReachedSub(targetStr, report.leap.leapDate.slice(0, 7));
      } else {
        headline = pack.cardCopy.leapUnreachableTitle;
        subline = pack.cardCopy.leapUnreachableSub;
      }
      insightNote =
        report.leap.passiveCrossoverMonth !== null
          ? pack.cardCopy.leapPassiveNote(report.leap.passiveCrossoverMonth)
          : arch.desc;
    } else if (cardKind === 'runway') {
      headline = pack.cardCopy.runwayTitle(report.runway.runwayDays);
      subline = pack.cardCopy.runwaySub(report.runway.runwayMonths);
      insightNote = pack.cardCopy.runwayLeanNote(report.runway.runwayDaysLean);
    } else {
      if (report.freedom.hasDebt && report.freedom.daysUntilFreedom !== null && report.freedom.freedomDate) {
        headline = pack.cardCopy.freedomHasDebtTitle(report.freedom.daysUntilFreedom);
        subline = pack.cardCopy.freedomHasDebtSub(report.freedom.freedomDate);
        insightNote =
          privacy === 'zero_money'
            ? pack.cardCopy.freedomBoostZeroMoney(report.freedom.freeCashflowBoostPct)
            : pack.cardCopy.freedomBoostWithMoney(
                fmt(report.freedom.monthlyReleased),
                report.freedom.freeCashflowBoostPct,
              );
      } else {
        headline = pack.cardCopy.freedomNoDebtTitle;
        subline = pack.cardCopy.freedomNoDebtSub;
        insightNote = arch.desc;
      }
    }

    // Draw Hero Headline (auto-scaled & wrapped safely across all 5 languages)
    const headlineSize = isSquare ? 42 : 44;
    ctx.fillStyle = textMain;
    ctx.font = `800 ${headlineSize}px ${fontSans}`;
    const headlineLines = wrapTextLines(ctx, headline, contentW - 56, 2);
    let hlY = y + (isSquare ? 106 : 118);
    for (const ln of headlineLines) {
      ctx.fillText(ln, padX + 28, hlY);
      hlY += headlineSize + 10;
    }

    // Subtitle
    ctx.fillStyle = textMuted;
    ctx.font = `500 17px ${fontSans}`;
    const subLines = wrapTextLines(ctx, subline, contentW - 56, 2);
    let sbY = hlY + 4;
    for (const ln of subLines) {
      ctx.fillText(ln, padX + 28, sbY);
      sbY += 24;
    }

    // Insight strip at bottom of Hero Card
    const stripY = y + heroH - 58;
    drawRoundedRect(ctx, padX + 24, stripY, contentW - 48, 38, 12);
    ctx.fillStyle = subCardBg;
    ctx.fill();
    ctx.fillStyle = textMain;
    ctx.font = `600 14px ${fontSans}`;
    const noteLine = wrapTextLines(ctx, insightNote, contentW - 76, 1)[0] ?? '';
    ctx.fillText(noteLine, padX + 38, stripY + 24);

    // 4. Four Mini Coordinate Tiles (2x2 in portrait, 4x1 in square)
    y += heroH + (isSquare ? 18 : 22);
    const tiles: Array<{ label: string; value: string; tone?: string }> = [
      {
        label: pack.tabs.runway.short,
        value: `${report.runway.runwayDays} ${pack.daysUnit}`,
        tone: dark ? '#A78BFA' : '#7C3AED',
      },
      {
        label: pack.tabs.reef.short,
        value:
          report.reef.willGoNegative && report.reef.daysUntilNegative !== null
            ? `${report.reef.daysUntilNegative} ${pack.daysUnit}`
            : `${report.healthScore} / 100`,
        tone: report.reef.willGoNegative
          ? dark ? '#FB7185' : '#E11D48'
          : dark ? '#2DD4BF' : '#0F766E',
      },
      {
        label: pack.tabs.leap.short,
        value:
          report.leap.reachable && report.leap.monthsUntilLeap !== null
            ? pack.formatDurationMonths(report.leap.monthsUntilLeap)
            : '—',
        tone: dark ? '#2DD4BF' : '#0F766E',
      },
      {
        label:
          privacy === 'zero_money'
            ? pack.tabs.freedom.short
            : pack.cardCopy.leapEnd5YLabel,
        value:
          privacy === 'zero_money'
            ? report.freedom.hasDebt && report.freedom.daysUntilFreedom !== null
              ? `${report.freedom.daysUntilFreedom} ${pack.daysUnit}`
              : lang === 'en-US'
                ? 'Debt-Free'
                : lang === 'ja-JP'
                  ? '無借金'
                  : lang === 'ko-KR'
                    ? '무부채'
                    : lang === 'zh-TW'
                      ? '零負債'
                      : '零负债'
            : fmt(report.leap.projected5YNetWorth),
        tone: dark ? '#38BDF8' : '#0284C7',
      },
    ];

    const tileCols = isSquare ? 4 : 2;
    const tileGap = 14;
    const tileW = (contentW - tileGap * (tileCols - 1)) / tileCols;
    const tileH = isSquare ? 88 : 96;

    tiles.forEach((tile, idx) => {
      const col = idx % tileCols;
      const row = Math.floor(idx / tileCols);
      const tx = padX + col * (tileW + tileGap);
      const ty = y + row * (tileH + tileGap);
      drawRoundedRect(ctx, tx, ty, tileW, tileH, 18);
      ctx.fillStyle = cardBg;
      ctx.fill();
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = textMuted;
      ctx.font = `600 13px ${fontSans}`;
      ctx.fillText(tile.label, tx + 18, ty + 30);

      ctx.fillStyle = tile.tone ?? textMain;
      ctx.font = `800 ${isSquare ? 24 : 28}px ${fontSans}`;
      const valText = wrapTextLines(ctx, tile.value, tileW - 32, 1)[0] ?? tile.value;
      ctx.fillText(valText, tx + 18, ty + (isSquare ? 68 : 72));
    });

    const tileRows = Math.ceil(tiles.length / tileCols);
    y += tileRows * tileH + (tileRows - 1) * tileGap + (isSquare ? 18 : 22);

    // 5. Trajectory Sparkline Card (Normalized — zero amount leaks in zero_money mode!)
    const chartH = isSquare ? 184 : 262;
    drawRoundedRect(ctx, padX, y, contentW, chartH, 24);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1;
    ctx.stroke();

    const useNetWorth = cardKind === 'leap';
    ctx.fillStyle = textMain;
    ctx.font = `700 15px ${fontSans}`;
    ctx.fillText(
      useNetWorth ? pack.cardCopy.curveNetWorthLabel : pack.cardCopy.curveCashLabel,
      padX + 24,
      y + 32,
    );

    if (privacy === 'zero_money') {
      ctx.fillStyle = textMuted;
      ctx.font = `500 12px ${fontSans}`;
      ctx.textAlign = 'right';
      ctx.fillText(pack.cardCopy.privacyMaskedBadge, padX + contentW - 24, y + 32);
      ctx.textAlign = 'left';
    }

    const pts = report.curvePoints;
    if (pts.length >= 2) {
      const plotX = padX + 28;
      const plotY = y + 52;
      const plotW = contentW - 56;
      const plotH = chartH - 88;
      const vals = pts.map((p) => (useNetWorth ? p.netWorth : p.balance));
      const minV = Math.min(...vals, 0);
      const maxV = Math.max(...vals, 1000);
      const span = Math.max(1, maxV - minV);

      const getX = (i: number) => plotX + (i / (pts.length - 1)) * plotW;
      const getY = (v: number) => plotY + plotH - ((v - minV) / span) * plotH;

      // Zero dashed line
      if (minV < 0 && maxV > 0) {
        const zY = getY(0);
        ctx.save();
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = dark ? 'rgba(251,113,133,0.45)' : 'rgba(225,29,72,0.45)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(plotX, zY);
        ctx.lineTo(plotX + plotW, zY);
        ctx.stroke();
        ctx.restore();
      }

      // Gradient area under curve
      ctx.beginPath();
      pts.forEach((p, i) => {
        const px = getX(i);
        const py = getY(useNetWorth ? p.netWorth : p.balance);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.lineTo(getX(pts.length - 1), plotY + plotH);
      ctx.lineTo(plotX, plotY + plotH);
      ctx.closePath();
      const areaGrad = ctx.createLinearGradient(0, plotY, 0, plotY + plotH);
      areaGrad.addColorStop(0, accent.glow);
      areaGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = areaGrad;
      ctx.fill();

      // Main curve stroke
      ctx.beginPath();
      pts.forEach((p, i) => {
        const px = getX(i);
        const py = getY(useNetWorth ? p.netWorth : p.balance);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.strokeStyle = accent.primary;
      ctx.lineWidth = 3.2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();

      // Highlight min point or end point
      let focusIdx = pts.length - 1;
      if (cardKind === 'reef') {
        let minIdx = 0;
        for (let i = 1; i < vals.length; i++) {
          if (vals[i] < vals[minIdx]) minIdx = i;
        }
        focusIdx = minIdx;
      }
      const fx = getX(focusIdx);
      const fy = getY(vals[focusIdx]);
      ctx.beginPath();
      ctx.arc(fx, fy, 7, 0, Math.PI * 2);
      ctx.fillStyle = accent.primary;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = cardBg;
      ctx.stroke();

      // X-axis start & end dates
      ctx.fillStyle = textMuted;
      ctx.font = `500 12px ${fontSans}`;
      ctx.fillText(pts[0].monthKey === 'PRE' ? report.baseDate.slice(0, 7) : pts[0].monthKey, plotX, y + chartH - 14);
      ctx.textAlign = 'right';
      ctx.fillText(pts[pts.length - 1].monthKey, plotX + plotW, y + chartH - 14);
      ctx.textAlign = 'left';
    }

    // 6. Footer Conversion Strip with REAL Scannable QR Code!
    y += chartH + (isSquare ? 18 : 24);
    const footerH = isSquare ? 132 : 162;
    drawRoundedRect(ctx, padX, y, contentW, footerH, 24);
    ctx.fillStyle = subCardBg;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1;
    ctx.stroke();

    const qrSize = isSquare ? 102 : 122;
    const qrX = padX + contentW - qrSize - 18;
    const qrY = y + (footerH - qrSize) / 2;
    drawQrMatrix(ctx, quizShareUrl, qrX, qrY, qrSize);

    const textMaxW = contentW - qrSize - 56;
    ctx.fillStyle = textMain;
    ctx.font = `800 ${isSquare ? 20 : 22}px ${fontSans}`;
    const qrTitleLines = wrapTextLines(ctx, pack.qrPromptTitle, textMaxW, 1);
    ctx.fillText(qrTitleLines[0] ?? pack.qrPromptTitle, padX + 24, y + (isSquare ? 42 : 50));

    ctx.fillStyle = accent.primary;
    ctx.font = `600 ${isSquare ? 14 : 15}px ${fontSans}`;
    const qrSubLines = wrapTextLines(ctx, pack.qrPromptSub, textMaxW, 2);
    let qsY = y + (isSquare ? 68 : 80);
    for (const ln of qrSubLines) {
      ctx.fillText(ln, padX + 24, qsY);
      qsY += 20;
    }

    ctx.fillStyle = textMuted;
    ctx.font = `500 12px ${fontSans}`;
    const sloganLines = wrapTextLines(ctx, pack.posterFootSlogan, textMaxW, 2);
    let slY = y + footerH - (sloganLines.length > 1 ? 30 : 18);
    for (const ln of sloganLines) {
      ctx.fillText(ln, padX + 24, slY);
      slY += 16;
    }

    // Export live PNG data URL so mobile Safari / WeChat / Android users can ALWAYS long-press the real <img> to save!
    try {
      setPreviewDataUrl(canvas.toDataURL('image/png'));
    } catch {
      // Ignore if tainted
    }
  }, [renderKey, report, cardKind, privacy, aspect, theme, lang, currencySymbol, quizShareUrl, canvasRef]);

  const longPressHint =
    lang === 'en-US'
      ? 'Tip: On mobile, you can also press & hold the image to save to Photos'
      : lang === 'ja-JP'
        ? 'スマホでは画像を長押しして写真に保存することもできます'
        : lang === 'ko-KR'
          ? '모바일에서는 이미지를 길게 눌러 앨범에 바로 저장할 수 있습니다'
          : lang === 'zh-TW'
            ? '手機端也可直接長按上方海報儲存至相簿'
            : '手机端也可直接长按上方海报保存到相册';

  return (
    <div className="flex flex-col items-center gap-2">
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
      {previewDataUrl ? (
        <img
          data-poster-img
          src={previewDataUrl}
          alt={getFateLocale(lang).quizBadge}
          className={`mx-auto w-auto rounded-2xl shadow-xl ring-1 ring-black/10 dark:ring-white/10 ${
            aspect === 'square' ? 'max-h-[340px] sm:max-h-[400px]' : 'max-h-[420px] sm:max-h-[480px]'
          }`}
        />
      ) : (
        <div
          className={`flex items-center justify-center rounded-2xl bg-zinc-200/60 dark:bg-zinc-900 ${
            aspect === 'square' ? 'h-[320px] w-[320px]' : 'h-[400px] w-[246px]'
          }`}
        />
      )}
      <span className="text-[11px] text-zinc-400 sm:hidden">{longPressHint}</span>
    </div>
  );
}
