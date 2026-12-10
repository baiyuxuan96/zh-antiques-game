import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { GameObject } from '../../shared/types';
import { PERIOD_BY_ID } from '../../shared/periods';
import { MAX_PART, band } from '../../shared/scoring';
import { useI18n } from '../i18n';
import { sessionMax, sessionTotal, type Session } from '../game/storage';
import { shareCard, shareText } from '../game/share';
import { objectTitle } from './ObjectInfo';

interface Props { session: Session; objects: GameObject[]; heading: string; onAgain?: () => void }

export function Results({ session: s, objects, heading, onAgain }: Props) {
  const { t, num, loc, pick, lang } = useI18n();
  const [copied, setCopied] = useState(false);
  const total = sessionTotal(s);
  const max = sessionMax(s);
  const n = s.rounds.length || 1;
  const geoRounds = s.rounds.filter((r) => r.geoPoints !== null);
  const geoAcc = geoRounds.length ? geoRounds.reduce((a, r) => a + r.geoPoints!, 0) / (geoRounds.length * MAX_PART) : null;
  const chronoAcc = s.rounds.reduce((a, r) => a + r.chronoPoints, 0) / (n * MAX_PART);
  const perObj = s.rounds.map((r, i) => ({ r, o: objects[i], pts: (r.geoPoints ?? 0) + r.chronoPoints, max: (r.geoPoints === null ? 1 : 2) * MAX_PART }));
  const sorted = [...perObj].sort((a, b) => b.pts / b.max - a.pts / a.max);
  const best = sorted[0], worst = sorted[sorted.length - 1];
  const url = `${location.origin}${location.pathname}`;
  const labels = { place: t('reveal.place'), time: t('reveal.time') };
  const brand = lang === 'en' ? 'Jiangu 鑒古' : `${t('app.name')} Jiangu`;

  const copy = async () => {
    const text = shareText(s, `${brand} · ${heading}`, labels, url, num);
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { window.prompt('', text); }
  };
  const download = async () => {
    const blob = await shareCard(s, { title: brand, subtitle: heading, scoreLine: `${num(total)} / ${num(max)}`, placeLabel: labels.place, timeLabel: labels.time, url: location.host });
    if (!blob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `jiangu-${s.date ?? 'practice'}.png`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };

  return (
    <div className="results">
      <header className="results-head">
        <p className="eyebrow">{heading}</p>
        <h1 className="results-score">{num(total)} <span>/ {num(max)}</span></h1>
        <div className="results-stats">
          <div><span>{t('results.average')}</span><strong>{num(Math.round(total / n))}</strong></div>
          {geoAcc !== null && <div><span>{t('results.geo')}</span><strong>{Math.round(geoAcc * 100)}%</strong></div>}
          <div><span>{t('results.chrono')}</span><strong>{Math.round(chronoAcc * 100)}%</strong></div>
        </div>
      </header>

      <section className="results-share">
        <div className="share-grid" aria-label={t('results.share')}>
          {!s.timeOnly && <div className="share-row"><span>{labels.place}</span>{s.rounds.map((r, i) => <i key={i} className={`sq sq-${r.geoPoints === null ? 'na' : band(r.geoPoints)}`} />)}</div>}
          <div className="share-row"><span>{labels.time}</span>{s.rounds.map((r, i) => <i key={i} className={`sq sq-${band(r.chronoPoints)}`} />)}</div>
        </div>
        <p className="legend muted small">
          {t('results.legend').split('|').map((label, i) => <span key={label}><i className={`sq sq-sm sq-${4 - i}`} />{label}</span>)}
        </p>
        <div className="row-buttons">
          <button type="button" className="btn btn-primary" onClick={copy}>{copied ? t('results.copied') : t('results.copy')}</button>
          <button type="button" className="btn" onClick={download}>{t('results.download')}</button>
          {onAgain && <button type="button" className="btn" onClick={onAgain}>{t('results.again')}</button>}
          <Link className="btn btn-ghost" to="/">{t('results.home')}</Link>
        </div>
      </section>

      {best && worst && best !== worst && (
        <section className="results-highlights">
          {[['results.best', best], ['results.worst', worst]].map(([label, x]: any) => (
            <Link key={label} to={`/object/${x.o?.id}`} className="highlight">
              {x.o && <img src={x.o.image.thumb} alt="" referrerPolicy="no-referrer" loading="lazy" />}
              <div><span className="eyebrow">{t(label)}</span><strong>{x.o ? objectTitle(x.o, pick) : ''}</strong><span>{num(x.pts)} {t('common.pts')}</span></div>
            </Link>
          ))}
        </section>
      )}

      <section>
        <h2>{t('results.breakdown')}</h2>
        <ol className="breakdown">
          {perObj.map(({ r, o, pts }, i) => o && (
            <li key={r.id}>
              <Link to={`/object/${o.id}`} className="breakdown-row">
                <span className="breakdown-n">{i + 1}</span>
                <img src={o.image.thumb} alt="" referrerPolicy="no-referrer" loading="lazy" />
                <span className="breakdown-title">
                  <strong>{objectTitle(o, pick)}</strong>
                  <span className="muted small">{o.periodIds.map((id) => PERIOD_BY_ID[id] ? loc(PERIOD_BY_ID[id].name) : id).join(' / ')}</span>
                </span>
                <span className="breakdown-bars">
                  {r.geoPoints !== null && <span className="bar bar-place"><i style={{ width: `${(r.geoPoints / MAX_PART) * 100}%` }} /></span>}
                  <span className="bar bar-time"><i style={{ width: `${(r.chronoPoints / MAX_PART) * 100}%` }} /></span>
                </span>
                <span className="breakdown-pts">{num(pts)}</span>
              </Link>
            </li>
          ))}
        </ol>
        {s.mode !== 'practice' && <p className="muted small">{t('results.tomorrow')}</p>}
      </section>
    </div>
  );
}
