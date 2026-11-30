import { siteConfig } from '../config/site';

// Canonical + hreflang por locale.
// pathInfo: pathname atual (ex.: /en/blog/x, /pt-BR/, /404)
export function seoLinks(pathname: string, lang: 'en' | 'pt-BR') {
  const segments = pathname.split('/').filter(Boolean);
  const isLocalized = segments[0] === 'en' || segments[0].toLowerCase() === 'pt-br';
  const rest = isLocalized ? '/' + segments.slice(1).join('/') : pathname;
  const cleanRest = rest === '/' ? '' : rest;

  const enPath = `/en${cleanRest}`;
  const ptPath = `/pt-BR${cleanRest}`;
  const base = siteConfig.url;

  return {
    canonical: `${base}${lang === 'en' ? enPath : ptPath}`,
    alternates: [
      { hreflang: 'en', href: `${base}${enPath}` },
      { hreflang: 'pt-BR', href: `${base}${ptPath}` },
      { hreflang: 'x-default', href: `${base}${enPath}` },
    ],
    ogLocale: lang === 'en' ? 'en_US' : 'pt_BR',
    is404: pathname === '/404' || pathname.startsWith('/404'),
  };
}
