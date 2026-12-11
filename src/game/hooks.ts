import { useEffect, useState } from 'react';
import type { GameObject } from '../../shared/types';
import { chinaDate, makeDailySelector } from '../../shared/daily';
import { getObjects, loadDailies, loadFullIndex, loadIndex, type IndexFile } from './data';

export type Loadable<T> = { status: 'loading' } | { status: 'error'; error: string } | { status: 'ready'; data: T };

/** `full` includes chronology-only objects (a second, lazily loaded index). */
export function useIndex(full = false): Loadable<IndexFile> {
  const [s, set] = useState<Loadable<IndexFile>>({ status: 'loading' });
  useEffect(() => { (full ? loadFullIndex() : loadIndex()).then((data) => set({ status: 'ready', data }), (e) => set({ status: 'error', error: String(e) })); }, [full]);
  return s;
}

/** Ids of the daily challenge for a date: frozen list if published, otherwise computed. */
export async function dailyIds(date: string): Promise<string[]> {
  const dailies = await loadDailies();
  // Fallback for dates not frozen in dailies.json: compute from both indexes (time-only rounds need the second).
  const ids = dailies[date] ?? makeDailySelector((await loadFullIndex()).objects).select(date);
  return ids;
}

export function useObjects(ids: string[] | null): Loadable<GameObject[]> {
  const [s, set] = useState<Loadable<GameObject[]>>({ status: 'loading' });
  const key = ids?.join(',') ?? '';
  useEffect(() => {
    if (!ids) return;
    set({ status: 'loading' });
    getObjects(ids).then((data) => set({ status: 'ready', data }), (e) => set({ status: 'error', error: String(e) }));
  }, [key]);
  return s;
}

export const today = () => chinaDate();
