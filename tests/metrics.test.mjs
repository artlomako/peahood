import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSession, nextAct } from './support.mjs';

const TEST_KEY = 'phc_test';
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const MINUTE = 60 * 1000;
const COMMON_KEYS = ['$session_id', '$app_version', '$device_type', '$viewport_width'];
const startGame = (options, save = { seed: 3, acts: [], v2From: 0, v3From: 0 }) => {
  const game = loadSession(options);
  game.begin(structuredClone(save));
  game.trackPageOpened({ seed: game.state().save.seed, acts: game.state().save.acts.length });
  return game;
};
const startedAtOf = sessionId => parseInt(sessionId.slice(0, 8) + sessionId.slice(9, 13), 16);
const playActs = (game, count) => {
  for (let i = 0; i < count; i++) game.act(nextAct(game.state(), i));
};
const sentEvents = game => game.sentRequests.flatMap(r => r.body.batch);

test('metrics are off while the project key is empty', () => {
  const game = startGame({});
  playActs(game, 10);
  game.grantConsent();
  game.declineConsent();
  game.flushEvents();
  assert.deepEqual(game.sentRequests, []);
  assert.deepEqual(Object.keys(game.store), ['peahood-world']);
  assert.equal(game.state().save.worldId, undefined);
});

test('nothing is stored or sent before the player answers', () => {
  const game = startGame({ posthogKey: TEST_KEY });
  playActs(game, 10);
  game.flushEvents();
  assert.deepEqual(game.sentRequests, []);
  assert.deepEqual(Object.keys(game.store), ['peahood-world']);
  assert.equal(game.state().save.worldId, undefined);
});

test('declining sends one personless event and stores only the answer', () => {
  const game = startGame({ posthogKey: TEST_KEY });
  playActs(game, 5);
  game.declineConsent();
  playActs(game, 5);
  game.flushEvents();
  assert.equal(game.sentRequests.length, 1);
  const [{ url, init, body }] = game.sentRequests;
  assert.equal(url, 'https://eu.i.posthog.com/batch/');
  assert.equal(init.method, 'POST');
  assert.equal(body.api_key, TEST_KEY);
  assert.equal(body.batch.length, 1);
  const [declined] = body.batch;
  assert.deepEqual(Object.keys(declined).sort(), ['distinct_id', 'event', 'properties']);
  assert.equal(declined.event, 'consent_declined');
  assert.match(declined.distinct_id, UUID_V4);
  assert.deepEqual(declined.properties, { $process_person_profile: false, $geoip_disable: true });
  assert.deepEqual(JSON.parse(game.store['peahood-metrics']), { consent: 'declined' });
  assert.equal(game.state().save.worldId, undefined);
  assert.equal(JSON.parse(game.store['peahood-world']).worldId, undefined);
});

test('granting creates the ids and sends the held events', () => {
  const game = startGame({ posthogKey: TEST_KEY });
  playActs(game, 3);
  game.grantConsent();
  const { playerId, save } = game.state();
  assert.match(playerId, UUID_V4);
  assert.match(save.worldId, UUID_V4);
  const stored = JSON.parse(game.store['peahood-metrics']);
  assert.deepEqual(Object.keys(stored), ['consent', 'playerId', 'session']);
  assert.equal(stored.consent, 'granted');
  assert.equal(stored.playerId, playerId);
  assert.equal(JSON.parse(game.store['peahood-world']).worldId, save.worldId);
  const sent = sentEvents(game);
  assert.deepEqual(
    sent.map(e => e.event),
    ['consent_granted', '$pageview', 'game_opened', 'decision_made', 'decision_made', 'decision_made'],
  );
  for (const e of sent) {
    assert.equal(e.properties.distinct_id, playerId);
    assert.equal(e.properties.$geoip_disable, true);
    assert.ok(!Number.isNaN(Date.parse(e.timestamp)));
  }
  const sessionId = sent[0].properties.$session_id;
  assert.match(sessionId, UUID_V7);
  assert.equal(stored.session.id, sessionId);
  for (const e of sent) {
    assert.equal(e.properties.$session_id, sessionId);
    assert.equal(e.properties.$app_version, 'dev');
    assert.equal(e.properties.$device_type, 'Mobile');
    assert.equal(e.properties.$viewport_width, 400);
  }
  assert.deepEqual(sent[2].properties, {
    distinct_id: playerId,
    world_id: save.worldId,
    seed: 3,
    acts: 0,
    $referring_domain: '$direct',
    $session_id: sessionId,
    $app_version: 'dev',
    $device_type: 'Mobile',
    $viewport_width: 400,
    $geoip_disable: true,
  });
  const decision = sent[5].properties;
  assert.equal(decision.world_id, save.worldId);
  assert.equal(decision.index, 2);
  assert.equal(decision.act, String(save.acts[2]));
  assert.deepEqual(Object.keys(decision), [
    'distinct_id',
    'world_id',
    'seed',
    'act',
    'index',
    'day',
    'alive',
    'hero',
    'think_ms',
    ...COMMON_KEYS,
    '$geoip_disable',
  ]);
  playActs(game, 2);
  game.flushEvents();
  assert.equal(sentEvents(game).length, 8);
});

