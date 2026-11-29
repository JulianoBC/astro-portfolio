---
title: "Production Automation Pipelines: Anti-Bot Scraping, Self-Hosted n8n, and Resilient Dispatch"
description: "From scraper to dispatch: atomic queue claiming, dead-letter, peak-window slotting, n8n with worker/queue, and the bugs no tutorial shows."
pubDate: "2026-11-29"
tags: ["Automation", "Scraping", "n8n", "Queues", "Backend"]
---

# Production Automation Pipelines: Anti-Bot Scraping, Self-Hosted n8n, and Resilient Dispatch

Pipeline automation looks simple in tutorials: `scrape → process → send`. In production at real volume, every stage hides a failure mode nobody documents. This post covers the complete pipeline we built — from scraping to delivery — and the bugs that only appear when volume is real.

---

## 1. The complete pipeline

```
[ Scraper ] ──atomic claim──> [ Scoring ] ──> [ Slotting ] ──> [ Dispatcher ]
     │                         │               │                │
     │                    deterministic   peak windows      atomic claim
     │                    formula cap 9.8                     + dead-letter
     │                                                         + anti-dupe
     ▼                                                         ▼
[ Anti-bot source ]                                   [ Message provider ]
```

Every arrow is a failure boundary. Let's take them one by one.

---

## 2. Atomic queue claim: the dispatcher that doesn't duplicate

The message dispatcher uses **atomic claiming** — `UPDATE ... WHERE status = 'PENDING'` — so two workers never pick up the same item:

```sql
UPDATE dispatch_queue
SET status = 'PROCESSING', attempts = attempts + 1
WHERE id = (
    SELECT id FROM dispatch_queue
    WHERE status = 'PENDING' AND expires_at > NOW()
    ORDER BY priority DESC, created_at ASC
    LIMIT 1
)
RETURNING *;
```

**Anti-duplication C5**: status re-check before sending — if the item was already processed by another worker, abort. `ProviderMessageId` is saved **in the same transaction** as the send — if the process dies after sending but before commit, the item returns to `PENDING` and is resent with dedup at the provider.

---

## 3. Dead-letter and retry with expiration

Not every item is processable. The pipeline has three terminal states:

- **`Attempts`**: attempt counter — after N failures, stops trying
- **`Expired`**: item past its validity window — goes to dead-letter
- **`MaxSendsPerCycle`**: anti-burst — if the provider went down and came back, doesn't fire 500 messages at once

```go
const MaxAttempts = 5
const MaxSendsPerCycle = 50 // anti-burst after provider outage
```

A bad post retrying forever is worse than a post not sent — dead-letter isolates the problem without jamming the queue.

---

## 4. Peak-window slotting: timing matters more than content

The scheduler doesn't distribute posts uniformly — it uses **peak windows** based on audience:

| Window | Time |
|--------|------|
| Lunch | 12:00–13:00 |
| Late Afternoon | 17:00–18:00 |
| Night | 20:00–21:00 |

Rules:
- **Minimum 30min interval** between posts in the same group
- Group that exceeded daily quota **reschedules** to next slot instead of losing
- `dtProgramacao` vs `dtExecucao` — execution only when `NOW() >= dtProgramacao`

This is the difference between "post published" and "post seen" — engagement is a function of timing as much as content.

---

## 5. Deterministic scoring with a real cap

The scoring formula has a **9.8 cap, not 10** — and this existed identically on both sides of the .NET→Go port (a test expectation bug documented). Score persisted in a column + index — ranking via `ORDER BY` instead of loading the catalog into RAM.

```sql
-- Before: load everything and sort in memory
SELECT * FROM posts ORDER BY score DESC;

-- After: composite index, only what's needed
CREATE INDEX idx_posts_score ON posts (score DESC, published_at DESC);
SELECT id, title, score FROM posts WHERE score > 5 ORDER BY score DESC LIMIT 50;
```

---

## 6. Self-hosted n8n in production: what actually breaks

n8n is powerful but native nodes are unstable in production. What we learned:

### What works
- **Docker Compose**: n8n + Postgres + Redis
- **Queue/worker pattern**: `splitInBatches` v2 for large batches
- **Credentials via `.env`**: `{{$env.TRELLO_KEY}}` — never hardcoded
- **Attachment downloads** via `Authorization: OAuth` header

### What breaks
- **Unstable native nodes** → HTTP Request node instead (more reliable)
- **Wrong credential fails silently**: `postgres` (not `postgresDb`) — wrong name = workflow "works" but does nothing
- **RAG over resolved cards**: searching Trello history works better than embeddings for this case

---

## 7. Anti-bot scraping: when the public API refuses

Sources that deny public APIs require legitimate reverse engineering:

- **`guest-uuid`**: temporary session for endpoints requiring "login"
- **Sniffed session**: headers and cookies the anti-bot expects
- **Respectful rate limiting**: human delays, not bursts

This isn't about bypassing — it's about accessing data the platform makes available but doesn't document. The ethics lie in not overloading the server and respecting robots.txt.

---

## 8. Mandatory monetization: "fail loudly"

Business rule that became architecture: **post without affiliate tag doesn't go out**. If the link has no monetization, the pipeline fails explicitly — better to fail loudly than publish for free without noticing.

```go
// Link repair: swap localhost/synthetic for real link before sending
if !ehLinkReal(link) {
    return fmt.Errorf("post without monetization: %s", postID)
}
```

---

## Cataloged bugs/gotchas

- **SQLite locks with 2 processes** → WAL + `busy_timeout=5000` + small pool
- **Provider outage causes burst on return** → `MaxSendsPerCycle`
- **`go mod tidy` prunes dependency before import exists** → `go get` after import
- **PowerShell console corrupts UTF-8** → validate in bytes (`E2-80-94`), not by eye
- **`.ps1` always UTF-8 WITH BOM** (PS 5.1)

---

## Results

- Reliable revenue pipeline: no post lost, no duplicate charge
- Scraping that survives anti-bot on sources that deny public APIs
- n8n in production without surprises: queue, retry, right credential
- Dispatch with slotting = engagement optimized by audience window

## Accepted trade-off

Anti-bot scraping is an arms race — what works today may break tomorrow when the platform changes. We accept it because the data's value justifies continuous maintenance; the pipeline is modular enough to swap the scraper without touching the rest.

---

## References

- Post `/blog/orquestracao-pagamentos-multigateway` — same idempotency pattern applied to payments
- Post `/blog/arquitetura-offline-first-sqlite-outbox` — transactional outbox (same root as atomic claim)
