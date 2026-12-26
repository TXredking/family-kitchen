# Family kitchen

Family recipe app for a kitchen tablet. SvelteKit 3, Svelte 5, TypeScript, SQLite. Read `docs/SPEC.md` before adding a feature and `docs/DATA_MODEL.md` before touching a table. Work is ordered in `docs/ROADMAP.md`.

## Commands

- `npm run dev`, `npm test`, `npm run check`, `npm run build`
- Before calling work done: `npm run check && npm test && npm run build`, with no warnings

## Where things go

- `src/lib/core/`: pure logic (amounts, swaps, schedule, parsing, validation). No imports from the server, the browser or SvelteKit. Every change here comes with a test in `tests/core.test.ts`.
- `src/lib/server/`: database, login, outside requests. SQL lives here, never in routes.
- `src/lib/client/`: state for this device only (`kitchen.svelte.ts`) and browser features.
- `src/routes/`: pages. Changes go through form actions; `/api/v1` is for other apps.
- `migrations/`: numbered SQL, run at startup. Never edit one that has shipped. Add the next number.

## Rules

- **No AI in regular use.** Do not add a model call without asking. If one is approved, the feature must still work with it off.
- **Allergies are a hard filter.** Never infer that a food is safe. Missing data means "unknown, check the label", never "safe".
- **Never scale cooking times.** Show the warning instead.
- **Food safety temperatures** come from USDA. Do not change them without a source.
- **Dates cooked** are `YYYY-MM-DD` strings from the person's device, or null for unknown. Do not make them timestamps.
- **Fetching a web address someone typed** goes through `fetchPage`, which blocks private networks. Never use plain `fetch` for one.
- **Imported recipes** are shown for checking before they are saved. The one exception is bulk import, which saves them marked `needs_check` ("To check") until a person checks, edits or re-imports them; keep that mark visible wherever recipes are listed.
- Deleting a recipe hides it (`deleted_at`), so the cook log survives.
- Import with `#lib/...` and the file extension. `$lib` does not exist in SvelteKit 3.
- Svelte: runes, `{@attach enhance()}`, `class={{ on: x }}` and `{const x = $derived(...)}`. The older `use:`, `class:` and `{@const}` forms are deprecated.

## Design

Large type and 44px targets, for wet hands at arm's length. Forest & Iron: parchment, charcoal and forest green, with oxide red only for the main action and hands-on time, and brass sparingly (step numbers, stars, focus). Spectral for headings, IBM Plex Sans for everything else, including cook-mode steps. Colors are role-named variables in `src/app.css` (`--act`, `--sel`, `--bar`, `--accent`); use those, never a raw hex in a component. Both light and dark must work. Texture stays an undertone (the faint grid in the header), never behind text you read. Show a control only where it is needed. Must work at 390px wide with no sideways scroll.