test('replaying a save on load sends no decisions', () => {
  const earlier = startGame({ posthogKey: TEST_KEY });
  playActs(earlier, 20);
  earlier.grantConsent();
  const store = { ...earlier.store };
  const game = loadSession({ posthogKey: TEST_KEY, store });
  game.begin(game.parse(store['peahood-world']));
  game.flushEvents();
  assert.deepEqual(game.sentRequests, []);
  assert.equal(game.state().playerId, earlier.state().playerId);
  assert.equal(game.state().save.worldId, earlier.state().save.worldId);
  playActs(game, 1);
  game.flushEvents();
  const [decision] = sentEvents(game);
  assert.equal(decision.event, 'decision_made');
  assert.equal(decision.properties.index, 20);
  assert.equal(decision.properties.world_id, earlier.state().save.worldId);
});

test('withdrawing removes the ids and stops sending', () => {
  const game = startGame({ posthogKey: TEST_KEY });
  game.grantConsent();
  const requestsBefore = game.sentRequests.length;
  playActs(game, 3);
  game.withdrawConsent();
  game.flushEvents();
  assert.equal(game.sentRequests.length, requestsBefore);
  assert.deepEqual(JSON.parse(game.store['peahood-metrics']), { consent: 'declined' });
  assert.equal(game.state().save.worldId, undefined);
  assert.equal(JSON.parse(game.store['peahood-world']).worldId, undefined);
});

test('save keeps a valid world id and drops anything else', () => {
  const { parse } = loadSession();
  const id = '0f8fad5b-d9cb-469f-a165-70867728950e';
  assert.equal(parse(`{"seed":1,"acts":[],"worldId":"${id}"}`).worldId, id);
  for (const bad of ['"x"', '42', 'null', '"<b>"', `"${id.toUpperCase()}"`, `"${id} "`, `"${id}x"`, '{}'])
    assert.equal(parse(`{"seed":1,"acts":[],"worldId":${bad}}`).worldId, undefined, bad);
});

test('the session id is a UUIDv7 kept across a reload within 30 idle minutes', () => {
  const clock = { now: Date.UTC(2026, 0, 5, 12) };
  const first = startGame({ posthogKey: TEST_KEY, clock });
  first.grantConsent();
  playActs(first, 2);
  first.flushEvents();
  const sessionId = sentEvents(first)[0].properties.$session_id;
  assert.match(sessionId, UUID_V7);
  assert.equal(startedAtOf(sessionId), clock.now);
  assert.deepEqual(JSON.parse(first.store['peahood-metrics']).session, { id: sessionId, lastEventAt: clock.now });
  clock.now += 29 * MINUTE;
  const reloaded = startGame({ posthogKey: TEST_KEY, clock, store: { ...first.store } });
  reloaded.flushEvents();
  assert.ok(sentEvents(reloaded).every(e => e.properties.$session_id === sessionId));
  assert.equal(JSON.parse(reloaded.store['peahood-metrics']).session.lastEventAt, clock.now);
});

test('the session rotates after 30 idle minutes and after 24 hours', () => {
  const clock = { now: Date.UTC(2026, 0, 5, 12) };
  const game = startGame({ posthogKey: TEST_KEY, clock });
  game.grantConsent();
  const sessionOfNextDecision = () => {
    playActs(game, 1);
    game.flushEvents();
    return sentEvents(game).at(-1).properties.$session_id;
  };
  const first = sessionOfNextDecision();
  clock.now += 30 * MINUTE + 1;
  const second = sessionOfNextDecision();
  assert.notEqual(second, first);
  assert.match(second, UUID_V7);
  assert.equal(startedAtOf(second), clock.now);
  for (let i = 0; i < 24 * 4 - 1; i++) {
    clock.now += 15 * MINUTE;
    assert.equal(sessionOfNextDecision(), second);
  }
  clock.now += 15 * MINUTE;
  assert.notEqual(sessionOfNextDecision(), second);
});

