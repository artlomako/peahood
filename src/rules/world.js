const GENES = [
  { d: 'żółty', r: 'zielony', one: 'zielony Groszek' },
  { d: 'gładka skóra', r: 'pomarszczona skóra', one: 'pomarszczony Groszek' },
  { d: 'długie czułki', r: 'krótkie czułki', one: 'Groszek z krótkimi czułkami' },
  { d: 'długie nogi', r: 'krótkie nogi', one: 'krótkonogi Groszek' },
  { d: 'duże oczy', r: 'małe oczy', one: 'drobnooki Groszek' },
];
const [COLOR, SKIN, ANT, LEGS, EYES] = [0, 1, 2, 3, 4];
const EDGE = 4,
  BIRTH = 0.44,
  HUNGER = 0.12,
  GROW = 75,
  ADULT = 5,
  OLD = 25,
  CAP = 200,
  DISASTER = 0.12;
const EVERY = [
  '',
  'każdy',
  'co drugi',
  'co trzeci',
  'co czwarty',
  'co piąty',
  'co szósty',
  'co siódmy',
  'co ósmy',
  'co dziewiąty',
  'co dziesiąty',
];
const look = g => g.a & g.b,
  has = (g, i) => (look(g) >> i) & 1;
const plural = (n, a, b, c) => (n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c);
const dni = n => n + ' ' + plural(n, 'dzień', 'dni', 'dni'),
  groszki = n => n + ' ' + plural(n, 'Groszek', 'Groszki', 'Groszków');
const KIDS = [
  '',
  'jedno dziecko',
  'dwoje dzieci',
  'troje dzieci',
  'czworo dzieci',
  'pięcioro dzieci',
  'sześcioro dzieci',
];
const kids_ = n => KIDS[n] || n + ' dzieci';
const heirs = (g, age) => {
  const n = g.kids.length,
    live = g.kids.filter(k => !k.dead).length,
    f = g.f;
  return live
    ? ` ${f ? 'Zostawiła' : 'Zostawił'} ${kids_(live)}.`
    : n
      ? ` ${f ? 'Jej' : 'Jego'} ${n === 1 ? 'jedyne dziecko już nie żyje' : 'dzieci już nie żyją'}.`
      : age >= ADULT
        ? ` Nie ${f ? 'miała' : 'miał'} dzieci.`
        : '';
};
const LEGCOST = 0.05;
const TRAITS = [
  [
    'Żółty kolor',
    'ukrywa na pustyni, ale rzuca się w oczy na łące.',
    'Zielony kolor',
    'ukrywa na łące, ale rzuca się w oczy na pustyni.',
  ],
  [
    'Gładka skóra',
    'dobrze znosi powódź, ale źle suszę.',
    'Pomarszczona skóra',
    'dobrze znosi suszę, ale źle powódź i zarazę.',
  ],
  [
    'Długie czułki',
    'wcześnie wyczuwają drapieżnika, ale łatwo marzną.',
    'Krótkie czułki',
    'nie boją się mrozu, ale słabo wyczuwają drapieżnika.',
  ],
  [
    'Długie nogi',
    'pomagają uciec drapieżnikowi, ale w suszy szybciej brakuje im sił.',
    'Krótkie nogi',
    'oszczędzają siły w suszy, ale trudniej na nich uciec drapieżnikowi.',
  ],
  [
    'Duże oczy',
    'dobrze widzą w ciemną noc, ale na pustyni szkodzi im burza piaskowa.',
    'Małe oczy',
    'są odporne na burzę piaskową, ale w ciemną noc łatwo z nimi zabłądzić.',
  ],
];
const trait = (g, i) => {
  const k = has(g, i) ? 2 : 0;
  return `<b>${TRAITS[i][k]}</b> ${TRAITS[i][k + 1]}`;
};
const why_ = (g, age) => {
  const f = g.f,
    go = f ? 'ją' : 'go',
    m = `${f ? 'Miała' : 'Miał'} ${dni(age)}.`;
  return g.cause === 'age'
    ? `${f ? 'Dożyła' : 'Dożył'} sędziwego wieku: ${dni(age)}.`
    : {
        drought: `Nie ${f ? 'przeżyła' : 'przeżył'} suszy.`,
        flood: `Nie ${f ? 'przeżyła' : 'przeżył'} powodzi.`,
        plague: `Zabrała ${go} zaraza.`,
        frost: `Zabrał ${go} mróz.`,
        sand: `Zabrała ${go} burza piaskowa.`,
        dark: `Nie ${f ? 'wróciła' : 'wrócił'} z ciemnej nocy.`,
        hunt: `Nie ${f ? 'uciekła' : 'uciekł'} przed drapieżnikiem.`,
        color: `Wypatrzył ${go} drapieżnik, bo ${has(g, COLOR) ? 'zielony' : 'żółty'} kolor rzuca się w oczy na ${g.desert ? 'pustyni' : 'łące'}.`,
        ill: `Zmogła ${go} choroba.`,
        hunger: `Zabrał ${go} głód.`,
        trip: `Nie ${f ? 'wróciła' : 'wrócił'} z wyprawy po jedzenie.`,
      }[g.cause] +
        ' ' +
        m;
};
const every = (k, n) => {
  if (!n) return '';
  if (!k) return 'nikt';
  const q = Math.max(1, Math.round(n / k));
  return q <= 10 ? EVERY[q] : 'prawie nikt';
};
const gen = g => {
  const n = g.n,
    s = n.slice(0, -1);
  if (g.f)
    return n === 'Sylwia'
      ? 'Sylwii'
      : n === 'Wiktoria'
        ? 'Wiktorii'
        : n.endsWith('ia')
          ? s
          : s + (/(ka|ga|la)$/.test(n) ? 'i' : 'y');
  return n === 'Cezary'
    ? 'Cezarego'
    : n === 'Heniek'
      ? 'Heńka'
      : n === 'Maciek'
        ? 'Maćka'
        : n.endsWith('ek')
          ? n.slice(0, -2) + 'ka'
          : n.endsWith('ś')
            ? s + 'sia'
            : n + 'a';
};
const plenty = (desert, w) => {
  const x = desert ? w : -w;
  return x >= 3 ? 0.75 : 1 + x * 0.14;
};
const blow = (g, s) => {
  const home = s < 0 ? g.desert : 1 - g.desert,
    weak = has(g, SKIN) === (s < 0 ? 0 : 1);
  return home ? (weak ? 0.4 : 0.07) : weak ? 0.11 : 0.02;
};
const toll = r => {
  const k = r.died.length;
  return k / r.before >= DISASTER
    ? ` Odszedł ${every(k, r.before)} Groszek.`
    : ` ${plural(k, 'Odszedł', 'Odeszły', 'Odeszło')} ${groszki(k)}.`;
};
const rngOf = a => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

