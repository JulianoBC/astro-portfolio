---
title: "Pipeline de Conteúdo Resiliente: Do Scraper ao Dispatch"
titleEn: "Resilient Content Pipeline: From Scraper to Dispatch"
summary: "Sistema de automação de conteúdo que varre fontes protegidas por anti-bot, pontua deterministicamente, agenda em janelas de pico e despacha sem perder um post — com dead-letter, retry e deduplicação."
summaryEn: "Content automation system that scans anti-bot-protected sources, scores deterministically, schedules into peak windows, and dispatches without losing a post — with dead-letter, retry, and dedup."
pubDate: "2026-11-29"
category: "data-pipeline"
density: ["anti-bot reverse engineering", "deterministic scoring", "peak-window slotting", "atomic queue claim", "dead-letter + retry", "provider message id", "heartbeat ops", "WAL + busy_timeout"]
proprietary: true
tags: ["Go", "SQLite", "n8n", "Scraping", "Automação", "Filas", "SRE"]
---

## O problema

Automação de conteúdo em produção falha de jeitos que não aparecem em tutorial: fontes que negam a API pública e só cedem por engenharia reversa legítima (sessão logada farejada, UUID de guest em cookie + header), fila que perde itens quando o worker morre no meio, provedor de mensagens que volta do ar e gera rajada de retries, e post ruim tentando despachar para sempre.

## O que foi construído

Um pipeline completo de scan → score → slotting → dispatch:

- **Scanners plugáveis com engenharia reversa** — onde a API pública responde 403, a sessão autenticada é reproduzida; onde exige guest, um `visitor_id` próprio é mantido em cookie + header customizado, revertido do bundle de auth do frontend.
- **Scoring determinístico** — fórmula com teto real documentado, score persistido em coluna indexada (nada de re-ranquear catálogo inteiro em RAM a cada request).
- **Slotting em janelas de pico** — almoço/fim de tarde/noite, intervalo mínimo entre posts do mesmo grupo; grupo que estourou a cota do dia **reagenda** no próximo slot em vez de descartar.
- **Dispatcher resiliente** — claim atômico de fila (`UPDATE ... WHERE pendente`), re-check de status antes de enviar, `ProviderMessageId` persistido no mesmo save, `MaxSendsPerCycle` anti-rajada, `Attempts` + estado `Expirado` como dead-letter, retry em +15min.
- **Heartbeat diário** — resumo no Telegram com contadores e tamanho do banco: o pipeline se reporta sozinho.
- **Monetização como invariante** — "falha alto": post sem tag de monetização não sai; link sintético/local é reparado para link real antes do dispatch, com allowlist de hosts no redirect próprio.

## Densidade de engenharia

É a mesma disciplina de sistemas transacionais aplicada a um pipeline de receita: idempotência ponta a ponta, deduplicação, dead-letter visível, slots determinísticos e observabilidade por heartbeat — a diferença é que aqui a "transação" é uma mensagem que não pode se perder nem se duplicar.

## Resultados

- Zero posts perdidos por crash de worker — claim atômico garante exactly-once na prática.
- Provedor instável degrada para retry espaçado em vez de tempestade de reenvios.
- Conteúdo ruim morre em dead-letter auditável em vez de loop infinito.

## Trade-offs assumidos

O slotting sacrifica latência por engajamento — posts esperam a janela certa em vez de sair imediatamente. Escolha deliberada: alcance vale mais que velocidade.

---

*Sistema proprietário de operação interna — detalhes de nicho e fontes omitidos sob NDA.*
