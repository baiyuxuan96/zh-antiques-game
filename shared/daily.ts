// Deterministic daily challenge selection (spec §8).
//
// * The daily date rolls over at midnight China Standard Time (UTC+8) — the same for everyone, in every language.
// * Objects are grouped into era strata (Prehistory, Shang–Zhou, Qin–Han, …). Each day draws its ten objects
//   from a rotating plan of strata so every day spans the whole of Chinese history.
// * Within a stratum, objects are walked through a seeded permutation that is interleaved by category
//   (ceramic, bronze, painting, jade …), so an object does not reappear until its whole stratum is used up.
// * Past challenges are frozen into public/data/dailies.json by `npm run build:dailies`, so adding museums
//   or objects later never changes a challenge that has already been played.

import { ERA_GROUPS, PERIOD_BY_ID, ancestry, eraGroupOf, last } from './periods';
import type { IndexEntry } from './types';

export const DAILY_EPOCH = '2026-12-01';
export const DAILY_SIZE = 10;
export const SHORT_SIZE = 5;

/** Museums whose objects are kept out of the daily challenge — e.g. while their images can't be displayed.
 *  The Art Institute of Chicago's image server refuses images embedded on other sites (Dec 2026). */
export const DAILY_EXCLUDED_MUSEUMS: string[] = ['aic'];

export function chinaDate(now = new Date()): string {
  return new Date(now.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

export function dayNumber(date: string): number {
  return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${DAILY_EPOCH}T00:00:00Z`)) / 86400000);
}

export function dateOfDay(n: number): string {
  return new Date(Date.parse(`${DAILY_EPOCH}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
}

/** mulberry32 seeded PRNG */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function groupOf(e: IndexEntry): string {
  const top = last(ancestry(e.p));
  return eraGroupOf(top?.band ?? PERIOD_BY_ID[e.p]?.band ?? 'qing');
}

/**
 * Seeded permutation of a stratum, interleaved round-robin over (category × attribution type × region) for
 * variety — otherwise the Ming and Qing strata would be dominated by reign-dated Jingdezhen porcelain.
 */
function stratumOrder(entries: IndexEntry[], seed: number): IndexEntry[] {
  const rand = rng(seed);
  const byCat = new Map<string, IndexEntry[]>();
  for (const e of shuffle(entries, rand)) {
    const key = `${e.c}|${e.b ?? ''}|${e.r ?? ''}`;
    if (!byCat.has(key)) byCat.set(key, []);
    byCat.get(key)!.push(e);
  }
  const cats = shuffle([...byCat.keys()].sort(), rand);
  const out: IndexEntry[] = [];
  for (let i = 0; out.length < entries.length; i++) {
    for (const c of cats) { const l = byCat.get(c)!; if (i < l.length) out.push(l[i]); }
  }
  return out;
}

/** The plan of strata used on day n: one slot per non-empty stratum, extra slots to the largest strata. */
/**
 * The strata used on day n for `count` picks. When there are at least as many picks as strata (the main
 * pool: 8 picks, 9 eras) every non-empty stratum gets one slot and the extras rotate among the largest;
 * with fewer picks (time-only rounds) the slots rotate round-robin through all strata day by day.
 */
function planForDay(n: number, sizes: Map<string, number>, count: number): string[] {
  const groups = ERA_GROUPS.map((g) => g.id).filter((g) => (sizes.get(g) ?? 0) > 0);
  if (!groups.length || count <= 0) return [];
  if (count < groups.length) return Array.from({ length: count }, (_, i) => groups[(n * count + i) % groups.length]);
  const base = groups.slice(0, count);
  const extra: string[] = [];
  const bySize = [...groups].sort((a, b) => (sizes.get(b)! - sizes.get(a)!) || a.localeCompare(b));
  for (let i = 0; base.length + extra.length < count; i++) extra.push(bySize[(n + i) % Math.min(bySize.length, 5)]);
  return [...base, ...extra];
}

/** Deterministic, non-repeating picks from one pool, stratified by era and interleaved by category. */
function makeStratified(pool: IndexEntry[], count: number, salt: string) {
  const strata = new Map<string, IndexEntry[]>();
  for (const e of [...pool].sort((a, b) => a.id.localeCompare(b.id))) { const g = groupOf(e); if (!strata.has(g)) strata.set(g, []); strata.get(g)!.push(e); }
  const sizes = new Map([...strata].map(([k, v]) => [k, v.length]));
  const orderCache = new Map<string, IndexEntry[]>();
  const order = (g: string, cycle: number) => {
    const key = `${g}:${cycle}`;
    if (!orderCache.has(key)) orderCache.set(key, stratumOrder(strata.get(g)!, hashString(`${g}|${cycle}|${salt}`)));
    return orderCache.get(key)!;
  };
  return (date: string): string[] => {
    const n = Math.max(0, dayNumber(date));
    const used = new Map<string, number>();
    for (let d = 0; d < n; d++) for (const g of planForDay(d, sizes, count)) used.set(g, (used.get(g) ?? 0) + 1);
    const picks: string[] = [];
    for (const g of planForDay(n, sizes, count)) {
      const k = used.get(g) ?? 0;
      used.set(g, k + 1);
      const total = sizes.get(g)!;
      picks.push(order(g, Math.floor(k / total))[k % total].id);
    }
    return [...new Set(picks)];
  };
}

/** Time-only rounds per daily challenge, and where they sit (0-based positions: objects 4 and 8). */
export const TIME_ONLY_PER_DAY = 2;
export const TIME_ONLY_POSITIONS = [3, 7];

export interface DailySelector { select(date: string, size?: number): string[] }

/**
 * The daily challenge: 8 objects with a place of manufacture (place + time) and 2 time-only objects
 * (no defensible place; the date counts double). Index entries flagged `t` are eligible for time-only
 * rounds (excludes accessories such as silk wrappers and stands).
 */
export function makeDailySelector(index: IndexEntry[]): DailySelector {
  const allowed = (e: IndexEntry) => !DAILY_EXCLUDED_MUSEUMS.includes(e.m);
  const full = index.filter((e) => e.g <= 4 && allowed(e));
  const timeOnly = index.filter((e) => e.g === 5 && e.t === 1 && allowed(e));
  const timeCount = timeOnly.length ? TIME_ONLY_PER_DAY : 0;
  const pickFull = makeStratified(full, DAILY_SIZE - timeCount, 'jiangu');
  const pickTime = makeStratified(timeOnly, timeCount, 'jiangu-time');
  return {
    select(date: string, size = DAILY_SIZE) {
      const main = shuffle(pickFull(date), rng(hashString(`order|${date}`)));
      const extra = timeCount ? pickTime(date) : [];
      extra.forEach((id, i) => main.splice(Math.min(TIME_ONLY_POSITIONS[i] ?? main.length, main.length), 0, id));
      return main.slice(0, size);
    },
  };
}
