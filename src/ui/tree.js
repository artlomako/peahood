const td = $('tree'),
  ZOOM = [0.55, 0.75, 1];
let zoom = 2,
  dead_ = false,
  people = [];
const pct = x => (x > 0 && x < 0.01 ? 'mniej niż 1%' : (x < 1 && x > 0.99 ? 99 : Math.round(x * 100)) + '%');
const drawTree = () => {
  const z = ZOOM[zoom],
    CW = 78 * z,
    CH = 112 * z,
    roots = w.tree(),
    nodes = [];
  let col = 0,
    deep = 0;
  const place = (n, d) => {
    deep = Math.max(deep, d);
    const kids = n.kids.filter(k => dead_ || k.live);
    n.y = d * CH + 10;
    if (!kids.length) n.x = (col++ + 0.5) * CW;
    else {
      kids.forEach(k => place(k, d + 1));
      n.x = (kids[0].x + kids.at(-1).x) / 2;
    }
    n.shown = kids;
    nodes.push(n);
  };
  roots.forEach(n => place(n, 0));
  const me = nodes.find(n => n.g === w.hero),
    line = new Set();
  for (let n = me; n; n = n.up) line.add(n);
  const W_ = Math.max(col * CW, 80),
    H_ = (deep + 1) * CH + 20,
    pw = 36 * z,
    ph = 50 * z;
  let thin = '',
    thick = '';
  for (const n of nodes)
    for (const k of n.shown) {
      const y0 = n.y + ph + (z < 0.7 ? 2 : 30 * z + 4),
        ym = k.y - 8 * z,
        p = `M${n.x.toFixed(1)} ${y0.toFixed(1)}V${ym.toFixed(1)}H${k.x.toFixed(1)}V${k.y.toFixed(1)}`;
      if (line.has(k)) thick += p;
      else thin += p;
    }
  people = nodes.map(n => n.g);
  const c = $('tc');
  c.style.width = W_ + 'px';
  c.style.height = H_ + 'px';
  c.innerHTML =
    `<svg class="l" width="${W_}" height="${H_}" aria-hidden="true"><path d="${thin}" fill="none" stroke="var(--soft)" stroke-width="1.5" opacity=".6"/><path d="${thick}" fill="none" stroke="#c2402a" stroke-width="3.5"/></svg>` +
    nodes
      .map(
        (n, i) =>
          `<button class="t${n.g.dead ? ' gone' : ''}${n === me ? ' me' : ''}" data-i="${i}" style="left:${n.x.toFixed(1)}px;top:${n.y.toFixed(1)}px;width:${(CW - 4).toFixed(0)}px" aria-label="${n.g.n}"><svg viewBox="-115 -180 230 345" width="${pw}" height="${ph}" aria-hidden="true"><use href="#s${look(n.g)}"/></svg>${z < 0.7 ? '' : `<span>${n.g.n}</span>${z < 1 ? '' : `<small>${n.g.dead ? (n.g.f ? 'odeszła' : 'odszedł') : w.age(n.g) ? dni(w.age(n.g)) : 'dziś'}</small>`}`}</button>`,
      )
      .join('');
  const all = roots.reduce((s, n) => s + n.size, 0),
    live = roots.reduce((s, n) => s + n.live, 0);
  $('tt').textContent = 'Rodzina ' + gen(w.roots[0]);
  const d = w.day - w.since;
  $('tp').textContent =
    `Śledzisz tę rodzinę ${d ? `od ${d} ${d === 1 ? 'dnia' : 'dni'}` : 'od dzisiaj'}. ${plural(all, 'Należał', 'Należały', 'Należało')} do niej ${groszki(all)}, dziś żyje ${live}. Potomkowie ${gen(w.roots[0])} to ${pct(w.share())} świata. Czerwona linia prowadzi do: ${w.hero.n}.`;
  $('tall').textContent = dead_ ? 'Ukryj wygasłe' : 'Pokaż wygasłe';
  $('tout').disabled = !zoom;
  $('tin').disabled = zoom === 2;
  return me;
};
const toMe = () => {
  const me = drawTree(),
    t = $('tw');
  if (me) t.scrollTo(me.x - t.clientWidth / 2, me.y - t.clientHeight / 2);
};
const openTree = () => {
  td.showModal();
  toMe();
};
$('tclose').onclick = () => td.close();
$('tme').onclick = toMe;
$('tall').onclick = () => {
  dead_ = !dead_;
  toMe();
};
$('tin').onclick = () => {
  zoom = Math.min(2, zoom + 1);
  toMe();
};
$('tout').onclick = () => {
  zoom = Math.max(0, zoom - 1);
  toMe();
};
$('tc').onclick = e => {
  const b = e.target.closest('[data-i]');
  if (b) portrait(people[b.dataset.i]);
};
