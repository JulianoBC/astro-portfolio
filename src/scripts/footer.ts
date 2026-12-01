// Footer: botao "voltar ao topo". Binding em astro:page-load porque
// ViewTransitions recria o footer a cada navegacao SPA.

function initBackToTop() {
  const btn = document.getElementById('back-to-top-btn');
  if (!btn || btn.dataset.bound === '1') return;
  btn.dataset.bound = '1';
  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

document.addEventListener('DOMContentLoaded', initBackToTop);
document.addEventListener('astro:page-load', initBackToTop);
