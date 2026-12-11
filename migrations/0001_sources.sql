-- Where kronara.app visitors come from (src/sources.js).
CREATE TABLE IF NOT EXISTS visits (
  day TEXT NOT NULL,
  source TEXT NOT NULL,
  n INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, source)
);
CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL,
  kind TEXT NOT NULL,
  source TEXT NOT NULL,
  last_source TEXT,
  business TEXT
);
CREATE INDEX IF NOT EXISTS leads_at ON leads (at);
