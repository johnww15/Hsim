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
| `src/modules/simulation` | The clock, scheduler and seeded randomness |
| `src/modules/combat`, `entities`, `abilities` | Units, damage, healing, effects and casting |
| `src/modules/encounters` | Fight definitions and the rules that run them. Under `definitions`, each boss has its own folder, and healer classes are in `classes` |
| `src/modules/analytics` | Statistics, the combat log and the graph data, worked out from events |
| `src/modules/player` | The screen: components by screen area, the controller and what is saved |
| `src/modules/input`, `persistence` | Key bindings, and saving to the browser |
| `src/modules/themes` | The looks a player can choose |
| `src/styles` | One stylesheet for each screen area, and one for each theme |

## Rules the tooling enforces

The `simulation`, `combat`, `entities`, `abilities`, `encounters` and `analytics` modules run without a screen.
Lint and type check fail if they use React, Redux, Fluent UI or browser APIs.
Lint also rejects `Math.random` and `Date.now` there, so fights can be replayed exactly.

Lint warns when a source file passes 300 lines. Test and style files are exempt.

## Changing `main`

Work on a branch and open a pull request. The `checks` job runs the type check, format check, lint, tests, build and browser test.
Merge only when it passes.