test('a stored session that is invalid or stale is replaced', () => {
  const clock = { now: Date.UTC(2026, 0, 5, 12) };
  const playerId = '0f8fad5b-d9cb-469f-a165-70867728950e';
  const validId = '019b8e72-1c00-7abc-8def-0123456789ab';
  const bad = [
    { id: '0f8fad5b-d9cb-469f-a165-70867728950e', lastEventAt: clock.now },
    { id: validId, lastEventAt: 'soon' },
    { id: validId, lastEventAt: clock.now + MINUTE },
    { id: validId.toUpperCase(), lastEventAt: clock.now },
    'x',
  ];
  for (const session of bad) {
    const store = { 'peahood-metrics': JSON.stringify({ consent: 'granted', playerId, session }) };
    const game = startGame({ posthogKey: TEST_KEY, clock, store });
    game.flushEvents();
    const sessionId = sentEvents(game)[0].properties.$session_id;
    assert.match(sessionId, UUID_V7);
    assert.equal(startedAtOf(sessionId), clock.now, JSON.stringify(session));
  }
});

test('withdrawing removes the stored session and the next grant starts a new one', () => {
  const game = startGame({ posthogKey: TEST_KEY });
  game.grantConsent();
  const before = JSON.parse(game.store['peahood-metrics']).session.id;
  game.withdrawConsent();
  assert.deepEqual(JSON.parse(game.store['peahood-metrics']), { consent: 'declined' });
  playActs(game, 1);
  assert.deepEqual(JSON.parse(game.store['peahood-metrics']), { consent: 'declined' });
  game.grantConsent();
  assert.notEqual(JSON.parse(game.store['peahood-metrics']).session.id, before);
});

test('the page view has the url without query and hash and the traffic source', () => {
  const long = 'x'.repeat(150);
  const game = startGame({
    posthogKey: TEST_KEY,
    href: `https://example.github.io/peahood/index.html?utm_source=%20newsletter%20&utm_campaign=${long}&utm_medium=&secret=1#top`,
    referrer: 'https://www.reddit.com/r/gry/comments/abc?ref=share',
  });
  game.grantConsent();
  const [, pageview, opened] = sentEvents(game);
  assert.equal(pageview.event, '$pageview');
  assert.equal(pageview.properties.$current_url, 'https://example.github.io/peahood/index.html');
  assert.equal(pageview.properties.$host, 'example.github.io');
  assert.equal(pageview.properties.$pathname, '/peahood/index.html');
  assert.equal(pageview.properties.$referring_domain, 'www.reddit.com');
  assert.equal(pageview.properties.utm_source, 'newsletter');
  assert.equal(pageview.properties.utm_campaign, 'x'.repeat(100));
  assert.equal(pageview.properties.utm_medium, undefined);
  assert.equal(pageview.properties.$referrer, undefined);
  assert.ok(!JSON.stringify(pageview).includes('secret'));
  assert.ok(!JSON.stringify(pageview).includes('/r/gry'));
  assert.deepEqual(pageview.properties.$set_once, {
    $initial_referring_domain: 'www.reddit.com',
    $initial_utm_source: 'newsletter',
    $initial_utm_medium: null,
    $initial_utm_campaign: 'x'.repeat(100),
    $initial_utm_content: null,
    $initial_utm_term: null,
  });
  assert.equal(opened.event, 'game_opened');
  assert.equal(opened.properties.$referring_domain, 'www.reddit.com');
  assert.equal(opened.properties.utm_source, 'newsletter');
  assert.equal(opened.properties.$current_url, undefined);
});

test('no referrer or our own host counts as direct traffic', () => {
  for (const referrer of ['', 'https://example.github.io/peahood/', 'not a url']) {
    const game = startGame({ posthogKey: TEST_KEY, referrer });
    game.grantConsent();
    const [, pageview] = sentEvents(game);
    assert.equal(pageview.properties.$referring_domain, '$direct', referrer);
    assert.equal(pageview.properties.$set_once.$initial_referring_domain, '$direct');
  }
});

