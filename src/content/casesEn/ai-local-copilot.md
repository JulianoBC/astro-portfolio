---
title: "Governed Local AI — Cloud-Free Messaging Copilot"
summary: "Messaging assistant that extracts commitments and suggests follow-ups — 100% local inference, governed by deterministic trust tiers."
pubDate: "2026-11-29"
category: "ai"
density: ["on-premise LLM", "trust tiers ALLOW/ASK/DENY", "episodic reflection", "anti-ban dispatch", "deterministic guardrails", "LGPD"]
repo: "https://github.com/JulianoBC/bouncer"
proprietary: false
tags: ["Go", "AI", "Local LLM", "LGPD", "Automation"]
---

## The problem

Teams want AI assistance on private conversations, but cloud LLM APIs mean sending sensitive messages to third parties — unacceptable under LGPD and common sense. Naive local automation has the opposite failure: an agent that acts on every message is a liability, not an assistant.

## What was built

A local-first agent stack:

- **On-premise inference** — open-weight LLM and speech-to-text running entirely on local GPU/CPU; conversation data never leaves the machine.
- **Trust tiers** — each contact is classified `ALLOW / ASK / DENY` before inference: denied contacts never reach the model, ask actions produce drafts for human approval, allow executes.
- **Episodic reflection** — the agent remembers its own mistakes per contact, suppresses recurring false positives, and calibrates tone from user edits.
- **Human-paced dispatch** — send windows, cooldowns, and jitter mimic natural rhythm; no automation fingerprints.
- **Deterministic governance harness** — automated auditors enforce code invariants (modularity ceiling, strict typing, injection patterns) over all AI-assisted output.

## Engineering density

The project treats "governing AI" as an engineering discipline, not a prompting problem: policy gates before inference, episodic memory with a measurable correction loop, and CI-enforced guardrails so agent-generated code meets the same bar as human-written code.

## Results

- Daily briefs of commitments and follow-up drafts with zero data exposure.
- Human approval gates on every sensitive action by default.
- Recurring false positives measurably reduced over time.

## Trade-offs accepted

Local models are less capable than frontier cloud models — deliberately accepted in exchange for data sovereignty; small-model tuning and heuristic fallbacks compensate where needed.

---

*Reference governance harness: [bouncer](https://github.com/JulianoBC/bouncer). Agent implementation is proprietary.*
