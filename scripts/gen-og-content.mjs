// Gera OG images por post/case em public/og/<locale>/<type>/<slug>.png (1200x630).
// Uso: node scripts/gen-og-content.mjs
import { chromium } from 'playwright';
import { readdirSync, readFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const DIRS = {
  blog: 'src/content/blog',
  blogEn: 'src/content/blogEn',
  cases: 'src/content/cases',
  casesEn: 'src/content/casesEn',
};

const field = (fm, key) => {
  const m = fm.match(new RegExp(`^${key}:\\s*"?([^"\\n]+)"?\\s*$`, 'm'));
  return m ? m[1].trim() : '';
};
const fmOf = (file) => {
  const raw = readFileSync(file, 'utf8');
  const m = raw.match(/^---\n([\s\S]*?)\n---/);
  return m ? m[1] : '';
};
const esc = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const slugs = (dir) =>
  existsSync(join(ROOT, dir))
    ? readdirSync(join(ROOT, dir)).filter((f) => f.endsWith('.md')).map((f) => f.replace(/\.md$/, ''))
    : [];

const items = [];

// Blog PT: title/description do arquivo PT
for (const slug of slugs(DIRS.blog)) {
  const fm = fmOf(join(ROOT, DIRS.blog, `${slug}.md`));
  items.push({ locale: 'pt-BR', type: 'blog', slug, title: field(fm, 'title'), desc: field(fm, 'description'), kicker: 'Blog Post' });
}
// Blog EN: blogEn sobrescreve; senao titleEn/descriptionEn; senao PT
for (const slug of slugs(DIRS.blog)) {
  const ptFm = fmOf(join(ROOT, DIRS.blog, `${slug}.md`));
  const enFile = join(ROOT, DIRS.blogEn, `${slug}.md`);
  const fm = existsSync(enFile) ? fmOf(enFile) : ptFm;
  const title = existsSync(enFile) ? field(fm, 'title') : field(fm, 'titleEn') || field(fm, 'title');
  const desc = existsSync(enFile) ? field(fm, 'description') : field(fm, 'descriptionEn') || field(fm, 'description');
  items.push({ locale: 'en', type: 'blog', slug, title, desc, kicker: 'Blog Post' });
}
// Cases PT
for (const slug of slugs(DIRS.cases)) {
  const fm = fmOf(join(ROOT, DIRS.cases, `${slug}.md`));
  items.push({ locale: 'pt-BR', type: 'cases', slug, title: field(fm, 'title'), desc: field(fm, 'summary'), kicker: 'Case Study' });
}
// Cases EN
for (const slug of slugs(DIRS.cases)) {
  const ptFm = fmOf(join(ROOT, DIRS.cases, `${slug}.md`));
  const enFile = join(ROOT, DIRS.casesEn, `${slug}.md`);
  const fm = existsSync(enFile) ? fmOf(enFile) : ptFm;
  const title = existsSync(enFile) ? field(fm, 'title') : field(fm, 'titleEn') || field(fm, 'title');
  const desc = existsSync(enFile) ? field(fm, 'summary') : field(fm, 'summaryEn') || field(fm, 'summary');
  items.push({ locale: 'en', type: 'cases', slug, title, desc, kicker: 'Case Study' });
}

const tpl = (it) => `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { width:1200px; height:630px; background:#FFF6E5;
    font-family:'Segoe UI',Arial,sans-serif; display:flex; flex-direction:column;
    justify-content:center; padding:64px; border:12px solid #111; }
  .kicker { display:inline-block; align-self:flex-start; background:#FFD23F;
    border:4px solid #111; border-radius:8px; padding:8px 20px;
    font-size:20px; font-weight:800; letter-spacing:2px; text-transform:uppercase; margin-bottom:24px; }
  h1 { font-size:${it.title.length > 60 ? 64 : 76}px; font-weight:900; color:#111;
    line-height:1.05; letter-spacing:-2px; margin-bottom:20px;
    display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:pack; overflow:hidden; }
  p { font-size:26px; color:#444; line-height:1.35;
    display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:pack; overflow:hidden; }
  .url { margin-top:36px; font-size:24px; font-weight:700; color:#111;
    background:#fff; border:4px solid #111; border-radius:8px;
    padding:10px 22px; display:inline-block; align-self:flex-start; }
</style></head><body>
  <div class="kicker">${esc(it.kicker)} · ${it.locale === 'en' ? 'EN' : 'PT-BR'}</div>
  <h1>${esc(it.title)}</h1>
  <p>${esc(it.desc)}</p>
  <div class="url">julianobc.vercel.app/${it.locale}/${it.type}/${it.slug}</div>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
let ok = 0;
for (const it of items) {
  const dir = join(ROOT, 'public', 'og', it.locale, it.type);
  mkdirSync(dir, { recursive: true });
  await page.setContent(tpl(it));
  await page.screenshot({ path: join(dir, `${it.slug}.png`), type: 'png' });
  ok++;
}
await browser.close();
console.log(`${ok} OG images geradas em public/og/`);