test('device type and viewport width are coarse', () => {
  const cases = [
    [{ width: 390, height: 844, coarse: true }, 'Mobile', 400],
    [{ width: 844, height: 390, coarse: true }, 'Mobile', 850],
    [{ width: 820, height: 1180, coarse: true }, 'Tablet', 800],
    [{ width: 1903, height: 950, coarse: false }, 'Desktop', 1900],
  ];
  for (const [viewport, deviceType, width] of cases) {
    const game = startGame({ posthogKey: TEST_KEY, viewport });
    game.grantConsent();
    const { properties } = sentEvents(game)[1];
    assert.equal(properties.$device_type, deviceType);
    assert.equal(properties.$viewport_width, width);
    for (const key of ['$screen_width', '$raw_user_agent', '$browser_language', '$timezone'])
      assert.equal(properties[key], undefined);
  }
});

test('uncaught errors become at most 5 exceptions with a short message and location', () => {
  const game = startGame({ posthogKey: TEST_KEY });
  const error = new TypeError('m'.repeat(300));
  game.listeners.error({
    error,
    message: 'ignored',
    filename: 'https://example.github.io/peahood/?utm_source=x#top',
    lineno: 12,
    colno: 34,
  });
  game.listeners.unhandledrejection({ reason: 'lost connection' });
  game.listeners.error({ error: null, message: 'Script error.', filename: '', lineno: 0, colno: 0 });
  game.listeners.unhandledrejection({
    reason: {
      get name() {
        throw new Error('hostile');
      },
    },
  });
  for (let i = 0; i < 5; i++) game.listeners.error({ error: new Error(`later ${i}`) });
  game.grantConsent();
  const exceptions = sentEvents(game).filter(e => e.event === '$exception');
  assert.equal(exceptions.length, 5);
  const [first, rejection, scriptError] = exceptions.map(e => e.properties);
  assert.equal(first.$exception_level, 'error');
  assert.match(first.$session_id, UUID_V7);
  assert.deepEqual(first.$exception_list, [
    {
      type: 'TypeError',
      value: 'm'.repeat(200),
      mechanism: { type: 'onerror', handled: false, synthetic: false },
      stacktrace: {
        type: 'raw',
        frames: [
          {
            platform: 'web:javascript',
            filename: 'https://example.github.io/peahood/',
            lineno: 12,
            colno: 34,
            in_app: true,
          },
        ],
      },
    },
  ]);
  assert.deepEqual(rejection.$exception_list, [
    {
      type: 'Error',
      value: 'lost connection',
      mechanism: { type: 'onunhandledrejection', handled: false, synthetic: false },
    },
  ]);
  assert.equal(scriptError.$exception_list[0].value, 'Script error.');
  assert.equal(scriptError.$exception_list[0].stacktrace, undefined);
  assert.ok(!JSON.stringify(exceptions).includes('later 4'));
});

test('think time counts only visible time since the decision became possible', () => {
  const clock = { now: Date.UTC(2026, 0, 5, 12) };
  const game = startGame({ posthogKey: TEST_KEY, clock });
  game.grantConsent();
  clock.now += 4000;
  playActs(game, 1);
  clock.now += 1000;
  game.document.visibilityState = 'hidden';
  game.trackVisibilityChange();
  clock.now += 60 * MINUTE;
  game.document.visibilityState = 'visible';
  game.trackVisibilityChange();
  clock.now += 2500;
  playActs(game, 1);
  game.flushEvents();
  const decisions = sentEvents(game).filter(e => e.event === 'decision_made');
  assert.deepEqual(
    decisions.map(e => e.properties.think_ms),
    [4000, 3500],
  );
});

test('new properties are neither stored nor sent before consent or after a refusal', () => {
  const game = startGame({ posthogKey: TEST_KEY, href: 'https://example.github.io/peahood/?utm_source=x' });
  playActs(game, 3);
  game.listeners.error({ error: new Error('boom'), filename: 'https://example.github.io/peahood/', lineno: 1 });
  game.document.visibilityState = 'hidden';
  game.trackVisibilityChange();
  game.flushEvents();
  assert.deepEqual(game.sentRequests, []);
  assert.deepEqual(Object.keys(game.store), ['peahood-world']);
  game.declineConsent();
  playActs(game, 3);
  game.listeners.error({ error: new Error('boom') });
  game.trackVisibilityChange();
  game.flushEvents();
  assert.equal(game.sentRequests.length, 1);
  assert.deepEqual(game.sentRequests[0].body.batch[0].properties, {
    $process_person_profile: false,
    $geoip_disable: true,
  });
  assert.deepEqual(JSON.parse(game.store['peahood-metrics']), { consent: 'declined' });
});

test('error listeners are not registered while the project key is empty', () => {
  assert.deepEqual(loadSession({}).listeners, {});
});
