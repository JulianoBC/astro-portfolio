---
title: "Licenciamento Próprio e Distribuição Self-Update"
titleEn: "Self-Licensing & Self-Updating Distribution"
summary: "Stack completo de licenciamento e distribuição para ecossistema de software desktop — catálogos assinados, licenças offline, trials e rollback automático."
summaryEn: "Complete licensing and distribution stack for a desktop software ecosystem — signed catalogs, offline licenses, trials, and automatic rollback."
pubDate: "2026-11-29"
category: "licensing"
density: ["Ed25519 signatures", "offline license verification", "machine fingerprint", "atomic version swap", "fail-closed webhooks", "supply-chain integrity"]
proprietary: true
tags: ["Go", "Segurança", "Licenciamento", "Desktop", "Distribuição"]
---

## O problema

Distribuir software desktop pago sem loja de aplicativos, sem administração de TI no cliente e sem fornecedor de licenciamento significa construir a cadeia de confiança inteira: quem pode instalar o quê, se a licença é genuína, se o update não foi adulterado e o que acontece quando um update falha na máquina do cliente.

## O que foi construído

Dois sistemas cooperantes:

- **Autoridade de licenças** — emissão, ciclo de trial, check-ins e revogação baseados em criptografia assimétrica; licenças verificadas offline na máquina do cliente via fingerprint de hardware; confirmações de pagamento chegam por ingestão de webhook fail-closed.
- **Launcher de aplicações** — catálogo assinado, downloads verificados, swaps atômicos de versão com ativação health-checked e rollback automático, motor de tarefas agendadas, broker IPC entre host e apps, chaves privadas isoladas em repositório separado do estado distribuível.

## Densidade de engenharia

Isto é engenharia de supply-chain para produto próprio: verificação de assinatura ponta a ponta, swaps atômicos de filesystem, máquinas de estado crash-safe, contadores de auditoria monotônicos e um modelo de licenciamento que sobrevive a clientes sem conectividade. Os mesmos padrões sustentam updaters de IDE e canais de release de browsers.

## Resultados

- Clientes ativam, renovam e são revogados sem nenhum round-trip de servidor no momento do uso.
- Updates falhos se auto-curam em segundos; a versão anterior nunca é perdida.
- Estado de licenças totalmente auditável e versionável como arquivos simples.

## Trade-offs assumidos

Verificação offline troca imediatismo de revogação por operabilidade sem conectividade; material de chave vive em repositório separado, adicionando cerimônia operacional em troca de contenção de raio de explosão.

---

*Sistemas proprietários; arquitetura disponível sob NDA para equipes qualificadas.*
