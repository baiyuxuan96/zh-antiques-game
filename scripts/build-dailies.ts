// Freezes daily challenges into public/data/dailies.json, from DAILY_EPOCH up to 60 days ahead.
// Existing dates are NEVER rewritten, so past (and already-published upcoming) challenges stay stable
// when the object pool grows. Only new dates are computed from the current pool.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './ingest/http';
import { chinaDate, dateOfDay, dayNumber, makeDailySelector } from '../shared/daily';

const indexFile = join(ROOT, 'public', 'data', 'index.json');
const outFile = join(ROOT, 'public', 'data', 'dailies.json');
const index = JSON.parse(readFileSync(indexFile, 'utf8'));
const ids = new Set(index.objects.map((o: any) => o.id));
const existing: Record<string, string[]> = existsSync(outFile) ? JSON.parse(readFileSync(outFile, 'utf8')) : {};
const selector = makeDailySelector(index.objects);

const last = dayNumber(chinaDate()) + 60;
let added = 0;
for (let n = 0; n <= last; n++) {
  const date = dateOfDay(n);
  const prior = existing[date];
  if (prior && prior.every((id) => ids.has(id))) continue;
  if (prior) console.warn(`${date}: frozen challenge references objects no longer in the dataset — recomputing`);
  existing[date] = selector.select(date);
  added++;
}
writeFileSync(outFile, JSON.stringify(existing, null, 0));
console.log(`dailies: ${Object.keys(existing).length} dates (${added} new)`);
