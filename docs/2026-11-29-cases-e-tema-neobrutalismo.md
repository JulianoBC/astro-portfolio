# SPEC — Cases públicos + Tema Neobrutalismo com Toggle (astro-portfolio)

> **Data**: 2026-11-29 · **Status**: pronto para execução
> **Repo alvo**: `C:\dev\astro-portfolio` (clone local de `github.com/JulianoBC/astro-portfolio`, branch `main`)
> **Fontes de conteúdo**: `C:\dev\ArquivandoDEV27\data\notebooklm-sources\05-Pessoal\rag-portfolio\public\case-0*.md` (6 cases já escritos, bilíngues EN/PT-BR)
> **Fonte de design**: `C:\dev\ArquivandoDEV27\docs\design\neobrutalismo-papel.{md,css}` + `neobrutalismo-papel-demo.html` + `second-brain/knowledge/2026-11-28-neobrutalismo-papel.md`

---

## 1. Objetivo

Transformar o portfolio em vitrine sênior:

1. **6 cases públicos** viram páginas dedicadas no site (não posts de blog — são cases, não tutoriais).
2. **Tema neobrutalismo-papel** vira o terceiro tema do site, alternável com o tema claro/escuro atual — sem FOUC, persistido em `localStorage`, acessível.
3. **Skill reutilizável** documentando o tema para reaplicação em outros projetos Astro.

## 2. Estado atual do repo (levantado em 2026-11-29)

- Astro 5.5 + Tailwind 3 + Alpine.js 3 + `@astrojs/mdx` + `@astrojs/vercel`. TypeScript strict. `npm run dev|build|preview|test` (vitest).
- Temas hoje: `.light` / `.dark` no `<html>` via classes; tokens CSS em `src/styles/global.css` (`--bg-*`, `--text-*`, `--border-*`, `--card-shadow`); script anti-FOUC inline em `src/layouts/Layout.astro` (linhas 26–45) lê `localStorage["theme"]` ∈ `light|dark`, fallback `prefers-color-scheme`.
- `src/components/header/ThemeToggle.astro`: Alpine `themeToggle()` com `isDark` boolean — **precisa virar 3 estados**.
- `src/components/project/Projects.astro`: array hardcoded de 4 projetos (2 reais, 2 placeholder), cards com overlay + lightbox + modal de detalhes. **Não está montado em `index.astro`** (existe mas não é importado).
- Blog: coleção `blog` em `src/content/config.ts` — schema exige `title{pt,en}`, `description{pt,en}`, `pubDate`, opcionais `heroImage/category/tags/slug`. 12 posts existentes.
- i18n: `src/locales/{pt-BR,en}.json` + `src/store/language.ts`; nav tem `nav.projects` já definido mas sem página `/projects`.
- Páginas: `/`, `/blog`, `/blog/[slug]`, `/contact`, `/404`.

## 3. Arquitetura alvo

```
src/
├── content/
│   ├── config.ts              # + collection "cases" (schema bilíngue)
│   └── cases/                 # NOVO — 6 arquivos .md (case-01..06)
├── pages/
│   ├── cases/index.astro      # NOVO — grid de cases
│   └── cases/[slug].astro     # NOVO — página do case (LayoutBlog-like)
├── components/
│   ├── cases/CaseCard.astro   # NOVO — card do grid
│   └── project/Projects.astro # ATUALIZAR — array → cases reais + link /cases
├── styles/
│   ├── global.css             # + bloco .neobrutal (tokens + utilitários)
│   └── neobrutal.css          # NOVO — opcional: separar se global.css crescer
├── layouts/Layout.astro       # ATUALIZAR — script anti-FOUC 3 temas
└── components/header/ThemeToggle.astro  # ATUALIZAR — toggle 3 estados
```

## 4. DAG de dependência

```mermaid
graph TD
    A[Fonte: 6 cases públicos em rag-portfolio/public/] --> B[content/cases/*.md]
    C[neobrutalismo-papel.css canônico] --> D[global.css: tokens .neobrutal]
    D --> E[Layout.astro: anti-FOUC 3 temas]
    E --> F[ThemeToggle.astro: ciclo 3 temas]
    B --> G[config.ts: collection cases]
    G --> H[pages/cases/index.astro + CaseCard.astro]
    G --> I[pages/cases/[slug].astro]
    H --> J[Projects.astro: cards → /cases/slug]
    I --> K[index.astro: seção Cases/Projetos]
    F --> L[Skill neobrutalismo-tema-astro]
    J --> M[Gate: npm run build + astro check + vitest]
    K --> M
    L --> M
```

