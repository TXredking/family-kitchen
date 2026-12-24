-- The photo from the page a recipe was imported from. Kept apart from the family's own photo.
ALTER TABLE recipes ADD COLUMN source_photo TEXT NOT NULL DEFAULT '';
