import { useCallback, useEffect, useRef, useState } from 'react';
import {
  cloudApi,
  CloudApiError,
  computeLedgerContentHash,
  loadStoredSession,
  loadSyncMeta,
  mapAuthErrorToZh,
  saveStoredSession,
  saveSyncMeta,
  type CloudSyncMeta,
  type CloudSyncSummary,
  type CloudUser,
  type StoredAuthSession,
} from '../lib/cloudSync.js';
import type { StoredLedgerData } from '../lib/localStore.js';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

export interface CloudAuthController {
  user: CloudUser | null;
  isSignedIn: boolean;
  syncStatus: SyncStatus;
  autoSync: boolean;
  lastSyncedAt: string | null;
  lastSyncSummary: CloudSyncSummary | null;
  cloudLedgerCount: number;
  error: string | null;
  clearError: () => void;
  setAutoSync: (enabled: boolean) => void;
  register: (input: {
    email: string;
    password: string;
    displayName?: string;
    acceptPolicies: boolean;
  }) => Promise<CloudSyncSummary | null>;
  login: (input: { email: string; password: string }) => Promise<CloudSyncSummary | null>;
  logout: () => Promise<void>;
  updateProfile: (patch: {
    displayName?: string;
    currentPassword?: string;
    newPassword?: string;
  }) => Promise<void>;
  deleteAccount: (password: string) => Promise<void>;
  syncNow: (conflictSuffix?: string) => Promise<CloudSyncSummary | null>;
}

