CREATE TABLE IF NOT EXISTS download_events (
  id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL CHECK (event_type IN ('license_accepted', 'download_started')),
  receipt_id TEXT,
  piece TEXT NOT NULL,
  file_name TEXT NOT NULL,
  license_version TEXT NOT NULL,
  occurred_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  client_time TEXT,
  session_id TEXT NOT NULL,
  origin TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_download_events_time
  ON download_events (occurred_at DESC);

CREATE INDEX IF NOT EXISTS idx_download_events_receipt
  ON download_events (receipt_id);

CREATE TABLE IF NOT EXISTS download_count_baselines (
  file_name TEXT PRIMARY KEY,
  baseline_count INTEGER NOT NULL DEFAULT 0 CHECK (baseline_count >= 0),
  note TEXT,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
