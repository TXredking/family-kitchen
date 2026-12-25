# Data model

SQLite, in `data/kitchen.db`. Tables are `STRICT`, foreign keys are on, and changes are numbered files in `migrations/`.

## Now (migration 001)

```mermaid
erDiagram
  members ||--o{ favorites : has
  members ||--o{ reviews : writes
  members ||--o{ cook_log : cooked
  members ||--o{ sessions : "is using"
  recipes ||--|{ recipe_ingredients : lists
  recipes ||--|{ recipe_steps : lists
  recipes ||--o{ favorites : in
  recipes ||--o| shortlist : on
  recipes ||--o{ reviews : gets
  recipes ||--o{ cook_log : "was made"
```

| Table | One row is | Worth knowing |
|---|---|---|
| `settings` | A setting | Holds the hashed household password |
| `members` | A person | Removing sets `active = 0`, so reviews and history stay |
| `sessions` | A signed-in device | Stores a hash of the cookie, and who is cooking |
| `api_tokens` | Another app's key | Stores a hash. The token is shown once |
| `recipes` | A recipe | `deleted_at` hides it. `source_url` links back and spots duplicates |
| `recipe_ingredients` | One ingredient line | See below |
| `recipe_steps` | One step | See below |
| `favorites` | A person's favorite | Per person |
| `shortlist` | A recipe to make soon | Shared. Logging the recipe clears it |
| `reviews` | A person's rating and note | One per person per recipe. 0 stars means note only |
| `cook_log` | One time a recipe was made | See below |

**`recipe_ingredients`**: `qty` 0 means no amount was given ("salt to taste"). `unit` is one of tsp, tbsp, cup, oz, lb, g, ml, or empty for a count. `word` is what the steps call it: "boneless ribeye steaks, 1 inch thick" is `steaks`. It lets a swap rewrite the method. `section` is the part of the recipe the line belongs to ("For the icing"), or empty when the recipe has one part.

