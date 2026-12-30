# Healing Simulator

A browser-based combat simulator, starting with healing.

## Requirements

- Node 24 or newer
- pnpm 11 (`npm i -g pnpm@11`)

pnpm 12 is a native program that Windows Smart App Control may block. Use pnpm 11 on such machines.

## Run

```
pnpm install
pnpm dev
```

Then open the address Vite prints.

The browser test needs Chromium once: `pnpm exec playwright install chromium`.

## Checks

| Command | What it does |
|---|---|
| `pnpm check` | Type check, format check, lint and tests |
| `pnpm format` | Formats every file |
| `pnpm test:watch` | Tests, re-run on change |
| `pnpm test:e2e` | Builds, then plays the app in a real browser |
| `pnpm build` | Type check and production build |

## Layout

| Folder | What is in it |
|---|---|
| `src/rules` | How combat works, with no screen. `clock`, `units`, `combat`, `casting`, `fight` and `reports` |
| `src/content` | What is tuned and added to: healer classes in `classes`, bosses in `bosses` |
| `src/screens` | What the player sees, one folder for each area, such as `setup`, `fight`, `replay` and `tutorial` |
| `src/screens/controller` | Runs a fight and hands the screen a copy of it to draw |
| `src/browser` | What needs the browser: key `controls`, `saving` and `themes` |
| `src/app` | Puts it all together |

Each folder under `rules` and `browser` is entered through its `index.ts`. Tests sit beside the
code they test, and browser tests are in `e2e`. `rules` and `content` use no React or browser
features, which the lint and type check enforce.

## Rules the tooling enforces

The `simulation`, `combat`, `entities`, `abilities`, `encounters` and `analytics` modules run without a screen.
Lint and type check fail if they use React, Fluent UI or browser APIs.
Lint also rejects `Math.random` and `Date.now` there, so fights can be replayed exactly.

Lint warns when a source file passes 300 lines. Test and style files are exempt.

## Changing `main`

Work on a branch and open a pull request. The `checks` job runs the type check, format check, lint, tests, build and browser test.
Merge only when it passes.
