import en from './locales/en.json';
import ptBR from './locales/pt-BR.json';

export type Lang = 'en' | 'pt-BR';
export const LOCALES: Lang[] = ['en', 'pt-BR'];
export const DEFAULT_LOCALE: Lang = 'en';

const dicts: Record<Lang, Record<string, string>> = {
  en: en as Record<string, string>,
  'pt-BR': ptBR as Record<string, string>,
};

export function t(lang: Lang, key: string): string {
  return dicts[lang][key] ?? dicts[DEFAULT_LOCALE][key] ?? key;
}

export function otherLocale(lang: Lang): Lang {
  return lang === 'en' ? 'pt-BR' : 'en';
}

/** Converte path interno (/blog/x) para path localizado (/pt-br/blog/x) */
export function lp(lang: Lang, path: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  if (lang === DEFAULT_LOCALE) return `/en${clean === '/' ? '' : clean}` || '/en';
  return `/${lang}${clean === '/' ? '' : clean}`;
}
