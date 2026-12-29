import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { SensitivityParamKey } from '@yuliu/shared';
import type { LedgerService } from '../services/ledgerService.js';
import { buildLedgerXlsxBuffer } from '../services/xlsxExport.js';

const entryKindEnum = z.enum([
  'income',
  'liability',
  'recurring',
  'oneoff',
  'financing',
  'investment',
  'reserve',
]);
const confirmedEnum = z.enum(['confirmed', 'assumed']);
const sensitivityParamEnum = z.enum([
  'pre_period_spent',
  'financing_principal',
  'living_amount',
  'housing_fund',
  'bonus_13',
  'reserve_amount',
]);

export function registerApiRoutes(
  app: FastifyInstance,
  service: LedgerService,
  meta: { dbDriver: string },
) {
  app.get('/api/health', async () => ({
    status: 'ok',
    dbDriver: meta.dbDriver,
    timestamp: new Date().toISOString(),
  }));

  // ==================== Ledgers ====================

  app.get('/api/ledgers', async () => {
    const ledgers = await service.listLedgers();
    return { ledgers, dbDriver: meta.dbDriver };
  });

  app.post('/api/ledgers', async (req) => {
    const body = z
      .object({
        name: z.string().min(1),
        description: z.string().optional(),
        withSeedTemplate: z.boolean().optional(),
      })
      .parse(req.body);
    const ledger = await service.createLedger(body);
    return { ledger };
  });

  app.get('/api/ledgers/:ledgerId', async (req) => {
    const { ledgerId } = req.params as { ledgerId: string };
    const { scenarioId } = req.query as { scenarioId?: string };
    const ws = await service.getWorkspace(ledgerId, scenarioId || null);
    return { ...ws, dbDriver: meta.dbDriver };
  });

  app.patch('/api/ledgers/:ledgerId', async (req) => {
    const { ledgerId } = req.params as { ledgerId: string };
    const { scenarioId } = req.query as { scenarioId?: string };
    const body = z
      .object({
        name: z.string().min(1).optional(),
        description: z.string().optional(),
        startDate: z.string().optional(),
        startingCash: z.string().optional(),
        paydayDay: z.number().int().min(1).max(31).optional(),
        horizonMonths: z.number().int().min(1).max(1200).optional(),
        cashAdvanceConfig: z.record(z.unknown()).optional(),
      })
      .parse(req.body);
    return service.updateLedger(ledgerId, body as never, scenarioId || null);
  });

  // ==================== Pre-Period ====================

  app.patch('/api/ledgers/:ledgerId/pre-period', async (req) => {
    const { ledgerId } = req.params as { ledgerId: string };
    const { scenarioId } = req.query as { scenarioId?: string };
    const body = z
      .object({
        startDate: z.string().optional(),
        endDate: z.string().optional(),
        actualSpent: z.string().nullable().optional(),
        sensitivityValues: z.array(z.string()).optional(),
        confirmedStatus: confirmedEnum.optional(),
        notes: z.string().optional(),
      })
      .parse(req.body);
    return service.updatePrePeriod(ledgerId, body, scenarioId || null);
  });

  // ==================== Entries ====================

  app.post('/api/ledgers/:ledgerId/entries', async (req) => {
    const { ledgerId } = req.params as { ledgerId: string };
    const { scenarioId } = req.query as { scenarioId?: string };
    const body = z
      .object({
        code: z.string().optional(),
        kind: entryKindEnum,
        name: z.string().min(1),
        source: z.string().default(''),
        isActive: z.boolean().default(true),
        confirmedStatus: confirmedEnum.default('assumed'),
        effectiveDate: z.string().nullable().default(null),
        endDate: z.string().nullable().default(null),
        notes: z.string().default(''),
        sortOrder: z.number().int().optional(),
        payload: z.record(z.unknown()),
      })
      .parse(req.body);
    return service.createEntry(ledgerId, body as never, scenarioId || null);
  });

  app.patch('/api/ledgers/:ledgerId/entries/:entryId', async (req) => {
    const { ledgerId, entryId } = req.params as { ledgerId: string; entryId: string };
    const { scenarioId } = req.query as { scenarioId?: string };
    const body = z
      .object({
        code: z.string().optional(),
        kind: entryKindEnum.optional(),
        name: z.string().min(1).optional(),
        source: z.string().optional(),
        isActive: z.boolean().optional(),
        confirmedStatus: confirmedEnum.optional(),
        effectiveDate: z.string().nullable().optional(),
        endDate: z.string().nullable().optional(),
        notes: z.string().optional(),
        sortOrder: z.number().int().optional(),
        payload: z.record(z.unknown()).optional(),
      })
      .parse(req.body);
    return service.updateEntry(ledgerId, entryId, body, scenarioId || null);
  });

  app.post('/api/ledgers/:ledgerId/entries/:entryId/clone', async (req) => {
    const { ledgerId, entryId } = req.params as { ledgerId: string; entryId: string };
    const { scenarioId } = req.query as { scenarioId?: string };
    return service.cloneEntry(ledgerId, entryId, scenarioId || null);
  });

  // ==================== Recalc & Run History ====================

  app.post('/api/ledgers/:ledgerId/recalc', async (req) => {
    const { ledgerId } = req.params as { ledgerId: string };
    const body = z
      .object({
        scenarioId: z.string().nullable().optional(),
        triggeredBy: z.string().optional(),
        triggerNote: z.string().optional(),
        forceNewRun: z.boolean().optional(),
      })
      .parse(req.body ?? {});
    return service.recalc(ledgerId, body.scenarioId ?? null, {
      triggeredBy: body.triggeredBy,
      triggerNote: body.triggerNote,
      forceNewRun: body.forceNewRun,
    });
  });

  app.get('/api/ledgers/:ledgerId/runs', async (req) => {
    const { ledgerId } = req.params as { ledgerId: string };
    const { limit } = req.query as { limit?: string };
    const runs = await service.listRuns(ledgerId, limit ? Number(limit) : 30);
    return { runs };
  });

  app.get('/api/ledgers/:ledgerId/runs/:runId', async (req) => {
    const { runId } = req.params as { runId: string };
    return service.getRunDetail(runId);
  });

  app.post('/api/ledgers/:ledgerId/runs/:runId/rollback', async (req) => {
    const { ledgerId, runId } = req.params as { ledgerId: string; runId: string };
    return service.rollbackToRun(ledgerId, runId);
  });

  // ==================== Scenarios ====================

  app.get('/api/ledgers/:ledgerId/scenarios', async (req) => {
    const { ledgerId } = req.params as { ledgerId: string };
    const scenarios = await service.listScenarios(ledgerId);
    return { scenarios };
  });

  app.post('/api/ledgers/:ledgerId/scenarios', async (req) => {
    const { ledgerId } = req.params as { ledgerId: string };
    const body = z
      .object({
        name: z.string().min(1),
        description: z.string().optional(),
        overrides: z.record(z.unknown()).optional(),
        cloneFromScenarioId: z.string().optional(),
      })
      .parse(req.body);
    const scenario = await service.createScenario(ledgerId, body as never);
    return { scenario };
  });

  app.patch('/api/ledgers/:ledgerId/scenarios/:scenarioId', async (req) => {
    const { ledgerId, scenarioId } = req.params as { ledgerId: string; scenarioId: string };
    const body = z
      .object({
        name: z.string().min(1).optional(),
        description: z.string().optional(),
        overrides: z.record(z.unknown()).optional(),
      })
      .parse(req.body);
    return service.updateScenario(ledgerId, scenarioId, body as never);
  });

  app.delete('/api/ledgers/:ledgerId/scenarios/:scenarioId', async (req) => {
    const { ledgerId, scenarioId } = req.params as { ledgerId: string; scenarioId: string };
    await service.deleteScenario(ledgerId, scenarioId);
    return { ok: true };
  });

  app.post('/api/ledgers/:ledgerId/scenarios/:scenarioId/apply', async (req) => {
    const { ledgerId, scenarioId } = req.params as { ledgerId: string; scenarioId: string };
    return service.applyScenarioToLedger(ledgerId, scenarioId);
  });

  // ==================== Engine Analytics ====================

  app.post('/api/ledgers/:ledgerId/compare', async (req) => {
    const { ledgerId } = req.params as { ledgerId: string };
    const body = z
      .object({
        scenarioIds: z.array(z.string()).optional(),
      })
      .parse(req.body ?? {});
    const items = await service.compare(ledgerId, body.scenarioIds);
    return { items };
  });

  app.post('/api/ledgers/:ledgerId/sensitivity', async (req) => {
    const { ledgerId } = req.params as { ledgerId: string };
    const body = z
      .object({
        param: sensitivityParamEnum,
        values: z.array(z.string()).optional(),
        scenarioId: z.string().nullable().optional(),
      })
      .parse(req.body);
    return service.sensitivity(
      ledgerId,
      body.param as SensitivityParamKey,
      body.values,
      body.scenarioId ?? null,
    );
  });

  app.get('/api/ledgers/:ledgerId/turning-points', async (req) => {
    const { ledgerId } = req.params as { ledgerId: string };
    const { scenarioId } = req.query as { scenarioId?: string };
    const turningPoints = await service.turningPoints(ledgerId, scenarioId || null);
    return { turningPoints };
  });

  app.post('/api/ledgers/:ledgerId/early-settlement', async (req) => {
    const { ledgerId } = req.params as { ledgerId: string };
    const body = z
      .object({
        financingEntryId: z.string().min(1),
        targetMonthKey: z.string().regex(/^\d{4}-\d{2}$/),
        scenarioId: z.string().nullable().optional(),
      })
      .parse(req.body);
    const quote = await service.earlySettlement(
      ledgerId,
      body.financingEntryId,
      body.targetMonthKey,
      body.scenarioId ?? null,
    );
    return { quote };
  });

  app.get('/api/ledgers/:ledgerId/day-view', async (req) => {
    const { ledgerId } = req.params as { ledgerId: string };
    const { date, scenarioId } = req.query as { date: string; scenarioId?: string };
    if (!date) throw new Error('date query param is required (YYYY-MM-DD)');
    return service.dayView(ledgerId, date, scenarioId || null);
  });

  app.get('/api/ledgers/:ledgerId/assumptions', async (req) => {
    const { ledgerId } = req.params as { ledgerId: string };
    const { scenarioId } = req.query as { scenarioId?: string };
    const assumptions = await service.assumptions(ledgerId, scenarioId || null);
    return { assumptions };
  });

  // ==================== XLSX Export ====================

  app.get('/api/ledgers/:ledgerId/export.xlsx', async (req, reply) => {
    const { ledgerId } = req.params as { ledgerId: string };
    const { scenarioId } = req.query as { scenarioId?: string };
    const ws = await service.getWorkspace(ledgerId, scenarioId || null);
    const sc = scenarioId ? ws.scenarios.find((s) => s.id === scenarioId) : null;
    const buffer = await buildLedgerXlsxBuffer(ws.ledger, ws.latestRun, sc?.name);
    const filename = encodeURIComponent(`预流_${ws.ledger.name}${sc ? `_${sc.name}` : ''}.xlsx`);
    reply
      .header('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
      .header('Content-Disposition', `attachment; filename*=UTF-8''${filename}`)
      .send(buffer);
  });
}
