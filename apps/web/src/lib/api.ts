import type {
  AssumptionsSummary,
  DayViewResponse,
  EarlySettlementQuote,
  Entry,
  FullRunResponse,
  Ledger,
  PrePeriod,
  RunRecord,
  Scenario,
  ScenarioCompareItem,
  ScenarioOverrides,
  SensitivityParamKey,
  SensitivityResult,
} from '@yuliu/shared';

export interface WorkspacePayload {
  ledger: Ledger;
  prePeriod: PrePeriod;
  entries: Entry[];
  scenarios: Scenario[];
  latestRun: FullRunResponse;
  runs: RunRecord[];
  dbDriver: string;
}

const OFFLINE_CACHE_KEY = 'yuliu_last_workspace_v1';

export function saveOfflineWorkspace(data: WorkspacePayload) {
  try {
    localStorage.setItem(
      OFFLINE_CACHE_KEY,
      JSON.stringify({ cachedAt: new Date().toISOString(), data }),
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function loadOfflineWorkspace(): { cachedAt: string; data: WorkspacePayload } | null {
  try {
    const raw = localStorage.getItem(OFFLINE_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as { cachedAt: string; data: WorkspacePayload };
  } catch {
    return null;
  }
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    let msg = `请求失败 (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string; offline?: boolean };
      if (body.offline) throw new Error('OFFLINE');
      if (body.error) msg = body.error;
    } catch (e) {
      if ((e as Error).message === 'OFFLINE') throw e;
    }
    throw new Error(msg);
  }
  return (await res.json()) as T;
}

function qs(params: Record<string, string | null | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== null && v !== undefined && v !== '') sp.set(k, v);
  }
  const s = sp.toString();
  return s ? `?${s}` : '';
}

export const api = {
  listLedgers: () => req<{ ledgers: Ledger[]; dbDriver: string }>('/api/ledgers'),

  createLedger: (body: { name: string; description?: string; withSeedTemplate?: boolean }) =>
    req<{ ledger: Ledger }>('/api/ledgers', { method: 'POST', body: JSON.stringify(body) }),

  getWorkspace: (ledgerId: string, scenarioId?: string | null) =>
    req<WorkspacePayload>(`/api/ledgers/${ledgerId}${qs({ scenarioId })}`),

  updateLedger: (
    ledgerId: string,
    patch: Partial<Ledger>,
    scenarioId?: string | null,
  ) =>
    req<{ ledger: Ledger; recalc: FullRunResponse }>(
      `/api/ledgers/${ledgerId}${qs({ scenarioId })}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
    ),

  updatePrePeriod: (
    ledgerId: string,
    patch: Partial<PrePeriod>,
    scenarioId?: string | null,
  ) =>
    req<{ prePeriod: PrePeriod; recalc: FullRunResponse }>(
      `/api/ledgers/${ledgerId}/pre-period${qs({ scenarioId })}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
    ),

  createEntry: (
    ledgerId: string,
    body: Omit<Entry, 'id' | 'ledgerId' | 'createdAt' | 'updatedAt' | 'code' | 'sortOrder'> & {
      code?: string;
      sortOrder?: number;
    },
    scenarioId?: string | null,
  ) =>
    req<{ entry: Entry; recalc: FullRunResponse }>(
      `/api/ledgers/${ledgerId}/entries${qs({ scenarioId })}`,
      { method: 'POST', body: JSON.stringify(body) },
    ),

  updateEntry: (
    ledgerId: string,
    entryId: string,
    patch: Partial<Omit<Entry, 'payload'>> & { payload?: Record<string, unknown> },
    scenarioId?: string | null,
  ) =>
    req<{ entry: Entry; recalc: FullRunResponse }>(
      `/api/ledgers/${ledgerId}/entries/${entryId}${qs({ scenarioId })}`,
      { method: 'PATCH', body: JSON.stringify(patch) },
    ),

  cloneEntry: (ledgerId: string, entryId: string, scenarioId?: string | null) =>
    req<{ entry: Entry; recalc: FullRunResponse }>(
      `/api/ledgers/${ledgerId}/entries/${entryId}/clone${qs({ scenarioId })}`,
      { method: 'POST', body: '{}' },
    ),

  recalc: (ledgerId: string, scenarioId?: string | null, triggerNote?: string) =>
    req<FullRunResponse>(`/api/ledgers/${ledgerId}/recalc`, {
      method: 'POST',
      body: JSON.stringify({ scenarioId: scenarioId ?? null, triggerNote }),
    }),

  listRuns: (ledgerId: string) => req<{ runs: RunRecord[] }>(`/api/ledgers/${ledgerId}/runs`),

  rollbackRun: (ledgerId: string, runId: string) =>
    req<{
      ledger: Ledger;
      prePeriod: PrePeriod;
      entries: Entry[];
      recalc: FullRunResponse;
    }>(`/api/ledgers/${ledgerId}/runs/${runId}/rollback`, { method: 'POST', body: '{}' }),

  createScenario: (
    ledgerId: string,
    body: { name: string; description?: string; overrides?: ScenarioOverrides; cloneFromScenarioId?: string },
  ) =>
    req<{ scenario: Scenario }>(`/api/ledgers/${ledgerId}/scenarios`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateScenario: (
    ledgerId: string,
    scenarioId: string,
    body: { name?: string; description?: string; overrides?: ScenarioOverrides },
  ) =>
    req<{ scenario: Scenario; recalc: FullRunResponse }>(
      `/api/ledgers/${ledgerId}/scenarios/${scenarioId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(body),
      },
    ),

  deleteScenario: (ledgerId: string, scenarioId: string) =>
    req<{ ok: boolean }>(`/api/ledgers/${ledgerId}/scenarios/${scenarioId}`, {
      method: 'DELETE',
    }),

  applyScenario: (ledgerId: string, scenarioId: string) =>
    req<{
      ledger: Ledger;
      prePeriod: PrePeriod;
      entries: Entry[];
      recalc: FullRunResponse;
    }>(`/api/ledgers/${ledgerId}/scenarios/${scenarioId}/apply`, {
      method: 'POST',
      body: '{}',
    }),

  compareScenarios: (ledgerId: string, scenarioIds?: string[]) =>
    req<{ items: ScenarioCompareItem[] }>(`/api/ledgers/${ledgerId}/compare`, {
      method: 'POST',
      body: JSON.stringify({ scenarioIds }),
    }),

  runSensitivity: (
    ledgerId: string,
    param: SensitivityParamKey,
    values?: string[],
    scenarioId?: string | null,
  ) =>
    req<SensitivityResult>(`/api/ledgers/${ledgerId}/sensitivity`, {
      method: 'POST',
      body: JSON.stringify({ param, values, scenarioId: scenarioId ?? null }),
    }),

  getEarlySettlement: (
    ledgerId: string,
    financingEntryId: string,
    targetMonthKey: string,
    scenarioId?: string | null,
  ) =>
    req<{ quote: EarlySettlementQuote }>(`/api/ledgers/${ledgerId}/early-settlement`, {
      method: 'POST',
      body: JSON.stringify({
        financingEntryId,
        targetMonthKey,
        scenarioId: scenarioId ?? null,
      }),
    }),

  getDayView: (ledgerId: string, date: string, scenarioId?: string | null) =>
    req<DayViewResponse>(`/api/ledgers/${ledgerId}/day-view${qs({ date, scenarioId })}`),

  getAssumptions: (ledgerId: string, scenarioId?: string | null) =>
    req<{ assumptions: AssumptionsSummary }>(
      `/api/ledgers/${ledgerId}/assumptions${qs({ scenarioId })}`,
    ),

  exportXlsxUrl: (ledgerId: string, scenarioId?: string | null) =>
    `/api/ledgers/${ledgerId}/export.xlsx${qs({ scenarioId })}`,
};
