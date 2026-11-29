---
title: "Orquestração de Cobrança Recorrente Multigateway"
titleEn: "Multigateway Recurring Billing Orchestration"
summary: "Pipeline de pagamentos para rede de franquias com cobrança recorrente em múltiplas adquirentes — sem dupla cobrança e sem venda perdida por instabilidade."
summaryEn: "Payment pipeline for a franchise network with recurring billing across multiple acquirers — no double charges, no lost sales from provider instability."
pubDate: "2026-11-29"
category: "payments"
density: ["integer-cents money model", "idempotency keys", "webhook dedup", "smart fallback", "soft-cancel auditing", "schedule semaphore"]
repo: "https://github.com/JulianoBC/tollgate"
proprietary: false
tags: ["C#", ".NET", "Pagamentos", "Fintech", "ERP"]
---

## O problema

Cobrança recorrente em escala de franquias esbarra em modos de falha que tutorial nenhum mostra: adquirente fora do ar no meio da cobrança, recusas de negócio que não podem disparar retry em outra adquirente (taxa dupla + flag antifraude), webhooks duplicados liquidando parcelas duas vezes, e exigência de auditoria que proíbe DELETE físico em registros financeiros.

## O que foi construído

Um pipeline de cobrança resiliente com invariantes financeiras estritas:

- **Modelo monetário em centavos inteiros** — nenhum ponto flutuante perto de um valor.
- **Fallback multigateway inteligente** — retries migram para adquirente secundária **somente** em falhas transitórias de infraestrutura, preservando a mesma chave de idempotência ponta a ponta; recusas de negócio abortam imediatamente.
- **Ingestão idempotente de webhooks** — eventos duplicados do provedor são deduplicados antes de qualquer efeito de liquidação.
- **Soft cancel auditável** — cobranças agendadas transitam de estado, nunca deletam; trilha de reconciliação e auditoria permanece intacta.
- **Semáforo de agendamento** — cobranças executam apenas após a janela programada, isoladas por unidade de negócio.

## Densidade de engenharia

A orquestração de pagamentos é tratada como problema de sistemas distribuídos: chaves de idempotência propagadas através de fronteiras de provedores, deduplicação de webhook, máquinas de estado transacionais e credenciais fail-closed — o mesmo rigor de infraestrutura de pagamentos, dimensionado para um ERP vertical.

## Resultados

- Zero cobranças em duplicidade atribuíveis à lógica de orquestração em produção.
- Quedas de adquirente degradam para fallback automático em vez de receita perdida.
- Trilha de auditoria completa sobrevivendo a cancelamentos, retries e replays de webhook.

## Trade-offs assumidos

O fallback é deliberadamente indisponível para recusas de negócio — escolha consciente de proteger a reputação do cartão do pagador e as taxas do merchant em vez de maximizar taxa de autorização.

---

*Implementação de referência pública (sanitizada): [tollgate](https://github.com/JulianoBC/tollgate). O sistema de produção é proprietário.*
