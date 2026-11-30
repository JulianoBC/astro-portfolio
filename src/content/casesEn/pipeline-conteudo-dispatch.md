---
title: "Resilient Content Pipeline: From Scraper to Dispatch"
summary: "Content automation system that scans anti-bot-protected sources, scores deterministically, schedules into peak windows, and dispatches without losing a post — with dead-letter, retry, and dedup."
pubDate: "2026-11-29"
category: "data-pipeline"
density: ["anti-bot reverse engineering", "deterministic scoring", "peak-window slotting", "atomic queue claim", "dead-letter + retry", "provider message id", "heartbeat ops", "WAL + busy_timeout"]
proprietary: true
tags: ["Go", "SQLite", "n8n", "Scraping", "Automation", "Queues", "SRE"]
---

## The problem

Content automation in production fails in ways tutorials never show: sources that deny the public API and only yield through legitimate reverse engineering (sniffed logged-in session, guest UUID in cookie + header), a queue that loses items when the worker dies mid-send, a messaging provider that comes back from downtime and triggers a retry stampede, and bad posts retrying forever.

## What was built

A full scan → score → slot → dispatch pipeline:

- **Pluggable scanners with reverse engineering** — where the public API answers 403, the authenticated session is reproduced; where a guest identity is required, a custom `visitor_id` is maintained in cookie + header, reverse-engineered from the frontend auth bundle.
- **Deterministic scoring** — formula with a documented real ceiling, score persisted in an indexed column (no re-ranking the whole catalog in RAM per request).
- **Peak-window slotting** — lunch/afternoon/evening windows, minimum interval between posts in the same group; a group that blows its daily quota **reschedules** into the next slot instead of dropping content.
- **Resilient dispatcher** — atomic queue claim (`UPDATE ... WHERE pending`), status re-check before sending, `ProviderMessageId` persisted in the same save, `MaxSendsPerCycle` anti-stampede, `Attempts` + `Expired` state as dead-letter, +15min retry.
- **Daily heartbeat** — Telegram summary with counters and database size: the pipeline reports on itself.
- **Monetization as an invariant** — "fail loud": a post without a monetization tag never ships; synthetic/localhost links are repaired to real links before dispatch, with a host allowlist on the own redirect.

## Engineering density

It is the same transactional-systems discipline applied to a revenue pipeline: end-to-end idempotency, deduplication, visible dead-letter, deterministic slots, and heartbeat observability — except here the "transaction" is a message that can neither be lost nor duplicated.

## Results

- Zero posts lost to worker crashes — atomic claim delivers practical exactly-once.
- An unstable provider degrades into spaced retries instead of a resend storm.
- Bad content dies in an auditable dead-letter instead of an infinite loop.

## Trade-offs taken

Slotting trades latency for reach — posts wait for the right window instead of shipping immediately. A deliberate choice: audience timing beats speed.

---

*Proprietary internal-operations system — niche and source details omitted under NDA.*
