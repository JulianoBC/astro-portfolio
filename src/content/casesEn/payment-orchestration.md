---
title: "Multigateway Recurring Billing Orchestration"
summary: "Payment pipeline for a franchise network with recurring billing across multiple acquirers — no double charges, no lost sales from provider instability."
pubDate: "2026-11-29"
category: "payments"
density: ["integer-cents money model", "idempotency keys", "webhook dedup", "smart fallback", "soft-cancel auditing", "schedule semaphore"]
repo: "https://github.com/JulianoBC/tollgate"
proprietary: false
tags: ["C#", ".NET", "Payments", "Fintech", "ERP"]
---

## The problem

Recurring billing at franchise scale hits failure modes no tutorial shows: an acquirer going down mid-charge, business declines that must not trigger a retry on another acquirer (double fees + antifraud flag), duplicate webhooks settling installments twice, and an audit requirement that forbids physical DELETE on financial records.

## What was built

A resilient billing pipeline with strict financial invariants:

- **Integer-cents money model** — no floating point anywhere near an amount.
- **Smart multigateway fallback** — retries migrate to a secondary acquirer **only** on transient infrastructure failures, preserving the same idempotency key end to end; business declines abort immediately.
- **Idempotent webhook ingestion** — duplicate provider events are deduplicated before any settlement effect.
- **Auditable soft cancel** — scheduled charges transition state, never delete; the reconciliation and audit trail stays intact.
- **Scheduling semaphore** — charges execute only after their scheduled window, isolated by business unit.

## Engineering density

Payment orchestration is treated as a distributed systems problem: idempotency keys propagated across provider boundaries, webhook deduplication, transactional state machines, and fail-closed credentials — the same rigor as payments infrastructure, sized for a vertical ERP.

## Results

- Zero duplicate charges attributable to orchestration logic in production.
- Acquirer outages degrade to automatic fallback instead of lost revenue.
- Complete audit trail surviving cancellations, retries, and webhook replays.

## Trade-offs accepted

Fallback is deliberately unavailable for business declines — a conscious choice to protect the payer's card reputation and merchant fees instead of maximizing authorization rate.

---

*Public reference implementation (sanitized): [tollgate](https://github.com/JulianoBC/tollgate). The production system is proprietary.*
