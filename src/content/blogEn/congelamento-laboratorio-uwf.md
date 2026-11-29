---
title: "Freezing a Computer Lab: UWF, mTLS Relay, and Keylogger-Free Monitoring"
description: "How we turned ordinary Windows PCs into a controlled exam environment: Unified Write Filter, ECDSA P-256 relay, latest-wins projection, and LGPD-compliant safety-watch."
pubDate: "2026-11-29"
tags: ["Windows", "UWF", "mTLS", "Education", "LGPD", "Security"]
---

# Freezing a Computer Lab: UWF, mTLS Relay, and Keylogger-Free Monitoring

Schools need labs that behave like paper exams: no internet for cheating, no unauthorized software, teacher visibility, and zero risk to the lab's normal configuration.

Commercial lockdown tools are expensive, invasive (keyloggers), or leave the machine broken afterward. This post documents how we built a supervision platform that solves all three problems — **reversible freeze, filtered network, and ethical monitoring**.

---

## 1. The core decision: freeze by UWF, not by app

Most lockdown solutions try to control **applications** — blocking executables, monitoring processes. We went one level deeper: **the entire Windows OS becomes read-only**.

```
┌─────────────────────────────────────┐
│   Unified Write Filter (UWF)        │
│   Entire disk → read-only           │
│   Exceptions: allowed overlays      │
│   Reversible by policy at end       │
└─────────────────────────────────────┘
```

**Why UWF and not app-level**:
- Student can't disable or reinstall anything — the whole OS is frozen
- Lab configuration is **never damaged** — reversible by policy
- No custom image needed — works on standard Windows

The `classfrost-service` runs as SYSTEM (privileged for UWF), and freeze is activated/deactivated by teacher policy — not by student action.

---

## 2. Network lockdown: only what the exam needs

During exam mode, firewall policy restricts traffic:

- **Allowed**: only ports 80/443 (authorized exam pages)
- **Blocked**: QUIC, DoT (DNS over TLS), and common tunnel-evasion protocols
- **Reversible**: policy undone at session end — lab returns to normal

This isn't about preventing students from researching — it's about ensuring the exam is individual. Filtering is by **channel**, not content: authorized exam sites pass, evasion tunnels don't.

---

## 3. mTLS ECDSA P-256: every agent has its identity

Each lab workstation has its **own certificate**. The central relay only accepts mutually authenticated sessions:

```
┌──────────┐     mTLS P-256      ┌──────────┐     mTLS P-256      ┌──────────┐
│ Agent 1  │◄──────────────────►│  Relay   │◄──────────────────►│ Agent 2  │
│ (cert A) │                    │  Central│                    │ (cert B) │
└──────────┘                    └──────────┘                    └──────────┘
                                     │
                                     ▼
                              ┌──────────┐
                              │ Teacher  │
                              │ Console  │
                              └──────────┘
```

- **ECDSA P-256**: modern curve, compact signature, fast verification
- **Per-device certificate**: compromising one agent doesn't affect others
- **Dedicated enrollment**: `classfrost-enroll` provisions each machine on the school network

---

## 4. Teacher projection: latest-frame-wins

The instructor's screen is broadcast to all agents with **latest-frame-wins semantics**:

- JPEG 720p frames captured on the teacher's station
- Sent via relay to each agent
- `UpdateLayeredWindow` on the agent — old frame is **discarded**, only the newest renders

This is real-time broadcast with controlled latency: if the network oscillates, the agent shows the freshest possible frame instead of accumulating lag. For class projection, "slightly behind but synchronized" beats "synchronized but 10 seconds late".

---

## 5. Safety-watch: monitoring without keylogger

The most important piece — and the most ethical:

```
┌─────────────────────────────────────┐
│   Safety-watch (on-device)          │
│   - Active window monitored         │
│   - Keystrokes classified locally   │
│   - ALERT without recording keys    │
│   - Zero content persistence        │
└─────────────────────────────────────┘
```

**What it does**: detects sensitive-content patterns (PT-BR keywords) **on-device** — on the workstation itself, sending nothing to the server.

**What it does NOT do**: record keystrokes, persist typed content, or send screenshots. The alert is "sensitive pattern in window X" — not "student typed Y".

**Why this matters**: keylogger is illegal surveillance in several contexts (LGPD, labor laws, ethics). Safety-watch is **security without surveillance** — detects the problem without invading privacy. It's the differentiator no commercial tool offers.

---

## 6. Wake-on-LAN: powering machines remotely

Before class, the teacher needs machines on. WoL solves it:

- **Magic packet**: 102-byte UDP broadcast to port 9
- **Subnet discovery**: console discovers which machines are on the LAN
- **Fleet control**: powers on all stations with one click

Without this, the teacher arrives 15 minutes early to manually power on 30 PCs.

---

## 7. Dual licensing: migration without breaking clients

Two licensing generations coexist:

- **New**: Ed25519 opt-in via LicenserJBC — signed license, offline verification
- **Legacy**: HMAC per school + `classfrost-license` SaaS — preserved for existing clients

Migration is opt-in: new school uses Ed25519, old school stays on HMAC until deciding to migrate. No client is forced to switch mid-contract.

---

## Results

- Exam mode activates and reverts cleanly per session; lab configuration **never damaged**
- Monitoring alerts without keylogging — security without illegal surveillance
- Per-school licensing with offline-capable verification
- UWF freeze = entire OS read-only, student can't disable anything

## Accepted trade-off

UWF is Windows-specific — porting to Linux/macOS would require a different approach (snapshot, container, etc.). We accepted it because the Brazilian education market is ~95% Windows; the `uwf/` abstraction isolates the dependency for future migration.

---

## References

- Case `/cases/classroom-freeze` — public sanitized version
- Skill `desktop-webview2-go` — the teacher console uses the same WebView2 pattern
- Proprietary system deployed in educational environments; details under NDA
