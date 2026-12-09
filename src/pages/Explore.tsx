import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BANDS, PERIOD_BY_ID, ancestry, childrenOf, formatRange } from '../../shared/periods';
import type { GameObject } from '../../shared/types';
import { useI18n } from '../i18n';
import { getObjects, getObject } from '../game/data';
import { useIndex } from '../game/hooks';
import { ObjectInfo, objectTitle, placeLabel } from '../components/ObjectInfo';
import { ObjectViewer } from '../components/ObjectViewer';
import { MapPicker } from '../components/MapPicker';

const PAGE = 24;

/** Does the index entry belong to period `id` (itself or any descendant)? */
function inPeriod(primary: string, id: string): boolean {
  return ancestry(primary).some((p) => p.id === id) || (PERIOD_BY_ID[primary]?.band === id && PERIOD_BY_ID[primary]?.lane === 1);
}

export function Explore() {
  const { periodId } = useParams();
  const { t, loc, lang, num } = useI18n();
  const idx = useIndex(true);
  const [limit, setLimit] = useState(PAGE);
  const [objects, setObjects] = useState<GameObject[]>([]);

  const counts = useMemo(() => {
    if (idx.status !== 'ready') return {} as Record<string, number>;
    const c: Record<string, number> = {};
    for (const b of BANDS) c[b] = idx.data.objects.filter((o) => inPeriod(o.p, b)).length;
    return c;
  }, [idx]);

  const matching = useMemo(() => {
    if (idx.status !== 'ready' || !periodId) return [];
    return idx.data.objects.filter((o) => inPeriod(o.p, periodId)).sort((a, b) => a.e - b.e || a.g - b.g);
  }, [idx, periodId]);

  useEffect(() => { setLimit(PAGE); window.scrollTo({ top: 0 }); }, [periodId]);
  useEffect(() => {
    if (!matching.length) { setObjects([]); return; }
    getObjects(matching.slice(0, limit).map((o) => o.id)).then(setObjects);
  }, [matching, limit]);

  if (idx.status === 'loading') return <p className="loading">{t('common.loading')}</p>;
  if (idx.status === 'error') return <p className="error">{t('error.load')}</p>;

  if (!periodId || !PERIOD_BY_ID[periodId]) {
    return (
      <div className="page explore">
        <h1>{t('explore.title')}</h1>
        <p className="lead">{t('explore.intro')}</p>
        <ol className="period-list">
          {BANDS.map((b) => {
            const p = PERIOD_BY_ID[b];
            return (
              <li key={b}>
                <Link to={`/explore/${b}`} className={`period-item ${counts[b] ? '' : 'is-empty'}`}>
                  <span className="period-char">{loc(p.short)}</span>
                  <span className="period-name">{loc(p.name)}</span>
                  <span className="period-dates">{formatRange(p.start, p.end, lang, p.approx)}</span>
                  <span className="period-count">{t('explore.count', { n: num(counts[b] ?? 0) })}</span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  const p = PERIOD_BY_ID[periodId];
  const kids = childrenOf(periodId).filter((k) => k.kind !== 'reign' || p.kind === 'subperiod');
  const parent = p.parent ? PERIOD_BY_ID[p.parent] : null;
  return (
    <div className="page explore">
      <p><Link to={parent ? `/explore/${parent.id}` : '/explore'}>← {parent ? loc(parent.name) : t('explore.back')}</Link></p>
      <h1>{loc(p.name)}</h1>
      <p className="muted">{formatRange(p.start, p.end, lang, p.approx)} · {t('explore.count', { n: num(matching.length) })}</p>
      {p.note && <p className="lead">{loc(p.note)}</p>}
      {kids.length > 0 && (
        <div className="tl-chips explore-kids">
          {kids.map((k) => <Link key={k.id} className="tl-chip" to={`/explore/${k.id}`}><span className="tl-chip-name">{loc(k.short)}</span><span className="tl-chip-dates">{formatRange(k.start, k.end, lang, k.approx)}</span></Link>)}
        </div>
      )}
      {!matching.length && <p className="muted">{t('explore.empty')}</p>}
      <ul className="gallery">
        {objects.map((o) => <GalleryItem key={o.id} o={o} />)}
      </ul>
      {limit < matching.length && <button className="btn" onClick={() => setLimit((l) => l + PAGE)}>{t('explore.more')}</button>}
    </div>
  );

  function GalleryItem({ o }: { o: GameObject }) {
    const { pick } = useI18n();
    const place = placeLabel(o, loc);
    return (
      <li>
        <Link to={`/object/${o.id}`} className="gallery-item">
          <div className="gallery-img"><img src={o.image.thumb} alt="" loading="lazy" referrerPolicy="no-referrer" /></div>
          <strong>{objectTitle(o, pick)}</strong>
          <span className="muted small">{formatRange(o.date.earliest, o.date.latest, lang)}</span>
          <span className="muted small">{place ? t('explore.place', { place }) : t('explore.placeUnknown')}</span>
        </Link>
      </li>
    );
  }
}

export function ObjectPage() {
  const { id } = useParams();
  const { t } = useI18n();
  const [o, setO] = useState<GameObject | null | undefined>(undefined);
  useEffect(() => { if (id) getObject(id).then(setO, () => setO(null)); }, [id]);
  const reveal = useMemo(() => (o && o.geo.lat !== null ? { answer: { lat: o.geo.lat, lon: o.geo.lon!, radiusKm: o.geo.radiusKm }, pin: null } : null), [o]);
  if (o === undefined) return <p className="loading">{t('common.loading')}</p>;
  if (o === null) return <p className="error">{t('error.notFound')}</p>;
  return (
    <div className="page object-page">
      <div className="object-layout">
        <ObjectViewer object={o} showCaption />
        <div>
          {reveal && <div className="object-map"><MapPicker pin={null} reveal={reveal} compact /></div>}
          <ObjectInfo object={o} />
        </div>
      </div>
    </div>
  );
}
