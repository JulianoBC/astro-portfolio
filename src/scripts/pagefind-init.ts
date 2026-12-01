// Inicializa o PagefindUI na pagina /search. Injeta CSS/JS sob demanda.
// Roda em DOMContentLoaded + astro:page-load (ViewTransitions reconstroi o DOM).

declare global {
  interface Window {
    PagefindUI?: new (opts: Record<string, unknown>) => unknown;
  }
}

function initPagefind() {
  const el = document.getElementById('search');
  if (!el || el.dataset.pagefindBound === '1') return;
  el.dataset.pagefindBound = '1';

  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = '/pagefind/pagefind-ui.css';
  document.head.appendChild(css);

  const s = document.createElement('script');
  s.src = '/pagefind/pagefind-ui.js';
  s.onload = () => {
    if (window.PagefindUI) {
      new window.PagefindUI({
        element: '#search',
        bundlePath: '/pagefind/',
        showSubResults: true,
        showImages: false,
        processResult: (result: { url?: string }) => {
          // Normaliza URLs: index pode ter capturado paths sem locale
          if (result.url && !result.url.includes('/en/') && !result.url.includes('/pt-BR/')) {
            const locale = document.documentElement.lang === 'pt-BR' ? 'pt-BR' : 'en';
            result.url = result.url.replace('julianobc.vercel.app', `julianobc.vercel.app/${locale}`);
          }
          return result;
        },
      });
    }
  };
  document.head.appendChild(s);
}

document.addEventListener('DOMContentLoaded', initPagefind);
document.addEventListener('astro:page-load', initPagefind);
