import { createHash } from 'node:crypto';
import { POSTHOG_KEY_SLOT, RULES, join, read } from '../scripts/sources.mjs';

export const loadRules = () =>
  new Function(`${join(RULES)}; return { World, Crowd, MATTERS, TECH, TK, GENES, ADULT, EDGE, has, look };`)();

const withPosthogKey = (code, posthogKey) => {
  if (code.split(POSTHOG_KEY_SLOT).length !== 2) throw new Error(`metrics.js must contain ${POSTHOG_KEY_SLOT} once`);
  return code.replace(POSTHOG_KEY_SLOT, () => `const POSTHOG_KEY = ${JSON.stringify(posthogKey)};`);
};

export const loadSession = ({
  posthogKey = '',
  store = {},
  clock = null,
  href = 'https://example.github.io/peahood/',
  referrer = '',
  viewport = { width: 390, height: 844, coarse: true },
} = {}) => {
  const sentRequests = [];
  const listeners = {};
  const fetch = (url, init) => {
    sentRequests.push({ url, init, body: JSON.parse(init.body) });
    return Promise.resolve();
  };
  const document = { referrer, visibilityState: 'visible' };
  const SystemDate = Date;
  const page = {
    fetch,
    document,
    location: new URL(href),
    matchMedia: query => ({ matches: query === '(pointer: coarse)' && viewport.coarse }),
    innerWidth: viewport.width,
    innerHeight: viewport.height,
    addEventListener: (type, listener) => {
      listeners[type] = listener;
    },
    Date: clock
      ? class extends SystemDate {
          constructor(...args) {
            super(...(args.length ? args : [clock.now]));
          }
          static now() {
            return clock.now;
          }
        }
      : SystemDate,
  };
  const metrics = withPosthogKey(read('src/ui/metrics.js'), posthogKey);
  const game = new Function(
    'store',
    'page',
    `
    const { fetch, document, location, matchMedia, innerWidth, innerHeight, addEventListener, Date } = page;
    const localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v) } };
    const setTimeout = () => 1;
    const scene = () => {}, show = () => {}, news = () => {}, visit = () => {};
    ${join(RULES)}
    ${metrics}
    ${read('src/ui/session.js')}
    return { begin, act, parse, store, track, trackPageOpened, trackVisibilityChange, grantConsent, declineConsent,
      withdrawConsent, flushEvents, state: () => ({ save: S, world: w, log, cands, alone, consent, playerId }) };
  `,
  )(store, page);
  return { ...game, sentRequests, listeners, document };
};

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
