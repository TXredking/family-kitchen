-- Everything phase 1 and 2 need. Later tables are designed in docs/DATA_MODEL.md.
CREATE TABLE settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
) STRICT;

CREATE TABLE members (
  id         INTEGER PRIMARY KEY,
  name       TEXT NOT NULL COLLATE NOCASE UNIQUE,
  active     INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
) STRICT;

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  member_id  INTEGER REFERENCES members(id) ON DELETE SET NULL,
  expires_at INTEGER NOT NULL
) STRICT;

CREATE TABLE api_tokens (
  id         INTEGER PRIMARY KEY,
  name       TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
) STRICT;

CREATE TABLE recipes (
  id         INTEGER PRIMARY KEY,
  name       TEXT NOT NULL,
  kind       TEXT NOT NULL,
  serves     INTEGER NOT NULL CHECK (serves BETWEEN 1 AND 40),
  source_url TEXT NOT NULL DEFAULT '',
  photo      TEXT NOT NULL DEFAULT '',
  art        TEXT NOT NULL DEFAULT '',
  created_by INTEGER REFERENCES members(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  deleted_at TEXT
) STRICT;

CREATE TABLE recipe_ingredients (
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  position  INTEGER NOT NULL,
  qty       REAL NOT NULL CHECK (qty >= 0),
  unit      TEXT NOT NULL DEFAULT '',
  name      TEXT NOT NULL,
  word      TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (recipe_id, position)
) STRICT;

CREATE TABLE recipe_steps (
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  position  INTEGER NOT NULL,
  text      TEXT NOT NULL,
  minutes   INTEGER NOT NULL CHECK (minutes BETWEEN 1 AND 1440),
  hands_off INTEGER NOT NULL DEFAULT 0,
  tight     INTEGER NOT NULL DEFAULT 0,
  loose     INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (recipe_id, position)
) STRICT;

CREATE TABLE favorites (
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  PRIMARY KEY (member_id, recipe_id)
) STRICT;

CREATE TABLE shortlist (
  recipe_id INTEGER PRIMARY KEY REFERENCES recipes(id) ON DELETE CASCADE
) STRICT;

CREATE TABLE reviews (
  recipe_id  INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  member_id  INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  stars      INTEGER NOT NULL DEFAULT 0 CHECK (stars BETWEEN 0 AND 5),
  note       TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (recipe_id, member_id)
) STRICT;

CREATE TABLE cook_log (
  id         INTEGER PRIMARY KEY,
  recipe_id  INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  member_id  INTEGER REFERENCES members(id) ON DELETE SET NULL,
  cooked_on  TEXT CHECK (cooked_on IS NULL OR cooked_on GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
  servings   INTEGER NOT NULL CHECK (servings BETWEEN 1 AND 40),
  swaps      TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
) STRICT;
CREATE INDEX cook_log_recipe ON cook_log (recipe_id, cooked_on);
