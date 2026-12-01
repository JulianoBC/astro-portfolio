// ThemeToggle.astro: toggle light/dark + neobrutal + modo atracao inicial.
// Vanilla JS (imune a ViewTransitions); re-inicializa em astro:page-load.

const VALID_THEMES = ['light', 'dark'];
const ATTRACT_INTERVAL_MS = 5000;
const ATTRACT_SWAPS = 4;

declare global {
  interface Window {
    __themeAttractTimer?: ReturnType<typeof setInterval> | null;
  }
}

function initThemeToggles() {
  const root = document.documentElement;
  const baseBtn = document.getElementById('theme-toggle-base');
  const nbBtn = document.getElementById('theme-toggle-nb');
  if (!baseBtn || !nbBtn) return;
  if (baseBtn.dataset.bound === '1') return;
  baseBtn.dataset.bound = '1';

  // Limpa timer de uma instancia anterior (navegacao SPA re-executa o init)
  if (window.__themeAttractTimer) {
    clearInterval(window.__themeAttractTimer);
    window.__themeAttractTimer = null;
  }

  // Preferencia salva lida antes do modo atracao
  const savedTheme = VALID_THEMES.includes(localStorage.getItem('theme') || '')
    ? localStorage.getItem('theme')
    : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const savedNeobrutal = localStorage.getItem('neobrutal') === 'true';

  let theme = 'light';
  let neobrutal = true;
  let attractTimer: ReturnType<typeof setInterval> | null = null;
  let swaps = 0;

  function apply() {
    root.classList.remove('light', 'dark', 'neobrutal');
    root.classList.add(theme || 'light');
    if (neobrutal) root.classList.add('neobrutal');
    baseBtn.setAttribute('aria-label', theme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro');
    nbBtn.classList.toggle('is-active', neobrutal);
    nbBtn.setAttribute('aria-pressed', String(neobrutal));
  }

  function persist() {
    localStorage.setItem('theme', theme || 'light');
    localStorage.setItem('neobrutal', String(neobrutal));
  }

  function stopAttract() {
    if (attractTimer) { clearInterval(attractTimer); attractTimer = null; }
    window.__themeAttractTimer = null;
  }

  function finishAttract() {
    stopAttract();
    theme = savedTheme || 'light';
    neobrutal = savedNeobrutal;
    apply();
  }

  // Estado inicial = modo atracao (anti-FOUC ja aplicou light+neobrutal)
  apply();
  window.__themeAttractTimer = setInterval(() => {
    theme = theme === 'dark' ? 'light' : 'dark';
    apply();
    swaps += 1;
    if (swaps >= ATTRACT_SWAPS) finishAttract();
  }, ATTRACT_INTERVAL_MS);
  attractTimer = window.__themeAttractTimer;

  baseBtn.addEventListener('click', () => {
    stopAttract();
    theme = theme === 'dark' ? 'light' : 'dark';
    apply();
    persist();
  });

  nbBtn.addEventListener('click', () => {
    stopAttract();
    neobrutal = !neobrutal;
    apply();
    persist();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initThemeToggles);
} else {
  initThemeToggles();
}
// ViewTransitions: re-inicializa apos navegacao SPA
document.addEventListener('astro:page-load', initThemeToggles);
