import { roundPoints } from '../../shared/scoring';
// Progress storage. The game talks only to the ProgressStore interface; today it is backed by localStorage.
// A future account system can implement the same interface (e.g. syncing to a server) without touching the game.

export interface RoundRecord {
  id: string;
  pin: { lat: number; lon: number } | null;
  periodId: string;
  geoPoints: number | null;   // null for time-only rounds
  chronoPoints: number;
  distanceKm: number | null;
  gapYears: number;
}

export type SessionMode = 'daily' | 'short' | 'practice';

export interface Session {
  key: string;
  mode: SessionMode;
  date?: string;
  ids: string[];
  rounds: RoundRecord[];
  timeOnly?: boolean;
  createdAt: number;
}

export interface ProgressStore {
  get<T>(key: string): T | null;
  set<T>(key: string, value: T): void;
  keys(prefix: string): string[];
}

const PREFIX = 'jiangu:v1:';

export const localStore: ProgressStore = {
  get(key) {
    try { const v = localStorage.getItem(PREFIX + key); return v ? JSON.parse(v) : null; } catch { return null; }
  },
  set(key, value) {
    try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch { /* quota / private mode: progress is session-only */ }
  },
  keys(prefix) {
    const out: string[] = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k?.startsWith(PREFIX + prefix)) out.push(k.slice(PREFIX.length));
      }
    } catch { /* ignore */ }
    return out;
  },
};

export const store: ProgressStore = localStore;

export const sessionKey = (mode: SessionMode, date?: string) => (mode === 'practice' ? 'session:practice' : `session:${mode}:${date}`);

export function sessionTotal(s: Session): number {
  return s.rounds.reduce((a, r) => a + roundPoints(r.geoPoints, r.chronoPoints), 0);
}

export function sessionMax(s: Session): number {
  return s.ids.length * 10000;
}
