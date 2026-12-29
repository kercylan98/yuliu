import type { DbAdapter } from './adapter.js';

export const SCHEMA_VERSION = '20261229_003_analytics_feedback_admin';

export const SQLITE_DDL = `
CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  applied_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ledgers (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  start_date TEXT NOT NULL,
  starting_cash TEXT NOT NULL,
  payday_day INTEGER NOT NULL DEFAULT 5,
  horizon_months INTEGER NOT NULL DEFAULT 26,
  cash_advance_config_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pre_periods (
  id TEXT PRIMARY KEY,
  ledger_id TEXT NOT NULL UNIQUE REFERENCES ledgers(id) ON DELETE CASCADE,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  actual_spent TEXT,
  sensitivity_values_json TEXT NOT NULL,
  confirmed_status TEXT NOT NULL DEFAULT 'assumed',
  notes TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS entries (
  id TEXT PRIMARY KEY,
  ledger_id TEXT NOT NULL REFERENCES ledgers(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  kind TEXT NOT NULL,
  name TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 1,
  confirmed_status TEXT NOT NULL DEFAULT 'confirmed',
  effective_date TEXT,
  end_date TEXT,
  notes TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 100,
  payload_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_entries_ledger ON entries(ledger_id, sort_order);

CREATE TABLE IF NOT EXISTS scenarios (
  id TEXT PRIMARY KEY,
  ledger_id TEXT NOT NULL REFERENCES ledgers(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  is_baseline INTEGER NOT NULL DEFAULT 0,
  overrides_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_scenarios_ledger ON scenarios(ledger_id);

CREATE TABLE IF NOT EXISTS runs (
  id TEXT PRIMARY KEY,
  ledger_id TEXT NOT NULL REFERENCES ledgers(id) ON DELETE CASCADE,
  scenario_id TEXT REFERENCES scenarios(id) ON DELETE SET NULL,
  triggered_by TEXT NOT NULL,
  trigger_note TEXT NOT NULL DEFAULT '',
  params_hash TEXT NOT NULL,
  identity_passed INTEGER NOT NULL,
  snapshot_json TEXT NOT NULL,
  columns_json TEXT NOT NULL,
  summary_json TEXT NOT NULL,
  identity_check_json TEXT NOT NULL,
  change_summary_json TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_runs_ledger_created ON runs(ledger_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_runs_hash ON runs(ledger_id, params_hash);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  ledger_id TEXT NOT NULL REFERENCES ledgers(id) ON DELETE CASCADE,
  scenario_id TEXT,
  date TEXT NOT NULL,
  period_index INTEGER NOT NULL,
  month_key TEXT NOT NULL,
  sequence INTEGER NOT NULL,
  entry_id TEXT,
  entry_code TEXT,
  title TEXT NOT NULL,
  flow_type TEXT NOT NULL,
  column_key TEXT NOT NULL,
  column_label TEXT NOT NULL,
  amount TEXT NOT NULL,
  signed_cash_delta TEXT NOT NULL,
  debt_delta TEXT NOT NULL,
  balance_after TEXT NOT NULL,
  debt_after TEXT NOT NULL,
  confirmed_status TEXT NOT NULL,
  tags_json TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_events_run_seq ON events(run_id, sequence);
CREATE INDEX IF NOT EXISTS idx_events_run_date ON events(run_id, date);

CREATE TABLE IF NOT EXISTS monthly_views (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  ledger_id TEXT NOT NULL REFERENCES ledgers(id) ON DELETE CASCADE,
  scenario_id TEXT,
  period_index INTEGER NOT NULL,
  month_key TEXT NOT NULL,
  label TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  opening_balance TEXT NOT NULL,
  inflow_by_column_json TEXT NOT NULL,
  own_inflow_total TEXT NOT NULL,
  financing_inflow_total TEXT NOT NULL,
  total_inflow TEXT NOT NULL,
  outflow_by_column_json TEXT NOT NULL,
  total_outflow TEXT NOT NULL,
  net_cashflow TEXT NOT NULL,
  own_net_cashflow TEXT NOT NULL,
  closing_balance TEXT NOT NULL,
  reserve_amount TEXT NOT NULL,
  reserve_check_active INTEGER NOT NULL,
  below_reserve INTEGER NOT NULL,
  reserve_violation INTEGER NOT NULL,
  available_buffer TEXT NOT NULL,
  ending_financing_debt TEXT NOT NULL,
  monthly_rigid_outflow TEXT NOT NULL,
  has_assumed_events INTEGER NOT NULL,
  min_intraday_balance TEXT NOT NULL,
  min_intraday_date TEXT NOT NULL,
  identity_passed INTEGER NOT NULL,
  identity_diff TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_monthly_views_run_period ON monthly_views(run_id, period_index);

CREATE TABLE IF NOT EXISTS auth_accounts (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  agreed_terms_at TEXT NOT NULL,
  agreed_privacy_at TEXT NOT NULL,
  policy_version TEXT NOT NULL DEFAULT '2026-12-27',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  last_login_at TEXT
);

CREATE TABLE IF NOT EXISTS auth_sessions (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES auth_accounts(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  device_label TEXT NOT NULL DEFAULT '',
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  last_used_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_auth_sessions_account ON auth_sessions(account_id);
CREATE INDEX IF NOT EXISTS idx_auth_sessions_expires ON auth_sessions(expires_at);

CREATE TABLE IF NOT EXISTS cloud_ledgers (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES auth_accounts(id) ON DELETE CASCADE,
  ledger_id TEXT NOT NULL,
  name TEXT NOT NULL,
  data_json TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  deleted INTEGER NOT NULL DEFAULT 0,
  client_updated_at TEXT NOT NULL,
  server_updated_at TEXT NOT NULL,
  UNIQUE(account_id, ledger_id)
);
CREATE INDEX IF NOT EXISTS idx_cloud_ledgers_account ON cloud_ledgers(account_id, deleted);

CREATE TABLE IF NOT EXISTS analytics_events (
  id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  visitor_id TEXT NOT NULL,
  session_id TEXT NOT NULL,
  account_id TEXT,
  path TEXT NOT NULL DEFAULT '/',
  referrer TEXT NOT NULL DEFAULT '',
  referrer_host TEXT NOT NULL DEFAULT 'direct',
  utm_source TEXT NOT NULL DEFAULT '',
  utm_medium TEXT NOT NULL DEFAULT '',
  utm_campaign TEXT NOT NULL DEFAULT '',
  device_type TEXT NOT NULL DEFAULT 'desktop',
  os_name TEXT NOT NULL DEFAULT 'Other',
  browser_name TEXT NOT NULL DEFAULT 'Other',
  lang TEXT NOT NULL DEFAULT 'zh-CN',
  screen_size TEXT NOT NULL DEFAULT '',
  ip_hash TEXT NOT NULL DEFAULT '',
  meta_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_analytics_created ON analytics_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_type_created ON analytics_events(event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_visitor ON analytics_events(visitor_id, created_at DESC);

CREATE TABLE IF NOT EXISTS user_feedbacks (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL DEFAULT 'feature',
  rating INTEGER,
  content TEXT NOT NULL,
  contact TEXT NOT NULL DEFAULT '',
  account_id TEXT,
  user_email TEXT NOT NULL DEFAULT '',
  visitor_id TEXT NOT NULL DEFAULT '',
  page_url TEXT NOT NULL DEFAULT '',
  lang TEXT NOT NULL DEFAULT 'zh-CN',
  device_type TEXT NOT NULL DEFAULT 'desktop',
  screen_size TEXT NOT NULL DEFAULT '',
  user_agent TEXT NOT NULL DEFAULT '',
  app_version TEXT NOT NULL DEFAULT '',
  ip_hash TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new',
  admin_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_feedbacks_status_created ON user_feedbacks(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_feedbacks_created ON user_feedbacks(created_at DESC);

CREATE TABLE IF NOT EXISTS admin_sessions (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  last_used_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires ON admin_sessions(expires_at);
`;

