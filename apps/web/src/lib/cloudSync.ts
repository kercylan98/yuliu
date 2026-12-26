import type { StoredLedgerData } from './localStore.js';

const AUTH_SESSION_KEY = 'yuliu_auth_session_v1';
const SYNC_META_KEY = 'yuliu_cloud_sync_meta_v1';

export interface CloudUser {
  id: string;
  email: string;
  displayName: string;
  policyVersion: string;
  agreedTermsAt: string;
  agreedPrivacyAt: string;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface StoredAuthSession {
  token: string;
  expiresAt: string;
  user: CloudUser;
}

export interface CloudSyncMeta {
  autoSync: boolean;
  lastSyncedAt: string | null;
  syncedHashes: Record<string, string>;
}

export interface CloudSyncSummary {
  uploaded: number;
  downloaded: number;
  updated: number;
  deleted: number;
  conflictsDuplicated: number;
  totalCloudLedgers: number;
}

export interface CloudSyncResponse {
  syncedAt: string;
  ledgers: Array<{
    ledgerId: string;
    data: StoredLedgerData;
    contentHash: string;
    updatedAt: string;
    serverUpdatedAt: string;
  }>;
  deletedLedgerIds: string[];
  summary: CloudSyncSummary;
}

export class CloudApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string | undefined,
    message: string,
  ) {
    super(message);
    this.name = 'CloudApiError';
  }
}

export function mapAuthErrorToZh(err: unknown): string {
  if (err instanceof CloudApiError) {
    switch (err.code) {
      case 'POLICIES_REQUIRED':
        return '请先阅读并勾选同意《用户协议》和《隐私政策》';
      case 'INVALID_EMAIL':
        return '请输入有效的电子邮箱地址';
      case 'INVALID_PASSWORD':
        return '密码长度需为 8 至 128 位';
      case 'EMAIL_EXISTS':
        return '该邮箱已注册，请直接登录';
      case 'INVALID_CREDENTIALS':
        return '邮箱或密码不正确';
      case 'WRONG_PASSWORD':
        return '当前密码不正确';
      case 'RATE_LIMITED':
        return '操作过于频繁，请稍后再试';
      case 'UNAUTHORIZED':
      case 'SESSION_EXPIRED':
        return '登录状态已失效，请重新登录';
      default:
        return err.message || '云服务请求失败，请稍后重试';
    }
  }
  return '无法连接云端服务，当前已安全保存在本机';
}

export function loadStoredSession(): StoredAuthSession | null {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredAuthSession;
    if (parsed && typeof parsed.token === 'string' && parsed.user?.id) {
      return parsed;
    }
  } catch {
    // ignore corrupted session
  }
  return null;
}

export function saveStoredSession(session: StoredAuthSession | null): void {
  try {
    if (!session) {
      localStorage.removeItem(AUTH_SESSION_KEY);
    } else {
      localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // ignore storage errors
  }
}

export function loadSyncMeta(): CloudSyncMeta {
  try {
    const raw = localStorage.getItem(SYNC_META_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CloudSyncMeta>;
      return {
        autoSync: parsed.autoSync !== false,
        lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
        syncedHashes:
          parsed.syncedHashes && typeof parsed.syncedHashes === 'object'
            ? parsed.syncedHashes
            : {},
      };
    }
  } catch {
    // ignore
  }
  return { autoSync: true, lastSyncedAt: null, syncedHashes: {} };
}

export function saveSyncMeta(meta: CloudSyncMeta): void {
  try {
    localStorage.setItem(SYNC_META_KEY, JSON.stringify(meta));
  } catch {
    // ignore
  }
}

function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((v) => stableStringify(v)).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj)
    .filter((k) => obj[k] !== undefined)
    .sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`).join(',')}}`;
}

