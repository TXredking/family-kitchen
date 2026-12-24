-- Parts of a recipe ("For the icing", "Bread"). Empty means the recipe has one part.
ALTER TABLE recipe_ingredients ADD COLUMN section TEXT NOT NULL DEFAULT '';
ALTER TABLE recipe_steps ADD COLUMN section TEXT NOT NULL DEFAULT '';
