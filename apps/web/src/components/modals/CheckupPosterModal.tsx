import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Download, Eye, EyeOff, ImageDown, Moon, ShieldCheck, Sun, X } from 'lucide-react';
import {
  D,
  computeSurvivalSalaryFloor,
  evaluateCareerShockScenario,
  runMonteCarloAndStressTest,
  type Entry,
  type FullRunResponse,
  type Ledger,
  type PrePeriod,
  type StressCheckupReport,
} from '@yuliu/shared';
import { fmtCompactMoney } from '../../lib/format.js';
import { useDismissTransition } from '../../hooks/useDismissTransition.js';
import { usePreferences } from '../../lib/preferences.js';
import { saveCanvasAsPng } from '../../lib/savePosterImage.js';
import { PosterSaveLightbox } from './PosterSaveLightbox.js';

interface CheckupPosterModalProps {
  ledger: Ledger;
  prePeriod: PrePeriod;
  entries: Entry[];
  runData: FullRunResponse;
  precomputedStress?: StressCheckupReport | null;
  onClose: () => void;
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

export function CheckupPosterModal({
  ledger,
  prePeriod,
  entries,
  runData,
  precomputedStress,
  onClose,
}: CheckupPosterModalProps) {
  const { tr, prefs, currencySymbol } = usePreferences();
  const { closing, requestClose, backdropRef, panelRef, panelStyle, backdropStyle } =
    useDismissTransition(onClose);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [desensitized, setDesensitized] = useState(true);
  const [posterTheme, setPosterTheme] = useState<'dark' | 'light'>('dark');
  const [posterStyle, setPosterStyle] = useState<'checkup' | 'career_shield'>('checkup');
  const [previewDataUrl, setPreviewDataUrl] = useState<string>('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [savingPng, setSavingPng] = useState(false);
  const [lightboxData, setLightboxData] = useState<{ dataUrl: string; filename: string } | null>(
    null,
  );

  const stress = useMemo(
    () => precomputedStress ?? runMonteCarloAndStressTest(ledger, prePeriod, entries),
    [precomputedStress, ledger, prePeriod, entries],
  );

  const survivalFloor = useMemo(
    () => computeSurvivalSalaryFloor(ledger, prePeriod, entries),
    [ledger, prePeriod, entries],
  );

  const careerShock = useMemo(
    () =>
      evaluateCareerShockScenario(ledger, prePeriod, entries, {
        kind: 'layoff',
        startMonth: prePeriod.endDate.slice(0, 7),
        gapMonths: 12,
        severanceAmount: survivalFloor.currentMonthlyIncome,
        unemploymentBenefitMonthly: '1800',
        unemploymentBenefitMonths: 6,
        selfPaySocialMonthly: '900',
        cutLivingPct: 20,
        pauseInvestments: true,
      }),
    [ledger, prePeriod, entries, survivalFloor.currentMonthlyIncome],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 750;
    const H = 1120;
    const dpr = 2;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    const lang = prefs.lang;
    const dark = posterTheme === 'dark';
    const bg = dark ? '#09090B' : '#FAF9F6';
    const cardBg = dark ? '#141418' : '#FFFFFF';
    const borderCol = dark ? 'rgba(255,255,255,0.09)' : 'rgba(24,24,27,0.08)';
    const textMain = dark ? '#FAFAFA' : '#18181B';
    const textMuted = dark ? '#A1A1AA' : '#71717A';
    const teal = dark ? '#2DD4BF' : '#0F766E';
    const violet = dark ? '#A78BFA' : '#7C3AED';
    const rose = dark ? '#FB7185' : '#E11D48';

    // Background + Ambient glow
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W * 0.22, 120, 20, W * 0.22, 120, 420);
    glow.addColorStop(0, dark ? 'rgba(45,212,191,0.16)' : 'rgba(15,118,110,0.08)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Brand Header — Geometric Yuliu Cashflow Wave Logo Mark
    drawRoundedRect(ctx, 48, 48, 44, 44, 12);
    const markGrad = ctx.createLinearGradient(48, 48, 92, 92);
    markGrad.addColorStop(0, '#132026');
    markGrad.addColorStop(0.55, '#0E151B');
    markGrad.addColorStop(1, '#171728');
    ctx.fillStyle = markGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(45,212,191,0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Mini ascending wave inside badge (48..92 x 48..92)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(56, 78);
    ctx.bezierCurveTo(62, 78, 64, 71, 68, 73);
    ctx.bezierCurveTo(73, 75, 76, 63, 83, 60);
    const lineGrad = ctx.createLinearGradient(56, 78, 83, 60);
    lineGrad.addColorStop(0, '#2DD4BF');
    lineGrad.addColorStop(0.6, '#34D399');
    lineGrad.addColorStop(1, '#A5B4FC');
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(83, 60, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(45,212,191,0.28)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(83, 60, 2.3, 0, Math.PI * 2);
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.fillStyle = textMain;
    ctx.font = 'bold 24px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(
      posterStyle === 'career_shield'
        ? lang === 'en-US'
          ? 'Yuliu · Career Shield Card'
          : lang === 'ja-JP'
            ? '予流 · キャリア底力カード'
            : lang === 'ko-KR'
              ? '예류 · 커리어 방어력 카드'
              : lang === 'zh-TW'
                ? '預流 · 職場底氣籤'
                : '预流 · 职场底气签'
        : lang === 'en-US'
          ? 'Yuliu · Future Cashflow Checkup'
          : lang === 'ja-JP'
            ? '予流 · 将来キャッシュフロー診断'
            : lang === 'ko-KR'
              ? '예류 · 미래 현금흐름 진단 리포트'
              : lang === 'zh-TW'
                ? '預流 · 未來財務健檢報告'
                : '预流 · 未来财务体检报告',
      106,
      70,
    );

    const privacyTag =
      lang === 'en-US'
        ? 'Private Mode (Amounts Masked)'
        : lang === 'ja-JP'
          ? '金額非表示モード'
          : lang === 'ko-KR'
            ? '금액 비공개 모드'
            : lang === 'zh-TW'
              ? '隱私脫敏模式'
              : '隐私脱敏模式';
    ctx.fillStyle = textMuted;
    ctx.font = '15px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(
      posterStyle === 'career_shield'
        ? `${desensitized ? privacyTag : tr(ledger.name)} · ${
            lang === 'en-US'
              ? 'Real Ledger Stress Proof · Zero Fear-Mongering'
              : lang === 'ja-JP'
                ? '実帳簿ベース試算 · 煽りなし'
                : lang === 'ko-KR'
                  ? '실제 가계부 기반 시뮬레이션'
                  : lang === 'zh-TW'
                    ? '真實帳本推演 · 不販賣焦慮'
                    : '真实账本推演 · 不贩卖焦虑'
          }`
        : `${desensitized ? privacyTag : tr(ledger.name)} · ${tr(`${ledger.horizonMonths} 个月`)} · ${prefs.currency} (${currencySymbol})`,
      106,
      94,
    );

    if (posterStyle === 'career_shield') {
      const runwayUnit =
        lang === 'en-US' ? ' days' : lang === 'ko-KR' ? '일' : lang === 'ja-JP' ? '日' : ' 天';
      const runwayDays = careerShock.runwayDays;
      const runwayMonths = (runwayDays / 30).toFixed(1);
      const curFloorPct =
        survivalFloor.currentFloorRatioPct !== null
          ? Math.round(survivalFloor.currentFloorRatioPct)
          : null;
      const postFloorPct =
        survivalFloor.postDebtFloorRatioPct !== null
          ? Math.round(survivalFloor.postDebtFloorRatioPct)
          : null;
      const safeCutPct =
        curFloorPct !== null ? Math.max(0, 100 - curFloorPct) : null;

      // 1. Hero Runway Card
      drawRoundedRect(ctx, 48, 126, W - 96, 232, 26);
      ctx.fillStyle = cardBg;
      ctx.fill();
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Badge pill
      drawRoundedRect(ctx, 76, 152, 240, 32, 16);
      ctx.fillStyle = dark ? 'rgba(45,212,191,0.16)' : 'rgba(15,118,110,0.10)';
      ctx.fill();
      ctx.fillStyle = teal;
      ctx.font = 'bold 14px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(
        lang === 'en-US'
          ? 'Layoff & Pay-Cut Cushion'
          : lang === 'ja-JP'
            ? 'リストラ・減給耐性テスト'
            : lang === 'ko-KR'
              ? '퇴사·감봉 버팀력 테스트'
              : lang === 'zh-TW'
                ? '抗裁員 / 抗降薪實測底氣'
                : '抗裁员 / 抗降薪实测底气',
        92,
        173,
      );

      // Big Runway Number
      ctx.fillStyle = runwayDays >= 180 ? teal : runwayDays >= 90 ? violet : rose;
      ctx.font = '900 68px system-ui, sans-serif';
      ctx.fillText(
        `${runwayDays}${careerShock.solventEntireHorizon ? '+' : ''}${runwayUnit}`,
        76,
        258,
      );

      // Sub badge next to big number
      ctx.fillStyle = textMuted;
      ctx.font = '600 18px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(
        lang === 'en-US'
          ? `~${runwayMonths} months calm transition (with N+1 + lean mode)`
          : lang === 'ja-JP'
            ? `約 ${runwayMonths} ヶ月分の転職・再起バッファ（退職金＋節約込）`
            : lang === 'ko-KR'
              ? `약 ${runwayMonths}개월 이직 버퍼 (퇴직금+지출 절감 포함)`
              : lang === 'zh-TW'
                ? `約 ${runwayMonths} 個月從容轉身窗口（含 N+1 + 失業金 + 壓縮開支）`
                : `约 ${runwayMonths} 个月从容转身窗口（含 N+1 + 失业金 + 压缩开支）`,
        76,
        294,
      );

      const shieldMotto =
        lang === 'en-US'
          ? runwayDays >= 365
            ? '1+ year runway — pivot or negotiate on your own terms.'
            : runwayDays >= 180
              ? 'Half-year cushion — say no to panic offers.'
              : runwayDays >= 90
                ? 'One-quarter cushion — trim debt and expand margin.'
                : 'Clarity beats fear — start building your safety runway today.'
          : lang === 'ja-JP'
            ? runwayDays >= 180
              ? '焦らず次のキャリアを選べる十分な安全マージン'
              : '数字を見える化した今が、防衛ラインを厚くする第一歩'
            : lang === 'ko-KR'
              ? runwayDays >= 180
                ? '조급함 없이 다음 커리어를 선택할 수 있는 든든한 여유'
                : '숫자를 정확히 아는 순간, 막연한 불안은 풀 수 있는 계산이 됩니다'
              : lang === 'zh-TW'
                ? runwayDays >= 365
                  ? '「手握一年底氣，換賽道不必慌」'
                  : runwayDays >= 180
                    ? '「半年從容求職窗，拒絕盲目妥協」'
                    : runwayDays >= 90
                      ? '「守住一季緩衝帶，先降負債再提速」'
                      : '「看清紅線即起點，立刻啟動防斷流」'
                : runwayDays >= 365
                  ? '「手握一年底气，换赛道不必慌」'
                  : runwayDays >= 180
                    ? '「半年从容求职窗，拒绝盲目妥协」'
                    : runwayDays >= 90
                      ? '「守住一季缓冲带，先降负债再提速」'
                      : '「看清红线即起点，立刻启动防断流」';
      ctx.fillStyle = textMain;
      ctx.font = 'bold 21px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(shieldMotto, 76, 334);

      // 2. Three Anti-Anxiety Metrics
      const shieldMetrics = [
        {
          label:
            lang === 'en-US'
              ? 'Survival Floor'
              : lang === 'ja-JP'
                ? '最低限の必要月収'
                : lang === 'ko-KR'
                  ? '생존 최소 월급'
                  : lang === 'zh-TW'
                    ? '保命最低月薪'
                    : '保命最低月薪',
          value: desensitized
            ? curFloorPct !== null
              ? `${curFloorPct}%`
              : '--'
            : fmtCompactMoney(survivalFloor.currentSurvivalFloor),
          sub: desensitized
            ? lang === 'en-US'
              ? 'of current salary'
              : lang === 'ja-JP'
                ? '現在月収の割合'
                : lang === 'ko-KR'
                  ? '현재 월급 대비'
                  : lang === 'zh-TW'
                    ? '僅需現薪比例'
                    : '仅需现薪比例'
            : curFloorPct !== null
              ? tr(`约现薪 ${curFloorPct}%`)
              : tr('月必需+月供'),
          accent: textMain,
        },
        {
          label:
            lang === 'en-US'
              ? 'Post-Debt Floor'
              : lang === 'ja-JP'
                ? '完済後の必要月収'
                : lang === 'ko-KR'
                  ? '무부채 생존 월급'
                  : lang === 'zh-TW'
                    ? '無債後保命月薪'
                    : '无债后保命月薪',
          value: desensitized
            ? postFloorPct !== null
              ? `${postFloorPct}%`
              : '--'
            : fmtCompactMoney(survivalFloor.postDebtSurvivalFloor),
          sub:
            curFloorPct !== null && postFloorPct !== null && curFloorPct > postFloorPct
              ? lang === 'en-US'
                ? `-${curFloorPct - postFloorPct}pt freer debt-free`
                : lang === 'ja-JP'
                  ? `完済で -${curFloorPct - postFloorPct}% 軽荷`
                  : lang === 'ko-KR'
                    ? `완납 시 -${curFloorPct - postFloorPct}%p 경감`
                    : lang === 'zh-TW'
                      ? `清債後立降 ${curFloorPct - postFloorPct}%`
                      : `清债后立降 ${curFloorPct - postFloorPct}%`
              : tr('无月供纯刚需'),
          accent: teal,
        },
        {
          label:
            lang === 'en-US'
              ? 'Pay-Cut Cushion'
              : lang === 'ja-JP'
                ? '減給耐性マージン'
                : lang === 'ko-KR'
                  ? '감봉 버팀 여유'
                  : lang === 'zh-TW'
                    ? '抗降薪安全墊'
                    : '抗降薪安全垫',
          value:
            safeCutPct !== null
              ? `-${safeCutPct}%`
              : `+${careerShock.hemorrhageKitExtraDays}${lang === 'en-US' ? 'd' : '天'}`,
          sub:
            careerShock.hemorrhageKitExtraDays > 0
              ? lang === 'en-US'
                ? `Lean kit adds +${careerShock.hemorrhageKitExtraDays}d`
                : lang === 'ja-JP'
                  ? `止血モード +${careerShock.hemorrhageKitExtraDays}日`
                  : lang === 'ko-KR'
                    ? `지출 절감 시 +${careerShock.hemorrhageKitExtraDays}일`
                    : lang === 'zh-TW'
                      ? `止血包額外多扛 +${careerShock.hemorrhageKitExtraDays}天`
                      : `止血包额外多扛 +${careerShock.hemorrhageKitExtraDays}天`
              : tr('降薪不破生存线'),
          accent: violet,
        },
      ];

      const sCardW = (W - 96 - 24) / 3;
      shieldMetrics.forEach((m, i) => {
        const cx = 48 + i * (sCardW + 12);
        drawRoundedRect(ctx, cx, 382, sCardW, 152, 22);
        ctx.fillStyle = cardBg;
        ctx.fill();
        ctx.strokeStyle = borderCol;
        ctx.stroke();

        ctx.fillStyle = textMuted;
        ctx.font = '500 15px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText(m.label, cx + 20, 418);

        ctx.fillStyle = m.accent;
        ctx.font = 'bold 34px system-ui, sans-serif';
        ctx.fillText(m.value, cx + 20, 470);

        ctx.fillStyle = textMuted;
        ctx.font = '13px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText(m.sub, cx + 20, 506);
      });

      // 3. Survival Floor Comparison Visual Bars
      drawRoundedRect(ctx, 48, 558, W - 96, 286, 26);
      ctx.fillStyle = cardBg;
      ctx.fill();
      ctx.strokeStyle = borderCol;
      ctx.stroke();

      ctx.fillStyle = textMain;
      ctx.font = 'bold 18px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(
        lang === 'en-US'
          ? 'My Survival Salary Floor (Lower = More Career Freedom)'
          : lang === 'ja-JP'
            ? '生存に必要な月収ライン比較（低いほど自由）'
            : lang === 'ko-KR'
              ? '생존 최소 월급 비교 (낮을수록 커리어 자유도 ↑)'
              : lang === 'zh-TW'
                ? '我的保命最低月薪對比（越低，選擇權越大）'
                : '我的保命最低月薪对比（越低，选择权越大）',
        76,
        598,
      );

      const barRows = [
        {
          label:
            lang === 'en-US'
              ? 'Current Income Baseline'
              : lang === 'ja-JP'
                ? '現在の月収ベース'
                : lang === 'ko-KR'
                  ? '현재 월급 기준'
                  : lang === 'zh-TW'
                    ? '當前月薪基準'
                    : '当前月薪基准',
          pct: 100,
          color: dark ? '#3F3F46' : '#D4D4D8',
          valText: desensitized
            ? '100%'
            : fmtCompactMoney(survivalFloor.currentMonthlyIncome),
        },
        {
          label:
            lang === 'en-US'
              ? 'Current Survival Floor (Living + Debt)'
              : lang === 'ja-JP'
                ? '現在の最低防衛ライン（生活＋返済）'
                : lang === 'ko-KR'
                  ? '현재 생존 마지노선 (생활+부채)'
                  : lang === 'zh-TW'
                    ? '當前保命紅線（剛需 + 月供）'
                    : '当前保命红线（刚需 + 月供）',
          pct: Math.min(100, Math.max(8, curFloorPct ?? 65)),
          color: '#F59E0B',
          valText: desensitized
            ? `${curFloorPct ?? '--'}%`
            : fmtCompactMoney(survivalFloor.currentSurvivalFloor),
        },
        {
          label:
            lang === 'en-US'
              ? 'Post-Debt Freedom Floor (Living Only)'
              : lang === 'ja-JP'
                ? '完済後の身軽ライン（生活費のみ）'
                : lang === 'ko-KR'
                  ? '완납 후 자유 마지노선 (순수 생활비)'
                  : lang === 'zh-TW'
                    ? '清債後輕盈底線（純剛需）'
                    : '清债后轻盈底线（纯刚需）',
          pct: Math.min(100, Math.max(8, postFloorPct ?? 35)),
          color: teal,
          valText: desensitized
            ? `${postFloorPct ?? '--'}%`
            : fmtCompactMoney(survivalFloor.postDebtSurvivalFloor),
        },
      ];

      const barTrackX = 76;
      const barTrackW = W - 152;
      barRows.forEach((row, idx) => {
        const y = 634 + idx * 62;
        ctx.fillStyle = textMuted;
        ctx.font = '500 14px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(row.label, barTrackX, y);
        ctx.fillStyle = textMain;
        ctx.font = 'bold 14px system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(row.valText, barTrackX + barTrackW, y);
        ctx.textAlign = 'left';

        drawRoundedRect(ctx, barTrackX, y + 10, barTrackW, 18, 9);
        ctx.fillStyle = dark ? 'rgba(255,255,255,0.06)' : 'rgba(24,24,27,0.06)';
        ctx.fill();

        drawRoundedRect(ctx, barTrackX, y + 10, Math.max(24, (barTrackW * row.pct) / 100), 18, 9);
        ctx.fillStyle = row.color;
        ctx.fill();
      });

      ctx.fillStyle = textMuted;
      ctx.font = '13px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(
        lang === 'en-US'
          ? 'When you know your real survival floor, career anxiety becomes solvable math.'
          : lang === 'ja-JP'
            ? '本当の最低ラインが分かれば、漠然とした不安は解ける計算に変わる。'
            : lang === 'ko-KR'
              ? '진짜 생존 마지노선을 알면, 막연한 불안은 풀 수 있는 산수가 됩니다.'
              : lang === 'zh-TW'
                ? '看清真正保命所需的數字，職場焦慮就會從情緒變成可解的算術題。'
                : '看清真正保命所需的数字，职场焦虑就会从情绪变成可解的算术题。',
        76,
        822,
      );

