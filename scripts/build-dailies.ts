// Freezes daily challenges into public/data/dailies.json, from DAILY_EPOCH up to 60 days ahead.
// Existing dates are NEVER rewritten, so past (and already-published upcoming) challenges stay stable
// when the object pool grows. Only new dates are computed from the current pool.

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './ingest/http';
import { chinaDate, dateOfDay, dayNumber, makeDailySelector, TIME_ONLY_POSITIONS } from '../shared/daily';

const indexFile = join(ROOT, 'public', 'data', 'index.json');
const outFile = join(ROOT, 'public', 'data', 'dailies.json');
const index = JSON.parse(readFileSync(indexFile, 'utf8'));
// Time-only rounds draw from the chronology-only index as well.
index.objects.push(...JSON.parse(readFileSync(join(ROOT, 'public', 'data', 'index-chronology.json'), 'utf8')).objects);
const ids = new Set(index.objects.map((o: any) => o.id));
const existing: Record<string, string[]> = existsSync(outFile) ? JSON.parse(readFileSync(outFile, 'utf8')) : {};
const selector = makeDailySelector(index.objects);

const last = dayNumber(chinaDate()) + 60;
let added = 0;
for (let n = 0; n <= last; n++) {
  const date = dateOfDay(n);
  const prior = existing[date];
  if (prior && prior.every((id) => ids.has(id))) continue;
  if (prior && date <= chinaDate()) {
    // A published challenge keeps every object that still exists, in place. An object that was withdrawn
    // (e.g. its image turned out to be a placeholder) is replaced in its own slot by one of the same kind,
    // so a game in progress can swap it without disturbing rounds already played.
    const used = new Set(prior);
    const fixed = prior.map((id, i) => {
      if (ids.has(id)) return id;
      const timeOnly = TIME_ONLY_POSITIONS.includes(i);
      for (let k = 1; k < 500; k++) {
        const alt = selector.select(dateOfDay(dayNumber(date) + 100000 * k));
        const pick = timeOnly ? alt[i] : alt.find((x, j) => !TIME_ONLY_POSITIONS.includes(j) && !used.has(x));
        if (pick && !used.has(pick)) { used.add(pick); return pick; }
      }
      throw new Error(`${date}: no replacement found for ${id}`);
    });
    console.warn(`${date}: published challenge — replaced withdrawn ${prior.filter((id) => !ids.has(id)).join(', ')} → ${fixed.filter((id) => !prior.includes(id)).join(', ')}`);
    existing[date] = fixed;
    added++;
    continue;
  }
  if (prior) console.warn(`${date}: upcoming challenge references objects no longer in the dataset — recomputing`);
  existing[date] = selector.select(date);
  added++;
}
writeFileSync(outFile, JSON.stringify(existing, null, 0));
console.log(`dailies: ${Object.keys(existing).length} dates (${added} new)`);
