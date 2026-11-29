---
title: "Orquestração de Pagamentos Multigateway: o que tutorial nenhum mostra"
titleEn: "Multigateway Payment Orchestration: What No Tutorial Shows You"
description: "Idempotência entre provedores, fallback só em falha transitória, dedup de webhook e soft-cancel — o rigor de sistemas distribuídos aplicado a dinheiro real."
descriptionEn: "Cross-provider idempotency, fallback only on transient failures, webhook dedup, and soft-cancel — distributed-systems rigor applied to real money."
pubDate: "2026-11-29"
tags: ["Pagamentos", "Fintech", "Idempotência", "Sistemas Distribuídos", "Backend"]
---

# Orquestração de Pagamentos Multigateway: o que tutorial nenhum mostra

Todo mundo já integrou **uma** gateway de pagamento. O tutorial termina ali: `POST /charge`, tratar o `200`, pronto. O problema é que tutorial nenhum te prepara para produção com **três adquirentes**, cobrança recorrente em escala e dinheiro real em jogo.

Este post documenta o que aprendemos operando um pipeline de cobrança recorrente para uma rede de 40+ unidades — onde erro de orquestração não é bug cosmético, é **erro financeiro**.

---

## 1. Os 6 modos de falha que tutorial não cobre

| # | Falha | Consequência se ignorada |
|---|-------|--------------------------|
| 1 | Gateway cai (503/timeout) no meio da cobrança | Venda perdida ou retry cego cobrando 2x |
| 2 | Recusa de negócio ≠ falha técnica | `51 Saldo Insuficiente` dispara fallback → taxa dupla + flag antifraude no cartão do cliente |
| 3 | Webhook duplicado/fora de ordem | Parcela liquidada duas vezes ou estornada depois de paga |
| 4 | DELETE físico em lançamento financeiro | Furo na trilha contábil, auditoria impossível |
| 5 | Ponto flutuante em dinheiro | `0.1 + 0.2 != 0.3`; centavo perdido em escala |
| 6 | Agendador executa antes da hora | Cobrança no dia errado → chargeback e reclamação em massa |

Cada um desses já aconteceu ou quase aconteceu em produção. Abaixo, como resolvemos cada um — e o trade-off consciente por trás de cada decisão.

---

## 2. Dinheiro em centavos inteiros: o bug de R$ 0,01 que vira processo

```csharp
// ❌ Nunca faça isso no caminho do dinheiro
decimal valor = 119.90m;
decimal taxa = valor * 0.029m; // float error acumula

// ✅ Sempre inteiros
long valorCentavos = 11990L; // "11990" = R$ 119,90
long taxaCentavos = (valorCentavos * 29) / 1000; // aritmética exata
```

Ponto flutuante (`float`/`double`) é proibido em qualquer valor monetário — a divergência de centavos em escala vira divergência de balanço no fim do mês. Trabalhamos com `long`/`bigint` de centavos do início ao fim, e a conversão para a unidade da adquirente acontece **uma única vez**, na borda da API.

---

## 3. Fallback inteligente: quando NÃO tentar de novo

Este é o insight central. A maioria das implementações de fallback trata toda falha igual: "deu erro → tenta a próxima gateway". Em pagamentos isso é **perigoso**:

```csharp
// ❌ Anti-padrão: retry cego em qualquer erro
if (resultado.IsError) await TentarProximaGateway(cobranca);

// ✅ Correto: distinguir transitório de negócio
if (resultado.IsTransientFailure) {
    // 5xx, timeout, falha de rede → fallback SEGURO
    // MESMA idempotency key → cliente não é cobrado 2x
    await TentarProximaGateway(cobranca, preservarIdempotencyKey: true);
} else if (resultado.IsBusinessDecline) {
    // 51 Saldo Insuficiente, 57 Transação não permitida → ABORTA
    // Fallback aqui = taxa dupla + flag antifraude no cartão
    await MarcarComoRecusada(cobranca);
}
```

