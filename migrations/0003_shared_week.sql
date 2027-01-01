-- One explicitly authorized household in this private DEV application.
-- No names, targets, health details or consumed meals.
CREATE TABLE IF NOT EXISTS shared_week_plans (
  week_start TEXT PRIMARY KEY,
  revision INTEGER NOT NULL CHECK(revision > 0),
  plan_json TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
