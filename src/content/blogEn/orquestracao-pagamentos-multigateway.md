---
title: "Multigateway Payment Orchestration: What No Tutorial Shows You"
description: "Cross-provider idempotency, fallback only on transient failures, webhook dedup, and soft-cancel — distributed-systems rigor applied to real money."
pubDate: "2026-11-29"
tags: ["Payments", "Fintech", "Idempotency", "Distributed Systems", "Backend"]
---

# Multigateway Payment Orchestration: What No Tutorial Shows You

Everyone has integrated **one** payment gateway. The tutorial ends there: `POST /charge`, handle the `200`, done. The problem is that no tutorial prepares you for production with **three acquirers**, recurring billing at scale, and real money on the line.

This post documents what we learned operating a recurring billing pipeline for a 40+ unit network — where an orchestration error is not a cosmetic bug, it is a **financial error**.

---

## 1. The 6 failure modes tutorials don't cover

| # | Failure | Consequence if ignored |
|---|---------|------------------------|
| 1 | Gateway goes down (503/timeout) mid-charge | Lost sale or blind retry charging 2x |
| 2 | Business decline ≠ technical failure | `51 Insufficient Funds` triggers fallback → double fees + antifraud flag on the customer's card |
| 3 | Duplicate/out-of-order webhook | Installment settled twice or reversed after being paid |
| 4 | Physical DELETE on financial records | Hole in the audit trail, impossible reconciliation |
| 5 | Floating point in money | `0.1 + 0.2 != 0.3`; cents lost at scale |
| 6 | Scheduler runs before the scheduled time | Charge on the wrong day → chargebacks and mass complaints |

Each of these has happened or nearly happened in production. Below, how we solved each one — and the conscious trade-off behind every decision.

---

## 2. Money in integer cents: the R$0.01 bug that becomes a process

```csharp
// ❌ Never do this in the money path
decimal valor = 119.90m;
decimal taxa = valor * 0.029m; // float error accumulates

// ✅ Always integers
long valorCentavos = 11990L; // "11990" = $119.90
long taxaCentavos = (valorCentavos * 29) / 1000; // exact arithmetic
```

Floating point (`float`/`double`) is forbidden anywhere near a monetary value — cent divergence at scale becomes balance-sheet divergence at month end. We work with `long`/`bigint` cents from end to end, and conversion to the acquirer's unit happens **exactly once**, at the API boundary.

---

## 3. Smart fallback: when NOT to try again

This is the central insight. Most fallback implementations treat every failure the same: "it errored → try the next gateway". In payments this is **dangerous**:

```csharp
// ❌ Anti-pattern: blind retry on any error
if (resultado.IsError) await TentarProximaGateway(cobranca);

// ✅ Correct: distinguish transient from business
if (resultado.IsTransientFailure) {
    // 5xx, timeout, network failure → SAFE fallback
    // SAME idempotency key → customer is not charged 2x
    await TentarProximaGateway(cobranca, preservarIdempotencyKey: true);
} else if (resultado.IsBusinessDecline) {
    // 51 Insufficient Funds, 57 Transaction not permitted → ABORT
    // Fallback here = double fees + antifraud flag on the card
    await MarcarComoRecusada(cobranca);
}
```

**Golden rule**: fallback exists for infrastructure unavailability, never for issuer declines. A `51` decline at acquirer A would be `51` at acquirer B — and you still paid two processing fees to find out.

---

## 4. Idempotency that crosses provider boundaries

The idempotency key cannot die at the first gateway. If the charge migrates from acquirer A to acquirer B on a transient failure, **the same key** must reach the final provider — it is what guarantees that if the first attempt actually went through (timeout after processing), the customer is not debited twice.

```csharp
// The key is generated ONCE, at charge creation,
// and propagated intact through any fallback
var idempotencyKey = $"charge_{unidadeId}_{referencia}";

foreach (var gateway in gateways.OrderByPrioridade()) {
    var resultado = await gateway.Cobrar(cobranca, idempotencyKey);
    if (resultado.Success || resultado.IsBusinessDecline) break;
    // transient → next gateway, SAME key
}
```

---

## 5. Webhooks: dedup before any effect

Providers resend webhooks. Without deduplication, an installment is settled twice — or worse, reversed after being paid.

```sql
-- Dedup by provider event id BEFORE any effect
CREATE TABLE webhook_events (
    provider_event_id TEXT PRIMARY KEY,  -- natural dedup
    provider TEXT NOT NULL,
    payload JSONB NOT NULL,
    processed_at TIMESTAMP,
    status TEXT DEFAULT 'RECEIVED'
);
```

Duplicate event → `INSERT` conflicts on PK → no-op. Out-of-order event → state machine decides whether the transition is valid. Webhook with invalid or missing signature → **fail-closed**: reject, never process unauthenticated events.

---

## 6. Soft-cancel: physical DELETE is forbidden

On financial records, deleting is erasing evidence. Every cancellation is a **state transition**, never a removal:

```
SCHEDULED → EXECUTING → SETTLED → RECONCILED
     │           │           │
     └── CANCELLED (soft)    └── REVERSED (soft)
```

The cancelled record stays in the table with `txAcao = 'CANCELLED'` and a timestamp. Auditing, reconciliation, and chargeback disputes depend on this immutable trail — and nothing else.

---

## 7. The scheduling semaphore

Recurring billing has two dates tutorials never separate:

- `dtProgramacao` — when it **should** run
- `dtExecucao` — when it **did** run

The job only executes when `NOW() >= dtProgramacao`. Without this, retries and reprocessing charge on the wrong day — and a duplicate charge on the customer's card means chargeback + mass complaints + dispute fees.

---

## Production results

- **Zero duplicate charges** attributable to orchestration logic
- Acquirer outages degrade to automatic fallback instead of lost revenue
- Complete audit trail surviving cancellations, retries, and webhook replays

## The accepted trade-off (what impresses most)

**Fallback is deliberately unavailable for business declines.** We could maximize authorization rate by trying another acquirer on every error — but we would pay double fees, trigger antifraud flags on the payer's card, and still fail (the decline comes from the issuer, not the acquirer). Protecting the relationship with the payer is worth more than an authorization percentage point.

---

## Public reference

The reference implementation (sanitized, .NET 8, runnable with `dotnet run`) lives at [tollgate](https://github.com/JulianoBC/tollgate) — strategy pattern over mocked acquirers, transient-vs-decline distinction with real codes (`503`, `51`, `57`), idempotency-key propagated through fallback, webhook dedup, and structural soft-cancel.

The production system is proprietary — this post covers the architecture, not the source code.
