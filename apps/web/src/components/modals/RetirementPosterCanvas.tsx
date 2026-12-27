import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import type { RetirementPlanReport } from '@yuliu/shared';
import {
  formatPosterAmount,
  type PosterAspect,
  type PosterPrivacyMode,
} from '../../lib/fateCopy.js';
import { getRetirementLocale } from '../../lib/retirementCopy.js';
import type { LangMode } from '../../lib/preferences.js';

interface RetirementPosterCanvasProps {
  report: RetirementPlanReport;
  privacy: PosterPrivacyMode;
  aspect: PosterAspect;
  theme: 'dark' | 'light';
  lang: LangMode;
  currencySymbol: string;
  shareUrl: string;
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

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines = 2): string[] {
  const chars = Array.from(text);
  const lines: string[] = [];
  let line = '';
  for (let i = 0; i < chars.length; i++) {
    const test = line + chars[i];
    if (ctx.measureText(test).width > maxW && line.length > 0) {
      lines.push(line.trim());
      line = chars[i];
      if (lines.length === maxLines - 1) {
        let rest = line + chars.slice(i + 1).join('');
        while (ctx.measureText(rest).width > maxW && rest.length > 3) {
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

function drawQr(ctx: CanvasRenderingContext2D, url: string, x: number, y: number, size: number) {
  try {
    const qr = QRCode.create(url, { errorCorrectionLevel: 'M' });
    const count = qr.modules.size;
    const pad = 8;
    drawRoundedRect(ctx, x, y, size, size, 12);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    const cell = (size - pad * 2) / count;
    ctx.fillStyle = '#09090B';
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.modules.get(r, c)) {
          ctx.fillRect(x + pad + c * cell, y + pad + r * cell, Math.ceil(cell), Math.ceil(cell));
        }
      }
    }
  } catch {
    // Graceful skip
  }
}

export function RetirementPosterCanvas({
  report,
  privacy,
  aspect,
  theme,
  lang,
  currencySymbol,
  shareUrl,
  canvasRef,
}: RetirementPosterCanvasProps) {
  const [previewUrl, setPreviewUrl] = useState('');
  const pack = getRetirementLocale(lang);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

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
    const subBg = dark ? '#1A1A24' : '#F4F2EC';
    const borderCol = dark ? 'rgba(255,255,255,0.09)' : 'rgba(24,24,27,0.08)';
    const textMain = dark ? '#FAFAFA' : '#18181B';
    const textMuted = dark ? '#A1A1AA' : '#71717A';

    const status = report.survival.status;
    const accent =
      status === 'perpetual_growth'
        ? {
            primary: dark ? '#2DD4BF' : '#0F766E',
            glow: 'rgba(45,212,191,0.22)',
            soft: dark ? 'rgba(45,212,191,0.14)' : 'rgba(15,118,110,0.09)',
          }
        : status === 'soft_landing'
          ? {
              primary: dark ? '#38BDF8' : '#0284C7',
              glow: 'rgba(56,189,248,0.20)',
              soft: dark ? 'rgba(56,189,248,0.14)' : 'rgba(2,132,199,0.09)',
            }
          : {
              primary: dark ? '#FB7185' : '#E11D48',
              glow: 'rgba(244,63,94,0.22)',
              soft: dark ? 'rgba(244,63,94,0.14)' : 'rgba(225,29,72,0.09)',
            };

    const fontSans =
      '"Plus Jakarta Sans", "PingFang SC", "Noto Sans SC", "Hiragino Sans", "Malgun Gothic", system-ui, sans-serif';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W * 0.25, 130, 10, W * 0.25, 130, 480);
    glow.addColorStop(0, accent.glow);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    const padX = isSquare ? 48 : 44;
    const contentW = W - padX * 2;
    let y = isSquare ? 38 : 44;

    // Brand Mark
    drawRoundedRect(ctx, padX, y, 42, 42, 12);
    const mg = ctx.createLinearGradient(padX, y, padX + 42, y + 42);
    mg.addColorStop(0, '#122229');
    mg.addColorStop(1, '#19192A');
    ctx.fillStyle = mg;
    ctx.fill();
    ctx.strokeStyle = 'rgba(45,212,191,0.32)';
    ctx.lineWidth = 1;
    ctx.stroke();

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

    const brandTitle =
      lang === 'en-US'
        ? 'Yuliu'
        : lang === 'ja-JP'
          ? '予流 Yuliu'
          : lang === 'ko-KR'
            ? '예류 Yuliu'
            : lang === 'zh-TW'
              ? '預流 Yuliu'
              : '预流 Yuliu';

    ctx.fillStyle = textMain;
    ctx.font = `700 20px ${fontSans}`;
    ctx.fillText(brandTitle, padX + 54, y + 19);
    ctx.fillStyle = textMuted;
    ctx.font = `500 13px ${fontSans}`;
    ctx.fillText(pack.badge, padX + 54, y + 38);

    // Top-right Monte Carlo Odds pill
    const oddsPill = `${pack.poster.tileSurvivalRate} · ${report.survival.monteCarlo.survivalRatePct}%`;
    ctx.font = `700 14px ${fontSans}`;
    const pillW = ctx.measureText(oddsPill).width + 32;
    drawRoundedRect(ctx, W - padX - pillW, y + 5, pillW, 32, 16);
    ctx.fillStyle = accent.soft;
    ctx.fill();
    ctx.fillStyle = accent.primary;
    ctx.textAlign = 'center';
    ctx.fillText(oddsPill, W - padX - pillW / 2, y + 26);
    ctx.textAlign = 'left';

    // Hero Card
    y += isSquare ? 62 : 70;
    const heroH = isSquare ? 246 : 298;
    drawRoundedRect(ctx, padX, y, contentW, heroH, 26);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    drawRoundedRect(ctx, padX, y + 28, 5, heroH - 56, 3);
    ctx.fillStyle = accent.primary;
    ctx.fill();

    const stCopy = pack.statusLabels[status];
    ctx.font = `700 14px ${fontSans}`;
    const tagW = Math.min(contentW - 56, ctx.measureText(stCopy.badge).width + 26);
    drawRoundedRect(ctx, padX + 28, y + 26, tagW, 30, 15);
    ctx.fillStyle = accent.soft;
    ctx.fill();
    ctx.fillStyle = accent.primary;
    ctx.fillText(stCopy.badge, padX + 41, y + 46);

    const headline = stCopy.headline(
      report.input.retireAge,
      report.input.lifeExpectancy,
      report.survival.depletionAge,
    );
    const hlSize = isSquare ? 36 : 40;
    ctx.fillStyle = textMain;
    ctx.font = `800 ${hlSize}px ${fontSans}`;
    const hlLines = wrapLines(ctx, headline, contentW - 56, 2);
    let hlY = y + (isSquare ? 100 : 114);
    for (const ln of hlLines) {
      ctx.fillText(ln, padX + 28, hlY);
      hlY += hlSize + 8;
    }

    const fmt = (val: string | number) => formatPosterAmount(val, privacy, lang, currencySymbol);
    const subline =
      privacy === 'zero_money'
        ? stCopy.desc
        : `${pack.kpis.sustainableTitle(report.input.retireAge)}: ${fmt(report.atRetire.sustainableMonthlyToday)}${pack.perMonth} · ${pack.kpis.statutorySub(report.input.pensionStartAge, fmt(report.pension.estimatedMonthlyToday))}`;

    ctx.fillStyle = textMuted;
    ctx.font = `500 16px ${fontSans}`;
    const subLines = wrapLines(ctx, subline, contentW - 56, 2);
    let sbY = hlY + 4;
    for (const ln of subLines) {
      ctx.fillText(ln, padX + 28, sbY);
      sbY += 23;
    }

    const stripY = y + heroH - 56;
    drawRoundedRect(ctx, padX + 24, stripY, contentW - 48, 36, 12);
    ctx.fillStyle = subBg;
    ctx.fill();
    ctx.fillStyle = textMain;
    ctx.font = `600 13.5px ${fontSans}`;
    const bridgeText =
      report.bridgeYears > 0
        ? pack.bridgeBanner.hasGap(
            report.input.retireAge,
            report.input.pensionStartAge,
            report.bridgeYears,
          )
        : pack.bridgeBanner.noGap(report.input.retireAge);
    ctx.fillText(wrapLines(ctx, bridgeText, contentW - 76, 1)[0] ?? '', padX + 38, stripY + 23);

    // 4 Coordinate Tiles
    y += heroH + (isSquare ? 18 : 22);
    const tiles: Array<{ label: string; value: string; tone: string }> = [
      {
        label: pack.poster.tileRetireAge,
        value: `${report.input.retireAge}${pack.ageUnit}`,
        tone: accent.primary,
      },
      {
        label: pack.poster.tileBridgeGap,
        value:
          report.bridgeYears > 0
            ? `${report.bridgeYears} ${pack.yearsUnit}`
            : `0 ${pack.yearsUnit}`,
        tone: dark ? '#FBBF24' : '#D97706',
      },
      {
        label: pack.poster.tileSustainableAge,
        value:
          report.survival.depletionAge !== null
            ? `${report.survival.depletionAge}${pack.ageUnit}`
            : `${report.input.lifeExpectancy}${pack.ageUnit}+`,
        tone: report.survival.depletionAge !== null ? (dark ? '#FB7185' : '#E11D48') : (dark ? '#2DD4BF' : '#0F766E'),
      },
      {
        label:
          privacy === 'zero_money'
            ? pack.poster.tileEarliestAge
            : pack.kpis.sustainableTitle(report.input.retireAge).slice(0, 12),
        value:
          privacy === 'zero_money'
            ? report.reversePlan.earliestSafeRetireAge !== null
              ? `${report.reversePlan.earliestSafeRetireAge}${pack.ageUnit}`
              : '75+'
            : `${fmt(report.atRetire.sustainableMonthlyToday)}${pack.perMonth}`,
        tone: dark ? '#A78BFA' : '#7C3AED',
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
      ctx.fillText(wrapLines(ctx, tile.label, tileW - 28, 1)[0] ?? tile.label, tx + 18, ty + 30);

      ctx.fillStyle = tile.tone;
      ctx.font = `800 ${isSquare ? 24 : 28}px ${fontSans}`;
      ctx.fillText(wrapLines(ctx, tile.value, tileW - 28, 1)[0] ?? tile.value, tx + 18, ty + (isSquare ? 68 : 72));
    });

    const tileRows = Math.ceil(tiles.length / tileCols);
    y += tileRows * tileH + (tileRows - 1) * tileGap + (isSquare ? 18 : 22);

    // Full Lifecycle Curve Card (with Retire & Pension Claim Vertical Markers!)
    const chartH = isSquare ? 186 : 264;
    drawRoundedRect(ctx, padX, y, contentW, chartH, 24);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = textMain;
    ctx.font = `700 15px ${fontSans}`;
    ctx.fillText(pack.poster.curveTitle, padX + 24, y + 32);

    if (privacy === 'zero_money') {
      ctx.fillStyle = textMuted;
      ctx.font = `500 12px ${fontSans}`;
      ctx.textAlign = 'right';
      ctx.fillText(pack.poster.maskedBadge, padX + contentW - 24, y + 32);
      ctx.textAlign = 'left';
    }

    const pts = report.trajectory;
    if (pts.length >= 2) {
      const plotX = padX + 28;
      const plotY = y + 54;
      const plotW = contentW - 56;
      const plotH = chartH - 92;
      const vals = pts.map((p) => p.endAssetsReal);
      const maxV = Math.max(...vals, ...pts.map((p) => p.p90Real), 1000);
      const getX = (i: number) => plotX + (i / (pts.length - 1)) * plotW;
      const getY = (v: number) => plotY + plotH - (Math.max(0, v) / maxV) * plotH;

      // P10..P90 subtle Monte Carlo band
      ctx.beginPath();
      pts.forEach((p, i) => {
        const px = getX(i);
        const py = getY(p.p90Real);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      for (let i = pts.length - 1; i >= 0; i--) {
        ctx.lineTo(getX(i), getY(pts[i].p10Real));
      }
      ctx.closePath();
      ctx.fillStyle = accent.soft;
      ctx.fill();

      // Main baseline line
      ctx.beginPath();
      pts.forEach((p, i) => {
        const px = getX(i);
        const py = getY(p.endAssetsReal);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.strokeStyle = accent.primary;
      ctx.lineWidth = 3.2;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();

      // Vertical markers for retireAge & pensionStartAge
      const drawAgeMarker = (targetAge: number, label: string, color: string) => {
        const idx = pts.findIndex((p) => p.age >= targetAge);
        if (idx < 0) return;
        const mx = getX(idx);
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(mx, plotY);
        ctx.lineTo(mx, plotY + plotH);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = color;
        ctx.font = `700 11px ${fontSans}`;
        ctx.textAlign = mx > plotX + plotW * 0.72 ? 'right' : 'left';
        ctx.fillText(label, mx + (mx > plotX + plotW * 0.72 ? -4 : 4), plotY + 12);
        ctx.textAlign = 'left';
      };

      drawAgeMarker(
        report.input.retireAge,
        pack.chart.retireMarker(report.input.retireAge),
        dark ? '#FBBF24' : '#D97706',
      );
      if (report.input.pensionStartAge > report.input.retireAge) {
        drawAgeMarker(
          report.input.pensionStartAge,
          pack.chart.claimMarker(report.input.pensionStartAge),
          dark ? '#38BDF8' : '#0284C7',
        );
      }

      // X-axis start & end ages
      ctx.fillStyle = textMuted;
      ctx.font = `500 12px ${fontSans}`;
      ctx.fillText(`${report.input.currentAge}${pack.ageUnit}`, plotX, y + chartH - 14);
      ctx.textAlign = 'right';
      ctx.fillText(`${report.input.lifeExpectancy}${pack.ageUnit}`, plotX + plotW, y + chartH - 14);
      ctx.textAlign = 'left';
    }

    // Footer with Scannable QR Code pointing to `/?retire=1&lang=...`
    y += chartH + (isSquare ? 18 : 24);
    const footerH = isSquare ? 132 : 162;
    drawRoundedRect(ctx, padX, y, contentW, footerH, 24);
    ctx.fillStyle = subBg;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1;
    ctx.stroke();

    const qrSize = isSquare ? 102 : 122;
    const qrX = padX + contentW - qrSize - 18;
    const qrY = y + (footerH - qrSize) / 2;
    drawQr(ctx, shareUrl, qrX, qrY, qrSize);

    const textMaxW = contentW - qrSize - 56;
    ctx.fillStyle = textMain;
    ctx.font = `800 ${isSquare ? 20 : 22}px ${fontSans}`;
    ctx.fillText(wrapLines(ctx, pack.poster.qrTitle, textMaxW, 1)[0] ?? pack.poster.qrTitle, padX + 24, y + (isSquare ? 42 : 50));

    ctx.fillStyle = accent.primary;
    ctx.font = `600 ${isSquare ? 14 : 15}px ${fontSans}`;
    const qSub = wrapLines(ctx, pack.poster.qrSub, textMaxW, 2);
    let qy = y + (isSquare ? 68 : 80);
    for (const ln of qSub) {
      ctx.fillText(ln, padX + 24, qy);
      qy += 20;
    }

    ctx.fillStyle = textMuted;
    ctx.font = `500 12px ${fontSans}`;
    const sLines = wrapLines(ctx, pack.poster.footSlogan, textMaxW, 2);
    let sy = y + footerH - (sLines.length > 1 ? 30 : 18);
    for (const ln of sLines) {
      ctx.fillText(ln, padX + 24, sy);
      sy += 16;
    }

    try {
      setPreviewUrl(canvas.toDataURL('image/png'));
    } catch {
      // Ignore
    }
  }, [report, privacy, aspect, theme, lang, currencySymbol, shareUrl, canvasRef, pack]);

  return (
    <div className="flex flex-col items-center gap-2">
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
      {previewUrl ? (
        <img
          data-poster-img
          src={previewUrl}
          alt={pack.badge}
          className={`mx-auto w-auto rounded-2xl shadow-xl ring-1 ring-black/10 dark:ring-white/10 ${
            aspect === 'square' ? 'max-h-[340px] sm:max-h-[400px]' : 'max-h-[420px] sm:max-h-[480px]'
          }`}
        />
      ) : (
        <div
          className={`rounded-2xl bg-zinc-200/60 dark:bg-zinc-900 ${
            aspect === 'square' ? 'h-[320px] w-[320px]' : 'h-[400px] w-[246px]'
          }`}
        />
      )}
      <span className="text-[11px] text-zinc-400 sm:hidden">{pack.poster.longPressHint}</span>
    </div>
  );
}
