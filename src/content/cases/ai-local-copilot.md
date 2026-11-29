---
title: "IA Local Governada — Copilot de Mensageria sem Exposição em Nuvem"
titleEn: "Governed Local AI — Cloud-Free Messaging Copilot"
summary: "Assistente de mensageria que extrai compromissos e sugere follow-ups — 100% em inferência local, governado por trust tiers determinísticos."
summaryEn: "Messaging assistant that extracts commitments and suggests follow-ups — 100% local inference, governed by deterministic trust tiers."
pubDate: "2026-11-29"
category: "ai"
density: ["on-premise LLM", "trust tiers ALLOW/ASK/DENY", "episodic reflection", "anti-ban dispatch", "deterministic guardrails", "LGPD"]
repo: "https://github.com/JulianoBC/bouncer"
proprietary: false
tags: ["Go", "IA", "LLM Local", "LGPD", "Automação"]
---

## O problema

Times querem assistência de IA em conversas privadas, mas APIs de LLM em nuvem significam enviar mensagens sensíveis a terceiros — inaceitável sob LGPD e bom senso. Automação local ingênua tem a falha oposta: um agente que age em toda mensagem é um passivo, não um assistente.

## O que foi construído

Um stack de agente local-first:

- **Inferência on-premise** — LLM open-weight e speech-to-text rodando inteiramente em GPU/CPU local; dados de conversa nunca saem da máquina.
- **Trust tiers** — cada contato é classificado `ALLOW / ASK / DENY` antes da inferência: contatos negados nunca chegam ao modelo, ações ask produzem rascunhos para aprovação humana, allow executa.
- **Reflexão episódica** — o agente lembra os próprios erros por contato, suprime falsos positivos reincidentes e calibra tom a partir de edições do usuário.
- **Dispatch em ritmo humano** — janelas de envio, cooldowns e jitter imitam ritmo natural; sem fingerprints de automação.
- **Harness de governança determinístico** — auditores automatizados impõem invariantes de código (teto de modularidade, tipagem estrita, padrões de injeção) sobre todo output assistido por IA.

## Densidade de engenharia

O projeto trata "governar IA" como disciplina de engenharia, não problema de prompt: gates de política antes da inferência, memória episódica com loop de correção mensurável, e guardrails enforced em CI para que código gerado por agente atenda ao mesmo padrão do escrito por humano.

## Resultados

- Briefs diários de compromissos e rascunhos de follow-up com zero exposição de dados.
- Gates de aprovação humana em toda ação sensível por padrão.
- Falsos positivos repetidos mensuravelmente reduzidos ao longo do tempo.

## Trade-offs assumidos

Modelos locais são menos capazes que frontier models de nuvem — aceito deliberadamente em troca de soberania de dados; tuning de modelo pequeno e fallbacks heurísticos compensam onde necessário.

---

*Harness de governança de referência: [bouncer](https://github.com/JulianoBC/bouncer). Implementação do agente é proprietária.*
