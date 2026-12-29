import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildServer, type ServerContext } from '../app.js';
import { SqliteAdapter } from '../db/sqlite.js';
import { runMigrations } from '../db/schema.js';

describe('Telemetry, User Feedback & Admin Console API', () => {
  let ctx: ServerContext;
  let adminToken = '';
  const prevAdminUser = process.env.ADMIN_USERNAME;
  const prevAdminPass = process.env.ADMIN_PASSWORD;
  const testUser = 'test-admin';
  const testPass = 'TestAdminPass98,';

  beforeAll(async () => {
    process.env.ADMIN_USERNAME = testUser;
    process.env.ADMIN_PASSWORD = testPass;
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
    if (prevAdminUser === undefined) delete process.env.ADMIN_USERNAME;
    else process.env.ADMIN_USERNAME = prevAdminUser;
    if (prevAdminPass === undefined) delete process.env.ADMIN_PASSWORD;
    else process.env.ADMIN_PASSWORD = prevAdminPass;
    await ctx.app.close();
    await ctx.db.close();
  });

  it('enforces exact admin credentials (including trailing comma) and blocks unauthorized access', async () => {
    // Unauthorized overview blocked
    const unauth = await ctx.app.inject({ method: 'GET', url: '/api/admin/overview' });
    expect(unauth.statusCode).toBe(401);

    // Missing trailing comma must fail
    const badLogin = await ctx.app.inject({
      method: 'POST',
      url: '/api/admin/login',
      payload: { username: testUser, password: 'TestAdminPass98' },
    });
    expect(badLogin.statusCode).toBe(401);

    // Exact credentials succeed
    const okLogin = await ctx.app.inject({
      method: 'POST',
      url: '/api/admin/login',
      payload: { username: testUser, password: testPass },
    });
    expect(okLogin.statusCode).toBe(200);
    const body = okLogin.json();
    expect(body.token).toMatch(/^yla_/);
    expect(body.admin.username).toBe(testUser);
    adminToken = body.token;

    // Session verification succeeds
    const me = await ctx.app.inject({
      method: 'GET',
      url: '/api/admin/me',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(me.statusCode).toBe(200);
    expect(me.json().admin.username).toBe(testUser);
  });

  it('records privacy-safe telemetry (ignoring bots), aggregates PV/UV/channels/funnel, and handles feedbacks end-to-end', async () => {
    // Bot visit ignored
    const botRes = await ctx.app.inject({
      method: 'POST',
      url: '/api/telemetry/event',
      headers: { 'user-agent': 'Googlebot/2.1 (+http://www.google.com/bot.html)' },
      payload: { eventType: 'page_view', visitorId: 'bot-1', sessionId: 'bs-1' },
    });
    expect(botRes.statusCode).toBe(200);
    expect(botRes.json().recorded).toBe(false);

    // Real promo visits from Xiaohongshu & WeChat
    await ctx.app.inject({
      method: 'POST',
      url: '/api/telemetry/event',
      headers: {
        'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) MicroMessenger/8.0',
      },
      payload: {
        eventType: 'page_view',
        visitorId: 'v-user-1',
        sessionId: 's-1',
        utmSource: 'xiaohongshu',
        utmCampaign: 'launch',
        deviceType: 'mobile',
        lang: 'zh-CN',
        screenSize: '390x844',
      },
    });
    await ctx.app.inject({
      method: 'POST',
      url: '/api/telemetry/event',
      headers: {
        'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) Chrome/130.0.0.0 Safari/537.36',
      },
      payload: {
        eventType: 'page_view',
        visitorId: 'v-user-2',
        sessionId: 's-2',
        referrer: 'https://www.zhihu.com/question/12345',
        deviceType: 'duo',
        lang: 'en-US',
        screenSize: '1024x768',
      },
    });
    await ctx.app.inject({
      method: 'POST',
      url: '/api/telemetry/event',
      payload: {
        eventType: 'template_loaded',
        visitorId: 'v-user-1',
        sessionId: 's-1',
      },
    });

    // Too-short feedback rejected
    const badFb = await ctx.app.inject({
      method: 'POST',
      url: '/api/feedback',
      payload: { category: 'feature', content: 'hi' },
    });
    expect(badFb.statusCode).toBe(400);

    // Valid guest feedback submitted
    const fbRes = await ctx.app.inject({
      method: 'POST',
      url: '/api/feedback',
      payload: {
        category: 'feature',
        rating: 5,
        content: '非常喜欢预流的斩杀线与提前结清省息测算，希望支持导出周报！',
        contact: 'tester@example.com',
        visitorId: 'v-user-1',
        pageUrl: '/?utm_source=xiaohongshu',
        lang: 'zh-CN',
        deviceType: 'mobile',
        screenSize: '390x844',
      },
    });
    expect(fbRes.statusCode).toBe(201);
    const fbId = fbRes.json().id as string;
    expect(fbId).toMatch(/^fb-/);

    // Admin overview aggregates accurately
    const ovRes = await ctx.app.inject({
      method: 'GET',
      url: '/api/admin/overview?days=7',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(ovRes.statusCode).toBe(200);
    const ov = ovRes.json();
    expect(ov.summary.totalPv).toBe(2);
    expect(ov.summary.totalUv).toBe(2);
    expect(ov.summary.todayPv).toBe(2);
    expect(ov.summary.totalFeedbacks).toBe(1);
    expect(ov.summary.pendingFeedbacks).toBe(1);
    expect(ov.summary.avgRating).toBe(5);
    expect(ov.channels.map((c: { source: string }) => c.source)).toEqual(
      expect.arrayContaining(['xiaohongshu', 'zhihu.com']),
    );
    expect(ov.devices.map((d: { key: string }) => d.key)).toEqual(
      expect.arrayContaining(['mobile', 'duo']),
    );

    // Admin list, patch, CSV export, delete & logout
    const listRes = await ctx.app.inject({
      method: 'GET',
      url: '/api/admin/feedbacks?status=new&q=周报',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(listRes.statusCode).toBe(200);
    expect(listRes.json().items.length).toBe(1);

    const patchRes = await ctx.app.inject({
      method: 'PATCH',
      url: `/api/admin/feedbacks/${fbId}`,
      headers: { Authorization: `Bearer ${adminToken}` },
      payload: { status: 'resolved', adminNote: '已纳入下个版本排期' },
    });
    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.json().item.status).toBe('resolved');
    expect(patchRes.json().item.adminNote).toBe('已纳入下个版本排期');

    const csvRes = await ctx.app.inject({
      method: 'GET',
      url: '/api/admin/feedbacks/export.csv',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(csvRes.statusCode).toBe(200);
    expect(csvRes.body.startsWith('\uFEFFID,CreatedAt')).toBe(true);
    expect(csvRes.body).toContain('已纳入下个版本排期');

    const delRes = await ctx.app.inject({
      method: 'DELETE',
      url: `/api/admin/feedbacks/${fbId}`,
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(delRes.statusCode).toBe(200);

    await ctx.app.inject({
      method: 'POST',
      url: '/api/admin/logout',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const afterLogout = await ctx.app.inject({
      method: 'GET',
      url: '/api/admin/me',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(afterLogout.statusCode).toBe(401);
  });
});
