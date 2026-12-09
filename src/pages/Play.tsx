import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DAILY_EPOCH, chinaDate } from '../../shared/daily';
import { useI18n } from '../i18n';
import { dailyIds, useObjects, today } from '../game/hooks';
import { sessionKey, store, type RoundRecord, type Session, type SessionMode } from '../game/storage';
import { Game } from '../components/Game';
import { Results } from '../components/Results';

/** Runs a session to completion and shows its results. Progress is saved after every object. */
export function SessionRunner({ initial, heading, onAgain }: { initial: Session; heading: string; onAgain?: () => void }) {
  const [session, setSession] = useState(initial);
  const [showResults, setShowResults] = useState(initial.rounds.length >= initial.ids.length);
  const objs = useObjects(initial.ids);
  const { t } = useI18n();

  useEffect(() => { setSession(initial); setShowResults(initial.rounds.length >= initial.ids.length); }, [initial]);

  if (objs.status === 'loading') return <p className="loading">{t('common.loading')}</p>;
  if (objs.status === 'error') return <p className="error">{t('error.load')}</p>;

  const onRound = (r: RoundRecord) => {
    setSession((s) => {
      const next = { ...s, rounds: [...s.rounds, r] };
      store.set(next.key, next);
      return next;
    });
  };

  if (showResults) return <Results session={session} objects={objs.data} heading={heading} onAgain={onAgain} />;
  return <Game session={session} objects={objs.data} onRound={onRound} onFinish={() => { setShowResults(true); window.scrollTo({ top: 0 }); }} />;
}

export function PlayDaily({ mode }: { mode: Exclude<SessionMode, 'practice'> }) {
  const { date: dateParam } = useParams();
  const navigate = useNavigate();
  const { t } = useI18n();
  const date = dateParam ?? today();
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (date < DAILY_EPOCH || date > chinaDate() || !/^\d{4}-\d{2}-\d{2}$/.test(date)) { setError(t('error.noDaily')); return; }
    const key = sessionKey(mode, date);
    const saved = store.get<Session>(key);
    if (saved) { setSession(saved); return; }
    dailyIds(date, mode === 'short').then((ids) => {
      const s: Session = { key, mode, date, ids, rounds: [], createdAt: Date.now() };
      store.set(key, s);
      setSession(s);
    }, () => setError(t('error.load')));
  }, [date, mode]);

  if (error) return <div className="page"><p className="error">{error}</p><button className="btn" onClick={() => navigate('/')}>{t('results.home')}</button></div>;
  if (!session) return <p className="loading">{t('common.loading')}</p>;
  return <SessionRunner initial={session} heading={t(mode === 'short' ? 'results.short' : 'results.daily', { date })} />;
}
