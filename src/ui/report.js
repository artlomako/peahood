const VIS = 'peahood-visits',
  visits = () => {
    try {
      const v = JSON.parse(localStorage.getItem(VIS));
      return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    } catch {
      return {};
    }
  };
const visit = () => {
  const d = new Date(),
    k = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'),
    v = visits();
  v[k] = (+v[k] || 0) + 1;
  try {
    localStorage.setItem(VIS, JSON.stringify(v));
  } catch {}
};
$('report').onclick = () => {
  const v = Object.entries(visits())
    .map(([d, n]) => `${d}: ${Number(n) || 0}`)
    .join(', ');
  $('dt').textContent = 'Raport z gry';
  $('dn').textContent = '';
  $('db').innerHTML =
    '<p>Skopiuj raport i wyślij go autorowi razem ze swoją opinią. Jest w nim tylko to, co widzisz niżej: przebieg gry i to, w jakie dni grałeś lub grałaś.</p><textarea id="code" aria-label="Raport z gry" readonly></textarea><div id="wb"><button class="go" id="copy">Kopiuj raport</button></div><p id="cm" aria-live="polite"></p>' +
    (POSTHOG_KEY ? metricsSwitchHtml() : '');
  $('code').value =
    `Osada Groszków, raport\nDzień w grze: ${w.day}, żyje: ${w.alive.length}, ${alone ? 'bez botów' : 'z botami'}\nPierwszy Groszek: ${w.roots ? w.roots[0].n : '-'}, teraz: ${w.hero ? w.hero.n : '-'}\nDecyzje w kolejnych dniach: ${v || '-'}\nKod świata: ${JSON.stringify(S)}`;
  $('copy').onclick = () => copyCode();
  if (POSTHOG_KEY) wireMetricsSwitch();
  $('ok').hidden = false;
  $('ok').textContent = 'Zamknij';
  openedAt = Date.now();
  dlg.showModal();
};
const copyCode = async () => {
  const c = $('code');
  c.select();
  let ok = false;
  try {
    await navigator.clipboard.writeText(c.value);
    ok = true;
  } catch {
    try {
      ok = document.execCommand('copy');
    } catch {}
  }
  $('cm').textContent = ok ? 'Skopiowane.' : 'Zaznaczyłem tekst. Skopiuj go ręcznie.';
};
$('carry').onclick = () => {
  $('dt').textContent = 'Przenieś świat';
  $('dn').textContent = '';
  $('db').innerHTML =
    '<p>Skopiuj ten kod i wklej go w grze na drugim urządzeniu. Tam wróci ten sam świat, dzień i rodzina.</p><textarea id="code" aria-label="Kod świata" spellcheck="false" autocomplete="off"></textarea><div id="cb"><button id="copy">Kopiuj mój świat</button><button id="paste">Wczytaj wklejony kod</button></div><p id="cm" aria-live="polite"></p>';
  $('code').value = JSON.stringify(S);
  let armed = '';
  $('copy').onclick = () => {
    $('code').value = JSON.stringify(S);
    copyCode();
  };
  $('paste').onclick = () => {
    const t = $('code').value.trim(),
      n = parse(t);
    if (!n) {
      $('cm').textContent = 'To nie jest pełny kod świata. Wklej go w całości.';
      return;
    }
    if (JSON.stringify(n) === JSON.stringify(parse(JSON.stringify(S)))) {
      $('cm').textContent = 'To jest świat, w który właśnie grasz.';
      return;
    }
    if (S.acts.length > 3 && armed !== t) {
      armed = t;
      $('cm').textContent = 'Obecny świat zostanie zastąpiony. Naciśnij jeszcze raz, żeby potwierdzić.';
      return;
    }
    dlg.close();
    els.forEach(u => u.remove());
    els.clear();
    begin(n);
    scrollTo(0, 0);
  };
  $('ok').hidden = false;
  $('ok').textContent = 'Zamknij';
  openedAt = Date.now();
  dlg.showModal();
};
