CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS races (
  id TEXT PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'SCHEDULED',
  format TEXT NOT NULL DEFAULT 'SPRINT',
  track_id TEXT NOT NULL,
  scheduled_at TIMESTAMPTZ NOT NULL,
  betting_closes_at TIMESTAMPTZ NOT NULL,
  server_seed_hash TEXT NOT NULL DEFAULT '',
  server_seed TEXT,
  client_seeds JSONB NOT NULL DEFAULT '{}'::jsonb,
  combined_seed TEXT,
  marble_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  results JSONB,
  telemetry_url TEXT,
  racing_started_at TIMESTAMPTZ,
  racing_ends_at TIMESTAMPTZ,
  telemetry_duration_ms INTEGER,
  telemetry_frame_count INTEGER,
  telemetry_tick_hz INTEGER,
  total_pool_rwf INTEGER NOT NULL DEFAULT 0,
  rake_rwf INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bets (
  id TEXT PRIMARY KEY,
  race_id TEXT NOT NULL REFERENCES races(id),
  user_id TEXT NOT NULL,
  type TEXT NOT NULL,
  selection JSONB NOT NULL,
  amount_rwf INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'HELD',
  payout_rwf INTEGER,
  idempotency_key TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (race_id, idempotency_key)
);

CREATE TABLE IF NOT EXISTS mock_wallets (
  user_id TEXT PRIMARY KEY,
  balance_rwf INTEGER NOT NULL DEFAULT 100000,
  held_rwf INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_races_status ON races (status);
CREATE INDEX IF NOT EXISTS idx_races_scheduled_at ON races (scheduled_at DESC);
CREATE INDEX IF NOT EXISTS idx_bets_race_id ON bets (race_id);
CREATE INDEX IF NOT EXISTS idx_bets_user_id ON bets (user_id);

CREATE TABLE IF NOT EXISTS marble_standings (
  marble_id TEXT PRIMARY KEY,
  season_points INTEGER NOT NULL DEFAULT 0,
  wins INTEGER NOT NULL DEFAULT 0,
  podiums INTEGER NOT NULL DEFAULT 0,
  races_run INTEGER NOT NULL DEFAULT 0,
  form JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS race_result_entries (
  id TEXT PRIMARY KEY,
  race_id TEXT NOT NULL REFERENCES races(id),
  marble_id TEXT NOT NULL,
  position INTEGER NOT NULL,
  finish_time_ms INTEGER NOT NULL,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_race_result_entries_marble ON race_result_entries (marble_id, completed_at DESC);
CREATE INDEX IF NOT EXISTS idx_race_result_entries_race ON race_result_entries (race_id);

CREATE TABLE IF NOT EXISTS jackpot_pool (
  id TEXT PRIMARY KEY DEFAULT 'global',
  pool_rwf INTEGER NOT NULL DEFAULT 0,
  races_since_payout INTEGER NOT NULL DEFAULT 0,
  last_payout_rwf INTEGER,
  last_winner_user_id TEXT
);

CREATE TABLE IF NOT EXISTS creators (
  ref TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  rev_share_bps INTEGER NOT NULL DEFAULT 1000,
  total_earned_rwf INTEGER NOT NULL DEFAULT 0,
  referred_bets INTEGER NOT NULL DEFAULT 0
);

ALTER TABLE bets ADD COLUMN IF NOT EXISTS creator_ref TEXT;
