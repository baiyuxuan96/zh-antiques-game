// Normalises every museum's cached SourceRecords and writes the playable dataset:
//   public/data/index.json          compact index used for selection and filtering
//   public/data/objects/NN.json     full object records, sharded by a stable hash of the id
//   data/reports/quality.json       counts + rejection reasons + samples (for review)
//   docs/DATA_REPORT.md             human-readable summary of the same

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { normalize, type Rejection } from './ingest/normalize';
import type { SourceRecord } from './ingest/source';
import { ROOT, rawDir } from './ingest/http';
import type { GameObject, IndexEntry, MuseumId } from '../shared/types';
import { PERIOD_BY_ID, ancestry } from '../shared/periods';
import { PLACE_BY_ID } from '../shared/gazetteer';

import { SHARDS, shardOf } from '../shared/shards';

/** Time-only rounds should show a real work, not packaging or fittings (silk wrappers, stands, covers …). */
const ACCESSORY = /(錦袱|綾套|袱$|囊$|錦匣|木匣|木座|座架|底座|插屏座|墊|套盒|wrapper|stand for|cover for|box for|case for)/i;
function timeOnlySuitable(o: GameObject): boolean {
  if (o.category === 'decorative' || o.category === 'stone') return false;
  const title = `${o.title['zh-Hant'] ?? ''} ${o.title.en ?? ''}`;
  return !ACCESSORY.test(title);
}

const MUSEUMS: MuseumId[] = ['npm', 'cma', 'met', 'fsg', 'aic'];
const BASIS_CODE: Record<GameObject['geo']['basis'], string> = {
  'museum-origin': 'o', 'museum-culture': 'c', 'kiln-attribution': 'k', 'workshop-attribution': 'w', 'artist-activity': 'a', 'museum-description': 'd', none: 'n',
};

/** Catches the same object appearing twice (e.g. via two aggregators). Only used when real measurements exist:
 *  NPM has many records with dimensions "待測量" (to be measured), which would otherwise collide. */
function fingerprint(o: GameObject): string | null {
  const t = (o.title.en ?? o.title['zh-Hant'] ?? '').toLowerCase().replace(/[^a-z0-9一-鿿]/g, '');
  const d = (o.dimensions ?? '').replace(/[^0-9.]/g, '').slice(0, 12);
  if (d.length < 2) return null;
  return `${t}|${o.date.earliest}|${o.date.latest}|${d}`;
}

