declare global {
  interface Window {
    __i18n?: Record<string, string>;
  }
}

// Blog search + tag filter em vanilla JS (sem Alpine — o script define:vars
  // emitia apos </html> e o registro Alpine.data sempre chegava tarde demais).
  const BLOG_FALLBACKS = {
    en: {
      'blog.foundOne': 'article found', 'blog.foundMany': 'articles found',
      'blog.inTag': 'in', 'blog.forQuery': 'for',
      'blog.clearFiltersShort': 'Clear filters', 'post.readFull': 'Read full article',
      'blog.allTags': 'All',
    },
    'pt-BR': {
      'blog.foundOne': 'artigo encontrado', 'blog.foundMany': 'artigos encontrados',
      'blog.inTag': 'em', 'blog.forQuery': 'para',
      'blog.clearFiltersShort': 'Limpar filtros', 'post.readFull': 'Ler artigo completo',
      'blog.allTags': 'Todos',
    },
  };

  function initBlogSearch() {
    const root = document.getElementById('blog-search-root');
    if (!root || root.dataset.bound === '1') return;
    root.dataset.bound = '1';

    const dataEl = document.getElementById('blog-data');
    if (!dataEl) return;
    const { posts: allPosts, tags: allTagsList } = JSON.parse(dataEl.textContent);

    const els = {
      input: document.getElementById('blog-search-input'),
      clearBtn: document.getElementById('blog-search-clear'),
      pills: document.getElementById('blog-tag-pills'),
      status: document.getElementById('blog-filter-status'),
      statusText: document.getElementById('blog-filter-status-text'),
      clearLabel: document.getElementById('blog-filter-clear-label'),
      filterClear: document.getElementById('blog-filter-clear'),
      featured: document.getElementById('blog-featured-wrap'),
      filteredWrap: document.getElementById('blog-filtered-wrap'),
      filteredList: document.getElementById('blog-filtered-list'),
      allPosts: document.getElementById('blog-all-posts'),
      emptyFiltered: document.getElementById('blog-empty-filtered'),
      emptyClear: document.getElementById('blog-empty-clear'),
      emptyAll: document.getElementById('blog-empty-all'),
    };
    if (!els.input || !els.filteredList) return;

    const isPt = document.documentElement.lang === 'pt-BR';
    const dateLocale = isPt ? 'pt-BR' : 'en-US';
    const fallbacks = BLOG_FALLBACKS[isPt ? 'pt-BR' : 'en'];
    const t = (key) => (window.__i18n && window.__i18n[key]) || fallbacks[key] || key;
    const titleOf = (p) => (isPt ? p.title : p.titleEn || p.title);
    const descOf = (p) => (isPt ? p.description : p.descriptionEn || p.description);
    const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    let query = '';
    let selectedTag = '';
    let filteredPosts = [...allPosts];

    const isFiltering = () => query.trim().length > 0 || selectedTag !== '';

    function applyFilters() {
      const q = query.toLowerCase().trim();
      const tag = selectedTag.toLowerCase().trim();
      filteredPosts = allPosts.filter((post) => {
        const matchesQuery = !q || (
          post.title.toLowerCase().includes(q) ||
          (post.titleEn || '').toLowerCase().includes(q) ||
          post.description.toLowerCase().includes(q) ||
          (post.descriptionEn || '').toLowerCase().includes(q) ||
          post.tags.some((tg) => tg.toLowerCase().includes(q))
        );
        const matchesTag = !tag || post.tags.some((tg) => tg.toLowerCase() === tag);
        return matchesQuery && matchesTag;
      });
      render();
    }

    function cardHtml(post) {
      const url = `/${isPt ? 'pt-BR' : 'en'}/blog/${post.slug}`;
      const date = new Date(post.pubDate).toLocaleDateString(dateLocale, {
        year: 'numeric', month: 'long', day: 'numeric',
      });
      const tagBtns = post.tags.map((tag) => {
        const active = tag === selectedTag;
        const cls = active
          ? 'bg-blue-600 text-white'
          : 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200/50 dark:border-blue-800/50';
        return `<button type="button" class="blog-tag-chip ${cls} px-2 py-0.5 rounded text-[11px] font-semibold hover:opacity-80 transition-opacity cursor-pointer" data-tag="${esc(tag)}">#${esc(tag)}</button>`;
      }).join('');
      return `<article class="bg-white dark:bg-slate-800 rounded-xl shadow-md overflow-hidden border border-slate-200/80 dark:border-slate-700/80 hover:shadow-lg transition-all duration-300">
        <div class="p-6">
          <div class="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-3">
            <time>${date}</time>
            ${post.readingTime ? `<span>•</span><span class="font-medium text-emerald-600 dark:text-emerald-400">⏱️ ${post.readingTime} min</span>` : ''}
            <span>•</span>
            <div class="flex gap-1.5 flex-wrap">${tagBtns}</div>
          </div>
          <h2 class="text-xl font-bold text-slate-900 dark:text-slate-100 mb-3 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
            <a href="${url}">${esc(titleOf(post))}</a>
          </h2>
          <p class="text-slate-600 dark:text-slate-300 text-sm mb-4 line-clamp-3 leading-relaxed">${esc(descOf(post))}</p>
          <a href="${url}" class="inline-flex items-center text-sm font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300">
            <span>${esc(t('post.readFull'))}</span>
            <svg class="ml-1 w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path></svg>
          </a>
        </div>
      </article>`;
    }

    function renderPills() {
      const mk = (label, tag, isAll) => {
        const active = isAll ? selectedTag === '' : selectedTag === tag;
        const cls = active
          ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/25'
          : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-700';
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `${isAll ? 'px-3.5' : 'px-3'} py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${cls}`;
        b.textContent = '#' + label;
        b.addEventListener('click', () => { selectedTag = tag; applyFilters(); });
        return b;
      };
      els.pills.replaceChildren(mk(t('blog.allTags'), '', true));
      allTagsList.forEach((tag) => els.pills.appendChild(mk(tag, tag, false)));
    }

    function render() {
      const filtering = isFiltering();
      els.featured.classList.toggle('hidden', filtering);
      els.allPosts.classList.toggle('hidden', filtering);
      els.filteredWrap.classList.toggle('hidden', !filtering);
      els.status.classList.toggle('hidden', !filtering);
      els.emptyFiltered.classList.toggle('hidden', !(filtering && filteredPosts.length === 0));
      els.emptyAll.classList.toggle('hidden', allPosts.length !== 0);
      els.clearBtn.classList.toggle('hidden', query.length === 0);

      if (filtering) {
        els.filteredList.innerHTML = filteredPosts.map(cardHtml).join('');
        const n = filteredPosts.length;
        let text = `<strong>${n}</strong> ${n === 1 ? t('blog.foundOne') : t('blog.foundMany')}`;
        if (selectedTag) text += ` ${t('blog.inTag')} #${esc(selectedTag)}`;
        if (query.trim()) text += ` ${t('blog.forQuery')} \u201C${esc(query.trim())}\u201D`;
        els.statusText.innerHTML = text;
        els.clearLabel.textContent = t('blog.clearFiltersShort');
      }
      renderPills();
    }

    els.input.addEventListener('input', () => { query = els.input.value; applyFilters(); });
    els.clearBtn.addEventListener('click', () => { query = ''; els.input.value = ''; applyFilters(); });
    els.filterClear.addEventListener('click', () => { query = ''; selectedTag = ''; els.input.value = ''; applyFilters(); });
    els.emptyClear.addEventListener('click', () => { query = ''; selectedTag = ''; els.input.value = ''; applyFilters(); });
    // delegacao para tags dentro dos cards filtrados
    els.filteredList.addEventListener('click', (e) => {
      const chip = e.target.closest('.blog-tag-chip');
      if (chip) { selectedTag = chip.dataset.tag; applyFilters(); }
    });

    render();
    // i18n-client carrega os JSONs de locale de forma assincrona
    document.addEventListener('i18n:applied', renderPills);
  }

  initBlogSearch();
  document.addEventListener('astro:page-load', initBlogSearch);