**Regra de ouro**: fallback existe para indisponibilidade de infraestrutura, nunca para recusa do emissor. Uma recusa `51` na Braspag seria `51` na Iugu — e você ainda pagou duas taxas de processamento para descobrir isso.

---

## 4. Idempotência que atravessa fronteiras de provedor

A idempotency key não pode morrer na primeira gateway. Se a cobrança migra de Braspag para Iugu por falha transitória, **a mesma chave** precisa chegar ao provedor final — é ela que garante que, se a primeira tentativa na verdade passou (timeout após processamento), o cliente não é debitado duas vezes.

```csharp
// A chave é gerada UMA vez, no nascimento da cobrança,
// e propagada intacta através de qualquer fallback
var idempotencyKey = $"charge_{unidadeId}_{referencia}";

foreach (var gateway in gateways.OrderByPrioridade()) {
    var resultado = await gateway.Cobrar(cobranca, idempotencyKey);
    if (resultado.Success || resultado.IsBusinessDecline) break;
    // transitório → próxima gateway, MESMA chave
}
```

---

## 5. Webhook: dedup antes de qualquer efeito

Provedores reenviam webhooks. Sem deduplicação, uma parcela é liquidada duas vezes — ou pior, estornada depois de paga.

```sql
-- Dedup por provider event id ANTES de qualquer efeito
CREATE TABLE webhook_events (
    provider_event_id TEXT PRIMARY KEY,  -- dedup natural
    provider TEXT NOT NULL,
    payload JSONB NOT NULL,
    processed_at TIMESTAMP,
    status TEXT DEFAULT 'RECEIVED'
);
```

Evento duplicado → `INSERT` conflita na PK → no-op. Evento fora de ordem → máquina de estado decide se a transição é válida. Webhook com assinatura inválida ou ausente → **fail-closed**: rejeita, nunca processa evento não autenticado.

---

## 6. Soft-cancel: DELETE físico é proibido

Em lançamento financeiro, deletar é apagar evidência. Toda cancelamento é uma **transição de estado**, nunca uma remoção:

```
PROGRAMADO → EXECUTANDO → LIQUIDADO → CONCILIADO
     │            │            │
     └── CANCELADO (soft)      └── ESTORNADO (soft)
```

O registro cancelado permanece na tabela com `txAcao = 'CANCELADO'` e timestamp. Auditoria, reconciliação e chargeback disputes dependem dessa trilha imutável — e de nada mais.

---

## 7. O semáforo de agendamento

Cobrança recorrente tem duas datas que tutorial nenhum separa:

- `dtProgramacao` — quando **deve** rodar
- `dtExecucao` — quando **rodou**

O job só executa quando `NOW() >= dtProgramacao`. Sem isso, retries e reprocessamentos cobram no dia errado — e cobrança duplicada no cartão do cliente é chargeback + reclamação em massa + taxa de disputa.

---

## Resultados em produção

- **Zero cobranças duplicadas** atribuíveis à lógica de orquestração
- Queda de adquirente degrada para fallback automático em vez de receita perdida
- Trilha de auditoria completa sobrevivendo a cancelamentos, retries e replays de webhook

## Trade-off assumido (o que mais impressiona)

**Fallback é deliberadamente indisponível para recusas de negócio.** Poderíamos maximizar taxa de autorização tentando outra adquirente em todo erro — mas escolheríamos pagar duas taxas, gerar flag antifraude no cartão do pagador e ainda assim falhar (a recusa é do emissor, não da adquirente). Protegir a relação com o pagador vale mais que uma porcentagem de autorização.

---

## Referência pública

A implementação de referência (sanitizada, .NET 8, rodável com `dotnet run`) está em [tollgate](https://github.com/JulianoBC/tollgate) — strategy pattern sobre adquirentes mockadas, distinção transitório vs. recusa com códigos reais (`503`, `51`, `57`), idempotency-key propagada no fallback, webhook dedup e soft-cancel estrutural.

O sistema de produção é proprietário — este post cobre a arquitetura, não o código-fonte.
