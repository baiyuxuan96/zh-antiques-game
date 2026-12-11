// The Metropolitan Museum of Art Collection API — https://metmuseum.github.io/
// Search: /public/collection/v1.1/search (paginated; v1 search was retired 2026-10-01).
// Objects: /public/collection/v1/objects/{id}. Open Access images are CC0 (isPublicDomain = true).

import type { SourceRecord } from '../source';
import { cachedJson, getJson, rawDir } from '../http';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const BASE = 'https://collectionapi.metmuseum.org/public/collection';

async function searchIds(): Promise<number[]> {
  const file = join(rawDir('met'), 'ids.json');
  if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'));
  const ids = new Set<number>();
  // Asian Art department (6), objects with images, matching China. Page through v1.1.
  const limit = 500;
  for (let offset = 0; ; offset += limit) {
    const res = await getJson(`${BASE}/v1.1/search?departmentId=6&hasImages=true&q=China&limit=${limit}&offset=${offset}`, { minIntervalMs: 400 });
    const page: number[] = res?.objectIDs ?? [];
    page.forEach((i) => ids.add(i));
    console.log(`met search: ${ids.size}/${res?.total}`);
    if (!page.length || offset + limit >= (res?.total ?? 0)) break;
  }
  const list = [...ids];
  mkdirSync(rawDir('met'), { recursive: true });
  writeFileSync(file, JSON.stringify(list));
  return list;
}

export async function fetchMet(maxObjects = Infinity): Promise<any[]> {
  const ids = (await searchIds()).slice(0, maxObjects);
  const out: any[] = [];
  let i = 0;
  for (const id of ids) {
    i++;
    // The API asks for ≤ 80 requests/second; we stay far below that.
    try {
      const o = await cachedJson(join(rawDir('met'), 'objects', `${id}.json`), `${BASE}/v1/objects/${id}`, { minIntervalMs: 250 });
      if (o) out.push(o);
    } catch (e) {
      console.warn(`met ${id}: skipped (${(e as Error).message}); re-run to retry`);
    }
    if (i % 250 === 0) console.log(`met objects: ${i}/${ids.length}`);
  }
  return out;
}

export function isMetChinese(o: any): boolean {
  const c = `${o.culture ?? ''}`;
  return /^china/i.test(c) && !/japan|korea|vietnam|tibet/i.test(c);
}

export function adaptMet(o: any): SourceRecord {
  // Met geography fields: geographyType tells us whether city/state/region is a place of manufacture.
  const geoType = `${o.geographyType ?? ''}`;
  const placeParts = [o.city, o.county, o.state, o.region, o.subregion, o.locale].filter((s: string) => s && s.trim());
  const placeText = placeParts.join(', ');
  const isFind = /found|excavat|discover/i.test(geoType) || !!o.excavation;
  return {
    museum: 'met',
    museumObjectId: String(o.objectID),
    accession: o.accessionNumber,
    recordUrl: o.objectURL,
    titleEn: o.title,
    image: o.primaryImageSmall ? {
      display: o.primaryImageSmall, zoom: o.primaryImage || o.primaryImageSmall, thumb: o.primaryImageSmall,
      // additionalImages are originals; the web-large rendition of each sits at the same path.
      more: o.additionalImages?.length ? (o.additionalImages as string[]).slice(0, 8).map((u) => {
        const web = u.replace('/original/', '/web-large/');
        return { display: web, zoom: u, thumb: web };
      }) : undefined,
    } : null,
    license: o.isPublicDomain ? 'CC0' : null,
    attribution: `The Metropolitan Museum of Art, ${o.creditLine}. Open Access (CC0).`,
    culture: o.culture,
    periodText: [o.period, o.dynasty, o.reign].filter(Boolean).join('; '),
    dateText: o.objectDate,
    dateEarliest: Number.isFinite(o.objectBeginDate) ? o.objectBeginDate : undefined,
    dateLatest: Number.isFinite(o.objectEndDate) ? o.objectEndDate : undefined,
    classification: [o.classification, o.objectName].filter(Boolean).join('; '),
    medium: o.medium,
    dimensions: o.dimensions,
    artist: o.artistDisplayName || undefined,
    // culture like "China, Jiangxi Province" also carries origin information
    originText: !isFind ? ([placeText, `${o.culture ?? ''}`.replace(/^China,?\s*/i, '')].filter(Boolean).join(', ') || undefined) : undefined,
    originField: placeText ? `geography (${geoType || 'unspecified'})` : 'culture',
    findspotText: isFind ? [placeText, o.excavation].filter(Boolean).join('; ') : (o.excavation || undefined),
  };
}
