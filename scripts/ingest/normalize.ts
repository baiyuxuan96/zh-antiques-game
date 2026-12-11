// Turns a SourceRecord into a GameObject, or rejects it with a reason.
// Every interpretive step records its evidence so the reveal screen can say *why* an answer is what it is.

import * as OpenCC from 'opencc-js';
import { ALL_PERIODS, PERIOD_BY_ID, ancestry, type Period } from '../../shared/periods';
import { PLACE_BY_ID, matchPlaces, haversineKm, type Place } from '../../shared/gazetteer';
import { matchArtist } from '../../shared/artists';
import type { Category, Confidence, GameObject, GeoAttribution } from '../../shared/types';
import type { SourceRecord } from './source';
import { parseEnglishDate } from './dates';
import { stripHtml } from './http';
import { NON_CHINESE_ZH, parseChineseEra } from './dates-zh';
import { placeFromDescription, type DescriptionPlace } from './describe';

const toHans = OpenCC.Converter({ from: 'tw', to: 'cn' });

export type Rejection =
  | 'no-image' | 'not-open-licence' | 'not-chinese' | 'excluded-category' | 'no-title'
  | 'no-date' | 'date-too-vague' | 'no-period';

export interface NormalizeResult { object?: GameObject; reject?: Rejection; detail?: string }

const SPECIFICITY: Record<Period['kind'], number> = { era: 0, dynasty: 1, culture: 3, subdynasty: 2, subperiod: 3, reign: 4 };

// ───────────────────────────── periods ─────────────────────────────

interface PeriodHit { period: Period; matched: string }

function periodHits(textEn: string, textZh: string): PeriodHit[] {
  const hits: PeriodHit[] = [];
  for (const p of ALL_PERIODS) {
    let matched = '';
    for (const re of p.match?.en ?? []) { const m = re.exec(textEn); if (m && m[0].length > matched.length) matched = m[0]; }
    for (const z of p.match?.zh ?? []) { if (z && textZh.includes(z) && z.length > matched.length) matched = z; }
    if (matched) hits.push({ period: p, matched });
  }
  // Drop Chinese hits whose matched text is contained in a longer hit (唐 inside 南唐, 宋 inside 劉宋).
  return hits.filter((h) => !hits.some((o) => o !== h && o.matched.length > h.matched.length && o.matched.includes(h.matched) && !isAncestor(h.period, o.period)));
}

function isAncestor(maybeAncestor: Period, of: Period): boolean {
  return ancestry(of.id).some((p) => p.id === maybeAncestor.id);
}

function overlaps(p: Period, e: number, l: number, slack = 30): boolean {
  return p.start <= l + slack && p.end >= e - slack;
}

/** Most specific periods named by the museum that are consistent with the dates. */
function resolvePeriods(rec: SourceRecord, date: { earliest: number; latest: number } | null): { ids: string[]; derived: boolean } {
  const en = [rec.periodText, rec.culture, rec.dateText].filter(Boolean).join(' | ');
  const zh = rec.periodTextZh ?? '';
  let hits = periodHits(en, zh).map((h) => h.period);
  if (date) hits = hits.filter((p) => overlaps(p, date.earliest, date.latest));
  // keep only the most specific in each ancestry chain
  const specific = hits.filter((p) => !hits.some((o) => o !== p && isAncestor(p, o)));
  if (specific.length) {
    return { ids: specific.sort((a, b) => SPECIFICITY[b.kind] - SPECIFICITY[a.kind] || a.start - b.start).map((p) => p.id), derived: false };
  }
  if (!date) return { ids: [], derived: true };
  // Derive from dates: main-lane dynasties/eras whose span contains the midpoint, then refine.
  const mid = (date.earliest + date.latest) / 2;
  const top = ALL_PERIODS.filter((p) => !p.parent && p.lane === 0 && p.kind !== 'culture' && mid >= p.start && mid <= p.end);
  if (!top.length) return { ids: [], derived: true };
  let best = top[0];
  for (;;) {
    const kids = ALL_PERIODS.filter((c) => c.parent === best.id && c.lane === 0 && c.kind !== 'reign' && c.kind !== 'culture' && date.earliest >= c.start - 5 && date.latest <= c.end + 5);
    if (!kids.length) break;
    best = kids[0];
  }
  return { ids: [best.id], derived: true };
}

