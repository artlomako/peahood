const KEY = 'peahood-world';
let S,
  w,
  crowd,
  alone,
  last,
  log,
  today,
  cands,
  fast = false;
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
  } catch {}
};
const OKACT = /^(-1|0|1|a[0-2]|h\d{1,2}|m[0-2]|s|w)$/;
const parse = t => {
  try {
    const s = JSON.parse(t);
    if (
      !s ||
      !Number.isInteger(s.seed) ||
      !Array.isArray(s.acts) ||
      s.acts.length > 20000 ||
      !s.acts.every(a => (typeof a === 'number' || typeof a === 'string') && OKACT.test(a))
    )
      return null;
    const o = { seed: s.seed, acts: s.acts };
    for (const k of ['v2From', 'v3From']) if (Number.isInteger(s[k])) o[k] = s[k];
    if (typeof s.worldId === 'string' && UUID_PATTERN.test(s.worldId)) o.worldId = s.worldId;
    return o;
  } catch {
    return null;
  }
};
const load = () => {
  try {
    return parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
};
const begin = s => {
  S = s;
  syncWorldId(S);
  w = new World(S.seed);
  crowd = new Crowd(w, S.seed);
  alone = false;
  last = null;
  log = [];
  today = null;
  cands = w.candidates();
  const a = S.acts;
  if (S.v2From == null) S.v2From = a.length;
  if (S.v3From == null) S.v3From = a.length;
  S.acts = [];
  fast = true;
  a.forEach(act);
  fast = false;
  scene();
  show();
  save();
  restartThinkTime();
};
const act = a => {
  today = null;
  if (typeof a === 'string' && a[0] === 'a') {
    if (!cands || !cands[a[1]]) return;
    w.adopt(cands[a[1]]);
    cands = null;
    log.unshift({
      d: w.day,
      n: w.alive.length,
      e: [view({ t: `Od dziś śledzisz rodzinę ${gen(w.hero)}.`, g: w.hero })],
    });
  } else if (a === 's') {
    alone = !alone;
    last = null;
  } else if (typeof a === 'string' && a[0] === 'h') {
    const g = w.heirs && w.heirs[a.slice(1)];
    if (!g) return;
    w.follow(g);
    log[0].e.push(view({ t: `Od teraz śledzisz los ${gen(g)}.`, g }));
  } else if (cands || w.heirs || !w.alive.length) return;
  else if (a === 'w') {
    const n0 = w.alive.length,
      d0 = w.day,
      all = [];
    for (let i = 0; i < 7 && w.alive.length && (i === 0 || w.hero); i++)
      day(null, true).forEach(e => {
        if (!e.warn && !e.quiet) all.push({ ...e, day: w.day });
      });
    today = [
      {
        t:
          `Nie było cię ${dni(w.day - d0)}. Żyje ${groszki(w.alive.length)}, ${w.alive.length < n0 ? `o ${n0 - w.alive.length} mniej` : w.alive.length > n0 ? `o ${w.alive.length - n0} więcej` : 'tyle samo'}. ` +
          (all.length ? 'Oto co się wydarzyło:' : 'Poza tym nic się nie wydarzyło.'),
      },
      ...all,
    ];
  } else if (typeof a === 'string' && a[0] === 'm') {
    if (!w.matter || !w.options()[a[1]]) return;
    today = day(+a[1]);
  } else if (w.matter) return;
  else today = day(a);
  S.acts.push(a);
  if (!fast) {
    save();
    visit();
    scene();
    show();
    news(a === 'w');
    track('decision_made', {
      seed: S.seed,
      act: String(a),
      index: S.acts.length - 1,
      day: w.day,
      alive: w.alive.length,
      hero: !!(w.hero && !w.hero.dead),
      think_ms: takeThinkTimeMs(),
    });
  }
};
const day = (mine, away) => {
  w.choose = !away;
  w.v2 = S.acts.length >= S.v2From;
  w.v3 = S.acts.length >= S.v3From;
  const m = w.matter,
    p = alone && !away ? null : m ? crowd.decide(mine) : crowd.poll(mine),
    v = p ? p.vote : mine,
    said = m ? w.settle(v) : '',
    r = w.step(m ? 0 : v);
  last = p && !away ? p : null;
  if (said) r.decision = (p ? (p.mine === v ? 'Większość myślała jak ty. ' : '') : '') + said;
  if (p && !m) {
    r.crowd = true;
    r.mine = mine;
  }
  let e = w.tell(r);
  e = e.map(view);
  log.unshift({ d: w.day, n: w.alive.length, e: e.filter(x => !x.warn), nat: r.nature });
  if (!w.hero && !w.heirs && w.alive.length) cands = w.candidates();
  return e;
};
const small = g => ({ n: g.n, f: g.f, a: g.a, b: g.b });
const view = e => ({
  t: e.t,
  spread: e.spread ? gen(e.g) : null,
  big: e.big,
  push: e.push,
  warn: e.warn,
  quiet: e.quiet,
  tech: e.tech,
  v: e.g ? look(e.g) : null,
  why: e.gene != null ? { i: e.gene, m: small(e.g.m), c: small(e.g), p: small(e.g.p) } : null,
});
