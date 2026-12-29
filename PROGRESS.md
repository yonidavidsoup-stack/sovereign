# Progress

## Works

- World generation, exploration, claiming, developing, founding cities
- City view with placement, upgrades, moving, demolishing, governors and specialization
- Sixteen ages, from Tribal to Stellar (the last five: Robotic, Fusion, Orbital, Planetary, Stellar), each with its own buildings, streets, vehicles, soldiers and music
- 287 technologies with queue, favorites, search and advisor suggestions
- Land, sea and air units, commanders, equipment, ranks, live battles with tactics, sieges
- Bombing raids, fallout, warheads, missile shields and four kinds of secret mission
- Diplomacy by conversation, treaties, memory and reputation
- Trade table: every deal leaders would sign now, with its price and one button; one button for all free agreements; a builder for special offers
- Haggling over big deals: offers, patience, flattery, walking out, counter-ideas, in the leader's own manner
- War room: for each nation, attack a city, raid or demand tribute, with the odds and the loot
- Helpers for cities, research, trade and scouts, offered at the start of every game
- Battles led by a commander unless the player takes over
- A notice when a newer version of the game is out
- Alliance council: allies answer in character, send armies and supplies, warn, ask for help and react to battles
- Situation panel with reasons and next steps, event log, searchable guide
- Army groups, joint arrival, standing orders (wait, guard, hunt, raid, generals decide), odds before an attack, warnings about enemies at sea, a muster point for new soldiers
- Tribute by threat, bluffs that cost credibility, pillage, sacking a fresh conquest, and peace for gold
- Loyalty through garrisons and gifts, with warnings before a city rebels or a civil war begins
- Saving up for a building or upgrade, great works, feasts, and storehouse limits
- Advice that can be put away for five minutes
- Research by goal ("what do you want most?"), as a short list of explained choices, or as a board with one age at a time
- Government, stability, taxes, market, loans, investments, events, wonders
- Perks, objectives, achievements, chronicle, charts, map replay
- One lasting world that opens and keeps itself: no save or load menus, supplies gathered while you are away, a new home after defeat, a victory that is not the end, and starting over only from Settings (the old world is put aside, not deleted)
- A name for every place, price tags for land on the map, trade roads you can read, and fleets with real jobs
- Settings for graphics, sound and tips; resolution drops by itself when frames are slow

## Partial

- Portrait phones are usable but cramped; landscape is better
- Sound and music are simple and synthesized

## Tested

- `npm test`: every technology, building, unit, government, perk and event choice used through real commands; a loaded save continues exactly like the original; scripted players in three worlds and from four later starting ages; the strength of each age against the one before; raids, warheads and spies; more than a thousand lines of conversation
- Army groups, allied help, council conversation and advice; predicted odds compared with fought battles (`scripts/orders.ts`)
- Threats, pillage, sacking, loyalty, warnings, saving up, great works, treaty limits, and saves made in the middle of a battle (`scripts/plunder.ts`)
- `npm run playtest`: two bots play as Nabu-Ezer (builds, keeps promises) and Temur Khasar (raids, threatens) for 32 minutes in three worlds each, and report what bored or blocked them
- Screens viewed in a browser at desktop, small-window and phone sizes

Not tested: frame rate since the situation panel and council were added (interface redraws were timed at 2 to 4 ms), a full campaign played by a person, Safari, and real phones.

- The later ages, the shop and the gradual look: every model drawn for every age, purchases, prices and saving (`scripts/ages.ts`)

- Direct orders, forecasts, waiting time, hurt armies and bets (`scripts/calm.ts`)
- Phone layout looked at in an emulated 390 x 844 and 844 x 390 screen, not yet on a real phone

## Known issues

- 8x speed late in a campaign on a slow computer can lower the frame rate
- Some seeds put a people on poor land with little room to grow

## Technical decisions

- **three.js instead of PixiJS.** The design asked for terrain, lighting, shadows and camera movement, which are 3D problems.
- **Simulation apart from display.** `src/sim` has no browser code, so tests and computer-only runs use the same rules as the game.
- **Everything generated.** No image, model or sound files, so the whole game is about 1.5 MB and has no licensing questions beyond two open fonts.

