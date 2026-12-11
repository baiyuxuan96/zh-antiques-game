// Smithsonian Open Access — National Museum of Asian Art (Freer Gallery of Art & Arthur M. Sackler Gallery, unit FSG).
// Bulk metadata: s3://smithsonian-open-access/metadata/edan/fsg/*.txt (line-delimited JSON, CC0).
// Images: ids.si.edu delivery service (CC0 where media.usage.access === "CC0").

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { SourceRecord } from '../source';
import { rawDir, stripHtml } from '../http';

export function readFsg(): any[] {
  const dir = rawDir('fsg');
  const out: any[] = [];
  for (const f of readdirSync(dir)) {
    if (!/^[0-9a-f]{2}\.txt$/.test(f)) continue;
    for (const line of readFileSync(join(dir, f), 'utf8').split('\n')) if (line.trim()) out.push(JSON.parse(line));
  }
  return out;
}

const ft = (r: any, key: string, label?: string): string[] =>
  (r.content?.freetext?.[key] ?? []).filter((x: any) => !label || x.label === label).map((x: any) => x.content as string);

export function isFsgChinese(r: any): boolean {
  const cult: string[] = r.content?.indexedStructured?.culture ?? [];
  const origin = ft(r, 'place', 'Origin').join(' ');
  const chineseCulture = cult.some((c) => /chin/i.test(c)) || ft(r, 'culture').some((c) => /chin/i.test(c));
  return (chineseCulture || /\bchina\b/i.test(origin)) && !/\b(japan|korea|vietnam|iran|india|tibet)\b/i.test(origin + ' ' + cult.join(' '));
}

export function adaptFsg(r: any): SourceRecord {
  const dnr = r.content.descriptiveNonRepeating;
  const media = (dnr.online_media?.media ?? []).filter((m: any) => m.type === 'Images' && m.usage?.access === 'CC0');
  const m = media[0];
  const ids = m?.idsId;
  const accession = ft(r, 'identifier', 'Accession Number')[0] ?? dnr.record_ID;
  const origin = ft(r, 'place', 'Origin').join('; ');
  const description = stripHtml([...ft(r, 'notes', 'Description'), ...ft(r, 'notes', 'Label')].join('\n\n'));
  const big = m?.resources?.find((x: any) => /High-resolution JPEG/i.test(x.label));
  return {
    museum: 'fsg',
    museumObjectId: accession,
    accession,
    recordUrl: dnr.record_link ?? `https://asia.si.edu/object/${accession}/`,
    titleEn: dnr.title?.content,
    image: ids ? {
      display: `https://ids.si.edu/ids/deliveryService?id=${ids}&max=1600`,
      zoom: `https://ids.si.edu/ids/deliveryService?id=${ids}&max=4000`,
      thumb: `https://ids.si.edu/ids/deliveryService?id=${ids}&max=400`,
      width: big?.width, height: big?.height,
      more: media.length > 1 ? media.slice(1, 9).filter((x: any) => x.idsId).map((x: any) => ({
        display: `https://ids.si.edu/ids/deliveryService?id=${x.idsId}&max=1600`,
        zoom: `https://ids.si.edu/ids/deliveryService?id=${x.idsId}&max=4000`,
        thumb: `https://ids.si.edu/ids/deliveryService?id=${x.idsId}&max=400`,
      })) : undefined,
    } : null,
    license: ids ? 'CC0' : null,
    attribution: `National Museum of Asian Art, Smithsonian Institution${ft(r, 'creditLine')[0] ? `, ${ft(r, 'creditLine')[0]}` : ''}. CC0.`,
    culture: ft(r, 'culture').join('; ') || undefined,
    periodText: ft(r, 'date', 'Period').join('; '),
    dateText: ft(r, 'date', 'Date').join('; '),
    classification: ft(r, 'objectType').join('; '),
    medium: ft(r, 'physicalDescription', 'Medium').join('; ') || undefined,
    dimensions: ft(r, 'physicalDescription', 'Dimensions').join('; ') || undefined,
    artist: [...ft(r, 'name', 'Artist'), ...ft(r, 'name', 'Calligrapher')].join('; ') || undefined,
    originText: origin || undefined,
    originField: 'place: Origin',
    descriptionEn: description,
    descriptionSource: description ? 'museum description / label' : undefined,
  };
}
