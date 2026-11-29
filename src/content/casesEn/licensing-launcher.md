---
title: "Self-Licensing & Self-Updating Distribution"
summary: "Complete licensing and distribution stack for a desktop software ecosystem — signed catalogs, offline licenses, trials, and automatic rollback."
pubDate: "2026-11-29"
category: "licensing"
density: ["Ed25519 signatures", "offline license verification", "machine fingerprint", "atomic version swap", "fail-closed webhooks", "supply-chain integrity"]
proprietary: true
tags: ["Go", "Security", "Licensing", "Desktop", "Distribution"]
---

## The problem

Distributing paid desktop software without an app store, without IT administration at the client site, and without a licensing vendor means building the entire trust chain yourself: who can install what, whether the license is genuine, whether an update was tampered with, and what happens when an update fails on the customer's machine.

## What was built

Two cooperating systems:

- **License authority** — issuance, trial lifecycle, check-ins, and revocation based on asymmetric cryptography; licenses verified offline on the customer machine via hardware fingerprint; payment confirmations arrive through fail-closed webhook ingestion.
- **Application launcher** — signed catalog, verified downloads, atomic version swaps with health-checked activation and automatic rollback, scheduled task engine, IPC broker between host and apps, private keys isolated in a repository separate from distributable state.

## Engineering density

This is supply-chain engineering for your own product: end-to-end signature verification, atomic filesystem swaps, crash-safe state machines, monotonic audit counters, and a licensing model that survives clients with no connectivity. The same patterns underpin IDE updaters and browser release channels.

## Results

- Customers activate, renew, and are revoked with zero server round-trips at point of use.
- Failed updates self-heal in seconds; the previous version is never lost.
- License state is fully auditable and versionable as plain files.

## Trade-offs accepted

Offline verification trades revocation immediacy for connectivity-independent operability; key material lives in a separate repository, adding operational ceremony in exchange for blast-radius containment.

---

*Proprietary systems; architecture available under NDA for qualified teams.*
