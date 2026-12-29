import { writeFileSync } from 'node:fs';
import { ROOT } from './sources.mjs';
import { SCENARIOS, goldenRun } from '../tests/support.mjs';

writeFileSync(new URL('tests/golden.json', ROOT), JSON.stringify(SCENARIOS.map(goldenRun), null, 2) + '\n');
console.log(`Wrote ${SCENARIOS.length} fingerprints to tests/golden.json`);
