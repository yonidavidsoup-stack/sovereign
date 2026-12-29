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

## Taking and keeping

- Tribute is at most 45% of what a nation holds, or 160 gold times its age factor times 1.4 (0.8 for small settlements), once in six years. A refused threat that is not carried out within two minutes weakens later threats for 15 minutes.
- Pillage pays about 60 to 350 gold for each province in the first three ages, then nothing there for four minutes. The land yields 35% meanwhile. The first version paid three times as much, which was more than half a year's income.
- Loyalty concerns conquered cities only. Two units settle one in about two minutes, gifts at once; at 60 it is settled for good.
- A city must be below 12 loyalty, and warned for 40 seconds, before it leaves. A civil war needs stability below 14 and 60 seconds of warning, and cannot come again for 15 minutes.
- War weariness stops at 80. Without a limit it passed 190 in long wars, and stability stayed at 0 for good.
- Storehouses hold 4,000 times the age factor in the first four ages, and more after that. Above that, 5% a month spoils (2.5% for gold). Before, a careful builder held 280,000 to 430,000 food after 30 minutes. Now it is 25,000 to 46,000.
- A great work costs 40% more each time and gives one perk.
- Pacts at once: 3 plus 1 for each age. Joint research: 2 plus 1 for every two ages. Alliances: 2 plus 1 for every three ages.
- Five worlds played by the same passive bot for 29 minutes, old rules against new: 47 provinces kept against 62, and 192 technologies against 193.

## Known soft spots

- A player who neither expands nor recruits still piles up gold. Rivals, who spend sensibly, hold 1,000 to 3,000 in the second and third ages.
- Peaceful peoples with one city fall about an age behind.
- The first major war against the player usually comes between minutes 19 and 29.

## Trading technologies, tribute and raids

Measured with `npm run playtest`, 18 to 24 minutes per game.

- **Technologies as a source of gold.** The first version of the trade table let the builder buy a technology once and sell it to everybody: 89,000 gold in 24 minutes. A nation now needs 480 seconds after a lesson before the same teacher can teach it again. Sales fell to 6,000 to 8,500 gold in 18 minutes.
- **Price.** Nations ask 1.3 times the research cost, less when they like you.
- **Tribute.** Each nation that paid lately makes the others harder to scare. Income from it fell from about 10,000 to about 3,500 gold per game.
- **Raids.** A province paid 150 to 190 gold, and a whole raiding campaign brought 1,000 to 2,900 gold. That was too little for the risk, so loot went up by 60%, and each pillage takes 1.5 off the raider's own war weariness.
- **Haggling.** The leader opens 26 to 40% above the usual price and has a hidden limit below it. In tests, a patient buyer paid 80% of the usual price, and silly offers never led to a deal.
- **Commander.** In 32 battles between four kinds of army, the commander won 14, and always charging or always shooting won 8 each.
- **Lone soldiers.** In one 18-minute game, 109 of 120 battles were lost, nearly all of them single soldiers on their way to join an army who walked into a whole enemy army. Soldiers on their way through now stop before a much stronger enemy.

## Powers, cards, governors

- Powers cost 45 to 100 spirit. Sets need three or five cards of one color.
- A governor builds when it can pay 1.15 times the price. It keeps a guard of about a third of the strongest known neighbor, 80% of it in war, and pays for soldiers only out of plenty.
- An attack sends the nearest armies until they have 1.7 times the strength of the defenders.
