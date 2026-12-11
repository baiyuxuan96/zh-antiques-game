// National Palace Museum, Taipei — Open Data API (數位典藏 open API), published via data.gov.tw.
//   https://odapi.npm.gov.tw/data/open/api/v1/digitalCollection/<category>.json
//   (dataset ids on data.gov.tw: 169551 paintings, 169562 ceramics, 169559 carvings, …)
// Fields: identifier, name, category, size, era, desc, url, imageUrl_s, imageUrl_m.
// Licence: images CC BY 4.0 with attribution "<title>。國立故宮博物院，台北，CC BY 4.0 @ www.npm.gov.tw".
//
// NOTE: odapi.npm.gov.tw does not answer from every network (it timed out from the machine this
// pipeline was first built on, while the browsable site worked). Run `npm run ingest:npm` from a network that
// can reach it; responses are cached in data/raw/npm/ and can be committed/shared from there.

import type { SourceRecord } from '../source';
import { cachedJson, rawDir } from '../http';
import { join } from 'node:path';

const BASE = 'https://odapi.npm.gov.tw/data/open/api/v1/digitalCollection';

/**
 * Category endpoints, as listed on data.gov.tw (datasets 169547–169562). Rubbings, model-book rubbings and
 * coins are deliberately not fetched (they are excluded from play). The bronze dataset id was not found on
 * data.gov.tw; two plausible names are tried and skipped gracefully if absent.
 */
export const NPM_CATEGORIES = [
  'ceramics', 'paintings', 'calligraphicWorks', 'jades', 'carvings', 'lacquerWares', 'enamelWares',
  'textiles', 'tapestriesAndEmbroideries', 'studioImplements', 'miscellaneousObjects', 'fans',
  'bronzes', 'bronzeWares',
];

export async function fetchNpm(): Promise<any[]> {
  const out: any[] = [];
  for (const cat of NPM_CATEGORIES) {
    try {
      const data = await cachedJson(join(rawDir('npm'), `${cat}.json`), `${BASE}/${cat}.json`, { minIntervalMs: 2000 });
      const rows = Array.isArray(data) ? data : data?.data ?? data?.result ?? [];
      console.log(`npm ${cat}: ${rows.length}`);
      out.push(...rows);
    } catch (e) {
      console.warn(`npm ${cat}: unavailable (${(e as Error).message})`);
    }
  }
  return out;
}

/** "故文000005N000000000" → stable id; NPM detail URLs carry the numeric id + dept. */
export function adaptNpm(o: any): SourceRecord {
  const title: string = `${o.name ?? ''}`.trim();
  const en = title.match(/[A-Za-z].*$/)?.[0];
  const zh = en ? title.slice(0, title.indexOf(en)).trim() : title;
  // Records without a photograph point at ImageId=0, which the archive serves as a "no image available" picture.
  const real = (u: unknown) => (typeof u === 'string' && u && !/[?&]ImageId=0(&|$)/i.test(u) ? u : undefined);
  const img = real(o.imageUrl_m) || real(o.imageUrl_s);
  // The identifier (故畫000054N…) is mostly CJK and unsafe as a URL/file key; the record URL carries a
  // unique numeric id + department (…/Collection/Detail/77037?dep=U → "77037-U").
  const m = `${o.url ?? ''}`.match(/Detail\/(\d+)\?dep=(\w+)/i);
  return {
    museum: 'npm',
    museumObjectId: m ? `${m[1]}-${m[2]}` : Buffer.from(`${o.identifier}`).toString('hex'),
    accession: `${o.identifier}`,
    recordUrl: o.url,
    titleZhHant: zh || undefined,
    titleEn: en,
    image: img ? { display: img, zoom: img, thumb: real(o.imageUrl_s) || img } : null,
    license: img ? 'CC BY 4.0' : null,
    attribution: `${zh || title}。國立故宮博物院，台北，CC BY 4.0 @ www.npm.gov.tw / National Palace Museum, Taipei, CC BY 4.0`,
    periodTextZh: o.era,
    classification: o.category,
    dimensions: o.size,
    descriptionZhHant: o.desc || undefined,
    descriptionSource: o.desc ? '國立故宮博物院說明' : undefined,
  };
}
