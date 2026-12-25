# Roadmap

Each phase is useful alone. Cook with one before starting the next.

## Phase 1: recipe book. Built

Recipes, scaling, swaps, photos, favorites, shortlist, reviews, cook log, import from a link or text, TheMealDB search, family names, API.

## Phase 2: cook mode and dinner plan. Built

Large steps, several timers, several dishes timed together. Moved up from phase 5 because it shaped how steps are stored.

**Still to check on the real iPad**
- [ ] The timer can be heard over a range hood
- [ ] The screen stays on for a full recipe
- [ ] Steps can be read from the stove
- [ ] Three real links from sites you use import cleanly

## Adding recipes faster

Built 2026-12-24:
- One box for a link or text; a pasted link is read at once
- The Add to Kitchen shortcut in Safari's Share menu ([SHORTCUT.md](SHORTCUT.md))
- Recipe parts ("For the icing") kept apart, read from WP Recipe Maker, Tasty Recipes and schema.org sections, or from headings in pasted text
- Amounts edited as fractions (1/3, 1 1/2), not decimals; "2 and 1/4 cups" read as 2¼
- Pages with no recipe data (Shopify blogs, Substack) read from the post's own text, marked as a guess; tracking tags removed from saved links
- Tools a recipe needs, read on import (see Phase 3, item 6); recipes saved earlier got theirs from their own text once
- The recipe page's photo, saved apart from the family's, with a button to fetch it for recipes saved earlier, and one on the Family page for all of them
- Re-import: read a recipe's page again into the same recipe, keeping its name, type, reviews, cook log, favorites and photos
- Import many links at once: paste links or open a CSV (such as a bookmarks export, whose tags can set the type). Each is saved marked "To check"; pages that only read as a guess must look like a recipe (three ingredients, most with amounts, and a method) or they are skipped with a reason

**Next: a photo of a cookbook page.** Approved for planning on 2026-12-24, as an exception to "no AI in regular use":

1. Until it is built, use the iPad's Live Text: photograph the page, select the text, and paste it into Add recipe.
2. Add recipe takes a photo. The server sends it to a Claude vision model with an instruction to return the recipe as JSON: name, servings, ingredients and steps, with their parts.
3. The result goes through `validateRecipe` and the same check-and-save screen as a link. Nothing is saved until a person checks it.
4. Off unless `ANTHROPIC_API_KEY` is set in `.env`. Without the key, the button is hidden and everything else works.
5. The photo is sent only for reading and is not kept, unless the person also chooses it as the recipe's photo.

**Done when:** three real cookbook pages, including a two-column one, come out with correct amounts and parts after at most two corrections each, and the cost per page is measured on the first five.

**Later: a recipe video.** Paste a TikTok or Instagram link and get a recipe to check, with a still from the video on each step, showing what it should look like at that point. (Folded in 2026-12-24 from a separate video-recipe idea.)

- Reuses the photo importer's AI path and its off-by-default switch, and needs the per-step photos from phase 5.
- **Open before building:** how to get the video within each platform's terms, and how to pick the right still for each step (match step text to the transcript's timestamps, or detect scene changes).
- Ready-made apps already turn videos into recipe text. The stills on each step are the part none of them offered when checked in September 2026.

## Phase 3: inventory and shopping

1. `foods` and matching: suggest a food for each ingredient line, confirm once, remember it
2. Stock by place, with have, low and out as the default
3. Barcode scanning with the camera and Open Food Facts, cached
4. Deduct on cooking, shown as a list to confirm
5. Shopping list by aisle, filled from recipes minus stock
6. Tools in the kitchen: the devices and special pans you own, so recipes can be filtered to what you can make with your ingredients and your tools. Recipes already record the tools they need (`recipe_tools`, built 2026-12-24).
7. Receipts as a source: forward a digital grocery receipt by email, or photograph a paper one, and the items are added to stock for one confirm. Each receipt also dates a purchase, which phase 4 uses to learn how often things are bought. (Folded in 2026-12-24 from a separate pantry-from-receipts idea.)

**Done when:** after a grocery trip, putting items in takes under 3 minutes for 20 items, and the list is still right two weeks later.

**Decide first:** iPads from before iPadOS 17 may lack a built-in barcode reader in the browser, so plan on a small scanning library.

## Phase 4: diet and meals

1. A PIN per person
2. Allergies, dislikes and goals; allergy warnings on recipes, swaps and the dinner plan
3. Meal calendar and meal log; `POST /api/v1/meals` for other apps
4. Usage rates and "running low" hints, from repurchase intervals on receipts plus what the cook log used. When something is overdue to be bought again, ask once: still there, used up, or went bad?
5. The family's own swaps

**Done when:** a recipe with a listed allergen can't be opened for that person without a warning, and tests cover foods with missing data.

## Phase 5: suggestions and media

1. "What can we make?" ranked by stock, then expiry, then ratings and time since last made. Allergies filter first
2. A rotation: a short list of go-to meals, so most nights are a pick from a few rather than a search. Built from favorites and the cook log; suggests the one made longest ago. (Folded in 2026-12-24 from a separate meal-variety app idea.)
3. Oven clashes in the dinner plan
4. Photos and short videos per step
5. (Moved up: reading a photographed recipe is in "Adding recipes faster")

## Phase 6: grocery ordering (regional chain)

The regional chain we shop at had no official public API in December 2026. In order of preference:

1. The aisle-sorted list, used in the store's app by hand
2. Instacart's official API, which takes a list and returns a link to shop it, if your store is there
3. An unofficial integration that acts through your own login. It can break at any time, so check the store's terms first

A person always confirms an order.

## Small things

- [ ] Edit a cook log entry
- [ ] Print a recipe
- [ ] Export all recipes as JSON
- [ ] Offline reading of saved recipes
