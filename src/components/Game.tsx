import { useEffect, useMemo, useState } from 'react';
import type { GameObject } from '../../shared/types';
import { PERIOD_BY_ID } from '../../shared/periods';
import { nearestProvince } from '../../shared/gazetteer';
import { scoreChrono, scoreGeo, geoTolerance, MAX_PART } from '../../shared/scoring';
import { useI18n } from '../i18n';
import { preloadImage } from '../game/data';
import type { RoundRecord, Session } from '../game/storage';
import { ObjectViewer } from './ObjectViewer';
import { MapPicker, type LatLon } from './MapPicker';
import { Timeline } from './Timeline';
import { ObjectInfo, colon } from './ObjectInfo';

interface Props {
  session: Session;
  objects: GameObject[];
  onRound: (r: RoundRecord) => void;
  onFinish: () => void;
}

type Tab = 'object' | 'where' | 'when';

export function Game({ session, objects, onRound, onFinish }: Props) {
  const { t, loc, num } = useI18n();
  const [revealIdx, setRevealIdx] = useState<number | null>(null);
  const idx = revealIdx ?? session.rounds.length;
  const obj = objects[idx];
  const timeOnly = !!session.timeOnly || obj?.geo.precision === 5;
  const [pin, setPin] = useState<LatLon | null>(null);
  const [periodId, setPeriodId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('object');
  const revealing = revealIdx !== null;
  const round = revealing ? session.rounds[revealIdx] : null;

  // New object: clear guesses and preload the next image.
  useEffect(() => {
    if (revealing) return;
    setPin(null); setPeriodId(null); setTab('object');
    const next = objects[idx + 1];
    if (next) preloadImage(next.image.display);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [idx, revealing, objects]);

  const reveal = useMemo(() => (revealing && obj && obj.geo.lat !== null && !timeOnly
    ? { answer: { lat: obj.geo.lat, lon: obj.geo.lon!, radiusKm: obj.geo.radiusKm }, pin: round?.pin ?? null }
    : null), [revealing, obj, round, timeOnly]);

  if (!obj) return null;

  const canSubmit = !!periodId && (timeOnly || !!pin);

  const submit = () => {
    if (!canSubmit || !periodId) return;
    const p = PERIOD_BY_ID[periodId];
    const chrono = scoreChrono({ start: p.start, end: p.end }, obj.date);
    const geo = !timeOnly && pin && obj.geo.lat !== null
      ? scoreGeo(pin, { lat: obj.geo.lat, lon: obj.geo.lon!, radiusKm: obj.geo.radiusKm, precision: obj.geo.precision })
      : null;
    onRound({ id: obj.id, pin: timeOnly ? null : pin, periodId, geoPoints: geo?.points ?? null, chronoPoints: chrono.points, distanceKm: geo ? Math.round(geo.distanceKm) : null, gapYears: chrono.gapYears });
    setRevealIdx(idx);
    setTab('where');
  };

  const next = () => {
    const last = revealIdx! >= session.ids.length - 1;
    setRevealIdx(null);
    if (last) onFinish();
  };

  const runningTotal = session.rounds.reduce((a, r) => a + (r.geoPoints ?? 0) + r.chronoPoints, 0);

  return (
    <div className="game">
      <div className="game-progress">
        <span>{t('play.objectOf', { n: idx + 1, total: session.ids.length })}</span>
        <ol className="dots" aria-hidden>
          {session.ids.map((id, i) => {
            const r = session.rounds[i];
            const pts = r ? (r.geoPoints ?? 0) + r.chronoPoints : null;
            return <li key={id} className={`dot ${i === idx ? 'is-current' : ''} ${pts !== null ? `is-done band-${Math.min(4, Math.floor((pts / ((r!.geoPoints === null ? 1 : 2) * MAX_PART)) * 5))}` : ''}`} />;
          })}
        </ol>
        <span className="game-total">{num(runningTotal)} {t('common.pts')}</span>
      </div>

      <div className="game-tabs" role="tablist">
        {(['object', ...(timeOnly ? [] : ['where']), 'when'] as Tab[]).map((k) => (
          <button key={k} role="tab" type="button" aria-selected={tab === k} className={tab === k ? 'is-active' : ''} onClick={() => setTab(k)}>
            {t(`play.tab.${k}`)}
            {k === 'where' && (pin || revealing) && <span className="tab-tick">●</span>}
            {k === 'when' && (periodId || revealing) && <span className="tab-tick">●</span>}
          </button>
        ))}
      </div>

      <div className={`game-grid ${timeOnly ? 'is-time-only' : ''}`} data-tab={tab}>
        <section className="pane pane-object">
          <ObjectViewer object={obj} />
        </section>

        {!timeOnly ? (
          <section className="pane pane-where">
            <div className="pane-head">
              <h2>{t('play.where')}</h2>
              <p className="muted small">{revealing ? '' : pin ? t('play.pinNear', { place: loc(nearestProvince(pin.lat, pin.lon).name) }) : t('play.tapMap')}</p>
            </div>
            <MapPicker pin={pin} onPin={revealing ? undefined : setPin} reveal={reveal} visibleKey={`${tab}-${idx}-${revealing}`} />
          </section>
        ) : (
          <section className="pane pane-where-note"><p className="note">{t('play.timeOnly')}</p></section>
        )}

        <section className="pane pane-when">
          <div className="pane-head"><h2>{t('play.when')}</h2></div>
          <Timeline value={revealing ? round!.periodId : periodId} onChange={revealing ? undefined : (id) => { setPeriodId(id); }}
            answer={revealing ? { earliest: obj.date.earliest, latest: obj.date.latest, periodIds: obj.periodIds } : null} />
        </section>
      </div>

      {!revealing ? (
        <div className="game-actions">
          <span className="muted small">{canSubmit ? '' : timeOnly ? t('play.needPeriod') : t('play.needBoth')}</span>
          <button type="button" className="btn btn-primary" disabled={!canSubmit} onClick={submit}>{t('play.submit')}</button>
        </div>
      ) : (
        <RevealSummary object={obj} round={round!} timeOnly={timeOnly} onNext={next} isLast={revealIdx! >= session.ids.length - 1} />
      )}

      {revealing && <ObjectInfo object={obj} />}
    </div>
  );
}

function RevealSummary({ object: o, round, timeOnly, onNext, isLast }: { object: GameObject; round: RoundRecord; timeOnly: boolean; onNext: () => void; isLast: boolean }) {
  const { t, num, loc, lang } = useI18n();
  const tol = o.geo.lat !== null ? Math.round(geoTolerance({ lat: o.geo.lat, lon: o.geo.lon!, radiusKm: o.geo.radiusKm, precision: o.geo.precision })) : 0;
  const guessed = PERIOD_BY_ID[round.periodId];
  const total = (round.geoPoints ?? 0) + round.chronoPoints;
  return (
    <div className="reveal">
      <div className="reveal-scores">
        {!timeOnly && round.geoPoints !== null && (
          <div className="score-card score-place">
            <div className="score-label">{t('reveal.place')}</div>
            <div className="score-value">{num(round.geoPoints)}</div>
            <div className="score-bar"><span style={{ width: `${(round.geoPoints / MAX_PART) * 100}%` }} /></div>
            <p className="small">{round.distanceKm !== null && round.distanceKm <= tol ? t('reveal.inside') : t('reveal.distance', { km: num(round.distanceKm ?? 0) })}</p>
            <p className="muted small">{t('reveal.tolerance', { km: num(tol), precision: t(`precision.${o.geo.precision}` as any) })}</p>
          </div>
        )}
        <div className="score-card score-time">
          <div className="score-label">{t('reveal.time')}</div>
          <div className="score-value">{num(round.chronoPoints)}</div>
          <div className="score-bar"><span style={{ width: `${(round.chronoPoints / MAX_PART) * 100}%` }} /></div>
          <p className="small">{t('reveal.yourGuess')}{colon(lang)}{guessed ? loc(guessed.name) : '—'}</p>
          <p className="muted small">{round.gapYears > 0 ? t('reveal.yearsOff', { years: num(round.gapYears) }) : t('reveal.overlap')}</p>
        </div>
        <div className="score-card score-total">
          <div className="score-label">{t('reveal.total')}</div>
          <div className="score-value">{num(total)}</div>
          <button type="button" className="btn btn-primary" onClick={onNext} autoFocus>{isLast ? t('play.results') : t('play.next')} →</button>
        </div>
      </div>
    </div>
  );
}
