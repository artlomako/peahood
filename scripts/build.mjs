import { mkdirSync, writeFileSync } from 'node:fs';
import { ROOT, RULES, UI, join, read } from './sources.mjs';

const put = (page, slot, text) => {
  if (page.split(slot).length !== 2) throw new Error(`src/page.html must contain ${slot} exactly once`);
  return page.replace(slot, () => text);
};

let page = read('src/page.html');
page = put(page, '/*STYLE*/', read('src/style.css'));
page = put(page, '/*CODE*/', join([...RULES, ...UI]));

mkdirSync(new URL('dist/', ROOT), { recursive: true });
writeFileSync(new URL('dist/index.html', ROOT), page);
console.log(`dist/index.html: ${Math.round(Buffer.byteLength(page) / 1024)} kB`);
