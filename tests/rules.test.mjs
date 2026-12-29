import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SCENARIOS, fingerprint, goldenRun, loadRules, loadSession, play } from './support.mjs';

const golden = JSON.parse(readFileSync(new URL('golden.json', import.meta.url), 'utf8'));

test('old saves replay exactly the same world', () => {
  assert.deepEqual(
    SCENARIOS.map(goldenRun),
    golden,
    'Rules changed for existing saves. See docs/architecture.md, "Save compatibility".',
  );
});

test('loading a save gives the same world as live play', () => {
  const live = play({ seed: 5, acts: [], v2From: 0, v3From: 0 }, 150);
  const again = loadSession();
  again.begin(again.parse(live.store['peahood-world']));
  assert.equal(fingerprint(again.state().world), fingerprint(live.state().world));
  assert.deepEqual(again.state().save, live.state().save);
  assert.deepEqual(again.state().log, live.state().log);
});

test('save accepts only known decisions', () => {
  const { parse } = loadSession();
  assert.ok(parse('{"seed":1,"acts":[-1,0,1,"a0","h11","m2","s","w"]}'));
  for (const bad of [
    '',
    '{}',
    '{"seed":1}',
    '{"seed":1.5,"acts":[]}',
    '{"seed":1,"acts":["<b>"]}',
    '{"seed":1,"acts":["a3"]}',
  ])
    assert.equal(parse(bad), null, bad);
});

test('couples are mutual and never close kin, and texts are complete', () => {
  const { World, Crowd, MATTERS } = loadRules();
  for (let seed = 1; seed <= 25; seed++) {
    const w = new World(seed);
    const crowd = new Crowd(w, seed);
    w.v2 = w.v3 = true;
    w.adopt(w.candidates()[0]);
    for (let i = 0; i < 120 && w.alive.length; i++) {
      const m = w.matter;
      const texts = [];
      let decision = '';
      if (m) {
        texts.push(MATTERS[m.key].ask(w, m), ...w.options().flat());
        decision = w.settle(crowd.decide(null).vote);
      }
      const r = w.step(m ? 0 : crowd.poll(null).vote);
      if (decision) r.decision = decision;
      texts.push(...w.tell(r).map(e => e.t));
      for (const t of texts)
        assert.doesNotMatch(t, /undefined|NaN|null|\bfalse|  /, `seed ${seed}, day ${w.day}: ${t}`);
      for (const g of w.alive)
        if (g.love) {
          assert.equal(g.love.love, g);
          assert.ok(!g.love.dead && !w.close(g, g.love));
        }
      if (!w.hero && w.alive.length) w.adopt(w.candidates()[0]);
    }
  }
});
