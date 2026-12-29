import { loadRules } from '../tests/support.mjs';

const { World, Crowd, MATTERS } = loadRules();
const seed = +process.argv[2] || 1;
const days = +process.argv[3] || 60;
const w = new World(seed);
const crowd = new Crowd(w, seed);
w.v2 = w.v3 = true;
w.adopt(w.candidates()[0]);

for (let i = 0; i < days && w.alive.length; i++) {
  const m = w.matter;
  let decision = '';
  if (m) {
    const options = w
      .options()
      .map(o => o[0])
      .join(' / ');
    console.log(`${w.day}  ? ${MATTERS[m.key].ask(w, m)} [${options}]`);
    decision = w.settle(crowd.decide(null).vote);
  }
  const r = w.step(m ? 0 : crowd.poll(w.hero ? (w.hero.desert ? 1 : -1) : 0).vote);
  if (decision) r.decision = decision;
  for (const e of w.tell(r)) console.log(`${w.day}  ${e.quiet ? '.' : '#'} ${e.t}`);
  if (!w.hero && w.alive.length) w.adopt(w.candidates()[0]);
}