## Next tasks

1. Watch a few new players and fix where they hesitate
2. Add a gold sink for the first two ages
3. Play-test the later ages with people

## Latest update

- Powers, 30 cards, adventures, trophies, automatic speed
- New lighting, sky, water, grass, clouds and depth of field
- Attack or bargain by clicking a place, one card for war and march
- Governors fixed: they stood idle 85% of the time because the first choice had no free plot and upgrades were never allowed in the first age
- "Play on your phone" with a QR code
- Leaders rebuilt: sculpted faces that blink, look at you, talk and show their mood
- Soldiers, horses and elephants rebuilt, with metal that reflects the sky
- Buildings with framed windows, plank doors, ridged roofs and glass that lights up at night
- New finish for every menu; on a phone you now see the leader or unit above the panel
- Phones: the next step always at the bottom, zoom and home buttons, bigger targets, a city panel that folds away; slow phones now really get a lighter picture
- Phone mode and computer mode on any device (More, or Settings)
- New world from the menu; the old one is put aside
- The same world on several devices (`src/cloud.ts`, `src/sync.ts`): ready and tested against a stand-in, uses the online storage in `VITE_CLOUD`
- Trees with real leaves and needles, cobbled roads, a sharper picture
- Syncing is on: the storage address is in `.env.production`, checked with two real browsers (`scripts/devices.mjs`)
- All icons drawn anew (`src/render/icons.ts`), framed so that nothing is cut off; bread for food
- A tutorial in eight parts (`src/ui/tutor.tsx`), each part and step can be skipped; `scripts/tutor.mjs` plays it on a phone and a computer

## Leaders with a real AI, and a natural coast
- Leaders answer with the player's own words, keep steady opinions, remember things they were told, and change tone with rude, kind, joking or formal messages (`src/sim/persona.ts`, `src/data/tones.ts`).
- Optional language model on the player's own device (`src/ai.ts`, WebLLM with Llama 3.2 1B, about 700 MB, off until switched on in the chat). It only rewords small talk; the rules decide all deals. Built-in answers are used when it is off, slow, or unsupported.
- The shoreline no longer follows the steps of the province map: rounded coves, sloping beaches and see-through shallows (`src/render/terrain.ts`).

## Sharp up close
- `src/render/detail.ts`: two pictures made in code (grass, soil, sand and cracked rock; ripples and foam) give the ground, fields, rivers, sea, roads, walls and city lawns real detail when zoomed in, and average out from far away.
- New boulders, leafy bushes, palm fronds, fuller trees. Soldiers and townspeople use their smooth version close to the camera (computers only). City streets are painted at twice the size.
- The lens blur near the camera is almost gone. Only what is on screen is drawn: land in tiles, units, and clouds over unknown land. Sharpness that was lowered on a slow stretch comes back once the game runs well (`Stage.adapt`).
- `await speed(true)` in the dev console times one picture with parts switched off.
- A turned or tipped view shows "Straighten the view" (or press R; H also straightens). A small slip during a right-click no longer turns the camera. See `OrbitCam.level`.
- "Top view" (or Z) looks straight down and is remembered. Right-drag down reaches it from any zoom, and a mostly straight drag no longer turns and tips at once.

## Phones were unplayable: freezes of up to 2.5 s
- Icons and portraits are drawn by a background worker (`src/render/thumbwork.ts`) and kept in the browser cache for the build; without a worker they are drawn on the page, slowly spaced.
- `TerrainGfx.setOwners` repaints only around lands that changed (same result, 11 times faster). `generateWorld` keeps the land shapes of the last worlds.
- Never read `innerWidth` in a loop that also moves elements: every read lays out the whole page again. `store.phone` uses a stored size.
- Phones start with the light picture (`Stage.slow` = 1) and earn the glow; the level is remembered in `sov_slow`. Shorter shaders (`lite` in terrain.ts), fewer shadows redraws, less grass, panels refreshed twice a second.
- `scripts/phonespeed.mjs` measures speed with the processor slowed down four times.
