---
title: "Self-Licensing & Signed Self-Update: The Engineering Behind It"
description: "How we built a desktop ecosystem's trust chain from scratch: Ed25519 catalogs, offline licenses, atomic version swaps, and automatic rollback."
pubDate: "2026-11-29"
tags: ["Licensing", "Ed25519", "Supply Chain", "Desktop", "Security"]
---

# Self-Licensing & Signed Self-Update: The Engineering Behind It

Distributing paid desktop software without an app store, without IT administration at the customer site, and without a licensing vendor means **building the entire trust chain from scratch**:

- Who can install what?
- Is the license genuine or forged?
- Was the update being downloaded tampered with in transit?
- What happens when an update fails on the customer's machine?

Almost nobody outside big tech implements the full cycle — and it is the same engineering that powers VS Code, Discord, and browsers. This post documents how we did it in **pure Go**, with no distribution framework.

---

## 1. The trust chain, link by link

```
[ License panel ] ──issues──> [ Ed25519-signed license ]
        │                            │
        │                      OFFLINE verification
        │                      on the customer machine
        ▼                            ▼
[ Signed catalog ] ──> [ Verified download ] ──> [ Atomic swap ]
        │                                              │
        └────────── health check ──> ACTIVATE or ROLLBACK ┘
```

Each link has a catastrophic failure mode if implemented wrong. Let's take them one by one.

---

## 2. Offline-verifiable Ed25519 licenses

The license is a **signed document**, not a magic string:

- Panel issues license → signs with Ed25519 private key
- Client app verifies with embedded public key → **zero server round-trips**
- Trial → subscription → revocation, all auditable

Offline verification is the differentiator: a customer in the field, industry, or clinic with unstable internet **activates and renews without connectivity**. Periodic check-ins update monotonic counters (`ProxCheckin`, `ProxAuditoria`) — expiration is detected locally, revocation arrives at the next sync.

**Critical detail**: the private key lives in a **separate repository** from distributable state (`private-keys.json`, `0600` permission, never committed together). The key does not travel with the state — if the launcher repo leaks, licenses cannot be forged.

---

## 3. Signed catalog: integrity of what you download

The app catalog is signed with Ed25519. Before any installation, the launcher verifies the signature — a tampered catalog is rejected before touching disk.

```go
// Real flow: verify BEFORE installing
catalog, err := catalogClient.Fetch()        // downloads signed catalog
if err := catalog.Verify(publicKeyPath); err != nil {
    return err // invalid signature → abort, nothing installed
}
```

**A real bug only this catches**: we had a per-installation configurable `publicKeyPath`, validated in config but **ignored in code** — catalog refresh hardcoded the embedded key. An installation with its own key never verified anything. Fix: explicit `catalog.NewClient` + `LoadPublicKey`. Lesson: a configurable parameter that isn't used is worse than not existing — it looks like security, it's theater.

---

## 4. Atomic version swap: deploy without downtime on a local app

The update pattern that powers VS Code and browsers, implemented from scratch:

```
versions/
  ├── v1.2.3/   ← active version
  ├── v1.2.4/   ← downloading/downloaded (inactive)
  └── v1.2.5/   ← under verification
```

1. Download goes to its own `versions/vX.Y.Z/` folder — atomic `resource_group` reservation so concurrent downloads don't corrupt disk
2. **Health check** on the new version before activation
3. Only then does the active-version pointer switch — atomicity at the filesystem level
4. Failure at any step → previous version **intact**, automatic rollback

The user never sees a broken version. Non-technical staff never needs to restart anything.

---

## 5. Fail-closed webhooks: payment → license without blind trust

Payment confirmation arrives via webhook (Mercado Pago). The rule is **fail-closed**:

- Invalid or missing signature → **reject**, never process
- Confirmed payment → issue signed license
- Duplicate event → dedup by provider event id

Never processing unauthenticated events isn't paranoia — it's the difference between "license issued because they paid" and "license issued because someone forged a POST".

---

## 6. The 5 bugs only E2E caught (not unit tests)

This is the most valuable lesson from the entire project:

| Bug | Root cause | Universal lesson |
|-----|-----------|------------------|
| Every async scheduler run died instantly with `canceled` | `runCtx` derived from `r.Context()` — Go cancels the HTTP ctx when the handler returns | **Never derive a process context from an HTTP request** |
| Signed catalog never verified | `publicKeyPath` validated but ignored | Unused configurable parameter = security theater |
| Two parallel triggers on the same `resource_group` | Reservation checked and marked in different locks | Atomic reservation in a single lock |
| Rotating logs collided on the same Windows tick | Timestamp-based naming | Monotonic `atomic.Uint64` suffix + compensating prune on skip |
| `ProxCheckin` emitted id 0 on first check-in | Counters not initialized at construction | Initialize at construction + `max(id)+1` fallback on load |

None of these would show up in unit tests. All showed up in real E2E — which is why we keep `qa/RUNBOOK-E2E.md` as part of the repo, not a dead document.

---

## Results

- Customers activate, renew, and are revoked **with zero server round-trips** at point of use
- Failed updates self-heal in seconds; the previous version is never lost
- License state fully auditable and versionable as plain files

## Accepted trade-off

Offline verification trades revocation immediacy for connectivity-independent operability — a revoked customer keeps working until the next check-in. We accept this because the use case (field, industry, clinic) has worse internet than the revoked customer's.

---

## Public references

- **`/cases/licensing-launcher`** — public sanitized version of this architecture
- **[airgap-clinic](https://github.com/JulianoBC/airgap-clinic)** — case study on self-healing distribution in healthtech
- The licensing launcher is a proprietary system — architecture available under NDA for qualified teams
