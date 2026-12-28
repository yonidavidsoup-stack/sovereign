# Balance

## Targets and measurements

Minutes at 1x speed, Standard length, Normal difficulty.

| Age | Target | Computer players (seeds 3 and 4) | Scripted player (seeds 22 and 23) |
| --- | --- | --- | --- |
| Ancient | 7 | 4 to 7 | 5 to 6 |
| Classical | 16 | 12 to 23 | 17 |
| Medieval | 29 | 27 to 34 | 34 to 35 |

The computer players' Medieval times were measured before the latest income change; the later run covered 24 minutes and matched for the first two ages. The scripted player makes simple, greedy choices. A person who plans ahead should be faster.

## Hidden factors

- `BULK` in `src/sim/econ.ts` scales gold, wood, stone and ore income by age. Without it, stockpiles grew into the tens of thousands and prices stopped mattering.
- `TECH_MUL` in the same file scales technology costs by age. In the first age, cost also rises with each technology learned, so the first ones take seconds.
- Each city beyond the first raises technology costs by 5%.
- Technologies that peoples you have met already know are cheaper, up to 30%.
- Campaign length multiplies research and age times: Blitz 0.5, Standard 1, Epic 3, Marathon 7.

## Known soft spots

- A player who neither expands nor recruits still piles up gold. Rivals, who spend sensibly, hold 1,000 to 3,000 in the second and third ages.
- Peaceful peoples with one city fall about an age behind.
- The first major war against the player usually comes between minutes 19 and 29.
