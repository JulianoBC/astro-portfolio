# RAG — Expansão do blog a partir do corpus rag-portfolio (P6)

Data: 2026-11-29 · Fonte: `ArquivandoDEV27/data/notebooklm-sources/05-Pessoal/rag-portfolio/` (11 dossiês técnicos anonimizados)
Destino: `src/content/blog/` (PT) + `src/content/blogEn/` (EN) — posts nascem bilíngues.

## Estado da infraestrutura (já pronto)

- Coleções `blog` (PT) e `blogEn` (EN) com fallback automático por slug em `[lang]/blog/[slug].astro`
- Schema blog: `title`, `titleEn`, `description`, `descriptionEn`, `pubDate`, `tags` (+`author`, `heroImage`, `category` opcionais)
- Schema blogEn: `title`, `description`, `pubDate`, `tags`
- Rotas `/en/blog/<slug>` e `/pt-br/blog/<slug>` geradas por `getStaticPaths`
- Slug = nome do arquivo sem extensão; EN deve usar **o mesmo slug** do PT

## Mapeamento corpus → posts (priorizado)

### Tier 1 — maior sinal de senioridade, zero overlap com posts existentes

| Slug proposto | Fonte | Ângulo do post | Por que primeiro |
|---|---|---|---|
| ~~`orquestracao-pagamentos-multigateway`~~ ✅ | `02-payment-resilience.md` | "Todo mundo integra UMA gateway. Produção com 3+ expõe o que tutorial não mostra" — idempotência cross-provider, fallback só em falha transitória, webhook dedup, soft-cancel | Fintech = dor de recrutador; case `/cases/payment-orchestration` já linka tollgate |
| ~~`licenciamento-self-update-ed25519`~~ ✅ | `03-licensing-distribution.md` | Eng. de supply-chain do zero: catálogo assinado → download → verificação → swap atômico → health check → rollback | É o que VS Code/browsers fazem; raríssimo ver do zero em Go |
| ~~`ia-local-governada-trust-tiers`~~ ✅ | `05-ai-local-llm-governance.md` | Governar IA como disciplina de engenharia: trust tiers ALLOW/ASK/DENY, reflexão episódica, LGPD | AI governance é o tema mais buscado de 2025-2026 |
| ~~`modernizacao-legado-net-para-go`~~ ✅ | `06-legacy-modernization.md` | Migração como disciplina: equivalence mapping antes do código, port big-bang fidelity-first, split de monólito TS | "Legacy modernization" é keyword de contratação sênior |

### Tier 2 — bons, mas com overlap parcial

| Slug proposto | Fonte | Nota |
|---|---|---|
| ~~`go-modern-craft-synctest-iterseq`~~ ✅ | `09-go-engineering-craft.md` | Go 1.24+ patterns; post golang existente é sobre microsserviços, este é craft |
| ~~`desktop-go-webview2-vs-wails`~~ ✅ | `04-desktop-go-webview2.md` | Complementa (não substitui) o post Wails — decisão de arquitetura |
| ~~`pipelines-automacao-scraping`~~ ✅ | `08-pipelines-automation.md` | Nichado; bom para mostrar amplitude |
| ~~`congelamento-laboratorio-uwf`~~ ✅ | `10-edtech-classroom-freeze.md` | Case já existe; post técnico aprofundaria UWF/mTLS |

### Não gerar post

- `01-sync-offline-first` — já coberto (post + case + driftbox)
- `07-frontend-astro-design` — 4 posts Astro já existem, saturado
- `11-positioning-playbook` — meta/conteúdo de about, não post técnico

## Anatomia do post (template a seguir dos existentes)

1. Frontmatter PT com `title`, `titleEn`, `description`, `descriptionEn`, `pubDate`, `tags`
2. H1 + introdução com a dor real (não genérica)
3. Seções numeradas: problema → o que foi feito → código/diagrama → resultados → trade-offs
4. Densidade técnica real do dossiê (bugs pagos, números, nomes de padrões) — é o que diferencia de conteúdo genérico
5. Fecho com trade-off assumido (sinal de senioridade)
6. Versão EN em `blogEn/<slug>.md` com frontmatter `title`, `description`, `pubDate`, `tags` e corpo traduzido

## Regras de anonimização (herdadas do corpus)

- NUNCA citar nomes de clientes, franquias, clínicas, produtos comerciais
- Descritores ok: "rede de franquias", "clínica", "rede de lojas"
- Stack, padrões, números reais e nomes de módulos próprios ok
- Marcar `proprietary` quando o sistema real não tem PoC pública

## Critérios de pronto por post

- [ ] PT em `src/content/blog/<slug>.md` + EN em `src/content/blogEn/<slug>.md`
- [ ] `npm run build` gera `/en/blog/<slug>` e `/pt-br/blog/<slug>`
- [ ] Corpo EN verificado no `dist/` (grep por frase-âncora)
- [ ] Sem nomes proprietários; trade-offs explícitos
- [ ] Link pra case/PoC pública quando existir

## Gate final

```
npm run build → 45+N páginas
npx astro check → 0 erros
git push → Vercel rebuild
```

## Análise de próximos passos (após P6)

1. **P3** — redirects 308 após ~2 semanas de `/en/*` estável (1 linha no vercel.json)
2. **P4** — pins manuais no GitHub (driftbox, tollgate, bouncer, airgap-clinic)
3. **Conteúdo derivado**: cada post Tier 1 pode virar talk/pitch usando o dossiê técnico completo (mais denso que o post)
4. **casesEn** já existe — se novos cases forem criados do corpus, replicar padrão
5. **SEO**: considerar `sitemap` + `hreflang` tags explícitas (Astro i18n gera alternates se configurado — verificar)
