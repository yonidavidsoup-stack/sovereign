# Progress

## Works

- World generation, exploration, claiming, developing, founding cities
- City view with placement, upgrades, moving, demolishing, governors and specialization
- 74 technologies with queue, favorites, search and advisor suggestions
- Land and sea units, commanders, equipment, ranks, live battles with tactics, sieges
- Diplomacy by conversation and by deal builder, treaties, memory and reputation
- Government, stability, taxes, market, loans, investments, events, wonders
- Perks, objectives, achievements, chronicle, charts, map replay
- Saves: automatic, manual, export and import
- Settings for graphics, sound, tips and autosave; resolution drops by itself when frames are slow

## Partial

- Four of twelve ages are playable
- Portrait phones are usable but cramped; landscape is better
- Sound and music are simple and synthesized

## Tested

- `npm test`: every technology, building, unit, government, perk and event choice used through real commands; a loaded save continues exactly like the original; scripted players in three worlds
- Screens viewed in a browser at desktop, small-window and phone sizes

Not tested: a full campaign played by a person, Safari, and real phones.

## Known issues

- 8x speed late in a campaign on a slow computer can lower the frame rate
- Some seeds put a people on poor land with little room to grow

## Technical decisions

- **three.js instead of PixiJS.** The design asked for terrain, lighting, shadows and camera movement, which are 3D problems.
- **Simulation apart from display.** `src/sim` has no browser code, so tests and computer-only runs use the same rules as the game.
- **Everything generated.** No image, model or sound files, so the whole game is under 1.5 MB and has no licensing questions beyond two open fonts.

## Next tasks

1. Watch a few new players and fix where they hesitate
2. Add a gold sink for the first two ages
3. Start the Renaissance: technologies, then units, then buildings
