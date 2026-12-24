# Architecture

```mermaid
flowchart LR
  iPad[Tablet browser] -->|pages and forms| App[SvelteKit on Node]
  Other[Your other apps] -->|token, /api/v1| App
  App --> DB[(SQLite file)]
  App --> Photos[photos folder]
  App -->|checked requests| Web[Recipe sites]
  App --> Meal[TheMealDB]
```

One process, one database file, one folder of photos.

## Layers

| Folder | Job | May use |
|---|---|---|
| `src/lib/core` | Pure logic, shared by server and browser | Nothing else |
| `src/lib/server` | Database, login, outside requests | `core` |
| `src/lib/client` | State and features of this device | `core` |
| `src/routes` | Pages, form actions, API | All of them |

## How the dinner plan works

`core/schedule.ts` works backwards from serving:

1. Each dish is cut into blocks of steps that cannot be separated. Searing, flipping and resting a steak is one block.
2. Dishes are placed shortest first, so quick ones land closest to dinner.
3. Each block goes as late as it can. If its hands-on steps overlap another dish's, it moves a minute earlier and tries again.

It is simple and predictable rather than optimal. It assumes one cook and does not know about oven space or temperature, so two dishes may want the oven at different heats. That check is in phase 5.

## Security

- One household password, hashed with scrypt. Guesses are limited to 8 per address each 10 minutes.
- Session cookies are random, stored hashed, and last 90 days. Changing the password ends them all.
- **Picking a name is not a login.** It says who is cooking. Do not hang privacy on it.
- First-time setup needs a code from the server log, so nobody else can claim a new server.
- API tokens can do everything `/api/v1` offers. Revoke them on the family page.
- `fetchPage` checks the real address at connection time and at each redirect, and refuses anything not public. This stops an imported link from reaching your home network.
- A content security policy allows scripts only from the app itself.

Even so, keep it on a private network. See [DEPLOY.md](DEPLOY.md).

## Decisions

| Choice | Why | What would change it |
|---|---|---|
| Web app, not a native one | Any tablet, no App Store, one codebase | A need for alarms while locked |
| SvelteKit | Pages and API in one small project | |
| SQLite through Node's own `node:sqlite` | Nothing to compile or run beside the app; one file to back up | Many homes on one server. Node still labels it experimental and prints a warning; only `src/lib/server` uses it, so `better-sqlite3` is an easy replacement |
| Structured ingredients and steps from the start | Scaling, swaps, stock and timing all depend on them | |
| Rules, not AI | Predictable, free, works offline from any AI service | A feature where rules clearly fail |
| Household password plus names | Quick on a shared tablet | Private diet notes, which need a PIN each |
| Own code, not Mealie or Grocy | Neither joins timing, stock and diets | If upkeep outgrows the benefit |
