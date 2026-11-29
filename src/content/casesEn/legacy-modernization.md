---
title: "Legacy Modernization — .NET→Go Port & TS Monolith Refactor"
summary: "Two production modernizations without downtime: a .NET → Go port with ~80% verified reuse and a safe split of thousand-line modules."
pubDate: "2026-11-29"
category: "legacy"
density: ["fidelity-first migration", "equivalence mapping", "barrel exports", "layered verification", "contract preservation"]
proprietary: true
tags: ["Go", "C#", "TypeScript", "Refactoring", "Migration"]
---

## The problem

Legacy systems accumulate two kinds of debt: outdated stacks that are expensive to hire for and extend, and monolithic files that make every change risky. Both were real: a critical .NET Framework application needing a modern runtime, and frontend modules that had grown past 1,000 lines where any edit risked regression.

## What was done

**.NET → Go port (big-bang, fidelity first):**

- Module-by-module mapping with a reuse table proving behavioral equivalence — scoring formulas, scheduling windows, notification templates, and dispatch semantics carried over verbatim where correctness demanded.
- Improvements landed during the port, not after: persisted ranking scores, honest `501` for non-ported endpoints, secrets moved to environment configuration.

**Safe TypeScript decomposition:**

- Repeatable methodology for splitting modules >500 lines: extract duplicated helpers first, preserve the public API via barrel exports, verify in layers (file → focused suite → full suite).
- Real results: a 1,222-line scheduling module became 5 focused modules; an 852-line patients module became 5; a 656-line diagnostics module became 2 — with zero behavioral change.

## Engineering density

The work demonstrates migration as a discipline: equivalence mapping before code, contract preservation across language boundaries, and refactoring as a verifiable process — not an art.

## Results

- Modern runtime adopted with no operational downtime and no behavioral drift.
- Codebase navigability restored; change risk measurably reduced.
- Reusable split methodology applied across the codebase.

## Trade-offs accepted

The big-bang port concentrates risk in one window (mitigated by the reuse map and test parity); mechanical extraction preserves behavior but does not redesign flawed internals — a deliberate sequence, not carelessness.

---

*Port details and refactor methodology available for technical interviews.*
