const where = g => `<span class="pl ${g.desert ? 'ds' : 'md'}">${g.desert ? 'pustynia' : 'łąka'}</span>`;
const camo = g => {
  const fit = has(g, COLOR) !== g.desert,
    k = has(g, COLOR) ? 'zielony' : 'żółty';
  return `Żyje na ${g.desert ? 'pustyni' : 'łące'}, gdzie ${k} kolor ${fit ? `dobrze ${g.f ? 'ją' : 'go'} ukrywa` : 'rzuca się w oczy'}.`;
};
const harm = (g, s) => {
  const b = w.hurt(g, s);
  return b > 0.3 ? 'bardzo groźna' : b > 0.1 ? 'groźna' : b > 0.05 ? 'mało groźna' : 'prawie niegroźna';
};
const because = (g, s) => {
  const wr = has(g, SKIN),
    badPlace = s < 0 ? g.desert : !g.desert,
    badSkin = s < 0 ? !wr : !!wr;
  const place =
    s < 0
      ? g.desert
        ? 'pustynia wysycha pierwsza'
        : 'ziemia na łące dłużej trzyma wodę'
      : g.desert
        ? 'wydmy leżą wyżej niż staw'
        : 'łąka leży nisko i zalewa ją pierwszą';
  const skin =
    s < 0
      ? wr
        ? 'pomarszczona skóra magazynuje wodę'
        : 'gładka skóra jej nie magazynuje'.replace('jej', g.desert ? 'wody' : 'jej')
      : wr
        ? 'pomarszczona skóra długo nie schnie'
        : 'po gładkiej skórze woda spływa';
  const k = s < 0 ? 'well' : 'dam';
  return `${place}, ${!!badPlace === badSkin ? 'a' : 'ale'} ${skin}.${w.has(k, g.desert) ? ` ${s < 0 ? 'Studnia' : 'Tama'} mocno zmniejsza ryzyko.` : ''}`;
};
const facts = g => {
  const t = w.threats(g),
    bad = t.filter(x => x.p >= 0.1).slice(0, 3),
    good = t.filter(x => x.p < 0.05).map(x => x.acc),
    k = alive_(g.kids),
    f = g.f;
  return (
    `<span class="fx">${w.role(w.last, g)}, ${w.age(g) ? dni(w.age(g)) : 'dziś na świecie'}${w.age(g) >= OLD ? ', sędziwy wiek' : ''}. ${k ? `Ma ${kids_(k)}.` : 'Bez dzieci.'} ${g.love ? `W parze ${ze(ins(g.love))}.` : 'Bez pary.'}</span><span class="fx">${nature(g)}.</span>` +
    `<span class="fx"><b class="bad">Grozi ${f ? 'jej' : 'mu'}:</b> ${bad.map((x, i) => `${x.n} (${i ? '' : 'ginie '}${EVERY[Math.round(1 / x.p)]})`).join(', ') || 'nic szczególnego'}.</span>` +
    (good.length ? `<span class="fx"><b class="good">Dobrze znosi:</b> ${good.join(', ')}.</span>` : '')
  );
};
const heirPick = id =>
  `<div class="heirs">${w.heirs.map((g, i) => `<button data-a="h${i}" id="${id}-heir-${i}">${pea(look(g))}<span><b class="n">${g.n}</b> ${where(g)}${facts(g)}</span></button>`).join('')}</div>`;
let relatives = [],
  traitsOpen = false;
