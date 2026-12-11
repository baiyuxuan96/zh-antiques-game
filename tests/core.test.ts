import { describe, expect, it } from 'vitest';
import { scoreChrono, scoreGeo } from '../shared/scoring';
import { parseEnglishDate } from '../scripts/ingest/dates';
import { normalize } from '../scripts/ingest/normalize';
import type { SourceRecord } from '../scripts/ingest/source';
import { makeDailySelector, dateOfDay } from '../shared/daily';
import { en } from '../src/i18n/en';
import { zhHans } from '../src/i18n/zh-Hans';
import { zhHant } from '../src/i18n/zh-Hant';
import { ALL_PERIODS } from '../shared/periods';
import { PLACES } from '../shared/gazetteer';
import type { IndexEntry } from '../shared/types';

describe('scoring', () => {
  const jingdezhen = { lat: 29.29, lon: 117.21, radiusKm: 25, precision: 1 as const };
  it('gives full marks inside the tolerance zone', () => {
    expect(scoreGeo({ lat: 29.4, lon: 117.3 }, jingdezhen).points).toBe(5000);
  });
  it('decays with distance beyond tolerance', () => {
    const near = scoreGeo({ lat: 30.27, lon: 120.15 }, jingdezhen).points; // Hangzhou ~300 km
    const far = scoreGeo({ lat: 39.9, lon: 116.4 }, jingdezhen).points;    // Beijing ~1180 km
    expect(near).toBeGreaterThan(far);
    expect(near).toBeLessThan(5000);
    expect(far).toBeGreaterThan(0);
  });
  it('is forgiving for broad attributions', () => {
    const broad = { lat: 37.0, lon: 113.5, radiusKm: 550, precision: 3 as const };
    expect(scoreGeo({ lat: 34.8, lon: 114.3 }, broad).points).toBe(5000);
  });
  it('rewards a whole-dynasty guess highly for a reign-dated object', () => {
    const r = scoreChrono({ start: 1644, end: 1911 }, { earliest: 1662, latest: 1722 });
    expect(r.points).toBeGreaterThan(4300);
    expect(r.points).toBeLessThan(5000);
  });
  it('gives full marks for a guess inside the accepted range', () => {
    expect(scoreChrono({ start: 1662, end: 1722 }, { earliest: 1644, latest: 1911 }).points).toBe(5000);
  });
  it('is more lenient with distant prehistory than with recent centuries', () => {
    const neo = scoreChrono({ start: -1600, end: -1046 }, { earliest: -2500, latest: -2000 }).points; // 400 yrs off
    const late = scoreChrono({ start: 1368, end: 1644 }, { earliest: 1750, latest: 1800 }).points;  // 106 yrs off
    expect(neo).toBeGreaterThan(1000);
    expect(late).toBeGreaterThan(neo * 0.5);
  });
});

describe('date parsing', () => {
  it.each([
    ['ca. 1200–1046 BCE', -1200, -1046],
    ['206 BCE–9 CE', -206, 9],
    ['12th century', 1100, 1199],
    ['late 12th–early 13th century', 1159, 1240],
    ['4th–3rd century BCE', -400, -201],
    ['1713–22', 1713, 1722],
    ['1500s', 1500, 1599],
    ['618-907', 618, 907],
  ])('%s', (s, e, l) => {
    const r = parseEnglishDate(s)!;
    expect(r.earliest).toBe(e);
    expect(r.latest).toBe(l);
  });
});

const base: SourceRecord = {
  museum: 'cma', museumObjectId: '1', accession: '1', recordUrl: 'x', titleEn: 'Bowl',
  image: { display: 'a', zoom: 'a', thumb: 'a' }, license: 'CC0', attribution: 'x',
};