export const POSTGRES_DDL = `
CREATE TABLE IF NOT EXISTS schema_migrations (
  version TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT,
  created_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS ledgers (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  start_date TEXT NOT NULL,
  starting_cash NUMERIC(18, 6) NOT NULL,
  payday_day INTEGER NOT NULL DEFAULT 5,
  horizon_months INTEGER NOT NULL DEFAULT 26,
  cash_advance_config_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS pre_periods (
  id TEXT PRIMARY KEY,
  ledger_id TEXT NOT NULL UNIQUE REFERENCES ledgers(id) ON DELETE CASCADE,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  actual_spent NUMERIC(18, 6),
  sensitivity_values_json JSONB NOT NULL,
  confirmed_status TEXT NOT NULL DEFAULT 'assumed',
  notes TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS entries (
  id TEXT PRIMARY KEY,
  ledger_id TEXT NOT NULL REFERENCES ledgers(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  kind TEXT NOT NULL,
  name TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  confirmed_status TEXT NOT NULL DEFAULT 'confirmed',
  effective_date TEXT,
  end_date TEXT,
  notes TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 100,
  payload_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_entries_ledger ON entries(ledger_id, sort_order);

CREATE TABLE IF NOT EXISTS scenarios (
  id TEXT PRIMARY KEY,
  ledger_id TEXT NOT NULL REFERENCES ledgers(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  is_baseline BOOLEAN NOT NULL DEFAULT FALSE,
  overrides_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_scenarios_ledger ON scenarios(ledger_id);

CREATE TABLE IF NOT EXISTS runs (
  id TEXT PRIMARY KEY,
  ledger_id TEXT NOT NULL REFERENCES ledgers(id) ON DELETE CASCADE,
  scenario_id TEXT REFERENCES scenarios(id) ON DELETE SET NULL,
  triggered_by TEXT NOT NULL,
  trigger_note TEXT NOT NULL DEFAULT '',
  params_hash TEXT NOT NULL,
  identity_passed BOOLEAN NOT NULL,
  snapshot_json JSONB NOT NULL,
  columns_json JSONB NOT NULL,
  summary_json JSONB NOT NULL,
  identity_check_json JSONB NOT NULL,
  change_summary_json JSONB,
  created_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_runs_ledger_created ON runs(ledger_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_runs_hash ON runs(ledger_id, params_hash);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  ledger_id TEXT NOT NULL REFERENCES ledgers(id) ON DELETE CASCADE,
  scenario_id TEXT,
  date TEXT NOT NULL,
  period_index INTEGER NOT NULL,
  month_key TEXT NOT NULL,
  sequence INTEGER NOT NULL,
  entry_id TEXT,
  entry_code TEXT,
  title TEXT NOT NULL,
  flow_type TEXT NOT NULL,
  column_key TEXT NOT NULL,
  column_label TEXT NOT NULL,
  amount NUMERIC(18, 6) NOT NULL,
  signed_cash_delta NUMERIC(18, 6) NOT NULL,
  debt_delta NUMERIC(18, 6) NOT NULL,
  balance_after NUMERIC(18, 6) NOT NULL,
  debt_after NUMERIC(18, 6) NOT NULL,
  confirmed_status TEXT NOT NULL,
  tags_json JSONB NOT NULL,
  notes TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_events_run_seq ON events(run_id, sequence);
CREATE INDEX IF NOT EXISTS idx_events_run_date ON events(run_id, date);

CREATE TABLE IF NOT EXISTS monthly_views (
  id TEXT PRIMARY KEY,
  run_id TEXT NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  ledger_id TEXT NOT NULL REFERENCES ledgers(id) ON DELETE CASCADE,
  scenario_id TEXT,
  period_index INTEGER NOT NULL,
  month_key TEXT NOT NULL,
  label TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  opening_balance NUMERIC(18, 6) NOT NULL,
  inflow_by_column_json JSONB NOT NULL,
  own_inflow_total NUMERIC(18, 6) NOT NULL,
  financing_inflow_total NUMERIC(18, 6) NOT NULL,
  total_inflow NUMERIC(18, 6) NOT NULL,
  outflow_by_column_json JSONB NOT NULL,
  total_outflow NUMERIC(18, 6) NOT NULL,
  net_cashflow NUMERIC(18, 6) NOT NULL,
  own_net_cashflow NUMERIC(18, 6) NOT NULL,
  closing_balance NUMERIC(18, 6) NOT NULL,
  reserve_amount NUMERIC(18, 6) NOT NULL,
  reserve_check_active BOOLEAN NOT NULL,
  below_reserve BOOLEAN NOT NULL,
  reserve_violation BOOLEAN NOT NULL,
  available_buffer NUMERIC(18, 6) NOT NULL,
  ending_financing_debt NUMERIC(18, 6) NOT NULL,
  monthly_rigid_outflow NUMERIC(18, 6) NOT NULL,
  has_assumed_events BOOLEAN NOT NULL,
  min_intraday_balance NUMERIC(18, 6) NOT NULL,
  min_intraday_date TEXT NOT NULL,
  identity_passed BOOLEAN NOT NULL,
  identity_diff NUMERIC(18, 6) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_monthly_views_run_period ON monthly_views(run_id, period_index);

CREATE TABLE IF NOT EXISTS auth_accounts (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  agreed_terms_at TIMESTAMPTZ NOT NULL,
  agreed_privacy_at TIMESTAMPTZ NOT NULL,
  policy_version TEXT NOT NULL DEFAULT '2026-12-27',
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL,
  last_login_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS auth_sessions (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES auth_accounts(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  device_label TEXT NOT NULL DEFAULT '',
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL,
  last_used_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_auth_sessions_account ON auth_sessions(account_id);
CREATE INDEX IF NOT EXISTS idx_auth_sessions_expires ON auth_sessions(expires_at);

CREATE TABLE IF NOT EXISTS cloud_ledgers (
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES auth_accounts(id) ON DELETE CASCADE,
  ledger_id TEXT NOT NULL,
  name TEXT NOT NULL,
  data_json JSONB NOT NULL,
  content_hash TEXT NOT NULL,
  deleted BOOLEAN NOT NULL DEFAULT FALSE,
  client_updated_at TIMESTAMPTZ NOT NULL,
  server_updated_at TIMESTAMPTZ NOT NULL,
  UNIQUE(account_id, ledger_id)
);
CREATE INDEX IF NOT EXISTS idx_cloud_ledgers_account ON cloud_ledgers(account_id, deleted);

CREATE TABLE IF NOT EXISTS analytics_events (
  id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  visitor_id TEXT NOT NULL,
  session_id TEXT NOT NULL,
  account_id TEXT,
  path TEXT NOT NULL DEFAULT '/',
  referrer TEXT NOT NULL DEFAULT '',
  referrer_host TEXT NOT NULL DEFAULT 'direct',
  utm_source TEXT NOT NULL DEFAULT '',
  utm_medium TEXT NOT NULL DEFAULT '',
  utm_campaign TEXT NOT NULL DEFAULT '',
  device_type TEXT NOT NULL DEFAULT 'desktop',
  os_name TEXT NOT NULL DEFAULT 'Other',
  browser_name TEXT NOT NULL DEFAULT 'Other',
  lang TEXT NOT NULL DEFAULT 'zh-CN',
  screen_size TEXT NOT NULL DEFAULT '',
  ip_hash TEXT NOT NULL DEFAULT '',
  meta_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_analytics_created ON analytics_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_type_created ON analytics_events(event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_visitor ON analytics_events(visitor_id, created_at DESC);

CREATE TABLE IF NOT EXISTS user_feedbacks (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL DEFAULT 'feature',
  rating INTEGER,
  content TEXT NOT NULL,
  contact TEXT NOT NULL DEFAULT '',
  account_id TEXT,
  user_email TEXT NOT NULL DEFAULT '',
  visitor_id TEXT NOT NULL DEFAULT '',
  page_url TEXT NOT NULL DEFAULT '',
  lang TEXT NOT NULL DEFAULT 'zh-CN',
  device_type TEXT NOT NULL DEFAULT 'desktop',
  screen_size TEXT NOT NULL DEFAULT '',
  user_agent TEXT NOT NULL DEFAULT '',
  app_version TEXT NOT NULL DEFAULT '',
  ip_hash TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new',
  admin_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_feedbacks_status_created ON user_feedbacks(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_feedbacks_created ON user_feedbacks(created_at DESC);

CREATE TABLE IF NOT EXISTS admin_sessions (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL,
  last_used_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires ON admin_sessions(expires_at);
`;

export async function runMigrations(db: DbAdapter): Promise<void> {
  const ddl = db.dialect === 'postgres' ? POSTGRES_DDL : SQLITE_DDL;
  await db.execScript(ddl);
  const existing = await db.queryOne<{ version: string }>(
    'SELECT version FROM schema_migrations WHERE version = ?',
    [SCHEMA_VERSION],
  );
  if (!existing) {
    await db.execute(
      'INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)',
      [SCHEMA_VERSION, new Date().toISOString()],
    );
  }
}
