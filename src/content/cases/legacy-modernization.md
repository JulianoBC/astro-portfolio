---
title: "Modernização de Legado — Port .NET→Go e Refactor de Monólito TS"
titleEn: "Legacy Modernization — .NET→Go Port & TS Monolith Refactor"
summary: "Duas modernizações em produção sem parar a operação: port .NET → Go com ~80% de reuso verificado e split seguro de módulos de mil linhas."
summaryEn: "Two production modernizations without downtime: a .NET → Go port with ~80% verified reuse and a safe split of thousand-line modules."
pubDate: "2026-11-29"
category: "legacy"
density: ["fidelity-first migration", "equivalence mapping", "barrel exports", "layered verification", "contract preservation"]
proprietary: true
tags: ["Go", "C#", "TypeScript", "Refatoração", "Migração"]
---

## O problema

Sistemas legados acumulam dois tipos de dívida: stacks desatualizadas caras de contratar e estender, e arquivos monolíticos que tornam cada mudança arriscada. Ambos eram reais: uma aplicação .NET Framework crítica precisando de runtime moderno, e módulos frontend que passaram de 1.000 linhas onde qualquer edição arriscava regressão.

## O que foi feito

**Port .NET → Go (big-bang, fidelidade primeiro):**

- Mapeamento módulo a módulo com tabela de reuso provando equivalência comportamental — fórmulas de scoring, janelas de agendamento, templates de notificação e semânticas de dispatch carregados verbatim onde a correção exigia.
- Melhorias entraram durante o port, não depois: scores de ranking persistidos, `501` honesto para endpoints não portados, segredos movidos para configuração de ambiente.

**Decomposição segura de TypeScript:**

- Metodologia repetível para split de módulos >500 linhas: extrair helpers duplicados primeiro, preservar API pública via barrel exports, verificar em camadas (arquivo → suite focada → suite completa).
- Resultados reais: módulo de agendamento de 1.222 linhas virou 5 módulos focados; módulo de pacientes de 852 virou 5; módulo de diagnóstico de 656 virou 2 — com zero mudança comportamental.

## Densidade de engenharia

O trabalho demonstra migração como disciplina: mapeamento de equivalência antes do código, preservação de contrato através de fronteiras de linguagem, e refatoração como processo verificável — não arte.

## Resultados

- Runtime moderno adotado sem downtime operacional nem drift comportamental.
- Navegabilidade do codebase restaurada; risco de mudança mensuravelmente reduzido.
- Metodologia de split reutilizável aplicada em todo o codebase.

## Trade-offs assumidos

Port big-bang concentra risco numa janela (mitigado pelo mapa de reuso e paridade de testes); extração mecânica preserva comportamento mas não redesenha internals falhos — sequência deliberada, não descuido.

---

*Detalhes do port e metodologia de refactor disponíveis para entrevistas técnicas.*
