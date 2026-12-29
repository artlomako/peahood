import { createHash } from 'node:crypto';
import { RULES, join, read } from '../scripts/sources.mjs';

export const loadRules = () =>
  new Function(`${join(RULES)}; return { World, Crowd, MATTERS, TECH, TK, GENES, ADULT, EDGE, has, look };`)();

export const loadSession = () =>
  new Function(`
    const store = {}, localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v) } };
    const scene = () => {}, show = () => {}, news = () => {}, visit = () => {};
    ${join(RULES)}
    ${read('src/ui/session.js')}
    return { begin, act, parse, store, state: () => ({ save: S, world: w, log, cands, alone }) };
  `)();

export const nextAct = ({ world: w, cands }, i) => {
  if (cands) return `a${i % cands.length}`;
  if (w.heirs) return `h${i % w.heirs.length}`;
  if (i % 29 === 20) return 's';
  if (i % 41 === 40) return 'w';
  if (w.matter) return `m${i % w.options().length}`;
  return (i % 3) - 1;
};

export const play = (save, steps) => {
  const game = loadSession();
  game.begin(structuredClone(save));
  for (let i = 0; i < steps && game.state().world.alive.length; i++) game.act(nextAct(game.state(), i));
  return game;
};

export const fingerprint = w => {
  const people = w.alive.map(g => [g.id, g.n, g.f, g.a, g.b, g.desert, g.born, g.love && g.love.id, [...g.know]]);
  const state = [w.day, w.clock, w.water, w.food, w.short, w.built, w.matter, w.hero && w.hero.id, people];
  return createHash('sha256').update(JSON.stringify(state)).digest('hex').slice(0, 16);
};

export const SCENARIOS = [1, 7, 42, 2024].flatMap(seed => [
  { seed, v2From: 60, v3From: 90 },
  { seed, v2From: 0, v3From: 60 },
  { seed, v2From: 0, v3From: 0 },
]);
export const STEPS = 160;
export const goldenRun = ({ seed, v2From, v3From }) => {
  const { world, save } = play({ seed, acts: [], v2From, v3From }, STEPS).state();
  return {
    seed,
    v2From,
    v3From,
    acts: save.acts.length,
    day: world.day,
    alive: world.alive.length,
    hash: fingerprint(world),
  };
};
