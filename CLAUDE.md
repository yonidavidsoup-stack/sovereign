# Notes for coding agents

- `src/data`: content tables. `src/sim`: rules, no browser code. `src/render`: three.js views. `src/ui`: React screens. `src/store.ts`: joins them.
- Change the world only through `exec(game, civ, command)` in `src/sim/commands.ts`. It returns an error message, or an empty string on success.
- `refresh(game)` rebuilds the caches `game.cc` (per civilization) and `game.ct` (per city). Do not store anything there.
- Use `game.rng`, never `Math.random`, inside `src/sim`. Saves must continue identically.
- Saved state is `game.s` and must stay plain JSON. Bump `v` when its shape changes incompatibly.
- In shaders, `#include <...>` must start its own line.
- Escape any name placed in `innerHTML`: save files can be shared.
- Keep `base: './'` and make no outside requests, so the build works on portals and in iframes.
- Before finishing: `npm run check` and `npm test` (under a minute, runs in parallel). After balance changes also run `npm run sim -- <seed> 30` for a few seeds and update BALANCE.md.
