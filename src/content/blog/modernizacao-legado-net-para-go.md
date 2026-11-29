---
title: "Modernização de legado sem parar a operação: port .NET→Go e split de monólito"
titleEn: "Legacy Modernization Without Downtime: .NET→Go Port & Monolith Split"
description: "Duas modernizações em produção: port big-bang .NET → Go com mapa de equivalência provando ~80% de reuso, e metodologia de split de módulos de mil linhas em TypeScript."
descriptionEn: "Two production modernizations: a big-bang .NET → Go port with an equivalence map proving ~80% reuse, and a methodology for splitting thousand-line TypeScript modules."
pubDate: "2026-11-29"
tags: ["Legado", "Migração", "Go", "TypeScript", "Refatoração"]
---

# Modernização de legado sem parar a operação: port .NET→Go e split de monólito

Sistemas legados acumulam dois tipos de dívida que ninguém resolve de uma vez:

1. **Stacks desatualizadas** — caras de contratar, difíceis de estender, runtime que ninguém quer manter
2. **Arquivos monolíticos** — módulos de 1.000+ linhas onde qualquer edição arrisca regressão silenciosa

Este post documenta duas modernizações que fizemos **em produção, sem downtime**, e a metodologia que tornou ambas seguras o suficiente para um ERP crítico.

---

## Contexto 1: Port .NET → Go (big-bang, fidelidade primeiro)

Uma aplicação .NET Framework crítica precisava de runtime moderno. A decisão foi **big-bang controlado**: mapear módulo a módulo, provar equivalência comportamental, portar com fidelidade — melhorias entram **durante** o port, não depois.

### A tabela de equivalência: o mapa antes do código

```
| .NET (origem)              | Go (destino)              | Status          |
|----------------------------|---------------------------|-----------------|
| Models/*                   | internal/domain/          | total           |
| ScoringService             | internal/scoring/         | total (teto 9.8)|
| SlottingService            | internal/slotting/        | total           |
| MessageTemplateEngine      | internal/notify/          | total + disclaimer|
| HeartbeatService           | internal/heartbeat/       | total           |
| SchedulingService          | internal/dispatch/        | total           |
| ScraperScheduler           | internal/scan/            | total           |
| AppDbContext               | internal/store/ + schema  | melhorado       |
| Program.cs (1165 linhas)   | internal/web/             | total           |
```

Cada linha prova que o comportamento foi **verificado**, não assumido. Fórmulas de scoring, janelas de agendamento, templates de notificação e semânticas de dispatch foram carregados verbatim onde a correção exigia.

### O que a migração melhorou de brinde

- Coluna `score` persistida + índice → ranking via `ORDER BY` em vez de carregar catálogo em RAM
- `501 honesto` para endpoint não portado — **nunca fingir sucesso**
- Segredos em env vars, nunca em arquivo versionado
- WAL + busy_timeout no SQLite herdado do .NET anterior

---

## Contexto 2: Contrato JSON que nunca pode mudar

O backend .NET Framework MVC maduro segue o padrão canônico:

```
Controller → Service → Repository
```

- Zero query em Controller
- Sem lazy loading — `Include`/paginação/`Select` explícitos
- Dapper com queries nativas e transações no caminho quente
- Exception filter padrão (`StatusCode`/`Message`/`ErrorCode`)

**A restrição crítica**: o contrato JSON com o frontend legado **não pode mudar** — views cshtml + JS consomem chaves fixas. Qualquer rename de campo quebra a UI silenciosamente. Contrato primeiro, refatoração depois.

---

## Contexto 3: Split de monólitos TypeScript

Metodologia validada em produção para módulos >500 linhas:

### A regra e a ordem segura

1. **Extrair helpers duplicados PRIMEIRO** — `drop-reschedule` existia 4x, `healPacienteTimestamps` 2x. Dead code duplicado é onde bugs se escondem.
2. **Callbacks substituem imports circulares** — extrair função que cria dependência circular exige callback, não import.
3. **Extração verbatim por ranges de linha** — não reescrever, mover. Comportamento preservado por construção.
4. **Barrel exports** preservam a API pública — quem importa não muda.
5. **Teste ANTES do split** quando a função é closure não testada — o split não é o lugar para descobrir bug.

### Verificação em camadas

```
arquivo isolado → suite focada → suite completa
```

### Resultados reais

| Arquivo | Antes | Depois |
|---------|-------|--------|
| `schedule/views.ts` | 1.222 linhas | 5 módulos focados |
| `patients/index.ts` | 852 linhas | 5 módulos |
| `diagnostic.ts` | 656 linhas | 2 módulos |
| `sync/engine.ts` | 650 linhas | 5 módulos |

**Zero mudança comportamental** em todos.

---

## Bugs/gotchas de legado que custaram caro

- **Duas implementações de "extrair ID de paciente" coexistiam** — a caseira era mais burra (casava `p_` dentro de `webp_`/`photo_`). Dead code gera teste que documenta comportamento errado. Lição: grep de callers antes de testar função não exportada.
- **tsc sem `noUnusedLocals` não falha em import morto** — usamos `astro check` ts(6133) como varredura manual de dead imports.
- **92 paths com espaço/acento** violam convenção de filename — não criar novos assim.

---

## O que a migração provou

- **"Modernizamos o legado sem parar a operação"** — a frase que todo CTO quer ouvir, e a única que importa
- Reuso mapeado = estimativa honesta (não é reescrita, é port com fidelidade)
- Contrato JSON estável = frontend legado continua funcionando durante a troca do backend
- TS refactor = codebase de 10 anos voltando a ser navegável sem big-bang rewrite

## Trade-off assumido

Port big-bang concentra risco numa janela — mitigado pelo mapa de equivalência e paridade de testes. Extração mecânica preserva comportamento mas não redesenha internals falhos — sequência deliberada, não descuido.

---

## Referências

- Case `/cases/legacy-modernization` — versão pública sanitizada
- Metodologia de split é reutilizável e foi aplicada em todo o codebase
