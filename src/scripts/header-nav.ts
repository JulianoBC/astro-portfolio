// Header: scroll suave para links de ancora (href^="#").
// Delegacao em astro:page-load — ViewTransitions recria o header por pagina.

function initAnchorScroll() {
  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((anchor) => {
    if (anchor.dataset.anchorBound === '1') return;
    anchor.dataset.anchorBound = '1';
    anchor.addEventListener('click', (e) => {
      e.preventDefault();
      const href = anchor.getAttribute('href');
      if (href === '#top') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (href) {
        const target = document.querySelector(href);
        if (target) target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });
}

document.addEventListener('DOMContentLoaded', initAnchorScroll);
document.addEventListener('astro:page-load', initAnchorScroll);
