# Progress

## Works

- World generation, exploration, claiming, developing, founding cities
- City view with placement, upgrades, moving, demolishing, governors and specialization
- Eleven ages, from Tribal to Information, each with its own buildings, streets, vehicles, soldiers and music
- 183 technologies with queue, favorites, search and advisor suggestions
- Land, sea and air units, commanders, equipment, ranks, live battles with tactics, sieges
- Bombing raids, fallout, warheads, missile shields and four kinds of secret mission
- Diplomacy by conversation and by deal builder, treaties, memory and reputation
- Alliance council: allies answer in character, send armies and supplies, warn, ask for help and react to battles
- Situation panel with reasons and next steps, event log, searchable guide
- Army groups, joint arrival, standing orders (wait, guard, hunt, generals decide), odds before an attack
- Research as a short list of explained choices, or as the full tree
- Government, stability, taxes, market, loans, investments, events, wonders
- Perks, objectives, achievements, chronicle, charts, map replay
- Saves: automatic, manual, export and import
- Settings for graphics, sound, tips and autosave; resolution drops by itself when frames are slow

## Partial

- The Future and Space ages are previews only
- Portrait phones are usable but cramped; landscape is better
- Sound and music are simple and synthesized

## Tested

- `npm test`: every technology, building, unit, government, perk and event choice used through real commands; a loaded save continues exactly like the original; scripted players in three worlds and from four later starting ages; the strength of each age against the one before; raids, warheads and spies; more than a thousand lines of conversation
- Army groups, allied help, council conversation and advice; predicted odds compared with fought battles (`scripts/orders.ts`)
- Screens viewed in a browser at desktop, small-window and phone sizes

Not tested: frame rate since the situation panel and council were added (interface redraws were timed at 2 to 4 ms), a full campaign played by a person, Safari, and real phones.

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
3. Play-test the later ages with people, then decide on the Future Age