class World {
  constructor(seed) {
    this.rnd = rngOf(seed);
    this.day = 0;
    this.water = 0;
    this.ids = 0;
    this.alive = [];
    this.hero = null;
    this.heirs = null;
    this.choose = false;
    this.legs = true;
    this.min = 1e9;
    this.told = 1e9;
    this.back = 1;
    this.clock = 0;
    this.built = [{}, {}];
    this.seen = [{}, {}];
    this.food = [400, 400];
    this.short = [0, 0];
    this.hungry = [0, 0];
    this.today = [];
    for (let i = 0; i < 200; i++) {
      const set = () => GENES.reduce((s, _, j) => s | ((this.rnd() < 0.45) << j), 0);
      this.alive.push(this.make(this.rnd() < 0.5, set(), set(), null, null, -Math.floor(this.rnd() * OLD), i & 1));
    }
    for (let i = 0; i < 40; i++) this.step(0, true);
    this.day = 0;
    this.water = 0;
    this.min = this.alive.length;
    this.told = this.min * 0.85;
    this.start = this.alive.length;
  }
  make(f, a, b, m, p, born, desert) {
    const g = { id: ++this.ids, f, a, b, m, p, born, desert, kids: [], n: this.name(f, m, p) };
    this.born(g, m, p);
    return g;
  }
  name(f, m, p) {
    const pool = f ? FEM : MAL,
      near = new Set();
    for (const x of [m, p])
      if (x) {
        near.add(x.n);
        x.kids.forEach(k => near.add(k.n));
      }
    const used = new Set([...this.alive, ...this.today].map(g => g.n));
    let free = pool.filter(n => !used.has(n) && !near.has(n));
    if (!free.length) free = pool.filter(n => !near.has(n));
    return free[Math.floor(this.rnd() * free.length)];
  }
  age(g) {
    return this.day - g.born - (g.shift || 0);
  }
  gamete(g) {
    let s = 0;
    for (let i = 0; i < 5; i++) {
      let v = ((this.rnd() < 0.5 ? g.a : g.b) >> i) & 1;
      if (this.rnd() < 0.001) v ^= 1;
      s |= v << i;
    }
    return s;
  }

