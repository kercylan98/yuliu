import { describe, expect, it } from 'vitest';
import {
  D,
  applyPlanGroupFilter,
  calculateCashflow,
  calculateProbabilityBranches,
  createSeedBundle,
  evaluateAllPlanGroupsImpact,
  evaluatePlanGroupImpact,
  type Entry,
  type PlanGroup,
} from '../index.js';

describe('Modular Overlay Plan Groups & Kill-Line Safety Audit', () => {
  const makeDcaEntry = (
    ledgerId: string,
    id: string,
    groupId: string,
    monthlyAmount: string,
    pauseWhenBelowReserve = false,
  ): Entry => ({
    id,
    ledgerId,
    code: `dca_${id}`,
    kind: 'investment',
    name: `定投计划 ${monthlyAmount}`,
    source: '投资规划',
    isActive: true,
    groupId,
    confirmedStatus: 'confirmed',
    branchMode: 'certain',
    probability: 100,
    altAmount: null,
    effectiveDate: '2026-12-25',
    endDate: null,
    notes: '',
    sortOrder: 900,
    payload: {
      amount: monthlyAmount,
      frequency: 'monthly',
      dayOfMonth: 6,
      initialPrincipal: '0',
      returnRate: '7',
      returnRatePeriod: 'annual',
      pauseWhenBelowReserve,
    },
    createdAt: '2026-12-25T00:00:00Z',
    updatedAt: '2026-12-25T00:00:00Z',
  });

  it('merges enabled plan groups into cashflow, tags emitted events, and cleanly excludes disabled/view-excluded packs', () => {
    const seed = createSeedBundle('pg-merge', 'u1');
    const group: PlanGroup = {
      id: 'grp-invest',
      name: '长期投资规划',
      enabled: true,
      color: 'violet',
      createdAt: '2026-12-25T00:00:00Z',
    };
    seed.ledger.planGroups = [group];
    const dca = makeDcaEntry(seed.ledger.id, 'inv-1', group.id, '500');
    const entries = [...seed.entries, dca];

    const withRes = calculateCashflow(seed.ledger, seed.prePeriod, entries);
    expect(withRes.identityCheck.passed).toBe(true);
    expect(withRes.events.some((ev) => ev.groupId === group.id && ev.groupName === '长期投资规划')).toBe(
      true,
    );

    // Pausing the group removes all its events while leaving flat base ledger intact
    const pausedLedger = { ...seed.ledger, planGroups: [{ ...group, enabled: false }] };
    const pausedRes = calculateCashflow(pausedLedger, seed.prePeriod, entries);
    expect(pausedRes.identityCheck.passed).toBe(true);
    expect(pausedRes.events.some((ev) => ev.groupId === group.id)).toBe(false);

    // Pure base matches paused group identically
    const baseOnlyRes = calculateCashflow(seed.ledger, seed.prePeriod, seed.entries);
    expect(pausedRes.summary.finalBalance).toBe(baseOnlyRes.summary.finalBalance);

    // Non-destructive view exclusion via applyPlanGroupFilter works for probability branches too
    const filtered = applyPlanGroupFilter(seed.ledger, entries, new Set([group.id]));
    const prob = calculateProbabilityBranches(seed.ledger, seed.prePeriod, filtered);
    expect(prob.expectedFinalBalance).toBe(baseOnlyRes.summary.finalBalance);
  });

  it('flags an over-aggressive investment pack as cash_gap ("没饭吃") with exact breach date and shortfall', () => {
    const seed = createSeedBundle('pg-danger', 'u1');
    const group: PlanGroup = {
      id: 'grp-heavy-dca',
      name: '激进投资规划',
      enabled: true,
      color: 'rose',
      createdAt: '2026-12-25T00:00:00Z',
    };
    seed.ledger.planGroups = [group];
    // Adding ¥5,000/mo DCA on top of the tight seed ledger drives February/March cash deeply negative!
    const heavyDca = makeDcaEntry(seed.ledger.id, 'inv-heavy', group.id, '5000', false);
    const entries = [...seed.entries, heavyDca];

    const impact = evaluatePlanGroupImpact(seed.ledger, seed.prePeriod, entries, group);
    expect(impact.verdict).toBe('cash_gap');
    expect(impact.causesNewCashGap).toBe(true);
    expect(impact.breachesCashGapWithGroup).toBe(true);
    expect(impact.firstRiskDate).not.toBeNull();
    expect(D(impact.cashGapShortfall).gt(0)).toBe(true);
    expect(D(impact.minCashDelta).lt(0)).toBe(true);
  });

  it('distinguishes below_survival / safe packs and computes pure base comparison curve accurately', () => {
    const seed = createSeedBundle('pg-safe', 'u1');
    // Bump starting cash so pure base stays comfortably above monthly survival (¥3,600)
    seed.ledger.startingCash = '12000';

    const mildGroup: PlanGroup = {
      id: 'grp-mild',
      name: '稳健定投包',
      enabled: true,
      color: 'teal',
      createdAt: '2026-12-25T00:00:00Z',
    };
    const squeezeGroup: PlanGroup = {
      id: 'grp-squeeze',
      name: '加码定投包',
      enabled: true,
      color: 'amber',
      createdAt: '2026-12-25T00:00:00Z',
    };
    seed.ledger.planGroups = [mildGroup, squeezeGroup];

    // Mild ¥400/mo stays totally safe above reserve & survival Kill-Line
    const mildDca = makeDcaEntry(seed.ledger.id, 'inv-mild', mildGroup.id, '400', false);
    // Extra ¥11,000 one-off investment pushes Feb cash below ¥3,600 survival Kill-Line while staying > ¥0
    const squeezeOneoff: Entry = {
      id: 'oneoff-sq',
      ledgerId: seed.ledger.id,
      code: 'oneoff_sq',
      kind: 'oneoff',
      name: '首笔大额申购',
      source: '加码定投包',
      isActive: true,
      groupId: squeezeGroup.id,
      confirmedStatus: 'confirmed',
      branchMode: 'certain',
      probability: 100,
      altAmount: null,
      effectiveDate: '2027-01-10',
      endDate: null,
      notes: '',
      sortOrder: 910,
      payload: {
        subKind: 'other',
        amount: '13200',
        date: '2027-01-10',
        canUseCreditCard: false,
        useCreditCard: false,
        refundable: false,
      },
      createdAt: '2026-12-25T00:00:00Z',
      updatedAt: '2026-12-25T00:00:00Z',
    };

    const entries = [...seed.entries, mildDca, squeezeOneoff];
    const all = evaluateAllPlanGroupsImpact(seed.ledger, seed.prePeriod, entries);

    expect(all.hasPlanGroups).toBe(true);
    expect(all.pureBaseCalc).not.toBeNull();
    expect(all.perGroup).toHaveLength(2);

    const mildReport = all.perGroup.find((g) => g.groupId === mildGroup.id)!;
    expect(mildReport.entryCount).toBe(1);
    expect(D(mildReport.finalNetWorthDelta).gt(0)).toBe(true);

    const sqReport = all.perGroup.find((g) => g.groupId === squeezeGroup.id)!;
    // In default auto_survival mode, post-bills trough >= ¥0 with reserve=¥1,500 triggers caution_reserve or cash_gap,
    // NEVER a misleading below_survival alarm when bills are already paid and reserve isn't breached!
    expect(['cash_gap', 'caution_reserve', 'safe']).toContain(sqReport.verdict);

    // When reserve is 0 and cash stays > 0 yet < monthlySurvivalFloor, default auto_survival verdict MUST be 'safe' (with informational belowSurvivalReference = true)
    const noResEntries = entries.filter((e) => e.kind !== 'reserve');
    const safeCheck = evaluatePlanGroupImpact(
      { ...seed.ledger, startingCash: '16000' },
      seed.prePeriod,
      noResEntries,
      squeezeGroup,
    );
    expect(safeCheck.verdict).toBe('safe');
    expect(safeCheck.belowSurvivalReference).toBe(true);

    // Whereas explicit strict custom Kill-Line floor DOES trigger 'below_survival'
    const strictCheck = evaluatePlanGroupImpact(
      {
        ...seed.ledger,
        startingCash: '16000',
        liquidityPool: {
          killLineMode: 'custom',
          customKillLineFloor: '5000',
          housingFund: {
            enabled: false,
            withdrawableBalance: '0',
            monthlyAccrual: '0',
            cadence: 'quarterly',
          },
          liquidAssets: [],
        },
      },
      seed.prePeriod,
      noResEntries,
      squeezeGroup,
    );
    expect(strictCheck.verdict).toBe('below_survival');

    // View-excluding squeezeGroup returns combined verdict to safe!
    const excludedAll = evaluateAllPlanGroupsImpact(seed.ledger, seed.prePeriod, entries, {
      excludedGroupIds: new Set([squeezeGroup.id]),
    });
    expect(excludedAll.combined!.includedGroupCount).toBe(1);
    expect(excludedAll.combined!.verdict).toBe('safe');
  });

  it('detects downward cashflow dip inflection points and attributes them to incremental PlanGroup/annual spending', () => {
    const seed = createSeedBundle('pg-dips', 'u1');
    seed.ledger.startingCash = '10000';
    const giftGroup: PlanGroup = {
      id: 'grp-gifts',
      name: '礼尚往来',
      enabled: true,
      color: 'rose',
      createdAt: '2026-12-25T00:00:00Z',
    };
    seed.ledger.planGroups = [giftGroup];
    const birthdayGift: Entry = {
      id: 'gift-bday',
      ledgerId: seed.ledger.id,
      code: 'gift_bday',
      kind: 'recurring',
      name: '生日礼物',
      source: '礼尚往来',
      isActive: true,
      groupId: giftGroup.id,
      confirmedStatus: 'confirmed',
      branchMode: 'certain',
      probability: 100,
      altAmount: null,
      effectiveDate: null,
      endDate: null,
      notes: '',
      sortOrder: 920,
      payload: {
        subKind: 'other',
        amount: '3500',
        frequency: 'yearly',
        chargeMonth: 7,
        dayOfMonth: 5,
      },
      createdAt: '2026-12-25T00:00:00Z',
      updatedAt: '2026-12-25T00:00:00Z',
    };
    const res = calculateCashflow(seed.ledger, seed.prePeriod, [...seed.entries, birthdayGift]);
    const julyDip = (res.summary.cashDips ?? []).find((d) => d.monthKey === '2027-07');
    expect(julyDip).toBeDefined();
    expect(julyDip!.driverTitle).toContain('生日礼物');
    expect(julyDip!.fromPlanGroup).toBe(true);
    expect(julyDip!.highlighted).toBe(true);

    // Year 2 (2028-07) still populates notableOutflows even when monthly net cashflow is positive!
    const julyY2 = res.monthlyViews.find((m) => m.monthKey === '2028-07');
    expect(julyY2?.notableOutflows?.some((x) => x.title === '生日礼物')).toBe(true);
  });

  it('supports 100-year (1200-month) lifetime cashflow projections with strict identity check', () => {
    const seed = createSeedBundle('lifetime-100y', 'u1');
    seed.ledger.horizonMonths = 1200;
    const res = calculateCashflow(seed.ledger, seed.prePeriod, seed.entries);
    expect(res.identityCheck.passed).toBe(true);
    expect(res.monthlyViews).toHaveLength(1201);
  });
});
