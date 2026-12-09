// Centralised i18n. To add a language: add it to LANGS in shared/types.ts, create a Messages file here,
// register it in MESSAGES and LANG_LABELS, and add the language to the Localized names in shared/periods.ts
// and shared/gazetteer.ts. Game data and logic are language-independent.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Lang, Localized, MaybeLocalized } from '../../shared/types';
import { en, type MessageKey, type Messages } from './en';
import { zhHans } from './zh-Hans';
import { zhHant } from './zh-Hant';

export const MESSAGES: Record<Lang, Messages> = { en, 'zh-Hans': zhHans, 'zh-Hant': zhHant };
export const LANG_LABELS: Record<Lang, string> = { en: 'English', 'zh-Hans': '简体中文', 'zh-Hant': '繁體中文' };

const STORAGE_KEY = 'jiangu:lang';

function detect(): Lang {
  try {
    const q = new URLSearchParams(location.search).get('lang');
    if (q && q in MESSAGES) return q as Lang;
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && saved in MESSAGES) return saved as Lang;
  } catch { /* storage unavailable */ }
  const nav = (navigator.languages?.[0] ?? navigator.language ?? 'en').toLowerCase();
  if (nav.startsWith('zh')) return /tw|hk|mo|hant/.test(nav) ? 'zh-Hant' : 'zh-Hans';
  return 'en';
}

export type TFunc = (key: MessageKey, vars?: Record<string, string | number>) => string;

interface I18n {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: TFunc;
  /** Pick the current language from a fully localised value. */
  loc: (v: Localized) => string;
  /** Pick from partially localised data, falling back sensibly (zh-Hans ↔ zh-Hant, then English). */
  pick: (v: MaybeLocalized | undefined) => { text: string; lang: Lang } | null;
  num: (n: number) => string;
}

const Ctx = createContext<I18n | null>(null);

export function interpolate(s: string, vars?: Record<string, string | number>): string {
  return vars ? s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`)) : s;
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(detect);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try { localStorage.setItem(STORAGE_KEY, l); } catch { /* ignore */ }
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang === 'en' ? 'en' : lang === 'zh-Hans' ? 'zh-CN' : 'zh-TW';
    document.title = `${MESSAGES[lang]['app.name']}${lang === 'en' ? ' 鑒古' : ''} · ${MESSAGES[lang]['app.tagline']}`;
  }, [lang]);

  const value = useMemo<I18n>(() => {
    const msgs = MESSAGES[lang];
    const order: Lang[] = lang === 'en' ? ['en', 'zh-Hant', 'zh-Hans'] : lang === 'zh-Hans' ? ['zh-Hans', 'zh-Hant', 'en'] : ['zh-Hant', 'zh-Hans', 'en'];
    const fmt = new Intl.NumberFormat(lang === 'en' ? 'en-US' : lang === 'zh-Hans' ? 'zh-CN' : 'zh-TW');
    return {
      lang, setLang,
      t: (key, vars) => interpolate(msgs[key] ?? en[key] ?? key, vars),
      loc: (v) => v[lang] ?? v.en,
      pick: (v) => {
        if (!v) return null;
        for (const l of order) if (v[l]) return { text: v[l]!, lang: l };
        return null;
      },
      num: (n) => fmt.format(n),
    };
  }, [lang, setLang]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n(): I18n {
  const c = useContext(Ctx);
  if (!c) throw new Error('useI18n outside LangProvider');
  return c;
}
