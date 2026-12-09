import { Link } from 'react-router-dom';
import { useI18n } from '../i18n';
import { useIndex, today } from '../game/hooks';
import { sessionKey, sessionMax, sessionTotal, store, type Session } from '../game/storage';
import { DAILY_SIZE, SHORT_SIZE } from '../../shared/daily';

export function Home() {
  const { t, num } = useI18n();
  const idx = useIndex();
  const date = today();
  const daily = store.get<Session>(sessionKey('daily', date));
  const short = store.get<Session>(sessionKey('short', date));

  const status = (s: Session | null, size: number) => {
    if (!s || s.rounds.length === 0) return { label: t('home.play'), note: null };
    if (s.rounds.length < size) return { label: t('home.continue'), note: `${s.rounds.length} / ${size}` };
    return { label: t('home.review'), note: t('home.doneScore', { score: num(sessionTotal(s)), max: num(sessionMax(s)) }) };
  };
  const d = status(daily, DAILY_SIZE);
  const sh = status(short, SHORT_SIZE);
  const full = idx.status === 'ready' ? idx.data.objects.filter((o) => o.g <= 4).length : null;
  const museums = idx.status === 'ready' ? new Set(idx.data.objects.map((o) => o.m)).size : null;

  return (
    <div className="home">
      <section className="hero">
        <p className="eyebrow">{date}</p>
        <h1 className="hero-title">{t('app.tagline')}</h1>
        <p className="hero-intro">{t('home.intro')}</p>
        {full !== null && <p className="muted small">{t('home.pool', { full: num(full), museums: museums ?? 0 })}</p>}
      </section>

      <section className="cards">
        <Link to="/play/daily" className="card card-feature">
          <span className="card-kicker">{t('home.daily.title')}</span>
          <span className="card-desc">{t('home.daily.desc')}</span>
          {d.note && <span className="card-note">{d.note}</span>}
          <span className="btn btn-primary">{d.label} →</span>
        </Link>
        <Link to="/play/short" className="card">
          <span className="card-kicker">{t('home.short.title')}</span>
          <span className="card-desc">{t('home.short.desc')}</span>
          {sh.note && <span className="card-note">{sh.note}</span>}
          <span className="btn">{sh.label} →</span>
        </Link>
      </section>

      <section className="howto">
        <h2>{t('home.howto.title')}</h2>
        <ol>
          <li><span className="howto-n">一</span>{t('home.howto.look')}</li>
          <li><span className="howto-n">二</span>{t('home.howto.where')}</li>
          <li><span className="howto-n">三</span>{t('home.howto.when')}</li>
          <li><span className="howto-n">四</span>{t('home.howto.learn')}</li>
        </ol>
      </section>

      <section className="more">
        <Link to="/practice" className="more-item"><strong>{t('nav.practice')}</strong><span>{t('home.more.practice')}</span></Link>
        <Link to="/explore" className="more-item"><strong>{t('nav.explore')}</strong><span>{t('home.more.explore')}</span></Link>
        <Link to="/archive" className="more-item"><strong>{t('nav.archive')}</strong><span>{t('home.more.archive')}</span></Link>
      </section>
    </div>
  );
}