describe('normalisation', () => {
  it('maps Met reign-mark periods to the reign and Jingdezhen', () => {
    const o = normalize({ ...base, periodText: 'Qing dynasty (1644–1911), Kangxi mark and period (1662–1722)', dateEarliest: 1713, dateLatest: 1722, medium: 'Porcelain with peach-bloom glaze (Jingdezhen ware)', classification: 'Ceramics' }).object!;
    expect(o.periodIds[0]).toBe('kangxi');
    expect(o.geo.placeId).toBe('kiln-jingdezhen');
    expect(o.geo.basis).toBe('kiln-attribution');
  });
  it('disambiguates the two Jin dynasties by date', () => {
    const a = normalize({ ...base, periodText: 'Jin dynasty', dateEarliest: 1150, dateLatest: 1200, medium: 'stoneware' }).object!;
    const b = normalize({ ...base, periodText: 'Jin dynasty', dateEarliest: 300, dateLatest: 350, medium: 'stoneware' }).object!;
    expect(a.periodIds).toContain('jin-jurchen');
    expect(b.periodIds[0]).toMatch(/jin/);
    expect(b.periodIds).not.toContain('jin-jurchen');
  });
  it('never uses a find-spot as the place of manufacture', () => {
    const o = normalize({ ...base, periodText: 'Tang dynasty', dateEarliest: 700, dateLatest: 750, originText: "purportedly found at Shaanxi province, Xi'an, China", medium: 'earthenware' }).object!;
    expect(o.geo.precision).toBe(5);
    expect(o.playable).toBe('chronology-only');
  });
  it('does not read "imitating Ge ware" as Ge ware', () => {
    const o = normalize({ ...base, periodText: 'Qing dynasty', dateEarliest: 1736, dateLatest: 1795, medium: 'Porcelain with glaze imitating Ge ware' }).object!;
    expect(o.geo.placeId).not.toBe('kiln-ge');
  });
  it('places archaeological cultures in their culture area', () => {
    const o = normalize({ ...base, culture: 'Liangzhu culture', periodText: 'Neolithic period', dateText: 'ca. 3300–2250 BCE', medium: 'Jade' }).object!;
    expect(o.periodIds[0]).toBe('liangzhu');
    expect(o.geo.precision).toBe(4);
  });
  it('treats "China" alone as unknown place', () => {
    const o = normalize({ ...base, periodText: 'Ming dynasty', dateEarliest: 1400, dateLatest: 1500, originText: 'China', medium: 'Bronze' }).object!;
    expect(o.geo.precision).toBe(5);
  });
  it('parses NPM Chinese era strings', () => {
    const o = normalize({ ...base, museum: 'npm', titleEn: undefined, titleZhHant: '青花纏枝蓮紋碗', periodTextZh: '明永樂', classification: '陶瓷器' }).object!;
    expect(o.periodIds[0]).toBe('yongle');
    expect(o.title['zh-Hans']).toBe('青花缠枝莲纹碗');
    expect(o.geo.placeId).toBe('city-jingdezhen');
  });
  it('rejects objects without an open licence', () => {
    expect(normalize({ ...base, license: null }).reject).toBe('not-open-licence');
  });
});

describe('daily selection', () => {
  const idx: IndexEntry[] = Array.from({ length: 400 }, (_, i) => ({
    id: `o${i}`, m: 'cma', c: (['ceramics', 'bronze', 'jade', 'painting'] as const)[i % 4],
    p: ['liangzhu', 'shang', 'han', 'tang', 'northern-song', 'yuan', 'ming', 'qing'][i % 8], e: 0, l: 0, g: 1, r: 'east', s: 0,
  }));
  it('is deterministic and returns ten distinct objects', () => {
    const a = makeDailySelector(idx).select('2026-12-09');
    const b = makeDailySelector([...idx].reverse()).select('2026-12-09');
    expect(a).toEqual(b);
    expect(new Set(a).size).toBe(10);
  });
  it('does not repeat objects across consecutive days', () => {
    const sel = makeDailySelector(idx);
    const seen = new Set<string>();
    for (let d = 0; d < 20; d++) for (const id of sel.select(dateOfDay(d))) { expect(seen.has(id)).toBe(false); seen.add(id); }
  });
  it('spans several eras each day', () => {
    const ids = makeDailySelector(idx).select('2026-12-09');
    const eras = new Set(ids.map((id) => idx.find((e) => e.id === id)!.p));
    expect(eras.size).toBeGreaterThanOrEqual(7);
  });
});

describe('translations', () => {
  it('every language has every key, non-empty', () => {
    for (const m of [zhHans, zhHant]) for (const k of Object.keys(en)) expect((m as any)[k], k).toBeTruthy();
  });
  it('every period and place is named in all three languages', () => {
    for (const p of [...ALL_PERIODS, ...PLACES]) for (const l of ['en', 'zh-Hans', 'zh-Hant'] as const) expect(p.name[l], `${p.id} ${l}`).toBeTruthy();
  });
  it('Simplified strings contain no common Traditional-only characters', () => {
    const tradOnly = /[這個們來時說會國點與錄繪圖畫館區際實現產選擇隸屬東將歷種開關傳應陽產級認動續簡]/;
    for (const [k, v] of Object.entries(zhHans)) expect(tradOnly.test(v), `${k}: ${v}`).toBe(false);
  });
});

import { readFileSync } from 'node:fs';
import { scoreGeoArea } from '../shared/scoring';
import { distanceToGeometryKm, pointInGeometry, type AreaGeometry } from '../shared/geometry';

