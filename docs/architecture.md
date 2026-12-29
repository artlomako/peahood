# Architecture

## Overview

```
decision (click)
   -> act(a)                 src/ui/session.js   validates, applies, appends to S.acts, saves
      -> day(mine)           poll or decide the crowd, settle a matter, advance the world
         -> World.step(vote) src/rules/world.js  pure simulation, returns r (what happened)
         -> World.tell(r)    src/rules/telling.js  r -> news items in Polish
   -> scene(), show(), news()                    redraw from world state
```

There is no server and no framework. `scripts/build.mjs` inserts `src/style.css` and all scripts into `src/page.html`.

## Save format

```json
{ "seed": 123, "acts": ["a0", -1, 0, "m1", "h2", "s", "w"], "v2From": 0, "v3From": 0 }
```

| Act            | Meaning                                       |
| -------------- | --------------------------------------------- |
| `-1`, `0`, `1` | vote for sun, no change, rain                 |
| `"a0"`-`"a2"`  | adopt a candidate                             |
| `"h0"`-`"h11"` | choose an heir after the hero dies            |
| `"m0"`-`"m2"`  | pick an option in the matter of the day       |
| `"s"`          | toggle the 40 bots                            |
| `"w"`          | stay away for up to a week; bots decide alone |

Loading creates `new World(seed)` and replays every act. `parse()` is the only gate for untrusted input (localStorage and pasted transfer codes): it accepts nothing outside this list. Extend `OKACT` when adding a new kind of act.

Randomness: `rngOf(seed)` (mulberry32). `World` and `Crowd` have separate streams, so bot votes affect the world only through their result.

`World`'s constructor runs 40 warm-up days so that families, couples and children exist on day 0.

## Save compatibility

The world is a function of (seed, acts, code). To change rules for new play without altering the past, the save remembers the act index from which each rule version applies:

- `v2From`: the "ration" matter exists.
- `v3From`: no matters during days 0-2, so newcomers learn the weather first.

`day()` sets `w.v2` and `w.v3` before every step. New worlds start with all of them at 0. A save without the field gets `acts.length`, so its past stays as it was and the new rule starts from now.

To add rule version 4:

1. In `session.js`: accept `v4From` in `parse()`, default it in `begin()`, set `w.v4` in `day()`.
2. In `main.js`: add `v4From: 0` to `fresh()`.
3. In the rules: `if (this.v4) { new behaviour } else { old behaviour }`. The old branch must consume exactly the same random draws in the same order as before.
4. In `tests/support.mjs`: add scenarios with `v4From` and pass it through `goldenRun`. Give the existing scenarios `v4From: 9999`. Regenerate, then confirm with `git diff tests/golden.json` that existing `hash` values did not change.
5. Set `w.v4 = true` in `scripts/balance.mjs`, `scripts/chronicle.mjs` and the texts test.

Safe without a flag: wording, styling, drawing, and anything that neither calls `rnd()` nor changes world state. Note that `tell()` keeps some state on the world (`told`, `min`, `spread`), but only for texts.

Not safe, though it looks harmless: editing name lists, reordering `MATTERS` or `TECH` keys, changing sort comparators, changing iteration order of `alive`.

The rule functions also run during a fast replay, so keep `step()` cheap: a save may hold up to 20,000 acts.

## Data model

Creature (`g`):

| Field                                        | Meaning                                                                                             |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `id`, `n`, `f`                               | id, name, is female                                                                                 |
| `a`, `b`                                     | two gene sets as 5-bit masks; bit set = recessive allele. Visible trait mask is `a & b` (`look(g)`) |
| `m`, `p`, `kids`                             | mother, father, children                                                                            |
| `born`, `shift`                              | birth day; use `w.age(g)` instead of computing                                                      |
| `desert`                                     | 0 meadow, 1 desert                                                                                  |
| `warm`, `bold`, `loyal`                      | character, 0..1                                                                                     |
| `taste`                                      | `[gene index, preferred value]`                                                                     |
| `ties`, `met`                                | Map of other creature -> affection -1..1 / day they met                                             |
| `love`, `since`, `ex`, `free`, `wait`, `eye` | partner, since when, former partners, cooldowns, crush                                              |
| `know`                                       | Set of technology keys                                                                              |
| `dead`, `end`, `cause`                       | set on death                                                                                        |
| `fam`                                        | belongs to the followed family                                                                      |

Genes by bit: 0 colour (yellow/green), 1 skin (smooth/wrinkled), 2 antennae (long/short), 3 legs (long/short), 4 eyes (large/small). First value is dominant.

World (`w`): `alive`, `hero`, `heirs`, `roots` (family founders), `water` (-3..3 between days), `food[2]`, `short[2]` (share of unmet need), `built[2]` (inventions in use), `first` (who invented what), `matter`, `day`, `clock` (like `day`, but also counts warm-up; use it for durations).

News item (`e`): `t` text, `g` creature to draw, `big`, `warn` (disaster is one step away), `quiet` (chronicle only, no dialog), `push` (important enough for a future phone notification; unused today).

## UI notes

- `show()` re-renders whole sections from state. Handlers are delegated, so elements can be replaced freely.
- Dialogs ignore clicks for the first 300 ms so that fast clicking cannot dismiss unread news. Tests must wait.
- Texts are inserted with `innerHTML`. All inputs come from fixed name lists and validated acts. Do not put user-entered text there without escaping.
- The scene keeps one SVG `<use>` per creature in `els` and moves it with CSS transforms.
- Colours are CSS variables with `light-dark()`; both themes must work.

## Deployment

`.github/workflows/pages.yml` tests, builds and publishes `dist/` to GitHub Pages on every push to `main`. Pull requests only run tests and the build.
