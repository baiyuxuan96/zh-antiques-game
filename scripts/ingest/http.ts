// Polite, cached HTTP for ingestion. Every response is cached under data/raw/<museum>/ so re-running
// the pipeline never re-downloads, and normalisation rules can be changed and re-applied offline.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

export const ROOT = join(import.meta.dirname, '..', '..');
export const rawDir = (museum: string) => join(ROOT, 'data', 'raw', museum);

const UA = 'zh-antiques-game ingestion (open-source educational game; contact via repository)';
let last = 0;

export async function sleep(ms: number) { return new Promise((r) => setTimeout(r, ms)); }

export async function getJson(url: string, opts: { minIntervalMs?: number; headers?: Record<string, string> } = {}): Promise<any> {
  const gap = opts.minIntervalMs ?? 250;
  for (let attempt = 0; attempt < 5; attempt++) {
    const wait = last + gap - Date.now();
    if (wait > 0) await sleep(wait);
    last = Date.now();
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json', ...opts.headers } });
      if (res.status === 404) return null;
      // 403 from CDN bot protection or 429: back off substantially, then retry.
      if (res.status === 429 || res.status === 403 || res.status >= 500) { await sleep((res.status === 403 ? 20000 : 3000) * (attempt + 1)); continue; }
      if (!res.ok) throw new Error(`${res.status} ${url}`);
      return await res.json();
    } catch (e) {
      if (attempt === 4) throw e;
      await sleep(1500 * (attempt + 1));
    }
  }
  throw new Error(`failed: ${url}`);
}

export async function cachedJson(file: string, url: string, opts?: Parameters<typeof getJson>[1]): Promise<any> {
  if (existsSync(file)) return JSON.parse(readFileSync(file, 'utf8'));
  const data = await getJson(url, opts);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(data));
  return data;
}

export function stripHtml(s: string | undefined | null): string | undefined {
  if (!s) return undefined;
  return s.replace(/<br\s*\/?>/gi, '\n').replace(/<\/p>/gi, '\n\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\n{3,}/g, '\n\n').trim() || undefined;
}
