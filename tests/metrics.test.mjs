import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSession, nextAct } from './support.mjs';

const TEST_KEY = 'phc_test';
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const startGame = (options, save = { seed: 3, acts: [], v2From: 0, v3From: 0 }) => {
  const game = loadSession(options);
  game.begin(structuredClone(save));
  game.track('game_opened', { seed: game.state().save.seed, acts: game.state().save.acts.length });
  return game;
};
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
  assert.deepEqual(JSON.parse(game.store['peahood-metrics']), { consent: 'granted', playerId });
  assert.equal(JSON.parse(game.store['peahood-world']).worldId, save.worldId);
  const sent = sentEvents(game);
  assert.deepEqual(
    sent.map(e => e.event),
    ['consent_granted', 'game_opened', 'decision_made', 'decision_made', 'decision_made'],
  );
  for (const e of sent) {
    assert.equal(e.properties.distinct_id, playerId);
    assert.equal(e.properties.$geoip_disable, true);
    assert.ok(!Number.isNaN(Date.parse(e.timestamp)));
  }
  assert.deepEqual(sent[1].properties, {
    distinct_id: playerId,
    world_id: save.worldId,
    seed: 3,
    acts: 0,
    $geoip_disable: true,
  });
  const decision = sent[4].properties;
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
    '$geoip_disable',
  ]);
  playActs(game, 2);
  game.flushEvents();
  assert.equal(sentEvents(game).length, 7);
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
