import { mkdirSync, writeFileSync } from 'node:fs';
import { APP_VERSION_SLOT, POSTHOG_KEY_SLOT, ROOT, RULES, UI, join, read } from './sources.mjs';

const put = (page, slot, text) => {
  if (page.split(slot).length !== 2) throw new Error(`the page must contain ${slot} exactly once`);
  return page.replace(slot, () => text);
};

let page = read('src/page.html');
page = put(page, '/*STYLE*/', read('src/style.css'));
const posthogKey = process.env.POSTHOG_KEY ?? '';
if (!/^[\w-]*$/.test(posthogKey)) throw new Error('POSTHOG_KEY may contain only letters, digits, _ and -');
const appVersion = (process.env.APP_VERSION || 'dev').slice(0, 7);
if (!/^([0-9a-f]{7}|dev)$/.test(appVersion)) throw new Error('APP_VERSION must be a lowercase git commit hash or dev');
page = put(page, '/*CODE*/', join([...RULES, ...UI]));
page = put(page, POSTHOG_KEY_SLOT, `const POSTHOG_KEY = ${JSON.stringify(posthogKey)};`);
page = put(page, APP_VERSION_SLOT, `const APP_VERSION = ${JSON.stringify(appVersion)};`);

mkdirSync(new URL('dist/', ROOT), { recursive: true });
writeFileSync(new URL('dist/index.html', ROOT), page);
console.log(`dist/index.html: ${Math.round(Buffer.byteLength(page) / 1024)} kB`);
