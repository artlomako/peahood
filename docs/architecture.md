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

`worldId` is optional: a random UUID v4 that names the world in metrics. It exists only while the player has agreed to metrics (see [Metrics](#metrics)), survives "Przenieś świat" and never affects the simulation. `parse()` keeps it only when it is a lowercase UUID v4 string.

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

## Storage

| localStorage key  | Content                                                                                                                                         |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `peahood-world`   | the save above                                                                                                                                  |
| `peahood-visits`  | decisions per calendar day, for the tester report                                                                                               |
| `peahood-metrics` | `{ "consent": "granted", "playerId": "<uuid v4>", "session": { "id": "<uuid v7>", "lastEventAt": <epoch ms> } }` or `{ "consent": "declined" }` |

Never rename a key: players would lose their world or be asked for consent again.

## Metrics

Everything lives in `src/ui/metrics.js`. `POSTHOG_KEY` is an empty string in the source; `scripts/build.mjs` replaces it with the `POSTHOG_KEY` environment variable (CI passes the repository variable `vars.POSTHOG_KEY`) and fails if the placeholder is missing. The same way it replaces `APP_VERSION` (`'dev'` in the source) with the first 7 characters of the `APP_VERSION` environment variable (CI passes `github.sha`); the value must be 7 lowercase hex digits or `dev`, which is also the default for local builds, otherwise the build fails. While the key is empty, metrics are off: no question, nothing stored, nothing sent. Tests inject their own key.

Consent flow:

- No answer stored: `openConsentDialog()` shows the question in the shared `#dlg` dialog, titled "Mała prośba", with its own buttons (`#consent-answers`). New players get it right after the welcome dialog closes (`start()` in `welcome.js`), returning players once on page load. Closing it with Esc or the backdrop is no answer: nothing is sent and the question comes back on the next visit.
- "Jasne, zbieraj" (`grantConsent()`): stores the consent with a new `playerId`, gives the current world a `worldId`, sends `consent_granted` and the held events.
- "Nie, dziękuję" (`declineConsent()`): stores only `{ "consent": "declined" }`, drops the held events and sends one `consent_declined` event with a one-off random `distinct_id` that is not stored, and `$process_person_profile: false`, so refusals can be counted without linking them to anyone.
- The "Raport z gry" dialog has an on/off switch. Turning it off (`withdrawConsent()`) removes `playerId`, the stored session and the save's `worldId`, drops unsent events and sends nothing.

`begin()` calls `syncWorldId(S)`, which adds a `worldId` to a world without one while consent is granted and removes it otherwise. This covers new, loaded and imported worlds.

Events (`track()`), all with `distinct_id` = `playerId`, a client `timestamp`, `$geoip_disable: true` and the common properties from `commonEventProperties()`:

| Common property   | Value                                                                                                                        |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `$session_id`     | UUIDv7 of the current session, see below                                                                                     |
| `$app_version`    | `APP_VERSION`: the short commit hash of the build, or `dev`                                                                  |
| `$device_type`    | `Desktop` without a coarse pointer; with one, `Tablet` when the shorter viewport side is at least 600 px, otherwise `Mobile` |
| `$viewport_width` | `innerWidth` rounded to 50 px                                                                                                |

| Event             | Properties                                                                                                    | When                                         |
| ----------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `consent_granted` | none                                                                                                          | the player agrees                            |
| `$pageview`       | `world_id`, `$current_url`, `$host`, `$pathname`, traffic source, `$set_once` with the initial traffic source | start-up, after the save is loaded           |
| `game_opened`     | `world_id`, `seed`, `acts`, traffic source                                                                    | start-up, right after `$pageview`            |
| `decision_made`   | `world_id`, `seed`, `act`, `index`, `day`, `alive`, `hero`, `think_ms`                                        | every live act; replay on load sends nothing |
| `tab_hidden`      | `world_id`, `active_ms` (visible time since start or last show)                                               | the tab becomes hidden                       |
| `$exception`      | `world_id`, `$exception_level: "error"`, `$exception_list` with one entry                                     | an uncaught error or unhandled rejection     |

The names starting with `$` are PostHog's own, so its built-in views (product analytics overview, sessions, web analytics, error tracking) use them. The game builds them itself because it does not load the PostHog library, and it sends none of the library's other defaults (browser, OS, user agent, screen size, language, timezone, full referrer).

- `$current_url` is origin plus path, without query string and hash.
- Traffic source (`trafficSourceProperties()`): `$referring_domain` is the host of `document.referrer`, or `$direct` when there is no referrer, it cannot be parsed or it is our own host; the full referrer is never sent. `utm_source`, `utm_medium`, `utm_campaign`, `utm_content` and `utm_term` come from the page URL, trimmed and cut to 100 characters, and are left out when empty.
- `$set_once` on `$pageview` sets the person properties `$initial_referring_domain` and `$initial_utm_*` (`null` when absent), so the first visit decides them and first-time players can be split by source.
- Sessions: every event gets the session of the moment it was tracked (`sessionIdForEvent()`). A new session starts when there is none, after more than 30 minutes without a tracked event, or when the session is 24 hours old (its start is the timestamp inside the UUIDv7, which PostHog requires to be no later than the first event). While consent is granted the session is stored in `peahood-metrics` as `session: { id, lastEventAt }`, so a reload within 30 minutes continues it; on load it is kept only if the id is a lowercase UUIDv7 and `lastEventAt` is a number between the session start and now. Before the answer the session lives in memory only; declining or withdrawing removes it.
- `think_ms` on `decision_made`: how long the page was visible since the player could make this decision, that is since the previous decision was rendered (including its news dialog), since the world was loaded or started (`begin()`), or since the consent question was closed, whichever came last. Time with the tab hidden is not counted.
- `$exception` follows PostHog error tracking: one `$exception_list` entry with `type` (the error name, or `Error`), `value` (the message, at most 200 characters), `mechanism` (`onerror` or `onunhandledrejection`, `handled: false`) and, when the browser gives a source file, a `raw` stacktrace with a single frame of `filename` (without query and hash), `lineno` and `colno`. No stack, no other data. At most 5 per page load; the listeners are registered when `metrics.js` loads (only with a key) and swallow their own errors.

Before the player answers, events wait in memory only (`heldEvents`, at most `MAX_HELD_EVENTS`) and are lost if the page closes. With consent, events go to `eventQueue`, and `flushEvents()` sends them `FLUSH_DELAY_MS` later, or at once when the tab is hidden.

Transport: no library. `POST https://eu.i.posthog.com/batch/` with a JSON body `{ api_key, batch }` sent as `text/plain` (the default for a string body), so the browser makes no CORS preflight; PostHog accepts it. At most `EVENTS_PER_REQUEST` events per request. Requests sent when the tab is hidden use `keepalive`. All errors are swallowed.

Because worlds are deterministic, `seed` plus the ordered `decision_made` events are enough to replay a player's world in Node later (`tests/support.mjs` shows how).

## UI notes

- `show()` re-renders whole sections from state. Handlers are delegated, so elements can be replaced freely.
- Dialogs ignore clicks for the first 300 ms so that fast clicking cannot dismiss unread news. Tests must wait.
- Texts are inserted with `innerHTML`. All inputs come from fixed name lists and validated acts. Do not put user-entered text there without escaping.
- The scene keeps one SVG `<use>` per creature in `els` and moves it with CSS transforms.
- Colours are CSS variables with `light-dark()`; both themes must work.

## Deployment

`.github/workflows/pages.yml` tests, builds (with `POSTHOG_KEY` and `APP_VERSION`) and publishes `dist/` to GitHub Pages on every push to `master`. Pull requests only run tests and the build.
