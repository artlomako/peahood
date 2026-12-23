const NAME = ['słońce', 'bez zmian', 'deszcz'],
  WON = ['Wygrało słońce.', 'Większość nie chciała zmian.', 'Wygrał deszcz.'];
const verdict = p => {
  if (p.matter)
    return p.decided
      ? `Twój głos przesądził: ${p.names[p.vote]}. `
      : p.mine === p.vote
        ? `Większość chciała tego co ty: ${p.names[p.vote]}. `
        : `Twój głos: ${p.names[p.mine]}. Wygrało: ${p.names[p.vote]}. `;
  const v = p.vote + 1,
    m = p.mine + 1;
  if (p.decided)
    return [
      'Twój głos przesądził: będzie słońce. ',
      'Twój głos przesądził: pogoda bez zmian. ',
      'Twój głos przesądził: będzie deszcz. ',
    ][v];
  if (p.tie) return `Remis, więc pogoda się nie zmienia. `;
  return v === m ? `Większość chciała tego co ty: ${NAME[v]}. ` : `Twój głos: ${NAME[m]}. ${WON[v]} `;
};
const effect = v => {
  const to = w.water + v;
  if (Math.abs(to) >= EDGE) return to < 0 ? 'przyjdzie susza!' : 'przyjdzie powódź!';
  if (!v) return 'plony jak dziś';
  const up = [0, 1].map(d => w.outlook(d, to).gives - w.outlook(d).gives),
    a = x => (x > 0.5 ? '▲' : x < -0.5 ? '▼' : '=');
  return `łąka ${a(up[0])}<br>pustynia ${a(up[1])}`;
};
const drawButtons = () => {
  const m = w.matter && w.hero && !cands;
  $('ctl').classList.toggle('matter', !!m);
  $('btn').innerHTML = m
    ? w
        .options()
        .map(([l, t], i) => `<button data-m="${i}" id="opt${i}">${l}<small>${t}</small></button>`)
        .join('')
    : [
        [-1, 'Słońce'],
        [0, 'Bez zmian'],
        [1, 'Deszcz'],
      ]
        .map(([v, l]) => [v, l, effect(v)])
        .map(([v, l, t]) => `<button data-v="${v}" id="vote${v}">${l}<small>${t}</small></button>`)
        .join('');
};
const show = () => {
  const n = w.alive.length,
    h = w.hero,
    x = w.water;
  $('cnt').innerHTML = `<b>${groszki(n)}</b><br>dzień ${w.day}`;
  $('dots').innerHTML = [-4, -3, -2, -1, 0, 1, 2, 3, 4]
    .map(
      i =>
        `<span style="${i === x ? `background:var(--${x < 0 ? 'dry' : x > 0 ? 'wet' : 'ink'})` : i && Math.sign(i) === Math.sign(x) && Math.abs(i) < Math.abs(x) ? `background:var(--${x < 0 ? 'dry' : 'wet'});opacity:.45` : ''}"></span>`,
    )
    .join('');
  const top = log[0],
    left = EDGE - Math.abs(x),
    if_ = (k, won, bad) =>
      `Jeśli ${alone ? '' : 'większość '}${k === 1 ? '' : `jeszcze ${k} razy `}${alone ? 'wybierzesz' : 'zagłosuje na'} ${won}, przyjdzie ${bad}.`;
  const lp = last;
  $('say').textContent = !n
    ? 'Świat jest pusty.'
    : cands
      ? 'Najpierw wybierz niżej, kogo będziesz śledzić.'
      : w.heirs
        ? 'Wybierz, za kim idziesz dalej.'
        : w.matter
          ? MATTERS[w.matter.key].ask(w, w.matter)
          : (top && top.nat && x ? (top.nat < 0 ? 'Nocą ubyło wody. ' : 'Nocą przybyło wody. ') : '') +
            (x < 0 ? if_(left, 'słońce', 'susza') : x > 0 ? if_(left, 'deszcz', 'powódź') : 'Wody jest w sam raz.');
  $('ver').textContent = lp && !cands ? verdict(lp) : '';
  $('res').innerHTML =
    lp && !cands
      ? lp.n
          .map((k, i) => {
            const me = lp.mine === (lp.matter ? i : i - 1);
            return k
              ? `<span class="${lp.matter ? 'w' : 'v'}${i}" style="flex:${k} 1 0${me ? ';min-width:70px' : ''}" title="${lp.matter ? lp.names[i] : NAME[i]}: ${k}">${k}${me ? ' z tobą' : ''}</span>`
              : '';
          })
          .join('')
      : '';
  $('mode').textContent = alone ? 'Grasz bez botów. Włącz je' : 'Gra z tobą 40 botów. Wyłącz je';
  drawButtons();
  $('btn')
    .querySelectorAll('button')
    .forEach(b => {
      b.disabled = !!cands || !!w.heirs || !n;
      b.style.opacity = b.disabled ? 0.45 : 1;
    });
  $('week').disabled = !!cands || !!w.heirs || !n;
  $('week').style.opacity = $('week').disabled ? 0.45 : 1;
  if (!n) $('fam').innerHTML = `<b class="n">Koniec tego świata</b><p>Przetrwał ${dni(w.day)}. Zacznij nowy.</p>`;
  else if (cands)
    $('fam').innerHTML =
      `<b class="n">${log.length ? 'Wybierz nową rodzinę' : 'Kogo będziesz śledzić?'}</b><div class="pick">${cands.map((g, i) => `<button data-a="a${i}" id="pick-${i}">${pea(look(g))}${g.n}${where(g)}<small>${dni(w.age(g))}, ${nature(g).toLowerCase()}, ${g.love ? 'w parze' : v_(g, 'samotny', 'samotna')}</small></button>`).join('')}</div>`;
  else if (w.heirs) $('fam').innerHTML = `<b class="n">Za kim pójdziesz dalej?</b>${heirPick('c')}`;
  else {
    const kin = w.kin(h);
    relatives = [];
    const pals = [...(h.pals || [])].filter(x => !x.dead && w.tie(h, x) > 0.3),
      kn = [...h.know];
    $('fam').innerHTML =
      `<div class="row">${pea(look(h))}<div><b class="n">${h.n}</b> ${where(h)}<p>${w.age(h) ? dni(w.age(h)) : 'Urodził' + (h.f ? 'a' : '') + ' się dzisiaj'}. ${nature(h)}.</p><p>${heart(h)}</p><p>${h.desert ? '<b>Chce deszczu:</b> na pustyni rośnie wtedy więcej jedzenia, byle nie za dużo naraz.' : '<b>Chce słońca:</b> na łące rośnie wtedy więcej jedzenia, byle nie za dużo naraz.'}</p></div></div>
    ${kn.length ? `<h3>Umie</h3><div class="know">${kn.map(k => `<button data-t="${k}">${icon(k)}${cap(TECH[k].n)}</button>`).join('')}</div>` : ''}
    <details id="traits"${traitsOpen ? ' open' : ''}><summary>Co ${v_(h, 'mu', 'jej')} grozi?</summary><p>${camo(h)}</p><p><b>Susza ${harm(h, -1)}:</b> ${because(h, -1)}</p><p><b>Powódź ${harm(h, 1)}:</b> ${because(h, 1)}</p>${[ANT, LEGS, EYES].map(i => `<p>${trait(h, i)}</p>`).join('')}</details>
    <button id="open-tree">Drzewo rodziny</button>
    ${group('Para', h.love ? [h.love] : [])}${group('Przyjaciele', pals)}${group('Rodzice', kin.parents)}${group('Dzieci', kin.kids)}${group('Rodzeństwo', kin.siblings)}${group('Wnuki', kin.grand)}`;
  }
  techs();
  $('food').innerHTML = !n
    ? ''
    : [0, 1]
        .map(d => `<button data-f="${d}" id="food-${d}">${d ? 'Pustynia' : 'Łąka'}: ${foodWord(d)}</button>`)
        .join('');
  let out = '',
    q = [];
  const flush = () => {
    if (q.length)
      out += `<p class="gap">${q.length === 1 ? `Dzień ${q[0]} minął spokojnie` : `Dni ${q.at(-1)}-${q[0]} minęły spokojnie`}</p>`;
    q = [];
  };
  for (const d of log.slice(0, 150)) {
    if (!d.e.length) {
      q.push(d.d);
      continue;
    }
    flush();
    out += `<section class="d"><div><h2>${d.d}</h2></div><div>${d.e.map(line).join('')}</div></section>`;
  }
  flush();
  $('log').innerHTML = out;
};
