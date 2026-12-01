// Interacoes da pagina de post do blog (blog/[slug].astro):
// barra de progresso, botoes "copiar codigo", compartilhamento, voltar ao topo.
// Roda em DOMContentLoaded + astro:page-load (ViewTransitions).

declare global {
  interface Window {
    __i18n?: Record<string, string>;
  }
}

const COPY_ICON = `<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"/>
</svg>`;
const CHECK_ICON = `<svg class="w-3.5 h-3.5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
</svg>`;

function t(key: string, fallback: string): string {
  return (window.__i18n && window.__i18n[key]) || fallback;
}

function setupReadingProgress() {
  const progressBar = document.getElementById('reading-progress');
  const article = document.querySelector('article');
  if (!progressBar || !article || progressBar.dataset.bound === '1') return;
  progressBar.dataset.bound = '1';

  const update = () => {
    const articleBox = article.getBoundingClientRect();
    const articleTop = window.scrollY + articleBox.top;
    const maxScroll = article.offsetHeight - window.innerHeight + 150;
    const scrolled = window.scrollY - articleTop;

    if (scrolled <= 0) progressBar.style.width = '0%';
    else if (scrolled >= maxScroll) progressBar.style.width = '100%';
    else progressBar.style.width = `${Math.min(Math.max((scrolled / maxScroll) * 100, 0), 100)}%`;
  };

  window.addEventListener('scroll', update, { passive: true });
  update();
}

function detectLang(pre: HTMLPreElement, code: HTMLElement | null): string {
  if (!code) return 'CÓDIGO';
  const classes = [...code.classList, ...pre.classList];
  for (const c of classes) {
    if (c.startsWith('language-') || c.startsWith('lang-')) {
      return c.replace(/^(language-|lang-)/, '').toUpperCase();
    }
  }
  return 'CÓDIGO';
}

function setupCodeCopyButtons() {
  document.querySelectorAll<HTMLPreElement>('#article-content pre').forEach((pre) => {
    if (pre.parentElement?.classList.contains('code-block-wrapper')) return;

    const codeElement = pre.querySelector('code');
    const lang = detectLang(pre, codeElement);

    const wrapper = document.createElement('div');
    wrapper.className = 'code-block-wrapper relative my-6 rounded-xl overflow-hidden border border-slate-700/60 shadow-md bg-[#0f172a]';

    const topBar = document.createElement('div');
    topBar.className = 'flex items-center justify-between px-4 py-2 bg-[#1e293b]/90 border-b border-slate-700/60 text-xs text-slate-400 font-mono';

    const langBadge = document.createElement('div');
    langBadge.className = 'flex items-center gap-2 font-semibold text-blue-400';
    langBadge.innerHTML = `<span class="w-2 h-2 rounded-full bg-blue-500"></span><span>${lang}</span>`;

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-sans font-medium text-slate-300 hover:text-white bg-slate-700/60 hover:bg-slate-700 transition-colors cursor-pointer';
    const renderCopy = (done: boolean) => {
      copyBtn.innerHTML = done
        ? `${CHECK_ICON}<span class="text-emerald-400 font-semibold" data-translate-key="blog.copied">Copiado!</span>`
        : `${COPY_ICON}<span data-translate-key="blog.copy">Copiar</span>`;
      copyBtn.classList.toggle('bg-emerald-950/60', done);
      copyBtn.classList.toggle('border', done);
      copyBtn.classList.toggle('border-emerald-600/50', done);
    };
    renderCopy(false);

    copyBtn.addEventListener('click', async () => {
      const text = (codeElement ? codeElement.innerText : pre.innerText).trim();
      try {
        await navigator.clipboard.writeText(text);
        renderCopy(true);
        setTimeout(() => renderCopy(false), 2000);
      } catch (err) {
        console.error('Falha ao copiar:', err);
      }
    });

    topBar.append(langBadge, copyBtn);
    pre.parentNode?.insertBefore(wrapper, pre);
    wrapper.append(topBar, pre);
    pre.style.margin = '0';
    pre.style.borderRadius = '0';
    pre.style.border = 'none';
    pre.style.padding = '1.25rem 1.5rem';
  });
}

function setupShareLinks() {
  const encodedUrl = encodeURIComponent(window.location.href);
  const encodedTitle = encodeURIComponent(document.title);

  const linkedin = document.getElementById('share-linkedin-btn') as HTMLAnchorElement | null;
  if (linkedin) linkedin.href = `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`;
  const twitter = document.getElementById('share-twitter-btn') as HTMLAnchorElement | null;
  if (twitter) twitter.href = `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`;
  const whatsapp = document.getElementById('share-whatsapp-btn') as HTMLAnchorElement | null;
  if (whatsapp) whatsapp.href = `https://api.whatsapp.com/send?text=${encodedTitle}%20${encodedUrl}`;
}

function setupCopyLink() {
  const btn = document.getElementById('copy-link-btn');
  const label = document.getElementById('copy-link-text');
  if (!btn || !label || btn.dataset.bound === '1') return;
  btn.dataset.bound = '1';

  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      label.textContent = t('blog.linkCopied', 'Link Copiado!');
      btn.classList.add('text-emerald-600', 'dark:text-emerald-400', 'border-emerald-500');
      setTimeout(() => {
        label.textContent = t('blog.copyLink', 'Copiar Link');
        btn.classList.remove('text-emerald-600', 'dark:text-emerald-400', 'border-emerald-500');
      }, 2000);
    } catch (err) {
      console.error('Falha ao copiar link:', err);
    }
  });
}

function setupScrollToTop() {
  const btn = document.getElementById('scroll-to-top-post');
  if (!btn || btn.dataset.bound === '1') return;
  btn.dataset.bound = '1';
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

export function setupReadingExperience() {
  setupReadingProgress();
  setupCodeCopyButtons();
  setupShareLinks();
  setupCopyLink();
  setupScrollToTop();
}

document.addEventListener('DOMContentLoaded', setupReadingExperience);
document.addEventListener('astro:page-load', setupReadingExperience);
