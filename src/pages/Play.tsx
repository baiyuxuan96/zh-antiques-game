import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { DAILY_EPOCH, chinaDate } from '../../shared/daily';
import { useI18n } from '../i18n';
import { dailyIds, useObjects, today } from '../game/hooks';
import { loadDailies } from '../game/data';
import { sessionKey, store, type RoundRecord, type Session } from '../game/storage';
import { Game } from '../components/Game';
import { Results } from '../components/Results';
import { submitGuess } from '../game/players';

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
    // Share today's guesses with other players (only for the live daily challenge, never replays).
    if (session.mode === 'daily' && session.date === chinaDate()) submitGuess(session.date, session.rounds.length, r.id, r);
    setSession((s) => {
      const next = { ...s, rounds: [...s.rounds, r] };
      store.set(next.key, next);
      return next;
    });
  };

  if (showResults) return <Results session={session} objects={objs.data} heading={heading} onAgain={onAgain} />;
  return <Game session={session} objects={objs.data} onRound={onRound} onFinish={() => { setShowResults(true); window.scrollTo({ top: 0 }); }} />;
}

export function PlayDaily() {
  const mode = 'daily' as const;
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
    if (saved) {
      loadDailies().then((dailies) => {
        const ids = dailies[date]; // the published list only — never a locally computed fallback
        // A published challenge only ever changes when an object is withdrawn (e.g. its image turned out to be
        // a placeholder) and replaced in the same slot. Bring the saved game up to date so it never points at
        // an object that can no longer be loaded; rounds already played keep their scores.
        if (ids?.length === saved.ids.length && ids.some((id, i) => id !== saved.ids[i])) {
          const s: Session = { ...saved, ids, rounds: saved.rounds.map((r, i) => ({ ...r, id: ids[i] })) };
          store.set(key, s);
          setSession(s);
        } else setSession(saved);
      }, () => setSession(saved));
      return;
    }
    dailyIds(date).then((ids) => {
      const s: Session = { key, mode, date, ids, rounds: [], createdAt: Date.now() };
      store.set(key, s);
      setSession(s);
    }, () => setError(t('error.load')));
  }, [date]);

  if (error) return <div className="page"><p className="error">{error}</p><button className="btn" onClick={() => navigate('/')}>{t('results.home')}</button></div>;
  if (!session) return <p className="loading">{t('common.loading')}</p>;
  return <SessionRunner initial={session} heading={t('results.daily', { date })} />;
}
