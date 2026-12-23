const ins = g => {
  if (g.f) return g.n.slice(0, -1) + 'ą';
  if (g.n === 'Cezary') return 'Cezarym';
  const s = gen(g).slice(0, -1);
  return s + (/[kg]$/.test(s) ? 'iem' : 'em');
};
const acc = g => (g.f ? g.n.slice(0, -1) + 'ę' : gen(g));
const v_ = (g, m, f) => (g.f ? f : m);
const LANDS = ['na łące', 'na pustyni'],
  LANDG = ['łąki', 'pustyni'];
const TECH = {
  well: {
    n: 'studnia',
    a: 'studnię',
    g: 'studni',
    how: 'kopać studnie',
    stops: { drought: 0.35 },
    what: 'W suszy ginie prawie trzy razy mniej Groszków.',
  },
  dam: {
    n: 'tama',
    a: 'tamę',
    g: 'tamie',
    how: 'budować tamy',
    stops: { flood: 0.35 },
    what: 'W powodzi ginie prawie trzy razy mniej Groszków.',
  },
  fire: {
    n: 'ogień',
    a: 'ogień',
    g: 'ogniu',
    how: 'rozpalać ogień',
    stops: { dark: 0.3, hunt: 0.6 },
    what: 'Ciemna noc jest trzy razy mniej groźna, a drapieżniki trzymają się dalej.',
  },
  coat: {
    n: 'ubrania',
    a: 'ubrania',
    g: 'ubraniach',
    how: 'szyć ubrania',
    stops: { frost: 0.3 },
    what: 'Mróz zabija trzy razy rzadziej.',
  },
  herbs: {
    n: 'zioła',
    a: 'zioła',
    g: 'ziołach',
    how: 'leczyć ziołami',
    stops: { plague: 0.5, ill: 0.6 },
    what: 'Zaraza zabija dwa razy rzadziej, a zwykłe choroby też mniej szkodzą.',
  },
  hut: {
    n: 'schrony',
    a: 'schrony',
    g: 'schronach',
    how: 'stawiać schrony',
    stops: { sand: 0.3 },
    what: 'Burza piaskowa zabija trzy razy rzadziej.',
  },
  farm: {
    n: 'uprawa',
    a: 'uprawę ziemi',
    g: 'uprawie ziemi',
    how: 'uprawiać ziemię',
    what: 'Kraina daje o połowę więcej jedzenia.',
  },
  barn: {
    n: 'spichlerz',
    a: 'spichlerz',
    g: 'spichlerzu',
    how: 'gromadzić zapasy',
    what: 'Można odłożyć dwa razy więcej jedzenia na gorsze dni.',
  },
  drum: {
    n: 'bęben',
    a: 'bęben',
    g: 'bębnie',
    how: 'grać na bębnie',
    what: 'Wieczorem wszyscy grają razem. Pary kłócą się dwa razy rzadziej.',
  },
  script: {
    n: 'pismo',
    a: 'pismo',
    g: 'piśmie',
    how: 'pisać',
    what: 'Zapisana wiedza nie ginie razem z tymi, którzy ją znali.',
  },
};
const DONE = {
  well: 'stoi pierwsza studnia',
  dam: 'stoi pierwsza tama',
  fire: 'płonie pierwsze ognisko',
  coat: 'wszyscy noszą ciepłe ubrania',
  herbs: 'leczy się ziołami',
  hut: 'stoją pierwsze schrony',
  farm: 'rosną pierwsze uprawy',
  barn: 'stoi pierwszy spichlerz',
  drum: 'wieczorami gra bęben',
  script: 'powstają pierwsze zapiski',
};
const HELP = {
  drought: 'studnia',
  flood: 'tama',
  dark: 'ogień',
  hunt: 'ogień',
  frost: 'ubrania',
  plague: 'zioła',
  sand: 'schrony',
};
const TK = Object.keys(TECH);
const ze = x => (/^([SZŚŻ][^aeiouyąęóAEIOUY]|Ws)/.test(x) ? 'ze ' : 'z ') + x;
const LOOKS = [
  ['ujął', 'żółty kolor', 'zielony kolor'],
  ['ujęła', 'gładka skóra', 'pomarszczona skóra'],
  ['ujęły', 'długie czułki', 'krótkie czułki'],
  ['ujęły', 'długie nogi', 'krótkie nogi'],
  ['ujęły', 'duże oczy', 'małe oczy'],
];
const charm = (a, b) =>
  `${cap(acc(a))} ${LOOKS[a.taste[0]][0]} ${v_(b, 'jego', 'jej')} ${LOOKS[a.taste[0]][1 + a.taste[1]]}.`;
