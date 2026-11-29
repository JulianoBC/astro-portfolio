---
title: "Governed Local AI: Trust Tiers, Episodic Reflection, and Code Guardrails"
description: "How we govern a production AI agent without cloud APIs: on-premise LLM, per-contact ALLOW/ASK/DENY, episodic memory, and a deterministic CI harness."
pubDate: "2026-11-29"
tags: ["AI", "Local LLM", "Governance", "LGPD", "Agents"]
---

# Governed Local AI: Trust Tiers, Episodic Reflection, and Code Guardrails

Every company wants AI assistance on internal conversations — and every company hits the same wall: **sending sensitive messages to a cloud LLM API is unacceptable** under LGPD and common sense.

The naive alternative fails too: a local agent that acts on every message is a liability, not an assistant. One false positive to the wrong contact is a serious problem.

This post documents how we built a messaging copilot that runs **100% on-premise** and treats "governing AI" as an **engineering discipline**, not a prompting problem.

---

## 1. The architecture: local inference first

```
[ Message received ]
        │
        ▼
┌─────────────────────────────┐
│   Trust Tier per contact    │  ← BEFORE the LLM
│   ALLOW / ASK / DENY        │
└─────────────┬───────────────┘
              │
     ┌────────┼────────┐
     ▼        ▼        ▼
  DENY→filter  ASK→draft   ALLOW→execute
  (never reaches for human   (auto)
   the model)   approval
              │
              ▼
┌─────────────────────────────┐
│  Local Ollama (open-weight) │  ← zero cloud
│  + heuristic fallback       │
└─────────────────────────────┘
```

- **Open-weight LLM** (Qwen) and **speech-to-text** (Whisper CPU) running entirely locally — conversation data never leaves the machine
- **Per-contact trust tiers**: `DENY` filters before inference (savings + security), `ASK` generates a draft for human approval, `ALLOW` executes
- **35s debounce**: fragmented messages become a single context before inference

---

## 2. Trust tiers: AI that asks permission

The core insight: **trust classification happens BEFORE inference**, not after.

```go
// Real flow: the contact never reaches the model if DENY
func ProcessarMensagem(contato Contato, msg Mensagem) Resultado {
    switch contato.TrustTier {
    case DENY:
        return Resultado{Acao: "ignorar"} // savings + security
    case ASK:
        return GerarRascunho(msg)         // human approves
    case ALLOW:
        return ExecutarFluxo(msg)         // auto
    }
}
```

This solves two problems at once: **security** (sensitive contacts never touch the model) and **cost** (local inference isn't free — filtering first saves GPU/CPU).

---

## 3. Episodic reflection: the agent that errs less over time

We implemented the **Reflexion** pattern — episodic memory that learns from its own mistakes:

- **`ReflectOnDiscard`**: when the user discards a draft, the system records the false positive and **blocks recurrence** for that contact — before even calling the LLM
- **`ReflectOnDraftEdit`**: when the user edits a draft before sending, the system **calibrates tone** for that contact
- **Sliding window**: recent errors are injected into the extractor's context — the model "remembers" what it got wrong yesterday

It's not fine-tuning. It's structured episodic memory — the agent measurably improves without touching model weights.

---

## 4. Anti-ban: automation at human pace

An agent that responds in milliseconds and sends at midnight is a detectable bot. The dispatcher enforces:

- **Send window** 09:00–19:00 (business hours)
- **48h cooldown** per contact
- **Random jitter** on intervals
- **"Composing"** before sending (simulates typing)

It's not about deceiving — it's about not being a nuisance. Automation that violates human rhythm gets banned by the platform or ignored by the recipient.

---

## 5. Deterministic guardrails in code, not in prompts

The most important piece: **all AI-assisted output passes through a deterministic governance harness** — an automated auditor enforcing code invariants:

```go
// auditor.go — rules that don't depend on "asking nicely" of the model
const MaxFileLines = 400          // modularity ceiling
const MaxIdentifierLen = 50       // short ASCII names

// Blocks : any / as any in TypeScript
// Detects unsafe SQL concatenation
// Validates injection patterns
```

The thesis is direct: **"I govern the AI, not the other way around"**. Guardrails in prompts are suggestions the model can ignore. Guardrails in code are laws the build breaks if violated.

The harness is public at [bouncer](https://github.com/JulianoBC/bouncer) — a deterministic Go auditor with tests, `raw/ → knowledge/ → governance/` architecture (Living Wiki applied to code).

---

## 6. The second brain: memory that agents maintain

The system includes a **second brain** in Markdown that the agent itself uses:

- Question-based indexes (skills, projects, timeline, code, keywords, solutions)
- `raw/` → `brain-ingest` → atomic notes in `knowledge/` with standardized YAML frontmatter
- `solutions-catalog.md` = bug memory: every error cost hours once; **never pay twice**

This is a meta-skill: the agent isn't just a product, it's a system that improves itself by documenting what it learns.

---

## Results

- Daily briefs of commitments and follow-up drafts with **zero data exposure**
- Human approval gates on every sensitive action **by default**
- Recurring false positives **measurably reduced** over time

## Accepted trade-off

Local LLM is less capable than frontier cloud models — deliberately accepted in exchange for data sovereignty. Small-model tuning and heuristic fallbacks compensate where needed. For the use case (commitment extraction, follow-up suggestions), the difference is imperceptible; for complex reasoning, it still doesn't replace cloud.

---

## Public references

- **[bouncer](https://github.com/JulianoBC/bouncer)** — deterministic governance harness (public)
- **`/cases/ai-local-copilot`** — public sanitized version of the agent
- Agent implementation is proprietary
