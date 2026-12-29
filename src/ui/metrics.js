const POSTHOG_KEY = '';
const METRICS_KEY = 'peahood-metrics',
  POSTHOG_URL = 'https://eu.i.posthog.com/batch/',
  UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  EVENTS_PER_REQUEST = 50,
  MAX_HELD_EVENTS = 1000,
  FLUSH_DELAY_MS = 3000,
  CLICK_GUARD_MS = 300;
let consent = null,
  playerId = null,
  heldEvents = [],
  eventQueue = [],
  flushTimer = 0,
  visibleSince = Date.now();
if (POSTHOG_KEY)
  try {
    const stored = JSON.parse(localStorage.getItem(METRICS_KEY));
    if (stored && stored.consent === 'granted' && UUID_PATTERN.test(stored.playerId)) {
      consent = 'granted';
      playerId = stored.playerId;
    } else if (stored && stored.consent === 'declined') consent = 'declined';
  } catch {}
const randomUuid = () => {
  try {
    if (crypto.randomUUID) return crypto.randomUUID();
  } catch {}
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = [...bytes].map(x => x.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};
const awaitingConsent = () => !!POSTHOG_KEY && !consent;
const saveConsent = () => {
  try {
    localStorage.setItem(METRICS_KEY, JSON.stringify(consent === 'granted' ? { consent, playerId } : { consent }));
  } catch {}
};
const syncWorldId = worldSave => {
  if (consent !== 'granted') delete worldSave.worldId;
  else if (!UUID_PATTERN.test(worldSave.worldId)) worldSave.worldId = randomUuid();
  return worldSave.worldId;
};
const postBatch = (batch, { keepalive = false } = {}) => {
  try {
    fetch(POSTHOG_URL, { method: 'POST', keepalive, body: JSON.stringify({ api_key: POSTHOG_KEY, batch }) }).catch(
      () => {},
    );
  } catch {}
};
const toPosthog = queued => ({
  event: queued.event,
  properties: {
    distinct_id: playerId,
    ...(queued.worldSave ? { world_id: syncWorldId(queued.worldSave) } : {}),
    ...queued.props,
    $geoip_disable: true,
  },
  timestamp: queued.timestamp,
});
const flushEvents = ({ keepalive = false } = {}) => {
  clearTimeout(flushTimer);
  flushTimer = 0;
  if (consent !== 'granted') eventQueue = [];
  while (eventQueue.length) postBatch(eventQueue.splice(0, EVENTS_PER_REQUEST).map(toPosthog), { keepalive });
};
const track = (event, props = {}, worldSave = S) => {
  if (!POSTHOG_KEY || consent === 'declined') return;
  const queued = { event, props, timestamp: new Date().toISOString(), worldSave };
  if (consent === 'granted') {
    eventQueue.push(queued);
    if (!flushTimer) flushTimer = setTimeout(flushEvents, FLUSH_DELAY_MS);
  } else if (heldEvents.length < MAX_HELD_EVENTS) heldEvents.push(queued);
};
const grantConsent = () => {
  if (!POSTHOG_KEY || consent === 'granted') return;
  consent = 'granted';
  playerId = randomUuid();
  saveConsent();
  syncWorldId(S);
  save();
  eventQueue.push(
    { event: 'consent_granted', props: {}, timestamp: new Date().toISOString(), worldSave: null },
    ...heldEvents,
  );
  heldEvents = [];
  flushEvents();
};
const declineConsent = () => {
  if (!awaitingConsent()) return;
  consent = 'declined';
  heldEvents = [];
  saveConsent();
  postBatch([
    {
      event: 'consent_declined',
      distinct_id: randomUuid(),
      properties: { $process_person_profile: false, $geoip_disable: true },
    },
  ]);
};
const withdrawConsent = () => {
  if (consent !== 'granted') return;
  consent = 'declined';
  playerId = null;
  heldEvents = [];
  eventQueue = [];
  clearTimeout(flushTimer);
  flushTimer = 0;
  saveConsent();
  syncWorldId(S);
  save();
};
const openConsentDialog = () => {
  $('dt').textContent = 'Mała prośba';
  $('dn').textContent = '';
  $('db').innerHTML =
    `<p>Cześć, tu Artur, autor gry. Nie wiem jeszcze, czy Osada Groszków jest za trudna, za nudna, czy w sam raz. Twoja gra może mi to powiedzieć: jakie decyzje podejmujesz, kiedy kończysz i czy wracasz. Czy mogę zbierać takie statystyki? Bez imienia, maila i adresu IP. Zdanie zmienisz w każdej chwili.</p>
  <details id="privacy"><summary>Więcej</summary><p>Statystyki zbiera Artur, autor gry, żeby ją ulepszać. Są w nich decyzje podjęte w grze, czas i dni gry, powroty do gry oraz losowe identyfikatory gracza i świata. Nie ma w nich imienia, maila ani adresu IP. Przetwarza je usługa PostHog, a dane są przechowywane w Unii Europejskiej. Statystyki wyłączysz w każdej chwili w "Więcej > Opinia dla autora".</p></details>`;
  $('start').hidden = true;
  $('consent-answers').hidden = false;
  $('ok').hidden = true;
  openedAt = Date.now();
  dlg.showModal();
  $('db').scrollTop = 0;
  $('dt').focus();
};
const metricsSwitchHtml = () => {
  const on = consent === 'granted';
  return `<div id="metrics-switch"><p aria-live="polite">Statystyki gry są ${on ? 'włączone' : 'wyłączone'}.</p><button id="metrics-toggle">${on ? 'Wyłącz statystyki' : 'Włącz statystyki'}</button></div>`;
};
const wireMetricsSwitch = () => {
  $('metrics-toggle').onclick = () => {
    if (consent === 'granted') withdrawConsent();
    else grantConsent();
    $('metrics-switch').outerHTML = metricsSwitchHtml();
    wireMetricsSwitch();
    $('metrics-toggle').focus();
  };
};
const setUpMetrics = () => {
  if (!POSTHOG_KEY) return;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      track('tab_hidden', { active_ms: Date.now() - visibleSince });
      flushEvents({ keepalive: true });
    } else visibleSince = Date.now();
  });
  const answerWith = decide => () => {
    if (Date.now() - openedAt <= CLICK_GUARD_MS) return;
    decide();
    dlg.close();
  };
  $('consent-yes').onclick = answerWith(grantConsent);
  $('consent-no').onclick = answerWith(declineConsent);
  dlg.addEventListener('close', () => {
    if (!dlg.open) $('consent-answers').hidden = true;
  });
};
