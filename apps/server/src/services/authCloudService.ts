import crypto from 'node:crypto';
import type { DbAdapter } from '../db/adapter.js';

export const CURRENT_POLICY_VERSION = '2026-12-27';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const MAX_HISTORY_CLOUD = 10;

export class AuthHttpError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'AuthHttpError';
  }
}

export interface AuthAccountPublic {
  id: string;
  email: string;
  displayName: string;
  policyVersion: string;
  agreedTermsAt: string;
  agreedPrivacyAt: string;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface CloudLedgerPayload {
  ledger: {
    id: string;
    name: string;
    updatedAt?: string;
    createdAt?: string;
    [key: string]: unknown;
  };
  prePeriod: Record<string, unknown>;
  entries: unknown[];
  scenarios?: unknown[];
  history?: unknown[];
  checkIns?: unknown[];
  [key: string]: unknown;
}

export interface ClientSyncLedgerItem {
  ledgerId: string;
  data: CloudLedgerPayload;
  contentHash: string;
  updatedAt: string;
  baseSyncedHash?: string | null;
}

export interface SyncRequestPayload {
  ledgers: ClientSyncLedgerItem[];
  deletedLedgers?: Record<string, string>;
  conflictSuffix?: string;
}

export interface SyncResultLedgerItem {
  ledgerId: string;
  data: CloudLedgerPayload;
  contentHash: string;
  updatedAt: string;
  serverUpdatedAt: string;
}

export interface SyncResponsePayload {
  syncedAt: string;
  ledgers: SyncResultLedgerItem[];
  deletedLedgerIds: string[];
  summary: {
    uploaded: number;
    downloaded: number;
    updated: number;
    deleted: number;
    conflictsDuplicated: number;
    totalCloudLedgers: number;
  };
}

interface AccountRow {
  id: string;
  email: string;
  display_name: string;
  password_hash: string;
  agreed_terms_at: unknown;
  agreed_privacy_at: unknown;
  policy_version: string;
  created_at: unknown;
  updated_at: unknown;
  last_login_at: unknown;
}

interface CloudLedgerRow {
  id: string;
  account_id: string;
  ledger_id: string;
  name: string;
  data_json: unknown;
  content_hash: string;
  deleted: unknown;
  client_updated_at: unknown;
  server_updated_at: unknown;
}

function toIsoStr(v: unknown): string {
  if (v instanceof Date) return v.toISOString();
  return String(v ?? '');
}

function toIsoStrOrNull(v: unknown): string | null {
  if (v === null || v === undefined || v === '') return null;
  return toIsoStr(v);
}

function toBool(v: unknown): boolean {
  return v === true || v === 1 || v === '1' || v === 'true';
}

function parseJsonObj<T>(v: unknown): T {
  if (typeof v === 'string') return JSON.parse(v) as T;
  return v as T;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hashHex] = parts;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

function sha256Hex(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

function generateSessionToken(): string {
  return `yls_${crypto.randomBytes(32).toString('base64url')}`;
}

function sanitizeLedgerForCloud(data: CloudLedgerPayload): CloudLedgerPayload {
  return {
    ...data,
    history: Array.isArray(data.history) ? data.history.slice(0, MAX_HISTORY_CLOUD) : [],
    scenarios: Array.isArray(data.scenarios) ? data.scenarios : [],
    entries: Array.isArray(data.entries) ? data.entries : [],
    checkIns: Array.isArray(data.checkIns) ? data.checkIns : [],
  };
}

function toPublicAccount(row: AccountRow): AuthAccountPublic {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    policyVersion: row.policy_version,
    agreedTermsAt: toIsoStr(row.agreed_terms_at),
    agreedPrivacyAt: toIsoStr(row.agreed_privacy_at),
    createdAt: toIsoStr(row.created_at),
    lastLoginAt: toIsoStrOrNull(row.last_login_at),
  };
}

function compareIsoTime(a: string, b: string): number {
  const ta = Date.parse(a);
  const tb = Date.parse(b);
  if (Number.isFinite(ta) && Number.isFinite(tb)) {
    return ta - tb;
  }
  return a.localeCompare(b);
}

function buildConflictClone(
  source: CloudLedgerPayload,
  suffix: string,
  nowIso: string,
): { ledgerId: string; data: CloudLedgerPayload; contentHash: string } {
  const newId = `ledger-merge-${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`;
  const baseName = String(source.ledger?.name || 'Ledger').trim();
  const safeSuffix = suffix.trim() || 'Sync Copy';
  const nextName = baseName.includes(safeSuffix) ? baseName : `${baseName} (${safeSuffix})`;
  const cloned: CloudLedgerPayload = {
    ...sanitizeLedgerForCloud(source),
    ledger: {
      ...source.ledger,
      id: newId,
      name: nextName,
      updatedAt: nowIso,
    },
    prePeriod: {
      ...source.prePeriod,
      id: `${newId}-pre`,
      ledgerId: newId,
      updatedAt: nowIso,
    },
    entries: (source.entries || []).map((e) => {
      const obj = e as Record<string, unknown>;
      return { ...obj, ledgerId: newId };
    }),
    scenarios: (source.scenarios || []).map((s) => {
      const obj = s as Record<string, unknown>;
      return { ...obj, ledgerId: newId };
    }),
  };
  const hash = sha256Hex(
    JSON.stringify({
      ledger: cloned.ledger,
      prePeriod: cloned.prePeriod,
      entries: cloned.entries,
      scenarios: cloned.scenarios,
      checkIns: cloned.checkIns,
    }),
  );
  return { ledgerId: newId, data: cloned, contentHash: hash };
}

export class AuthCloudService {
  constructor(private readonly db: DbAdapter) {}