  step(vote, warm) {
    const R = this.rnd;
    this.day++;
    this.clock++;
    this.today = [];
    if (warm) (this.alive.forEach(g => g.born--), this.day--);
    const r = { vote, nature: 0, strike: 0, byNature: false, inc: '', born: [], died: [], before: this.alive.length };
    if (!warm) {
      this.water += vote;
      if (Math.abs(this.water) < EDGE && R() < 0.22) {
        r.nature = R() < 0.5 ? -1 : 1;
        this.water += r.nature;
        r.byNature = Math.abs(this.water) >= EDGE;
      }
      if (Math.abs(this.water) >= EDGE) {
        r.strike = Math.sign(this.water);
        this.water = 0;
      }
    }
    const w = this.water;
    const crowd = Math.max(0, this.alive.length - 175) * 0.0025;
    if (!r.strike && R() < 0.11 + crowd) {
      const plague = Math.max(0.2, 1 + w * 0.45) + crowd * 45;
      let x = R() * (plague + 4);
      r.inc = x < plague ? 'plague' : ['frost', 'sand', 'dark', 'hunt'][Math.min(3, Math.floor(x - plague))];
    }
    this.eat(r);
    const cnt = {};
    let top = 0;
    for (const g of this.alive) {
      const l = look(g);
      cnt[l] = (cnt[l] || 0) + 1;
      if (cnt[l] > (cnt[top] || 0)) top = l;
    }
    r.prev = this.alive;
    for (const g of this.alive) g.was = g.desert;
    const live = [];
    for (const g of this.alive) {
      g.cause = this.fate(g, r, top, R());
      (g.cause ? r.died : live).push(g);
    }
    this.rescue(r);
    for (const s of r.saved) live.push(s.g);
    r.died.forEach(g => {
      g.dead = true;
      g.end = this.age(g);
      this.lives = (this.lives || 0) + 1;
      this.lived = (this.lived || 0) + this.age(g);
    });
    this.mingle(live, r);
    for (const desert of [0, 1]) {
      const here = live.filter(g => g.desert === desert);
      const c = (this.thrift(desert) ? 0.4 : 1) * BIRTH * (0.2 + 0.8 * Math.min(1, this.stock(desert) / 2.5));
      for (const m of here) {
        const p = m.love;
        if (!m.f || !p || p.dead || p.desert !== desert || this.age(m) >= 36 || R() >= c) continue;
        const k = this.make(R() < 0.5, this.gamete(m), this.gamete(p), m, p, this.day, desert);
        k.fam = m.fam || p.fam;
        m.kids.push(k);
        p.kids.push(k);
        r.born.push(k);
        this.today.push(k);
      }
    }
    this.wander(live, r);
    this.alive = live.concat(r.born);
    if (warm) r.ideas = r.done = r.gone = r.brought = [];
    else {
      this.invent(r);
      this.pose();
    }
    this.party = 0;
    this.trip = null;
    return r;
  }
  longer(g) {
    const d = Math.round(this.age(g) - this.lived / this.lives);
    return d >= 5 ? ` To o ${dni(d)} dłużej niż przeciętny Groszek.` : '';
  }
  dangers(g, r, top) {
    const wr = has(g, SKIN),
      sa = has(g, ANT),
      sl = has(g, LEGS),
      se = has(g, EYES);
    let d = look(g) ^ top,
      n = 0;
    while (d) ((n += d & 1), (d >>= 1));
    const inc = {
      plague: (wr ? 0.06 : 0) + (n <= 1 ? 0.3 : 0.03),
      frost: 0.02 + (sa ? 0 : 0.15),
      sand: g.desert ? 0.02 + (se ? 0 : 0.22) : 0,
      dark: se ? 0.12 : 0.01,
      hunt: 0.02 + (sa ? 0.1 : 0) + (sl ? 0.08 : 0),
    };
    const F = c => this.factor(g.desert, c);
    return [
      [r.strike < 0 ? 'drought' : 'flood', r.strike ? this.hurt(g, r.strike) : 0],
      [r.inc, r.inc ? inc[r.inc] * F(r.inc) : 0],
      ['hunger', this.short[g.desert] * HUNGER * this.last_(g)],
      ['age', 0.02 * Math.max(0, this.age(g) - OLD)],
      ['color', has(g, COLOR) === (g.desert ? 0 : 1) ? 0 : 0.006],
      ['ill', 0.006 * F('ill')],
      ['trip', this.trip && this.trip.has(g) ? 0.1 : 0],
    ];
  }
  hurt(g, s) {
    return (blow(g, s) + (s < 0 && !has(g, LEGS) ? LEGCOST : 0)) * this.factor(g.desert, s < 0 ? 'drought' : 'flood');
  }
  threats(g) {
    const cnt = {};
    let top = 0;
    for (const x of this.alive) {
      const l = look(x);
      cnt[l] = (cnt[l] || 0) + 1;
      if (cnt[l] > (cnt[top] || 0)) top = l;
    }
    const was = this.legs;
    this.legs = true;
    const out = [
      ['susza', 'suszę', { strike: -1 }],
      ['powódź', 'powódź', { strike: 1 }],
      ['zaraza', 'zarazę', { inc: 'plague' }],
      ['mróz', 'mróz', { inc: 'frost' }],
      ['burza piaskowa', 'burzę piaskową', { inc: 'sand' }],
      ['ciemna noc', 'ciemną noc', { inc: 'dark' }],
      ['drapieżnik', 'drapieżnika', { inc: 'hunt' }],
    ].map(([n, acc, o]) => ({ n, acc, p: this.dangers(g, { strike: 0, inc: '', ...o }, top)[o.strike ? 0 : 1][1] }));
    this.legs = was;
    return out.sort((a, b) => b.p - a.p);
  }
  last_(g) {
    const kid = this.age(g) < ADULT,
      p = this.first_ && this.first_[g.desert];
    return p && p.till > this.clock
      ? p.who === 0
        ? kid
          ? 0.2
          : 1.5
        : p.who === 1
          ? kid
            ? 2.4
            : 0.6
          : 1
      : kid || this.age(g) > OLD
        ? 1.5
        : 1;
  }
  fate(g, r, top, u) {
    for (const [k, p] of this.dangers(g, r, top)) {
      if (u < p) return k;
      u -= p;
    }
    return null;
  }