describe('area geometry and scoring', () => {
  // ~1° square around (30N, 120E)
  const square: AreaGeometry = { type: 'Polygon', coordinates: [[[119.5, 29.5], [120.5, 29.5], [120.5, 30.5], [119.5, 30.5], [119.5, 29.5]]] };
  it('detects points inside and outside', () => {
    expect(pointInGeometry(30, 120, square)).toBe(true);
    expect(pointInGeometry(31, 120, square)).toBe(false);
  });
  it('measures distance to the nearest border', () => {
    expect(distanceToGeometryKm(30, 120, square)).toBe(0);
    expect(distanceToGeometryKm(31.5, 120, square)).toBeCloseTo(110.6, 0); // 1° of latitude north of the edge
  });
  it('gives full marks anywhere inside the area, fewer outside', () => {
    expect(scoreGeoArea({ lat: 29.6, lon: 119.6 }, [square]).points).toBe(5000);
    const out = scoreGeoArea({ lat: 32, lon: 120 }, [square]);
    expect(out.points).toBeLessThan(5000);
    expect(out.distanceKm).toBeGreaterThan(150);
  });
  it('accepts either of two areas ("Henan or Hebei")', () => {
    const other: AreaGeometry = { type: 'Polygon', coordinates: [[[100, 40], [101, 40], [101, 41], [100, 41], [100, 40]]] };
    expect(scoreGeoArea({ lat: 40.5, lon: 100.5 }, [square, other]).points).toBe(5000);
  });
  it('every gazetteer place has a boundary that contains its marker', () => {
    const places = JSON.parse(readFileSync('public/data/places.json', 'utf8')) as Record<string, AreaGeometry>;
    for (const p of PLACES) {
      expect(places[p.id], p.id).toBeTruthy();
      expect(pointInGeometry(p.lat, p.lon, places[p.id]), p.id).toBe(true);
    }
  });
  it('a pin in Beijing’s urban area is inside the Beijing city boundary, one in Tianjin is not', () => {
    const places = JSON.parse(readFileSync('public/data/places.json', 'utf8')) as Record<string, AreaGeometry>;
    expect(pointInGeometry(39.92, 116.40, places['city-beijing'])).toBe(true);
    expect(pointInGeometry(39.13, 117.20, places['city-beijing'])).toBe(false);
  });
});

import { roundPoints } from '../shared/scoring';
import { TIME_ONLY_POSITIONS } from '../shared/daily';
import { placeFromDescription } from '../scripts/ingest/describe';

describe('time-only rounds', () => {
  const full: IndexEntry[] = Array.from({ length: 300 }, (_, i) => ({ id: `f${i}`, m: 'cma', c: 'ceramics', p: ['shang', 'han', 'tang', 'northern-song', 'yuan', 'ming', 'qing', 'liangzhu'][i % 8], e: 0, l: 0, g: 1, r: 'east', s: 0 }));
  const timeOnly: IndexEntry[] = Array.from({ length: 300 }, (_, i) => ({ id: `t${i}`, m: 'npm', c: 'jade', p: ['han', 'tang', 'qing', 'ming'][i % 4], e: 0, l: 0, g: 5, r: null, s: 0, t: 1 }));
  const sel = makeDailySelector([...full, ...timeOnly]);
  it('puts two time-only objects at positions 4 and 8', () => {
    const ids = sel.select('2026-12-20');
    expect(ids).toHaveLength(10);
    TIME_ONLY_POSITIONS.forEach((p) => expect(ids[p].startsWith('t')).toBe(true));
    expect(ids.filter((id) => id.startsWith('t'))).toHaveLength(2);
  });
  it('never repeats time-only objects across days', () => {
    const seen = new Set<string>();
    for (let d = 0; d < 40; d++) for (const id of sel.select(dateOfDay(d)).filter((x) => x.startsWith('t'))) { expect(seen.has(id)).toBe(false); seen.add(id); }
  });
  it('ignores accessories (no t flag) and excluded museums', () => {
    const s2 = makeDailySelector([...full, ...timeOnly.map((e) => ({ ...e, t: undefined })), { ...timeOnly[0], id: 'aic-x', m: 'aic' as const }]);
    expect(s2.select('2026-12-20').some((id) => !id.startsWith('f'))).toBe(false);
  });
  it('counts the time score double so every object is worth 10,000', () => {
    expect(roundPoints(null, 5000)).toBe(10000);
    expect(roundPoints(4000, 3000)).toBe(7000);
  });
});

describe('places from museum descriptions', () => {
  it('accepts a statement about this object', () => {
    const r = placeFromDescription('此器應係十八世紀後期在廣州生產的文物。', undefined);
    expect(r?.kind === 'place' && r.place.id).toBe('city-guangzhou');
  });
  it('reads Ming/Qing 官窯 as Jingdezhen, not the Song Guan kilns', () => {
    const r = placeFromDescription('乾隆官窯致力於新、奇、巧作品的燒造，此品為此一潮流之下的產物。', undefined);
    expect(r?.kind === 'place' && r.place.id).toBe('city-jingdezhen');
  });
  it('ignores material sources, comparisons and context about techniques', () => {
    expect(placeFromDescription('此印所用雞血石，即浙江昌化所產印石。', undefined)).toBeNull();
    expect(placeFromDescription('全器光素。英國Bristol有類似製品。', undefined)).toBeNull();
    expect(placeFromDescription('本件撇口長頸。然而，這類裝飾工藝最晚在十二世紀已經出現在伊朗的卡桑(Kashan)窯口。', undefined)?.kind).not.toBe('foreign');
  });
  it('flags objects the museum says were made abroad', () => {
    expect(placeFromDescription('從質材、造形等看來，此像應是印度或尼泊爾所製。', undefined)?.kind).toBe('foreign');
  });
  it('reads English statements', () => {
    const r = placeFromDescription(undefined, 'This horseshoe-back armchair was made in Jiangsu province.');
    expect(r?.kind === 'place' && r.place.id).toBe('jiangsu');
  });
});