  private async createSession(
    tx: DbAdapter,
    accountId: string,
    deviceLabel = '',
  ): Promise<{ token: string; expiresAt: string }> {
    const now = new Date();
    const nowIso = now.toISOString();
    const expiresAt = new Date(now.getTime() + SESSION_TTL_MS).toISOString();
    const token = generateSessionToken();
    const sessionId = `ses-${crypto.randomUUID()}`;
    await tx.execute(
      `INSERT INTO auth_sessions (id, account_id, token_hash, device_label, expires_at, created_at, last_used_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [sessionId, accountId, sha256Hex(token), deviceLabel.slice(0, 120), expiresAt, nowIso, nowIso],
    );
    return { token, expiresAt };
  }

  async register(input: {
    email: string;
    password: string;
    displayName?: string;
    acceptPolicies: boolean;
    deviceLabel?: string;
  }): Promise<{ token: string; expiresAt: string; user: AuthAccountPublic }> {
    if (!input.acceptPolicies) {
      throw new AuthHttpError(400, 'POLICIES_REQUIRED', '必须先阅读并同意《用户协议》和《隐私政策》');
    }
    const email = normalizeEmail(input.email);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new AuthHttpError(400, 'INVALID_EMAIL', '邮箱格式不正确');
    }
    if (input.password.length < 8 || input.password.length > 128) {
      throw new AuthHttpError(400, 'INVALID_PASSWORD', '密码长度需为 8–128 位');
    }

    const existing = await this.db.queryOne<{ id: string }>(
      'SELECT id FROM auth_accounts WHERE email = ?',
      [email],
    );
    if (existing) {
      throw new AuthHttpError(409, 'EMAIL_EXISTS', '该邮箱已注册，请直接登录');
    }

    const nowIso = new Date().toISOString();
    const id = `usr-${crypto.randomUUID()}`;
    const displayName = (input.displayName?.trim() || email.split('@')[0] || '用户').slice(0, 48);
    const passwordHash = hashPassword(input.password);

    return this.db.transaction(async (tx) => {
      await tx.execute(
        `INSERT INTO auth_accounts
         (id, email, display_name, password_hash, agreed_terms_at, agreed_privacy_at, policy_version, created_at, updated_at, last_login_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          email,
          displayName,
          passwordHash,
          nowIso,
          nowIso,
          CURRENT_POLICY_VERSION,
          nowIso,
          nowIso,
          nowIso,
        ],
      );
      const { token, expiresAt } = await this.createSession(tx, id, input.deviceLabel ?? '');
      return {
        token,
        expiresAt,
        user: {
          id,
          email,
          displayName,
          policyVersion: CURRENT_POLICY_VERSION,
          agreedTermsAt: nowIso,
          agreedPrivacyAt: nowIso,
          createdAt: nowIso,
          lastLoginAt: nowIso,
        },
      };
    });
  }

  async login(input: {
    email: string;
    password: string;
    deviceLabel?: string;
  }): Promise<{ token: string; expiresAt: string; user: AuthAccountPublic }> {
    const email = normalizeEmail(input.email);
    const row = await this.db.queryOne<AccountRow>(
      'SELECT * FROM auth_accounts WHERE email = ?',
      [email],
    );
    if (!row || !verifyPassword(input.password, row.password_hash)) {
      throw new AuthHttpError(401, 'INVALID_CREDENTIALS', '邮箱或密码错误');
    }

    const nowIso = new Date().toISOString();
    return this.db.transaction(async (tx) => {
      await tx.execute(
        'UPDATE auth_accounts SET last_login_at = ?, updated_at = ? WHERE id = ?',
        [nowIso, nowIso, row.id],
      );
      // Opportunistically clean expired sessions for this user
      await tx.execute(
        'DELETE FROM auth_sessions WHERE account_id = ? AND expires_at < ?',
        [row.id, nowIso],
      );
      const { token, expiresAt } = await this.createSession(tx, row.id, input.deviceLabel ?? '');
      return {
        token,
        expiresAt,
        user: { ...toPublicAccount(row), lastLoginAt: nowIso },
      };
    });
  }

  async authenticateToken(token: string): Promise<{
    user: AuthAccountPublic;
    sessionId: string;
  }> {
    const trimmed = token.trim();
    if (!trimmed) {
      throw new AuthHttpError(401, 'UNAUTHORIZED', '未登录或登录已失效');
    }
    const tokenHash = sha256Hex(trimmed);
    const nowIso = new Date().toISOString();

    const row = await this.db.queryOne<
      AccountRow & { session_id: string; expires_at: unknown; last_used_at: unknown }
    >(
      `SELECT a.*, s.id AS session_id, s.expires_at, s.last_used_at
       FROM auth_sessions s
       JOIN auth_accounts a ON a.id = s.account_id
       WHERE s.token_hash = ?`,
      [tokenHash],
    );

    if (!row) {
      throw new AuthHttpError(401, 'UNAUTHORIZED', '登录状态已失效，请重新登录');
    }
    if (compareIsoTime(toIsoStr(row.expires_at), nowIso) <= 0) {
      await this.db.execute('DELETE FROM auth_sessions WHERE id = ?', [row.session_id]);
      throw new AuthHttpError(401, 'SESSION_EXPIRED', '登录已过期，请重新登录');
    }

    // Refresh session last_used_at + sliding expiry if > 12h since last update
    const lastUsedMs = Date.parse(toIsoStr(row.last_used_at));
    if (!Number.isFinite(lastUsedMs) || Date.now() - lastUsedMs > 12 * 3600 * 1000) {
      const nextExpiry = new Date(Date.now() + SESSION_TTL_MS).toISOString();
      await this.db.execute(
        'UPDATE auth_sessions SET last_used_at = ?, expires_at = ? WHERE id = ?',
        [nowIso, nextExpiry, row.session_id],
      );
    }

    return {
      user: toPublicAccount(row),
      sessionId: row.session_id,
    };
  }

  async logout(token: string): Promise<void> {
    const trimmed = token.trim();
    if (!trimmed) return;
    await this.db.execute('DELETE FROM auth_sessions WHERE token_hash = ?', [sha256Hex(trimmed)]);
  }

  async getCloudStats(accountId: string): Promise<{
    ledgerCount: number;
    lastSyncedAt: string | null;
    ledgers: Array<{ ledgerId: string; name: string; clientUpdatedAt: string; serverUpdatedAt: string }>;
  }> {
    const rows = await this.db.query<{
      ledger_id: string;
      name: string;
      client_updated_at: unknown;
      server_updated_at: unknown;
    }>(
      `SELECT ledger_id, name, client_updated_at, server_updated_at
       FROM cloud_ledgers
       WHERE account_id = ? AND deleted = ?
       ORDER BY server_updated_at DESC`,
      [accountId, false],
    );
    return {
      ledgerCount: rows.length,
      lastSyncedAt: rows[0] ? toIsoStr(rows[0].server_updated_at) : null,
      ledgers: rows.map((r) => ({
        ledgerId: r.ledger_id,
        name: r.name,
        clientUpdatedAt: toIsoStr(r.client_updated_at),
        serverUpdatedAt: toIsoStr(r.server_updated_at),
      })),
    };
  }

  async updateProfile(
    accountId: string,
    patch: { displayName?: string; currentPassword?: string; newPassword?: string },
  ): Promise<AuthAccountPublic> {
    const row = await this.db.queryOne<AccountRow>(
      'SELECT * FROM auth_accounts WHERE id = ?',
      [accountId],
    );
    if (!row) {
      throw new AuthHttpError(404, 'ACCOUNT_NOT_FOUND', '账号不存在');
    }

    const nowIso = new Date().toISOString();
    let nextName = row.display_name;
    let nextHash = row.password_hash;

    if (patch.displayName !== undefined) {
      const cleaned = patch.displayName.trim().slice(0, 48);
      if (!cleaned) {
        throw new AuthHttpError(400, 'INVALID_NAME', '昵称不能为空');
      }
      nextName = cleaned;
    }

    if (patch.newPassword !== undefined) {
      if (!patch.currentPassword || !verifyPassword(patch.currentPassword, row.password_hash)) {
        throw new AuthHttpError(400, 'WRONG_PASSWORD', '当前密码不正确');
      }
      if (patch.newPassword.length < 8 || patch.newPassword.length > 128) {
        throw new AuthHttpError(400, 'INVALID_PASSWORD', '新密码长度需为 8–128 位');
      }
      nextHash = hashPassword(patch.newPassword);
    }

    await this.db.execute(
      'UPDATE auth_accounts SET display_name = ?, password_hash = ?, updated_at = ? WHERE id = ?',
      [nextName, nextHash, nowIso, accountId],
    );
    return {
      ...toPublicAccount(row),
      displayName: nextName,
    };
  }

  async deleteAccount(accountId: string, password: string): Promise<void> {
    const row = await this.db.queryOne<AccountRow>(
      'SELECT * FROM auth_accounts WHERE id = ?',
      [accountId],
    );
    if (!row) {
      throw new AuthHttpError(404, 'ACCOUNT_NOT_FOUND', '账号不存在');
    }
    if (!verifyPassword(password, row.password_hash)) {
      throw new AuthHttpError(400, 'WRONG_PASSWORD', '密码验证失败，无法注销账号');
    }
    await this.db.transaction(async (tx) => {
      await tx.execute('DELETE FROM cloud_ledgers WHERE account_id = ?', [accountId]);
      await tx.execute('DELETE FROM auth_sessions WHERE account_id = ?', [accountId]);
      await tx.execute('DELETE FROM auth_accounts WHERE id = ?', [accountId]);
    });
  }

  /**
   * Lossless multi-device cloud merge:
   * - Uploads new local ledgers from this device to cloud
   * - Downloads cloud-only ledgers created on other devices to this device
   * - Fast-forwards clean single-device edits
   * - Preserves concurrent independent edits as a merge copy (never silently drops user data)
   * - Honors timestamped deletion tombstones while letting newer edits resurrect safely
   */
  async syncLedgers(
    accountId: string,
    payload: SyncRequestPayload,
  ): Promise<SyncResponsePayload> {
    const nowIso = new Date().toISOString();
    const conflictSuffix = payload.conflictSuffix?.trim() || '同步合并副本';
    const clientDeleted = payload.deletedLedgers ?? {};

    return this.db.transaction(async (tx) => {
      const existingRows = await tx.query<CloudLedgerRow>(
        'SELECT * FROM cloud_ledgers WHERE account_id = ?',
        [accountId],
      );
      const cloudById = new Map<string, CloudLedgerRow>();
      for (const r of existingRows) {
        cloudById.set(r.ledger_id, r);
      }

      const clientById = new Map<string, ClientSyncLedgerItem>();
      for (const item of payload.ledgers) {
        if (item.ledgerId && item.data?.ledger) {
          clientById.set(item.ledgerId, item);
        }
      }

      let uploaded = 0;
      let downloaded = 0;
      let updated = 0;
      let deleted = 0;
      let conflictsDuplicated = 0;

      const upsertCloud = async (
        ledgerId: string,
        data: CloudLedgerPayload,
        contentHash: string,
        clientUpdatedAt: string,
        isDeleted: boolean,
      ) => {
        const cleanData = sanitizeLedgerForCloud(data);
        const name = String(cleanData.ledger?.name || 'Ledger').slice(0, 120);
        const rowId = `${accountId}::${ledgerId}`;
        const exists = cloudById.has(ledgerId);
        if (exists) {
          await tx.execute(
            `UPDATE cloud_ledgers
             SET name = ?, data_json = ?, content_hash = ?, deleted = ?, client_updated_at = ?, server_updated_at = ?
             WHERE account_id = ? AND ledger_id = ?`,
            [
              name,
              JSON.stringify(cleanData),
              contentHash,
              isDeleted,
              clientUpdatedAt,
              nowIso,
              accountId,
              ledgerId,
            ],
          );
        } else {
          await tx.execute(
            `INSERT INTO cloud_ledgers
             (id, account_id, ledger_id, name, data_json, content_hash, deleted, client_updated_at, server_updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              rowId,
              accountId,
              ledgerId,
              name,
              JSON.stringify(cleanData),
              contentHash,
              isDeleted,
              clientUpdatedAt,
              nowIso,
            ],
          );
        }
        cloudById.set(ledgerId, {
          id: rowId,
          account_id: accountId,
          ledger_id: ledgerId,
          name,
          data_json: cleanData,
          content_hash: contentHash,
          deleted: isDeleted,
          client_updated_at: clientUpdatedAt,
          server_updated_at: nowIso,
        });
      };

      // 1. Process explicit client deletions (tombstones)
      for (const [delId, delAt] of Object.entries(clientDeleted)) {
        if (clientById.has(delId)) continue; // Client re-created or kept it active
        const cloudRow = cloudById.get(delId);
        if (!cloudRow) continue;
        const cloudDel = toBool(cloudRow.deleted);
        const cloudUpdatedAt = toIsoStr(cloudRow.client_updated_at);
        if (!cloudDel && compareIsoTime(delAt, cloudUpdatedAt) >= 0) {
          const parsed = parseJsonObj<CloudLedgerPayload>(cloudRow.data_json);
          await upsertCloud(delId, parsed, cloudRow.content_hash, delAt, true);
          deleted += 1;
        }
      }

      // 2. Process all active local ledgers from this device
      for (const [ledgerId, item] of clientById.entries()) {
        const cloudRow = cloudById.get(ledgerId);
        const itemUpdatedAt = item.updatedAt || nowIso;

        if (!cloudRow) {
          // New local ledger -> upload to cloud!
          await upsertCloud(ledgerId, item.data, item.contentHash, itemUpdatedAt, false);
          uploaded += 1;
          continue;
        }

        const cloudDel = toBool(cloudRow.deleted);
        const cloudUpdatedAt = toIsoStr(cloudRow.client_updated_at);
        const cloudData = parseJsonObj<CloudLedgerPayload>(cloudRow.data_json);

        if (cloudDel) {
          // If client edited AFTER cloud deletion -> resurrect; else honor cloud delete
          if (compareIsoTime(itemUpdatedAt, cloudUpdatedAt) > 0) {
            await upsertCloud(ledgerId, item.data, item.contentHash, itemUpdatedAt, false);
            uploaded += 1;
          } else {
            deleted += 1;
          }
          continue;
        }

        // Both active! Check identical hash
        if (item.contentHash === cloudRow.content_hash) {
          continue;
        }

        // Fast-forward: client started from current cloud hash -> clean client edit wins
        if (item.baseSyncedHash && item.baseSyncedHash === cloudRow.content_hash) {
          await upsertCloud(ledgerId, item.data, item.contentHash, itemUpdatedAt, false);
          updated += 1;
          continue;
        }

        // Fast-forward: client didn't change since its last sync -> cloud edit wins
        if (item.baseSyncedHash && item.baseSyncedHash === item.contentHash) {
          downloaded += 1;
          continue;
        }

        // True concurrent divergence on same ledgerId -> keep newer as primary AND preserve older as conflict copy!
        const clientIsNewer = compareIsoTime(itemUpdatedAt, cloudUpdatedAt) >= 0;
        if (clientIsNewer) {
          const clone = buildConflictClone(cloudData, conflictSuffix, nowIso);
          await upsertCloud(clone.ledgerId, clone.data, clone.contentHash, cloudUpdatedAt, false);
          await upsertCloud(ledgerId, item.data, item.contentHash, itemUpdatedAt, false);
        } else {
          const clone = buildConflictClone(item.data, conflictSuffix, nowIso);
          await upsertCloud(clone.ledgerId, clone.data, clone.contentHash, itemUpdatedAt, false);
          downloaded += 1;
        }
        conflictsDuplicated += 1;
      }

      // 3. Collect merged result to return to client
      const mergedLedgers: SyncResultLedgerItem[] = [];
      const deletedLedgerIds: string[] = [];

      for (const row of cloudById.values()) {
        if (toBool(row.deleted)) {
          deletedLedgerIds.push(row.ledger_id);
          continue;
        }
        if (!clientById.has(row.ledger_id) && !clientDeleted[row.ledger_id]) {
          // Exists in cloud from another device -> count as downloaded
          downloaded += 1;
        }
        mergedLedgers.push({
          ledgerId: row.ledger_id,
          data: parseJsonObj<CloudLedgerPayload>(row.data_json),
          contentHash: row.content_hash,
          updatedAt: toIsoStr(row.client_updated_at),
          serverUpdatedAt: toIsoStr(row.server_updated_at),
        });
      }

      // Sort merged ledgers deterministically by createdAt
      mergedLedgers.sort((a, b) =>
        String(a.data.ledger?.createdAt ?? a.updatedAt).localeCompare(
          String(b.data.ledger?.createdAt ?? b.updatedAt),
        ),
      );

      return {
        syncedAt: nowIso,
        ledgers: mergedLedgers,
        deletedLedgerIds,
        summary: {
          uploaded,
          downloaded,
          updated,
          deleted,
          conflictsDuplicated,
          totalCloudLedgers: mergedLedgers.length,
        },
      };
    });
  }
}