function main() {
  const objects: GameObject[] = [];
  const report: any = { generated: new Date().toISOString(), museums: {}, rejections: {}, samples: {}, duplicates: [] };
  const seen = new Map<string, string>();

  for (const m of MUSEUMS) {
    const file = join(rawDir(m), 'records.json');
    if (!existsSync(file)) { report.museums[m] = { status: 'not ingested' }; continue; }
    const recs: SourceRecord[] = JSON.parse(readFileSync(file, 'utf8'));
    const stats = { source: recs.length, full: 0, chronologyOnly: 0, rejected: 0, byPrecision: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } as Record<number, number>, byBasis: {} as Record<string, number> };
    const rej: Record<string, number> = {};
    for (const r of recs) {
      const res = normalize(r);
      if (!res.object) {
        stats.rejected++; rej[res.reject!] = (rej[res.reject!] ?? 0) + 1;
        (report.samples[`${m}:${res.reject}`] ??= []).length < 5 && report.samples[`${m}:${res.reject}`].push(`${r.titleEn ?? r.titleZhHant} :: ${res.detail ?? ''}`);
        continue;
      }
      const o = res.object;
      const key = `${o.museum}:${o.accession}`;
      const fp = fingerprint(o);
      if (seen.has(key) || (fp && seen.has(fp))) { report.duplicates.push(`${o.id} ~ ${seen.get(key) ?? seen.get(fp!)}`); continue; }
      seen.set(key, o.id); if (fp) seen.set(fp, o.id);
      objects.push(o);
      stats.byPrecision[o.geo.precision]++;
      stats.byBasis[o.geo.basis] = (stats.byBasis[o.geo.basis] ?? 0) + 1;
      if (o.playable === 'full') stats.full++; else stats.chronologyOnly++;
    }
    report.museums[m] = stats;
    report.rejections[m] = rej;
  }

  // Write shards + index
  const outDir = join(ROOT, 'public', 'data');
  rmSync(join(outDir, 'objects'), { recursive: true, force: true });
  mkdirSync(join(outDir, 'objects'), { recursive: true });
  const shards: GameObject[][] = Array.from({ length: SHARDS }, () => []);
  const index: IndexEntry[] = [];
  for (const o of objects.sort((a, b) => a.id.localeCompare(b.id))) {
    const s = shardOf(o.id);
    shards[s].push(o);
    const top = ancestry(o.periodIds[0]).at(-1)!;
    index.push({
      id: o.id, m: o.museum, c: o.category, p: o.periodIds[0], e: o.date.earliest, l: o.date.latest,
      g: o.geo.precision, r: o.geo.placeId ? PLACE_BY_ID[o.geo.placeId]?.macro ?? null : null, s,
      b: BASIS_CODE[o.geo.basis],
      ...(o.playable === 'chronology-only' && timeOnlySuitable(o) ? { t: 1 as const } : {}),
    });
    void top;
  }
  shards.forEach((list, i) => writeFileSync(join(outDir, 'objects', `${String(i).padStart(3, '0')}.json`), JSON.stringify(list)));
  // Playable objects load up front; chronology-only entries only when Explore / time-only practice needs them.
  writeFileSync(join(outDir, 'index.json'), JSON.stringify({ version: report.generated, shards: SHARDS, objects: index.filter((e) => e.g <= 4) }));
  writeFileSync(join(outDir, 'index-chronology.json'), JSON.stringify({ version: report.generated, shards: SHARDS, objects: index.filter((e) => e.g === 5) }));

  // Distribution summaries for the report
  const full = objects.filter((o) => o.playable === 'full');
  const count = (f: (o: GameObject) => string, list = full) => Object.entries(list.reduce((a, o) => { const k = f(o); a[k] = (a[k] ?? 0) + 1; return a; }, {} as Record<string, number>)).sort((a, b) => b[1] - a[1]);
  report.totals = { objects: objects.length, full: full.length, chronologyOnly: objects.length - full.length, duplicates: report.duplicates.length };
  report.fullByBand = count((o) => PERIOD_BY_ID[o.periodIds[0]] ? ancestry(o.periodIds[0]).at(-1)!.band : '?');
  report.fullByCategory = count((o) => o.category);
  report.fullByBasis = count((o) => o.geo.basis);
  report.fullByPrecision = count((o) => `L${o.geo.precision}`);
  report.allByCategory = count((o) => o.category, objects);
  mkdirSync(join(ROOT, 'data', 'reports'), { recursive: true });
  writeFileSync(join(ROOT, 'data', 'reports', 'quality.json'), JSON.stringify(report, null, 2));

  const md = [
    '# Data report', '', `Generated ${report.generated} by \`npm run build:dataset\`.`, '',
    `**${report.totals.objects}** objects passed the quality gate: **${report.totals.full}** fully playable (place + time), **${report.totals.chronologyOnly}** chronology-only (no defensible place of manufacture). ${report.totals.duplicates} duplicates dropped.`, '',
    '## By museum', '', '| Museum | Source records | Full | Chronology-only | Rejected |', '|---|---:|---:|---:|---:|',
    ...MUSEUMS.map((m) => { const s = report.museums[m]; return s.status ? `| ${m} | ${s.status} | | | |` : `| ${m} | ${s.source} | ${s.full} | ${s.chronologyOnly} | ${s.rejected} |`; }),
    '', '## Rejection reasons', '', ...MUSEUMS.filter((m) => report.rejections[m]).map((m) => `- **${m}**: ${Object.entries(report.rejections[m]).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'}`),
    '', '## Fully playable objects by period band', '', ...report.fullByBand.map(([k, v]: [string, number]) => `- ${k}: ${v}`),
    '', '## Fully playable objects by category', '', ...report.fullByCategory.map(([k, v]: [string, number]) => `- ${k}: ${v}`),
    '', '## Basis of geographical attribution (fully playable)', '', ...report.fullByBasis.map(([k, v]: [string, number]) => `- ${k}: ${v}`),
    '', '## Geographical precision (fully playable)', '', ...report.fullByPrecision.map(([k, v]: [string, number]) => `- ${k}: ${v}`), '',
  ].join('\n');
  mkdirSync(join(ROOT, 'docs'), { recursive: true });
  writeFileSync(join(ROOT, 'docs', 'DATA_REPORT.md'), md);
  console.log(md);
}

main();
