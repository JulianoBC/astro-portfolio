// Aplica traducoes client-side a partir de /locales/{lang}.json
// Roda em todas as paginas via Layout/LayoutBlog; lang vem do <html lang>.

async function applyI18n() {
  const lang = document.documentElement.getAttribute('lang') || 'en';
  let translations = {};
  try {
    const res = await fetch(`/locales/${lang}.json`);
    if (res.ok) translations = await res.json();
  } catch {
    return;
  }
  window.__i18n = translations;

  document.querySelectorAll('[data-translate-key]').forEach((el) => {
    const key = el.getAttribute('data-translate-key');
    const value = key && translations[key];
    if (!value) return;
    if (value.includes('<')) el.innerHTML = value;
    else el.textContent = value;
  });

  document.querySelectorAll('[data-i18n-pt]').forEach((el) => {
    const pt = el.getAttribute('data-i18n-pt');
    const en = el.getAttribute('data-i18n-en') || pt;
    el.textContent = lang === 'en' ? en : pt;
  });

  document.querySelectorAll('[data-translate-attr]').forEach((el) => {
    el.getAttribute('data-translate-attr').split(';').forEach((pair) => {
      const [attr, key] = pair.split(':');
      const value = key && translations[key.trim()];
      if (attr && value) el.setAttribute(attr.trim(), value);
    });
  });

  document.querySelectorAll('[data-translate-aria]').forEach((el) => {
    const key = el.getAttribute('data-translate-aria');
    const value = key && translations[key];
    if (value) el.setAttribute('aria-label', value);
  });

  document.dispatchEvent(new Event('i18n:applied'));
}

// Preserva scroll ao trocar de idioma: salva posicao no clique do
// toggle de locale e restaura apos a navegacao (astro:page-load cobre
// ViewTransitions — 'load' nao dispara em navegacao SPA).
document.addEventListener('click', (e) => {
  const t = (e.target as HTMLElement).closest?.('.language-toggle');
  if (t) sessionStorage.setItem('i18n-scroll', String(window.scrollY));
});

function restoreScroll() {
  const savedScroll = sessionStorage.getItem('i18n-scroll');
  if (savedScroll === null) return;
  sessionStorage.removeItem('i18n-scroll');
  const y = parseInt(savedScroll, 10);
  const restore = () => window.scrollTo(0, y);
  requestAnimationFrame(restore);
  setTimeout(restore, 120);
  setTimeout(restore, 400);
}
document.addEventListener('astro:page-load', restoreScroll);

function runI18n() {
  applyI18n();
  // ViewTransitions: re-inicializa componentes Alpine no DOM trocado
  const alpine = (window as unknown as { Alpine?: { initTree?: (el: Element) => void } }).Alpine;
  alpine?.initTree?.(document.body);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', runI18n);
} else {
  runI18n();
}
// ViewTransitions: reaplica i18n + Alpine apos navegacao SPA
document.addEventListener('astro:page-load', runI18n);