const cap = s => s[0].toUpperCase() + s.slice(1);
const nature = g => {
  const t = [
    [g.warm, v_(g, 'serdeczny', 'serdeczna'), v_(g, 'kłótliwy', 'kłótliwa')],
    [g.bold, v_(g, 'odważny', 'odważna'), v_(g, 'ostrożny', 'ostrożna')],
    [g.loyal, v_(g, 'wierny', 'wierna'), v_(g, 'kochliwy', 'kochliwa')],
  ]
    .map(([x, hi, lo]) => [Math.abs(x - 0.5), x > 0.5 ? hi : lo])
    .sort((a, b) => b[0] - a[0])
    .filter(x => x[0] > 0.1)
    .map(x => x[1])
    .slice(0, 2);
  return t.length ? cap(t.join(' i ')) : 'Zrównoważon' + v_(g, 'y', 'a');
};
const saveText = ({ g, by, cause }) => {
  const n = by.n,
    j = v_(g, 'go', 'ją');
  return {
    drought: `${n} ${v_(by, 'podzielił', 'podzieliła')} się resztką wody i ${g.n} ${v_(g, 'przeżył', 'przeżyła')} suszę.`,
    flood: `${cap(acc(g))} porwała woda. ${v_(by, 'Wyciągnął', 'Wyciągnęła')} ${j} ${n}.`,
    frost: `${g.n} ${v_(g, 'zamarzał', 'zamarzała')} w nocy. ${n} ${v_(by, 'ogrzał', 'ogrzała')} ${j} i ${v_(by, 'uratował', 'uratowała')}.`,
    sand: `${cap(acc(g))} zasypał piasek. ${v_(by, 'Odkopał', 'Odkopała')} ${j} ${n}.`,
    dark: `${g.n} ${v_(g, 'zgubił', 'zgubiła')} się w ciemności. ${n} ${v_(by, 'szukał', 'szukała')} do rana i ${v_(by, 'znalazł', 'znalazła')} ${j} ${v_(g, 'całego', 'całą')}.`,
    hunger: `${g.n} ${v_(g, 'słabł', 'słabła')} z głodu. ${n} ${v_(by, 'oddał', 'oddała')} swoje jedzenie i ${v_(by, 'uratował', 'uratowała')} ${j}.`,
    hunt: `Drapieżnik rzucił się na ${acc(g)}. ${n} ${v_(by, 'odpędził', 'odpędziła')} napastnika.`,
  }[cause];
};
const ROLEACC = { mama: 'mamę', tata: 'tatę', brat: 'brata', siostra: 'siostrę', syn: 'syna', córka: 'córkę' };
const BY = { drought: 'well', flood: 'dam', dark: 'fire', hunt: 'fire', frost: 'coat', plague: 'herbs', sand: 'hut' };
const LOSS = {
  drought: 'w suszy',
  flood: 'w powodzi',
  dark: 'w ciemną noc',
  hunt: 'przez drapieżnika',
  frost: 'w mrozie',
  plague: 'w zarazie',
  sand: 'w burzy piaskowej',
  hunger: 'z głodu',
};

