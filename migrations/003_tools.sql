-- Tools and devices a recipe needs ("pressure cooker"), for matching against the kitchen later.
CREATE TABLE recipe_tools (
  recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
  position  INTEGER NOT NULL,
  name      TEXT NOT NULL,
  PRIMARY KEY (recipe_id, position)
) STRICT;
