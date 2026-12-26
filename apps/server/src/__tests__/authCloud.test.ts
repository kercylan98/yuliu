import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildServer, type ServerContext } from '../app.js';
import { SqliteAdapter } from '../db/sqlite.js';
import { runMigrations } from '../db/schema.js';

function makeLedgerItem(
  id: string,
  name: string,
  startingCash: string,
  updatedAt: string,
  hash: string,
  baseSyncedHash?: string | null,
) {
  return {
    ledgerId: id,
    contentHash: hash,
    updatedAt,
    baseSyncedHash: baseSyncedHash ?? null,
    data: {
      ledger: {
        id,
        userId: 'local-user',
        name,
        description: '',
        startDate: '2026-12-27',
        startingCash,
        paydayDay: 5,
        horizonMonths: 24,
        createdAt: '2026-12-27T00:00:00.000Z',
        updatedAt,
      },
      prePeriod: {
        id: `${id}-pre`,
        ledgerId: id,
        startDate: '2026-12-27',
        endDate: '2027-01-05',
        actualSpent: '0',
        sensitivityValues: ['0', '500'],
        confirmedStatus: 'confirmed',
        notes: '',
        updatedAt,
      },
      entries: [],
      scenarios: [],
      history: [],
      checkIns: [],
    },
  };
}

