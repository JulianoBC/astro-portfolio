---
title: "Congelando um laboratório de informática: UWF, relay mTLS e monitoramento sem keylogger"
titleEn: "Freezing a Computer Lab: UWF, mTLS Relay, and Keylogger-Free Monitoring"
description: "Como transformamos PCs Windows comuns em ambiente controlado de prova: Unified Write Filter, relay ECDSA P-256, projeção latest-wins e safety-watch LGPD-compliant."
descriptionEn: "How we turned ordinary Windows PCs into a controlled exam environment: Unified Write Filter, ECDSA P-256 relay, latest-wins projection, and LGPD-compliant safety-watch."
pubDate: "2026-11-29"
tags: ["Windows", "UWF", "mTLS", "Educação", "LGPD", "Segurança"]
---

# Congelando um laboratório de informática: UWF, relay mTLS e monitoramento sem keylogger

Escolas precisam de laboratórios que se comportem como prova de papel: sem internet para cola, sem software não autorizado, visibilidade do professor e zero risco à configuração normal do laboratório.

Ferramentas comerciais de lockdown são caras, invasivas (keyloggers) ou deixam a máquina quebrada depois. Este post documenta como construímos uma plataforma de supervisão que resolve os três problemas — **freeze reversível, rede filtrada e monitoramento ético**.

---

## 1. A decisão central: freeze por UWF, não por app

A maioria das soluções de lockdown tenta controlar **aplicações** — bloquear executáveis, monitorar processos. Nós fomos um nível abaixo: **o Windows inteiro vira read-only**.

```
┌─────────────────────────────────────┐
│   Unified Write Filter (UWF)        │
│   Disco inteiro → read-only         │
│   Exceções: overlays permitidos     │
│   Reversível por policy no fim      │
└─────────────────────────────────────┘
```

**Por que UWF e não app-level**:
- Aluno não desliga nem reinstala nada — o OS inteiro está congelado
- Configuração do laboratório **nunca é danificada** — reversível por policy
- Não precisa de imagem customizada — funciona no Windows padrão

O `classfrost-service` roda como SYSTEM (privilegiado para UWF), e o freeze é ativado/desativado por policy do professor — não por ação do aluno.

---

## 2. Lockdown de rede: só o que a prova precisa

Durante o modo prova, firewall policy restringe tráfego:

- **Liberado**: apenas portas 80/443 (páginas de prova autorizadas)
- **Bloqueado**: QUIC, DoT (DNS over TLS) e protocolos comuns de evasão por túnel
- **Reversível**: política desfeita ao fim da sessão — laboratório volta ao normal

Isso não é para impedir o aluno de pesquisar — é para garantir que a prova seja individual. A filtragem é por **canal**, não por conteúdo: sites de prova autorizados passam, túneis de evasão não.

---

## 3. mTLS ECDSA P-256: cada agente tem sua identidade

Cada estação do laboratório tem **certificado próprio**. O relay central só aceita sessões mutuamente autenticadas:

```
┌──────────┐     mTLS P-256      ┌──────────┐     mTLS P-256      ┌──────────┐
│ Agente 1 │◄──────────────────►│  Relay   │◄──────────────────►│ Agente 2 │
│ (cert A) │                    │  Central│                    │ (cert B) │
└──────────┘                    └──────────┘                    └──────────┘
                                     │
                                     ▼
                              ┌──────────┐
                              │ Console  │
                              │ Professor│
                              └──────────┘
```

- **ECDSA P-256**: curva moderna, assinatura compacta, verificação rápida
- **Certificado por dispositivo**: comprometimento de um agente não afeta os outros
- **Enrollment dedicado**: `classfrost-enroll` provisiona cada máquina na rede da escola

---

## 4. Projeção do professor: latest-frame-wins

A tela do instrutor é transmitida para todos os agentes com **semântica latest-frame-wins**:

- Frames JPEG 720p capturados na estação do professor
- Enviados via relay para cada agente
- `UpdateLayeredWindow` no agente — frame velho é **descartado**, só o mais recente renderiza

Isso é broadcast em tempo real com latência controlada: se a rede oscila, o agente mostra o frame mais fresco possível em vez de acumular atraso. Para projeção de aula, "atrasado mas sincronizado" é melhor que "sincronizado mas 10 segundos atrás".

---

## 5. Safety-watch: monitoramento sem keylogger

A peça mais importante — e a mais ética:

```
┌─────────────────────────────────────┐
│   Safety-watch (on-device)          │
│   - Janela ativa monitorada         │
│   - Digitação classificada local    │
│   - ALERT sem gravar teclas         │
│   - Zero persistência de conteúdo   │
└─────────────────────────────────────┘
```

**O que faz**: detecta padrões de conteúdo sensível (palavras-chave em PT-BR) **on-device** — na própria estação, sem enviar nada para o servidor.

**O que NÃO faz**: gravar teclas, persistir conteúdo digitado, ou enviar screenshots. O alerta é "houve padrão sensível na janela X" — não "o aluno digitou Y".

**Por que isso importa**: keylogger é vigilância ilegal em vários contextos (LGPD, leis trabalhistas, ética). Safety-watch é **segurança sem vigilância** — detecta o problema sem invadir a privacidade. É o diferencial que nenhuma ferramenta comercial oferece.

---

## 6. Wake-on-LAN: ligar máquina remotamente

Antes da aula, o professor precisa que as máquinas estejam ligadas. WoL resolve:

- **Magic packet**: 102 bytes UDP broadcast para porta 9
- **Descoberta de sub-redes**: o console descobre quais máquinas estão na LAN
- **Fleet control**: liga todas as estações com um clique

Sem isso, o professor chega 15 minutos antes para ligar 30 PCs manualmente.

---

## 7. Licenciamento dual: migração sem quebrar cliente

Duas gerações de licenciamento coexistem:

- **Novo**: Ed25519 opt-in via LicenserJBC — licença assinada, verificação offline
- **Legado**: HMAC por escola + SaaS `classfrost-license` — preservado para clientes existentes

A migração é opt-in: escola nova usa Ed25519, escola antiga continua em HMAC até decidir migrar. Nenhum cliente é forçado a trocar no meio do contrato.

---

## Resultados

- Modo prova ativa e reverte limpo por sessão; configuração do laboratório **nunca é danificada**
- Alertas de monitoramento sem keylogging — segurança sem vigilância ilegal
- Licenciamento por escola com verificação offline-capable
- Freeze por UWF = OS inteiro read-only, aluno não desliga nada

## Trade-off assumido

UWF é específico do Windows — port para Linux/macOS exigiria abordagem diferente (snapshot, container, etc.). Aceitamos porque o mercado educacional brasileiro é ~95% Windows; a abstração `uwf/` isola a dependência para migração futura.

---

## Referências

- Case `/cases/classroom-freeze` — versão pública sanitizada
- Skill `desktop-webview2-go` — o console do professor usa o mesmo padrão WebView2
- Sistema proprietário implantado em ambientes educacionais; detalhes sob NDA
