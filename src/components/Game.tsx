// The play screen: a full-screen map with the dynasty timeline across the top and the object panel
// floating over the map on the right. After a guess, only the panel changes (scores + object details);
// the map shows the answer in place.

import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { GameObject } from '../../shared/types';
import { PERIOD_BY_ID, formatRange } from '../../shared/periods';
import { nearestProvince } from '../../shared/gazetteer';
import { scoreChrono, scoreGeo, scoreGeoArea, geoTolerance, MAX_PART, band, roundPoints } from '../../shared/scoring';
import type { AreaGeometry } from '../../shared/geometry';
import { useI18n } from '../i18n';
import { loadPlaces, preloadImage } from '../game/data';
import type { RoundRecord, Session } from '../game/storage';
import { ObjectViewer } from './ObjectViewer';
import { MapPicker, type LatLon } from './MapPicker';
import { Timeline } from './Timeline';
import { ObjectInfo } from './ObjectInfo';
import { LangSwitch } from './LangSwitch';
import { Seal, sealKindFor } from './Seal';

interface Props {
  session: Session;
  objects: GameObject[];
  onRound: (r: RoundRecord) => void;
  onFinish: () => void;
}

/** Width of the floating object panel; the map keeps its framing clear of it. */
const PANEL_W = 400;

