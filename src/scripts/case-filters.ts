// Filtro por categoria no indice de cases (cases/index.astro).
// Roda em DOMContentLoaded + astro:page-load (ViewTransitions reconstroi o DOM).

function setupCaseFilters() {
  const grid = document.getElementById('case-grid');
  const btns = document.querySelectorAll<HTMLButtonElement>('.case-filter-btn');
  if (!grid || btns.length === 0) return;

  const items = grid.querySelectorAll<HTMLElement>('.case-item');
  const applyFilter = (cat: string) => {
    items.forEach((item) => {
      const show = cat === 'all' || item.dataset.category === cat;
      item.classList.toggle('hidden', !show);
    });
    btns.forEach((b) => b.classList.toggle('active', b.dataset.filter === cat));
  };

  btns.forEach((btn) => {
    btn.addEventListener('click', () => applyFilter(btn.dataset.filter || 'all'));
  });
}

document.addEventListener('DOMContentLoaded', setupCaseFilters);
document.addEventListener('astro:page-load', setupCaseFilters);