export function useCloudAuth(params: {
  allLedgerData: StoredLedgerData[];
  deletedLedgerIds: Record<string, string>;
  recalcTick: number;
  conflictSuffix: string;
  onApplyCloudMerge: (
    merged: StoredLedgerData[],
    deletedIds: string[],
    syncedAt: string,
  ) => void;
}): CloudAuthController {
  const { allLedgerData, deletedLedgerIds, recalcTick, conflictSuffix, onApplyCloudMerge } = params;

  const [session, setSession] = useState<StoredAuthSession | null>(() => loadStoredSession());
  const [syncMeta, setSyncMeta] = useState<CloudSyncMeta>(() => loadSyncMeta());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    loadStoredSession() ? 'idle' : 'idle',
  );
  const [lastSyncSummary, setLastSyncSummary] = useState<CloudSyncSummary | null>(null);
  const [cloudLedgerCount, setCloudLedgerCount] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  // Refs to keep latest state accessible to async/debounced sync without stale closures
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const syncMetaRef = useRef(syncMeta);
  syncMetaRef.current = syncMeta;
  const ledgersRef = useRef(allLedgerData);
  ledgersRef.current = allLedgerData;
  const deletedRef = useRef(deletedLedgerIds);
  deletedRef.current = deletedLedgerIds;
  const applyRef = useRef(onApplyCloudMerge);
  applyRef.current = onApplyCloudMerge;
  const conflictSuffixRef = useRef(conflictSuffix);
  conflictSuffixRef.current = conflictSuffix;

  const syncingRef = useRef(false);
  const queuedSyncRef = useRef(false);
  const skipNextAutoTickRef = useRef(false);

  const updateMeta = useCallback((next: CloudSyncMeta) => {
    syncMetaRef.current = next;
    setSyncMeta(next);
    saveSyncMeta(next);
  }, []);

  const syncWithSession = useCallback(
    async (
      activeSession: StoredAuthSession,
      overrideSuffix?: string,
    ): Promise<CloudSyncSummary | null> => {
      if (syncingRef.current) {
        queuedSyncRef.current = true;
        return null;
      }
      syncingRef.current = true;
      setSyncStatus('syncing');
      setError(null);

      try {
        const localList = ledgersRef.current;
        const knownHashes = syncMetaRef.current.syncedHashes;

        const prepared = await Promise.all(
          localList.map(async (data) => {
            const contentHash = await computeLedgerContentHash(data);
            return {
              ledgerId: data.ledger.id,
              data,
              contentHash,
              updatedAt: data.ledger.updatedAt || new Date().toISOString(),
              baseSyncedHash: knownHashes[data.ledger.id] ?? null,
            };
          }),
        );

        const res = await cloudApi.sync(activeSession.token, {
          ledgers: prepared,
          deletedLedgers: deletedRef.current,
          conflictSuffix: overrideSuffix || conflictSuffixRef.current,
        });

        const nextHashes: Record<string, string> = {};
        const mergedDataList: StoredLedgerData[] = res.ledgers.map((item) => {
          nextHashes[item.ledgerId] = item.contentHash;
          return {
            ...item.data,
            scenarios: item.data.scenarios ?? [],
            history: item.data.history ?? [],
            checkIns: item.data.checkIns ?? [],
          };
        });

        // Prevent the state merge itself from triggering an immediate redundant auto-sync loop
        skipNextAutoTickRef.current = true;
        applyRef.current(mergedDataList, res.deletedLedgerIds, res.syncedAt);

        updateMeta({
          ...syncMetaRef.current,
          lastSyncedAt: res.syncedAt,
          syncedHashes: nextHashes,
        });
        setLastSyncSummary(res.summary);
        setCloudLedgerCount(res.summary.totalCloudLedgers);
        setSyncStatus('synced');
        return res.summary;
      } catch (err) {
        if (err instanceof CloudApiError && (err.status === 401 || err.code === 'SESSION_EXPIRED')) {
          saveStoredSession(null);
          setSession(null);
          setSyncStatus('idle');
          setError(mapAuthErrorToZh(err));
        } else if (typeof navigator !== 'undefined' && !navigator.onLine) {
          setSyncStatus('offline');
        } else {
          setSyncStatus('error');
          setError(mapAuthErrorToZh(err));
        }
        return null;
      } finally {
        syncingRef.current = false;
        if (queuedSyncRef.current && sessionRef.current) {
          queuedSyncRef.current = false;
          setTimeout(() => {
            if (sessionRef.current) {
              void syncWithSession(sessionRef.current);
            }
          }, 400);
        }
      }
    },
    [updateMeta],
  );

  const syncNow = useCallback(
    async (overrideSuffix?: string) => {
      const cur = sessionRef.current;
      if (!cur) return null;
      return syncWithSession(cur, overrideSuffix);
    },
    [syncWithSession],
  );

  // Validate stored session on mount & pull/merge cloud changes from other devices
  useEffect(() => {
    const initial = loadStoredSession();
    if (!initial) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await cloudApi.me(initial.token);
        if (cancelled) return;
        const refreshed: StoredAuthSession = { ...initial, user: res.user };
        saveStoredSession(refreshed);
        setSession(refreshed);
        setCloudLedgerCount(res.cloudStats.ledgerCount);
        if (syncMetaRef.current.autoSync) {
          await syncWithSession(refreshed);
        }
      } catch (err) {
        if (cancelled) return;
        if (err instanceof CloudApiError && err.status === 401) {
          saveStoredSession(null);
          setSession(null);
        } else {
          setSyncStatus('offline');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [syncWithSession]);

  // Debounced background auto-sync on local mutations while signed in
  useEffect(() => {
    if (!session || !syncMeta.autoSync || recalcTick === 0) return;
    if (skipNextAutoTickRef.current) {
      skipNextAutoTickRef.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      if (sessionRef.current && syncMetaRef.current.autoSync) {
        void syncWithSession(sessionRef.current);
      }
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [recalcTick, session, syncMeta.autoSync, syncWithSession]);

  // Auto-sync when browser reconnects online
  useEffect(() => {
    const onOnline = () => {
      if (sessionRef.current && syncMetaRef.current.autoSync) {
        void syncWithSession(sessionRef.current);
      }
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [syncWithSession]);

  const register = useCallback(
    async (input: {
      email: string;
      password: string;
      displayName?: string;
      acceptPolicies: boolean;
    }) => {
      setError(null);
      try {
        const created = await cloudApi.register(input);
        saveStoredSession(created);
        setSession(created);
        sessionRef.current = created;
        // Reset base hashes for brand-new account merge
        updateMeta({ autoSync: true, lastSyncedAt: null, syncedHashes: {} });
        return await syncWithSession(created);
      } catch (err) {
        const msg = mapAuthErrorToZh(err);
        setError(msg);
        throw new Error(msg);
      }
    },
    [syncWithSession, updateMeta],
  );

  const login = useCallback(
    async (input: { email: string; password: string }) => {
      setError(null);
      try {
        const logged = await cloudApi.login(input);
        saveStoredSession(logged);
        setSession(logged);
        sessionRef.current = logged;
        // Clear previous account's base hashes so different-account ledgers merge cleanly without false overwrites
        updateMeta({ ...syncMetaRef.current, autoSync: true, syncedHashes: {} });
        return await syncWithSession(logged);
      } catch (err) {
        const msg = mapAuthErrorToZh(err);
        setError(msg);
        throw new Error(msg);
      }
    },
    [syncWithSession, updateMeta],
  );

  const logout = useCallback(async () => {
    const cur = sessionRef.current;
    if (cur) {
      try {
        await cloudApi.logout(cur.token);
      } catch {
        // Ignore network error on logout; clear client token immediately
      }
    }
    saveStoredSession(null);
    setSession(null);
    sessionRef.current = null;
    setSyncStatus('idle');
    setLastSyncSummary(null);
    setError(null);
  }, []);

  const updateProfile = useCallback(
    async (patch: { displayName?: string; currentPassword?: string; newPassword?: string }) => {
      const cur = sessionRef.current;
      if (!cur) return;
      setError(null);
      try {
        const res = await cloudApi.updateProfile(cur.token, patch);
        const updated: StoredAuthSession = { ...cur, user: res.user };
        saveStoredSession(updated);
        setSession(updated);
        sessionRef.current = updated;
      } catch (err) {
        const msg = mapAuthErrorToZh(err);
        setError(msg);
        throw new Error(msg);
      }
    },
    [],
  );

  const deleteAccount = useCallback(
    async (password: string) => {
      const cur = sessionRef.current;
      if (!cur) return;
      setError(null);
      try {
        await cloudApi.deleteAccount(cur.token, password);
        saveStoredSession(null);
        setSession(null);
        sessionRef.current = null;
        updateMeta({ autoSync: true, lastSyncedAt: null, syncedHashes: {} });
        setSyncStatus('idle');
        setLastSyncSummary(null);
        setCloudLedgerCount(0);
      } catch (err) {
        const msg = mapAuthErrorToZh(err);
        setError(msg);
        throw new Error(msg);
      }
    },
    [updateMeta],
  );

  const setAutoSync = useCallback(
    (enabled: boolean) => {
      updateMeta({ ...syncMetaRef.current, autoSync: enabled });
    },
    [updateMeta],
  );

  return {
    user: session?.user ?? null,
    isSignedIn: Boolean(session?.user),
    syncStatus,
    autoSync: syncMeta.autoSync,
    lastSyncedAt: syncMeta.lastSyncedAt,
    lastSyncSummary,
    cloudLedgerCount,
    error,
    clearError: () => setError(null),
    setAutoSync,
    register,
    login,
    logout,
    updateProfile,
    deleteAccount,
    syncNow,
  };
}
