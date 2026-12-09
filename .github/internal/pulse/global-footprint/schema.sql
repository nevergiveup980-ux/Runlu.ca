CREATE TABLE IF NOT EXISTS gf_snapshots (
  id TEXT PRIMARY KEY, host TEXT NOT NULL, days INTEGER NOT NULL,
  recorded_on TEXT NOT NULL, source TEXT NOT NULL, payload TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS gf_host_date ON gf_snapshots(host, recorded_on DESC);
CREATE TABLE IF NOT EXISTS gf_observations (
  host TEXT NOT NULL, code TEXT NOT NULL, first_recorded_on TEXT NOT NULL,
  PRIMARY KEY (host, code)
);
