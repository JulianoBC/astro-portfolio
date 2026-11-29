---
title: "Lockdown de Laboratório — Modo Prova para Salas de Informática"
titleEn: "Classroom Lockdown — Exam Mode for Computer Labs"
summary: "Sistema de supervisão que transforma PCs Windows comuns em ambiente controlado de prova — SO congelado, rede filtrada e reversível."
summaryEn: "Supervision system that turns ordinary Windows PCs into a controlled exam environment — frozen OS, filtered network, fully reversible."
pubDate: "2026-11-29"
category: "edtech"
density: ["OS write-filter freeze", "mTLS device identity", "real-time frame broadcast", "policy reversibility", "privacy-preserving monitoring", "WoL fleet control"]
proprietary: true
tags: ["Go", "Windows", "Educação", "mTLS", "UWF"]
---

## O problema

Escolas precisam de laboratórios que se comportem como prova de papel: sem internet para cola, sem software não autorizado, visibilidade do professor e zero risco à configuração normal do laboratório. Ferramentas comerciais de lockdown são caras, invasivas (keyloggers) ou deixam a máquina quebrada depois.

## O que foi construído

Uma plataforma de supervisão multi-componente:

- **Freeze em nível de SO** — o disco inteiro da estação vira read-only durante a sessão via write filtering unificado; reversível por policy, nada persiste.
- **Lockdown de rede** — política de firewall restringe tráfego a canais aprovados durante o modo prova; protocolos comuns de evasão por túnel são bloqueados.
- **Console do professor + projeção** — a tela do instrutor é transmitida para todos os agentes com semântica latest-frame-wins.
- **Malha autenticada por dispositivo** — cada agente possui certificado próprio; o relay só aceita sessões mutuamente autenticadas.
- **Monitoramento de segurança sem vigilância** — detecção on-device de padrões de conteúdo sensível emite alertas sem gravar teclas nem persistir conteúdo (alinhado a LGPD).
- **Controle de frota via Wake-on-LAN** — liga máquinas remotamente antes da aula.

## Densidade de engenharia

Isto é engenharia de gestão de endpoints: write filtering adjacente a kernel, identidade de dispositivo mTLS, distribuição de frames em tempo real, reversibilidade orientada a policy e monitoramento preservador de privacidade — capacidades típicas de produtos enterprise de endpoint, entregues como sistema licenciável por escola.

## Resultados

- Modo prova ativa e reverte limpo por sessão; configuração do laboratório nunca é danificada.
- Alertas de monitoramento sem keylogging — segurança sem vigilância ilegal.
- Licenciamento por escola com verificação offline-capable.

## Trade-offs assumidos

Integração profunda com SO significa sensibilidade a versões do Windows (mitigada por detecção de capacidade e degradação graciosa); a granularidade do freeze troca flexibilidade por resistência a adulteração.

---

*Sistema proprietário implantado em ambientes educacionais; detalhes sob NDA.*
