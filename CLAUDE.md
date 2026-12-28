# Notes for coding agents

- `src/data`: content tables. `src/sim`: rules, no browser code. `src/render`: three.js views. `src/ui`: React screens. `src/store.ts`: joins them.
- Change the world only through `exec(game, civ, command)` in `src/sim/commands.ts`. It returns an error message, or an empty string on success.
- `refresh(game)` rebuilds the caches `game.cc` (per civilization) and `game.ct` (per city). Do not store anything there.
- Ages 4 to 10 live in `src/data/modern.ts`, `src/sim/modern.ts` and `src/render/modern.ts`. `LAST_AGE` in `src/data/ages.ts` is the last playable one.
- In development the console has `dev` (store, sheet of models) and `war(age, mine, theirs)`, which stages a battle.
- Allies: `src/sim/ally.ts` decides and acts, `src/data/allyvoices.ts` holds the words. An ally must never promise something `applyFx` does not do.
- Threats, pillage and sacking: `src/sim/plunder.ts`. Saving up and great works: `src/sim/plans.ts`.
- `npm run playtest` plays as Nabu-Ezer and as Temur, and prints stockpiles, waits, refused orders and how long each advice was showing. Use it before and after rule changes.
- Advice, odds and explanations: `src/sim/advice.ts`. The guide is `src/ui/guide.tsx`; update it when a rule or shortcut changes.
- Use `game.rng`, never `Math.random`, inside `src/sim`. Saves must continue identically.
- Saved state is `game.s` and must stay plain JSON. Bump `v` when its shape changes incompatibly.
- In shaders, `#include <...>` must start its own line.
- Escape any name placed in `innerHTML`: save files can be shared.
- Keep `base: './'` and make no outside requests, so the build works on portals and in iframes.
- Before finishing: `npm run check` and `npm test` (a few minutes, runs in parallel; run nothing heavy beside it). After balance changes also run `npm run sim -- <seed> 30` for a few seeds and update BALANCE.md.
