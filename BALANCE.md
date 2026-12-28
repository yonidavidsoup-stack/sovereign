# Balance

## Targets and measurements

Minutes at 1x speed, Standard length, Normal difficulty.

| Age | Target | Computer players (seeds 3 and 4) | Scripted player (seeds 22 and 23) |
| --- | --- | --- | --- |
| Ancient | 7 | 4 to 7 | 5 to 6 |
| Classical | 16 | 12 to 23 | 17 |
| Medieval | 29 | 27 to 32 | 32 to 38 |

The scripted player makes simple, greedy choices. A person who plans ahead should be faster.

## Later ages

Minutes the scripted player needs to finish each age, from later starts (seeds 31 to 34).

| Age | Minutes |
| --- | --- |
| Medieval | 22 |
| Exploration | 9 |
| Industrial | 7 |
| Great War | 8 |
| World War | 6 to 7 |
| Cold War | 5 |

Research in the Classical and Medieval ages was made cheaper after these runs showed a slump there. A full campaign should take around two hours at 1x speed.

## Hidden factors

- `BULK` in `src/sim/econ.ts` scales gold, wood, stone and ore income by age. Without it, stockpiles grew into the tens of thousands and prices stopped mattering.
- `TECH_MUL` in the same file scales technology costs by age. In the first age, cost also rises with each technology learned, so the first ones take seconds.
- Each city beyond the first raises technology costs by 5%.
- Technologies that peoples you have met already know are cheaper: 5% for each such people, 8% from the Medieval Age on, up to 55%.
- Soldiers of one age beat equal numbers from the age before at least three times in four, but not twice as many. `scripts/warfare.ts` checks this.
- Battle rounds take 1 second, or 1.5 once firearms are involved, so there is time to give orders.
- Campaign length multiplies research and age times: Blitz 0.5, Standard 1, Epic 3, Marathon 7.

- Attack odds shown to the player come from strength, terrain and walls. In 72 test battles: very likely win 22 of 22, likely win 4 of 4, either way 3 of 6, likely loss 0 of 2, almost certain loss 0 of 38.

## Known soft spots

- A player who neither expands nor recruits still piles up gold. Rivals, who spend sensibly, hold 1,000 to 3,000 in the second and third ages.
- Peaceful peoples with one city fall about an age behind.
- The first major war against the player usually comes between minutes 19 and 29.
