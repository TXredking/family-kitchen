# Project spec

Status: version 0.1, December 2026. Phases 1 and 2 of the [roadmap](ROADMAP.md) are built.

## Purpose

One place for a family to keep recipes, know what is in the kitchen, eat in line with each person's needs, and get dinner on the table at one time. It runs on a tablet in the kitchen.

## People

| Who | Needs |
|---|---|
| The cook | Read a step from across the counter, know what to do next, not burn anything |
| The planner | Decide meals, know what is in stock, build a grocery list |
| Everyone else | Say what they liked, mark favorites, have their diet respected |

All of them share one household. There are no outside users and nothing is public.

## Principles

1. **Works without AI.** Regular use runs on rules and tables. AI may be added one feature at a time, always optional.
2. **Little upkeep.** If inventory takes effort, it stops being true. Guess from what people already do (scan, cook, log) and make corrections one tap.
3. **Honest amounts and times.** Round to measures a cook owns. Say when something is an estimate.
4. **Allergies are strict.** They filter, they are never weighed against other goals, and missing data is never read as safe.
5. **Your data is yours.** One file you can copy, on a machine you control.
6. **Uncluttered.** Show a control when it is needed.

## Requirements

**Built** means it works in version 0.1.

### Recipes

| # | The app must | Status |
|---|---|---|
| R1 | Store recipes with structured ingredients (amount, unit, name) and steps (text, minutes, hands-on or hands-off) | Built |
| R2 | Scale to any servings from 1 to 40, with measurable amounts and a warning that times do not scale | Built |
| R3 | Offer ingredient swaps that change the list and the method text, plus a custom swap | Built |
| R4 | Keep favorites per person and one shared shortlist | Built |
| R5 | Keep a rating and note per person, visible only to the family | Built |
| R6 | Log each time a recipe is made: today, a past date, or date unknown | Built |
| R7 | Import from a link, using the recipe data most cooking sites publish | Built |
| R8 | Import from pasted text when a site blocks reading or has no data | Built |
| R8a | Import many links at once (pasted, or a CSV of bookmarks), saved marked "To check" | Built |
| R8a | One box takes a link or text; a pasted link is read at once. An iOS Shortcut sends a page from Safari's Share menu | Built |
| R8b | Keep a recipe's parts ("For the icing", "Bread") apart in the ingredients and the steps | Built |
| R8c | Read a photographed cookbook page into a recipe to check, with AI, off by default | Planned, see ROADMAP |
| R8d | Read a recipe video (TikTok, Instagram) into a recipe, with a still from the video on each step, with AI, off by default | Planned, see ROADMAP |
| R9 | Search an outside recipe database and save from it | Built, TheMealDB |
| R10 | Hold a photo per recipe | Built |
| R10b | Keep the recipe page's own photo apart from the family's; show the family's first | Built |
| R10a | Know the tools and devices a recipe needs (pressure cooker, blender), read on import and editable | Built; matching against the kitchen is phase 3 |
| R11 | Hold photos or a short video per step | Phase 5 |

### Cooking

| # | The app must | Status |
|---|---|---|
| C1 | Show one step at a time in large type, with that step's ingredients | Built |
| C2 | Run several timers at once, visible on every page, that say what to do when they ring | Built |
| C3 | Keep the screen on while cooking, where the browser allows it | Built |
| C4 | Time several dishes to finish together for one cook, and prompt each action | Built |
| C5 | Let the cook pause, or say they are running late | Built |

### Kitchen and shopping

| # | The app must | Status |
|---|---|---|
| K1 | Track items by place (fridge, freezer, pantry) and expiry date | Phase 3 |
| K2 | Track staples as have, low or out, and count only what matters | Phase 3 |
| K3 | Add items by scanning a barcode, using Open Food Facts | Phase 3 |
| K4 | Deduct ingredients when a recipe is cooked, with one-tap correction | Phase 3 |
| K5 | Keep a shared shopping list, grouped by aisle | Phase 3 |
| K6 | Estimate how fast each item is used | Phase 4 |
| K7 | Send the list to the grocery store, or read past orders | Phase 6, may not be possible |
| K8 | Read grocery receipts (forwarded email or photo) to update stock and learn how often things are bought | Phase 3–4 |

### Diet and meals

| # | The app must | Status |
|---|---|---|
| D1 | Hold allergies, dislikes and goals per person | Phase 4 |
| D2 | Let each person choose who sees their notes | Phase 4 |
| D3 | Log meals, including from other apps | Phase 4; the API logs cooked recipes now |
| D4 | Suggest recipes from stock, expiry dates and who is eating, by rules | Phase 5 |
| D5 | Keep a short rotation of go-to meals, so choosing dinner is a pick from a few, not a search | Phase 5 |

## Limits to keep in mind

- **Sound:** a browser cannot ring once the iPad is locked. Cook mode keeps the screen on, and only over HTTPS on iPadOS 16.4 or later.
- **Chrome on iPad** generally uses the same engine as Safari, so the iPadOS version decides what works.
- **Imports are best guesses.** Times come from the first number in a step, and hands-off from its verbs. A person checks before saving, or, after a bulk import, before the recipe loses its "To check" mark.
- **Swaps are kitchen rules of thumb,** not allergy advice.

## Not planned

Public sharing, accounts for people outside the household, medical advice, calorie targets set by the app, or placing grocery orders without a person confirming.

## Open questions

1. Which iPad and iPadOS version? This decides camera scanning and screen-on support.
2. VPS or Raspberry Pi? Both use the same Docker setup.
3. Should children have a simpler view or fewer controls?
4. Which allergies and diets matter? The answer shapes phase 4.
5. Does your grocery store appear on Instacart? If so, Instacart's official API could open a filled list there.
