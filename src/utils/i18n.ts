// Helpers de locale compartilhados — substituem o padrao `_seg`/`lp`
// duplicado em paginas [lang] e componentes.

export type Locale = 'en' | 'pt-BR';

/** Locale a partir do pathname (segmento 1: 'en' | 'pt-BR'). */
export function localeFromPath(pathname: string): Locale {
  return pathname.split('/')[1]?.toLowerCase() === 'pt-br' ? 'pt-BR' : 'en';
}

/** Locale a partir do param [lang] de getStaticPaths. */
export function localeFromParam(lang: string | undefined): Locale {
  return lang?.toLowerCase() === 'pt-br' ? 'pt-BR' : 'en';
}

/** Link prefixado por locale: lp('/blog/x') -> '/en/blog/x' | '/pt-BR/blog/x'.
 *  path '/' vira o home do locale. */
export function lp(pathname: string, path: string): string {
  const clean = path === '/' ? '' : path;
  return `/${localeFromPath(pathname)}${clean}`;
}

/** Variante para quem ja tem o lang (params/props) sem pathname. */
export function lpLang(lang: Locale | string | undefined, path: string): string {
  const loc = typeof lang === 'string' && lang.toLowerCase() === 'pt-br' ? 'pt-BR' : 'en';
  const clean = path === '/' ? '' : path;
  return `/${loc}${clean}`;
}

/** Locale para Intl.DateTimeFormat. */
export function dateLocale(lang: Locale | string | undefined): string {
  return typeof lang === 'string' && lang.toLowerCase() === 'pt-br' ? 'pt-BR' : 'en-US';
}
