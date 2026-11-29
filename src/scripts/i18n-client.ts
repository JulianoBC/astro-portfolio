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
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', applyI18n);
} else {
  applyI18n();
}
