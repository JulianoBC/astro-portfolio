---
title: "Offline-First Clinic Platform"
summary: "Clinical management system that runs at 100% during internet outages and reconciles everything automatically when connectivity returns."
pubDate: "2026-11-29"
category: "offline-first"
density: ["edge runtime", "transactional outbox", "LWW", "tombstone anti-resurrection", "dead-letter queue", "self-healing updates", "LGPD data residency"]
repo: "https://github.com/JulianoBC/driftbox"
proprietary: false
tags: ["Go", "SQLite", "Architecture", "Distributed Systems"]
---

## The problem

Clinic workstations depend on unstable commercial broadband. When the provider goes down mid-appointment, 100% cloud systems stop: no records, no schedule, no billing. Browser offline modes were evaluated and rejected — they cannot guarantee persistence of medical records, which are legal documents.

## What was built

A local-first architecture where each workstation runs an autonomous data plane and the cloud acts only as a reconciliation target:

- **Local runtime + embedded ACID store** — complete clinical workflows with local software latency and zero cloud dependency.
- **Deterministic replication** — transactional outbox with atomic batch claiming, exponential backoff, poisoned-event isolation in dead-letter, last-write-wins reconciliation, and tombstone protection so deleted records never resurrect.
- **Self-healing distribution** — verified updates with health-gated activation and automatic rollback; non-technical staff never sees a failed version.
- **Compliance by design** — sensitive data stays on-premise; LGPD-aware data residency; immutable audit trail.

## Engineering density

The system concentrates techniques typical of infrastructure products applied to a vertical SaaS: edge computing, CRDT-adjacent conflict resolution, transactional messaging, signed release pipelines, and zero-touch fleet management — all inside a single deployable unit under 20 MB of memory.

## Results

- 100% operational continuity during ISP outages across all deployed units.
- Zero silent data divergence between edge and cloud.
- Zero "bricked" workstations from failed updates.

## Trade-offs accepted

Clock discipline dependency in conflict resolution (mitigated by UTC normalization), storage growth from tombstones (mitigated by retention-window archiving), and the operational cost of distributing a native agent to each workstation.

---

*Public reference implementation of the replication core: [driftbox](https://github.com/JulianoBC/driftbox). Architectural case study: [airgap-clinic](https://github.com/JulianoBC/airgap-clinic). Implementation details are proprietary and intentionally omitted.*
