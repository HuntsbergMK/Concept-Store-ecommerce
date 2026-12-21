// Tiny i18n: flat JSON dictionaries, "{{var}}" interpolation, MK default.
import { createContext, useContext, useState, type ReactNode } from 'react';
import mk from './mk.json';
import en from './en.json';

export type Lang = 'mk' | 'en';

const dicts: Record<Lang, Record<string, string>> = { mk, en };

export function translate(lang: Lang, key: string, vars?: Record<string, string | number>): string {
  let str = dicts[lang][key] ?? dicts.mk[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      str = str.replaceAll(`{{${k}}}`, String(v));
    }
  }
  return str;
}

interface I18nContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue>({
  lang: 'mk',
  setLang: () => undefined,
  t: (key) => key,
});

const STORAGE_KEY = '***';

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved === 'en' || saved === 'mk' ? saved : 'mk';
    } catch {
      return 'mk';
    }
  });

  const setLang = (next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* private mode: ignore */
    }
    document.documentElement.lang = next;
  };

  const t = (key: string, vars?: Record<string, string | number>) => translate(lang, key, vars);

  return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}