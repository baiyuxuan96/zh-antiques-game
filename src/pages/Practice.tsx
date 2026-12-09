import { useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import type { Category, IndexEntry, MuseumId } from '../../shared/types';
import { ERA_GROUPS } from '../../shared/periods';
import { MACRO_REGIONS } from '../../shared/gazetteer';
import { groupOf, shuffle } from '../../shared/daily';
import { useI18n } from '../i18n';
import { useIndex } from '../game/hooks';
import { sessionKey, store, type Session } from '../game/storage';
import { SessionRunner } from './Play';

interface Filters { era: string; region: string; category: string; museum: string; timeOnly: boolean }
const FILTER_KEY = 'practice:filters';
const ROUNDS = 5;

export function filterPool(objects: IndexEntry[], f: Filters): IndexEntry[] {
  return objects.filter((o) =>
    (f.timeOnly || o.g <= 4)
    && (!f.era || groupOf(o) === f.era)
    && (!f.region || o.r === f.region)
    && (!f.category || o.c === f.category)
    && (!f.museum || o.m === f.museum));
}

export function newPracticeSession(objects: IndexEntry[], f: Filters): Session | null {
  const pool = filterPool(objects, f);
  if (!pool.length) return null;
  const ids = shuffle(pool, Math.random).slice(0, ROUNDS).map((o) => o.id);
  return { key: sessionKey('practice'), mode: 'practice', ids, rounds: [], timeOnly: f.timeOnly, createdAt: Date.now() };
}

export function Practice() {
  const { t, loc, num } = useI18n();
  const idx = useIndex(true);
  const navigate = useNavigate();
  const [f, setF] = useState<Filters>(() => store.get<Filters>(FILTER_KEY) ?? { era: '', region: '', category: '', museum: '', timeOnly: false });
  const objects = idx.status === 'ready' ? idx.data.objects : [];
  const pool = useMemo(() => filterPool(objects, f), [objects, f]);
  const cats = useMemo(() => [...new Set(objects.map((o) => o.c))].sort() as Category[], [objects]);
  const museums = useMemo(() => [...new Set(objects.map((o) => o.m))].sort() as MuseumId[], [objects]);

  const set = (patch: Partial<Filters>) => setF((old) => { const n = { ...old, ...patch }; store.set(FILTER_KEY, n); return n; });
  const start = () => {
    const s = newPracticeSession(objects, f);
    if (!s) return;
    store.set(s.key, s);
    navigate('/practice/play');
  };

  if (idx.status === 'loading') return <p className="loading">{t('common.loading')}</p>;
  if (idx.status === 'error') return <p className="error">{t('error.load')}</p>;

  const select = (label: string, value: string, onChange: (v: string) => void, options: [string, string][]) => (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">{t('practice.any')}</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );

  return (
    <div className="page practice">
      <h1>{t('practice.title')}</h1>
      <p className="lead">{t('practice.intro')}</p>
      <div className="filters">
        {select(t('practice.period'), f.era, (v) => set({ era: v }), ERA_GROUPS.map((g) => [g.id, loc(g.name)]))}
        {select(t('practice.region'), f.region, (v) => set({ region: v }), MACRO_REGIONS.map((r) => [r.id, loc(r.name)]))}
        {select(t('practice.category'), f.category, (v) => set({ category: v }), cats.map((c) => [c, t(`cat.${c}`)]))}
        {select(t('practice.museum'), f.museum, (v) => set({ museum: v }), museums.map((m) => [m, t(`museum.${m}`)]))}
        <fieldset className="field">
          <legend>{t('practice.mode')}</legend>
          <label className="radio"><input type="radio" checked={!f.timeOnly} onChange={() => set({ timeOnly: false })} /> {t('practice.mode.full')}</label>
          <label className="radio"><input type="radio" checked={f.timeOnly} onChange={() => set({ timeOnly: true, region: '' })} /> {t('practice.mode.time')}</label>
        </fieldset>
      </div>
      <p className="muted">{pool.length ? t('practice.count', { n: num(pool.length) }) : t('practice.none')}</p>
      <button type="button" className="btn btn-primary" disabled={!pool.length} onClick={start}>{t('practice.start')} →</button>
    </div>
  );
}

export function PracticePlay() {
  const { t } = useI18n();
  const idx = useIndex(true);
  const [session, setSession] = useState<Session | null>(() => store.get<Session>(sessionKey('practice')));
  if (!session) return <Navigate to="/practice" replace />;
  const again = () => {
    if (idx.status !== 'ready') return;
    const f = store.get<Filters>(FILTER_KEY) ?? { era: '', region: '', category: '', museum: '', timeOnly: !!session.timeOnly };
    const s = newPracticeSession(idx.data.objects, f);
    if (s) { store.set(s.key, s); setSession(s); window.scrollTo({ top: 0 }); }
  };
  return <SessionRunner initial={session} heading={t('results.practice')} onAgain={again} />;
}
