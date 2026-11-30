# Roadmap DAG — astro-portfolio (2026-11-30)

Estado auditado após sprint i18n + SEO + E2E. Site: 65 páginas, 100% bilíngue
(21 posts + 8 cases PT/EN), tema neobrutal, ViewTransitions, 15 testes E2E.

## Grafo

```mermaid
graph TD
    subgraph LIVE["✅ LIVE EM PRODUÇÃO"]
        A[i18n nativo /en + /pt-BR]
        B[Conteúdo bilíngue 100%]
        C[Theme engine + atração]
        D[ViewTransitions + scroll]
        E[Cards i18n + fix Alpine/SPA]
        F[Playwright 15/15]
        G[SEO base: sitemap+robots+canonical+hreflang+OG+JSON-LD]
        H[Form contato funcional]
    end

    subgraph AGUARDA["⏳ DEPENDE DE AGENTE/ESPERA"]
        I[P1: redirects 307→308 permanente]
        J[P2: contactEmail real no siteConfig]
        K[P3: OG image dinâmica por post ✅]
        L[P4: pins 4 repos GitHub]
    end

    subgraph BACKLOG["✅ ENTREGUE NESTA SPRINT / 🔴 RESTANTE"]
        M[Analytics: Vercel Analytics ✅]
        N[RSS feed /en/rss.xml + /pt-BR/rss.xml ✅]
        O[Cases index filtro por categoria ✅]
        P[Performance: avatar -95%, fonts async ✅]
        Q[CI: astro check + build + E2E ✅]
        R[Blog: prev/next navigation ✅]
        S[Search: Pagefind /en/search + /pt-BR/search ✅]
    end

    G --> I
    H --> J
    G --> K
    F --> Q
```

## Tabela de nós

| # | Item | Status | Esforço | Impacto | Dono |
|---|------|--------|---------|---------|------|
| A–H | Base completa | ✅ pushed | — | — | feito |
| I | redirects 308 | ⏳ ~2 sem estável | 1 linha `vercel.json` | SEO | eu, depois |
| J | `contactEmail` real | ⏳ **precisa do seu email** | 1 linha `site.ts` | formulário funciona de verdade | você passa, eu aplico |
| K | OG image por post | ✅ 56 PNGs via `gen-og-content.mjs`, prop `ogImage` nos layouts | — | compartilhamento | feito |
| L | pins repos | ⏳ manual | 2 min | altíssimo | **você** |
| M | analytics | ✅ `@vercel/analytics` nos 2 layouts | — | tráfego | feito |
| N | RSS | ✅ `/en/rss.xml` + `/pt-BR/rss.xml` (`@astrojs/rss`, locale-aware) | — | leitores | feito |
| O | filtro cases | ✅ pills por `category` + spec E2E | — | UX vitrine | feito |
| P | perf images/fonts | ✅ avatar 461→23KB, fonts async | — | Core Web Vitals | feito |
| Q | CI check+E2E | ✅ steps `astro check`+`build` no `playwright.yml` | — | previne regressão | feito |
| R | prev/next post | ✅ cards "Mais recente/Anterior" locale-aware | — | tempo de sessão | feito |
| S | busca site-wide | ✅ Pagefind no postbuild + `/search` por locale | — | UX | feito |

## Decisões registradas nesta sprint

- **SEO head** em `src/utils/seo.ts` (`seoLinks`): canonical + hreflang
  (en, pt-BR, x-default) + og:locale por rota. `is404` → `noindex`.
- **Sitemap** com `@astrojs/sitemap` + config i18n; `/` (redirect) filtrado.
- **robots.txt** aponta `sitemap-index.xml`.
- **OG image** estática `public/og.png` 1200×630 gerada via Playwright
  (`scripts/gen-og.mjs` — rodar `node scripts/gen-og.mjs` para regerar).
- **JSON-LD BlogPosting** no `[slug].astro`, locale-aware (usa blogEn
  quando existe; senão `titleEn`/`descriptionEn`).
- **Form contato**: `data-netlify` removido (não funciona na Vercel).
  Fluxo: validação → `formsubmit.co/ajax/{contactEmail}` se configurado,
  senão fallback `mailto:`. `contactEmail` vive em `siteConfig`
  (vazio hoje → sempre mailto até preencher).
- **Bug corrigido**: `subject`/`body` colidiam com named inputs do form
  (globals do DOM) — renomeados para `mailSubject`/`mailBody`.

## Gate final de validação

- [x] `npm run build` → 65 páginas, sitemap-index.xml gerado
- [x] `npm run test:e2e` → 18/18
- [x] Deploy Vercel verificado ao vivo (2026-11-30): `/en/`, `/pt-BR/`,
  `/en/search`, `/pt-BR/search`, `/en/rss.xml`, `/sitemap-index.xml`,
  `/robots.txt`, `/og/*`, `/pagefind/*` — todos 200
- [x] Fix pós-deploy: adapter Vercel copia dist antes do postbuild —
  pagefind assets precisavam de cp extra para `.vercel/output/static`
- [x] Re-verificado ao vivo: security headers ativos, `/search`→307→`/en/search`,
  404 serve markup i18n, theme-color presente
- [ ] Preencher `contactEmail` em `siteConfig` (desbloqueia formsubmit)
- [ ] Opcional: Search Console submit do sitemap
