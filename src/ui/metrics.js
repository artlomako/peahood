const POSTHOG_KEY = '';
const APP_VERSION = 'dev';
const METRICS_KEY = 'peahood-metrics',
  POSTHOG_URL = 'https://eu.i.posthog.com/batch/',
  UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  UUID_V7_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  EVENTS_PER_REQUEST = 50,
  MAX_HELD_EVENTS = 1000,
  FLUSH_DELAY_MS = 3000,
  CLICK_GUARD_MS = 300,
  SESSION_IDLE_MS = 30 * 60 * 1000,
  SESSION_MAX_MS = 24 * 60 * 60 * 1000,
  CAMPAIGN_PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'],
  CAMPAIGN_VALUE_LENGTH = 100,
  VIEWPORT_WIDTH_STEP = 50,
  TABLET_MIN_VIEWPORT_SIDE = 600,
  MAX_EXCEPTIONS_PER_PAGE = 5,
  EXCEPTION_MESSAGE_LENGTH = 200;
let consent = null,
  playerId = null,
  currentSession = null,
  heldEvents = [],
  eventQueue = [],
  flushTimer = 0,
  visibleSince = Date.now(),
  thinkVisibleMs = 0,
  thinkVisibleSince = null,
  exceptionsTracked = 0;
const uuidFromBytes = bytes => {
  const hex = [...bytes].map(x => x.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
};
const randomUuid = () => {
  try {
    if (crypto.randomUUID) return crypto.randomUUID();
  } catch {}
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  return uuidFromBytes(bytes);
};
const randomUuidV7 = now => {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  for (let i = 5, time = now; i >= 0; i--, time = Math.floor(time / 256)) bytes[i] = time % 256;
  bytes[6] = (bytes[6] & 15) | 112;
  bytes[8] = (bytes[8] & 63) | 128;
  return uuidFromBytes(bytes);
};
const sessionStartedAt = sessionId => parseInt(sessionId.slice(0, 8) + sessionId.slice(9, 13), 16);
const isValidStoredSession = session =>
  !!session &&
  typeof session.id === 'string' &&
  UUID_V7_PATTERN.test(session.id) &&
  Number.isFinite(session.lastEventAt) &&
  session.lastEventAt >= sessionStartedAt(session.id) &&
  session.lastEventAt <= Date.now();
if (POSTHOG_KEY)
  try {
    const stored = JSON.parse(localStorage.getItem(METRICS_KEY));
    if (stored && stored.consent === 'granted' && UUID_PATTERN.test(stored.playerId)) {
      consent = 'granted';
      playerId = stored.playerId;
      if (isValidStoredSession(stored.session))
        currentSession = { id: stored.session.id, lastEventAt: stored.session.lastEventAt };
    } else if (stored && stored.consent === 'declined') consent = 'declined';
  } catch {}
const awaitingConsent = () => !!POSTHOG_KEY && !consent;
const saveConsent = () => {
  try {
    const stored =
      consent === 'granted'
        ? { consent, playerId, ...(currentSession ? { session: currentSession } : {}) }
        : { consent };
    localStorage.setItem(METRICS_KEY, JSON.stringify(stored));
  } catch {}
};
const sessionIdForEvent = now => {
  if (
    !currentSession ||
    now - currentSession.lastEventAt > SESSION_IDLE_MS ||
    now - sessionStartedAt(currentSession.id) >= SESSION_MAX_MS ||
    now < sessionStartedAt(currentSession.id)
  )
    currentSession = { id: randomUuidV7(now), lastEventAt: now };
  else currentSession.lastEventAt = now;
  if (consent === 'granted') saveConsent();
  return currentSession.id;
};
const currentDeviceType = () => {
  if (!matchMedia('(pointer: coarse)').matches) return 'Desktop';
  return Math.min(innerWidth, innerHeight) >= TABLET_MIN_VIEWPORT_SIDE ? 'Tablet' : 'Mobile';
};
const roundedViewportWidth = () => Math.round(innerWidth / VIEWPORT_WIDTH_STEP) * VIEWPORT_WIDTH_STEP;
const commonEventProperties = now => ({
  $session_id: sessionIdForEvent(now),
  $app_version: APP_VERSION,
  $device_type: currentDeviceType(),
  $viewport_width: roundedViewportWidth(),
});
const withoutQueryAndHash = url => {
  try {
    const parsed = new URL(url);
    return `${parsed.protocol}//${parsed.host}${parsed.pathname}`;
  } catch {
    return '';
  }
};
const pageLocationProperties = () => ({
  $current_url: withoutQueryAndHash(location.href),
  $host: location.host,
  $pathname: location.pathname,
});
const referringDomain = () => {
  try {
    const host = document.referrer ? new URL(document.referrer).host : '';
    return host && host !== location.host ? host : '$direct';
  } catch {
    return '$direct';
  }
};
const campaignProperties = () => {
  const params = new URLSearchParams(location.search),
    found = {};
  for (const name of CAMPAIGN_PARAMS) {
    const value = (params.get(name) || '').trim().slice(0, CAMPAIGN_VALUE_LENGTH);
    if (value) found[name] = value;
  }
  return found;
};
const trafficSourceProperties = () => ({ $referring_domain: referringDomain(), ...campaignProperties() });
const initialTrafficSourceProperties = source => {
  const initial = { $initial_referring_domain: source.$referring_domain };
  for (const name of CAMPAIGN_PARAMS) initial[`$initial_${name}`] = source[name] ?? null;
  return initial;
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
const queuedEvent = (event, props, worldSave) => {
  const now = Date.now();
  return {
    event,
    props: { ...props, ...commonEventProperties(now) },
    timestamp: new Date(now).toISOString(),
    worldSave,
  };
};
const track = (event, props = {}, worldSave = S) => {
  if (!POSTHOG_KEY || consent === 'declined') return;
  const queued = queuedEvent(event, props, worldSave);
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
  eventQueue.push(queuedEvent('consent_granted', {}, null), ...heldEvents);
  heldEvents = [];
  flushEvents();
};
const declineConsent = () => {
  if (!awaitingConsent()) return;
  consent = 'declined';
  currentSession = null;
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
  currentSession = null;
  heldEvents = [];
  eventQueue = [];
  clearTimeout(flushTimer);
  flushTimer = 0;
  saveConsent();
  syncWorldId(S);
  save();
};
const trackPageOpened = gameProperties => {
  const source = trafficSourceProperties();
  track('$pageview', { ...pageLocationProperties(), ...source, $set_once: initialTrafficSourceProperties(source) });
  track('game_opened', { ...gameProperties, ...source });
};
const restartThinkTime = () => {
  thinkVisibleMs = 0;
  thinkVisibleSince = document.visibilityState === 'hidden' ? null : Date.now();
};
const pauseThinkTime = () => {
  if (thinkVisibleSince !== null) thinkVisibleMs += Date.now() - thinkVisibleSince;
  thinkVisibleSince = null;
};
const resumeThinkTime = () => {
  if (thinkVisibleSince === null) thinkVisibleSince = Date.now();
};
const takeThinkTimeMs = () => {
  pauseThinkTime();
  const thinkMs = thinkVisibleMs;
  restartThinkTime();
  return thinkMs;
};
const trackVisibilityChange = () => {
  if (document.visibilityState === 'hidden') {
    pauseThinkTime();
    track('tab_hidden', { active_ms: Date.now() - visibleSince });
    flushEvents({ keepalive: true });
  } else {
    visibleSince = Date.now();
    resumeThinkTime();
  }
};
const trackException = ({ type, message, filename, lineno, colno, mechanism }) => {
  if (exceptionsTracked >= MAX_EXCEPTIONS_PER_PAGE) return;
  exceptionsTracked++;
  const frame = {
    platform: 'web:javascript',
    filename: withoutQueryAndHash(filename),
    ...(Number.isInteger(lineno) ? { lineno } : {}),
    ...(Number.isInteger(colno) ? { colno } : {}),
    in_app: true,
  };
  track('$exception', {
    $exception_level: 'error',
    $exception_list: [
      {
        type: type.slice(0, EXCEPTION_MESSAGE_LENGTH),
        value: message.slice(0, EXCEPTION_MESSAGE_LENGTH),
        mechanism: { type: mechanism, handled: false, synthetic: false },
        ...(frame.filename ? { stacktrace: { type: 'raw', frames: [frame] } } : {}),
      },
    ],
  });
};
const exceptionType = thrown => (thrown && typeof thrown.name === 'string' && thrown.name ? thrown.name : 'Error');
const exceptionMessage = (thrown, fallback) =>
  thrown && typeof thrown.message === 'string' ? thrown.message : String(fallback ?? '');
const trackUncaughtError = errorEvent => {
  try {
    trackException({
      type: exceptionType(errorEvent.error),
      message: exceptionMessage(errorEvent.error, errorEvent.message),
      filename: errorEvent.filename,
      lineno: errorEvent.lineno,
      colno: errorEvent.colno,
      mechanism: 'onerror',
    });
  } catch {}
};
const trackUnhandledRejection = rejectionEvent => {
  try {
    const reason = rejectionEvent.reason;
    trackException({
      type: exceptionType(reason),
      message: exceptionMessage(reason, reason),
      mechanism: 'onunhandledrejection',
    });
  } catch {}
};
if (POSTHOG_KEY) {
  addEventListener('error', trackUncaughtError);
  addEventListener('unhandledrejection', trackUnhandledRejection);
}
const openConsentDialog = () => {
  $('dt').textContent = 'Mała prośba';
  $('dn').textContent = '';
  $('db').innerHTML =
    `<p>Cześć, tu Artur, autor gry. Nie wiem jeszcze, czy Osada Groszków jest za trudna, za nudna, czy w sam raz. Twoja gra może mi to powiedzieć: jakie decyzje podejmujesz, kiedy kończysz i czy wracasz. Czy mogę zbierać takie statystyki? Bez imienia, maila i adresu IP. Zdanie zmienisz w każdej chwili.</p>
  <details id="privacy"><summary>Więcej</summary><p>Statystyki zbiera Artur, autor gry, żeby ją ulepszać. Są w nich decyzje podjęte w grze, czas i dni gry, powroty do gry, wersja gry, rodzaj urządzenia i szerokość ekranu, strona, z której wchodzisz, błędy gry oraz losowe identyfikatory gracza, świata i wizyty. Nie ma w nich imienia, maila ani adresu IP. Przetwarza je usługa PostHog, a dane są przechowywane w Unii Europejskiej. Statystyki wyłączysz w każdej chwili w "Więcej > Opinia dla autora".</p></details>`;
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
  document.addEventListener('visibilitychange', trackVisibilityChange);
  const answerWith = decide => () => {
    if (Date.now() - openedAt <= CLICK_GUARD_MS) return;
    decide();
    dlg.close();
  };
  $('consent-yes').onclick = answerWith(grantConsent);
  $('consent-no').onclick = answerWith(declineConsent);
  dlg.addEventListener('close', () => {
    if (dlg.open || $('consent-answers').hidden) return;
    $('consent-answers').hidden = true;
    restartThinkTime();
  });
};
