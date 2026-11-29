---
title: "IA local governada: trust tiers, reflexão episódica e guardrails em código"
titleEn: "Governed Local AI: Trust Tiers, Episodic Reflection, and Code Guardrails"
description: "Como governamos um agente de IA em produção sem APIs de nuvem: LLM on-premise, ALLOW/ASK/DENY por contato, memória episódica e harness determinístico em CI."
descriptionEn: "How we govern a production AI agent without cloud APIs: on-premise LLM, per-contact ALLOW/ASK/DENY, episodic memory, and a deterministic CI harness."
pubDate: "2026-11-29"
tags: ["IA", "LLM Local", "Governança", "LGPD", "Agentes"]
---

# IA local governada: trust tiers, reflexão episódica e guardrails em código

Toda empresa quer assistência de IA em conversas internas — e toda empresa trava no mesmo lugar: **enviar mensagens sensíveis para uma API de LLM em nuvem é inaceitável** sob LGPD e bom senso.

A alternativa ingênua também falha: um agente local que age em toda mensagem é um passivo, não um assistente. Um falso positivo no contato errado é um problema sério.

Este post documenta como construímos um copilot de mensageria que roda **100% on-premise** e trata "governar IA" como **disciplina de engenharia**, não como problema de prompt.

---

## 1. A arquitetura: inferência local primeiro

```
[ Mensagem recebida ]
        │
        ▼
┌─────────────────────────────┐
│   Trust Tier por contato    │  ← ANTES do LLM
│   ALLOW / ASK / DENY        │
└─────────────┬───────────────┘
              │
     ┌────────┼────────┐
     ▼        ▼        ▼
  DENY→filtra  ASK→rascunho  ALLOW→executa
  (nunca chega  p/ humano    (auto)
   ao modelo)   aprovar
              │
              ▼
┌─────────────────────────────┐
│  Ollama local (open-weight) │  ← zero nuvem
│  + fallback heurístico      │
└─────────────────────────────┘
```

- **LLM open-weight** (Qwen) e **speech-to-text** (Whisper CPU) rodando inteiramente local — dados de conversa nunca saem da máquina
- **Trust tiers por contato**: `DENY` filtra antes da inferência (economia + segurança), `ASK` gera rascunho para aprovação humana, `ALLOW` executa
- **Debounce de 35s**: mensagem picada vira um contexto só antes de inferir

---

## 2. Trust tiers: a IA que pede permissão

O insight central: **classificação de confiança acontece ANTES da inferência**, não depois.

```go
// Fluxo real: o contato nunca chega ao modelo se DENY
func ProcessarMensagem(contato Contato, msg Mensagem) Resultado {
    switch contato.TrustTier {
    case DENY:
        return Resultado{Acao: "ignorar"} // economia + segurança
    case ASK:
        return GerarRascunho(msg)         // humano aprova
    case ALLOW:
        return ExecutarFluxo(msg)         // auto
    }
}
```

Isso resolve dois problemas de uma vez: **segurança** (contatos sensíveis nunca tocam o modelo) e **custo** (inferência local não é grátis — filtrar antes poupa GPU/CPU).

---

## 3. Reflexão episódica: o agente que erra menos com o tempo

Implementamos o padrão **Reflexion** — memória episódica que aprende com os próprios erros:

- **`ReflectOnDiscard`**: quando o usuário descarta um rascunho, o sistema registra o falso positivo e **bloqueia reincidência** para aquele contato — antes mesmo de chamar o LLM
- **`ReflectOnDraftEdit`**: quando o usuário edita um rascunho antes de enviar, o sistema **calibra o tom** para aquele contato
- **Janela deslizante**: os erros recentes são injetados no contexto do extractor — o modelo "lembra" o que errou ontem

Não é fine-tuning. É memória episódica estruturada — o agente fica mensuravelmente melhor sem tocar nos pesos do modelo.

---

## 4. Anti-ban: automação com ritmo humano

Um agente que responde em milissegundos e envia à meia-noite é um bot detectável. O dispatcher impõe:

- **Janela de envio** 09:00–19:00 (horário comercial)
- **Cooldown de 48h** por contato
- **Jitter** aleatório nos intervalos
- **"Composing"** antes de enviar (simula digitação)

Não é para enganar — é para não ser um estorvo. Automação que viola ritmo humano é banida pela plataforma ou ignorada pelo destinatário.

---

## 5. Guardrails determinísticos em código, não em prompt

A peça mais importante: **todo output assistido por IA passa por um harness de governança determinístico** — auditor automatizado que impõe invariantes de código:

```go
// auditor.go — regras que não dependem de "pedir nicely" ao modelo
const MaxFileLines = 400          // teto de modularidade
const MaxIdentifierLen = 50       // nomes ASCII curtos

// Bloqueia : any / as any em TypeScript
// Detecta concatenação insegura de SQL
// Valida padrões de injeção
```

A tese é direta: **"eu governo a IA, não o contrário"**. Guardrails em prompt são sugestões que o modelo pode ignorar. Guardrails em código são leis que o build quebra se violadas.

O harness é público em [bouncer](https://github.com/JulianoBC/bouncer) — auditor determinístico em Go com testes, arquitetura `raw/ → knowledge/ → governance/` (Living Wiki aplicada a código).

---

## 6. O segundo cérebro: memória que agentes mantêm

O sistema inclui um **second brain** em Markdown que o próprio agente usa:

- Índices por pergunta (skills, projetos, timeline, código, keywords, soluções)
- `raw/` → `brain-ingest` → notas atômicas em `knowledge/` com frontmatter YAML padronizado
- `solutions-catalog.md` = memória de bugs: cada erro custou horas uma vez; **nunca se paga duas vezes**

Isso é meta-habilidade: o agente não é só um produto, é um sistema que melhora a si mesmo documentando o que aprende.

---

## Resultados

- Briefs diários de compromissos e rascunhos de follow-up com **zero exposição de dados**
- Gates de aprovação humana em toda ação sensível **por padrão**
- Falsos positivos recorrentes **mensuravelmente reduzidos** ao longo do tempo

## Trade-off assumido

LLM local é menos capaz que frontier models de nuvem — aceito deliberadamente em troca de soberania de dados. Tuning de modelo pequeno e fallbacks heurísticos compensam onde necessário. Para o caso de uso (extração de compromissos, sugestão de follow-up), a diferença é imperceptível; para raciocínio complexo, ainda não substitui.

---

## Referências públicas

- **[bouncer](https://github.com/JulianoBC/bouncer)** — harness de governança determinístico (público)
- **Case `/cases/ai-local-copilot`** — versão pública sanitizada do agente
- Implementação do agente é proprietária
