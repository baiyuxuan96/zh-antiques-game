// Fetch one museum's records and write them, adapted to the common SourceRecord format,
// to data/raw/<museum>/records.json.   Usage: tsx scripts/ingest/run.ts <cma|met|fsg|npm> [--max N]

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { rawDir } from './http';
import { adaptCma, fetchCma, isCmaChinese } from './adapters/cma';
import { adaptMet, fetchMet, isMetChinese } from './adapters/met';
import { adaptFsg, isFsgChinese, readFsg } from './adapters/fsg';
import { adaptNpm, fetchNpm } from './adapters/npm';
import { adaptAic, fetchAic, isAicChinese } from './adapters/aic';
import type { SourceRecord } from './source';

const museum = process.argv[2];
const maxIdx = process.argv.indexOf('--max');
const max = maxIdx > 0 ? +process.argv[maxIdx + 1] : Infinity;

async function main() {
  let records: SourceRecord[] = [];
  switch (museum) {
    case 'cma': records = (await fetchCma()).filter(isCmaChinese).map(adaptCma); break;
    case 'met': records = (await fetchMet(max)).filter(isMetChinese).map(adaptMet); break;
    case 'fsg': records = readFsg().filter(isFsgChinese).map(adaptFsg); break;
    case 'npm': records = (await fetchNpm()).map(adaptNpm); break;
    case 'aic': records = (await fetchAic()).filter(isAicChinese).map(adaptAic); break;
    default: throw new Error('usage: run.ts <cma|met|fsg|npm|aic>');
  }
  mkdirSync(rawDir(museum), { recursive: true });
  writeFileSync(join(rawDir(museum), 'records.json'), JSON.stringify(records));
  console.log(`${museum}: wrote ${records.length} source records`);
}

main().catch((e) => { console.error(e); process.exit(1); });
