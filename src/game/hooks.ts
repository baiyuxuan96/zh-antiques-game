import { useEffect, useState } from 'react';
import type { GameObject } from '../../shared/types';
import { chinaDate, makeDailySelector, SHORT_SIZE } from '../../shared/daily';
import { getObjects, loadDailies, loadFullIndex, loadIndex, type IndexFile } from './data';

export type Loadable<T> = { status: 'loading' } | { status: 'error'; error: string } | { status: 'ready'; data: T };

/** `full` includes chronology-only objects (a second, lazily loaded index). */
export function useIndex(full = false): Loadable<IndexFile> {
  const [s, set] = useState<Loadable<IndexFile>>({ status: 'loading' });
  useEffect(() => { (full ? loadFullIndex() : loadIndex()).then((data) => set({ status: 'ready', data }), (e) => set({ status: 'error', error: String(e) })); }, [full]);
  return s;
}

/** Ids of the daily (or short) challenge for a date: frozen list if published, otherwise computed. */
export async function dailyIds(date: string, short: boolean): Promise<string[]> {
  const [index, dailies] = await Promise.all([loadIndex(), loadDailies()]);
  const ids = dailies[date] ?? makeDailySelector(index.objects).select(date);
  return short ? ids.slice(0, SHORT_SIZE) : ids;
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
