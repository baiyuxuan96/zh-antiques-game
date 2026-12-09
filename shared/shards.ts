// Objects are stored in SHARDS files, chosen by a stable hash of the object id, so the client can
// fetch just the files it needs (a daily challenge touches at most ten ~150 KB shards).
export const SHARDS = 512;

export function shardOf(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) % SHARDS;
}

export const shardFile = (n: number) => `data/objects/${String(n).padStart(3, '0')}.json`;