**`recipes.source_photo`**: the picture from the page a recipe was imported from (the page's sharing image, else schema.org `image`), downloaded on save and kept in `photos/` beside the family's own. `photo` is the family's. Pages show `photo`, then `source_photo`, then the drawing in `art`.

**`recipes.needs_check`**: 1 when a recipe was saved by bulk import without anyone looking at it first. The list's "To check" filter and a banner on the recipe page show it; "Looks right" or any edit sets it to 0.

**`recipe_tools`**: tools and devices the recipe needs, one row each, in order. Import fills it from schema.org `tool`, the WP Recipe Maker equipment list, and known tools the recipe's own name, ingredients and steps mention, under one name each ("Instant Pot" is a pressure cooker). Everyday things (bowls, knives, saucepans) are left out. Phase 3 matches these names against the kitchen's own tools.

**`recipe_steps`**: `minutes` is always set, because the dinner plan needs it. `section` works as it does for ingredients. Cook mode uses it to show a step only the ingredients from its own part, so the eggs in the bread are not offered for the icing.

| Flag | Meaning | Example |
|---|---|---|
| `hands_off` | The food carries on alone and the cook is free | Roast 20 minutes |
| `tight` | Hands-on, but must follow the last step at once | Take the steak off the heat |
| `loose` | A hands-off wait that may safely run long | Marinate, simmer chili |

A hands-off step always starts straight after the step before it. The step after it starts the moment it ends, unless it is `loose`.

**`cook_log`**: `cooked_on` is a plain date from the person's device, or null if they don't remember. Not a timestamp, so it never shifts a day between time zones. `swaps` is a sentence for reading, not for calculating.

### Kept on the device, not in the database

Servings and swaps in use, the current step, running timers and the live dinner plan are in the browser's `localStorage`. Two people can cook from the same recipe without changing each other's screen.

## Phase 3: inventory and shopping (draft)

`foods` is the link between recipes, stock and shopping. A recipe says "baby potatoes", a package says "Little Potato Co. 1.5 lb", and both point at the food *potatoes*.

```sql
CREATE TABLE foods (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL COLLATE NOCASE UNIQUE,
  aisle TEXT NOT NULL DEFAULT '',
  -- 'level' foods are have/low/out. 'amount' foods are counted.
  track TEXT NOT NULL DEFAULT 'level' CHECK (track IN ('level', 'amount')),
  base_unit TEXT NOT NULL DEFAULT '',   -- 'g', 'ml' or '' for a count
  grams_per_cup REAL                    -- turns cups into weight; null if unknown
) STRICT;

CREATE TABLE food_names (               -- "scallions" and "green onions"
  name TEXT PRIMARY KEY COLLATE NOCASE,
  food_id INTEGER NOT NULL REFERENCES foods(id) ON DELETE CASCADE
) STRICT;

ALTER TABLE recipe_ingredients ADD COLUMN food_id INTEGER REFERENCES foods(id);

CREATE TABLE products (                 -- one barcode, cached from Open Food Facts
  barcode TEXT PRIMARY KEY,
  food_id INTEGER REFERENCES foods(id),
  name TEXT NOT NULL,
  package_qty REAL,
  package_unit TEXT,
  allergens TEXT,                       -- null means unknown, not none
  source TEXT NOT NULL,
  fetched_at TEXT NOT NULL
) STRICT;

CREATE TABLE stock (                    -- a thing on a shelf
  id INTEGER PRIMARY KEY,
  food_id INTEGER NOT NULL REFERENCES foods(id),
  place TEXT NOT NULL CHECK (place IN ('fridge', 'freezer', 'pantry')),
  level TEXT CHECK (level IN ('have', 'low', 'out')),
  qty REAL,                             -- in the food's base_unit
  expires_on TEXT
) STRICT;

CREATE TABLE stock_events (             -- never edited, so usage can be worked out
  id INTEGER PRIMARY KEY,
  food_id INTEGER NOT NULL REFERENCES foods(id),
  change REAL NOT NULL,                 -- positive in, negative out
  reason TEXT NOT NULL CHECK (reason IN ('bought', 'cooked', 'eaten', 'thrown', 'corrected')),
  cook_log_id INTEGER REFERENCES cook_log(id) ON DELETE SET NULL,
  happened_on TEXT NOT NULL
) STRICT;

CREATE TABLE shopping_items (
  id INTEGER PRIMARY KEY,
  food_id INTEGER REFERENCES foods(id),
  text TEXT NOT NULL,
  added_by INTEGER REFERENCES members(id) ON DELETE SET NULL,
  bought_at TEXT
) STRICT;
```

**Usage rate** is the total of `cooked`, `eaten` and `thrown` over the last 8 weeks, divided by weeks. Show it only after 3 or more events, and call it an estimate.

**Units:** convert within weight or within volume freely. Convert between them only with `grams_per_cup`. If it is missing, ask how much was used rather than guess.

Open Food Facts data is shared under the Open Database License, so credit it and keep `products` separate from the family's own data.

## Phase 4: diet and meals (draft)

```sql
CREATE TABLE diet_notes (
  id INTEGER PRIMARY KEY,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('allergy', 'avoid', 'dislike', 'goal', 'note')),
  food_id INTEGER REFERENCES foods(id),
  text TEXT NOT NULL,
  shared INTEGER NOT NULL DEFAULT 0     -- 0: only this person reads the text
) STRICT;

CREATE TABLE meals (
  id INTEGER PRIMARY KEY,
  eaten_on TEXT NOT NULL,
  slot TEXT NOT NULL CHECK (slot IN ('breakfast', 'lunch', 'dinner', 'snack')),
  recipe_id INTEGER REFERENCES recipes(id) ON DELETE SET NULL,
  text TEXT NOT NULL DEFAULT '',        -- "leftover pizza"
  planned INTEGER NOT NULL DEFAULT 0,
  source TEXT NOT NULL DEFAULT 'app'    -- or the name of the API token
) STRICT;

CREATE TABLE meal_members (
  meal_id INTEGER NOT NULL REFERENCES meals(id) ON DELETE CASCADE,
  member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  portion REAL NOT NULL DEFAULT 1,
  PRIMARY KEY (meal_id, member_id)
) STRICT;

CREATE TABLE custom_swaps (             -- the family's own, beside the built-in list
  id INTEGER PRIMARY KEY,
  food_id INTEGER NOT NULL REFERENCES foods(id),
  label TEXT NOT NULL,
  parts TEXT NOT NULL,                  -- JSON, as SwapPart in src/lib/core/types.ts
  note TEXT NOT NULL DEFAULT ''
) STRICT;
```

**Private notes need real separation first.** Anyone with the household password can pick any name today, so `shared = 0` would hide nothing. Add a PIN per person before storing private notes.

**A private allergy** still has to protect its owner. A warning says "not safe for everyone eating" without naming the person or the food.

## Phase 5: step media (draft)

```sql
CREATE TABLE step_media (
  id INTEGER PRIMARY KEY,
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  step_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('photo', 'video')),
  file TEXT NOT NULL
) STRICT;
```

Steps are identified by position today and rewritten on every save. Before this table is added, give `recipe_steps` a lasting `id` that saving keeps.