  candidates() {
    let c = this.alive.filter(g => this.age(g) >= ADULT && this.age(g) <= 9);
    if (c.length < 3) c = this.alive.filter(g => this.age(g) >= ADULT);
    const out = [];
    while (out.length < 3 && c.length) {
      const g = c.splice(Math.floor(this.rnd() * c.length), 1)[0];
      if (!out.some(o => look(o) === look(g)) || c.length < 3) out.push(g);
    }
    const other =
      out.length === 3 && out.every(g => g.desert === out[0].desert) && c.find(g => g.desert !== out[0].desert);
    if (other) out[2] = other;
    return out.length ? out : this.alive.slice(0, 3);
  }
  adopt(g) {
    const mark = x => {
      if (!x.fam) {
        x.fam = true;
        x.kids.forEach(mark);
      }
    };
    this.roots = [g];
    this.since = this.day;
    this.spread = 0;
    this.alive.forEach(x => (x.fam = false));
    r0(g);
    mark(g);
    this.hero = g;
    this.oldTold = false;
    function r0(x) {
      x.fam = false;
      x.kids.forEach(r0);
    }
  }
  kin(g) {
    const uniq = a => [...new Set(a)].filter(x => x && x !== g).sort((a, b) => !!a.dead - !!b.dead || a.born - b.born);
    return {
      parents: [g.m, g.p].filter(Boolean),
      siblings: uniq([...(g.m ? g.m.kids : []), ...(g.p ? g.p.kids : [])]),
      kids: uniq(g.kids),
      grand: uniq(g.kids.flatMap(k => k.kids)),
    };
  }
  share() {
    const root = this.roots[0],
      seen = new Set(),
      todo = [root];
    let live = 0;
    while (todo.length)
      for (const k of todo.pop().kids)
        if (!seen.has(k)) {
          seen.add(k);
          todo.push(k);
          if (!k.dead) live++;
        }
    return live / this.alive.length;
  }
  tellSpread(add) {
    if (this.spread >= 1 || !this.roots || !this.alive.length) return;
    const now = this.share(),
      step = [1, 0.75, 0.5, 0.25, 0.1].find(p => now >= p);
    if (!step || step <= this.spread) return;
    this.spread = step;
    const root = this.roots[0],
      who = gen(root);
    add(
      {
        0.1: `Już co dziesiąty Groszek na świecie to potomek ${who}.`,
        0.25: `Już co czwarty Groszek na świecie to potomek ${who}.`,
        0.5: `Już co drugi Groszek na świecie to potomek ${who}!`,
        0.75: `Już trzy czwarte Groszków na świecie to potomkowie ${who}!`,
        1: `Od dziś każdy żyjący Groszek pochodzi od ${who}. Cały świat to jedna rodzina!`,
      }[step],
      { g: root, push: 1, spread: step },
    );
  }
  role(h, g) {
    if (g === h) return '';
    const k = this.kin(h),
      par = k.parents,
      up = a => a.flatMap(p => [p.m, p.p]).filter(Boolean),
      gp = up(par),
      of = (x, a) => a.includes(x.m) || a.includes(x.p);
    const sis = k.siblings.filter(x => x.f),
      bro = k.siblings.filter(x => !x.f),
      un = [...new Set(gp.flatMap(p => p.kids))].filter(x => !par.includes(x));
    const half = k.siblings.includes(g) ? (g.m !== h.m ? ' po tacie' : g.p !== h.p ? ' po mamie' : '') : '';
    const old = (x, d) => x && d < 12 && (x === g || old(x.m, d + 1) || old(x.p, d + 1));
    const t = [
      [par.includes(g), 'tata', 'mama'],
      [k.siblings.includes(g), 'brat' + half, 'siostra' + half],
      [k.kids.includes(g), 'syn', 'córka'],
      [k.grand.includes(g), 'wnuk', 'wnuczka'],
      [gp.includes(g), 'dziadek', 'babcia'],
      [up(gp).includes(g), 'pradziadek', 'prababcia'],
      [of(g, k.grand), 'prawnuk', 'prawnuczka'],
      [of(g, sis), 'siostrzeniec', 'siostrzenica'],
      [of(g, bro), 'bratanek', 'bratanica'],
      [un.includes(g), 'wujek', 'ciocia'],
      [of(g, un), 'kuzyn', 'kuzynka'],
      [old(h, 0), 'przodek', 'przodkini'],
      [true, 'daleki krewny', 'daleka krewna'],
    ].find(x => x[0]);
    return t[g.f ? 2 : 1];
  }
  tree() {
    const seen = new Set(),
      grow = (g, up) => {
        seen.add(g);
        const n = { g, up, kids: [] };
        for (const k of g.kids) if (!seen.has(k)) n.kids.push(grow(k, n));
        n.live = (g.dead ? 0 : 1) + n.kids.reduce((s, k) => s + k.live, 0);
        n.size = 1 + n.kids.reduce((s, k) => s + k.size, 0);
        return n;
      };
    return this.roots.filter(g => !seen.has(g)).map(g => grow(g, null));
  }

