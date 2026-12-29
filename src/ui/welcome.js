const intro = first => {
  $('dt').textContent = first ? 'Witaj w Osadzie Groszków' : 'Jak grać?';
  $('dn').textContent = '';
  $('db').innerHTML =
    `<div class="hw">${pea(2)}<div><h3>Śledzisz jednego Groszka</h3><p>Potem jego dzieci i wnuki. Nie sterujesz nim: sam się zakochuje, kłóci, ratuje innych i wpada na wynalazki.</p></div></div>
  <div class="hw"><div class="wx"><i class="v0">Słońce</i><i class="v2">Deszcz</i></div><div><h3>Codziennie decydujesz o osadzie</h3><p>Słońce daje jedzenie łące, deszcz pustyni. Gdy jednego jest za dużo, przychodzi susza albo powódź. Strzałki na przyciskach pokażą, komu pomożesz.</p></div></div>
  <div class="hw">${pea(9)}<div><h3>Czasem nie ma dobrej odpowiedzi</h3><p>Jedzenia brakuje. Kto ma jeść pierwszy, dzieci czy dorośli? Oddać zapasy głodnym sąsiadom czy zachować dla swoich?</p></div></div>
  <div class="hw"><div class="sm">${pea(1)}${pea(16)}${pea(4)}${pea(3)}</div><div><h3>Nie tylko ty decydujesz</h3><p>Głosuje z tobą 40 botów. Większość dba o własne rodziny, więc czasem cię przegłosują. Możesz je wyłączyć teraz albo później, pod kartą Groszka.</p></div></div>
  <div class="tr"><p>Jedna decyzja to jeden dzień. Nie ma wygranej ani końca, a gra zapisuje się sama w tej przeglądarce.</p></div>
`;
  $('start').hidden = !first;
  $('ok').hidden = first;
  $('ok').textContent = 'Zamknij';
  openedAt = Date.now();
  dlg.showModal();
  $('db').scrollTop = 0;
};
dlg.addEventListener('close', () => {
  const welcomeClosed = !$('start').hidden;
  $('start').hidden = true;
  if (welcomeClosed && awaitingConsent()) openConsentDialog();
});
const start = bots => {
  dlg.close();
  if (!bots && !alone) act('s');
};
$('with').onclick = () => start(true);
$('solo').onclick = () => start(false);
$('how').onclick = () => intro(false);
