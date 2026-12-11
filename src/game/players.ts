// "Today's players": every player's guesses for the daily challenge, stored in a small Supabase table
// (schema and access rules: supabase/schema.sql). Talks to Supabase's REST API directly — no SDK.
//
// Disabled unless the build has VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (the anon key is a public,
// read/insert-only key protected by row-level security). Without them the game works exactly as before.
// In development, ?demoPlayers adds synthetic guesses so the results page can be checked without a backend.

import type { RoundRecord } from './storage';
import { roundPoints } from '../../shared/scoring';

const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const playersEnabled = !!(URL_ && KEY);
const demo = import.meta.env.DEV && typeof location !== 'undefined' && location.search.includes('demoPlayers');

export interface PlayerGuess {
  lat: number | null;
  lon: number | null;
  period_id: string;
  geo_points: number | null;
  chrono_points: number;
  distance_km: number | null;
  gap_years: number;
}

/** Anonymous, random per-browser id so each player counts once per object. */
function clientId(): string {
  const k = 'jiangu:client';
  try {
    let id = localStorage.getItem(k);
    if (!id) { id = crypto.randomUUID(); localStorage.setItem(k, id); }
    return id;
  } catch { return crypto.randomUUID(); }
}

// New-style publishable keys (sb_publishable_…) go only in the apikey header; legacy anon keys are JWTs
// and are also sent as a bearer token.
const headers = (): Record<string, string> => ({
  apikey: KEY!,
  ...(KEY!.startsWith('sb_') ? {} : { Authorization: `Bearer ${KEY}` }),
  'Content-Type': 'application/json',
});

/** Record a guess (fire-and-forget; failures never affect the game). */
export function submitGuess(day: string, idx: number, objectId: string, r: RoundRecord): void {
  if (!playersEnabled) return;
  const row = {
    day, idx, object_id: objectId, client_id: clientId(),
    lat: r.pin ? Math.round(r.pin.lat * 1000) / 1000 : null, lon: r.pin ? Math.round(r.pin.lon * 1000) / 1000 : null,
    period_id: r.periodId, geo_points: r.geoPoints, chrono_points: r.chronoPoints, distance_km: r.distanceKm, gap_years: r.gapYears,
  };
  // Plain insert: a repeat from the same browser violates the unique (day, idx, client_id) constraint and is
  // refused by the database (HTTP 409), which we ignore. (An upsert / ON CONFLICT would need read access to
  // client_id, which is deliberately not granted.)
  fetch(`${URL_}/rest/v1/guesses`, { method: 'POST', headers: { ...headers(), Prefer: 'return=minimal' }, body: JSON.stringify(row) })
    .catch(() => { /* offline or backend down: ignore */ });
}

/** All players' guesses for one object of one day. */
export async function fetchGuesses(day: string, idx: number): Promise<PlayerGuess[] | null> {
  if (demo) return demoGuesses(day, idx);
  if (!playersEnabled) return null;
  try {
    const q = `day=eq.${day}&idx=eq.${idx}&select=lat,lon,period_id,geo_points,chrono_points,distance_km,gap_years&limit=20000`;
    const res = await fetch(`${URL_}/rest/v1/guesses?${q}`, { headers: headers() });
    return res.ok ? await res.json() : null;
  } catch { return null; }
}

export interface PlayerStats {
  n: number;
  closerPlace: number | null;   // % of players whose place score was lower than yours
  closerTime: number;           // % of players whose time score was lower than yours
  inside: number | null;        // % of players inside the accepted area
  medianMissKm: number | null;
  rightDates: number;           // % of players overlapping the accepted range
  commonPeriod: string | null;
  average: number;
}

export function computeStats(all: PlayerGuess[], me: RoundRecord | undefined): PlayerStats | null {
  if (!all.length) return null;
  const pct = (k: number) => Math.round((100 * k) / all.length);
  const withPlace = all.filter((g) => g.geo_points !== null);
  const misses = withPlace.map((g) => g.distance_km ?? 0).sort((a, b) => a - b);
  const counts = new Map<string, number>();
  for (const g of all) counts.set(g.period_id, (counts.get(g.period_id) ?? 0) + 1);
  const common = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  return {
    n: all.length,
    closerPlace: me && me.geoPoints !== null && withPlace.length ? pct(withPlace.filter((g) => (g.geo_points ?? 0) < me.geoPoints!).length) : null,
    closerTime: me ? pct(all.filter((g) => g.chrono_points < me.chronoPoints).length) : 0,
    inside: withPlace.length ? Math.round((100 * withPlace.filter((g) => (g.distance_km ?? 1) === 0).length) / withPlace.length) : null,
    medianMissKm: misses.length ? misses[Math.floor(misses.length / 2)] : null,
    rightDates: pct(all.filter((g) => g.gap_years === 0).length),
    commonPeriod: common,
    average: Math.round(all.reduce((a, g) => a + roundPoints(g.geo_points, g.chrono_points), 0) / all.length),
  };
}

/** Development only: plausible-looking guesses scattered around eastern China. */
function demoGuesses(day: string, idx: number): PlayerGuess[] {
  let s = [...`${day}${idx}`].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const periods = ['ming', 'qing', 'song', 'tang', 'han', 'yuan', 'kangxi', 'qianlong'];
  return Array.from({ length: 400 }, () => {
    const lat = 23 + rnd() * 17, lon = 103 + rnd() * 19;
    const dist = Math.round(rnd() * 1200) * (rnd() < 0.15 ? 0 : 1);
    return { lat, lon, period_id: periods[Math.floor(rnd() * rnd() * periods.length)], geo_points: Math.round(5000 * Math.exp(-dist / 600)), chrono_points: Math.round(rnd() * 5000), distance_km: dist, gap_years: rnd() < 0.3 ? 0 : Math.round(rnd() * 400) };
  });
}
