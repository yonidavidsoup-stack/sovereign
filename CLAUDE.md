# Notes for coding agents

- `src/data`: content tables. `src/sim`: rules, no browser code. `src/render`: three.js views. `src/ui`: React screens. `src/store.ts`: joins them.
- Change the world only through `exec(game, civ, command)` in `src/sim/commands.ts`. It returns an error message, or an empty string on success.
- `refresh(game)` rebuilds the caches `game.cc` (per civilization) and `game.ct` (per city). Do not store anything there.
- Phones: `store.phone` and the `.ph` / `.ph.ls` rules at the end of `style.css`. One panel at a time through `store.sheet`. Look at 390 x 844 and 844 x 390 after every change to a screen.
- `store.waiting` decides when time stands still. A new screen or mode must be covered by `store.choosing`.
- `public/sw.js` keeps the game for offline play: the page comes from the network first, files under `assets/` from the cache.
- Ages 11 to 15 live in `src/data/beyond.ts` and `src/render/beyond.ts`, small bonus technologies for ages 0 to 10 in `src/data/small.ts`. Shop: `src/data/goods.ts`, `src/sim/shop.ts`.
- Gradual look: `src/render/look.ts`. Never draw a city thing straight from `civ.age`; ask `lookAge`. `modern.ts` and `beyond.ts` import each other, so use each other's values only inside functions (except `PAL`).
- A new age needs one more entry in every list indexed by age; `scripts/ages.ts` finds most that are missing.
- Ages 4 to 10 live in `src/data/modern.ts`, `src/sim/modern.ts` and `src/render/modern.ts`. `LAST_AGE` in `src/data/ages.ts` is the last playable one.
- In development the console has `dev` (store, sheet of models) and `war(age, mine, theirs)`, which stages a battle.
- Allies: `src/sim/ally.ts` decides and acts, `src/data/allyvoices.ts` holds the words. An ally must never promise something `applyFx` does not do.
- Trade table: `src/sim/market.ts`, shown by `src/ui/trade.tsx`. War room: `src/sim/warplan.ts` and `src/ui/warroom.tsx`. Both only read the game; what they offer must be accepted by `exec` as shown (`scripts/easy.ts` checks this).
- Haggling: rules in `src/sim/bargain.ts`, lines in `src/data/haggling.ts`, screen in `src/ui/bargain.tsx`. Only deals above `bigSum` can be haggled over; small ones stay one press.
- Clicking anything foreign: `src/sim/strike.ts` plans the attack (it only reads), the command `assault` carries it out, `src/ui/strike.tsx` shows Attack and Bargain.
- Powers, cards and adventures: `src/sim/fun.ts`, `src/data/cards.ts`, `src/ui/fun.tsx`. Look of the picture (sky, light, haze, focus): `src/render/post.ts`; grass: `grass.ts`. `mk(age)` and `look(time, distance)` in the console set up a scene.
- People: faces, hair and bodies of leaders in `src/render/people.ts` (moving parts are tagged by limb number and driven by the `FACE` uniforms in `kit.ts`, from `alive()` in `showcase.ts`); soldiers, horses, weapons in `src/render/soldiers.ts`. `k.hi` / a `:h` model id is the close-up version. Phone panels with class `see` leave room for the model.
- Sync: `src/cloud.ts` talks to a Firebase Realtime Database over plain requests, `src/sync.ts` decides when; rules in `docs/sync-rules.json`, stand-in for tests in `scripts/syncserver.ts` (port 5199 while developing). Empty `VITE_CLOUD` hides everything about it.
- Pictures in menus: `p:<name>` ids use `src/render/icons.ts` first, then the map model in its close-up version. Tutorial steps live in `src/ui/tutor.tsx`; when a screen changes, run `scripts/tutor.mjs` for phone and computer.
- Helpers that run by themselves: `src/sim/helpers.ts`, carried out in `delegated` in `ai.ts`.
- `vite build` writes `version.json`; `src/version.ts` compares it to notice a newer build. It asks only the game's own address.
- Threats, pillage and sacking: `src/sim/plunder.ts`. Saving up and great works: `src/sim/plans.ts`.
- `npm run playtest` plays as Nabu-Ezer and as Temur, and prints stockpiles, waits, refused orders and how long each advice was showing. Use it before and after rule changes.
- Advice, odds and explanations: `src/sim/advice.ts`. The guide is `src/ui/guide.tsx`; update it when a rule or shortcut changes.
- Use `game.rng`, never `Math.random`, inside `src/sim`. Saves must continue identically.
- Saved state is `game.s` and must stay plain JSON. Bump `v` when its shape changes incompatibly.
- In shaders, `#include <...>` must start its own line.
- Escape any name placed in `innerHTML`: save files can be shared.
- Keep `base: './'` and make no outside requests, so the build works on portals and in iframes.
- Before finishing: `npm run check` and `npm test` (a few minutes, runs in parallel; run nothing heavy beside it). After balance changes also run `npm run sim -- <seed> 30` for a few seeds and update BALANCE.md.

## Leaders' talk
- `talk()` colors `answer()` with the leader's bond (saved as `civ.bond`). Replies marked `free` are small talk and may be reworded by the language model; never mark a reply with a deal, threat or promise as free.
- The model's text is filtered in `src/ai.ts` (`usable`). The download needs the player's click. Keep "Built with Llama" visible: the model's license asks for it.
