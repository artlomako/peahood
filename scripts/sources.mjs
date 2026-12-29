import { readFileSync } from 'node:fs';

export const ROOT = new URL('../', import.meta.url);
export const RULES = ['names', 'society', 'telling', 'matters', 'world', 'crowd'].map(n => `src/rules/${n}.js`);
export const UI = [
  'icons',
  'creature',
  'metrics',
  'session',
  'cards',
  'screen',
  'news',
  'tree',
  'scene',
  'controls',
  'welcome',
  'report',
  'main',
].map(n => `src/ui/${n}.js`);

export const POSTHOG_KEY_SLOT = "const POSTHOG_KEY = '';";
export const APP_VERSION_SLOT = "const APP_VERSION = 'dev';";

export const read = path => readFileSync(new URL(path, ROOT), 'utf8');
export const join = paths => paths.map(read).join('\n');
