import { Link } from 'react-router-dom';
import { DAILY_EPOCH, dateOfDay, dayNumber } from '../../shared/daily';
import { useI18n } from '../i18n';
import { today } from '../game/hooks';
import { sessionKey, sessionMax, sessionTotal, store, type Session } from '../game/storage';

export function Archive() {
  const { t, num } = useI18n();
  const last = dayNumber(today());
  const dates = Array.from({ length: last + 1 }, (_, i) => dateOfDay(last - i));
  return (
    <div className="page archive">
      <h1>{t('archive.title')}</h1>
      <p className="lead">{t('archive.intro', { date: DAILY_EPOCH })}</p>
      <ul className="archive-list">
        {dates.map((d, i) => {
          const s = store.get<Session>(sessionKey('daily', d));
          const done = s && s.rounds.length >= s.ids.length;
          const status = !s || !s.rounds.length ? t('archive.notPlayed') : done ? t('archive.score', { score: `${num(sessionTotal(s))} / ${num(sessionMax(s))}` }) : t('archive.inProgress');
          return (
            <li key={d}>
              <Link to={`/play/daily/${d}`} className={`archive-item ${done ? 'is-done' : ''}`}>
                <span className="archive-date">{d}{i === 0 && <em> · {t('archive.today')}</em>}</span>
                <span className="archive-status">{status}</span>
                <span className="btn btn-sm">{done ? t('archive.review') : t('archive.play')}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