      // 4. Four-Don'ts Public Charter Card
      drawRoundedRect(ctx, 48, 868, W - 96, 130, 24);
      ctx.fillStyle = cardBg;
      ctx.fill();
      ctx.strokeStyle = borderCol;
      ctx.stroke();

      ctx.fillStyle = teal;
      ctx.font = 'bold 15px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(
        lang === 'en-US'
          ? 'Yuliu Public Charter · Privacy-First Local Math'
          : lang === 'ja-JP'
            ? '予流の4つの誓い · ローカル計算・プライバシー優先'
            : lang === 'ko-KR'
              ? '예류 4가지 원칙 · 로컬 계산 & 프라이버시 우선'
              : lang === 'zh-TW'
                ? '預流四不做原則 · 純本地算力隱私優先'
                : '预流四不做原则 · 纯本地算力隐私优先',
        76,
        904,
      );

      const pillars =
        lang === 'en-US'
          ? ['No Loan Ads', 'No Fear-Selling Courses', 'No Panic Clickbait', '100% Identity-Checked']
          : lang === 'ja-JP'
            ? ['ローン勧誘なし', '高額商材なし', '不安煽りなし', '恒等式100%整合']
            : lang === 'ko-KR'
              ? ['대출 광고 없음', '불안 마케팅 강의 없음', '공포 조장 없음', '항등식 100% 검증']
              : lang === 'zh-TW'
                ? ['不導流網貸', '不賣理財課', '不販賣焦慮', '恆等式 100% 核平']
                : ['不导流网贷', '不卖理财课', '不贩卖焦虑', '恒等式 100% 核平'];
      const pW = (W - 152 - 24) / 4;
      pillars.forEach((txt, i) => {
        const px = 76 + i * (pW + 8);
        drawRoundedRect(ctx, px, 924, pW, 48, 12);
        ctx.fillStyle = dark ? 'rgba(255,255,255,0.05)' : 'rgba(24,24,27,0.04)';
        ctx.fill();
        ctx.fillStyle = textMain;
        ctx.font = '600 13px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(txt, px + pW / 2, 953);
      });
      ctx.textAlign = 'left';

      // Footer Watermark
      ctx.fillStyle = textMuted;
      ctx.font = '14px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        lang === 'en-US'
          ? 'Generated locally by Yuliu · Exact daily cashflow forecasting, zero sales pitch'
          : lang === 'ja-JP'
            ? '予流 Yuliu ローカル推算エンジンにより生成 · 毎日の資金繰りを見通す'
            : lang === 'ko-KR'
              ? '예류 Yuliu 로컬 예측 엔진으로 생성 · 미래 현금흐름을 하루 단위로 계산'
              : lang === 'zh-TW'
                ? '由「預流 Yuliu」本地現金流時點推演引擎產生 · 算清未來每一天，絕不說教'
                : '由「预流 Yuliu」本地现金流时点推演引擎生成 · 算清未来每一天，绝不说教',
        W / 2,
        1064,
      );

      try {
        setPreviewDataUrl(canvas.toDataURL('image/png'));
      } catch {
        // Ignore
      }
      return;
    }

    // Grade Hero Card
    drawRoundedRect(ctx, 48, 126, W - 96, 200, 26);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Grade Pill
    const grad = ctx.createLinearGradient(78, 158, 198, 286);
    if (stress.grade === 'S' || stress.grade === 'A') {
      grad.addColorStop(0, '#14B8A6');
      grad.addColorStop(1, '#0F766E');
    } else if (stress.grade === 'B') {
      grad.addColorStop(0, '#8B5CF6');
      grad.addColorStop(1, '#4F46E5');
    } else {
      grad.addColorStop(0, '#F59E0B');
      grad.addColorStop(1, '#E11D48');
    }
    drawRoundedRect(ctx, 78, 158, 124, 134, 24);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.fillText(stress.grade, 140, 236);
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText(`${stress.score} / 100`, 140, 272);

    ctx.textAlign = 'left';
    ctx.fillStyle = textMuted;
    ctx.font = '600 16px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(tr('账本抗压防弹评级'), 230, 186);

    ctx.fillStyle = textMain;
    ctx.font = 'bold 26px "PingFang SC", "Microsoft YaHei", sans-serif';
    const headline =
      lang === 'en-US'
        ? stress.grade === 'S'
          ? 'Bulletproof Cashflow Foundation'
          : stress.grade === 'A'
            ? 'Resilient & Steady Cashflow'
            : stress.grade === 'B'
              ? 'Manageable with Minor Tight Spots'
              : 'Watch Tight Cash Windows Ahead'
        : lang === 'ja-JP'
          ? stress.grade === 'S' || stress.grade === 'A'
            ? '堅牢なキャッシュフロー基盤'
            : '資金逼迫の時期に要注意'
          : lang === 'ko-KR'
            ? stress.grade === 'S' || stress.grade === 'A'
              ? '탄탄한 방탄 현금흐름 기반'
              : '자금 경색 구간 사전 대비 필요'
            : tr(
                stress.grade === 'S'
                  ? '穿越周期的防弹级底盘'
                  : stress.grade === 'A'
                    ? '稳健增长，抗风险优秀'
                    : stress.grade === 'B'
                      ? '常规路径安全，略有压力窗'
                      : '存在资金紧绷节点，需提前布防',
              );
    ctx.fillText(headline, 230, 224);

    const shockAmtStr = fmtCompactMoney(stress.emergencyShocks[1]?.amount ?? 30000);
    const shockPassed = Boolean(stress.emergencyShocks[1]?.survives);
    ctx.fillStyle = textMuted;
    ctx.font = '16px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(
      lang === 'en-US'
        ? `Emergency ${shockAmtStr} Shock: ${shockPassed ? 'PASSED (Solvent)' : 'Cash Gap Detected'}`
        : lang === 'ja-JP'
          ? `突発 ${shockAmtStr} テスト：${shockPassed ? '合格（黒字維持）' : '資金不足リスク'}`
          : lang === 'ko-KR'
            ? `돌발 ${shockAmtStr} 테스트: ${shockPassed ? '통과 (흑자 유지)' : '자금 부족 위험'}`
            : lang === 'zh-TW'
              ? `突發 ${shockAmtStr} 應急測試：${shockPassed ? '通過（不穿底）' : '存在資金缺口'}`
              : `突发 ${shockAmtStr} 应急测试：${shockPassed ? '通过（不穿底）' : '存在资金缺口'}`,
      230,
      260,
    );
    ctx.fillText(
      lang === 'en-US'
        ? `Cashflow Identity Check: ${runData.run.identityCheck.passed ? '100% Verified' : 'Needs Review'}`
        : lang === 'ja-JP'
          ? `恒等式チェック：${runData.run.identityCheck.passed ? '100% 整合済' : '要確認'}`
          : lang === 'ko-KR'
            ? `현금흐름 항등식 검증: ${runData.run.identityCheck.passed ? '100% 일치' : '확인 필요'}`
            : lang === 'zh-TW'
              ? `逐期現金流恆等式校驗：${runData.run.identityCheck.passed ? '100% 核平' : '需核對'}`
              : `逐期现金流恒等式校验：${runData.run.identityCheck.passed ? '100% 核平' : '需核对'}`,
      230,
      288,
    );

    const runwayUnit =
      lang === 'en-US' ? ' d' : lang === 'ko-KR' ? '일' : lang === 'ja-JP' ? '日' : ' 天';
    const goalOddsSub =
      lang === 'en-US'
        ? '500-path odds to reach goal'
        : lang === 'ja-JP'
          ? '500回試算の目標達成確率'
          : lang === 'ko-KR'
            ? '500회 시뮬레이션 목표 달성률'
            : lang === 'zh-TW'
              ? '達成既定財富目標勝率'
              : '达成既定财富目标胜率';
    const wealthMultSub =
      lang === 'en-US'
        ? 'Ending Net Worth / Start Cash'
        : lang === 'ja-JP'
          ? '期末純資産 ÷ 開始残高'
          : lang === 'ko-KR'
            ? '기말 순자산 / 시작 현금'
            : lang === 'zh-TW'
              ? '期末淨資產 / 起始現金'
              : '期末净资产 / 起始现金';

    // 3 Metric Cards Row
    const metrics = [
      {
        label:
          lang === 'en-US'
            ? 'Survival Runway'
            : lang === 'ja-JP'
              ? '断収時の生存日数'
              : lang === 'ko-KR'
                ? '무소득 생존 기간'
                : lang === 'zh-TW'
                  ? '斷薪生存跑道'
                  : '断薪生存跑道',
        value: `${stress.runwayDaysLean}${stress.runwayCapped ? '+' : ''}${runwayUnit}`,
        sub:
          lang === 'en-US'
            ? `~${(stress.runwayDaysLean / 30).toFixed(1)} mo safety cushion`
            : lang === 'ja-JP'
              ? `約 ${(stress.runwayDaysLean / 30).toFixed(1)} ヶ月分の余力`
              : lang === 'ko-KR'
                ? `약 ${(stress.runwayDaysLean / 30).toFixed(1)}개월 안전 마진`
                : lang === 'zh-TW'
                  ? `約 ${(stress.runwayDaysLean / 30).toFixed(1)} 個月安全墊`
                  : `约 ${(stress.runwayDaysLean / 30).toFixed(1)} 个月安全垫`,
        accent: teal,
      },
      {
        label: tr('蒙特卡洛目标胜率'),
        value:
          stress.monteCarlo.goalSuccessRatePct !== null
            ? `${stress.monteCarlo.goalSuccessRatePct}%`
            : runData.run.summary.firstNegativeDate
              ? lang === 'en-US'
                ? 'Deficit'
                : lang === 'ja-JP'
                  ? '不足あり'
                  : lang === 'ko-KR'
                    ? '적자 발생'
                    : tr('有穿底')
              : '100%',
        sub: stress.monteCarlo.goalAmount
          ? desensitized
            ? goalOddsSub
            : `${tr('目标')} ${fmtCompactMoney(stress.monteCarlo.goalAmount)}`
          : tr('全程不穿底'),
        accent: violet,
      },
      {
        label: desensitized
          ? lang === 'en-US'
            ? 'Wealth Multiple'
            : lang === 'ja-JP'
              ? '純資産成長倍率'
              : lang === 'ko-KR'
                ? '자산 성장 배율'
                : lang === 'zh-TW'
                  ? '週期財富倍率'
                  : '周期财富倍率'
          : tr('期末总净资产'),
        value: desensitized
          ? (() => {
              const s = Math.max(1000, D(ledger.startingCash).toNumber());
              const f = Math.max(0, D(runData.run.summary.finalNetWorth ?? runData.run.summary.finalBalance).toNumber());
              return `${(f / s).toFixed(1)}x`;
            })()
          : fmtCompactMoney(runData.run.summary.finalNetWorth ?? runData.run.summary.finalBalance),
        sub: desensitized
          ? wealthMultSub
          : `${tr('可花')} ${fmtCompactMoney(runData.run.summary.globalMinAvailableBuffer)}`,
        accent: textMain,
      },
    ];

    const cardW = (W - 96 - 24) / 3;
    metrics.forEach((m, i) => {
      const cx = 48 + i * (cardW + 12);
      drawRoundedRect(ctx, cx, 350, cardW, 148, 22);
      ctx.fillStyle = cardBg;
      ctx.fill();
      ctx.strokeStyle = borderCol;
      ctx.stroke();

      ctx.fillStyle = textMuted;
      ctx.font = '500 15px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(m.label, cx + 22, 386);

      ctx.fillStyle = m.accent;
      ctx.font = 'bold 34px system-ui, sans-serif';
      ctx.fillText(m.value, cx + 22, 438);

      ctx.fillStyle = textMuted;
      ctx.font = '13px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(m.sub, cx + 22, 472);
    });

    // Trajectory Silhouette Card
    drawRoundedRect(ctx, 48, 522, W - 96, 320, 26);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.stroke();

    ctx.fillStyle = textMain;
    ctx.font = 'bold 18px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(
      lang === 'en-US'
        ? 'Net Worth Silhouette (P10–P90 Volatility Fan)'
        : lang === 'ja-JP'
          ? '将来純資産シルエット（P10–P90 変動幅）'
          : lang === 'ko-KR'
            ? '미래 순자산 실루엣 (P10–P90 변동 구간)'
            : lang === 'zh-TW'
              ? '未來淨資產走勢剪影（含 P10–P90 市場波動扇形）'
              : '未来净资产走势剪影（含 P10–P90 市场波动扇形）',
      76,
      562,
    );
    ctx.fillStyle = textMuted;
    ctx.font = '14px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(
      desensitized
        ? lang === 'en-US'
          ? 'Axis amounts masked for privacy · True trajectory shape'
          : lang === 'ja-JP'
            ? '縦軸の金額は非表示・リアルな推移フォルムのみ表示'
            : lang === 'ko-KR'
              ? '세로축 금액 숨김 · 실제 추이 형태만 표시'
              : lang === 'zh-TW'
                ? '縱軸金額已隱去 · 僅展示真實形態與趨勢'
                : '纵轴金额已隐去 · 仅展示真实形态与趋势'
        : `${prefs.currency} (${currencySymbol})`,
      76,
      588,
    );

    const series = stress.monteCarlo.series;
    if (series.length >= 2) {
      const plotX = 76;
      const plotY = 612;
      const plotW = W - 152;
      const plotH = 195;

      const allVals = series.flatMap((s) => [s.p10NetWorth, s.p90NetWorth]);
      const minV = Math.min(...allVals, 0);
      const maxV = Math.max(...allVals, 1);
      const span = Math.max(maxV - minV, 1);

      const toX = (idx: number) => plotX + (idx / (series.length - 1)) * plotW;
      const toY = (v: number) => plotY + plotH - ((v - minV) / span) * plotH;

      // P10..P90 Fan Band
      ctx.beginPath();
      series.forEach((pt, idx) => {
        const x = toX(idx);
        const y = toY(pt.p90NetWorth);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      for (let idx = series.length - 1; idx >= 0; idx--) {
        ctx.lineTo(toX(idx), toY(series[idx].p10NetWorth));
      }
      ctx.closePath();
      ctx.fillStyle = dark ? 'rgba(139,92,246,0.22)' : 'rgba(124,58,237,0.14)';
      ctx.fill();

      // P50 Bold Median Line
      ctx.beginPath();
      series.forEach((pt, idx) => {
        const x = toX(idx);
        const y = toY(pt.p50NetWorth);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = teal;
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Baseline grid hints
      ctx.fillStyle = textMuted;
      ctx.font = '13px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(
        lang === 'en-US'
          ? 'Start'
          : lang === 'ja-JP'
            ? '開始日'
            : lang === 'ko-KR'
              ? '시작일'
              : lang === 'zh-TW'
                ? '起算日'
                : '起算日',
        plotX,
        plotY + plotH + 22,
      );
      ctx.textAlign = 'right';
      ctx.fillText(tr(`第 ${ledger.horizonMonths} 月`), plotX + plotW, plotY + plotH + 22);
      ctx.textAlign = 'left';
    }

    // Milestones Strip Card
    drawRoundedRect(ctx, 48, 864, W - 96, 134, 24);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.stroke();

    ctx.fillStyle = textMuted;
    ctx.font = '600 15px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(tr('关键里程碑'), 76, 898);

    const msList = (runData.run.summary.milestones ?? []).slice(0, 3);
    if (msList.length === 0) {
      ctx.fillStyle = textMain;
      ctx.font = '16px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(tr('全周期现金流安全，始终守住应急备用金底线'), 76, 944);
    } else {
      const mW = (W - 152) / Math.max(1, msList.length);
      msList.forEach((ms, i) => {
        const mx = 76 + i * mW;
        ctx.fillStyle = ms.kind === 'min_cash' ? rose : ms.kind === 'investment_goal' ? violet : teal;
        ctx.font = 'bold 20px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText(tr(ms.title).slice(0, 18), mx, 940);
        ctx.fillStyle = textMuted;
        ctx.font = '14px system-ui, sans-serif';
        ctx.fillText(
          ms.periodIndex === 0 ? tr('过渡期') : `${tr(`第 ${ms.periodIndex} 月`)} (${ms.monthKey})`,
          mx,
          968,
        );
      });
    }

    // Footer Watermark
    ctx.fillStyle = textMuted;
    ctx.font = '14px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      lang === 'en-US'
        ? 'Generated locally by Yuliu · Exact daily cashflow forecasting, zero sales pitch'
        : lang === 'ja-JP'
          ? '予流 Yuliu ローカル推算エンジンにより生成 · 毎日の資金繰りを見通す'
          : lang === 'ko-KR'
            ? '예류 Yuliu 로컬 예측 엔진으로 생성 · 미래 현금흐름을 하루 단위로 계산'
            : lang === 'zh-TW'
              ? '由「預流 Yuliu」本地現金流時點推演引擎產生 · 算清未來每一天，絕不說教'
              : '由「预流 Yuliu」本地现金流时点推演引擎生成 · 算清未来每一天，绝不说教',
      W / 2,
      1064,
    );

    try {
      setPreviewDataUrl(canvas.toDataURL('image/png'));
    } catch {
      // Ignore
    }
  }, [
    ledger,
    runData,
    stress,
    survivalFloor,
    careerShock,
    desensitized,
    posterTheme,
    posterStyle,
    prefs.lang,
    prefs.currency,
    currencySymbol,
    tr,
  ]);

  const handleDownload = async () => {
    const canvas = canvasRef.current;
    if (!canvas || savingPng) return;
    setSavingPng(true);
    try {
      const prefix =
        posterStyle === 'career_shield'
          ? prefs.lang === 'en-US'
            ? `Yuliu_Career_Shield_${careerShock.runwayDays}d_${desensitized ? 'Private' : 'Full'}`
            : prefs.lang === 'ja-JP'
              ? `予流キャリア底力_${careerShock.runwayDays}日_${desensitized ? '金額非表示' : '詳細'}`
              : prefs.lang === 'ko-KR'
                ? `예류커리어방어력_${careerShock.runwayDays}일_${desensitized ? '비공개' : '전체'}`
                : `预流职场底气签_${careerShock.runwayDays}天_${desensitized ? '脱敏版' : ledger.name}`
          : prefs.lang === 'en-US'
            ? `Yuliu_Checkup_Grade_${stress.grade}_${desensitized ? 'Private' : 'Full'}`
            : prefs.lang === 'ja-JP'
              ? `予流診断_${stress.grade}ランク_${desensitized ? '金額非表示' : '詳細'}`
              : prefs.lang === 'ko-KR'
                ? `예류진단_${stress.grade}등급_${desensitized ? '비공개' : '전체'}`
                : `预流财务体检_${stress.grade}级_${desensitized ? '脱敏版' : ledger.name}`;
      const filename = `${prefix}.png`;
      const outcome = await saveCanvasAsPng(
        canvas,
        filename,
        posterStyle === 'career_shield' ? tr('职场底气签') : tr('高颜值财务体检海报'),
      );
      if (outcome.status === 'fallback_preview') {
        setLightboxData({ dataUrl: outcome.dataUrl, filename });
      } else if (outcome.status === 'downloaded' || outcome.status === 'shared') {
        setSavedNotice(true);
        window.setTimeout(() => setSavedNotice(false), 2200);
      }
    } finally {
      setSavingPng(false);
    }
  };

  return (
    <>
      <div
        ref={backdropRef}
        style={backdropStyle}
        onClick={requestClose}
        className={`${closing ? 'animate-backdrop-out' : 'animate-backdrop-in'} duo-modal-backdrop mobile-sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-zinc-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4`}
      >
      <div
        ref={(el) => {
          panelRef.current = el;
        }}
        style={panelStyle}
        onClick={(e) => e.stopPropagation()}
        className={`${closing ? 'animate-slide-down-sheet sm:animate-modal-pop-out' : 'animate-slide-up-sheet sm:animate-pop-in'} mobile-sheet-panel surface-elevated flex max-h-[78dvh] w-full flex-col overflow-hidden rounded-t-3xl sm:max-h-[88dvh] sm:max-w-[540px] sm:rounded-2xl`}
      >
        <div data-sheet-handle className="shrink-0">
          <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
            <span className="h-1 w-10 rounded-full bg-zinc-300 dark:bg-zinc-700" />
          </div>
          <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <ImageDown className="h-4 w-4 text-teal-600 dark:text-teal-400" />
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                高颜值财务体检海报
              </h3>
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

        {/* Controls */}
        <div className="space-y-2 border-b border-zinc-100 bg-zinc-50/70 px-5 py-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900/50">
          <div className="grid grid-cols-2 rounded-xl bg-zinc-200/70 p-0.5 dark:bg-zinc-800">
            <button
              type="button"
              onClick={() => setPosterStyle('checkup')}
              className={`btn-press inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                posterStyle === 'checkup'
                  ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-900 dark:text-zinc-100'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              <ImageDown className="h-3.5 w-3.5" />
              <span>财务体检签</span>
            </button>
            <button
              type="button"
              onClick={() => setPosterStyle('career_shield')}
              className={`btn-press inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                posterStyle === 'career_shield'
                  ? 'bg-white text-teal-700 shadow-2xs dark:bg-zinc-900 dark:text-teal-300'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>职场底气签</span>
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setDesensitized((v) => !v)}
            className={`btn-press inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-medium ${
              desensitized
                ? 'bg-teal-600 text-white'
                : 'bg-white text-zinc-700 ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-200 dark:ring-zinc-700'
            }`}
          >
            {desensitized ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span>{desensitized ? '隐私脱敏已开启（隐藏具体金额）' : '显示完整金额'}</span>
          </button>

          <div className="flex rounded-lg bg-zinc-200/70 p-0.5 dark:bg-zinc-800">
            <button
              type="button"
              onClick={() => setPosterTheme('dark')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium ${
                posterTheme === 'dark'
                  ? 'bg-zinc-900 text-white'
                  : 'text-zinc-600 dark:text-zinc-300'
              }`}
            >
              <Moon className="h-3 w-3" />
              暗黑
            </button>
            <button
              type="button"
              onClick={() => setPosterTheme('light')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium ${
                posterTheme === 'light'
                  ? 'bg-white text-zinc-900 shadow-2xs'
                  : 'text-zinc-600 dark:text-zinc-300'
              }`}
            >
              <Sun className="h-3 w-3" />
              暖白
            </button>
          </div>
          </div>
        </div>

        {/* Live Poster Image Preview (real <img> supports iOS/Android/WeChat native long-press Save to Photos!) */}
        <div className="sheet-scroll flex flex-1 flex-col items-center justify-center gap-2 overflow-y-auto bg-zinc-100/80 p-4 dark:bg-zinc-950/80">
          <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
          {previewDataUrl && (
            <img
              data-poster-img
              src={previewDataUrl}
              alt="Yuliu Checkup Poster"
              className="max-h-[54vh] w-auto rounded-2xl shadow-xl ring-1 ring-black/10 dark:ring-white/10"
            />
          )}
          <span className="text-[11px] text-zinc-400 sm:hidden">
            手机端也可直接长按上方海报保存到相册
          </span>
        </div>

        {/* Download CTA */}
        <div className="flex items-center justify-between gap-2 border-t border-zinc-100 px-5 py-3.5 dark:border-zinc-800">
          <span className="text-[11px] text-zinc-400">2× Retina 高清 PNG · 适配小红书/朋友圈</span>
          <button
            type="button"
            disabled={savingPng}
            onClick={() => void handleDownload()}
            className="btn-press inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
          >
            {savedNotice ? (
              <>
                <Check className="h-3.5 w-3.5 text-teal-400 dark:text-teal-600" />
                <span>已保存海报</span>
              </>
            ) : (
              <>
                <Download className="h-3.5 w-3.5" />
                <span>下载高清海报 PNG</span>
              </>
            )}
          </button>
        </div>
      </div>
      </div>
      {lightboxData && (
        <PosterSaveLightbox
          dataUrl={lightboxData.dataUrl}
          filename={lightboxData.filename}
          lang={prefs.lang}
          onClose={() => setLightboxData(null)}
        />
      )}
    </>
  );
}
