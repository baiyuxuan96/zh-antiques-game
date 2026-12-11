// Cleveland Museum of Art Open Access API — https://openaccess-api.clevelandart.org/
// Licence: CC0 for both data and images of objects flagged share_license_status = "CC0".

import * as OpenCC from 'opencc-js';
import type { SourceRecord } from '../source';
import { cachedJson, rawDir } from '../http';

const API = 'https://openaccess-api.clevelandart.org/api/artworks/';

export async function fetchCma(): Promise<any[]> {
  const all: any[] = [];
  const page = 500;
  for (let skip = 0; ; skip += page) {
    const url = `${API}?culture=China&cc0=1&has_image=1&limit=${page}&skip=${skip}`;
    const res = await cachedJson(`${rawDir('cma')}/page-${skip}.json`, url);
    all.push(...res.data);
    console.log(`cma: ${all.length}/${res.info.total}`);
    if (skip + page >= res.info.total) break;
  }
  return all;
}

/** The culture=China search also returns "China or Japan", "Korea", "China ?" etc. Keep only confident Chinese attributions. */
export function isCmaChinese(a: any): boolean {
  const c = (a.culture ?? []).join('; ');
  return /china/i.test(c) && !/(korea|japan|tibet|sogdia|vietnam|mongol|\?)/i.test(c);
}

const toHant = OpenCC.Converter({ from: 'cn', to: 'tw' });
/** Accept an original-language title only if it is Chinese (Han characters, no Hangul or kana). */
function chineseTitle(s: string | undefined | null): string | undefined {
  if (!s || !/[一-鿿]/.test(s) || /[가-힯぀-ヿ]/.test(s)) return undefined;
  return toHant(s.trim());
}

/** Extra views: at most 8, omitted when there are none. */
const views = <T>(v: T[]): T[] | undefined => (v.length ? v.slice(0, 8) : undefined);

export function adaptCma(a: any): SourceRecord {
  const culture: string = (a.culture ?? []).join('; ');
  const img = a.images ?? {};
  const findspot = a.find_spot ?? undefined;
  return {
    museum: 'cma',
    museumObjectId: String(a.id),
    accession: a.accession_number,
    recordUrl: a.url,
    titleEn: a.title,
    titleZhHant: chineseTitle(a.title_in_original_language),
    image: img.web?.url ? {
      display: img.web.url,
      zoom: img.print?.url ?? img.web.url,
      thumb: img.web.url,
      width: img.web.width ? +img.web.width : undefined,
      height: img.web.height ? +img.web.height : undefined,
      more: views((a.alternate_images ?? []).filter((x: any) => x?.web?.url).map((x: any) => ({ display: x.web.url, zoom: x.print?.url ?? x.web.url, thumb: x.web.url }))),
    } : null,
    license: a.share_license_status === 'CC0' ? 'CC0' : null,
    attribution: `The Cleveland Museum of Art${a.creditline ? `, ${a.creditline}` : ''}. CC0.`,
    culture,
    periodText: culture,
    dateText: a.creation_date ?? undefined,
    dateEarliest: a.creation_date_earliest ?? undefined,
    dateLatest: a.creation_date_latest ?? undefined,
    classification: [a.type, a.department === 'Chinese Art' ? '' : a.department].filter(Boolean).join('; '),
    medium: a.technique ?? undefined,
    dimensions: a.measurements ?? undefined,
    artist: (a.creators ?? []).map((c: any) => c.description).join('; ') || undefined,
    // CMA's "culture" sometimes includes a place ("China, Jiangxi province, Jingdezhen"): strip the dynasty part.
    originText: culture.replace(/\b[A-Z][a-z]+(?: [A-Z][a-z]+)? dynasty.*$/i, '').replace(/^China,?\s*/i, '').replace(/[;,]\s*$/, '') || undefined,
    originField: 'culture',
    findspotText: findspot,
    descriptionEn: [a.description, a.did_you_know].filter(Boolean).join('\n\n') || undefined,
    descriptionSource: a.description ? 'museum description' : a.did_you_know ? 'museum "did you know"' : undefined,
  };
}
