// Results screen, modelled on the play view: full-screen map, a strip of the day's objects along the
// bottom, and a panel on the right. "Today's game" shows every answer with your guesses and the share
// tools; selecting an object shows its accepted area, your pin, other players' guesses and the
// "Today's players" statistics.

import { EarnedSeal } from './Seal';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import type { GameObject } from '../../shared/types';
import { PERIOD_BY_ID, formatRange } from '../../shared/periods';
import { PLACE_BY_ID } from '../../shared/gazetteer';
import { MAX_PART, band, roundPoints } from '../../shared/scoring';
import type { AreaGeometry } from '../../shared/geometry';
import { useI18n } from '../i18n';
import { loadPlaces } from '../game/data';
import { sessionMax, sessionTotal, type RoundRecord, type Session } from '../game/storage';
import { shareCard, shareText } from '../game/share';
import { computeStats, fetchGuesses, type PlayerGuess } from '../game/players';
import { MapPicker, type OverviewMarker } from './MapPicker';
import { ObjectInfo, objectTitle, placeLabel } from './ObjectInfo';
import { ZoomOverlay } from './ObjectViewer';
import { Stamps } from './Game';
import { LangSwitch } from './LangSwitch';

interface Props { session: Session; objects: GameObject[]; heading: string; onAgain?: () => void }

const PANEL_W = 400;
const roundBand = (r: RoundRecord | undefined) => (r ? band(roundPoints(r.geoPoints, r.chronoPoints) / 2) : 0);