const Society = {
  born(g, m, p) {
    const R = this.rnd,
      mix = k => (m ? Math.min(1, Math.max(0, (m[k] + p[k]) / 2 + (R() - 0.5) * 0.7)) : R());
    g.warm = mix('warm');
    g.bold = mix('bold');
    g.loyal = mix('loyal');
    g.taste = [Math.floor(R() * 5), R() < 0.5 ? 1 : 0];
    g.ties = new Map();
    g.met = new Map();
    g.love = null;
    g.since = 0;
    g.free = 0;
    g.ex = [];
    g.know = new Set();
  },
  tie(a, b) {
    return a.ties.get(b) || 0;
  },
  bond(a, b, d) {
    a.ties.set(b, Math.max(-1, Math.min(1, this.tie(a, b) + d)));
    if (!a.met.has(b)) a.met.set(b, this.clock);
  },
  close(a, b) {
    return (
      a === b.m ||
      a === b.p ||
      b === a.m ||
      b === a.p ||
      (a.m && (a.m === b.m || a.p === b.p)) ||
      (a.m && [a.m.m, a.m.p, a.p.m, a.p.p].includes(b)) ||
      (b.m && [b.m.m, b.m.p, b.p.m, b.p.p].includes(a))
    );
  },
  likes(a, b) {
    return has(b, a.taste[0]) === a.taste[1];
  },
  fit(a, b) {
    return (
      0.55 -
      Math.abs(a.warm - b.warm) * 0.7 -
      Math.abs(a.bold - b.bold) * 0.35 +
      (b.warm - 0.5) * 0.5 +
      (this.likes(a, b) ? 0.25 : 0)
    );
  },
  grown(g) {
    return this.age(g) >= ADULT;
  },
  kinOf(g) {
    return [g.love, g.m, g.p, ...g.kids, ...(g.m ? g.m.kids : [])].filter(x => x && x !== g);
  },

  need(d) {
    return (
      this.alive.reduce((s, g) => s + (g.desert === d ? (this.age(g) < ADULT ? 0.5 : 1) : 0), 0) *
      (this.thrift(d) ? 0.75 : 1)
    );
  },
  thrift(d) {
    return !!this.belt && this.belt[d] > this.clock;
  },
  outlook(d, water = this.water) {
    const now = this.water;
    this.water = water;
    const gives = this.yield(d);
    this.water = now;
    const eats = this.need(d),
      net = gives - eats;
    return { gives, eats, net, days: net >= 0 ? Infinity : Math.floor(this.food[d] / -net) + 1 };
  },
  yield(d, r) {
    return (
      GROW *
      plenty(d, this.water) *
      (this.has('farm', d) ? 1.5 : 1) *
      (this.first_ && this.first_[d] && this.first_[d].till > this.clock && this.first_[d].who === 1 ? 1.12 : 1) *
      (r && r.strike && r.strike < 0 === !!d ? 0.4 : 1)
    );
  },
  store(d) {
    return this.has('barn', d) ? 800 : 400;
  },
  stock(d) {
    return this.food[d] / Math.max(1, this.need(d));
  },
  eat(r) {
    r.famine = [];
    r.fed = [];
    r.low = [];
    for (const d of [0, 1]) {
      const need = this.need(d),
        have = this.food[d] + this.yield(d, r),
        was = this.short[d];
      this.short[d] = need && have < need ? 1 - have / need : 0;
      this.food[d] = Math.min(this.store(d), Math.max(0, have - need));
      if (this.short[d] > 0) {
        if (!this.hungry[d]) r.famine.push(d);
        this.hungry[d]++;
        this.calm = this.calm || [0, 0];
        this.calm[d] = 0;
      } else if (this.hungry[d]) {
        this.calm[d]++;
        if (this.calm[d] >= 3) {
          r.fed.push({ d, days: this.hungry[d] });
          this.hungry[d] = 0;
        }
      }
      const low = !this.hungry[d] && this.stock(d) < 1.2;
      if (low && !(this.lowOn = this.lowOn || [0, 0])[d]) r.low.push(d);
      if (this.lowOn) this.lowOn[d] = low || (this.stock(d) < 3 && this.lowOn[d]) ? 1 : 0;
    }
  },

  rescue(r) {
    const doomed = new Set(r.died),
      out = [];
    r.saved = [];
    for (const g of r.died) {
      let by = null;
      if (LOSS[g.cause] && g.cause !== 'plague') {
        const near = [...new Set([...this.kinOf(g), ...[...g.ties].filter(t => t[1] > 0.45).map(t => t[0])])].filter(
          x => !x.dead && !doomed.has(x) && x.desert === g.desert && this.grown(x),
        );
        for (const x of near.sort((a, b) => b.bold - a.bold).slice(0, 2))
          if (this.rnd() < 0.32 * x.bold) {
            by = x;
            break;
          }
      }
      if (by) {
        r.saved.push({ g, by, cause: g.cause });
        g.savedBy = by;
        g.cause = null;
        this.bond(g, by, 0.5);
        this.bond(by, g, 0.3);
      } else out.push(g);
    }
    r.died = out;
  },

  mingle(live, r) {
    const R = this.rnd,
      lands = [0, 1].map(d => live.filter(g => g.desert === d && this.age(g) >= 3));
    Object.assign(r, { pairs: [], splits: [], nos: [], rows: [], crush: [], learn: [], widows: [] });
    for (const g of r.died)
      if (g.love && !g.love.dead) {
        const x = g.love;
        r.widows.push({ g: x, lost: g, days: this.clock - x.since });
        x.lost = g;
        x.lostOn = this.clock;
        x.love = null;
        x.free = this.clock + 3 + Math.round(x.loyal * 9);
      }
    for (const here of lands)
      for (const a of here) {
        for (let i = 0; i < 2; i++) {
          let b = here[Math.floor(R() * here.length)];
          if (R() < 0.55) {
            const f = [...a.ties].filter(t => t[1] > 0.12 && !t[0].dead && t[0].desert === a.desert);
            if (f.length) b = f[Math.floor(R() * f.length)][0];
          }
          if (!b || b === a) continue;
          this.bond(a, b, 0.2 * this.fit(a, b) + (R() - 0.5) * 0.12);
          this.bond(b, a, 0.2 * this.fit(b, a) + (R() - 0.5) * 0.12);
          this.teach(a, b, r);
        }
        if (this.age(a) < 9) for (const p of [a.m, a.p]) if (p && !p.dead && p.desert === a.desert) this.teach(p, a, r);
        for (const [b, t] of a.ties)
          if (b.dead || (t < 0.06 && t > -0.1 && a.love !== b)) {
            a.ties.delete(b);
            if (b.dead) a.met.delete(b);
          }
      }
    if (this.party) for (const a of lands[this.party - 1]) for (const b of a.ties.keys()) this.bond(a, b, 0.12);
    const drum = [0, 1].map(d => this.has('drum', d));
    for (const a of live) {
      const b = a.love;
      if (!b || b.dead || a.id > b.id) continue;
      const calm = drum[a.desert] ? 0.5 : 1;
      for (const [x, y] of [
        [a, b],
        [b, a],
      ])
        this.bond(x, y, 0.05 * this.fit(x, y) + 0.012 * x.loyal);
      if (R() < 0.2 * calm * (1.5 - a.warm - b.warm * 0.4)) {
        const d = -0.25 - 0.5 * R();
        this.bond(a, b, d);
        this.bond(b, a, d);
        a.row = b.row = this.clock;
        r.rows.push([a, b]);
      }
      const cold = this.tie(a, b) < this.tie(b, a) ? a : b,
        o = cold === a ? b : a;
      if (this.tie(cold, o) < 0.2 && R() < 0.5) this.part(cold, o, 'cold', null, r);
    }
    for (const a of live) {
      if (!this.grown(a) || (a.love && a.loyal > 0.45) || a.free > this.clock || a.wait > this.clock) continue;
      let best = null,
        top = 0.3;
      for (const [b, t] of a.ties)
        if (
          t > top &&
          b.f !== a.f &&
          !b.dead &&
          b.desert === a.desert &&
          this.grown(b) &&
          !this.close(a, b) &&
          !a.ex.includes(b)
        ) {
          best = b;
          top = t;
        }
      if (!best) continue;
      if (!a.love && a.eye !== best) {
        a.eye = best;
        r.crush.push([a, best]);
      }
      if (top < 0.4 || (a.love && top < this.tie(a, a.love) + 0.25) || R() > 0.3 + 0.5 * a.bold) continue;
      const t = this.tie(best, a),
        taken = best.love;
      if (best.free > this.clock) continue;
      const yes = t > 0.2 && (!taken || (best.loyal < 0.4 && t > this.tie(best, taken) + 0.25));
      if (!yes) {
        r.nos.push({ a, b: best, taken: !!taken });
        this.bond(a, best, -0.3);
        a.wait = this.clock + 4;
        continue;
      }
      if (a.love) this.part(a, a.love, 'other', best, r);
      if (taken) this.part(best, taken, 'other', a, r);
      a.love = best;
      best.love = a;
      a.since = best.since = this.clock;
      a.eye = best.eye = null;
      r.pairs.push([a, best]);
    }
  },
  part(a, b, why, other, r) {
    r.splits.push({ a, b, why, other, days: this.clock - a.since });
    a.love = b.love = null;
    a.ex.push(b);
    b.ex.push(a);
    this.bond(b, a, -0.4);
    b.free = this.clock + 2 + Math.round(b.loyal * 6);
    if (why !== 'other') a.free = this.clock + 2;
  },

  wander(live, r) {
    r.moved = [];
    r.fled = [0, 0];
    for (const g of live)
      if (
        g.moved !== this.clock &&
        this.rnd() <
          (this.short[g.desert] > 0 && this.stock(g.desert ^ 1) > 2 && this.grown(g)
            ? (gate => (!gate || gate.till < this.clock ? 0.03 : gate.open ? 0.09 : 0))((this.gates || [])[g.desert])
            : 0.005)
      ) {
        if (this.short[g.desert] > 0) r.fled[g.desert]++;
        const to = g.desert ^ 1,
          b = g.love;
        g.desert = to;
        g.moved = this.clock;
        r.moved.push(g);
        if (b && !b.dead && b.desert !== to) {
          if (this.tie(b, g) > 0.3) {
            b.desert = to;
            b.moved = this.clock;
            r.moved.push(b);
          } else this.part(b, g, 'moved', null, r);
        }
        for (const k of g.kids)
          if (!k.dead && this.age(k) < ADULT && k.desert !== to && (k.m === g || k.m.dead)) {
            k.desert = to;
            k.moved = this.clock;
          }
      }
  },

  has(k, d) {
    return !!this.built[d][k];
  },
  factor(d, cause) {
    let f = 1;
    for (const k in this.built[d]) {
      const s = TECH[k].stops;
      if (s && s[cause]) f *= s[cause];
    }
    return f;
  },
  knowers(k, d) {
    return this.alive.filter(g => g.desert === d && g.know.has(k));
  },
  teach(a, b, r) {
    if (!a.know.size || this.age(b) < 3) return;
    for (const k of a.know)
      if (!b.know.has(k) && this.rnd() < 0.1 + 0.2 * a.warm) {
        b.know.add(k);
        r.learn.push({ g: b, by: a, k });
      }
  },
  invent(r) {
    const R = this.rnd;
    r.ideas = [];
    r.done = [];
    r.gone = [];
    r.brought = [];
    const idea = (g, k, why, lost) => {
      g.know.add(k);
      r.ideas.push({ g, k, why, lost });
      this.first = this.first || {};
      if (!this.first[k]) this.first[k] = { g, day: this.day, lost, why, d: g.desert };
    };
    const pick = a => {
      let s = a.reduce((x, g) => x + 0.1 + g.bold, 0) * R();
      for (const g of a) {
        s -= 0.1 + g.bold;
        if (s <= 0) return g;
      }
      return a.at(-1);
    };
    for (const d of [0, 1]) {
      const folk = this.alive.filter(g => g.desert === d && this.grown(g)),
        known = k => this.alive.some(g => g.desert === d && g.know.has(k));
      const cause = r.strike
          ? r.strike < 0
            ? 'drought'
            : 'flood'
          : { plague: 'plague', frost: 'frost', sand: 'sand', dark: 'dark', hunt: 'hunt' }[r.inc],
        k = BY[cause];
      if (k && !known(k)) {
        const dead = new Set(r.died.filter(g => g.cause === cause)),
          hurt = folk.map(g => [g, this.kinOf(g).find(x => dead.has(x))]).filter(x => x[1]);
        if (hurt.length && R() < 0.38) {
          const g = pick(hurt.map(x => x[0]));
          idea(g, k, cause, hurt.find(x => x[0] === g)[1]);
        }
      }
      const starving = this.short[d] > 0,
        next = !known('farm') ? 'farm' : this.has('farm', d) && !known('barn') ? 'barn' : null;
      if (folk.length && next && R() < (starving ? 0.12 : 0.0015)) {
        const dead = new Set(r.died.filter(g => g.cause === 'hunger')),
          x = folk.map(g => [g, this.kinOf(g).find(k => dead.has(k))]).filter(x => x[1]);
        const g = pick(x.length ? x.map(y => y[0]) : folk),
          l = x.find(y => y[0] === g);
        idea(g, next, l ? 'hunger' : starving ? 'starving' : null, l && l[1]);
      }
      const sad = r.widows.filter(x => x.g.desert === d && !x.g.dead);
      if (sad.length && !known('drum') && R() < 0.02) idea(sad[0].g, 'drum', 'grief', sad[0].lost);
      const dr = this.dream;
      if (dr && dr.till > this.clock && folk.length && !known(dr.k) && !(this.first && this.first[dr.k]) && R() < 0.05)
        idea(pick(folk), dr.k, 'dream');
      if (folk.length && !known('script') && Object.keys(this.built[d]).length >= 5 && R() < 0.02)
        idea(pick(folk), 'script');
      for (const k of TK) {
        const n = this.knowers(k, d).length,
          b = this.built[d][k],
          was = this.seen[d][k];
        if (n && !was) {
          this.seen[d][k] = 1;
          if (!r.ideas.some(i => i.k === k && i.g.desert === d)) {
            const g = this.knowers(k, d)[0];
            r.brought.push({ g, k, d });
          }
        }
        if (!b && n >= 6) {
          this.built[d][k] = this.day || 1;
          r.done.push({ k, d, n });
        } else if (!n && was && !(b && this.has('script', d))) {
          delete this.built[d][k];
          this.seen[d][k] = 0;
          r.gone.push({ k, d, built: !!b, last: r.died.find(g => g.know.has(k) && g.desert === d) || null });
        }
      }
    }
  },
};