// ───────────────────────────── category ─────────────────────────────

const CATEGORY_RULES: [Category, RegExp, string[]][] = [
  ['calligraphy', /calligraph/i, ['法書', '書法']],
  ['painting', /\bpainting|album leaf|hanging scroll|handscroll|fan mounted|ink and colou?r on/i, ['繪畫', '成扇', '畫']],
  ['print', /woodblock print|woodcut/i, []],
  ['textile', /textile|tapestry|kesi|k'o-ssu|embroider|brocade|costume|robe/i, ['織品', '絲繡', '緙絲', '刺繡']],
  ['furniture', /furniture|\bchair\b|\btable\b|cabinet|\bstool\b/i, []],
  ['enamel', /cloisonn|enamel(?!ed porcelain)|champlev/i, ['琺瑯']],
  ['lacquer', /lacquer/i, ['漆器', '漆']],
  ['jade', /\bjade\b|nephrite|jadeite/i, ['玉器', '玉']],
  ['sculpture', /sculpture|figure of|statue|bodhisattva|buddha|stele|tomb figure|guardian/i, ['雕塑', '佛像']],
  ['ceramics', /ceramic|porcelain|stoneware|earthenware|pottery|celadon|terracotta|\bware\b/i, ['陶瓷', '瓷', '陶']],
  ['bronze', /bronze/i, ['銅器', '銅']],
  ['glass', /\bglass\b/i, ['玻璃']],
  ['metalwork', /\bgold\b|\bsilver\b|gilt|metalwork|\biron\b/i, ['金器', '銀器']],
  ['carving', /ivory|bamboo|rhinoceros horn|\bhorn\b|\bwood\b|soapstone|amber|coral/i, ['雕刻', '竹', '木', '牙', '角']],   // NPM 雕刻 = carvings (bamboo, wood, ivory, stone)
  ['stone', /\bstone\b|marble|limestone|inkstone/i, ['石', '硯']],
  ['decorative', /snuff bottle|jewelry|ornament|mirror|seal/i, ['文具', '雜項']],
];
const EXCLUDE = /\bcoin\b|rubbing|photograph|\bbook\b|printed book|manuscript|sutra page|model of|replica/i;
const EXCLUDE_ZH = ['錢幣', '拓片', '法帖', '善本', '圖書'];

function resolveCategory(rec: SourceRecord): { cat?: Category; source: string; excluded?: boolean } {
  const cls = rec.classification ?? '';
  if (EXCLUDE.test(cls) || EXCLUDE_ZH.some((z) => cls.includes(z))) return { excluded: true, source: 'classification' };
  // classification first, then medium, then title
  const fields: [string, string][] = [['classification', cls], ['medium', `${rec.medium ?? ''} ${rec.technique ?? ''}`], ['title', `${rec.titleEn ?? ''} ${rec.titleZhHant ?? ''}`]];
  for (const [fname, text] of fields) {
    if (!text.trim()) continue;
    // Sculpture in bronze / stone / wood: classification "Sculpture" wins.
    for (const [cat, re, zh] of CATEGORY_RULES) {
      if (re.test(text) || zh.some((z) => text.includes(z))) {
        if (cat === 'decorative' && fname !== 'classification') continue;
        return { cat, source: fname };
      }
    }
  }
  return { cat: 'decorative', source: 'fallback' };
}

// ───────────────────────────── geography ─────────────────────────────

const FINDSPOT_WORDS = /(found|excavat|unearthed|discovered|recovered|purportedly|reportedly|said to (have )?(come|been)|\btomb\b|\bburial\b|\bfrom a\b|\bsite of\b)/i;
const UNCERTAIN_WORDS = /\b(probably|possibly|perhaps|likely|attributed)\b/i;
const NON_CHINA_ALTERNATIVE = /\b(korea|japan|vietnam|thailand|tibet|nepal|india|mongolia|central asia)\b.*\bor\b|\bor\b.*\b(korea|japan|vietnam|thailand|tibet|nepal|india|central asia)\b/i;

function fromPlace(p: Place, basis: GeoAttribution['basis'], confidence: Confidence, evidence: string, evidenceField: string, radiusOverride?: number): GeoAttribution {
  return { placeId: p.id, areaIds: [p.id], lat: p.lat, lon: p.lon, radiusKm: radiusOverride ?? p.radiusKm, precision: p.precision, confidence, basis, evidence, evidenceField };
}

const NONE = (reason: string): GeoAttribution => ({ placeId: null, areaIds: [], lat: null, lon: null, radiusKm: 0, precision: 5, confidence: 'low', basis: 'none', evidence: reason, evidenceField: '' });

function resolveGeo(rec: SourceRecord, periodIds: string[], cat: Category | undefined, date: { earliest: number; latest: number }, described: DescriptionPlace | null): GeoAttribution {
  // 1. Explicit place of origin.
  const origin = rec.originText?.trim();
  if (origin && !/^(china|people's republic of china|prc)$/i.test(origin)) {
    if (NON_CHINA_ALTERNATIVE.test(origin)) return NONE(`origin ambiguous: ${origin}`);
    if (!FINDSPOT_WORDS.test(origin)) {
      const hits = matchPlaces(origin, ['city', 'kiln', 'province', 'region']);
      const conf: Confidence = UNCERTAIN_WORDS.test(origin) ? 'medium' : 'high';
      if (hits.length) {
        const provinces = hits.filter((h) => h.place.kind === 'province');
        // "Henan or Hebei province" → an area covering both, broad precision.
        if (/\bor\b/i.test(origin) && provinces.length >= 2) {
          const [a, b] = provinces;
          const lat = (a.place.lat + b.place.lat) / 2; const lon = (a.place.lon + b.place.lon) / 2;
          const r = haversineKm(a.place.lat, a.place.lon, b.place.lat, b.place.lon) / 2 + Math.max(a.place.radiusKm, b.place.radiusKm);
          return { placeId: null, areaIds: [a.place.id, b.place.id], lat, lon, radiusKm: Math.round(r), precision: 3, confidence: 'medium', basis: 'museum-origin', evidence: origin, evidenceField: rec.originField ?? 'origin' };
        }
        return fromPlace(hits[0].place, 'museum-origin', conf, origin, rec.originField ?? 'origin');
      }
    }
  }
  // 2. Archaeological culture named by the museum.
  for (const id of periodIds) {
    const p = PERIOD_BY_ID[id];
    if (p?.area && PLACE_BY_ID[p.area]) return fromPlace(PLACE_BY_ID[p.area], 'museum-culture', 'high', p.name.en, 'period/culture');
  }
  // 3. Kiln / ware type named in title, medium or classification.
  const wareText = [rec.medium, rec.technique, rec.classification, rec.titleEn, rec.titleZhHant].filter(Boolean).join(' | ');
  if (cat === 'ceramics' || /ware|窯|窑/i.test(wareText)) {
    const kilns = matchPlaces(wareText, ['kiln']).filter((k) => {
      // Southern Song Guan only makes sense for Song-dated objects; otherwise "Guan" is a later imitation.
      if (k.place.id === 'kiln-guan-hangzhou') return date.earliest < 1300 && date.latest > 1100;
      return true;
    });
    if (kilns.length) {
      const fieldName = rec.medium && matchPlaces(rec.medium, ['kiln']).length ? 'medium' : 'title';
      return fromPlace(kilns[0].place, 'kiln-attribution', kilns[0].place.precision >= 3 ? 'low' : 'high', wareText, fieldName);
    }
  }
  // 3b. A place of manufacture stated in the museum's own description of this object.
  if (described?.kind === 'place') return fromPlace(described.place, 'museum-description', described.confidence, described.evidence, 'description');

  // 4. Imperial workshops: reign-marked Ming/Qing porcelain → Jingdezhen imperial kilns;
  //    porcelain painted with enamels (falangcai) → Beijing palace workshops.
  const reign = periodIds.map((id) => PERIOD_BY_ID[id]).find((p) => p?.kind === 'reign');
  const marked = /mark and period|reign mark|\bmark\b.*\bperiod\b|款/i.test(`${rec.periodText ?? ''} ${rec.titleEn ?? ''} ${rec.titleZhHant ?? ''} ${rec.medium ?? ''}`) || !!rec.periodTextZh;
  if (cat === 'ceramics' && reign && marked && /porcelain|瓷|青花|釉/i.test(`${rec.medium ?? ''} ${rec.titleEn ?? ''} ${rec.titleZhHant ?? ''}`)) {
    if (/falangcai|琺瑯彩|珐琅彩|畫琺瑯|画珐琅/i.test(`${rec.medium ?? ''} ${rec.titleEn ?? ''} ${rec.titleZhHant ?? ''}`)) {
      return fromPlace(PLACE_BY_ID['city-beijing'], 'workshop-attribution', 'medium', `${reign.name.en}; enamel painting (palace workshops)`, 'period+medium');
    }
    return fromPlace(PLACE_BY_ID['city-jingdezhen'], 'workshop-attribution', 'medium', `${reign.short.en}-reign imperial porcelain (${rec.periodText ?? rec.periodTextZh ?? ''})`, 'period+medium');
  }
  // 5. Painter / calligrapher with a documented single base.
  if (cat === 'painting' || cat === 'calligraphy') {
    const a = matchArtist(rec.artist) ?? matchArtist(rec.titleZhHant);
    if (a && date.latest >= a.activeFrom - 20 && date.earliest <= a.activeTo + 20) {
      const p = PLACE_BY_ID[a.place];
      return { ...fromPlace(p, 'artist-activity', 'medium', rec.artist ?? rec.titleZhHant ?? '', 'artist'), precision: 2, radiusKm: a.radiusKm };
    }
  }
  return NONE(origin ? `origin too broad: ${origin}` : 'no place of manufacture recorded');
}

// ───────────────────────────── main ─────────────────────────────

const MAX_WIDTH_HISTORIC = 450;     // years
/** Bronze Age objects are often dated to a whole dynasty (Shang 1600–1046 BCE = 554 years), still a fair guess. */
const MAX_WIDTH_EARLY = 600;
const MAX_WIDTH_PREHISTORIC = 2600;

export function normalize(rec: SourceRecord): NormalizeResult {
  rec = { ...rec, titleEn: stripHtml(rec.titleEn), titleZhHant: stripHtml(rec.titleZhHant), descriptionEn: stripHtml(rec.descriptionEn), descriptionZhHant: stripHtml(rec.descriptionZhHant) };
  if (!rec.image?.display) return { reject: 'no-image' };
  // NPM records without a photograph point at ImageId=0: a "no image available" picture, not the object.
  if (/[?&]ImageId=0(&|$)/i.test(rec.image.display)) return { reject: 'no-image' };
  if (!rec.license) return { reject: 'not-open-licence' };
  if (!rec.titleEn && !rec.titleZhHant) return { reject: 'no-title' };

  // NPM holds Japanese, Korean, Vietnamese … objects too; their era/title says so.
  if (NON_CHINESE_ZH.test(`${rec.periodTextZh ?? ''} ${rec.titleZhHant ?? ''}`)) return { reject: 'not-chinese', detail: `${rec.periodTextZh} ${rec.titleZhHant}` };
  if (rec.periodTextZh !== undefined && /^(待訂|時代待訂|待定|不詳)?\s*$/.test(rec.periodTextZh.trim())) return { reject: 'no-date', detail: rec.periodTextZh };

  // A description stating the object was made abroad (英國製品, 印度或尼泊爾所製) → not Chinese.
  const described = placeFromDescription(rec.descriptionZhHant, rec.descriptionEn);
  // …unless the object's own title or medium names a Chinese kiln or place (then the sentence is context).
  const ownPlace = matchPlaces(`${rec.titleEn ?? ''} ${rec.titleZhHant ?? ''} ${rec.medium ?? ''}`, ['kiln', 'city']).length > 0;
  if (described?.kind === 'foreign' && !ownPlace) return { reject: 'not-chinese', detail: described.evidence };

  const catRes = resolveCategory(rec);
  if (catRes.excluded) return { reject: 'excluded-category', detail: rec.classification };

  // Dates: museum numeric fields first, then parse display text, then fall back to named period.
  let date: { earliest: number; latest: number } | null = null;
  let dateSource = '';
  // Placeholder dates ("0", "n.d.", 0/−1) mean "undated" in several museum systems.
  const placeholder = /^\s*(0|n\.?\s?d\.?|undated|unknown)?\s*$/i.test(rec.dateText ?? '') && (rec.dateEarliest ?? 0) <= 0 && (rec.dateLatest ?? 0) >= -1 && (rec.dateLatest ?? 0) <= 0;
  if (placeholder) { rec = { ...rec, dateEarliest: undefined, dateLatest: undefined, dateText: undefined }; }
  if (Number.isFinite(rec.dateEarliest) && Number.isFinite(rec.dateLatest) && !(rec.dateEarliest === 0 && rec.dateLatest === 0)) {
    date = { earliest: rec.dateEarliest!, latest: rec.dateLatest! }; dateSource = 'museum numeric dates';
  } else if (rec.dateText) {
    date = parseEnglishDate(rec.dateText); dateSource = 'parsed museum date text';
  } else if (rec.periodTextZh) {
    date = parseChineseEra(rec.periodTextZh); dateSource = 'parsed museum era (時代)';
  }
  const per = resolvePeriods(rec, date);
  if (!per.ids.length) return { reject: date ? 'no-period' : 'no-date', detail: `${rec.periodText ?? ''} ${rec.periodTextZh ?? ''} ${rec.dateText ?? ''}` };
  if (!date) {
    const ps = per.ids.map((id) => PERIOD_BY_ID[id]);
    date = { earliest: Math.min(...ps.map((p) => p.start)), latest: Math.max(...ps.map((p) => p.end)) };
    dateSource = 'conventional dates of the named period';
  }
  if (date.earliest > date.latest) date = { earliest: date.latest, latest: date.earliest };
  const width = date.latest - date.earliest;
  const prehistoric = date.latest < -1500;
  if (width > (prehistoric ? MAX_WIDTH_PREHISTORIC : date.latest < 0 ? MAX_WIDTH_EARLY : MAX_WIDTH_HISTORIC)) return { reject: 'date-too-vague', detail: `${date.earliest}..${date.latest}` };

  const geo = resolveGeo(rec, per.ids, catRes.cat, date, described);

  const titleHans = rec.titleZhHans ?? (rec.titleZhHant ? toHans(rec.titleZhHant) : undefined);
  const object: GameObject = {
    id: `${rec.museum}-${rec.museumObjectId}`.replace(/[^a-zA-Z0-9-_.]/g, '_'),
    museum: rec.museum,
    museumObjectId: rec.museumObjectId,
    accession: rec.accession,
    title: { en: rec.titleEn, 'zh-Hant': rec.titleZhHant, 'zh-Hans': titleHans },
    titleSource: {
      ...(rec.titleEn ? { en: 'museum' as const } : {}),
      ...(rec.titleZhHant ? { 'zh-Hant': 'museum' as const } : {}),
      ...(rec.titleZhHans ? { 'zh-Hans': 'museum' as const } : rec.titleZhHant ? { 'zh-Hans': 'opencc' as const } : {}),
    },
    image: rec.image!,
    recordUrl: rec.recordUrl,
    license: rec.license!,
    attribution: rec.attribution,
    category: catRes.cat!,
    categorySource: catRes.source,
    medium: rec.medium,
    technique: rec.technique,
    dimensions: rec.dimensions,
    artist: rec.artist,
    date: { earliest: date.earliest, latest: date.latest, display: rec.dateText ?? rec.periodTextZh ?? rec.periodText ?? '', source: dateSource },
    periodIds: per.ids,
    periodSource: [rec.periodText, rec.culture, rec.periodTextZh].filter(Boolean).join(' · ') + (per.derived ? ' (period derived from dates)' : ''),
    geo,
    findspot: rec.findspotText,
    description: rec.descriptionEn || rec.descriptionZhHant ? {
      en: rec.descriptionEn,
      'zh-Hant': rec.descriptionZhHant,
      'zh-Hans': rec.descriptionZhHant ? toHans(rec.descriptionZhHant) : undefined,
    } : undefined,
    descriptionSource: rec.descriptionSource,
    playable: geo.precision <= 4 ? 'full' : 'chronology-only',
  };
  return { object };
}

export { toHans };
