// Client data access: a compact index of playable objects (loaded once), an optional index of
// chronology-only objects (loaded on demand), and object shards fetched by stable id hash.
import type { GameObject, IndexEntry } from '../../shared/types';
import { shardFile, shardOf } from '../../shared/shards';
import type { AreaGeometry } from '../../shared/geometry';

const BASE = import.meta.env.BASE_URL;

export interface IndexFile { version: string; shards: number; objects: IndexEntry[] }

let indexPromise: Promise<IndexFile> | null = null;
let fullIndexPromise: Promise<IndexFile> | null = null;
let dailiesPromise: Promise<Record<string, string[]>> | null = null;
const shardCache = new Map<number, Promise<GameObject[]>>();

async function getJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, init);
  if (!res.ok) throw new Error(`${res.status} ${path}`);
  return res.json();
}

/** Fully playable objects (place + time). Used by the daily challenge and default practice. */
export function loadIndex(): Promise<IndexFile> {
  indexPromise ??= getJson<IndexFile>('data/index.json').catch((e) => { indexPromise = null; throw e; });
  return indexPromise;
}

/** Playable + chronology-only objects. Used by Explore and time-only practice. */
export function loadFullIndex(): Promise<IndexFile> {
  fullIndexPromise ??= Promise.all([loadIndex(), getJson<IndexFile>('data/index-chronology.json')])
    .then(([a, b]) => ({ ...a, objects: [...a.objects, ...b.objects] }))
    .catch((e) => { fullIndexPromise = null; throw e; });
  return fullIndexPromise;
}

let placesPromise: Promise<Record<string, AreaGeometry>> | null = null;
/** Boundary polygons of every gazetteer place (built by scripts/build-places.ts). */
export function loadPlaces(): Promise<Record<string, AreaGeometry>> {
  placesPromise ??= getJson<Record<string, AreaGeometry>>('data/places.json').catch(() => { placesPromise = null; return {}; });
  return placesPromise;
}

export function loadDailies(): Promise<Record<string, string[]>> {
  // Always revalidate (cheap: 304 when unchanged), so a withdrawn object's replacement reaches players at once.
  dailiesPromise ??= getJson<Record<string, string[]>>('data/dailies.json', { cache: 'no-cache' }).catch(() => ({}));
  return dailiesPromise;
}

function loadShard(n: number): Promise<GameObject[]> {
  if (!shardCache.has(n)) {
    const p = getJson<GameObject[]>(shardFile(n));
    p.catch(() => shardCache.delete(n));
    shardCache.set(n, p);
  }
  return shardCache.get(n)!;
}

export async function getObjects(ids: string[]): Promise<GameObject[]> {
  const shards = [...new Set(ids.map(shardOf))];
  const loaded = (await Promise.all(shards.map(loadShard))).flat();
  const map = new Map(loaded.map((o) => [o.id, o]));
  return ids.map((id) => map.get(id)).filter((o): o is GameObject => !!o);
}

export async function getObject(id: string): Promise<GameObject | null> {
  return (await getObjects([id]))[0] ?? null;
}

/** Preload an image so the next round appears instantly. */
export function preloadImage(url: string) {
  const img = new Image();
  img.referrerPolicy = 'no-referrer';
  img.src = url;
}