  warning(crowd) {
    const dry = this.water < 0,
      h = this.hero,
      i = this.day % 3,
      s = Math.sign(this.water);
    const sign = (
      dry
        ? ['Ziemia pęka.', 'Ze stawu została kałuża.', 'Od rana nikt nie znalazł wody.']
        : [
            'Woda podchodzi pod same gniazda.',
            'Staw zaraz wyleje.',
            'Pada i pada, a na łące nie ma już suchego miejsca.',
          ]
    )[i];
    const next = dry
      ? `Jeśli ${crowd ? 'większość zagłosuje na' : 'wybierzesz'} słońce, przyjdzie susza.`
      : `Jeśli ${crowd ? 'większość zagłosuje na' : 'wybierzesz'} deszcz, przyjdzie powódź.`;
    if (!h) return sign + ' ' + next;
    if (this.hurt(h, s) <= 0.1) return `${sign} ${next} ${h.n} da sobie radę. Wielu innych nie.`;
    const kid = h.kids.filter(k => !k.dead && this.age(k) <= 6).at(-1);
    return (
      `${sign} ${next} ${h.n} może jej nie przeżyć.` +
      (kid
        ? ` A ${kid.n}, ${kid.f ? 'jej córka' : 'jej syn'}, ${this.age(kid) < 2 ? 'urodził' + (kid.f ? 'a' : '') + ' się ' + (this.age(kid) ? 'wczoraj' : 'dzisiaj') : 'ma dopiero ' + dni(this.age(kid))}.`.replace(
            'jej ',
            h.f ? 'jej ' : 'jego ',
          )
        : '')
    );
  }
  follow(g) {
    const h = this.last;
    if (!g.fam) {
      g.fam = true;
      this.roots = this.roots[0] === h ? [h.m] : [...this.roots, h.m];
    }
    this.hero = g;
    this.heirs = null;
    this.oldTold = false;
  }
}

Object.assign(World.prototype, Society, Telling, Matters);
