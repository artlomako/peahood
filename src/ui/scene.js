const sv = $('scene'),
  NS = 'http://www.w3.org/2000/svg',
  els = new Map();
let WD = 0;
const hash = (i, k) => (i * (k === 1 ? 0.7548776662 : 0.569840291)) % 1;
const spot = g => {
  const o = g.love;
  if (o && !o.dead && !g.f && o.desert === g.desert) {
    const p = spot(o);
    return { x: p.x + (p.x > WD * 0.93 ? -15 : 15) * (g === w.hero || o === w.hero ? 1.5 : 1), y: p.y + 0.5 };
  }
  const y = 128 + hash(g.id, 1) * 158,
    in_ = Math.abs(y - 205) < 52 ? 0.2 : 0.07,
    u = 0.03 + hash(g.id, 2) * (0.45 - in_);
  return { x: (g.desert ? 1 - u : u) * WD, y };
};
const frame = () => {
  WD = sv.clientWidth || 390;
  sv.setAttribute('viewBox', `0 0 ${WD} 300`);
  const c = WD / 2;
  sv.innerHTML = `<defs>${Array.from({ length: 32 }, (_, v) => `<g id="s${v}">${body(v)}</g>`).join('')}</defs>
  <circle cx="${WD * 0.72}" cy="72" r="24" fill="#ffd34d"/><path d="M0 118Q${WD * 0.18} 78 ${WD * 0.36} 112T${WD * 0.7} 108T${WD} 96V300H0Z" fill="#8fbf7a" opacity=".6"/>
  <path id="mead" d="M0 122Q${WD * 0.25} 100 ${c + 8} 122Q${c - 14} 210 ${c + 6} 300H0Z" style="transition:fill .6s"/><path id="des" d="M${c + 8} 122Q${WD * 0.78} 104 ${WD} 118V300H${c + 6}Q${c - 14} 210 ${c + 8} 122Z" style="transition:fill .6s"/>
  <ellipse cx="${c}" cy="207" rx="${WD * 0.12}" ry="40" fill="#c9a86a"/><ellipse id="pond" cx="${c}" cy="207" fill="#3f9fd0" style="transition:rx .6s,ry .6s"/><g id="crowd"></g><path id="arr" d="M-9 -13H9L0 0Z" fill="#c2402a" stroke="#fffdf4" stroke-width="2.5"/><text id="tag"></text><g font-size="14" font-weight="700" fill="#26301f" style="paint-order:stroke" stroke="#fffdf4" stroke-width="3.5"><text x="12" y="292">łąka</text><text x="${WD - 12}" y="292" text-anchor="end">pustynia</text></g>`;
  els.clear();
};
const scene = () => {
  if (sv.clientWidth !== WD || !$('crowd')) frame();
  const x = w.water,
    cr = $('crowd'),
    dark = getComputedStyle(document.body).color.match(/\d+/)[0] > 128;
  const M = dark
    ? ['#7c7a35', '#6f7d36', '#5b7f38', '#46793a', '#39743c', '#33703f', '#2f6b48', '#2b6552', '#285f5b']
    : ['#d2c25a', '#bcc457', '#a3c557', '#8ac455', '#76bf55', '#66b95a', '#58b266', '#4dab74', '#43a384'];
  const D = dark
    ? ['#a8743c', '#a0733f', '#987343', '#917347', '#8b734b', '#84724f', '#7c7053', '#746e58', '#6c6b5c']
    : ['#efb768', '#eebd70', '#edc379', '#ecc981', '#ebce8a', '#e2cb8b', '#d8c88d', '#cdc48f', '#c2c092'];
  $('mead').setAttribute('fill', M[x + 4]);
  $('des').setAttribute('fill', D[x + 4]);
  const k = 0.25 + ((x + 4) / 8) * 0.95;
  $('pond').setAttribute('rx', WD * 0.12 * k);
  $('pond').setAttribute('ry', 40 * k);
  const now = new Set();
  for (const d of [0, 1])
    for (const k in w.built[d]) {
      const id = k + d;
      now.add(id);
      if (els.has(id)) continue;
      const [u, y] = PLACE[k],
        x = (d ? 1 - u : u) * WD,
        b = document.createElementNS(NS, 'g');
      b.innerHTML = ICON[k];
      b.setAttribute('class', 'g');
      b.style.transform = `translate(${(x - 19).toFixed(1)}px,${y - 35}px) scale(.8)`;
      b._y = y;
      els.set(id, b);
      let a = null;
      for (const c of cr.children)
        if (c._y > y) {
          a = c;
          break;
        }
      cr.insertBefore(b, a);
    }
  for (const g of w.alive) {
    now.add(g.id);
    let u = els.get(g.id);
    const p = spot(g),
      s = (0.062 + (p.y - 128) * 0.00024) * (w.age(g) < ADULT ? 0.62 : 1) * (g === w.hero ? 1.5 : 1);
    if (!u) {
      u = document.createElementNS(NS, 'use');
      u.setAttribute('href', '#s' + look(g));
      u.setAttribute('class', 'g');
      u._y = p.y;
      els.set(g.id, u);
      let a = null;
      for (const c of cr.children)
        if (c._y > p.y) {
          a = c;
          break;
        }
      cr.insertBefore(u, a);
    }
    u.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) scale(${s.toFixed(4)})`;
  }
  for (const [i, u] of els)
    if (!now.has(i)) {
      els.delete(i);
      u.classList.add('out');
      setTimeout(() => u.remove(), 650);
    }
  const t = $('tag'),
    h = w.hero,
    ar = $('arr');
  ar.style.display = h && !cands ? '' : 'none';
  if (h && !cands) {
    const p = spot(h);
    ar.setAttribute('transform', `translate(${p.x} ${p.y - 24})`);
    t.setAttribute('x', Math.min(Math.max(p.x, 34), WD - 34));
    t.setAttribute('y', p.y - 41);
    t.textContent = h.n;
  } else t.textContent = '';
};
