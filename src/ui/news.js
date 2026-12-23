const dlg = $('dlg');
let openedAt = 0;
const news = away => {
  today = today && today.filter(e => !e.quiet);
  if (!today || !today.length) return;
  $('dt').textContent = away ? 'Wracasz po tygodniu' : `Dzień ${w.day}`;
  $('dn').textContent = 'żyje ' + w.alive.length;
  $('db').innerHTML =
    today
      .map(
        e =>
          `<div class="it${e.warn ? ' warn' + (w.water > 0 ? ' w' : '') : ''}">${e.day ? `<small>Dzień ${e.day}</small>` : ''}${line(e)}</div>`,
      )
      .join('') +
    (w.heirs ? heirPick('d') : '') +
    (last ? `<p id="dv">${verdict(last)}</p>` : '');
  $('ok').hidden = !!w.heirs;
  $('ok').textContent = 'Dalej';
  openedAt = Date.now();
  dlg.showModal();
  $('db').scrollTop = 0;
};
const shut = () => {
  if (Date.now() - openedAt > 300) dlg.close();
};
$('ok').onclick = shut;
$('db').onclick = e => {
  const b = e.target.closest('[data-a]');
  if (b && Date.now() - openedAt > 300) {
    dlg.close();
    act(b.dataset.a);
  }
};
dlg.onclick = e => {
  if (e.target === dlg) shut();
};
