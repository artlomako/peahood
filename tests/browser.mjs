import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

const URL_ = new URL('../dist/index.html', import.meta.url).href;
const browser = await chromium.launch();
const errors = [];
const requests = [];

const open = async (options = {}, url = URL_, context) => {
  context ??= await browser.newContext({ viewport: { width: 390, height: 844 }, ...options });
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(String(e)));
  page.on('request', r => requests.push(r.url()));
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(400);
  return page;
};
const tap = async (page, id) => {
  await page.waitForTimeout(310);
  await page.click(id);
};
const clear = async page => {
  for (let i = 0; i < 2; i++) {
    if (await page.isVisible('#with')) await tap(page, '#with');
    if (await page.isVisible('#d-heir-0')) await tap(page, '#d-heir-0');
    if (await page.isVisible('#ok')) await tap(page, '#ok');
    if (await page.isVisible('#pick-0')) await page.click('#pick-0');
  }
};
const play = async (page, days) => {
  for (let i = 0; i < days; i++) {
    await clear(page);
    await page.click((await page.isVisible('#opt0')) ? `#opt${i % 2}` : ['#vote-1', '#vote0', '#vote1'][i % 3]);
  }
  await clear(page);
};
const state = async page => Promise.all(['#cnt', '#fam', '#log'].map(id => page.innerText(id)));
const check = async (name, run) => {
  await run();
  console.log('ok  ', name);
};

const page = await open();
await check('welcome screen turns bots off', async () => {
  assert.ok(await page.isVisible('#solo'));
  await page.click('#solo');
  assert.match(await page.innerText('#mode'), /bez botów/);
});
await check('game saves and restores after reload', async () => {
  await play(page, 40);
  const before = await state(page);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(400);
  assert.deepEqual(await state(page), before);
  assert.ok(!(await page.isVisible('#with')));
});
await check('report and moving a world to another device', async () => {
  await page.click('#extra summary');
  await page.click('#report');
  assert.match(await page.inputValue('#code'), /^Osada Groszków, raport\nDzień w grze: \d+/);
  await tap(page, '#ok');
  await page.click('#carry');
  const code = await page.inputValue('#code');
  await tap(page, '#ok');
  const other = await open();
  await play(other, 5);
  await other.click('#extra summary');
  await other.click('#carry');
  await other.fill('#code', '{"seed":1,"acts":["<b>"]}');
  await other.click('#paste');
  assert.match(await other.innerText('#cm'), /nie jest pełny kod/);
  await other.fill('#code', code);
  await other.click('#paste');
  await other.click('#paste');
  await other.waitForTimeout(500);
  assert.deepEqual(await state(other), await state(page));
});
await check('family tree, food, help and a week away', async () => {
  await page.click('#open-tree');
  assert.match(await page.innerText('#tp'), /Śledzisz tę rodzinę/);
  await page.click('.t.me');
  await tap(page, '#ok');
  await page.click('#tclose');
  await page.click('#food-0');
  assert.match(await page.innerText('#db'), /Co możesz zrobić/);
  await tap(page, '#ok');
  await page.click('#ask');
  assert.ok(await page.isVisible('#tip'));
  await page.keyboard.press('Escape');
  assert.ok(!(await page.isVisible('#tip')));
  await page.click('#week');
  assert.match(await page.innerText('#db'), /Nie było cię/);
  await clear(page);
});
await check('no errors, horizontal scroll or unknown requests', async () => {
  assert.deepEqual(errors, []);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  const foreign = requests.filter(u => !/^(file|data):|^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u));
  assert.deepEqual(foreign, []);
});

const built = readFileSync(new URL(URL_), 'utf8');
const EMPTY_KEY = 'const POSTHOG_KEY = "";';
assert.equal(built.split(EMPTY_KEY).length, 2, 'build without POSTHOG_KEY before the browser test');
const pageWithTestKey = join(mkdtempSync(join(tmpdir(), 'peahood-')), 'index.html');
writeFileSync(
  pageWithTestKey,
  built.replace(EMPTY_KEY, () => 'const POSTHOG_KEY = "phc_test";'),
);
const openWithMetrics = async (options = {}, query = '') => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, ...options });
  const sentEvents = [];
  await context.route('https://eu.i.posthog.com/**', route => {
    sentEvents.push(...JSON.parse(route.request().postData()).batch);
    route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, body: '{"status":"Ok"}' });
  });
  const page = await open({}, pathToFileURL(pageWithTestKey).href + query, context);
  return { page, sentEvents };
};
const storedConsent = page => page.evaluate(() => JSON.parse(localStorage.getItem('peahood-metrics')));
const hideTab = page =>
  page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });

await check('consent dialog follows the welcome and a refusal by keyboard sends one personless event', async () => {
  const { page, sentEvents } = await openWithMetrics({ colorScheme: 'dark' });
  assert.ok(!(await page.isVisible('#consent-answers')));
  await page.waitForTimeout(310);
  await page.focus('#with');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#consent-answers', { state: 'visible' });
  assert.equal(await page.innerText('#dt'), 'Mała prośba');
  assert.ok(!(await page.isVisible('#with')));
  assert.match(await page.innerText('#db'), /^Cześć, tu Artur, autor gry\./);
  await page.click('#privacy summary');
  assert.match(await page.innerText('#privacy'), /PostHog/);
  const sizes = await page.$$eval('#consent-answers button', bs => bs.map(b => [b.offsetWidth, b.offsetHeight]));
  assert.equal(sizes.length, 2);
  assert.deepEqual(sizes[0], sizes[1]);
  assert.ok(sizes[0][1] >= 44);
  await page.waitForTimeout(310);
  await page.focus('#consent-no');
  await page.keyboard.press('Enter');
  assert.ok(!(await page.isVisible('#dlg')));
  await page.waitForTimeout(300);
  assert.deepEqual(
    sentEvents.map(e => e.event),
    ['consent_declined'],
  );
  assert.deepEqual(await storedConsent(page), { consent: 'declined' });
  await play(page, 3);
  await hideTab(page);
  await page.waitForTimeout(300);
  assert.equal(sentEvents.length, 1);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  await page.context().close();
});

await check('unanswered consent is asked again on load, and the report can turn it off', async () => {
  const { page, sentEvents } = await openWithMetrics({ isMobile: true, hasTouch: true }, '?utm_source=test#top');
  await tap(page, '#with');
  await page.waitForSelector('#consent-answers', { state: 'visible' });
  await page.keyboard.press('Escape');
  assert.ok(!(await page.isVisible('#dlg')));
  await play(page, 3);
  assert.equal(await storedConsent(page), null);
  const acts = await page.evaluate(() => JSON.parse(localStorage.getItem('peahood-world')).acts.length);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(400);
  assert.ok(!(await page.isVisible('#with')));
  assert.equal(await page.innerText('#dt'), 'Mała prośba');
  assert.equal(sentEvents.length, 0);
  await tap(page, '#consent-yes');
  assert.ok(!(await page.isVisible('#dlg')));
  await page.waitForTimeout(500);
  await play(page, 2);
  await page.evaluate(() =>
    dispatchEvent(
      new ErrorEvent('error', {
        error: new RangeError('metrics browser test'),
        filename: `${location.href.split('?')[0]}?utm_source=x#top`,
        lineno: 7,
        colno: 3,
      }),
    ),
  );
  await hideTab(page);
  await page.waitForTimeout(300);
  const { playerId, session } = await storedConsent(page);
  const { worldId } = await page.evaluate(() => JSON.parse(localStorage.getItem('peahood-world')));
  assert.deepEqual(
    sentEvents.map(e => e.event),
    ['consent_granted', '$pageview', 'game_opened', 'decision_made', 'decision_made', '$exception', 'tab_hidden'],
  );
  assert.ok(sentEvents.every(e => e.properties.distinct_id === playerId && e.properties.$geoip_disable === true));
  assert.ok(sentEvents.slice(1).every(e => e.properties.world_id === worldId));
  assert.match(session.id, /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  for (const { properties } of sentEvents) {
    assert.equal(properties.$session_id, session.id);
    assert.match(properties.$app_version, /^([0-9a-f]{7}|dev)$/);
    assert.equal(properties.$device_type, 'Mobile');
    assert.equal(properties.$viewport_width, 400);
  }
  const [, pageview, opened, decision] = sentEvents;
  assert.equal(pageview.properties.$current_url, pathToFileURL(pageWithTestKey).href);
  assert.equal(pageview.properties.$referring_domain, '$direct');
  assert.equal(pageview.properties.utm_source, 'test');
  assert.equal(pageview.properties.$set_once.$initial_utm_source, 'test');
  assert.equal(opened.properties.acts, acts);
  assert.equal(opened.properties.utm_source, 'test');
  assert.ok(Number.isInteger(decision.properties.think_ms) && decision.properties.think_ms >= 450);
  const [exception] = sentEvents[5].properties.$exception_list;
  assert.equal(exception.type, 'RangeError');
  assert.equal(exception.value, 'metrics browser test');
  assert.equal(exception.stacktrace.frames[0].filename, pathToFileURL(pageWithTestKey).href);
  assert.equal(exception.stacktrace.frames[0].lineno, 7);
  await page.click('#extra summary');
  await page.click('#report');
  assert.match(await page.innerText('#metrics-switch'), /włączone/);
  await tap(page, '#metrics-toggle');
  assert.match(await page.innerText('#metrics-switch'), /wyłączone/);
  assert.deepEqual(await storedConsent(page), { consent: 'declined' });
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('peahood-world')).worldId), undefined);
  await page.context().close();
});

await check('no errors with metrics enabled', async () => {
  assert.deepEqual(errors, []);
});

await browser.close();