export function Results({ session: s, objects, heading }: Props) {
  const { t, num, lang, pick } = useI18n();
  const [sel, setSel] = useState<number | null>(null);
  const [places, setPlaces] = useState<Record<string, AreaGeometry>>({});
  const [guesses, setGuesses] = useState<Record<number, PlayerGuess[] | null>>({});

  useEffect(() => {
    document.body.classList.add('is-playing');
    loadPlaces().then(setPlaces);
    return () => document.body.classList.remove('is-playing');
  }, []);

  // Other players' guesses for the selected object (daily challenge only).
  useEffect(() => {
    if (sel === null || !s.date || sel in guesses) return;
    fetchGuesses(s.date, sel).then((g) => setGuesses((old) => ({ ...old, [sel]: g })));
  }, [sel, s.date]);

  const total = sessionTotal(s);
  const obj = sel !== null ? objects[sel] : null;
  const round = sel !== null ? s.rounds[sel] : undefined;
  const areas = useMemo(() => (obj?.geo.areaIds ?? []).map((id) => places[id]).filter(Boolean), [obj, places]);
  const others = sel !== null ? (guesses[sel] ?? []).filter((g) => g.lat !== null).map((g) => ({ lat: g.lat!, lon: g.lon! })) : null;

  const reveal = useMemo(() => {
    if (!obj || obj.geo.lat === null) return null;
    const placeNames = obj.geo.areaIds.map((id) => PLACE_BY_ID[id]).filter(Boolean);
    const title = (placeNames.length ? placeNames.map((p) => p.name[lang] ?? p.name.en).join(' / ') : obj.geo.evidence);
    const period = PERIOD_BY_ID[obj.periodIds[0]];
    const sub = `${period ? (period.short[lang] ?? period.short.en) + ' · ' : ''}${formatRange(obj.date.earliest, obj.date.latest, lang)}`;
    return { answer: { lat: obj.geo.lat, lon: obj.geo.lon!, radiusKm: obj.geo.radiusKm, areas }, pin: round?.pin ?? null, label: { title, sub } };
  }, [obj, areas, round, lang]);

  const markers = useMemo<OverviewMarker[] | null>(() => (sel === null
    ? objects.map((o, i): OverviewMarker | null => (o.geo.lat !== null
      ? { lat: o.geo.lat, lon: o.geo.lon!, n: i + 1, pin: s.rounds[i]?.pin ?? null, areas: o.geo.areaIds.map((id) => places[id]).filter(Boolean) }
      : null)).filter((m): m is OverviewMarker => !!m)
    : null), [sel, objects, s.rounds, places]);

  const playerCount = sel !== null ? guesses[sel]?.length ?? 0 : 0;

  return (
    <div className="play res">
      <header className="play-top">
        <Link to="/" className="play-brand" aria-label={t('results.home')}>
          <span className="seal seal-sm" aria-hidden>{lang === 'zh-Hans' ? '鉴古' : '鑒古'}</span>
          <span className="play-brand-text">
            <span className="play-brand-name">{lang === 'en' ? 'Jiangu' : t('app.name')}</span>
            <span className="play-round">{heading}</span>
          </span>
        </Link>
        <ol className="play-progress" aria-hidden>
          {s.ids.map((id, i) => <li key={id} className={`is-done band-${roundBand(s.rounds[i])}`} />)}
        </ol>
        <LangSwitch />
        <div className="play-score"><span>{t('results.final')}</span><strong>{num(total)}</strong></div>
      </header>

      <div className="play-stage">
        <MapPicker pin={null} reveal={sel !== null ? reveal : null} markers={markers} others={others} padRight={PANEL_W + 24} padBottom={130} mildArea />
        {sel !== null && playerCount > 0 && (
          <div className="res-legend"><i /> {t('players.legend')} · {num(playerCount)}</div>
        )}

        <aside className="play-panel res-panel">
          {sel === null || !obj
            ? <Overview session={s} objects={objects} heading={heading} onSelect={setSel} />
            : <ObjectResult key={obj.id} object={obj} round={round} guesses={guesses[sel]} hasArea={areas.length > 0} sealDate={s.date ?? 'x'} />}
        </aside>

        <nav className="res-strip" aria-label={t('results.breakdown')}>
          <button type="button" className={`res-tile res-tile-overview ${sel === null ? 'is-active' : ''}`} onClick={() => setSel(null)}>
            <span>{t('results.overview')}</span>
          </button>
          {objects.map((o, i) => (
            <button key={o.id} type="button" className={`res-tile ${sel === i ? 'is-active' : ''}`} onClick={() => setSel(i)} title={objectTitle(o, pick)}>
              <img src={o.image.thumb} alt="" referrerPolicy="no-referrer" loading="lazy" />
              <span className="res-tile-n">{i + 1}</span>
              <i className={`res-tile-bar band-${roundBand(s.rounds[i])}`} />
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}

/** "Today's game": final score, accuracy, share tools, best and hardest object. */
function Overview({ session: s, objects, heading, onSelect }: { session: Session; objects: GameObject[]; heading: string; onSelect: (i: number) => void }) {
  const { t, num, lang, pick } = useI18n();
  const [copied, setCopied] = useState(false);
  const total = sessionTotal(s);
  const max = sessionMax(s);
  const n = s.rounds.length || 1;
  const geoRounds = s.rounds.filter((r) => r.geoPoints !== null);
  const geoAcc = geoRounds.length ? geoRounds.reduce((a, r) => a + r.geoPoints!, 0) / (geoRounds.length * MAX_PART) : null;
  const chronoAcc = s.rounds.reduce((a, r) => a + r.chronoPoints, 0) / (n * MAX_PART);
  const scored = s.rounds.map((r, i) => ({ i, pts: roundPoints(r.geoPoints, r.chronoPoints) }));
  const sorted = [...scored].sort((a, b) => b.pts - a.pts);
  const brand = lang === 'en' ? 'Jiangu 鑒古' : `${t('app.name')} Jiangu`;
  const url = `${location.origin}${location.pathname}`;
  const labels = { place: t('reveal.place'), time: t('reveal.time') };

  const copy = async () => {
    const text = shareText(s, `${brand} · ${heading}`, labels, url, num);
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { window.prompt('', text); }
  };
  const download = async () => {
    const blob = await shareCard(s, { title: brand, subtitle: heading, scoreLine: `${num(total)} / ${num(max)}`, placeLabel: labels.place, timeLabel: labels.time, url: location.host });
    if (!blob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `jiangu-${s.date ?? 'game'}.png`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };

  return (
    <div className="res-overview">
      <p className="eyebrow">{t('results.overview')} · {s.date}</p>
      <h2 className="res-total">{num(total)} <span>/ {num(max)}</span></h2>
      <dl className="res-dots">
        <dt>{t('results.average')}</dt><dd>{num(Math.round(total / n))}</dd>
        {geoAcc !== null && <><dt>{t('results.geo')}</dt><dd>{Math.round(geoAcc * 100)}%</dd></>}
        <dt>{t('results.chrono')}</dt><dd>{Math.round(chronoAcc * 100)}%</dd>
      </dl>

      <div className="share-grid">
        <div className="share-row"><span>{labels.place}</span>{s.rounds.map((r, i) => <i key={i} className={`sq sq-${r.geoPoints === null ? 'na' : band(r.geoPoints)}`} />)}</div>
        <div className="share-row"><span>{labels.time}</span>{s.rounds.map((r, i) => <i key={i} className={`sq sq-${band(r.chronoPoints)}`} />)}</div>
      </div>
      <p className="legend muted small">{t('results.legend').split('|').map((label, i) => <span key={label}><i className={`sq sq-sm sq-${4 - i}`} />{label}</span>)}</p>
      <div className="row-buttons">
        <button type="button" className="btn btn-primary btn-sm" onClick={copy}>{copied ? t('results.copied') : t('results.copy')}</button>
        <button type="button" className="btn btn-sm" onClick={download}>{t('results.download')}</button>
      </div>

      {sorted.length > 1 && (
        <div className="res-highlights">
          {[['results.best', sorted[0]], ['results.worst', sorted[sorted.length - 1]]].map(([label, x]: any) => objects[x.i] && (
            <button key={label} type="button" className="res-highlight" onClick={() => onSelect(x.i)}>
              <img src={objects[x.i].image.thumb} alt="" referrerPolicy="no-referrer" />
              <span><em>{t(label)}</em><strong>{objectTitle(objects[x.i], pick)}</strong><small>{num(x.pts)} {t('common.pts')}</small></span>
            </button>
          ))}
        </div>
      )}
      <p className="muted small">{t('results.tomorrow')}</p>
      <p><Link to="/" className="btn btn-ghost btn-sm">{t('results.home')}</Link></p>
    </div>
  );
}

/** One object: card, today's players, stamps, description. */
function ObjectResult({ object: o, round, guesses, hasArea, sealDate }: { object: GameObject; round: RoundRecord | undefined; guesses: PlayerGuess[] | null | undefined; hasArea: boolean; sealDate: string }) {
  const { t, num, lang, loc, pick } = useI18n();
  const [zoom, setZoom] = useState(false);
  const [more, setMore] = useState(false);
  const stats = useMemo(() => (guesses ? computeStats(guesses, round) : null), [guesses, round]);
  const period = PERIOD_BY_ID[o.periodIds[0]];
  const place = placeLabel(o, loc);
  const desc = pick(o.description);
  const mine = round ? roundPoints(round.geoPoints, round.chronoPoints) : 0;
  const zhTitle = o.title[lang === 'zh-Hans' ? 'zh-Hans' : 'zh-Hant'] ?? o.title['zh-Hant'];

  return (
    <div className="res-object">
      <div className="res-card-row">
        <div className="res-thumb-col">
          <button type="button" className="res-thumb" onClick={() => setZoom(true)} aria-label={t('play.inspect')}>
            <img src={o.image.display} alt="" referrerPolicy="no-referrer" />
          </button>
          {round && <EarnedSeal objectId={o.id} round={round} sealKey={`${sealDate}:${o.id}`} />}
        </div>
        <div className="res-card">
          <h2>{objectTitle(o, pick)}</h2>
          {lang === 'en' && zhTitle && o.title.en && <p className="res-card-zh" lang="zh">{zhTitle}</p>}
          <p>{[place, period && loc(period.name), formatRange(o.date.earliest, o.date.latest, lang)].filter(Boolean).join(', ')}</p>
          {(o.medium || o.technique) && <p className="muted">{[o.medium, o.technique].filter(Boolean).join('; ')}</p>}
          <p className="res-card-museum">{t(`museum.${o.museum}` as any)}<span>No. {o.accession}</span></p>
        </div>
      </div>

      {guesses !== null && guesses !== undefined && (
        <section className="res-players">
          <h3>{t('players.title')} <span>{num(stats?.n ?? 0)}</span></h3>
          {stats ? (
            <>
              <p className="res-players-lead">
                {stats.closerPlace !== null ? t('players.closer', { place: stats.closerPlace, time: stats.closerTime }) : t('players.closerTime', { time: stats.closerTime })}
              </p>
              <dl className="res-dots">
                {stats.inside !== null && <><dt>{t('players.inside')}</dt><dd>{stats.inside}%</dd></>}
                {stats.medianMissKm !== null && <><dt>{t('players.median')}</dt><dd>{num(stats.medianMissKm)} {t('common.km')}</dd></>}
                <dt>{t('players.rightDates')}</dt><dd>{stats.rightDates}%</dd>
                {stats.commonPeriod && PERIOD_BY_ID[stats.commonPeriod] && <><dt>{t('players.common')}</dt><dd>{loc(PERIOD_BY_ID[stats.commonPeriod].name)}</dd></>}
                <dt>{t('players.average')}</dt><dd>{num(stats.average)}</dd>
              </dl>
              {round && <p className="res-you">{t('players.you', { diff: `${mine - stats.average >= 0 ? '+' : '−'}${num(Math.abs(mine - stats.average))}` })}</p>}
            </>
          ) : <p className="muted small">{t('players.first')}</p>}
        </section>
      )}

      {round && <Stamps object={o} round={round} timeOnly={round.geoPoints === null} hasArea={hasArea} />}

      {!more && desc && <p className="res-desc" lang={desc.lang === 'en' ? 'en' : 'zh'}>{desc.text}</p>}
      {more && <ObjectInfo object={o} />}
      <div className="row-buttons">
        <button type="button" className="btn btn-sm" onClick={() => setMore((m) => !m)}>{more ? t('results.readLess') : t('results.readMore')}</button>
        <a className="btn btn-sm btn-ghost" href={o.recordUrl} target="_blank" rel="noreferrer">{t('reveal.record')} ↗</a>
      </div>
      {zoom && createPortal(<ZoomOverlay src={o.image.zoom} fallback={o.image.display} onClose={() => setZoom(false)} />, document.body)}
    </div>
  );
}
