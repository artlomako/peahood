const tip = o => {
  $('tip').hidden = !o;
  $('ask').setAttribute('aria-expanded', o);
};
let mouse = false;
$('help').onpointerenter = e => {
  mouse = e.pointerType === 'mouse';
  if (mouse) tip(true);
};
$('help').onpointerleave = e => {
  if (e.pointerType === 'mouse') tip(false);
};
$('ask').onclick = e => {
  if (mouse && e.detail) tip(true);
  else tip($('tip').hidden);
};
addEventListener('pointerdown', e => {
  if (!$('help').contains(e.target)) tip(false);
});
addEventListener('keydown', e => {
  if (e.key === 'Escape') tip(false);
});
const fresh = () => ({ seed: Math.floor(Math.random() * 2 ** 31), acts: [], v2From: 0, v3From: 0 });
let sure = 0;
$('fresh').onclick = () => {
  if (S.acts.length > 3 && !sure) {
    sure = 1;
    $('fresh').textContent = 'Na pewno? Ten świat zniknie';
    setTimeout(() => {
      sure = 0;
      $('fresh').textContent = 'Nowy świat';
    }, 4000);
    return;
  }
  sure = 0;
  $('fresh').textContent = 'Nowy świat';
  begin(fresh());
  save();
};
const old = load();
begin(old || fresh());
track('game_opened', { seed: S.seed, acts: S.acts.length });
setUpMetrics();
if (!old || !old.acts.length) intro(true);
else if (awaitingConsent()) openConsentDialog();
const ro = new ResizeObserver(() => {
  if (sv.clientWidth !== WD) scene();
});
ro.observe(sv);
new MutationObserver(scene).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
