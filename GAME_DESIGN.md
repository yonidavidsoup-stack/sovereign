# Game design

## Aim

Something worth doing every few seconds, decisions that matter over minutes, and a world that looks good while you make them. When goals conflict, fun wins.

## Time

The game runs in real time with pause and speeds from half to 8x. A month is 4 seconds and a year is 48. "Skip ahead" runs fast until something needs the player.

## The loop

1. **Land.** Scouts reveal the map and find sites with rewards. Provinces are claimed with gold and food, then developed.
2. **Cities.** Buildings go on plots. Neighbors matter: green plots suit a building. Buildings need workers, workers need homes and food. A governor can run a city.
3. **Research.** One tree across sixteen ages. Learning enough of an age and paying its cost opens the next. The look of a nation follows its learning: a quarter of the streets change on the first day of an age and the rest one technology at a time (`src/render/look.ts`). Time stands still while the player has a screen open, something selected or a place aimed at, and goes on after an order on the map (`store.waiting`). Clicking the map with an army selected proposes a target and shows the odds; a second press confirms. Leaders offer friendly bets on who gains more land, technologies or buildings in three minutes (`src/sim/wager.ts`). A shop sells three lasting treasures in every age (`src/data/goods.ts`).
4. **Rivals.** Leaders have personalities, remember what you did, and judge offers by what they are worth to them.
   Allies share a council. Its character comes from the leaders in it, and each member agrees or refuses according to temperament, trust, strength and whether a route exists.
5. **War.** Armies move province to province. In battle, tactics beat each other in a ring: Charge beats Flank, Flank beats Volley, Volley beats Hold, Hold beats Charge. Units earn ranks and commanders earn skills.
   Several armies can move as a group: the faster ones wait so that all arrive together. Standing orders let an army guard, hunt or follow its generals.
   From the Great War on, bombers raid without a battle and flak or fighters shoot back. Warheads need the Atomic Bomb technology and a silo. The first nation to use one is hated for it, and a nation with warheads answers.
6. **Legacy.** Experience gives perks; objectives, achievements and a chronicle record the campaign, and the map can be replayed.

## Clarity

The world screen always says what is happening, why, and up to a few useful next steps. Every attack shows its odds first. Research opens with one question, what do you want most, and a short list of choices with reasons; the board of all technologies shows one age at a time. Anything that takes several clicks should also exist as one button that says what it will do: the trade table and the war room are built that way. Whatever a player does not enjoy can run by itself. Big deals are the exception to one press: there, bargaining is the fun, and it is always optional.

## Two ways to play

The rules must be worth playing for a builder and for a raider. Two leaders are the yardstick.

- Nabu-Ezer builds. He needs something worth saving for, a use for surplus, and peace that is earned: great works, saving up, feasts, storehouse limits, and a limit on pacts.
- Temur Khasar raids. He needs threats that mean something, loot, and conquests that can be held: tribute, pillage, sacking, garrisons, gifts, and warnings before a revolt.

## Fairness

- On Easy and Normal a rival gathers troops for about a minute before attacking the player, and only one major rival attacks at a time.
- On Easy and Normal, losing the last city costs gold and land and brings a truce. The campaign goes on. On Hard and Brutal the last city can fall.
- An army must hold a province for 9 seconds to occupy it. Peace returns occupied provinces unless the occupier was clearly winning.
- Difficulty changes rivals' income. It never lets them ignore the rules.

## Victory

Military domination, economic supremacy, scientific advancement, diplomatic leadership or cultural dominance. Each can be switched off, and play can go on after any of them.

## Asking for things
`wishes()` lists everything one nation has, with a price or the reason why not. Nothing is hidden. Anything worth 20 gold or more, and any combined offer, can be haggled over (`stakeDeal`, haggle key `own`).

## Loyalty
Only conquered cities need care. Two units in the city, or gifts, bring it to 60 loyalty; it then accepts its new nation for good (`City.home`). Founded and bought cities never move below 50 by themselves. Civil war through very low stability is separate.

## Keeping it lively

- **Powers.** Spirit fills all the time and pays for six powers.
- **Cards.** Pick one of three. Each lasts forever, and three or five of a color give a set bonus.
- **Adventures.** A beam on the map, a time limit, and sometimes a rival on the way.
- **Automatic speed.** The clock hurries through quiet times and slows down when something happens.
- **Click what you want.** Any foreign land, city or army has Attack and, where it can be sold, Bargain for it.
- **Cities build by themselves** unless the player switches that off.

## Talking to leaders
Every leader reacts to what was actually said, in their own voice, and takes the player's tone to heart. Insults linger until an apology or some kindness; jokes loosen them up. Words alone never change deals: those stay with the rules.
