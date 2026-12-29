import { loadRules } from '../tests/support.mjs';

const { World, Crowd, TK } = loadRules();
const worlds = +process.argv[2] || 60;
const days = +process.argv[3] || 200;
const stats = {};
const invented = {};
const add = (name, value) => (stats[name] ??= []).push(value);
const avg = a => a.reduce((s, x) => s + x, 0) / a.length;
const median = a => [...a].sort((x, y) => x - y)[a.length >> 1];
let survived = 0;

for (let seed = 1; seed <= worlds; seed++) {
  const w = new World(seed);
  const crowd = new Crowd(w, seed);
  w.v2 = w.v3 = true;
  const n = { births: 0, deaths: 0, saved: 0, pairs: 0, splits: 0, matters: 0, famine: 0, hunger: 0 };
  let i = 0;
  for (; i < days && w.alive.length; i++) {
    const matter = w.matter;
    if (matter) {
      n.matters++;
      w.settle(crowd.decide(null).vote);
    }
    const r = w.step(matter ? 0 : crowd.poll(null).vote);
    n.births += r.born.length;
    n.deaths += r.died.length;
    n.saved += r.saved.length;
    n.pairs += r.pairs.length;
    n.splits += r.splits.length;
    n.famine += (w.short[0] > 0) + (w.short[1] > 0);
    n.hunger += r.died.filter(g => g.cause === 'hunger').length;
    for (const { k } of r.ideas) (invented[k] ??= {})[seed] ??= w.day;
  }
  if (w.alive.length) survived++;
  add('population at the end', w.alive.length);
  add('births per day', n.births / i);
  add('deaths per day', n.deaths / i);
  add('deaths from hunger, %', (100 * n.hunger) / Math.max(1, n.deaths));
  add('famine days per land, %', (50 * n.famine) / i);
  add('days with a matter, %', (100 * n.matters) / i);
  add('rescued per day', n.saved / i);
  add('new couples per day', n.pairs / i);
  add('splits per day', n.splits / i);
}

console.log(`${survived} of ${worlds} worlds alive after ${days} days\n`);
for (const [name, a] of Object.entries(stats))
  console.log(
    name.padEnd(26),
    avg(a).toFixed(2).padStart(8),
    `  from ${Math.min(...a).toFixed(1)} to ${Math.max(...a).toFixed(1)}`,
  );
console.log('\nInvention: worlds, median day');
for (const k of TK) {
  const d = Object.values(invented[k] ?? {});
  console.log(k.padEnd(10), String(d.length).padStart(4), d.length ? median(d) : '-');
}
