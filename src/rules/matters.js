const HUN = ['łąki', 'pustyni'],
  LN = ['Łąka', 'Pustynia'],
  TOL = ['na łąkę', 'na pustynię'];
const MATTERS = {
  share: {
    wait: 8,
    when(w) {
      for (const d of [0, 1])
        if ((w.short[d] > 0 || w.stock(d) < 1) && w.stock(d ^ 1) > 3.5 && w.need(d) > 5) return { d };
    },
    ask: (w, m) =>
      `${LN[m.d]} głoduje, a ${LN[m.d ^ 1].toLowerCase()} ma jedzenia na ${dni(Math.floor(w.stock(m.d ^ 1)))}. Podzielić się?`,
    opts: (w, m) => [
      ['Podzielić się', 'połowa zapasów'],
      ['Zachować', 'dla swoich'],
    ],
    gain: (w, m, g) => (g.desert === m.d ? [1, 0] : [g.warm * 0.4, 0.8]),
    done(w, m, i) {
      if (i) return `${LN[m.d ^ 1]} zachowała zapasy dla siebie. ${LN[m.d]} musi radzić sobie sama.`;
      const x = w.food[m.d ^ 1] * 0.5;
      w.food[m.d ^ 1] -= x;
      w.food[m.d] = Math.min(w.store(m.d), w.food[m.d] + x);
      return `${LN[m.d ^ 1]} oddała połowę zapasów. ${cap(LANDS[m.d])} wreszcie jest co jeść.`;
    },
  },
  bread: {
    wait: 10,
    when(w) {
      for (const d of [0, 1]) if (w.short[d] > 0.06 && w.need(d) > 15) return { d };
    },
    ask: (w, m) => `${cap(LANDS[m.d])} nie starcza jedzenia dla wszystkich. Kto ma jeść pierwszy?`,
    opts: () => [
      ['Dzieci', 'dorośli czekają'],
      ['Dorośli', 'oni zdobywają jedzenie'],
      ['Po równo', 'każdy trochę'],
    ],
    gain: (w, m, g) =>
      g.desert !== m.d
        ? [0.5, 0.3, 0.45]
        : w.age(g) < ADULT
          ? [1, 0, 0.4]
          : [0.35 + g.kids.some(k => !k.dead && w.age(k) < ADULT) * 0.6, 0.5, 0.45],
    done(w, m, i) {
      w.first_ = w.first_ || [];
      w.first_[m.d] = { who: i, till: w.clock + 8 };
      return `${cap(LANDS[m.d])} ${['najpierw jedzą dzieci. Dorośli oddają im swoje porcje.', 'najpierw jedzą dorośli. Zdobędą więcej jedzenia, ale maluchom będzie ciężko.', 'każdy dostaje tyle samo.'][i]}`;
    },
  },
  ration: {
    wait: 12,
    when(w) {
      if (!w.v2) return;
      for (const d of [0, 1]) if (!w.short[d] && w.need(d) > 20 && w.outlook(d).days <= 3) return { d };
    },
    ask: (w, m) => {
      const n = w.outlook(m.d).days;
      return `${cap(LANDS[m.d])} zaraz zacznie się głód${n === Infinity ? '' : `: jedzenia starczy na ${dni(Math.max(1, n - 1))}`}. Co robić?`;
    },
    opts: () => [
      ['Zacisnąć pasa', 'mniej jedzą, mało dzieci'],
      ['Wyprawa', 'ośmiu ryzykuje życie'],
      ['Nic nie zmieniać', 'może się uda'],
    ],
    gain: (w, m, g) => (g.desert === m.d ? [0.55, 0.75 - g.bold * 0.4, 0.3] : [0.4, 0.4, 0.4]),
    done(w, m, i) {
      const L = cap(LANDS[m.d]);
      if (i === 2) return `${L} nic się nie zmienia. Zapasy topnieją.`;
      if (!i) {
        w.belt = w.belt || [0, 0];
        w.belt[m.d] = w.clock + 9;
        return `${L} wszyscy zaciskają pasa. Przez osiem dni jedzą mniej i mało kto decyduje się na dzieci.`;
      }
      const go = w.alive
        .filter(g => g.desert === m.d && w.grown(g) && w.age(g) <= OLD)
        .sort((a, b) => b.bold - a.bold)
        .slice(0, 8);
      w.trip = new Set(go);
      w.food[m.d] = Math.min(w.store(m.d), w.food[m.d] + go.length * 22);
      return `${L} na wyprawę po jedzenie ${plural(go.length, 'ruszył najodważniejszy', 'ruszyli najodważniejsi', 'ruszyli najodważniejsi')}${go.includes(w.hero) ? `, a wśród nich ${w.hero.n}` : ''}. Przynieśli zapasy, ale nie wszyscy mogą wrócić.`;
    },
  },
  gate: {
    wait: 12,
    when(w) {
      for (const d of [0, 1]) if (w.short[d] > 0 && w.stock(d ^ 1) > 1.8 && w.need(d) > 15) return { d };
    },
    ask: (w, m) => `Głodni ${m.d ? 'z pustyni' : 'z łąki'} chcą iść ${TOL[m.d ^ 1]}. Wpuścić ich?`,
    opts: () => [
      ['Wpuścić', 'będzie ciaśniej'],
      ['Odesłać', 'niech wracają'],
    ],
    gain: (w, m, g) => (g.desert === m.d ? [0.6, 0.3] : [g.warm * 0.5, 0.85]),
    done(w, m, i) {
      w.gates = w.gates || [];
      w.gates[m.d] = { open: !i, till: w.clock + 9 };
      return i
        ? `Głodni ${m.d ? 'z pustyni' : 'z łąki'} zostali odesłani.`
        : `Droga ${TOL[m.d ^ 1]} stoi otworem. Głodni ruszają w drogę.`;
    },
  },
  teach: {
    wait: 9,
    when(w) {
      for (const d of [0, 1])
        for (const k of TK)
          if (w.has(k, d) && !w.knowers(k, d ^ 1).length && w.need(d ^ 1) > 15 && w.knowers(k, d).length > 8)
            return { d, k };
    },
    ask: (w, m) => `${LN[m.d]} umie ${TECH[m.k].how}, a ${LN[m.d ^ 1].toLowerCase()} nie. Wysłać nauczycieli?`,
    opts: () => [
      ['Wysłać', 'trzech odejdzie na stałe'],
      ['Zatrzymać', 'są potrzebni tutaj'],
    ],
    gain: (w, m, g) => (g.desert === m.d ? [g.warm * 0.5, 0.8] : [1, 0]),
    done(w, m, i) {
      if (i) return `Nauczyciele zostali ${LANDS[m.d]}. ${LN[m.d ^ 1]} wciąż nie umie ${TECH[m.k].how}.`;
      const go = w
        .knowers(m.k, m.d)
        .filter(g => w.grown(g) && !g.love && g !== w.hero)
        .sort((a, b) => b.warm - a.warm)
        .slice(0, 3);
      if (!go.length) return 'Nikt nie zgłosił się do drogi.';
      go.forEach(g => (g.desert ^= 1));
      return `W drogę ${TOL[m.d ^ 1]} ${plural(go.length, 'wyruszył nauczyciel', 'wyruszyli nauczyciele', 'wyruszyli nauczyciele')}: ${go.map(g => g.n).join(', ')}.`;
    },
  },
  dream: {
    wait: 13,
    when(w) {
      const no = TK.filter(
        k =>
          !(w.first && w.first[k]) &&
          (k !== 'script' || [0, 1].some(d => Object.keys(w.built[d]).length >= 3)) &&
          (k !== 'barn' || w.has('farm', 0) || w.has('farm', 1)),
      );
      if (no.length < 2) return;
      const a = [...no].sort((x, y) => hash_(x, w.clock) - hash_(y, w.clock)).slice(0, 3);
      return { k: a };
    },
    ask: () => 'Możesz zesłać Groszkom sen. O czym mają śnić?',
    opts: (w, m) => m.k.map(k => [DREAM[k][0], DREAM[k][1]]),
    gain: (w, m, g) =>
      m.k.map(k => {
        const s = TECH[k].stops;
        if (!s) return 0.45;
        const t = w.threats(g).find(
          x =>
            s[
              {
                susza: 'drought',
                powódź: 'flood',
                zaraza: 'plague',
                mróz: 'frost',
                'burza piaskowa': 'sand',
                'ciemna noc': 'dark',
                drapieżnik: 'hunt',
              }[x.n]
            ],
        );
        return t ? 0.3 + t.p * 2 : 0.3;
      }),
    done(w, m, i) {
      w.dream = { k: m.k[i], till: w.clock + 14 };
      return `Tej nocy wielu Groszkom śniło się to samo: ${DREAM[m.k[i]][0].toLowerCase()}. Może ktoś zrozumie, co to znaczy.`;
    },
  },
  feast: {
    wait: 12,
    when(w) {
      for (const d of [0, 1]) if (w.stock(d) > 3.2 && !w.short[d] && w.need(d) > 25) return { d };
    },
    ask: (w, m) => `${LN[m.d]} ma jedzenia na ${dni(Math.floor(w.stock(m.d)))}. Urządzić święto?`,
    opts: () => [
      ['Święto', 'znika połowa zapasów'],
      ['Oszczędzać', 'na gorsze dni'],
    ],
    gain: (w, m, g) => (g.desert !== m.d ? [0.4, 0.4] : [g.love ? 0.45 : 0.8, 0.5]),
    done(w, m, i) {
      if (i) return `${LN[m.d]} odkłada jedzenie na gorsze dni.`;
      w.food[m.d] *= 0.5;
      w.party = m.d + 1;
      return `${cap(LANDS[m.d])} trwa święto do rana! Kto był w kłótni, ten się godzi, a samotni rozglądają się śmielej.`;
    },
  },
};
const DREAM = {
  well: ['Woda pod ziemią', 'jak przetrwać suszę'],
  dam: ['Ściana na wodzie', 'jak zatrzymać powódź'],
  fire: ['Światło w nocy', 'jak odpędzić ciemność'],
  coat: ['Druga skóra', 'jak nie marznąć'],
  herbs: ['Gorzki liść', 'jak leczyć chorych'],
  hut: ['Dom z gliny', 'jak przetrwać burzę'],
  farm: ['Zielone rzędy', 'jak mieć więcej jedzenia'],
  barn: ['Pełny dom', 'jak zachować zapasy'],
  drum: ['Bicie serca', 'jak być razem'],
  script: ['Mówiący kamień', 'jak nie zapominać'],
};
const hash_ = (s, n) => {
  let h = (n * 7919) | 0;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
};
const Matters = {
  pose() {
    this.matter = null;
    this.asked = this.asked || {};
    if (this.v3 && this.day < 3) return;
    if (!this.alive.length || this.clock - (this.asked.any || -9) < 2 || Math.abs(this.water) === EDGE - 1) return;
    for (const key in MATTERS) {
      const M = MATTERS[key];
      if (this.clock - (this.asked[key] ?? -99) < M.wait) continue;
      const m = M.when(this);
      if (m) {
        this.matter = { key, ...m };
        this.asked[key] = this.asked.any = this.clock;
        return;
      }
    }
  },
  settle(i) {
    const m = this.matter,
      M = MATTERS[m.key];
    this.matter = null;
    return M.done(this, m, i);
  },
  options() {
    return MATTERS[this.matter.key].opts(this, this.matter);
  },
};
