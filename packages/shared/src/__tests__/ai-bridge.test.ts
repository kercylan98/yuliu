import { describe, expect, it } from 'vitest';
import {
  AI_SHARE_PREFIX,
  buildAiCopilotSystemPrompt,
  buildLedgerAiContextSnapshot,
  buildLifeTemplate,
  consolidateRepeatedAnnualOneoffs,
  D,
  decryptAiShareCode,
  encryptAiShareCode,
  extractAiShareCode,
  extractAiActionBundleFromText,
  formatAiContextForPrompt,
  generateRandomSharePassphrase,
  previewAiActionBundle,
  resolveBuilderDraftChain,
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

  it('6. auto-consolidates consecutive yearly oneoffs into a single yearly recurring entry & chains multi-turn Builder drafts cumulatively', () => {
    // Turn 1: initial draft (startingCash 5000, salary 10000, rent+living 4500)
    const turn1 = `已生成初版草稿：
\`\`\`yuliu-actions
{
  "summary": "个人5年现金流基线草稿",
  "mode": "create_ledger",
  "ledgerDraft": {
    "name": "个人规划草稿",
    "startDate": "2026-12-30",
    "startingCash": "5000",
    "paydayDay": 5,
    "horizonMonths": 60,
    "prePeriodSpend": "500"
  },
  "actions": [
    { "type": "add_entry", "kind": "income", "name": "月薪", "payload": { "subKind": "salary", "amount": "10000", "frequency": "monthly", "dayOfMonth": 5 } },
    { "type": "add_entry", "kind": "recurring", "name": "房租生活费", "payload": { "subKind": "living", "amount": "4500", "frequency": "monthly", "dayOfMonth": 5 } }
  ]
}
\`\`\``;

    // Turn 2: LLM erroneously splits 2028-2031 Spring Festival travel into 4 oneoffs AND forgets mode=mutate_ledger
    const turn2 = `补充春节交通费：
\`\`\`yuliu-actions
{
  "summary": "补充每年春节往返交通",
  "mode": "create_ledger",
  "actions": [
    { "type": "add_entry", "kind": "oneoff", "name": "2028年春节往返票及期间交通", "payload": { "subKind": "transport", "amount": "1200", "date": "2028-01-15" } },
    { "type": "add_entry", "kind": "oneoff", "name": "2029年春节往返票及期间交通", "payload": { "subKind": "transport", "amount": "1200", "date": "2029-01-15" } },
    { "type": "add_entry", "kind": "oneoff", "name": "2030年春节往返票及期间交通", "payload": { "subKind": "transport", "amount": "1200", "date": "2030-01-15" } },
    { "type": "add_entry", "kind": "oneoff", "name": "2031年春节往返票及期间交通", "payload": { "subKind": "transport", "amount": "1200", "date": "2031-01-15" } }
  ]
}
\`\`\``;

    // Turn 3: User says transition period is already pre-reserved -> only set_pre_period_spend = 0
    const turn3 = `已将过渡期设为 0：
\`\`\`yuliu-actions
{
  "summary": "过渡期额外支出设为 0",
  "mode": "mutate_ledger",
  "actions": [
    { "type": "set_pre_period_spend", "amount": "0" }
  ]
}
\`\`\``;

    // Verify auto-consolidation turns 4 oneoffs into 1 yearly recurring entry
    const ex2 = extractAiActionBundleFromText(turn2);
    expect(ex2.actionBundle?.actions).toHaveLength(1);
    const mergedAct = ex2.actionBundle!.actions[0];
    expect(mergedAct.type).toBe('add_entry');
    if (mergedAct.type === 'add_entry') {
      expect(mergedAct.kind).toBe('recurring');
      expect(mergedAct.name).toBe('春节往返票及期间交通');
      expect(mergedAct.payload.frequency).toBe('yearly');
      expect(mergedAct.payload.chargeMonth).toBe(1);
      expect(mergedAct.payload.dayOfMonth).toBe(15);
      expect(mergedAct.payload.startMonth).toBe('2028-01');
    }

    // Verify multi-turn builder chain accumulates Turn 1 -> Turn 2 -> Turn 3 cleanly (NEVER resets to ¥0 / 0 entries!)
    const chain = resolveBuilderDraftChain(
      [
        { id: 'a1', role: 'assistant', rawContent: turn1 },
        { id: 'a2', role: 'assistant', rawContent: turn2 },
        { id: 'a3', role: 'assistant', rawContent: turn3 },
      ],
      '2026-12-30',
    );
    expect(chain.baseByMsgId.get('a1')).toBeNull();
    expect(chain.baseByMsgId.get('a2')?.entries).toHaveLength(2);
    expect(chain.baseByMsgId.get('a3')?.entries).toHaveLength(3);
    expect(chain.latestDraft).not.toBeNull();
    expect(chain.latestDraft!.ledger.startingCash).toBe('5000.00');
    expect(chain.latestDraft!.ledger.horizonMonths).toBe(60);
    expect(chain.latestDraft!.prePeriod.actualSpent).toBe('0.00');
    expect(chain.latestDraft!.entries).toHaveLength(3);
    const yearlyEntry = chain.latestDraft!.entries.find((e) => e.name === '春节往返票及期间交通');
    expect(yearlyEntry?.kind).toBe('recurring');

    // Verify builder system prompt includes live draft snapshot & yearly recurring rule
    const draftSnap = buildLedgerAiContextSnapshot(
      chain.latestDraft!.ledger,
      chain.latestDraft!.prePeriod,
      chain.latestDraft!.entries,
    );
    const promptTurn4 = buildAiCopilotSystemPrompt({
      mode: 'builder',
      lang: 'zh-CN',
      todayIso: '2026-12-30',
      snapshot: draftSnap,
    });
    expect(promptTurn4).toContain('Refining Active Draft');
    expect(promptTurn4).toContain('chargeMonth');
    expect(promptTurn4).toContain('5000.00');
    expect(promptTurn4).not.toContain('"ledgerDraft"');

    // Also test direct helper preserves distinct non-consecutive oneoffs untouched
    const kept = consolidateRepeatedAnnualOneoffs([
      { type: 'add_entry', kind: 'oneoff', name: '买手机', payload: { amount: '5000', date: '2027-06-18' } },
      { type: 'add_entry', kind: 'oneoff', name: '买电脑', payload: { amount: '9000', date: '2028-06-18' } },
    ]);
    expect(kept).toHaveLength(2);
  });

  it('7. supports full Yuliu strategic capabilities (wealthGoal, lifeGoals, fixedAssets, housingFund, friction buffer, creditCards, partner, exclusive/replace planGroup, amountStages, milestones & FIRE drawdown)', () => {
    const built = buildLifeTemplate('cashflow_cliff', 'ai-test-full');
    const rentEntry = built.entries.find((e) => e.kind === 'recurring' && (e.payload as { subKind?: string }).subKind === 'rent');

    const bundle = {
      summary: '全能力配置：锚定财富目标 + 公积金缓冲 + 意外缓冲 + 买房替代租房方案 + 4% FIRE 提取',
      mode: 'mutate_ledger' as const,
      actions: [
        { type: 'set_wealth_goal' as const, targetNetWorth: '700000', targetAge: 35, label: '35岁70万' },
        { type: 'set_unexpected_buffer' as const, enabled: true, mode: 'pct_living' as const, pctOfLiving: '15' },
        { type: 'set_housing_fund' as const, enabled: true, withdrawableBalance: '25000', monthlyAccrual: '1600', cadence: 'quarterly' as const, autoWithdrawToCash: true },
        { type: 'add_life_goal' as const, name: '换车基金', kind: 'cash_spend' as const, targetAmount: '120000', targetMonth: '2028-06', deductFromCashflow: true },
        { type: 'add_credit_card' as const, name: '招行主卡', statementDay: 5, repayDay: 23, creditLimit: '40000' },
        { type: 'set_partner_profile' as const, enabled: true, name: '伴侣', birthDate: '1999-05-01', retireAge: 55, pensionStartAge: 60, estimatedMonthlyPensionToday: '3800' },
        {
          type: 'create_plan_group' as const,
          id: 'grp_buy_home',
          name: '买房方案',
          color: 'teal' as const,
          exclusiveSet: 'housing',
          replacesEntryIds: rentEntry ? [rentEntry.id] : [],
        },
        {
          type: 'add_fixed_asset' as const,
          name: '首套自住房',
          category: 'property' as const,
          currentValue: '1600000',
          annualChangePct: '1.5',
          acquireMonth: '2028-01',
          groupId: 'grp_buy_home',
        },
        {
          type: 'add_entry' as const,
          kind: 'oneoff' as const,
          name: '装修分阶段付款',
          groupId: 'grp_buy_home',
          branchMode: 'choice' as const,
          payload: {
            subKind: 'bill',
            date: '2028-02-01',
            milestones: [
              { date: '2028-02-01', amount: '30000', label: '定金' },
              { date: '2028-05-01', amount: '50000', label: '尾款' },
            ],
          },
        },
        {
          type: 'add_entry' as const,
          kind: 'investment' as const,
          name: '个人养老金 FIRE 账户',
          payload: {
            assetCategory: 'pension',
            contributionMode: 'surplus_pct',
            surplusPct: '25',
            frequency: 'monthly',
            returnRate: '6',
            returnRatePeriod: 'annual',
            withdrawalMode: 'annual_pct',
            withdrawalStartMonth: '2035-01',
            withdrawalRateAnnual: '4',
          },
        },
      ],
    };

    const preview = previewAiActionBundle(bundle, built, '2026-12-30');
    expect(preview.identityPassed).toBe(true);
    expect(preview.validCount).toBe(10);
    expect(preview.nextLedger.wealthGoal?.targetNetWorth).toBe('700000.00');
    expect(preview.nextLedger.unexpectedBuffer?.enabled).toBe(true);
    expect(preview.nextLedger.liquidityPool?.housingFund?.enabled).toBe(true);
    expect(preview.nextLedger.lifeGoals).toHaveLength(1);
    expect(preview.nextLedger.fixedAssets).toHaveLength(1);
    expect(preview.nextLedger.creditCards).toHaveLength(1);
    expect(preview.nextLedger.partnerProfile?.enabled).toBe(true);

    const snap = buildLedgerAiContextSnapshot(preview.nextLedger, preview.nextPrePeriod, preview.nextEntries);
    expect(snap.wealthGoal?.targetNetWorth).toBe('700000.00');
    expect(snap.housingFund?.withdrawableBalance).toBe('25000.00');
    expect(snap.fixedAssets).toHaveLength(1);
    expect(snap.creditCards).toHaveLength(1);
    expect(snap.partnerProfile?.name).toBe('伴侣');

    const promptText = formatAiContextForPrompt(snap);
    expect(promptText).toContain('Strategic Goals, Buffers & Balance Sheet');
    expect(promptText).toContain('Anchored Wealth Goal');
    expect(promptText).toContain('Housing Fund Buffer');
    expect(promptText).toContain('Fixed Asset');
    expect(promptText).toContain('Household Partner');

    const sysPrompt = buildAiCopilotSystemPrompt({
      mode: 'advisor',
      lang: 'zh-CN',
      todayIso: '2026-12-30',
      snapshot: snap,
    });
    expect(sysPrompt).toContain('Yuliu (预流) Full Built-In Capabilities Map');
    expect(sysPrompt).toContain('set_wealth_goal');
    expect(sysPrompt).toContain('amountStages');
    expect(sysPrompt).toContain('replacesEntryIds');
    expect(sysPrompt).toContain('withdrawalRateAnnual');
  });
});