export function Game({ session, objects, onRound, onFinish }: Props) {
  const { t, loc, num, lang } = useI18n();
  const [revealIdx, setRevealIdx] = useState<number | null>(null);
  const idx = revealIdx ?? session.rounds.length;
  const obj = objects[idx];
  const timeOnly = !!session.timeOnly || obj?.geo.precision === 5;
  const [pin, setPin] = useState<LatLon | null>(null);
  const [periodId, setPeriodId] = useState<string | null>(null);
  const revealing = revealIdx !== null;
  const round = revealing ? session.rounds[revealIdx] : null;
  const [places, setPlaces] = useState<Record<string, AreaGeometry>>({});
  useEffect(() => { loadPlaces().then(setPlaces); }, []);
  /** Boundary polygons of the accepted area for the current object (empty → circle fallback). */
  const areas = useMemo(() => (obj?.geo.areaIds ?? []).map((id) => places[id]).filter(Boolean), [obj, places]);

  // Full-screen mode: hide the site header/footer while playing.
  useEffect(() => {
    document.body.classList.add('is-playing');
    return () => document.body.classList.remove('is-playing');
  }, []);

  // New object: clear guesses and preload the next image.
  useEffect(() => {
    if (revealing) return;
    setPin(null); setPeriodId(null);
    const next = objects[idx + 1];
    if (next) preloadImage(next.image.display);
  }, [idx, revealing, objects]);

  const reveal = useMemo(() => (revealing && obj && obj.geo.lat !== null && !timeOnly
    ? { answer: { lat: obj.geo.lat, lon: obj.geo.lon!, radiusKm: obj.geo.radiusKm, areas }, pin: round?.pin ?? null }
    : null), [revealing, obj, round, timeOnly, areas]);

  if (!obj) return null;

  const canSubmit = !!periodId && (timeOnly || !!pin);
  const submit = () => {
    if (!canSubmit || !periodId) return;
    const p = PERIOD_BY_ID[periodId];
    const chrono = scoreChrono({ start: p.start, end: p.end }, obj.date);
    const geo = !timeOnly && pin && obj.geo.lat !== null
      ? (areas.length
        ? scoreGeoArea(pin, areas)
        : scoreGeo(pin, { lat: obj.geo.lat, lon: obj.geo.lon!, radiusKm: obj.geo.radiusKm, precision: obj.geo.precision }))
      : null;
    onRound({ id: obj.id, pin: timeOnly ? null : pin, periodId, geoPoints: geo?.points ?? null, chronoPoints: chrono.points, distanceKm: geo ? Math.round(geo.distanceKm) : null, gapYears: chrono.gapYears });
    setRevealIdx(idx);
  };
  const next = () => {
    const isLast = revealIdx! >= session.ids.length - 1;
    setRevealIdx(null);
    if (isLast) onFinish();
  };

  const total = session.rounds.reduce((a, r) => a + roundPoints(r.geoPoints, r.chronoPoints), 0);
  const guessed = revealing ? PERIOD_BY_ID[round!.periodId] : periodId ? PERIOD_BY_ID[periodId] : null;
  const isLast = idx >= session.ids.length - 1;

  return (
    <div className={`play ${revealing ? 'is-revealed' : ''} ${timeOnly ? 'is-time-only' : ''}`}>
      <header className="play-top">
        <Link to="/" className="play-brand" aria-label={t('results.home')}>
          <span className="seal seal-sm" aria-hidden>{lang === 'zh-Hans' ? '鉴古' : '鑒古'}</span>
          <span className="play-brand-text">
            <span className="play-brand-name">{lang === 'en' ? 'Jiangu' : t('app.name')}</span>
            <span className="play-round">{t('play.objectOf', { n: idx + 1, total: session.ids.length })}</span>
          </span>
        </Link>
        <ol className="play-progress" aria-hidden>
          {session.ids.map((id, i) => {
            const r = session.rounds[i];
            const pts = r ? roundPoints(r.geoPoints, r.chronoPoints) / (2 * MAX_PART) : null;
            return <li key={id} className={`${i === idx ? 'is-current' : ''} ${pts !== null ? `is-done band-${band(pts * MAX_PART)}` : ''}`} />;
          })}
        </ol>
        <LangSwitch />
        <div className="play-score"><span>{t('results.total')}</span><strong>{num(total)}</strong></div>
      </header>

      <section className="play-timeline">
        <div className="play-tl-label">{t('play.when')}</div>
        <Timeline value={revealing ? round!.periodId : periodId} onChange={revealing ? undefined : setPeriodId}
          answer={revealing ? { earliest: obj.date.earliest, latest: obj.date.latest, periodIds: obj.periodIds } : null} />
        <dl className="play-tl-summary">
          {revealing && (
            <>
              <dt className="is-truth">{t('reveal.dates')}</dt>
              <dd className="is-truth">
                {obj.periodIds.map((id) => PERIOD_BY_ID[id] && loc(PERIOD_BY_ID[id].name)).filter(Boolean).join(' / ')}
                <small>{formatRange(obj.date.earliest, obj.date.latest, lang)}</small>
              </dd>
            </>
          )}
          <dt>{t('reveal.yourGuess')}</dt>
          <dd>
            {guessed ? <>{loc(guessed.name)}<small>{formatRange(guessed.start, guessed.end, lang, guessed.approx)}</small></> : <span className="muted">{t('play.choosePeriod')}</span>}
          </dd>
        </dl>
      </section>

      <div className="play-stage">
        <MapPicker pin={pin} onPin={revealing || timeOnly ? undefined : setPin} reveal={reveal} padRight={PANEL_W + 24} visibleKey={idx} />
        {timeOnly && <div className="play-map-note">{t('play.timeOnly')}</div>}

        <aside className={`play-panel ${revealing ? 'is-revealed' : ''}`}>
          <ObjectViewer object={obj} />
          {revealing && round && <Stamps object={obj} round={round} timeOnly={timeOnly} hasArea={areas.length > 0} sealKey={`${session.date ?? 'x'}:${obj.id}`} />}
          {revealing && <ObjectInfo object={obj} />}
        </aside>

        <div className="play-action">
          {!revealing ? (
            <>
              {!canSubmit && (
                <span className="play-hint">
                  {timeOnly ? t('play.needPeriod') : !pin ? t('play.tapMap') : t('play.needPeriod')}
                </span>
              )}
              {pin && !revealing && <span className="play-hint">{t('play.pinNear', { place: loc(nearestProvince(pin.lat, pin.lon).name) })}</span>}
              <button type="button" className="btn btn-primary btn-lg" disabled={!canSubmit} onClick={submit}>{t('play.submit')}</button>
            </>
          ) : (
            <button type="button" className="btn btn-primary btn-lg" onClick={next} autoFocus>{isLast ? t('play.results') : t('play.next')} →</button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Place / time / round score, shown under the image after a guess. */
/** Seal inscriptions (印文), read top-to-bottom; Simplified forms in the zh-Hans UI. */
const SEAL_TEXT = { place: ['地點', '地点'], time: ['年代', '年代'], total: ['總分', '总分'] } as const;

/** Place / time / round score as upright seals: 朱文 (red characters, red frame) for place and time,
 *  白文 (solid red, paper-coloured characters) for the total. */
/** A score this high shows in vermilion; lower scores use a mild ink colour. */
export const STAMP_RED_FROM = 4000;
/** Both place and time at least this high earn an accomplishment seal. */
export const SEAL_FROM = 4500;

/** Remembers which accomplishment seals have already been "printed", so the animation plays only once. */
function firstSealViewing(key: string | undefined): boolean {
  if (!key) return false;
  const k = `jiangu:v1:seal:${key}`;
  try {
    if (localStorage.getItem(k)) return false;
    localStorage.setItem(k, '1');
    return true;
  } catch { return false; }
}

export function Stamps({ object: o, round, timeOnly, hasArea, sealKey }: { object: GameObject; round: RoundRecord; timeOnly: boolean; hasArea: boolean; sealKey?: string }) {
  const { t, num, lang } = useI18n();
  const earned = !timeOnly && round.geoPoints !== null && round.geoPoints >= SEAL_FROM && round.chronoPoints >= SEAL_FROM;
  // Decide once per mount whether this is the first viewing (the animation must not replay on re-render).
  const [animateSeal] = useState(() => earned && firstSealViewing(sealKey));
  const tone = (pts: number, from = STAMP_RED_FROM) => (pts >= from ? 'is-high' : 'is-mild');
  const seal = (k: keyof typeof SEAL_TEXT) => <b className="stamp-seal" aria-hidden>{SEAL_TEXT[k][lang === 'zh-Hans' ? 1 : 0]}</b>;
  // With real boundaries, distanceKm is the distance to the border (0 = inside); otherwise to the centre.
  const tol = hasArea ? 0 : o.geo.lat !== null ? Math.round(geoTolerance({ lat: o.geo.lat, lon: o.geo.lon!, radiusKm: o.geo.radiusKm, precision: o.geo.precision })) : 0;
  const total = roundPoints(round.geoPoints, round.chronoPoints);
  return (
    <div className="stamps">
      {!timeOnly && round.geoPoints !== null && (
        <div className={`stamp stamp-place ${tone(round.geoPoints)}`}>
          {seal('place')}
          <strong>{num(round.geoPoints)}</strong>
          <span>{round.distanceKm !== null && round.distanceKm <= tol ? t('reveal.inside') : t('reveal.distance', { km: num(round.distanceKm ?? 0) })}</span>
          <em>{t('reveal.place')}</em>
        </div>
      )}
      <div className={`stamp stamp-time ${tone(round.chronoPoints)}`}>
        {seal('time')}
        <strong>{num(round.chronoPoints)}{timeOnly && <small className="stamp-x2"> ×2</small>}</strong>
        <span>{round.gapYears > 0 ? t('reveal.yearsOff', { years: num(round.gapYears) }) : t('reveal.overlap')}</span>
        <em>{t('reveal.time')}</em>
      </div>
      <div className={`stamp stamp-total ${tone(total, 2 * STAMP_RED_FROM)}`}>
        {seal('total')}
        <strong>{num(total)}</strong>
        <span>/ {num(2 * MAX_PART)}</span>
        <em>{t('reveal.total')}</em>
      </div>
      {earned && <Seal kind={sealKindFor(o.id)} animate={animateSeal} label={t('seal.label')} />}
    </div>
  );
}
