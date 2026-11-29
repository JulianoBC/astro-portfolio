---
title: "Legacy Modernization Without Downtime: .NET→Go Port & Monolith Split"
description: "Two production modernizations: a big-bang .NET → Go port with an equivalence map proving ~80% reuse, and a methodology for splitting thousand-line TypeScript modules."
pubDate: "2026-11-29"
tags: ["Legacy", "Migration", "Go", "TypeScript", "Refactoring"]
---

# Legacy Modernization Without Downtime: .NET→Go Port & Monolith Split

Legacy systems accumulate two kinds of debt nobody solves all at once:

1. **Outdated stacks** — expensive to hire for, hard to extend, runtimes nobody wants to maintain
2. **Monolithic files** — 1,000+ line modules where any edit risks silent regression

This post documents two modernizations we did **in production, without downtime**, and the methodology that made both safe enough for a critical ERP.

---

## Context 1: .NET → Go Port (big-bang, fidelity first)

A critical .NET Framework application needed a modern runtime. The decision was a **controlled big-bang**: map module by module, prove behavioral equivalence, port with fidelity — improvements land **during** the port, not after.

### The equivalence table: the map before the code

```
| .NET (source)             | Go (destination)           | Status          |
|---------------------------|----------------------------|-----------------|
| Models/*                  | internal/domain/           | total           |
| ScoringService            | internal/scoring/          | total (cap 9.8) |
| SlottingService           | internal/slotting/         | total           |
| MessageTemplateEngine     | internal/notify/           | total + disclaimer|
| HeartbeatService          | internal/heartbeat/        | total           |
| SchedulingService         | internal/dispatch/         | total           |
| ScraperScheduler          | internal/scan/             | total           |
| AppDbContext              | internal/store/ + schema   | improved        |
| Program.cs (1165 lines)   | internal/web/              | total           |
```

Each row proves the behavior was **verified**, not assumed. Scoring formulas, scheduling windows, notification templates, and dispatch semantics were carried over verbatim where correctness demanded.

### What the migration improved along the way

- Persisted `score` column + index → ranking via `ORDER BY` instead of loading the catalog into RAM
- Honest `501` for non-ported endpoints — **never fake success**
- Secrets in env vars, never in versioned files
- WAL + busy_timeout on SQLite inherited from the previous .NET version

---

## Context 2: The JSON contract that can never change

The mature .NET Framework MVC backend follows the canonical pattern:

```
Controller → Service → Repository
```

- Zero queries in Controllers
- No lazy loading — explicit `Include`/pagination/`Select`
- Dapper with native queries and transactions on the hot path
- Standard exception filter (`StatusCode`/`Message`/`ErrorCode`)

**The critical constraint**: the JSON contract with the legacy frontend **cannot change** — cshtml views + JS consume fixed keys. Any field rename silently breaks the UI. Contract first, refactor second.

---

## Context 3: Splitting TypeScript Monoliths

Production-validated methodology for modules >500 lines:

### The rule and safe order

1. **Extract duplicated helpers FIRST** — `drop-reschedule` existed 4x, `healPacienteTimestamps` 2x. Duplicated dead code is where bugs hide.
2. **Callbacks replace circular imports** — extracting a function that creates a circular dependency requires a callback, not an import.
3. **Verbatim extraction by line ranges** — don't rewrite, move. Behavior preserved by construction.
4. **Barrel exports** preserve the public API — importers don't change.
5. **Test BEFORE the split** when the function is an untested closure — the split is not the place to discover bugs.

### Layered verification

```
isolated file → focused suite → full suite
```

### Real results

| File | Before | After |
|------|--------|-------|
| `schedule/views.ts` | 1,222 lines | 5 focused modules |
| `patients/index.ts` | 852 lines | 5 modules |
| `diagnostic.ts` | 656 lines | 2 modules |
| `sync/engine.ts` | 650 lines | 5 modules |

**Zero behavioral change** across all of them.

---

## Legacy bugs/gotchas that cost dearly

- **Two implementations of "extract patient ID" coexisted** — the homemade one was dumber (matched `p_` inside `webp_`/`photo_`). Dead code generates tests that document wrong behavior. Lesson: grep callers before testing an unexported function.
- **tsc without `noUnusedLocals` doesn't fail on dead imports** — we use `astro check` ts(6133) as a manual dead-import sweep.
- **92 paths with spaces/accents** violate filename conventions — don't create new ones.

---

## What the migration proved

- **"We modernized the legacy without stopping operations"** — the sentence every CTO wants to hear, and the only one that matters
- Mapped reuse = honest estimation (not a rewrite, it's a fidelity port)
- Stable JSON contract = legacy frontend keeps working during the backend swap
- TS refactor = a 10-year-old codebase becoming navigable again without a big-bang rewrite

## Accepted trade-off

The big-bang port concentrates risk in one window — mitigated by the equivalence map and test parity. Mechanical extraction preserves behavior but doesn't redesign flawed internals — a deliberate sequence, not carelessness.

---

## References

- Case `/cases/legacy-modernization` — public sanitized version
- The split methodology is reusable and was applied across the entire codebase