function fnv1aHex(str: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c ^ (i & 0xff);
    h2 = Math.imul(h2, 0x01000193);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

/** Canonical content hash over ledger state (excluding volatile updatedAt/history) */
export async function computeLedgerContentHash(data: StoredLedgerData): Promise<string> {
  const { updatedAt: _lu, ...ledgerCore } = data.ledger;
  const { updatedAt: _pu, ...preCore } = data.prePeriod;
  const canonical = stableStringify({
    ledger: ledgerCore,
    prePeriod: preCore,
    entries: data.entries.map(({ updatedAt: _eu, ...rest }) => rest),
    scenarios: (data.scenarios ?? []).map(({ updatedAt: _su, ...rest }) => rest),
    checkIns: data.checkIns ?? [],
  });

  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const bytes = new TextEncoder().encode(canonical);
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      // Fallback to deterministic FNV-1a
    }
  }
  return `fnv-${fnv1aHex(canonical)}`;
}

export function detectDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Web Browser';
  const ua = navigator.userAgent;
  const isMobile = /Mobile|Android|iPhone|iPad/i.test(ua);
  const os = /Windows/i.test(ua)
    ? 'Windows'
    : /Mac OS X|Macintosh/i.test(ua)
      ? 'macOS'
      : /iPhone|iPad/i.test(ua)
        ? 'iOS'
        : /Android/i.test(ua)
          ? 'Android'
          : /Linux/i.test(ua)
            ? 'Linux'
            : 'Web';
  return `${os} ${isMobile ? 'Mobile' : 'Desktop'}`;
}

async function apiJson<T>(
  path: string,
  options: { method?: string; token?: string; body?: unknown } = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers['Authorization'] = `Bearer ${options.token}`;
  }
  const res = await fetch(path, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const text = await res.text();
  let json: Record<string, unknown> = {};
  if (text) {
    try {
      json = JSON.parse(text) as Record<string, unknown>;
    } catch {
      json = { error: text };
    }
  }

  if (!res.ok) {
    throw new CloudApiError(
      res.status,
      typeof json.code === 'string' ? json.code : undefined,
      typeof json.error === 'string' ? json.error : `HTTP ${res.status}`,
    );
  }
  return json as T;
}

export const cloudApi = {
  register(input: {
    email: string;
    password: string;
    displayName?: string;
    acceptPolicies: boolean;
  }) {
    return apiJson<StoredAuthSession>('/api/auth/register', {
      method: 'POST',
      body: { ...input, deviceLabel: detectDeviceLabel() },
    });
  },

  login(input: { email: string; password: string }) {
    return apiJson<StoredAuthSession>('/api/auth/login', {
      method: 'POST',
      body: { ...input, deviceLabel: detectDeviceLabel() },
    });
  },

  me(token: string) {
    return apiJson<{
      user: CloudUser;
      cloudStats: { ledgerCount: number; lastSyncedAt: string | null };
    }>('/api/auth/me', { token });
  },

  updateProfile(
    token: string,
    patch: { displayName?: string; currentPassword?: string; newPassword?: string },
  ) {
    return apiJson<{ user: CloudUser }>('/api/auth/me', {
      method: 'PATCH',
      token,
      body: patch,
    });
  },

  logout(token: string) {
    return apiJson<{ ok: boolean }>('/api/auth/logout', {
      method: 'POST',
      token,
    });
  },

  deleteAccount(token: string, password: string) {
    return apiJson<{ ok: boolean }>('/api/auth/account', {
      method: 'DELETE',
      token,
      body: { password },
    });
  },

  sync(
    token: string,
    payload: {
      ledgers: Array<{
        ledgerId: string;
        data: StoredLedgerData;
        contentHash: string;
        updatedAt: string;
        baseSyncedHash?: string | null;
      }>;
      deletedLedgers?: Record<string, string>;
      conflictSuffix?: string;
    },
  ) {
    return apiJson<CloudSyncResponse>('/api/cloud/sync', {
      method: 'POST',
      token,
      body: payload,
    });
  },
};