const MAX = 8;
const alive_ = a => a.filter(x => !x.dead).length;
const group = (title, list) => {
  if (!list.length) return '';
  const shown = list.slice(0, MAX);
  return `<h3>${title}</h3><div class="kin">${shown
    .map(g => {
      const i = relatives.push(g) - 1;
      return `<button data-k="${i}" id="kin-${i}" class="${g.dead ? 'gone' : ''}">${pea(look(g))}<span>${g.n}<small>${g.dead ? (g.f ? 'odeszła' : 'odszedł') : w.age(g) ? dni(w.age(g)) : 'dziś na świecie'}</small></span></button>`;
    })
    .join('')}${list.length > MAX ? `<span class="rest">i jeszcze ${list.length - MAX}</span>` : ''}</div>`;
};
const heart = h => {
  const o = h.love;
  if (o) {
    const d = w.clock - h.since,
      t = Math.min(w.tie(h, o), w.tie(o, h));
    return `W parze ${ze(ins(o))} ${d ? `od ${d} ${d === 1 ? 'dnia' : 'dni'}` : 'od dzisiaj'}. ${t > 0.75 ? 'Są nierozłączni.' : t > 0.45 ? 'Dobrze im razem.' : 'Ostatnio się nie układa.'}`;
  }
  if (h.lost && w.clock - h.lostOn < 10)
    return `${v_(h, 'Stracił', 'Straciła')} ${acc(h.lost)} i jeszcze nie ${v_(h, 'doszedł', 'doszła')} do siebie.`;
  if (w.age(h) < ADULT) return 'Jest jeszcze dzieckiem.';
  if (h.eye && !h.eye.dead && h.eye.desert === h.desert) return `Myśli o kimś. To ${h.eye.n}.`;
  return h.ex.length ? `Po rozstaniu ${v_(h, 'jest sam', 'jest sama')}.` : `Nie ma jeszcze pary.`;
};
const foodWord = d => {
  if (!w.alive.some(g => g.desert === d)) return 'nikt nie mieszka';
  const o = w.outlook(d);
  if (w.short[d] > 0) return '<b class="bad">głód</b>';
  if (o.net >= 0)
    return w.food[d] >= w.store(d) * 0.95
      ? '<b class="ok">spichlerze pełne</b>'.replace('spichlerze', 'zapasy')
      : '<b class="ok">jedzenia przybywa</b>';
  return o.days <= 8 ? `<b class="bad">głód za ok. ${dni(o.days)}</b>` : '<b>jedzenia powoli ubywa</b>';
};
const foodCard = d => {
  const o = w.outlook(d),
    kids = w.alive.filter(g => g.desert === d && w.age(g) < ADULT).length,
    all = w.alive.filter(g => g.desert === d).length,
    g = Math.round(o.gives),
    e = Math.round(o.eats),
    better = [-1, 1]
      .map(v => [v, w.outlook(d, Math.max(-3, Math.min(3, w.water + v))).gives])
      .sort((a, b) => b[1] - a[1])[0];
  $('dt').textContent = d ? 'Jedzenie na pustyni' : 'Jedzenie na łące';
  $('dn').textContent = '';
  const bar = (n, c, t) =>
    `<div class="fb"><span style="width:${Math.max(4, (100 * n) / Math.max(g, e, 1)).toFixed(0)}%;background:var(--${c})"></span></div><p>${t}</p>`;
  $('db').innerHTML =
    bar(g, 'wet', `Dziennie rośnie <b>${porcje(g)}</b>.`) +
    bar(e, 'dry', `Dziennie znika <b>${porcje(e)}</b>. Mieszka tu ${groszki(all)}, dzieci jedzą połowę.`) +
    `<div class="tr"><p>${w.short[d] > 0 ? 'Trwa głód. Codziennie ktoś może go nie przeżyć, najczęściej dzieci i najstarsi.' : o.net >= 0 ? `W zapasie jest ${porcje(Math.round(w.food[d]))}, na razie przybywa.` : `W zapasie jest ${porcje(Math.round(w.food[d]))}. ${o.days > 20 ? 'Ubywa tak wolno, że wystarczy na długo.' : `Jeśli nic się nie zmieni, głód zacznie się za ok. ${dni(o.days)}.`}`}</p>
    <p><b>Co możesz zrobić:</b> ${better[1] > o.gives + 1 ? `głosować na ${better[0] < 0 ? 'słońce' : 'deszcz'}. Będzie rosło ${porcje(Math.round(better[1]))} zamiast ${g}.` : 'pogoda jest już dla tej krainy najlepsza. Więcej da się zyskać tylko dzięki uprawie albo sprawom dnia.'}</p>${w.has('farm', d) ? '' : '<p>Uprawa ziemi dałaby o połowę więcej, ale nikt tu jeszcze jej nie zna.</p>'}</div>`;
  $('ok').hidden = false;
  $('ok').textContent = 'Zamknij';
  openedAt = Date.now();
  dlg.showModal();
};
const porcje = n => n + ' ' + plural(n, 'porcja', 'porcje', 'porcji');
const techs = () => {
  const any = TK.filter(k => w.first && w.first[k]);
  $('tech').innerHTML =
    `<h2>Co wymyśliły Groszki</h2><p>${any.length ? `Odkryte: ${any.length} z ${TK.length}. Wiedza żyje tak długo, jak ktoś ją pamięta.` : 'Na razie nic. Pierwsze pomysły rodzą się zwykle po stracie.'}</p><div id="tiles">${TK.map(
      k => {
        if (!any.includes(k)) return `<button class="no" disabled><span>?</span>nieodkryte</button>`;
        const at = [0, 1].filter(d => w.has(k, d)),
          n = w.alive.filter(g => g.know.has(k)).length;
        return `<button data-t="${k}">${icon(k)}${cap(TECH[k].n)}<small>${at.length === 2 ? 'łąka i pustynia' : at.length ? (at[0] ? 'pustynia' : 'łąka') : n ? `${n === 1 ? 'zna 1 Groszek' : 'zna ' + groszki(n)}` : 'zapomniane'}</small></button>`;
      },
    ).join('')}</div>`;
};
const techCard = k => {
  const T = TECH[k],
    f = w.first && w.first[k];
  $('dt').textContent = cap(T.n);
  $('dn').textContent = '';
  const row = d => {
    const n = w.knowers(k, d).length;
    return `<p><b>${d ? 'Pustynia' : 'Łąka'}:</b> ${w.has(k, d) ? `działa, umie to ${groszki(n)}.` : n ? `jeszcze nie działa. Umie to ${groszki(n)}, a potrzeba sześciu.` : 'nikt tego nie umie.'}</p>`;
  };
  $('db').innerHTML =
    `<div class="ti">${icon(k)}<div><p>${T.what}</p></div></div><div class="tr">${f ? `<p>${v_(f.g, 'Wymyślił', 'Wymyśliła')} to ${f.g.n}, dzień ${f.day}.</p>` : ''}${row(0)}${row(1)}</div>`;
  $('ok').hidden = false;
  $('ok').textContent = 'Zamknij';
  openedAt = Date.now();
  dlg.showModal();
};
const portrait = g => {
  const k = w.kin(g),
    n = k.kids.length;
  $('dt').textContent = g.n;
  $('dn').textContent =
    g === w.hero.love
      ? v_(g, 'ukochany', 'ukochana')
      : w.hero.pals && w.hero.pals.has(g) && /daleki|daleka/.test(w.role(w.hero, g))
        ? v_(g, 'przyjaciel', 'przyjaciółka')
        : w.role(w.hero, g).replace(/^dalek.*/, '');
  $('db').innerHTML =
    `<div class="e">${pea(look(g))}<div><p>${g.dead ? `${g.f ? 'Odeszła' : 'Odszedł'}. ${why_(g, g.end)}` : `${w.age(g) ? `Ma ${dni(w.age(g))}.` : `Urodził${g.f ? 'a' : ''} się dzisiaj.`} Mieszka na ${g.desert ? 'pustyni' : 'łące'}.`}</p><p>${n ? `Dzieci: ${n}, żyje ${alive_(k.kids)}.` : 'Nie ma dzieci.'.replace('Nie ma', g.dead ? (g.f ? 'Nie miała' : 'Nie miał') : 'Nie ma')}</p>${g.m ? `<p>Rodzice: ${g.m.n} i ${g.p.n}.</p>` : ''}<p>${nature(g)}.${g.dead ? '' : ' ' + heart(g)}</p>${g.know.size ? `<p>${v_(g, g.dead ? 'Umiał' : 'Umie', g.dead ? 'Umiała' : 'Umie')}: ${[...g.know].map(k => TECH[k].how).join(', ')}.</p>` : ''}</div></div><div class="tr">${[0, 1, 2, 3, 4].map(i => `<p>${trait(g, i)}</p>`).join('')}</div>`;
  $('ok').hidden = false;
  $('ok').textContent = 'Zamknij';
  openedAt = Date.now();
  dlg.showModal();
};
const SHORT = [
  ['żółty', 'zielony'],
  ['gładka', 'pomarszczona'],
  ['długie', 'krótkie'],
  ['długie', 'krótkie'],
  ['duże', 'małe'],
];
const why = y => {
  const i = y.i,
    gene = v => `<i class="gn ${v ? 'weak' : 'strong'}${i ? '' : v ? ' gr' : ' ye'}">${SHORT[i][v]}</i>`;
  const o = (g, who) => {
    const x = (g.a >> i) & 1,
      z = (g.b >> i) & 1;
    return `<div>${pea(g.a & g.b)}<br><b>${g.n}</b><br>${who}${gene(x)}${gene(z)}</div>`;
  };
  const hidden = g => ((g.a ^ g.b) >> i) & 1,
    f = y.c.f,
    text =
      hidden(y.m) && hidden(y.p)
        ? `<p>${y.m.n} i ${y.p.n} mają po jednym silniejszym (${GENES[i].d}) i po jednym słabszym (${GENES[i].r}). Silniejszy wygrywa, a słabszy się ukrywa.</p><p>${y.c.n} ${f ? 'dostała' : 'dostał'} od obojga ten słabszy. Nic go nie przykrywa, więc wreszcie wyszedł na jaw.</p><p>U takich rodziców zdarza się to średnio raz na czworo dzieci.</p>`
        : `<p>Tu nie chodzi tylko o dziedziczenie. Jeden z genów zmienił się przy narodzinach. To rzadka mutacja.</p>`;
  return `<details><summary>Dlaczego?</summary><div class="why">${o(y.m, 'mama')}${o(y.c, 'dziecko')}${o(y.p, 'tata')}<p>Na każdą cechę Groszek ma dwa geny: jeden od mamy, drugi od taty.</p>${text}</div></details>`;
};
const kinfolk = who =>
  `<details><summary>Jak to możliwe?</summary><div class="why"><p>Każdy Groszek ma dwoje rodziców, czworo dziadków i ośmioro pradziadków. Im dalej wstecz, tym więcej przodków, a dawnych Groszków było mało. Dlatego te same powtarzają się w wielu rodzinach.</p><p>Potomek nie musi być podobny. W każdym pokoleniu geny ${who} mieszają się z innymi i część z nich znika po drodze.</p><p>U ludzi jest tak samo. Z modeli naukowców wynika, że wspólny przodek wszystkich żyjących dziś ludzi żył zaledwie kilka tysięcy lat temu.</p></div></details>`;
const line = e =>
  e.tech && !e.quiet
    ? `<div class="e">${icon(e.tech)}<div><p class="${e.big ? 'big' : ''}">${e.t}</p></div></div>`
    : e.v == null
      ? `<p class="${e.big ? 'big' : e.quiet ? 'quiet' : ''}">${e.t}</p>`
      : `<div class="e">${pea(e.v)}<div><p class="${e.quiet ? 'quiet' : ''}">${e.t}</p>${e.why ? why(e.why) : ''}${e.spread ? kinfolk(e.spread) : ''}</div></div>`;
