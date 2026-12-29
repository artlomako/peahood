# Roadmap

Nothing here is decided unless it says so. Ask the owner before starting anything from "Ideas" or changing what "Metrics" collects.

## Status

Playable prototype, about to be shown to a few friends. Feedback channel: "Więcej > Opinia dla autora" copies a text report (day, population, decisions per calendar day, world code). The world code replays the tester's exact game: paste it in "Przenieś świat".

## Known issues

- A new couple can be described as "W parze od dzisiaj. Ostatnio się nie układa." `heart()` in `src/ui/cards.js` looks only at current affection. It should have separate wording for the first days. Text only, no version flag needed.
- `CAP` in `src/rules/world.js` is unused.
- The per-day decision counter is not part of the world code, so it does not move to another device.
- Google Fonts are loaded from Google's servers. Self-hosting them would remove the only request made without consent.

## Questions for the friends' test

1. Which creature did you follow, and what happened to it? (Do they remember the name?)
2. What was unclear in the first five minutes?
3. Which decision was hard?
4. Did you come back the next day, and why?

## Metrics

Built. Off until the repository variable `POSTHOG_KEY` is set in GitHub; the build injects it. Design and events: [docs/architecture.md](architecture.md#metrics).

Questions the data should answer: do players reach the 10th decision, on which day do they drop off, do they return the next day, which matters make them think, do they leave after their hero dies.

Decisions taken by the owner:

- PostHog, EU region (`eu.i.posthog.com`), sent with `fetch` without the PostHog library. Considered and rejected: own endpoint (GitHub Pages cannot host it), manual report only (silent about people who drop out; it stays as the feedback channel).
- Opt-in consent from the first visit, in its own dialog ("Mała prośba"), never inside another dialog: new players see it right after the welcome dialog, returning players without an answer once on page load. Events before the answer stay in memory only.
- A separate random `worldId` in the save instead of the seed, so a world moved to another device keeps its identity.
- Refusals are counted with one personless, unlinkable `consent_declined` event.
- Event names in `noun_verb` form; storage keys in English with the `peahood-` prefix.
- Consent text written by the owner, in the first person, signed "Artur, autor gry".
- The project key is not in the source: `scripts/build.mjs` injects the `POSTHOG_KEY` environment variable, and CI takes it from a repository variable (not a secret: the key ends up in the public page anyway and can only send events). Local builds and forks send nothing.
- "Discard client IP data" is enabled in the PostHog project settings (done by the owner). The game also sends `$geoip_disable`.
- The privacy text has no contact address and no retention period, by the owner's decision.
- PostHog's built-in views need `$pageview` and `$session_id`, which the PostHog library would add, so the game sends them itself: sessions follow PostHog's rules (30 minutes of inactivity, at most 24 hours, UUIDv7).
- Extra properties, approved by the owner, each for one question:
  - `$app_version` (short commit hash): did a release change how far players get?
  - `$device_type` and `$viewport_width` rounded to 50 px: is the game harder or shorter on phones? Coarse on purpose: no user agent, exact screen size, language or timezone.
  - `$referring_domain` (domain only) and `utm_*`, also as `$initial_*` person properties: which links bring players who stay?
  - `$exception`: is the game broken for someone? Only type, short message and location, at most 5 per page load.
  - `think_ms`: which matters make players think? Visible time only, and it includes reading the day's news.

Definitions for analysis: a session ends after 30 minutes without a tracked event or after 24 hours (`$session_id`); active time counts only while the tab is visible (`tab_hidden.active_ms`).

Owner TODO before turning it on:

1. Add the repository variable `POSTHOG_KEY` in GitHub (Settings > Secrets and variables > Actions > Variables) with the PostHog project key.
2. Check the legal side (Polish and EU rules, GDPR information duty) before a public launch.

## Ideas

- One shared world for all players, one vote per calendar day, real players instead of bots. Needs a server; the deterministic core can run there unchanged.
- Notifications about the followed family (`push` already marks candidates).
- English version. Texts are built inside the rules with Polish grammar, so this needs a separate telling layer, not a dictionary.
- More society: larger groups with a common will, traditions, conflicts between lands.
- Ways to earn, for example adopting a family. Not designed yet.
