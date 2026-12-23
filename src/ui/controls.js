$('btn').onclick = e => {
  const b = e.target.closest('button');
  if (b) act(b.dataset.m ? 'm' + b.dataset.m : +b.dataset.v);
};
$('food').onclick = e => {
  const b = e.target.closest('[data-f]');
  if (b) foodCard(+b.dataset.f);
};
$('tech').onclick = e => {
  const b = e.target.closest('[data-t]');
  if (b) techCard(b.dataset.t);
};
$('fam').onclick = e => {
  const tb = e.target.closest('[data-t]');
  if (tb) return techCard(tb.dataset.t);
  const k = e.target.closest('[data-k]');
  if (k) return portrait(relatives[k.dataset.k]);
  if (e.target.closest('#open-tree')) return openTree();
  const b = e.target.closest('[data-a]');
  if (b) act(b.dataset.a);
};
$('week').onclick = () => act('w');
$('fam').addEventListener(
  'toggle',
  e => {
    if (e.target.id === 'traits') traitsOpen = e.target.open;
  },
  true,
);
$('mode').onclick = () => act('s');
