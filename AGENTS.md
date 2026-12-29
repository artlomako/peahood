# Peahood: guide for coding agents

Browser god game about a small society of pea creatures ("Groszki"). The player follows one creature and its descendants and makes one decision per day for the whole settlement. Vanilla JS, no runtime dependencies, one self-contained HTML file as output.

The player-facing language is **Polish**. Everything else is in English and code has no comments: test names, script output, docs. Only README.md is in Polish. The owner writes in Polish; reply in the language they use.

## Commands

```bash
npm run build                 # -> dist/index.html (never edit dist by hand)
npm test                      # rules, save format, golden worlds; no install needed, ~20 s
npm run test:browser          # needs: npm install && npx playwright install chromium
npm run balance -- 60 200     # averages over 60 worlds x 200 days
npm run chronicle -- 5 60     # prints one world's story, for proofreading texts
npm run format                # prettier; needs npm install
```

## Rules that must not be broken

1. **Old saves must replay identically.** A save is only a seed plus a list of decisions. Any change to rules, constants, or the _order or number of random draws_ rewrites every existing world. Gate rule changes behind a new version flag. Recipe: [docs/architecture.md](docs/architecture.md#save-compatibility).
2. **Do not run `npm run golden` to make a failing test pass.** A failing golden test means rule 1 was broken. Regenerate only when the owner agreed to break old saves, or when you added new scenarios and checked that the existing entries did not change.
3. **Never use `Math.random()`, `Date` or DOM state in `src/rules/`.** Use `this.rnd()`. Do not call it from UI code or from text-only code paths.
4. **Texts must be true.** What the UI says about risk, food or causes comes from the same functions the simulation uses (`dangers`, `hurt`, `outlook`). If you change a rule, update its description: `TRAITS`, `TECH[..].what`, the welcome screen, the "?" tip, `docs/game-rules.md`.
5. **No network calls or tracking without the owner's decision.** The only data sent is opt-in gameplay metrics to PostHog (EU), and its logic lives in `src/ui/metrics.js` (called from `act()` and start-up): nothing is stored or sent before the player agrees, and nothing at all while `POSTHOG_KEY` is empty. The key is injected at build time from the `POSTHOG_KEY` environment variable (and the version from `APP_VERSION`); never put it in the source. Never send the full URL query, the full referrer, the user agent, exact screen size, language or timezone. Any new event, property or destination needs the owner's decision and an update of the privacy text, the README and [docs/architecture.md](docs/architecture.md#metrics).
6. **Keep localStorage keys** `peahood-world` (save), `peahood-visits` (decisions per calendar day) and `peahood-metrics` (consent and player id). Renaming them loses players' worlds or asks for consent again.

## Code map

The build concatenates files in the order listed in `scripts/sources.mjs` into one script with **one shared scope**. There are no imports between `src` files, names must be globally unique, and a new file must be added to that list.

| Path                                                       | Responsibility                                                                    |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `src/rules/names.js`                                       | name pools; adding or removing a name changes old worlds                          |
| `src/rules/society.js`                                     | character, ties, courtship, splits, food, rescues, migration, inventions (`TECH`) |
| `src/rules/telling.js`                                     | turns a day's result into Polish news items                                       |
| `src/rules/matters.js`                                     | "matters of the day": dilemmas with 2-3 options (`MATTERS`)                       |
| `src/rules/world.js`                                       | constants, genes, `World`: the daily `step`, deaths, births, kinship, family tree |
| `src/rules/crowd.js`                                       | 40 simulated voters with their own random stream                                  |
| `src/ui/metrics.js`                                        | opt-in metrics: consent, ids, event buffer, PostHog transport, consent UI         |
| `src/ui/session.js`                                        | save format, `act()` = the only entry point for decisions, `day()`                |
| `src/ui/screen.js`                                         | `show()` renders controls, hero card and log                                      |
| `src/ui/cards.js`                                          | food, invention and relative cards, gene explanation                              |
| `src/ui/news.js`, `tree.js`, `scene.js`                    | daily dialog, family tree, animated SVG settlement                                |
| `src/ui/creature.js`, `icons.js`                           | SVG drawing of a creature from its 5 traits, invention icons                      |
| `src/ui/controls.js`, `welcome.js`, `report.js`, `main.js` | event wiring, onboarding, tester report and world transfer, start-up              |
| `tests/support.mjs`                                        | runs the real rules and the real `session.js` in Node with a stubbed screen       |

`src/rules/` must stay free of DOM access: the same code runs in tests.

## Reading the code

Short names used everywhere: `w` world, `g` creature (Groszek), `h` hero (the followed creature), `r` result of one day, `d` land (0 meadow, 1 desert), `S` current save, `k` technology key or child depending on context. Creature fields are listed in [docs/architecture.md](docs/architecture.md#data-model).

## Working agreement

- Before changing how the game feels, read [docs/design.md](docs/design.md). It records what playtests taught us and the writing rules.
- After a rules change: `npm test`, then `npm run balance` and compare with the baseline in `docs/game-rules.md`, then read a `chronicle`.
- After a UI change: `npm run test:browser`, and look at the result at 390 px width, light and dark.
- Player texts use straight quotes `"`, not Polish typographic ones.
- Update the docs in the same change as the behaviour.
- New global names must say what they hold or do (`flushEvents`, `eventQueue`, not `send`, `post` or `queue`): all files share one scope, so a generic name is both unclear and a collision risk.
