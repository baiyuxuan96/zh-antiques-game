// How each gazetteer place maps to real administrative boundaries (spec §6: "use a representative
// geographical area … or polygon"). The game accepts a pin anywhere inside the resulting area.
//
// Boundary data: geoBoundaries (https://www.geoboundaries.org), China ADM1 (public domain) and
// ADM2 county-level units (PDDL, from the National Administration of Surveying, Mapping and Geoinformation).
//
// Defaults (see scripts/build-places.ts):
//   province             → the province polygon containing its representative point
//   city / site / kiln   → a generous city area: the county containing the point plus the neighbouring
//                          counties of the same province within CITY_KM (≈ a prefecture-level city)
//   municipalities       → the whole municipality (Beijing, Shanghai …)
// Explicit specs below cover broad regions, archaeological culture areas and multi-county kiln districts.

export type AreaSpec =
  /** Union of whole provinces (gazetteer province ids). */
  | { type: 'provinces'; ids: string[] }
  /** Union of the county-level units whose centre lies within `km` of `center`, limited to the listed provinces. */
  | { type: 'counties-near'; center: [number, number]; km: number; provinces: string[] }
  /** Union of the county-level units containing each point. */
  | { type: 'counties-at'; points: [number, number][] }
  /** County-level units by (pinyin) name in the boundary data; duplicates resolved to the one nearest the place. */
  | { type: 'counties-named'; names: string[] }
  /** A generous "city" area: the county containing the place plus every county in the same province whose
   *  centre lies within `km` (default CITY_KM) — roughly a prefecture-level city. */
  | { type: 'city'; km?: number };

/** Radius used for city / site / kiln-town areas (the boundary data has no prefecture level). */
export const CITY_KM = 65;

export const AREA_SPECS: Record<string, AreaSpec> = {
  // ── kiln districts spread over several counties ──
  'kiln-jun': { type: 'counties-near', center: [34.16, 113.47], km: 55, provinces: ['henan'] },
  'kiln-cizhou': { type: 'counties-near', center: [36.4, 114.3], km: 110, provinces: ['hebei', 'henan'] },
  'kiln-yue': { type: 'counties-near', center: [30.0, 121.0], km: 70, provinces: ['zhejiang'] },
  'kiln-qingbai': { type: 'counties-near', center: [29.29, 117.21], km: 140, provinces: ['jiangxi'] },
  'kiln-henan': { type: 'provinces', ids: ['henan'] },
  'kiln-ge': { type: 'provinces', ids: ['zhejiang'] },
  // Cities that are province-level municipalities: the whole municipality.
  'city-beijing': { type: 'provinces', ids: ['beijing'] },
  'city-shanghai': { type: 'provinces', ids: ['shanghai'] },
  'city-songjiang': { type: 'provinces', ids: ['shanghai'] },

  // ── archaeological culture areas (approximate core distributions) ──
  'culture-yangshao': { type: 'counties-near', center: [34.7, 110.3], km: 380, provinces: ['henan', 'shaanxi', 'shanxi'] },
  'culture-majiayao': { type: 'counties-near', center: [36.0, 103.4], km: 300, provinces: ['gansu', 'qinghai', 'ningxia'] },
  'culture-hongshan': { type: 'counties-near', center: [41.9, 120.0], km: 220, provinces: ['liaoning', 'neimenggu', 'hebei'] },
  'culture-dawenkou': { type: 'counties-near', center: [35.4, 117.6], km: 230, provinces: ['shandong', 'jiangsu', 'anhui', 'henan'] },
  'culture-liangzhu': { type: 'counties-near', center: [30.8, 120.3], km: 140, provinces: ['zhejiang', 'jiangsu', 'shanghai'] },
  'culture-longshan': { type: 'provinces', ids: ['shandong'] },
  'culture-shijiahe': { type: 'counties-near', center: [30.7, 113.0], km: 140, provinces: ['hubei'] },
  'culture-qijia': { type: 'counties-near', center: [35.8, 103.8], km: 280, provinces: ['gansu', 'qinghai', 'ningxia'] },
  'site-erlitou': { type: 'counties-near', center: [34.69, 112.69], km: 60, provinces: ['henan'] },
  'site-sanxingdui': { type: 'counties-near', center: [30.99, 104.2], km: 40, provinces: ['sichuan'] },
  'culture-dian': { type: 'counties-near', center: [24.8, 102.7], km: 90, provinces: ['yunnan'] },

  // ── broad regions ──
  'region-north': { type: 'provinces', ids: ['beijing', 'tianjin', 'hebei', 'shanxi', 'shandong', 'henan', 'shaanxi'] },
  'region-south': { type: 'provinces', ids: ['guangdong', 'guangxi', 'fujian', 'hainan', 'hongkong', 'jiangxi', 'hunan'] },
  'region-central-plains': { type: 'provinces', ids: ['henan'] },
  'region-jiangnan': { type: 'counties-near', center: [30.9, 120.2], km: 200, provinces: ['jiangsu', 'zhejiang', 'shanghai', 'anhui'] },
  'region-southeast': { type: 'provinces', ids: ['zhejiang', 'fujian'] },
  'region-northwest': { type: 'provinces', ids: ['shaanxi', 'gansu', 'ningxia', 'qinghai', 'xinjiang'] },
  'region-northeast': { type: 'provinces', ids: ['liaoning', 'jilin', 'heilongjiang'] },
  'region-southwest': { type: 'provinces', ids: ['sichuan', 'chongqing', 'guizhou', 'yunnan'] },
  'region-sichuan-basin': { type: 'counties-near', center: [30.3, 105.0], km: 230, provinces: ['sichuan', 'chongqing'] },
  'region-yellow-river': { type: 'provinces', ids: ['gansu', 'ningxia', 'shaanxi', 'shanxi', 'henan', 'shandong'] },
  'region-yangzi': { type: 'provinces', ids: ['sichuan', 'chongqing', 'hubei', 'hunan', 'jiangxi', 'anhui', 'jiangsu', 'shanghai'] },
  'region-lake-tai': { type: 'counties-near', center: [31.0, 120.3], km: 120, provinces: ['jiangsu', 'zhejiang', 'shanghai'] },
  'region-ordos': { type: 'counties-near', center: [39.8, 110.0], km: 230, provinces: ['neimenggu', 'shaanxi', 'shanxi', 'ningxia'] },
};
