# Game rules

Numbers live in the code; this is the map. Constants: `src/rules/world.js` (`EDGE`, `BIRTH`, `HUNGER`, `GROW`, `ADULT`, `OLD`, `CAP`...). `CAP` is currently unused: population is limited by food and crowding.

## A day, in order (`World.step`)

1. The vote moves `water` by -1, 0 or 1. With probability 0.22 nature moves it one more step.
2. At `|water| >= 4` a drought or flood strikes and water resets to 0.
3. Otherwise an incident may happen (0.11, higher above 175 creatures): plague, frost, sandstorm, dark night, predator. Wet weather makes plague more likely.
4. Food grows and is eaten.
5. Each creature faces one roll against the sum of its dangers. Relatives and close friends may rescue it.
6. Social life: meetings, teaching, quarrels, splits, courtship.
7. Couples may have a child.
8. Migration, inventions, then the choice of the next day's matter.

On a day with a matter, the vote settles the matter and weather gets a neutral vote.

## Lands and food

- Meadow likes sun, desert likes rain. Yield is `75 * (1 +/- 0.14 * water)`, but at water level 3 in the liked direction it drops to 0.75. This prevents "always vote sun" from being the best strategy.
- Adults eat 1, children 0.5. A land stores up to 400, or 800 with a granary. Farming gives +50%.
- Shortage raises the death risk, most for children and the old, and lowers births.
- `outlook(d)` forecasts days until famine; the UI and the matters both use it.
- Drought hits the desert hardest, flood the meadow. Wrinkled skin helps in drought, smooth skin in flood. Short legs cost less in drought.

## Traits

Every visible trait has one benefit and one cost; `TRAITS` in `world.js` is the player-facing wording and must match `dangers()`. Mutation chance is 0.001 per gene. A creature that looks like the most common type is far more exposed to plague, which protects diversity.

## Society

- Adult at 5 days, old age risk starts above 25 days, women have children until 35.
- Affection depends on similarity of character, warmth and personal taste. Close family never pairs up.
- Couples quarrel, reconcile and may split (cooling off, someone else, moving away). A widowed partner needs time before a new love; the more loyal, the longer.
- Rescue chance grows with `bold`.

## Inventions (`TECH`)

well, dam, fire, coat, herbs, hut, farm, barn, drum, script. Most appear after a loss of the matching kind; hunger leads to farming and then a granary; grief leads to the drum; writing needs five others. Knowledge passes from creature to creature. An invention works in a land once six inhabitants know it, and is forgotten when nobody does, unless that land has writing.

## Matters of the day (`MATTERS`)

| Key      | Dilemma                                                       |
| -------- | ------------------------------------------------------------- |
| `share`  | give half the stock to the starving neighbours or keep it     |
| `bread`  | who eats first: children, adults or everyone equally          |
| `ration` | famine ahead: tighten belts, send a risky expedition, or wait |
| `gate`   | let hungry migrants in or turn them away                      |
| `teach`  | send three teachers away for good or keep them                |
| `dream`  | hint at one of three inventions                               |
| `feast`  | spend half the stock on a feast or save it                    |

They apply to a whole land, never to a single creature: that is the limit of the player's power. Object order is priority. At most one matter every second day, each with its own cooldown (`wait`), and never when a disaster is one step away. `gain(w, m, g)` tells the bots how good each option is for a creature they follow. On a tie the last option wins.

## Bots (`Crowd`)

40 players: about 70% vote for their own family, 15% for balance, 15% at random. Not everybody shows up each day. A weather tie means no change.

## Balance baseline

`npm run balance -- 60 200`, December 2026, all rule versions on:

| Measure                      | Average    | Range     |
| ---------------------------- | ---------- | --------- |
| Worlds alive after 200 days  | 60 of 60   |           |
| Population at the end        | 248        | 190-323   |
| Births / deaths per day      | 10.0 / 9.6 |           |
| Deaths caused by hunger      | 2.5%       | 0.2-7.3%  |
| Famine days per land         | 6.5%       | 1.3-13.3% |
| Days with a matter           | 16%        | 12-24%    |
| New couples / splits per day | 4.4 / 0.7  |           |

Median day of invention: herbs 11, fire 21, drum 22, well 30, coat 36, hut 38, farm 42, dam 57 (in 42 of 60 worlds), script 64, barn 84 (in 55).
