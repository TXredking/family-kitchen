# Family kitchen

A family recipe book for a kitchen tablet: scale and swap ingredients, cook step by step with timers, and time several dishes to finish together. No AI is involved.

Built for one household's iPad, self-hosted and private to the family. It is shared in case it is useful to yours; there are no accounts, no cloud service and no tracking.

![The recipe list](docs/images/recipes.png)

![Cook mode: one step at a time, with that step's ingredients](docs/images/cook-mode.png)

## What it does

- **Add recipes** by pasting a link (most cooking sites publish recipe data the app reads), pasting text, or typing. Everything is shown for checking before it is saved. On an iPad, a Share-menu shortcut sends any recipe page straight in.
- **Scale and swap:** any servings from 1 to 40 with measurable amounts, and swaps (no buttermilk? milk and lemon juice) that rewrite the method too.
- **Cook mode:** one step at a time in large type, several named timers, and the screen kept on.
- **Dinner plan:** time several dishes to finish together, with a prompt for each action.
- **Family notes:** favorites, a shared shortlist, ratings, and a log of when each dish was made.
- **An API** for your other apps.

Stack: SvelteKit, Svelte 5, TypeScript, and SQLite (built into Node). One Docker container.

## Run it

Needs Node 22.17 or later (24 recommended).

```sh
npm install
npm run dev        # http://localhost:5173, for working on it
```

or the production build:

```sh
npm run build
npm start          # http://localhost:3000
```

The first visit asks for names and a household password. Outside dev mode it also asks for a setup code, which is printed in the server log.

| Command | What it does |
|---|---|
| `npm test` | Unit tests |
| `npm run check` | Type checks |
| `npm run backup` | Copies the database and photos to `backups/`. Safe while running |

Everything the family enters lives in `data/`: one SQLite file and a `photos` folder.

## Use it from the iPad

For a quick look on home Wi-Fi, run `npm run dev -- --host` and open the "Network" address it prints. Everything works except keeping the screen on, which browsers allow only over HTTPS.

For daily use, follow [docs/DEPLOY.md](docs/DEPLOY.md), then in Safari choose Share, Add to Home Screen.

To add recipes from any page in Safari through the Share menu, set up the shortcut in [docs/SHORTCUT.md](docs/SHORTCUT.md).

## Documents

- [SPEC.md](docs/SPEC.md): what the app is for, what it must do, and what it will not do
- [DATA_MODEL.md](docs/DATA_MODEL.md): tables now, and tables designed for later phases
- [ARCHITECTURE.md](docs/ARCHITECTURE.md): how the code fits together, and why
- [ROADMAP.md](docs/ROADMAP.md): phases with acceptance checks
- [API.md](docs/API.md): for your other apps
- [DEPLOY.md](docs/DEPLOY.md): VPS or Raspberry Pi, HTTPS, backups
- [SHORTCUT.md](docs/SHORTCUT.md): the iPad's Add to Kitchen shortcut
- `prototype/index.html`: the original single-file prototype, for reference

## License

[MIT](LICENSE)
