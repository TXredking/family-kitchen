-- 1 for recipes saved by a bulk import, which nobody has checked yet. Checking or editing clears it.
ALTER TABLE recipes ADD COLUMN needs_check INTEGER NOT NULL DEFAULT 0;
