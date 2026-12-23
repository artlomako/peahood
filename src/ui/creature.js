const $ = i => document.getElementById(i),
  K = '#2E2A24',
  YE = ['#F2C53D', '#C98F14'],
  GR = ['#7DB84B', '#4A7F28'];
const body = v => {
  const [f, s] = v & 1 ? GR : YE,
    L = v & 8 ? 22 : 62,
    e = v & 16 ? 11 : 25;
  let o = '';
  for (const d of [-1, 1]) {
    const q =
      v & 4
        ? [`M${d * 28} -88Q${d * 30} -104 ${d * 38} -112`, d * 38, -112]
        : [`M${d * 28} -88C${d * 34} -140 ${d * 62} -165 ${d * 84} -158`, d * 84, -158];
    o += `<path d="M${d * 34} 80V${92 + L}h${d * 16}" fill="none" stroke="${s}" stroke-width="15"/><path d="${q[0]}" fill="none" stroke="${s}" stroke-width="9"/><circle cx="${q[1]}" cy="${q[2]}" r="12" fill="${s}"/>`;
  }
  if (v & 2) {
    let q = '';
    for (let i = 0; i < 88; i++) {
      const a = (Math.PI * i) / 44,
        r = 97 + 6 * Math.cos(11 * a);
      q += `${(r * Math.cos(a)).toFixed(0)},${(r * Math.sin(a)).toFixed(0)} `;
    }
    o += `<polygon points="${q}" fill="${f}" stroke="${s}" stroke-width="6"/><path d="M-78 -28q14 -14 26 -34M78 -28q-14 -14 -26 -34M-76 34q18 8 26 30M76 34q-18 8 -26 30M-22 74q22 -10 44 0" fill="none" stroke="${s}" stroke-width="6"/>`;
  } else
    o += `<circle r="100" fill="${f}" stroke="${s}" stroke-width="6"/><path d="M-70 -34Q-58 -62 -34 -72" stroke="#fff" stroke-width="11" fill="none" opacity=".6"/>`;
  for (const d of [-1, 1])
    o += `<circle cx="${d * 36}" cy="-6" r="${e}" fill="${K}"/><circle cx="${d * 36 + e * 0.3}" cy="${-6 - e * 0.35}" r="${e * 0.32}" fill="#fff"/>`;
  return `<g stroke-linecap="round" stroke-linejoin="round">${o}<path d="M-13 34Q0 46 13 34" fill="none" stroke="${K}" stroke-width="6"/></g>`;
};
const pea = v => `<svg viewBox="-115 -180 230 345" aria-hidden="true">${body(v)}</svg>`;
