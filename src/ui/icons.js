const ICON = {
  well: '<path d="M10 28h28v14H10z" fill="#9aa3a8"/><path d="M10 34h28M19 28v6M29 28v6M14 34v8M24 34v8M34 34v8" stroke="#6d767c" stroke-width="1.5"/><path d="M13 28V12M35 28V12" stroke="#7a4e24" stroke-width="3"/><path d="M7 14L24 4L41 14Z" fill="#c2543a"/><path d="M24 12v9" stroke="#5b4630" stroke-width="1.5"/><path d="M20 21h8l-1 7h-6z" fill="#8a5a2c"/>',
  dam: '<path d="M2 42V26q22-9 44 0v16z" fill="#8a5a2c"/><path d="M8 25v17M16 22v20M24 21v21M32 22v20M40 25v17" stroke="#5f3c1a" stroke-width="2.5"/><path d="M2 34q22-8 44 0" stroke="#d9a066" stroke-width="3" fill="none"/>',
  fire: '<path d="M10 42l28-6M38 42l-28-6" stroke="#6b431d" stroke-width="5" stroke-linecap="round"/><path d="M24 6q3 9 9 14q6 7 0 14q-4 5-9 5t-9-5q-5-7 1-13q3 3 4 5q0-11 4-20z" fill="#f0772b"/><path d="M24 20q6 7 5 13q-2 5-5 5t-5-5q0-5 5-13z" fill="#ffd34d"/>',
  coat: '<path d="M4 44V10M44 44V10" stroke="#7a4e24" stroke-width="3"/><path d="M4 12q20 7 40 0" stroke="#5b4630" stroke-width="1.5" fill="none"/><path d="M9 15l5-1 4 2 5 0 2 6-4 1v13H11V23l-4-1z" fill="#b5473a"/><path d="M29 16h12v9l-4 1v8h-4v-8l-4-1z" fill="#3f7fb0"/>',
  herbs:
    '<path d="M12 30h24l-3 12H15z" fill="#a9744a"/><path d="M24 30V10M17 30q-1-9-7-12M31 30q1-9 7-12" stroke="#4A7F28" stroke-width="2.5" fill="none"/><circle cx="24" cy="9" r="5" fill="#b678d6"/><circle cx="10" cy="17" r="4" fill="#e7638d"/><circle cx="38" cy="17" r="4" fill="#fff" stroke="#c9c2a4"/>',
  hut: '<path d="M4 42q0-30 20-32q20 2 20 32z" fill="#c99a5b"/><path d="M8 28q16-7 32 0M13 18q11-5 22 0" stroke="#97693a" stroke-width="2" fill="none"/><path d="M18 42V32q6-8 12 0v10z" fill="#4a3018"/>',
  farm: '<path d="M2 42l7-14h30l7 14z" fill="#8a5a2c"/><path d="M12 28L8 42M20 28l-2 14M28 28l2 14M36 28l4 14" stroke="#5f3c1a" stroke-width="2"/><path d="M12 34V20M24 34V16M36 34V20" stroke="#4A7F28" stroke-width="2.5"/><path d="M12 22q-6-1-6-7q6 0 6 7q0-7 6-7q0 6-6 7M24 18q-6-1-6-7q6 0 6 7q0-7 6-7q0 6-6 7M36 22q-6-1-6-7q6 0 6 7q0-7 6-7q0 6-6 7" fill="#7DB84B"/>',
  barn: '<path d="M8 20h32v18H8z" fill="#b5473a"/><path d="M3 22L24 5l21 17z" fill="#7a2f26"/><path d="M11 38v6M37 38v6" stroke="#5b4630" stroke-width="4"/><path d="M18 24h12v14H18z" fill="#f2d9a8"/><path d="M18 24l12 14M30 24L18 38" stroke="#b5473a" stroke-width="2"/>',
  drum: '<path d="M9 18v18q15 9 30 0V18z" fill="#b5473a"/><path d="M9 20l7 18 8-16 8 16 7-18" stroke="#ffd34d" stroke-width="2" fill="none"/><ellipse cx="24" cy="18" rx="15" ry="6" fill="#f7ead0" stroke="#7a4e24" stroke-width="2"/><path d="M20 15L8 4M29 15L41 5" stroke="#7a4e24" stroke-width="3" stroke-linecap="round"/>',
  script:
    '<path d="M8 44V16Q9 5 24 5t16 11v28z" fill="#9aa3a8"/><path d="M15 16h7M27 16h6M15 23h4M23 23h10M15 30h9M28 30h5M15 37h5M24 37h8" stroke="#4d565c" stroke-width="2.5" stroke-linecap="round"/>',
};
const PLACE = {
  well: [0.37, 166],
  dam: [0.4, 262],
  fire: [0.24, 222],
  coat: [0.09, 262],
  herbs: [0.05, 206],
  hut: [0.1, 156],
  farm: [0.28, 150],
  barn: [0.19, 146],
  drum: [0.29, 280],
  script: [0.15, 200],
};
const icon = (k, cls = '') => `<svg viewBox="0 0 48 48" class="${cls}" aria-hidden="true">${ICON[k]}</svg>`;