| Nó | Critério de pronto |
|---|---|
| B | 6 arquivos `.md` em `src/content/cases/`, frontmatter no schema, PT+EN |
| D | `.neobrutal` define todos os tokens usados por `body`/cards/botões |
| E/F | Reload com `theme=neobrutal` não pisca tema errado; toggle cicla light→dark→neobrutal |
| G–I | `/cases` lista 6 cards; `/cases/offline-first-clinic` renderiza completo |
| J/K | Home mostra seção Projetos com cases reais (sem placeholders) |
| L | Skill em `.agents/skills/` + espelho `.claude/skills/` do repo pai |
| M | `npm run build` ✅, `npx astro check` 0 errors, `npm test` verde |

## 5. Tasks detalhadas

### T1 — Coleção `cases`

Em `src/content/config.ts`, adicionar:

```ts
const casesCollection = defineCollection({
  schema: z.object({
    title: z.object({ pt: z.string(), en: z.string() }),
    summary: z.object({ pt: z.string(), en: z.string() }),
    pubDate: z.string(),
    category: z.string(),          // ex: "offline-first", "payments", "licensing", "ai", "edtech", "legacy"
    density: z.array(z.string()).optional(),  // conceitos de engenharia (chips)
    repo: z.string().optional(),   // link público quando existe (driftbox, tollgate...)
    proprietary: z.boolean().default(false),  // selo "detalhes sob NDA"
    slug: z.string()
  })
});
export const collections = { blog: blogCollection, cases: casesCollection };
```

### T2 — Conteúdo dos 6 cases

Converter cada `rag-portfolio/public/case-0X-*.md` em `src/content/cases/<slug>.md`:

| case público | slug | repo link | proprietary |
|---|---|---|---|
| case-01-offline-first-clinic | `offline-first-clinic` | driftbox + airgap-clinic | false |
| case-02-payment-orchestration | `payment-orchestration` | tollgate | false |
| case-03-licensing-launcher | `licensing-launcher` | — | true |
| case-04-ai-local-copilot | `ai-local-copilot` | bouncer | false |
| case-05-classroom-freeze | `classroom-freeze` | — | true |
| case-06-legacy-modernization | `legacy-modernization` | — | true |

Frontmatter: `title/summary` bilíngues extraídos dos blockquotes EN/PT do case; `density` = lista de conceitos do bloco "Engineering density" (ex: `["transactional outbox","LWW","tombstone","self-healing updates"]`); corpo = seções Problem / What was built / Results / Trade-offs do case fonte.

### T3 — Páginas `/cases`

- `src/pages/cases/index.astro`: `Layout` + `Header` + grid de `CaseCard.astro` (importa `getCollection('cases')`, ordena por `pubDate` desc). Título bilíngue via locale store (seguir padrão de `blog/index.astro` — ler antes de escrever).
- `src/pages/cases/[slug].astro`: `getStaticPaths` da coleção; renderiza title/summary/category/density chips/repo link/proprietary badge + corpo MD; `LayoutBlog`-like ou `Layout` direto — decidir pelo que `blog/[slug].astro` usa e espelhar.
- `src/components/cases/CaseCard.astro`: card com borda de tinta + sombra dura quando `.neobrutal` ativo (via tokens, não classes hardcoded — o tema resolve pelo CSS).

### T4 — Home: seção Projetos real

- `src/components/project/Projects.astro`: substituir array hardcoded por `getCollection('cases')` (ou props) → cards com title/summary/category/repo link → link para `/cases/<slug>`. Manter lightbox? Simplificar: card → página do case (lightbox de imagem perde função sem screenshots). Remover placeholders "Em Breve"/"Luciano Marcucci"/"cancelamento-feedback" — eram exemplos, não cases do Juliano.
- `src/pages/index.astro`: importar `<Projects />` na seção principal (hoje não está montado).
- `src/config/site.ts`: nav já tem `nav.projects` no locale mas `navigationLinks` não tem entrada `/cases` — adicionar `{ key: "cases", label: "Cases", path: "/cases" }` e chave `nav.cases` nos dois locales.

### T5 — Tema Neobrutalismo (o coração)

**Tokens** — em `src/styles/global.css`, adicionar terceiro bloco:

```css
.neobrutal {
  --bg-body: #f4efe6;            /* papel quente */
  --bg-card: #fffdf7;
  --bg-secondary: #efe8da;
  --bg-header: rgba(244,239,230,.9);
  --bg-input: #fffdf7;
  --text-primary: #1a1712;       /* tinta */
  --text-secondary: #4a443a;
  --text-hover: #000;
  --text-accent: #a84f28;        /* rust-text: AA 4.67:1 — NUNCA #d0683a em texto (3.11:1) */
  --border-color: #1a1712;       /* borda de tinta */
  --border-color-light: rgba(26,23,18,.15);
  --bg-hover: rgba(26,23,18,.06);
  --card-shadow: 4px 4px 0 #1a1712;   /* sombra dura, blur zero */
  --radius: 12px;
}
```

