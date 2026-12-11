// Scoring. Documented in docs/SCORING.md — keep the two in sync.
//
// Each object is worth up to 10,000 points: 5,000 for place, 5,000 for time.

import { haversineKm } from './gazetteer';
import { distanceToGeometryKm, type AreaGeometry } from './geometry';
import type { GeoPrecision } from './types';

export const MAX_PART = 5000;

/** Distance (km) beyond the tolerance zone at which the geography score falls to ~37% (1/e). */
export const GEO_DECAY_KM = 600;

/** Minimum tolerance by precision level, in km. The object's own uncertainty radius is used if larger. */
export const GEO_MIN_TOLERANCE: Record<GeoPrecision, number> = { 1: 40, 2: 120, 3: 300, 4: 150, 5: 0 };

export interface GeoAnswer { lat: number; lon: number; radiusKm: number; precision: GeoPrecision }

export function geoTolerance(a: GeoAnswer): number {
  return Math.max(a.radiusKm, GEO_MIN_TOLERANCE[a.precision]);
}

/**
 * Place score against real boundaries: full marks anywhere inside the accepted area (a county, a
 * province, a culture area …); outside it, points fall with the distance to the area's nearest border.
 */
export function scoreGeoArea(guess: { lat: number; lon: number }, areas: AreaGeometry[]): { points: number; distanceKm: number } {
  const distanceKm = Math.min(...areas.map((g) => distanceToGeometryKm(guess.lat, guess.lon, g)));
  return { points: Math.round(MAX_PART * Math.exp(-distanceKm / GEO_DECAY_KM)), distanceKm };
}

/** Fallback when no boundary is available: a circle of the place's uncertainty radius. */
export function scoreGeo(guess: { lat: number; lon: number }, answer: GeoAnswer): { points: number; distanceKm: number; excessKm: number } {
  const distanceKm = haversineKm(guess.lat, guess.lon, answer.lat, answer.lon);
  const excessKm = Math.max(0, distanceKm - geoTolerance(answer));
  const points = Math.round(MAX_PART * Math.exp(-excessKm / GEO_DECAY_KM));
  return { points, distanceKm, excessKm };
}

/**
 * Chronology.
 *  - gap = years between the guessed interval and the accepted interval (0 if they overlap).
 *  - tolerance T grows with the age of the object: a 100-year miss matters more for a Qing vase than for a
 *    Neolithic jar. T = 100 + 0.08 × (years before 2000 of the accepted midpoint).
 *  - closeness = exp(−gap / T)
 *  - precision factor rewards a guess that is not much wider than needed: coverage = share of the guessed
 *    interval that lies inside the accepted range. factor = 0.8 + 0.2 × min(1, coverage / 0.5).
 *    Picking the whole Qing dynasty for a Kangxi object (coverage ≈ 0.23) therefore still earns ~4,450.
 */
export function chronoTolerance(earliest: number, latest: number): number {
  const mid = (earliest + latest) / 2;
  return 100 + 0.08 * Math.max(0, 2000 - mid);
}

export function scoreChrono(guess: { start: number; end: number }, answer: { earliest: number; latest: number }): { points: number; gapYears: number; coverage: number } {
  const gs = Math.min(guess.start, guess.end);
  const ge = Math.max(guess.start, guess.end);
  const gapYears = ge < answer.earliest ? answer.earliest - ge : gs > answer.latest ? gs - answer.latest : 0;
  const T = chronoTolerance(answer.earliest, answer.latest);
  const closeness = Math.exp(-gapYears / T);
  const overlap = Math.max(0, Math.min(ge, answer.latest) - Math.max(gs, answer.earliest));
  const width = Math.max(1, ge - gs);
  const coverage = gapYears > 0 ? 0 : Math.min(1, (overlap || 1) / width);
  const factor = gapYears > 0 ? 1 : 0.8 + 0.2 * Math.min(1, coverage / 0.5);
  return { points: Math.round(MAX_PART * closeness * factor), gapYears, coverage };
}

/**
 * Points for one object (max 10,000). A time-only round (no place guess: geoPoints === null) counts its
 * time score double, so every object of the daily challenge is worth the same.
 */
export function roundPoints(geoPoints: number | null, chronoPoints: number): number {
  return geoPoints === null ? 2 * chronoPoints : geoPoints + chronoPoints;
}

/** Colour band for share grids and result displays. */
export function band(points: number): 0 | 1 | 2 | 3 | 4 {
  if (points >= 4500) return 4;
  if (points >= 3500) return 3;
  if (points >= 2000) return 2;
  if (points >= 750) return 1;
  return 0;
}
