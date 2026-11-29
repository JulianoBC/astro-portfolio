---
title: "Classroom Lockdown — Exam Mode for Computer Labs"
summary: "Supervision system that turns ordinary Windows PCs into a controlled exam environment — frozen OS, filtered network, fully reversible."
pubDate: "2026-11-29"
category: "edtech"
density: ["OS write-filter freeze", "mTLS device identity", "real-time frame broadcast", "policy reversibility", "privacy-preserving monitoring", "WoL fleet control"]
proprietary: true
tags: ["Go", "Windows", "Education", "mTLS", "UWF"]
---

## The problem

Schools need labs that behave like paper exams: no internet for cheating, no unauthorized software, teacher visibility, and zero risk to the lab's normal configuration. Commercial lockdown tools are expensive, invasive (keyloggers), or leave the machine broken afterward.

## What was built

A multi-component supervision platform:

- **OS-level freeze** — the station's entire disk becomes read-only during the session via unified write filtering; reversible by policy, nothing persists.
- **Network lockdown** — firewall policy restricts traffic to approved channels during exam mode; common tunnel-evasion protocols are blocked.
- **Teacher console + projection** — the instructor's screen is broadcast to all agents with latest-frame-wins semantics.
- **Device-authenticated mesh** — each agent holds its own certificate; the relay only accepts mutually authenticated sessions.
- **Security monitoring without surveillance** — on-device detection of sensitive-content patterns emits alerts without recording keystrokes or persisting content (LGPD-aligned).
- **Fleet control via Wake-on-LAN** — powers machines on remotely before class.

## Engineering density

This is endpoint management engineering: kernel-adjacent write filtering, mTLS device identity, real-time frame distribution, policy-driven reversibility, and privacy-preserving monitoring — capabilities typical of enterprise endpoint products, delivered as a per-school licensable system.

## Results

- Exam mode activates and reverts cleanly per session; lab configuration is never damaged.
- Monitoring alerts without keylogging — security without illegal surveillance.
- Per-school licensing with offline-capable verification.

## Trade-offs accepted

Deep OS integration means sensitivity to Windows versions (mitigated by capability detection and graceful degradation); freeze granularity trades flexibility for tamper resistance.

---

*Proprietary system deployed in educational environments; details under NDA.*
