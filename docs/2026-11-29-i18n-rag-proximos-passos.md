# RAG — i18n nativo Astro: estado, decisões e próximos passos

Data: 2026-11-29 · Repo: `C:\dev\astro-portfolio` · Live: `julianobc.vercel.app`

## Estado atual (o que já está no ar)

- Rotas nativas `/en/*` e `/pt-br/*` via `src/pages/[lang]/` + `getStaticPaths`
- `astro.config.mjs`: `i18n.routing.prefixDefaultLocale: true`, locales `['en','pt-BR']`, default `en`
- 45 páginas geradas (home, contact, blog index/slug, cases index/slug × 2 locales)
- `src/i18n.ts`: helper `t()`, `lp()`, `LOCALES`, `otherLocale()`
- `src/scripts/i18n-client.ts`: translatePage global (data-translate-key, data-i18n-pt/en, data-translate-attr, data-translate-aria) importado via `<script>` nos dois layouts
- `LanguageToggle.astro`: link de locale que preserva path (lê `Astro.url.pathname`, troca 1º segmento)
- `vercel.json`: redirects 307 `/`, `/blog*`, `/cases*`, `/contact`, `/about` → `/en/*`
- Locales: `public/locales/{en,pt-BR}.json` (93 chaves, fonte do fetch client-side) sincronizados com `src/locales/`
- Blog schema: `title/titleEn`, `description/descriptionEn` preenchidos nos 13 posts
- Cases schema: `title/titleEn`, `summary/summaryEn` preenchidos nos 6 cases
- Modo atração de tema: a cada visita, neobrutal light↔dark 4× a cada 5s, depois restaura `localStorage["theme"]`+`["neobrutal"]`

## Decisões tomadas

1. **i18n nativo > swap de DOM**: rotas reais `/en` `/pt-br` dão SEO, hreflang e URLs compartilháveis. O client-side translate ficou como camada de UI (chrome), não como mecanismo principal.
2. **Corpos de conteúdo NÃO traduzem ainda**: posts MDX e cases renderizam o mesmo corpo PT-BR nos dois locales. Tradução de corpo = trabalho de conteúdo, não de código.
3. **Redirects temporários (307)**: URLs legadas não prefixadas → `/en/*`. Trocar para 308 permanente só depois de consolidado.
4. **`<html lang>` por rota** via prop `lang` descendo Layout → Header/Footer.

## Pendências (ordem sugerida)

### P1 — Corpo EN dos posts [CONCLUIDO 2026-11-29]
- Arquivo: `src/content/blog/arquitetura-offline-first-sqlite-outbox.md`
- Criar versão EN do corpo OU converter schema para suportar `contentEn`
- Abordagem recomendada: collections separadas por locale é overkill; melhor: manter 1 arquivo e adicionar frontmatter `bodyEnFile` ou usar convenção `slug.en.md` com fallback
- Implementação: em `[lang]/blog/[slug].astro`, se `lang==='en'` e existir `src/content/blogEn/{slug}.md`, renderizar essa collection; senão fallback pro PT
- Precisa criar collection `blogEn` no `config.mjs` + pasta `src/content/blogEn/`

### P2 — Corpo EN dos cases [CONCLUIDO 2026-11-29]
- Mesma estratégia do P1 para `src/content/cases/` → `src/content/cases-en/`
- Cases têm frontmatter bilíngue (titleEn/summaryEn) mas corpo PT-only
- Prioridade: `offline-first-clinic`, `payment-orchestration`, `ai-local-copilot` (têm PoC pública = vitrine)

### P3 — Redirects 308 permanentes
- Após validar que `/en/*` está estável por 1-2 semanas, trocar `permanent: false` → `true` no `vercel.json`

### P4 — GitHub profile pins (manual do usuário)
- github.com/JulianoBC → "Customize your pins" → driftbox, tollgate, bouncer, airgap-clinic

### P5 — Push pendente `ArquivandoDEV27`
- `gh auth refresh -h github.com -s workflow` (scope necessário p/ `.github/workflows/picking-ci.yml`)
- Depois `git push` — 5 commits sobem juntos

### P6 — Novos posts do rag-portfolio
- Corpus em `data/notebooklm-sources/05-Pessoal/rag-portfolio/` (12 temas + public/ 6 cases)
- Posts novos já nascem com `titleEn`/`descriptionEn` no frontmatter
- Skill `neobrutalismo-tema-astro` documenta padrão de tema se replicar

## Gotchas catalogados

- `astro check` tem cache incremental — rerodar 1× antes de declarar regressão
- Glob `[lang]` em Python é character class — usar `os.walk` para arquivos sob `src/pages/[lang]/`
- `import` de script client-side em frontmatter do `.astro` executa no server (document undefined) — usar `<script>import '...'</script>` no body
- `getStaticPaths` em rota aninhada `[lang]/blog/[slug]` precisa retornar `{lang, slug}` — flatMap sobre locales
- Imports relativos mudam de profundidade ao mover páginas — `../` → `../../` → `../../../` conforme nível
- YAML frontmatter com aspas simples: escape `'` → `''` (não usar `"` em valores com apóstrofo)

## Arquivos-chave

- `astro.config.mjs` — i18n routing
- `src/i18n.ts` — helpers
- `src/scripts/i18n-client.ts` — translatePage global
- `src/locales/{en,pt-BR}.json` + `public/locales/` (runtime)
- `src/pages/[lang]/**` — todas as rotas
- `vercel.json` — redirects
- `src/content/config.mjs` — schemas blog + cases (ambos com campos EN)