**Regras do estilo** (de `neobrutalismo-papel.md`): borda 2px tinta, `box-shadow` deslocado blur 0, cores planas, cantos ~12px, textura de papel sutil via ruído inline opcional, dark mode próprio (`.neobrutal.dark` ou tokens alternativos se aplicável — decidir: neobrutalismo papel tem variante dark documentada no CSS canônico, portar).

**Componentes que precisam obedecer o tema** (auditar um a um): cards (`project-card`, `link-card`, blog cards), botões (`bg-blue-600` hardcoded em vários lugares → trocar para `bg-[var(--text-accent)]` ou utilitário `.btn-accent`), inputs do contato, header (glassmorphism `rgba` já é token), badges/chips de density, modais/lightbox, footer, hero. Onde houver cor hardcoded (`#2563eb`, `bg-blue-600`, `text-white` em botão colorido), substituir por token ou utilitário temático.

### T6 — Toggle 3 estados + anti-FOUC

- `Layout.astro` script inline: aceitar `light|dark|neobrutal`; fallback: `prefers-color-scheme` → light/dark como hoje; `neobrutal` só via escolha salva. Aplicar classes: remover as duas outras antes de adicionar a ativa.
- `ThemeToggle.astro`: ciclo `light → dark → neobrutal → light` num único botão (ícone muda: sol/lua/pincel ou texto "NB"), OU segmented control de 3 ícones. Preferir ciclo simples + `aria-label` descritivo + `title` mostrando próximo tema. Persistir `localStorage["theme"]`. Remover listener de `prefers-color-scheme` ou mantê-lo só quando `theme` não salvo (comportamento atual).
- `document.documentElement` classes: `light`, `dark`, `neobrutal` mutuamente exclusivas.

### T7 — Skill `neobrutalismo-tema-astro`

Criar `.agents/skills/neobrutalismo-tema-astro/SKILL.md` **no repo pai** (`ArquivandoDEV27`) + espelho `.claude/skills/`:

- O que é: design system neobrutalismo-papel tokenizado em CSS vars, aplicável a qualquer site Astro/Tailwind.
- Como aplicar: copiar bloco `.neobrutal` de tokens, regra dos 3 passos (tokens → audit de hardcoded colors → toggle), gotchas (`#d0683a` falha AA, blur zero, `prefers-reduced-motion`).
- Referências: `docs/design/neobrutalismo-papel.{md,css,demo.html}`, `second-brain/knowledge/2026-11-28-neobrutalismo-papel.md`, implementação real em `C:\dev\astro-portfolio\src\styles\global.css`.

## 6. Verificação (gate final)

```powershell
cd C:\dev\astro-portfolio
npm install
npm run build          # astro build deve passar
npx astro check        # 0 errors
npm test               # vitest verde
npm run dev            # smoke manual: /cases, /cases/offline-first-clinic, toggle 3 temas, mobile
```

Checklist manual:
- [ ] `/cases` lista 6 cases com chips de density
- [ ] `/cases/<slug>` renderiza PT/EN conforme idioma ativo
- [ ] Toggle cicla 3 temas sem FOUC (testar reload com `theme=neobrutal` no localStorage)
- [ ] Nenhuma cor hardcoded restante nos componentes tocados (grep `#2563eb|bg-blue-600|bg-white dark:`)
- [ ] Contraste AA no tema neobrutal (texto `#a84f28` sobre papel, nunca `#d0683a`)
- [ ] `prefers-reduced-motion` respeitado em animações novas

## 7. Fora de escopo (não fazer agora)

- Deploy na Vercel (verificar se projeto ainda existe; URL atual retorna 404)
- Blog posts derivados dos cases (fase 2 — os cases podem virar posts depois)
- Screenshots/hero images dos cases (proprietary — texto + diagramas Mermaid inline bastam)
- Publicar profile README novo no `JulianoBC/JulianoBC`

## 8. Riscos

- **`astro check` cache incremental** pode reportar erros fantasmas — rerodar antes de declarar regressão (gotcha catalogado).
- **i18n**: todo texto novo precisa de chave em `pt-BR.json` E `en.json`; `title/summary` dos cases são objetos `{pt,en}` no frontmatter — não usar string solta.
- **Co-autoria**: repo clonado fora do workspace pai; commits direto em `main` (padrão do repo é PR, mas repo é pessoal — commit direto aceitável, avisar usuário).
- **`test.mdx` e posts placeholder** no blog não são escopo — não remover.
