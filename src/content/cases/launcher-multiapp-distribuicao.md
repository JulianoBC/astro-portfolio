---
title: "Launcher MultiApp: Distribuição Self-Update de Apps Desktop"
titleEn: "MultiApp Launcher: Self-Updating Desktop App Distribution"
summary: "Launcher Go que distribui e atualiza múltiplos apps desktop de uma vez — catálogo assinado Ed25519, swap atômico de versões, broker IPC, agendador de tarefas e painel web local."
summaryEn: "Go launcher that distributes and updates multiple desktop apps at once — Ed25519-signed catalog, atomic version swaps, IPC broker, task scheduler, and a local web panel."
pubDate: "2026-11-29"
category: "desktop-tooling"
density: ["Ed25519 signed catalog", "atomic version swap", "self-update rollback", "IPC broker", "resource_group reservation", "log rotation", "appsrc sandboxing", "fail-closed licensing"]
proprietary: false
tags: ["Go", "Desktop", "WebView2", "Self-Update", "Supply Chain", "Windows"]
---

## O problema

Manter um ecossistema de ferramentas desktop internas atualizadas é um problema de supply chain disfarçado de inconveniência: cada app precisa de instalador, versão, licença e canal de update próprios; um update corrompido no meio do swap deixa o app morto; e licenças não podem depender de rede — a máquina do usuário pode ficar offline por semanas.

## O que foi construído

Um launcher central que trata distribuição como infraestrutura:

- **Catálogo assinado Ed25519** — a lista de apps e versões é assinada offline; o launcher só aceita catálogo cuja assinatura verifica, fechando a porta para catálogo adulterado em trânsito ou em disco.
- **Swap atômico de versões** — update baixa para diretório de staging, valida, e só então troca o diretório ativo; falha no meio volta ao estado anterior sem intervenção.
- **Self-update desacoplado do app** — o launcher se atualiza independentemente dos apps que gerencia, com rollback automático se a versão nova não subir.
- **Licenças offline-first** — validação Ed25519 local com reserva atômica de `resource_group`; nenhuma checagem depende de conectividade.
- **Broker IPC** — apps conversam com o launcher por IPC local em vez de cada um implementar sua própria licença/update.
- **Agendador de tarefas + painel web local** — jobs e status expostos num painel servido pelo próprio binário, acessível por browser sem instalar nada.
- **appsrc sandboxing** — fontes de apps customizados validadas contra path traversal antes de qualquer escrita em disco.

## Densidade de engenharia

É engenharia de supply chain aplicada a software interno: assinatura de catálogo, atomicidade de filesystem, fail-closed em licenciamento, reserva de recurso com rollback e surface de ataque mínima (appsrc validado, zero CDN, UI 100% local).

## Resultados

- Updates de N apps com um único mecanismo — sem instalador por app.
- Update interrompido (queda de energia, antivírus) não deixa app quebrado: staging + swap atômico.
- Licença verificada offline em máquina sem internet, sem phoning home.

## Trade-offs assumidos

O catálogo assinado exige cerimônia de assinatura a cada release — escolhido deliberadamente: a fricção de release é o preço de nunca aceitar um binário não-autorado.

---

*Sistema interno em operação. O ecossistema de licenciamento relacionado está documentado no case [Self-Licensing & Self-Update](/en/cases/licensing-launcher).*
