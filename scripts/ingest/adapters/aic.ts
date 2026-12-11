// Art Institute of Chicago public API — https://api.artic.edu/docs/
// Licence: object data CC0; the `description` field CC BY 4.0 (credited); images of public-domain works
// served from the AIC IIIF server (https://www.artic.edu/iiif/2/<image_id>/…).
// The API asks clients to identify themselves with an AIC-User-Agent header.

import type { SourceRecord } from '../source';
import { cachedJson, rawDir, stripHtml } from '../http';
import { join } from 'node:path';

const API = 'https://api.artic.edu/api/v1/artworks/search';
const IIIF = 'https://www.artic.edu/iiif/2';
const FIELDS = [
  'id', 'title', 'place_of_origin', 'date_display', 'date_start', 'date_end', 'medium_display', 'classification_title',
  'artwork_type_title', 'style_title', 'description', 'image_id', 'credit_line', 'main_reference_number', 'dimensions',
  'artist_display', 'is_public_domain', 'thumbnail',
].join(',');

/** The search API returns at most 1,000 hits per query, so the harvest is split into date ranges. */
const DATE_BUCKETS: [number, number][] = [[-10000, -1], [0, 999], [1000, 1367], [1368, 1643], [1644, 1735], [1736, 1795], [1796, 3000]];

function query(page: number, [from, to]: [number, number]): string {
  const p = new URLSearchParams({
    // Keys must stay in index order: the API rebuilds arrays from them.
    'query[bool][should][0][match][place_of_origin]': 'China',
    'query[bool][should][1][match][style_title]': 'Chinese',
    'query[bool][minimum_should_match]': '1',
    'query[bool][filter][0][term][is_public_domain]': 'true',
    'query[bool][filter][1][exists][field]': 'image_id',
    'query[bool][filter][2][range][date_start][gte]': String(from),
    'query[bool][filter][2][range][date_start][lte]': String(to),
    limit: '100', page: String(page), fields: FIELDS,
  });
  return `${API}?${p}`;
}

export async function fetchAic(): Promise<any[]> {
  const byId = new Map<number, any>();
  const headers = { 'AIC-User-Agent': 'zh-antiques-game (open-source educational game)' };
  for (const bucket of DATE_BUCKETS) {
    for (let page = 1; ; page++) {
      const res = await cachedJson(join(rawDir('aic'), `b${bucket[0]}_${bucket[1]}-p${page}.json`), query(page, bucket), { minIntervalMs: 1100, headers });
      for (const a of res?.data ?? []) byId.set(a.id, a);
      if (res?.pagination?.total > 1000) console.warn(`aic: bucket ${bucket} has ${res.pagination.total} hits (>1000) — split it further`);
      console.log(`aic ${bucket[0]}..${bucket[1]}: page ${page}/${res?.pagination?.total_pages ?? 0} · ${byId.size} objects`);
      if (!res?.data?.length || page >= (res.pagination?.total_pages ?? 0)) break;
    }
  }
  return [...byId.values()];
}

/** Chinese works only: drops Japanese/Korean pieces that merely match "China" or "Chinese" (e.g. "in Chinese style"). */
export function isAicChinese(a: any): boolean {
  const text = `${a.place_of_origin ?? ''} ${a.style_title ?? ''} ${a.artist_display ?? ''}`;
  return /china|chinese/i.test(text) && !/japan|korea|vietnam|tibet|mongolia|europe|england|france|netherlands|holland|germany|united states/i.test(`${a.place_of_origin ?? ''}`);
}

export function adaptAic(a: any): SourceRecord {
  const img = a.image_id ? `${IIIF}/${a.image_id}` : null;
  const description = stripHtml(a.description);
  const artist = `${a.artist_display ?? ''}`.split('\n')[0].trim();
  const place = `${a.place_of_origin ?? ''}`.trim();
  return {
    museum: 'aic',
    museumObjectId: String(a.id),
    accession: a.main_reference_number,
    recordUrl: `https://www.artic.edu/artworks/${a.id}`,
    titleEn: a.title,
    image: img ? {
      display: `${img}/full/843,/0/default.jpg`,     // AIC's recommended size
      zoom: `${img}/full/1686,/0/default.jpg`,
      thumb: `${img}/full/400,/0/default.jpg`,
      iiif: img,
      width: a.thumbnail?.width, height: a.thumbnail?.height,
    } : null,
    license: a.is_public_domain ? 'CC0' : null,
    attribution: `The Art Institute of Chicago, ${a.credit_line ?? ''}. CC0.`.replace(', .', '.'),
    periodText: a.date_display,
    dateText: a.date_display,
    dateEarliest: Number.isFinite(a.date_start) ? a.date_start : undefined,
    dateLatest: Number.isFinite(a.date_end) ? a.date_end : undefined,
    classification: [a.artwork_type_title, a.classification_title].filter(Boolean).join('; '),
    medium: a.medium_display || undefined,
    dimensions: a.dimensions || undefined,
    artist: artist && !/^(artist unknown|unknown)/i.test(artist) ? artist : undefined,
    originText: place && !/^china$/i.test(place) ? place : undefined,
    originField: 'place_of_origin',
    descriptionEn: description,
    descriptionSource: description ? 'Art Institute of Chicago description (CC BY 4.0)' : undefined,
  };
}
