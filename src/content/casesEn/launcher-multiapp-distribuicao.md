---
title: "MultiApp Launcher: Self-Updating Desktop App Distribution"
summary: "Go launcher that distributes and updates multiple desktop apps at once — Ed25519-signed catalog, atomic version swaps, IPC broker, task scheduler, and a local web panel."
pubDate: "2026-11-29"
category: "desktop-tooling"
density: ["Ed25519 signed catalog", "atomic version swap", "self-update rollback", "IPC broker", "resource_group reservation", "log rotation", "appsrc sandboxing", "fail-closed licensing"]
proprietary: false
tags: ["Go", "Desktop", "WebView2", "Self-Update", "Supply Chain", "Windows"]
---

## The problem

Keeping an ecosystem of internal desktop tools updated is a supply-chain problem disguised as an inconvenience: every app needs its own installer, version, license, and update channel; a corrupted mid-swap update leaves the app dead; and licenses cannot depend on the network — the user's machine may stay offline for weeks.

## What was built

A central launcher that treats distribution as infrastructure:

- **Ed25519-signed catalog** — the app and version list is signed offline; the launcher only accepts a catalog whose signature verifies, closing the door to tampered catalogs in transit or on disk.
- **Atomic version swap** — updates download into a staging directory, validate, and only then swap the active directory; a mid-flight failure rolls back to the previous state with no manual intervention.
- **Self-update decoupled from apps** — the launcher updates itself independently of the apps it manages, with automatic rollback if the new version fails to boot.
- **Offline-first licenses** — local Ed25519 validation with atomic `resource_group` reservation; no check depends on connectivity.
- **IPC broker** — apps talk to the launcher over local IPC instead of each implementing its own licensing/update logic.
- **Task scheduler + local web panel** — jobs and status exposed in a panel served by the binary itself, reachable from a browser with nothing installed.
- **appsrc sandboxing** — custom app sources are validated against path traversal before anything touches disk.

## Engineering density

It is supply-chain engineering applied to internal software: catalog signing, filesystem atomicity, fail-closed licensing, resource reservation with rollback, and minimal attack surface (validated appsrc, zero CDN, 100% local UI).

## Results

- Updates for N apps through a single mechanism — no per-app installer.
- An interrupted update (power loss, antivirus) never leaves a broken app: staging + atomic swap.
- License verified offline on an internet-less machine, with no phoning home.

## Trade-offs taken

A signed catalog demands signing ceremony on every release — a deliberate choice: release friction is the price of never accepting a non-authored binary.

---

*Internal system in production. The related licensing ecosystem is documented in the [Self-Licensing & Self-Update](/en/cases/licensing-launcher) case.*
