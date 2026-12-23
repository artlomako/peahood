const Telling = {
  tell(r) {
    const out = [],
      n = this.alive.length,
      share = r.died.length / Math.max(1, r.before),
      h = this.hero,
      hit = share >= DISASTER;
    const add = (t, o) => out.push(Object.assign({ t }, o));
    if (!n) {
      add('Nie ma już nikogo. Łąka i pustynia są puste.', { big: 1, push: 1 });
      return out;
    }
    const hd = r.strike ? +(r.strike < 0) : 0,
      cause = r.strike ? (r.strike < 0 ? 'drought' : 'flood') : r.inc;
    let t = '';
    if (r.strike)
      t =
        (r.strike < 0 ? 'Przyszła susza.' : 'Przyszła powódź.') +
        (r.byNature
          ? r.strike < 0
            ? ' Nocą ubyło wody i to wystarczyło.'
            : ' Nocą przybyło wody i to wystarczyło.'
          : r.crowd
            ? ' Tak zdecydował tłum.' +
              (r.mine == null
                ? ''
                : r.mine === r.vote
                  ? ' Twój głos był za.'
                  : r.mine
                    ? ' Twój głos był przeciw.'
                    : ' Twój głos: bez zmian.')
            : ' To był twój głos.') +
        toll(r);
    else if (r.inc)
      t =
        {
          plague: 'Przyszła zaraza.',
          frost: 'W nocy chwycił mróz.',
          sand: 'Przez pustynię przeszła burza piaskowa.',
          dark: 'Noc była zupełnie ciemna.',
          hunt: 'W trawie coś polowało.',
        }[r.inc] + (r.died.length ? toll(r) : ' Nikt nie zginął.');
    if (t) {
      const k = BY[cause],
        helped = [0, 1].filter(d => this.has(k, d) && (cause !== 'sand' || d));
      if (helped.length)
        t += ` ${cap(helped.map(d => LANDS[d]).join(' i '))} ${/^(ubrania|zioła|schrony)$/.test(HELP[cause]) ? 'pomogły' : HELP[cause] === 'ogień' ? 'pomógł' : 'pomogła'} ${HELP[cause]}.`;
      if (r.saved.length)
        t += ` ${r.saved.length === 1 ? 'Jednego Groszka uratowali bliscy.' : `Bliscy uratowali ${groszki(r.saved.length)}.`}`;
    }
    let push = 0;
    if (n < this.told * 0.94 && n < this.min) {
      this.told = n;
      this.back = 0;
      push = 1;
      t +=
        ` Zostało ich ${n}. ` +
        (n < this.start / 4 ? 'Jeszcze kilka takich dni i nie będzie nikogo.' : 'Tak mało nie było jeszcze nigdy.');
    }
    if (n < this.min) {
      this.min = n;
      this.minDay = this.day;
    }
    let hope = '';
    if (!this.back && n >= this.min * 1.35) {
      this.back = 1;
      hope = `Gromada się odradza! ${plural(this.day - this.minDay, 'Wczoraj', dni(this.day - this.minDay) + ' temu', dni(this.day - this.minDay) + ' temu')} ${plural(this.min, 'został', 'zostały', 'zostało')} tylko ${groszki(this.min)}, a dziś jest ich już ${n}.`;
    }
    const big = hit || r.strike || push;
    if (big && cause && h && !h.dead && !r.saved.some(s => s.g === h)) t += ` ${h.n} ${v_(h, 'przeżył', 'przeżyła')}.`;
    if (r.decision) add(r.decision, { big: 1 });
    if (t) add(t.trim(), { big: big ? 1 : 0, push, quiet: !big });
    if (hope) add(hope, { big: 1 });
    for (const d of r.low)
      add(
        `${cap(LANDS[d])} kończy się jedzenie. ${d ? 'Pomoże deszcz' : 'Pomoże słońce'}, bo wtedy rośnie tam więcej.`,
        { big: 1 },
      );
    for (const d of r.famine)
      add(
        `${cap(LANDS[d])} zaczął się głód. Jedzenia nie wystarcza dla wszystkich.${this.stock(d ^ 1) > 2 ? ` ${cap(LANDS[d ^ 1])} jeszcze go nie brakuje, więc niektórzy pakują dobytek.` : ''}`,
        { big: 1, push: 1 },
      );
    for (const { d, days } of r.fed) add(`${cap(LANDS[d])} skończył się głód. Trwał ${dni(days)}.`, { big: 1 });
    this.tellTech(r, add);
    if (h) this.tellFamily(r, add);
    this.tellSpread(add);
    if (Math.abs(this.water) === EDGE - 1 && (r.vote || r.nature)) add(this.warning(r.crowd), { push: 1, warn: 1 });
    return out;
  },

  tellTech(r, add) {
    for (const { g, k, why, lost } of r.ideas) {
      const T = TECH[k],
        there = this.has(k, g.desert ^ 1),
        f = (m, w) => v_(g, m, w);
      let t =
        why === 'dream'
          ? `${g.n} ${f('obudził', 'obudziła')} się przed świtem i już ${f('wiedział', 'wiedziała')}, co znaczył sen. Tak ${/^(ubrania|zioła|schrony)$/.test(T.n) ? 'powstały' : /a$/.test(T.n) ? 'powstała' : /o$/.test(T.n) ? 'powstało' : 'powstał'} ${T.n}.`
          : why === 'grief'
            ? `Po śmierci ${gen(lost)} ${g.n} całą noc ${f('wystukiwał', 'wystukiwała')} rytm na pustym pniu. Tak powstał bęben.`
            : lost
              ? `${g.n} ${f('stracił', 'straciła')} ${LOSS[why]} ${g.lost === lost ? v_(lost, 'ukochanego', 'ukochaną') : ROLEACC[this.role(g, lost).split(' ')[0]] || 'kogoś bliskiego'}. Nie ${f('chciał', 'chciała')}, żeby to się powtórzyło, i ${f('wymyślił', 'wymyśliła')} ${T.a}.`
              : why === 'starving'
                ? k === 'farm'
                  ? `Wszyscy byli głodni, a ${g.n} zamiast szukać jedzenia ${f('zakopał', 'zakopała')} ostatnie nasiona. Wyrosły z nich nowe. Tak powstała uprawa ziemi.`
                  : `Po głodnych dniach ${g.n} ${f('zaczął', 'zaczęła')} odkładać część zbiorów. Tak powstał spichlerz.`
                : k === 'barn'
                  ? `${g.n} ${f('zaczął', 'zaczęła')} odkładać część zbiorów na gorsze dni. Tak powstał spichlerz.`
                  : k === 'farm'
                    ? `${g.n} ${f('zauważył', 'zauważyła')}, że z rozsypanych nasion wyrastają nowe rośliny. Tak powstała uprawa ziemi.`
                    : `${g.n} ${f('zaczął', 'zaczęła')} rysować na kamieniu znaki, żeby niczego nie zapomnieć. Tak powstało pismo.`;
      t += there
        ? ` ${cap(LANDS[g.desert ^ 1])} już to znają, ale tutaj nikt o tym nie słyszał.`.replace('znają', 'znano')
        : this.first[k].g !== g
          ? ' Kiedyś już to umiano, ale wiedza przepadła. Oby tym razem przetrwała.'
          : ' Teraz musi nauczyć innych.';
      add(t, { g, tech: k, big: 1, push: 1 });
    }
    for (const { k, d, n } of r.done)
      add(`${cap(LANDS[d])} ${DONE[k]}! Umie to już ${groszki(n)}. ${TECH[k].what}`, { tech: k, big: 1 });
    for (const { k, g, d } of r.brought)
      if (this.first && this.first[k])
        add(`${g.n} ${v_(g, 'przyniósł', 'przyniosła')} ${d ? 'na pustynię' : 'na łąkę'} wiedzę, jak ${TECH[k].how}.`, {
          g,
          tech: k,
        });
    for (const { k, d, built, last } of r.gone)
      if (built || last)
        add(
          last
            ? `Razem ${ze(ins(last))} przepadła wiedza, jak ${TECH[k].how}. ${built ? `Nikt ${LANDS[d]} już tego nie umie.` : `${v_(last, 'Nie zdążył', 'Nie zdążyła')} nikogo nauczyć.`}`
            : `Nikt ${LANDS[d]} nie pamięta już, jak ${TECH[k].how}.`,
          { g: last, tech: k, big: 1 },
        );
  },

  because(a, b) {
    if (a.savedBy === b) return `Zaczęło się od dnia, gdy ${b.n} ${v_(b, 'uratował', 'uratowała')} ${acc(a)}.`;
    if (b.savedBy === a) return `Zaczęło się od dnia, gdy ${a.n} ${v_(a, 'uratował', 'uratowała')} ${acc(b)}.`;
    if (this.likes(a, b)) return charm(a, b);
    if (this.likes(b, a)) return charm(b, a);
    const d = this.clock - (a.met.get(b) ?? this.clock);
    return d >= 4 ? `Znali się od ${d} dni.` : 'Poznali się zaledwie kilka dni temu.';
  },
  splitText({ a, b, why, other, days }) {
    return (
      (why === 'other'
        ? `${a.n} ${v_(a, 'odszedł', 'odeszła')} od ${gen(b)}. Pokochał${v_(a, '', 'a')} ${acc(other)}.`
        : why === 'moved'
          ? `${b.n} ${v_(b, 'przeniósł', 'przeniosła')} się ${b.desert ? 'na pustynię' : 'na łąkę'}, a ${a.n} nie ${v_(a, 'chciał', 'chciała')} iść. To koniec ich związku.`
          : `${a.n} ${v_(a, 'odszedł', 'odeszła')} od ${gen(b)}. ${this.clock - (a.row || -99) < 4 ? 'Za dużo było kłótni.' : 'Uczucie wygasło.'}`) +
      (days > 1 ? ` Byli razem ${dni(days)}.` : '')
    );
  },

  tellFamily(r, add) {
    const h = this.hero,
      mine = k => k.m === h || k.p === h,
      sib = k => k !== h && ((k.m && k.m === h.m) || (k.p && k.p === h.p)),
      grand = k => k.m && (mine(k.m) || mine(k.p));
    const bye = (g, who, o) =>
      add(
        `${v_(g, 'Odszedł', 'Odeszła')} ${g.n}, ${who} ${gen(h)}. ${why_(g, this.age(g))}${this.longer(g)}${heirs(g, this.age(g))}`,
        { g, ...o },
      );
    const widow = r.widows.find(x => x.lost === h),
      mourn = r.widows.find(x => x.g === h);
    if (h.dead) {
      const kids = h.kids.filter(k => !k.dead),
        gr = h.kids.flatMap(k => k.kids).filter(k => !k.dead),
        bro = h.m ? h.m.kids.filter(k => !k.dead && k !== h) : [],
        any = this.alive.filter(g => g.fam);
      const list = [kids, gr, bro, any].find(a => a.length) || [],
        nx = list.length ? list.reduce((p, c) => (c.born > p.born ? c : p)) : null;
      let t = `${v_(h, 'Odszedł', 'Odeszła')} ${h.n}. ${why_(h, this.age(h))}${this.longer(h)} `;
      if (widow) t += `W żałobie zostaje ${widow.g.n}. Byli razem ${dni(Math.max(1, widow.days))}. `;
      const ask = this.choose && list.length > 1,
        left = kids.length ? `Zostało po ${v_(h, 'nim', 'niej')} ${kids_(kids.length)}.` : heirs(h, 99).trim();
      if (ask) t += left + ' Za kim pójdziesz dalej?';
      else if (nx)
        t += `${left} Od teraz śledzimy los ${v_(nx, 'jednego z bliskich', 'jednej z bliskich')}. To ${nx.n}.`;
      else t += `${heirs(h, 99).trim()} Na ${v_(h, 'nim', 'niej')} kończy się ta rodzina.`;
      add(t, { g: h, push: 1 });
      this.last = h;
      this.hero = null;
      if (ask) this.heirs = [...list].sort((a, b) => b.born - a.born).slice(0, 12);
      else if (nx) this.follow(nx);
      return;
    }
    for (const s of r.saved)
      if (s.g === h || s.by === h) add(saveText(s), { g: s.g === h ? s.by : s.g, push: 1 });
      else if (mine(s.g) || s.g === h.love) add(saveText(s), { g: s.g });
    if (mourn)
      add(
        `${v_(mourn.lost, 'Odszedł', 'Odeszła')} ${mourn.lost.n}, ${v_(mourn.lost, 'ukochany', 'ukochana')} ${gen(h)}. ${why_(mourn.lost, mourn.lost.end)} Byli razem ${dni(Math.max(1, mourn.days))}.`,
        { g: mourn.lost, push: 1 },
      );
    for (const g of r.died)
      if (g === h.m || g === h.p) bye(g, v_(g, 'tata', 'mama'), { push: 1 });
      else if (mine(g)) bye(g, v_(g, 'syn', 'córka'), { push: 1 });
    if (r.moved.includes(h))
      add(
        `${h.n} ${v_(h, 'przeniósł', 'przeniosła')} się ${h.desert ? 'na pustynię' : 'na łąkę'}${h.love && r.moved.includes(h.love) ? `, razem ${ze(ins(h.love))}` : ''}.`,
        { g: h },
      );
    for (const s of r.splits)
      if (s.a === h || s.b === h) add(this.splitText(s), { g: s.a === h ? s.b : s.a, push: 1 });
      else if (mine(s.a) || mine(s.b)) add(this.splitText(s), { g: mine(s.a) ? s.a : s.b, quiet: 1 });
    for (const [a, b] of r.pairs) {
      if (a === h || b === h) {
        const o = a === h ? b : a;
        add(`${h.n} i ${o.n} są od dziś parą! ${this.because(h, o)}`, { g: o, push: 1 });
      } else if (mine(a) || mine(b)) {
        const k = mine(a) ? a : b,
          o = k === a ? b : a;
        add(`${k.n}, ${v_(k, 'syn', 'córka')} ${gen(h)}, ma parę. To ${o.n}. ${this.because(k, o)}`, { g: o });
      }
    }
    if (!h.love)
      for (const [a, b] of r.crush) {
        if (a === h && h.told !== b) {
          h.told = b;
          add(
            `${h.n} coraz częściej kręci się koło ${gen(b)}. ${this.likes(h, b) ? charm(h, b) : 'Chyba się ' + v_(h, 'zakochał', 'zakochała') + '.'}`,
            { g: b },
          );
        } else if (b === h && !(h.fans || (h.fans = new Set())).has(a)) {
          h.fans.add(a);
          add(`${a.n} kocha się w kimś po cichu. To ${h.n}.`, { g: a, quiet: 1 });
        }
      }
    for (const x of r.nos) {
      if (x.a === h)
        add(
          `${h.n} ${v_(h, 'zebrał się', 'zebrała się')} na odwagę i ${v_(h, 'wyznał', 'wyznała')} miłość. ${x.b.n} ${v_(x.b, 'odmówił', 'odmówiła')}${x.taken ? ', bo ' + v_(x.b, 'jest już zajęty', 'jest już zajęta') : ''}.`,
          { g: x.b },
        );
      else if (x.b === h)
        add(`${x.a.n} ${v_(x.a, 'wyznał', 'wyznała')} miłość, ale ${h.n} ${v_(h, 'odmówił', 'odmówiła')}.`, {
          g: x.a,
          quiet: 1,
        });
    }
    for (const [a, b] of r.rows)
      if ((a === h || b === h) && h.love) {
        const o = a === h ? b : a,
          low = Math.min(this.tie(a, b), this.tie(b, a)) < 0.35;
        add(
          low
            ? `${h.n} i ${o.n} znów się pokłócili. Nie wiadomo, czy to przetrwają.`
            : `${h.n} i ${o.n} pokłócili się.`,
          { g: o, quiet: !low },
        );
      }
    if (h.lostOn && this.clock - h.lostOn === 3 && !h.love) add(`${h.n} wciąż tęskni za ${ins(h.lost)}.`, { g: h });
    h.pals = h.pals || new Set();
    for (const [b, x] of h.ties)
      if (
        x > 0.65 &&
        !h.pals.has(b) &&
        h.pals.size < 3 &&
        !b.dead &&
        this.age(b) >= ADULT &&
        b !== h.love &&
        !this.close(h, b) &&
        h.eye !== b &&
        this.tie(b, h) > 0.4 &&
        this.clock - (h.palOn || -99) > 7
      ) {
        h.pals.add(b);
        h.palOn = this.clock;
        add(
          h.ex.includes(b)
            ? `${h.n} i ${b.n}, dawna para, są teraz przyjaciółmi.`
            : `${h.n} ${v_(h, 'zaprzyjaźnił', 'zaprzyjaźniła')} się ${ze(ins(b))}.`,
          { g: b },
        );
        break;
      }
    const les = r.learn.filter(x => x.g === h);
    if (les.length)
      add(
        `${h.n} ${v_(h, 'umie', 'umie')} już ${les.map(x => TECH[x.k].how).join(' i ')}. ${v_(les[0].by, 'Nauczył', 'Nauczyła')} ${v_(h, 'go', 'ją')} ${les[0].by.n}.`,
        { g: les[0].by, tech: les[0].k, quiet: 1 },
      );
    r.born.filter(mine).forEach(b => {
      const i = [0, 1, 2, 3, 4].find(i => has(b, i) && !has(b.m, i) && !has(b.p, i)),
        before = h.kids.slice(0, h.kids.indexOf(b)),
        o = b.m === h ? b.p : b.m;
      const what = !before.length
        ? 'pierwsze dziecko'
        : before.some(k => k.f === b.f)
          ? b.f
            ? 'kolejną córkę'
            : 'kolejnego syna'
          : b.f
            ? 'pierwszą córkę'
            : 'pierwszego syna';
      add(
        `${h.n} i ${o.n} mają ${what}. Na imię ${b.f ? 'jej' : 'mu'} ${b.n}.` +
          (i != null ? ` To ${GENES[i].one}, choć żadne z rodziców tak nie wygląda.` : ''),
        { g: b, gene: i, push: before.length ? 0 : 1 },
      );
    });
    const young = r.born.filter(grand),
      older = h.kids.flatMap(k => k.kids).filter(k => !young.includes(k));
    if (young.length && !older.length)
      add(
        `${h.n} ${v_(h, 'został dziadkiem', 'została babcią')}. ${v_(young[0], 'Wnuk', 'Wnuczka')} ma na imię ${young[0].n}.`,
        { g: young[0], push: 1 },
      );
    const far = [
      ...r.died
        .filter(g => !mine(g) && (sib(g) || grand(g)))
        .map(
          g => `${v_(g, 'odszedł', 'odeszła')} ${sib(g) ? v_(g, 'brat', 'siostra') : v_(g, 'wnuk', 'wnuczka')} ${g.n}`,
        ),
      ...r.born.filter(sib).map(g => `${v_(g, 'urodził', 'urodziła')} się ${v_(g, 'brat', 'siostra')} ${g.n}`),
      ...(older.length ? young : young.slice(1)).map(
        g => `${v_(g, 'urodził', 'urodziła')} się ${v_(g, 'wnuk', 'wnuczka')} ${g.n}`,
      ),
    ];
    if (far.length) add(`W rodzinie ${gen(h)}: ${far.join(', ')}.`, { quiet: 1 });
    if (!this.oldTold && this.age(h) >= 30) {
      this.oldTold = true;
      add(
        `${h.n} ma już ${dni(this.age(h))}. To sędziwy wiek.${h.love && this.clock - h.since >= 12 ? ` Od ${this.clock - h.since} dni ${v_(h, 'ma', 'ma')} przy sobie ${acc(h.love)}.` : ''}`,
        { g: h },
      );
    }
  },
};
