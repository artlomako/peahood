import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const URL_ = new URL('../dist/index.html', import.meta.url).href;
const browser = await chromium.launch();
const errors = [];
const requests = [];

const open = async (options = {}) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, ...options });
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(String(e)));
  page.on('request', r => requests.push(r.url()));
  await page.goto(URL_, { waitUntil: 'domcontentloaded' });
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
await browser.close();
