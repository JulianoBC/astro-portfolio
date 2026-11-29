---
title: "Licenciamento próprio e self-update assinado: a engenharia por trás"
titleEn: "Self-Licensing & Signed Self-Update: The Engineering Behind It"
description: "Como construímos do zero a cadeia de confiança de um ecossistema desktop: catálogo Ed25519, licenças offline, swap atômico de versões e rollback automático."
descriptionEn: "How we built a desktop ecosystem's trust chain from scratch: Ed25519 catalogs, offline licenses, atomic version swaps, and automatic rollback."
pubDate: "2026-11-29"
tags: ["Licenciamento", "Ed25519", "Supply Chain", "Desktop", "Segurança"]
---

# Licenciamento próprio e self-update assinado: a engenharia por trás

Distribuir software desktop pago sem loja de aplicativos, sem administração de TI no cliente e sem fornecedor de licenciamento significa **construir a cadeia de confiança inteira do zero**:

- Quem pode instalar o quê?
- A licença é genuína ou falsificada?
- O update que está sendo baixado foi adulterado em trânsito?
- O que acontece quando um update falha na máquina do cliente?

Quase ninguém fora de big-tech implementa o ciclo completo — e é a mesma engenharia que sustenta VS Code, Discord e browsers. Este post documenta como fizemos em **Go puro**, sem framework de distribuição.

---

## 1. A cadeia de confiança, elo por elo

```
[ Painel de licenças ] ──emite──> [ Licença assinada Ed25519 ]
        │                              │
        │                        verificação OFFLINE
        │                        na máquina do cliente
        ▼                              ▼
[ Catálogo assinado ] ──> [ Download verificado ] ──> [ Swap atômico ]
        │                                                   │
        └──────────── health check ──> ATIVA ou ROLLBACK ──┘
```

Cada elo tem uma falha catastrófica se implementado errado. Vamos um por um.

---

## 2. Licença offline-verificável com Ed25519

A licença é um **documento assinado**, não uma string mágica:

- Painel emite licença → assina com chave privada Ed25519
- App cliente verifica com chave pública embutida → **sem round-trip de servidor**
- Trial → assinatura → revogação, tudo auditável

A verificação offline é o diferencial: cliente em campo, indústria ou clínica com internet instável **ativa e renova sem conectividade**. Check-ins periódicos atualizam contadores monotônicos (`ProxCheckin`, `ProxAuditoria`) — expiração é detectada localmente, revogação chega na próxima sincronização.

**Detalhe crítico**: a chave privada vive em **repositório separado** do estado distribuível (`private-keys.json`, permissão `0600`, nunca commitado junto). A chave não viaja com o estado — se o repositório do launcher vazar, as licenças não podem ser forjadas.

---

## 3. Catálogo assinado: integridade do que você baixa

O catálogo de apps disponíveis é assinado com Ed25519. Antes de qualquer instalação, o launcher verifica a assinatura — um catálogo adulterado é rejeitado antes de tocar o disco.

```go
// Fluxo real: verificar ANTES de instalar
catalog, err := catalogClient.Fetch()        // baixa catálogo assinado
if err := catalog.Verify(publicKeyPath); err != nil {
    return err // assinatura inválida → aborta, nada instalado
}
```

**Bug real que só isso pega**: tínhamos `publicKeyPath` configurável por instalação, validado na config mas **ignorado no código** — o refresh do catálogo fixava a chave embarcada. Uma instalação com chave própria nunca verificava nada. Fix: `catalog.NewClient` + `LoadPublicKey` explícito. Lição: parâmetro configurável que não é usado é pior que não existir — parece segurança, é teatro.

---

## 4. Swap atômico de versões: deploy sem downtime em app local

O padrão de atualização que sustenta VS Code e browsers, implementado do zero:

```
versions/
  ├── v1.2.3/   ← versão ativa
  ├── v1.2.4/   ← baixando/baixada (inativa)
  └── v1.2.5/   ← em verificação
```

1. Download vai para pasta própria `versions/vX.Y.Z/` — reserva atômica de `resource_group` para downloads concorrentes não corromperem o disco
2. **Health check** na nova versão antes de ativar
3. Só então o ponteiro de versão ativa muda — atomicidade no nível de filesystem
4. Falha em qualquer etapa → versão anterior **intacta**, rollback automático

O usuário nunca vê uma versão quebrada. Equipe não-técnica nunca precisa reinicializar nada.

---

## 5. Webhook fail-closed: pagamento → licença sem confiança cega

Confirmação de pagamento chega por webhook (Mercado Pago). A regra é **fail-closed**:

- Assinatura inválida ou ausente → **rejeita**, nunca processa
- Pagamento confirmado → emite licença assinada
- Evento duplicado → dedup por provider event id

Nunca processar evento não autenticado não é paranoia — é a diferença entre "licença emitida porque pagou" e "licença emitida porque alguém forjou um POST".

---

## 6. Os 5 bugs que só E2E pegou (não unit test)

Este é o aprendizado mais valioso do projeto inteiro:

| Bug | Causa raiz | Lição universal |
|-----|-----------|-----------------|
| Todo run async do scheduler morria instantâneo com `canceled` | `runCtx` derivava de `r.Context()` — Go cancela ctx HTTP quando o handler retorna | **Nunca derivar contexto de processo de request HTTP** |
| Catálogo assinado nunca verificava | `publicKeyPath` validado mas ignorado | Parâmetro configurável não usado = segurança de teatro |
| Duas triggers paralelas no mesmo `resource_group` | Reserva checada e marcada em locks diferentes | Reserva atômica num único lock |
| Logs rotativos colidiam no mesmo tick do Windows | Nome por timestamp | Sufixo monotônico `atomic.Uint64` + prune compensando skip |
| `ProxCheckin` emitia id 0 no primeiro check-in | Contadores não inicializados na construção | Inicializar na construção + fallback `max(id)+1` no load |

Nenhum desses apareceria em unit test. Todos apareceram em E2E real — que é por isso que mantemos `qa/RUNBOOK-E2E.md` como parte do repo, não como documento morto.

---

## Resultados

- Clientes ativam, renovam e são revogados **sem nenhum round-trip de servidor** no momento do uso
- Updates falhos se auto-curam em segundos; versão anterior nunca é perdida
- Estado de licenças totalmente auditável e versionável como arquivos simples

## Trade-off assumido

Verificação offline troca imediatismo de revogação por operabilidade sem conectividade — um cliente revogado continua funcionando até o próximo check-in. Aceitamos isso porque o cenário de uso (campo, indústria, clínica) tem internet pior que a do cliente revogado.

---

## Referências públicas

- **Case `/cases/licensing-launcher`** — versão pública sanitizada desta arquitetura
- **[airgap-clinic](https://github.com/JulianoBC/airgap-clinic)** — case study de distribuição auto-curável em healthtech
- O launcher de licenças é sistema proprietário — arquitetura disponível sob NDA para equipes qualificadas
