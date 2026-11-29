---
title: "Plataforma Clínica Offline-First"
titleEn: "Offline-First Clinic Platform"
summary: "Sistema de gestão clínica que opera a 100% durante quedas de internet e reconcilia tudo automaticamente quando a conexão volta."
summaryEn: "Clinical management system that runs at 100% during internet outages and reconciles everything automatically when connectivity returns."
pubDate: "2026-11-29"
category: "offline-first"
density: ["edge runtime", "transactional outbox", "LWW", "tombstone anti-resurrection", "dead-letter queue", "self-healing updates", "LGPD data residency"]
repo: "https://github.com/JulianoBC/driftbox"
proprietary: false
tags: ["Go", "SQLite", "Arquitetura", "Sistemas Distribuídos"]
---

## O problema

Estações de trabalho de clínicas dependem de banda comercial instável. Quando o provedor cai no meio de uma consulta, sistemas 100% cloud param: sem prontuário, sem agenda, sem caixa. Modos offline de navegador foram avaliados e rejeitados — não garantem persistência de prontuários que são documento legal.

## O que foi construído

Uma arquitetura local-first onde cada estação roda um plano de dados autônomo e a nuvem atua apenas como alvo de reconciliação:

- **Runtime local + store ACID embarcado** — fluxos clínicos completos com latência de software local, zero dependência de nuvem.
- **Replicação determinística** — outbox transacional com claim atômico de lotes, exponential backoff, isolamento de eventos envenenados em dead-letter, reconciliação last-write-wins e proteção tombstone para que registros deletados nunca ressuscitem.
- **Distribuição auto-curável** — updates verificados com ativação health-gated e rollback automático; equipe não técnica nunca vê uma versão falha.
- **Compliance por desenho** — dado sensível fica on-premise; residência de dados consciente de LGPD; trilha de auditoria imutável.

## Densidade de engenharia

O sistema concentra técnicas típicas de produtos de infraestrutura aplicadas a um SaaS vertical: edge computing, resolução de conflito adjacente a CRDT, mensageria transacional, pipelines de release assinados e gestão de frota zero-touch — tudo dentro de uma única unidade implantável com menos de 20 MB de memória.

## Resultados

- 100% de continuidade operacional durante quedas de ISP em todas as unidades implantadas.
- Zero divergência silenciosa de dados entre edge e cloud.
- Zero estações "brickadas" por updates falhos.

## Trade-offs assumidos

Dependência de disciplina de relógio na resolução de conflito (mitigada por normalização UTC), crescimento de storage por tombstones (mitigado por arquivamento por janela de retenção) e o custo operacional de distribuir um agente nativo para cada estação.

---

*Implementação de referência pública do núcleo de replicação: [driftbox](https://github.com/JulianoBC/driftbox). Case arquitetural: [airgap-clinic](https://github.com/JulianoBC/airgap-clinic). Detalhes de implementação são proprietários e intencionalmente omitidos.*
