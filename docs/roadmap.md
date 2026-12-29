# Roadmap

Nothing here is decided unless it says so. Ask the owner before starting anything from "Ideas" or "Metrics".

## Status

Playable prototype, about to be shown to a few friends. Feedback channel: "Więcej > Opinia dla autora" copies a text report (day, population, decisions per calendar day, world code). The world code replays the tester's exact game: paste it in "Przenieś świat".

## Known issues

- A new couple can be described as "W parze od dzisiaj. Ostatnio się nie układa." `heart()` in `src/ui/cards.js` looks only at current affection. It should have separate wording for the first days. Text only, no version flag needed.
- `CAP` in `src/rules/world.js` is unused.
- The per-day decision counter is not part of the world code, so it does not move to another device.
- Google Fonts are loaded from Google's servers. Self-hosting them would remove the only external request.

## Questions for the friends' test

1. Which creature did you follow, and what happened to it? (Do they remember the name?)
2. What was unclear in the first five minutes?
3. Which decision was hard?
4. Did you come back the next day, and why?

## Metrics

Not implemented. The owner wants to analyse the topic before deciding.

Questions the data should answer: do players reach the 10th decision, on which day do they drop off, do they return the next day, which matters make them think, do they leave after their hero dies.

| Option                                       | For                                           | Against                                                                            |
| -------------------------------------------- | --------------------------------------------- | ---------------------------------------------------------------------------------- |
| Manual report (exists)                       | no infrastructure, nothing sent automatically | silent about people who drop out                                                   |
| Hosted analytics such as PostHog (EU region) | little work, ready-made charts, free tier     | third party, project key in public code                                            |
| Own endpoint                                 | full control of data                          | endpoint, storage, spam protection, charts and upkeep; GitHub Pages cannot host it |

Notes for whoever builds it:

- Because worlds are deterministic, storing the seed, the acts and a timestamp per act is enough. Everything else can be recomputed later by replaying in Node (`tests/support.mjs` shows how).
- Suggested definitions: a session ends after 30 minutes without activity; active time counts only while the tab is visible.
- Ask for opt-in consent before storing an identifier or sending anything, use a random id, send no free text, and provide an off switch. Check the legal side (Polish and EU rules) before a public launch.
- Update the README sentence that says the game sends nothing.

## Ideas

- One shared world for all players, one vote per calendar day, real players instead of bots. Needs a server; the deterministic core can run there unchanged.
- Notifications about the followed family (`push` already marks candidates).
- English version. Texts are built inside the rules with Polish grammar, so this needs a separate telling layer, not a dictionary.
- More society: larger groups with a common will, traditions, conflicts between lands.
- Ways to earn, for example adopting a family. Not designed yet.
