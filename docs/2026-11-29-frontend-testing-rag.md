# RAG — Testes de Frontend (astro-portfolio)

> Objetivo: definir o que testar, em que camada, e os gotchas reais já pagos
> neste projeto. Atualizar conforme novas regressões surgirem.

## 1. Pilhas de teste disponíveis

| Camada | Ferramenta | O que cobre | Comando |
|---|---|---|---|
| Tipos | `astro check` | frontmatter, props de componentes, rotas `[lang]` | `npm run check` |
| Build | `astro build` | gera todas as páginas estáticas (59+), falha em rota/collection quebrada | `npm run build` |
| Unit | `vitest` | lógica pura (helpers, parsers) | `npm run test` |
| DOM real | Ego Lite / chrome-devtools MCP | cliques, Alpine, localStorage, ViewTransitions | manual/agent |
| E2E | **Playwright** (`npm run test:e2e`) | fluxos completos contra `astro preview` | `npx playwright test` |

> Playwright roda contra `astro preview` (build de prod), não `astro dev`:
> o dev server não injeta Alpine de forma confiável. Specs em `tests/`:
> `theme.spec.ts` (toggles + atração + persistência + SPA), `i18n.spec.ts`
> (rotas, toggle, cards EN/PT, scroll), `blog.spec.ts` (h1, busca, tags,
> empty states). 15 testes, ~31s.

## 2. Regressões reais já encontradas (checklist de fumaça)

Estas quebraram em produção e devem entrar em qualquer smoke test:

### i18n / rotas
- [ ] `/en/` e `/pt-BR/` retornam 200 (case-sensitive! `/pt-br` minúsculo deve redirect)
- [ ] Links internos em páginas PT geram `/pt-BR/*`, não `/en/*` nem `/pt-br/*`
- [ ] Toggle de idioma navega para o path equivalente no outro locale (`/en/blog/x` → `/pt-BR/blog/x`)
- [ ] Scroll é preservado na troca de idioma (sessionStorage `i18n-scroll`)
- [ ] `data-translate-key` / `data-i18n-pt`/`en` aplicados após navegação SPA (não só no load inicial)

### Tema (ThemeToggle vanilla JS)
- [ ] Botões sol/lua e lápis funcionam **após** navegação SPA (ViewTransitions)
- [ ] Modo atração: light+neobrutal, 4 trocas a cada 5s, depois assenta no salvo
- [ ] Clique cancela atração e persiste `theme` + `neobrutal` no localStorage
- [ ] F5 respeita escolhas; `.dark.neobrutal` tem paleta própria

### Alpine sob ViewTransitions
- [ ] Busca do blog (`blogSearch`) funciona após troca de página
- [ ] Menu mobile (`HeaderNavMenu`) abre/fecha após navegação SPA
- [ ] Fix global: `Alpine.initTree(document.body)` em `astro:page-load` (i18n-client.ts)

## 3. Gotchas do stack (lições pagas)

1. **Alpine + ClientRouter**: componentes `x-data` não re-inicializam sozinhos no DOM
   trocado por ViewTransitions. Sintoma: botões "mortos" após primeira navegação.
   Fix: `astro:page-load` → `Alpine.initTree(document.body)`; ou reescrever em vanilla JS
   (foi o que fizemos no ThemeToggle — mais robusto, sem framework).
2. **Scripts de componente re-executam?** Scripts `<script>` bundled do Astro rodam uma vez;
   listeners em `astro:page-load` persistem. Estado por-instância (timers, closures) vaza
   entre navegações — sempre guardar timer em `window.__x` e limpar no init.
3. **`astro check` não pega erro de runtime**: tipos ok ≠ botões funcionando. Só
   browser real (Ego Lite/chrome-devtools) valida Alpine, localStorage e transições.
4. **i18n client-side é camada extra**: rotas `/en`/`/pt-BR` já servem conteúdo no idioma
   certo; `i18n-client.ts` só traduz chrome residual via `data-translate-key`. Se a página
   já está no locale certo, fetch do JSON é redundante mas inofensivo.
5. **Case-sensitivity de rota**: Astro gera `/pt-BR`; qualquer helper que monte URL deve
   emitir exatamente esse casing. Um `.toLowerCase()` já quebrou links internos uma vez.
6. **Timers de atração**: `setInterval` de 5s × 4 swaps deve ser cancelado por clique E por
   nova instancia de init (SPA). Dois timers vivos = flicker infinito.

## 4. Estratégia recomendada

- **Pré-commit local**: `npm run check && npm run build` (rápido, pega 90% dos erros estruturais)
- **Pós-deploy**: smoke manual de ~2 min na URL da Vercel — checklist da seção 2
- **E2E real (P1 futuro)**: Playwright com 3 specs:
  1. `theme.spec.ts` — toggles + persistência + atração (fake timers)
  2. `i18n.spec.ts` — toggle de idioma preserva path e scroll
  3. `blog.spec.ts` — busca/filtros do índice
- **Não testar**: conteúdo MDX estático (build já valida), cores CSS exatas (subjetivo).

## 5. Débito técnico conhecido

- ~~`contact.astro` i18n duplicado~~ — removido; usa `window.__i18n`
- ~~`LanguageSwitcher.astro` morto~~ — deletado
- Redirects `/blog` → `/en/blog` ainda são 307; virar 308 após ~2 semanas estável
- Blog search reescrito em vanilla JS — Alpine.data em script `define:vars`
  nunca registrava a tempo (script emitido após `</html>`); se voltar a usar
  Alpine.data, registrar via `<script>` module com `import Alpine from 'alpinejs'`
- Dev server (`astro dev`) pode servir página sem Alpine se foi iniciado antes
  de mudanças de config — restart resolve; testes sempre contra `preview`