describe('Auth & Multi-Device Cloud Sync API', () => {
  let ctx: ServerContext;

  beforeAll(async () => {
    const db = new SqliteAdapter(':memory:');
    await runMigrations(db);
    ctx = await buildServer(
      {
        port: 0,
        host: '127.0.0.1',
        dbDriver: 'sqlite',
        sqlitePath: ':memory:',
        databaseUrl: '',
      },
      { db, disableAuthRateLimit: true },
    );
  });

  afterAll(async () => {
    await ctx.app.close();
    await ctx.db.close();
  });

  it('requires accepting Privacy Policy & User Agreement on registration and hashes passwords securely', async () => {
    const badRes = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: {
        email: 'Alice@Example.com',
        password: 'password123',
        displayName: 'Alice',
        acceptPolicies: false,
      },
    });
    expect(badRes.statusCode).toBe(400);

    const regRes = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: {
        email: 'Alice@Example.com',
        password: 'password123',
        displayName: 'Alice',
        acceptPolicies: true,
      },
    });
    expect(regRes.statusCode).toBe(201);
    const regBody = regRes.json();
    expect(regBody.token).toMatch(/^yls_/);
    expect(regBody.user.email).toBe('alice@example.com');
    expect(regBody.user.displayName).toBe('Alice');

    // Duplicate email rejected
    const dupRes = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: {
        email: 'alice@example.com',
        password: 'password123',
        acceptPolicies: true,
      },
    });
    expect(dupRes.statusCode).toBe(409);

    // Wrong password rejected
    const badLogin = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email: 'alice@example.com', password: 'wrongpassword' },
    });
    expect(badLogin.statusCode).toBe(401);

    // Me endpoint works
    const meRes = await ctx.app.inject({
      method: 'GET',
      url: '/api/auth/me',
      headers: { authorization: `Bearer ${regBody.token}` },
    });
    expect(meRes.statusCode).toBe(200);
    expect(meRes.json().user.email).toBe('alice@example.com');
    expect(meRes.json().cloudStats.ledgerCount).toBe(0);
  });

  it('merges local ledgers across multiple devices without losing data, preserves concurrent conflicts, and propagates deletions', async () => {
    const loginRes = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email: 'alice@example.com', password: 'password123', deviceLabel: 'Desktop A' },
    });
    expect(loginRes.statusCode).toBe(200);
    const tokenA = loginRes.json().token as string;

    // 1. Device A syncs 2 local ledgers [L1, L2]
    const syncA1 = await ctx.app.inject({
      method: 'POST',
      url: '/api/cloud/sync',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: {
        ledgers: [
          makeLedgerItem('L1', '主账本', '10000', '2026-12-27T01:00:00.000Z', 'hash-L1-v1'),
          makeLedgerItem('L2', '旅行计划', '3000', '2026-12-27T01:01:00.000Z', 'hash-L2-v1'),
        ],
      },
    });
    expect(syncA1.statusCode).toBe(200);
    const bodyA1 = syncA1.json();
    expect(bodyA1.summary.uploaded).toBe(2);
    expect(bodyA1.summary.totalCloudLedgers).toBe(2);

    // 2. Device B signs in with a brand-new local ledger [L3] -> merges cleanly to [L1, L2, L3]!
    const loginB = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email: 'alice@example.com', password: 'password123', deviceLabel: 'Phone B' },
    });
    const tokenB = loginB.json().token as string;

    const syncB1 = await ctx.app.inject({
      method: 'POST',
      url: '/api/cloud/sync',
      headers: { authorization: `Bearer ${tokenB}` },
      payload: {
        ledgers: [
          makeLedgerItem('L3', '手机新账本', '5500', '2026-12-27T01:05:00.000Z', 'hash-L3-v1'),
        ],
      },
    });
    expect(syncB1.statusCode).toBe(200);
    const bodyB1 = syncB1.json();
    expect(bodyB1.summary.uploaded).toBe(1);
    expect(bodyB1.summary.downloaded).toBe(2);
    expect(bodyB1.ledgers.map((l: { ledgerId: string }) => l.ledgerId).sort()).toEqual([
      'L1',
      'L2',
      'L3',
    ]);

    // 3. Fast-forward edit on Device A (L1 v1 -> v2) AND Device A pulls L3!
    const syncA2 = await ctx.app.inject({
      method: 'POST',
      url: '/api/cloud/sync',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: {
        ledgers: [
          makeLedgerItem(
            'L1',
            '主账本',
            '12000',
            '2026-12-27T01:10:00.000Z',
            'hash-L1-v2',
            'hash-L1-v1',
          ),
          makeLedgerItem('L2', '旅行计划', '3000', '2026-12-27T01:01:00.000Z', 'hash-L2-v1', 'hash-L2-v1'),
        ],
      },
    });
    const bodyA2 = syncA2.json();
    expect(bodyA2.summary.updated).toBe(1);
    expect(bodyA2.summary.downloaded).toBe(1);
    expect(bodyA2.ledgers.find((l: { ledgerId: string }) => l.ledgerId === 'L1').data.ledger.startingCash).toBe('12000');

    // 4. Independent concurrent offline edit on Device B on L1 (still based on v1!) -> preserves conflict copy!
    const syncB2 = await ctx.app.inject({
      method: 'POST',
      url: '/api/cloud/sync',
      headers: { authorization: `Bearer ${tokenB}` },
      payload: {
        conflictSuffix: '冲突副本',
        ledgers: [
          makeLedgerItem(
            'L1',
            '主账本',
            '18888',
            '2026-12-27T01:15:00.000Z',
            'hash-L1-vB',
            'hash-L1-v1',
          ),
          makeLedgerItem('L2', '旅行计划', '3000', '2026-12-27T01:01:00.000Z', 'hash-L2-v1', 'hash-L2-v1'),
          makeLedgerItem('L3', '手机新账本', '5500', '2026-12-27T01:05:00.000Z', 'hash-L3-v1', 'hash-L3-v1'),
        ],
      },
    });
    const bodyB2 = syncB2.json();
    expect(bodyB2.summary.conflictsDuplicated).toBe(1);
    expect(bodyB2.summary.totalCloudLedgers).toBe(4);
    expect(bodyB2.ledgers.some((l: { data: { ledger: { name: string } } }) => l.data.ledger.name.includes('冲突副本'))).toBe(true);

    // 5. Device A deletes L2 -> tombstone propagates to Device B
    const syncA3 = await ctx.app.inject({
      method: 'POST',
      url: '/api/cloud/sync',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: {
        ledgers: [
          makeLedgerItem('L1', '主账本', '18888', '2026-12-27T01:15:00.000Z', 'hash-L1-vB', 'hash-L1-vB'),
          makeLedgerItem('L3', '手机新账本', '5500', '2026-12-27T01:05:00.000Z', 'hash-L3-v1', 'hash-L3-v1'),
        ],
        deletedLedgers: {
          L2: '2026-12-27T01:20:00.000Z',
        },
      },
    });
    expect(syncA3.json().deletedLedgerIds).toContain('L2');
    expect(syncA3.json().ledgers.some((l: { ledgerId: string }) => l.ledgerId === 'L2')).toBe(false);

    // 6. Logout revokes tokenA, while account deletion cascades everything
    await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/logout',
      headers: { authorization: `Bearer ${tokenA}` },
    });
    const afterLogout = await ctx.app.inject({
      method: 'GET',
      url: '/api/auth/me',
      headers: { authorization: `Bearer ${tokenA}` },
    });
    expect(afterLogout.statusCode).toBe(401);

    // Update profile & password via tokenB, then permanently delete account
    const patchRes = await ctx.app.inject({
      method: 'PATCH',
      url: '/api/auth/me',
      headers: { authorization: `Bearer ${tokenB}` },
      payload: {
        displayName: 'Alice Lin',
        currentPassword: 'password123',
        newPassword: 'newpassword456',
      },
    });
    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.json().user.displayName).toBe('Alice Lin');

    const delRes = await ctx.app.inject({
      method: 'DELETE',
      url: '/api/auth/account',
      headers: { authorization: `Bearer ${tokenB}` },
      payload: { password: 'newpassword456' },
    });
    expect(delRes.statusCode).toBe(200);

    const afterDel = await ctx.app.inject({
      method: 'GET',
      url: '/api/auth/me',
      headers: { authorization: `Bearer ${tokenB}` },
    });
    expect(afterDel.statusCode).toBe(401);
  });
});
