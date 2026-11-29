---
title: "Pipelines de automação em produção: scraping anti-bot, n8n self-hosted e dispatch resiliente"
titleEn: "Production Automation Pipelines: Anti-Bot Scraping, Self-Hosted n8n, and Resilient Dispatch"
description: "Do scraper ao dispatch: claim atômico de fila, dead-letter, slotting por janela de pico, n8n com worker/queue e os bugs que tutorial nenhum mostra."
descriptionEn: "From scraper to dispatch: atomic queue claiming, dead-letter, peak-window slotting, n8n with worker/queue, and the bugs no tutorial shows."
pubDate: "2026-11-29"
tags: ["Automação", "Scraping", "n8n", "Filas", "Backend"]
---

# Pipelines de automação em produção: scraping anti-bot, n8n self-hosted e dispatch resiliente

Automação de pipeline parece simples no tutorial: `scrape → process → send`. Em produção com volume real, cada etapa esconde um modo de falha que ninguém documenta. Este post cobre o pipeline completo que construímos — do scraping à entrega — e os bugs que só aparecem quando o volume é real.

---

## 1. O pipeline completo

```
[ Scraper ] ──claim atômico──> [ Scoring ] ──> [ Slotting ] ──> [ Dispatcher ]
     │                          │               │                │
     │                     fórmula c/ teto   janelas de        claim atômico
     │                     real 9.8          pico              + dead-letter
     │                                                        + anti-dupe
     ▼                                                        ▼
[ Fonte anti-bot ]                                    [ Provedor de mensagens ]
```

Cada seta é uma fronteira de falha. Vamos uma por uma.

---

## 2. Claim atômico de fila: o dispatcher que não duplica

O dispatcher de mensagens usa **claim atômico** — `UPDATE ... WHERE status = 'Pendente'` — para que dois workers nunca peguem o mesmo item:

```sql
UPDATE dispatch_queue
SET status = 'PROCESSING', attempts = attempts + 1
WHERE id = (
    SELECT id FROM dispatch_queue
    WHERE status = 'PENDING' AND expires_at > NOW()
    ORDER BY priority DESC, created_at ASC
    LIMIT 1
)
RETURNING *;
```

**Anti-duplicação C5**: re-check de status antes de enviar — se o item já foi processado por outro worker, aborta. `ProviderMessageId` é salvo **na mesma transação** do envio — se o processo morre depois do envio mas antes do commit, o item volta para `PENDING` e é reenviado com dedup no provedor.

---

## 3. Dead-letter e retry com expiração

Nem todo item é processável. O pipeline tem três estados terminais:

- **`Attempts`**: contador de tentativas — após N falhas, para de tentar
- **`Expirado`**: item que passou do prazo de validade — vai para dead-letter
- **`MaxSendsPerCycle`**: anti-rajada — se o provedor caiu e voltou, não dispara 500 mensagens de uma vez

```go
const MaxAttempts = 5
const MaxSendsPerCycle = 50 // anti-burst após provedor fora do ar
```

Post ruim tentando para sempre é pior que post não enviado — dead-letter isola o problema sem travar a fila.

---

## 4. Slotting por janela de pico: horário importa mais que conteúdo

O agendador não distribui posts uniformemente — usa **janelas de pico** baseadas em audiência:

| Janela | Horário |
|--------|---------|
| Almoço | 12:00–13:00 |
| Fim de Tarde | 17:00–18:00 |
| Noite | 20:00–21:00 |

Regras:
- **Intervalo mínimo 30min** entre posts no mesmo grupo
- Grupo que estourou cota do dia **reagenda** para o próximo slot em vez de perder
- `dtProgramacao` vs `dtExecucao` — execução só quando `NOW() >= dtProgramacao`

Isso é a diferença entre "post publicado" e "post visto" — engajamento é função de timing tanto quanto de conteúdo.

---

## 5. Scoring determinístico com teto real

A fórmula de scoring tem **teto 9.8, não 10** — e isso existia igual nos dois lados do port .NET→Go (bug de expectativa de teste documentado). Score persistido em coluna + índice — ranking via `ORDER BY` em vez de carregar catálogo em RAM.

```sql
-- Antes: carregar tudo e ordenar em memória
SELECT * FROM posts ORDER BY score DESC;

-- Depois: índice composto, só o necessário
CREATE INDEX idx_posts_score ON posts (score DESC, published_at DESC);
SELECT id, title, score FROM posts WHERE score > 5 ORDER BY score DESC LIMIT 50;
```

---

## 6. n8n self-hosted em produção: o que quebra de verdade

n8n é poderoso mas os nodes nativos são instáveis em produção. O que aprendemos:

### O que funciona
- **Docker Compose**: n8n + Postgres + Redis
- **Queue/worker pattern**: `splitInBatches` v2 para lotes grandes
- **Credenciais via `.env`**: `{{$env.TRELLO_KEY}}` — nunca hardcoded
- **Download de anexos** via header `Authorization: OAuth`

### O que quebra
- **Nodes nativos instáveis** → HTTP Request node no lugar (mais confiável)
- **Credencial errada falha silencioso**: `postgres` (não `postgresDb`) — nome errado = workflow "funciona" mas não faz nada
- **RAG sobre cards resolvidos**: busca em histórico do Trello funciona melhor que embeddings para esse caso

---

## 7. Scraping anti-bot: quando a API pública nega

Fontes que negam API pública exigem engenharia reversa legítima:

- **`guest-uuid`**: sessão temporária para endpoints que exigem "login"
- **Sessão farejada**: headers e cookies que o anti-bot espera
- **Rate limiting respeitoso**: delays humanos, não burst

Isso não é para burlar — é para acessar dados que a plataforma disponibiliza mas não documenta. O ético está em não sobrecarregar o servidor e respeitar robots.txt.

---

## 8. Monetização obrigatória: "falha alto"

Regra de negócio que virou arquitetura: **post sem tag de afiliado não sai**. Se o link não tem monetização, o pipeline falha explicitamente — melhor falhar alto do que publicar de graça sem perceber.

```go
// Link repair: troca localhost/sintético por link real antes de enviar
if !ehLinkReal(link) {
    return fmt.Errorf("post sem monetização: %s", postID)
}
```

---

## Bugs/gotchas catalogados

- **SQLite trava com 2 processos** → WAL + `busy_timeout=5000` + pool pequeno
- **Provedor fora do ar gera rajada na volta** → `MaxSendsPerCycle`
- **`go mod tidy` poda dependência antes do import existir** → `go get` depois do import
- **Console PowerShell corrompe UTF-8** → validar em bytes (`E2-80-94`), não no olho
- **`.ps1` sempre UTF-8 COM BOM** (PS 5.1)

---

## Resultados

- Pipeline de receita confiável: nenhum post perdido, nenhuma cobrança duplicada
- Scraping que sobrevive a anti-bot em fontes que API pública nega
- n8n em produção sem susto: fila, retry, credencial certa
- Dispatch com slotting = engajamento otimizado por janela de audiência

## Trade-off assumido

Scraping anti-bot é uma corrida armamentista — o que funciona hoje pode quebrar amanhã quando a plataforma muda. Aceitamos porque o valor do dado justifica a manutenção contínua; o pipeline é modular o suficiente para trocar o scraper sem tocar o resto.

---

## Referências

- Post `/blog/orquestracao-pagamentos-multigateway` — mesmo padrão de idempotência aplicado a pagamentos
- Post `/blog/arquitetura-offline-first-sqlite-outbox` — outbox transacional (mesma raiz do claim atômico)
