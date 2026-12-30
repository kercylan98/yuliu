import { describe, expect, it } from 'vitest';
import {
  AI_SHARE_PREFIX,
  buildAiCopilotSystemPrompt,
  buildLedgerAiContextSnapshot,
  buildLifeTemplate,
  D,
  decryptAiShareCode,
  encryptAiShareCode,
  extractAiShareCode,
  extractAiActionBundleFromText,
  formatAiContextForPrompt,
  generateRandomSharePassphrase,
  previewAiActionBundle,
} from '../index.js';

describe('Local BYOK AI Ledger Bridge (Context Snapshot, Protocol Extraction & Dry-Run Simulation)', () => {
  it('1. builds exact ground-truth AI context snapshot with privacy masking & all engine metrics', () => {
    const built = buildLifeTemplate('cashflow_cliff', 'ai-test-1');
    const snap = buildLedgerAiContextSnapshot(built.ledger, built.prePeriod, built.entries, {
      maskSensitiveNotes: true,
    });

    expect(snap.identityCheckPassed).toBe(true);
    expect(snap.ledgerName).toBe('个人现金流账本');
    expect(snap.entries.length).toBeGreaterThan(3);
    expect(D(snap.metrics.currentMonthlyIncome).gt(0)).toBe(true);
    expect(D(snap.metrics.currentSurvivalFloor).gt(0)).toBe(true);

    const promptText = formatAiContextForPrompt(snap);
    expect(promptText).toContain('Yuliu Exact Engine Ground-Truth Snapshot');
    expect(promptText).toContain('Complete Ledger Entries');

    const sysPrompt = buildAiCopilotSystemPrompt({
      mode: 'advisor',
      lang: 'en-US',
      todayIso: '2026-12-30',
      snapshot: snap,
    });
    expect(sysPrompt).toContain('Always respond in clear, warm, objective English');
    expect(sysPrompt).toContain('yuliu-actions');
  });

  it('2. extracts & dry-run simulates a multi-turn conversational create_ledger draft with strict identity check', () => {
    const llmReply = `<think>User has 18000 cash, 12000 salary on day 5, 2600 rent, 2000 living, 1200 installment x 10m.</think>
我已根据你的情况整理出首版现金流基准账本，你可以直接预览并一键创建：

\`\`\`yuliu-actions
{
  "summary": "个人 3 年现金流基础账本",
  "mode": "create_ledger",
  "ledgerDraft": {
    "name": "我的职场基准账本",
    "startDate": "2026-12-30",
    "birthDate": "1998-06-01",
    "startingCash": "18000",
    "paydayDay": 5,
    "horizonMonths": 36,
    "reserveAmount": "10000",
    "prePeriodSpend": "800"
  },
  "actions": [
    { "type": "add_entry", "kind": "income", "name": "税后月薪", "payload": { "subKind": "salary", "amount": "12000", "frequency": "monthly", "dayOfMonth": 5 } },
    { "type": "add_entry", "kind": "recurring", "name": "房租", "payload": { "subKind": "rent", "amount": "2600", "frequency": "monthly", "dayOfMonth": 5 } },
    { "type": "add_entry", "kind": "recurring", "name": "日常开销", "payload": { "subKind": "living", "amount": "2000", "frequency": "monthly", "dayOfMonth": 5 } },
    { "type": "add_entry", "kind": "liability", "name": "数码分期", "payload": { "monthly": "1200", "remainingPeriods": 10, "startMonth": "2027-01", "dayOfMonth": 5 } },
    { "type": "add_entry", "kind": "investment", "name": "结余定投", "payload": { "contributionMode": "surplus_pct", "surplusPct": "40", "frequency": "monthly", "returnRate": "6", "returnRatePeriod": "annual" } }
  ]
}
\`\`\``;

    const extracted = extractAiActionBundleFromText(llmReply);
    expect(extracted.thinkingText).toContain('18000 cash');
    expect(extracted.displayText).toContain('首版现金流基准账本');
    expect(extracted.displayText).not.toContain('yuliu-actions');
    expect(extracted.actionBundle).not.toBeNull();

    const preview = previewAiActionBundle(extracted.actionBundle!, null, '2026-12-30');
    expect(preview.mode).toBe('create_ledger');
    expect(preview.identityPassed).toBe(true);
    expect(preview.validCount).toBe(5);
    expect(preview.afterMetrics.entryCount).toBe(5);
    expect(D(preview.afterMetrics.finalNetWorth).gt('150000')).toBe(true);
  });

  it('3. dry-run simulates surgical mutate_ledger optimization batch with exact Before->After deltas & selective checkboxes', () => {
    const built = buildLifeTemplate('cashflow_cliff', 'ai-test-mut');
    const salaryEntry = built.entries.find((e) => e.kind === 'income')!;

    const mutateBundle = {
      summary: '新增稳健定投规划组 + 调高月薪测试 + 设置应急备用金',
      mode: 'mutate_ledger' as const,
      actions: [
        { type: 'set_reserve' as const, amount: '12000' },
        { type: 'create_plan_group' as const, id: 'grp_dca', name: '稳健定投组', color: 'violet' as const },
        {
          type: 'add_entry' as const,
          kind: 'investment' as const,
          name: '宽基定投',
          groupId: 'grp_dca',
          payload: { contributionMode: 'surplus_pct', surplusPct: '35', returnRate: '6', returnRatePeriod: 'annual' },
        },
        {
          type: 'update_entry' as const,
          entryId: salaryEntry.id,
          payloadPatch: { amount: '20000' },
        },
      ],
    };

    const fullPreview = previewAiActionBundle(mutateBundle, built, '2026-12-30');
    expect(fullPreview.identityPassed).toBe(true);
    expect(fullPreview.validCount).toBe(4);
    expect(fullPreview.deltas).not.toBeNull();
    expect(D(fullPreview.deltas!.finalNetWorthDelta).gt(0)).toBe(true);
    expect(fullPreview.nextLedger.planGroups?.some((g) => g.name === '稳健定投组')).toBe(true);

    // Uncheck action #3 (salary raise) -> verify selective application changes result cleanly
    const partialPreview = previewAiActionBundle(mutateBundle, built, '2026-12-30', new Set([0, 1, 2]));
    expect(partialPreview.identityPassed).toBe(true);
    expect(D(partialPreview.afterMetrics.finalNetWorth).lt(D(fullPreview.afterMetrics.finalNetWorth))).toBe(true);
  });

  it('4. hides unclosed streaming think/yuliu-actions blocks and rounds all snapshot money values to 2 decimals', () => {
    const streamingReply = `<think>Analyzing cashflow runway...
</think>
### 一、是否安全：长期有积累，眼下缓冲不足

| 观察项 | 精确结果 | 怎么理解 |
|---|---:|---|
| 全程最低可用缓冲 | **¥2,787.21** | 最薄弱时点余量不大 |

\`\`\`yuliu-actions
{"summary":"半截流式方案","mode":"mutate_ledger","actions":[{"type":"set_reserve"`;

    const partial = extractAiActionBundleFromText(streamingReply);
    expect(partial.hasPendingActionBlock).toBe(true);
    expect(partial.actionBundle).toBeNull();
    expect(partial.displayText).toContain('| 观察项 | 精确结果 | 怎么理解 |');
    expect(partial.displayText).not.toContain('yuliu-actions');
    expect(partial.displayText).not.toContain('半截流式方案');

    // Verify all formatted snapshot metrics use crisp <=2 decimal precision
    const built = buildLifeTemplate('cashflow_cliff', 'ai-test-prec');
    const snap = buildLedgerAiContextSnapshot(built.ledger, built.prePeriod, built.entries);
    const twoDecimalRe = /^-?\d+(?:\.\d{1,2})?$/;
    expect(snap.metrics.globalMinAvailableBuffer).toMatch(twoDecimalRe);
    expect(snap.metrics.monthlySurvivalKillLine).toMatch(twoDecimalRe);
    expect(snap.metrics.currentSurvivalFloor).toMatch(twoDecimalRe);
    expect(snap.metrics.finalNetWorth).toMatch(twoDecimalRe);
  });

  it('5. encrypts and decrypts AI key share codes locally via AES-256-GCM with tamper, passphrase & expiry checks', async () => {
    const pass = generateRandomSharePassphrase(6);
    expect(pass).toHaveLength(6);

    const code = await encryptAiShareCode(
      {
        presetId: 'deepseek',
        baseUrl: 'https://api.deepseek.com/v1',
        model: 'deepseek-chat',
        apiKey: 'sk-secret-friend-demo-9988',
        label: '老友共享 · DeepSeek',
        expiresAt: '2027-01-10T00:00:00.000Z',
      },
      pass,
    );
    expect(code.startsWith(AI_SHARE_PREFIX)).toBe(true);
    expect(code).not.toContain('sk-secret-friend-demo-9988');

    // Extracts cleanly from messy chat message or URL hash
    const pastedUrl = `给你共享了我的模型，直接打开：https://yuliu.anywhere.ltd/#ai_share=${code} （口令私发）`;
    expect(extractAiShareCode(pastedUrl)).toBe(code);

    // Valid decrypt before expiry
    const okRes = await decryptAiShareCode(pastedUrl, pass, new Date('2026-12-30T12:00:00.000Z'));
    expect(okRes.ok).toBe(true);
    if (okRes.ok) {
      expect(okRes.payload.apiKey).toBe('sk-secret-friend-demo-9988');
      expect(okRes.payload.model).toBe('deepseek-chat');
      expect(okRes.payload.label).toBe('老友共享 · DeepSeek');
    }

    // Wrong passphrase rejected cleanly
    const wrongRes = await decryptAiShareCode(code, 'WRONG9', new Date('2026-12-30T12:00:00.000Z'));
    expect(wrongRes).toEqual({ ok: false, code: 'wrong_passphrase' });

    // Tampered ciphertext rejected cleanly by GCM authentication tag
    const lastChar = code.slice(-1);
    const tampered = code.slice(0, -1) + (lastChar === 'A' ? 'B' : 'A');
    const tamperRes = await decryptAiShareCode(tampered, pass, new Date('2026-12-30T12:00:00.000Z'));
    expect(tamperRes).toEqual({ ok: false, code: 'wrong_passphrase' });

    // Expired share code rejected cleanly
    const expiredRes = await decryptAiShareCode(code, pass, new Date('2027-02-01T00:00:00.000Z'));
    expect(expiredRes).toEqual({ ok: false, code: 'expired' });
  });
});
