---
title: "Offline-First Architecture: Syncing Local SQLite with the Cloud via Outbox Pattern"
description: "How to design highly available systems that run with zero local latency and sync data to the cloud resiliently using SQLite and Transactional Outbox."
pubDate: "2026-10-15"
tags: ["Architecture", "SQLite", "Go", "Offline-First", "PostgreSQL"]
---

# Offline-First Architecture: Syncing Local SQLite with the Cloud via Outbox Pattern

In corporate environments and physical points of operation — clinics, warehouses, and points of sale — internet connectivity must never be a single point of failure. If the link drops or suffers latency spikes, the operator cannot be blocked from working.

The traditional approach of having the web or desktop interface talk directly to a cloud API results in:
1. **Perceptible latency**: every click and form waits for the network round-trip (100ms to 500ms).
2. **Operational fragility**: a temporary DNS or cloud failure immediately interrupts local operations.
3. **Wasted resources**: continuous requests keep cloud instances active without real need.

The definitive solution for this scenario is **Offline-First Architecture** anchored on the **Transactional Outbox** pattern.

---

## 1. Local SQLite as the Primary Source of Truth

In the local-first model, the application's primary write database lives on the user's own machine or on the local network server. For this, **SQLite in WAL (Write-Ahead Logging) mode** is unbeatable:

- **Microsecond speed**: reads and writes happen in memory and on local disk via mmap, with no TCP/IP overhead.
- **Efficient concurrency**: multiple simultaneous readers do not block the single writer.
- **Zero infrastructure maintenance**: a single database file, trivial backups, and no external processes to manage.

```sql
-- High-performance configuration for local SQLite
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA foreign_keys = ON;
PRAGMA temp_store = MEMORY;
```

---

## 2. The Transactional Outbox Pattern

The biggest challenge of local systems is ensuring changes propagate to the central cloud database (e.g., PostgreSQL) without losing events and without duplicating data.

If you update the local database and then try an HTTP call, the network can fail **after** the local write, creating an irreversible inconsistency.

The **Transactional Outbox** solves this by integrating the sync queue into the same ACID transaction as the local database:

```sql
-- Transactional outbox table in SQLite
CREATE TABLE sync_outbox (
    id TEXT PRIMARY KEY,
    entity_type TEXT NOT NULL,      -- Ex: 'client', 'appointment'
    entity_id TEXT NOT NULL,
    action TEXT NOT NULL,           -- 'INSERT', 'UPDATE', 'DELETE'
    payload TEXT NOT NULL,          -- JSON with the changed data
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status TEXT DEFAULT 'PENDING',  -- 'PENDING', 'PROCESSING', 'SYNCED', 'FAILED'
    retry_count INTEGER DEFAULT 0
);
CREATE INDEX idx_sync_outbox_pending ON sync_outbox (status, created_at);
```

### Atomic Write (Go Example):

```go
func SalvarRegistroLocal(tx *sql.Tx, registro Registro) error {
    // 1. Persist the business data
    query := `INSERT INTO registros (id, nome, valor, atualizado_em)
              VALUES (?, ?, ?, ?)
              ON CONFLICT(id) DO UPDATE SET nome=excluded.nome, valor=excluded.valor`
    if _, err := tx.Exec(query, registro.ID, registro.Nome, registro.Valor, time.Now()); err != nil {
        return err
    }

    // 2. In the SAME transaction, register the outbox event
    payload, _ := json.Marshal(registro)
    outboxQuery := `INSERT INTO sync_outbox (id, entity_type, entity_id, action, payload)
                   VALUES (?, 'registro', ?, 'UPDATE', ?)`
    if _, err := tx.Exec(outboxQuery, uuid.NewString(), registro.ID, payload); err != nil {
        return err
    }

    // When the transaction commits, if the data was written, the outbox was NECESSARILY written too!
    return tx.Commit()
}
```

---

## 3. Sync Worker and Respect for the Cloud

Sending outbox data to the remote PostgreSQL is done by a background worker. That worker follows three golden rules:

1. **Zero Unnecessary Polling**: If the outbox is empty, the worker does not open cloud connections. This allows serverless instances (like Neon Postgres) to enter suspension (*auto-suspend*), saving hours of compute.
2. **Batching**: Pending events are grouped into packets of 50 to 100 items per request, reducing HTTP/gRPC connection costs.
3. **Idempotency**: Each record has a UUID and a timestamp/version. At the destination (PostgreSQL), an `ON CONFLICT (id) DO UPDATE` operation guarantees that if a batch is resent due to network instability, data remains intact.

```
[ Web / Desktop Interface ]
            │ (Instant write < 1ms)
            ▼
┌───────────────────────────────┐
│   Local SQLite (WAL Mode)     │
│  - Domain tables              │
│  - sync_outbox (Transactional)│
└──────────────┬────────────────┘
               │ (Read by the Worker)
               ▼
┌───────────────────────────────┐
│  Async Worker (Go)            │
│  - Groups batches             │
│  - Handles failures/retries   │
└──────────────┬────────────────┘
               │ (On-demand connection)
               ▼
┌───────────────────────────────┐
│  Remote PostgreSQL (Cloud)    │
│  - Consolidated replica       │
│  - Centralized backup         │
└───────────────────────────────┘
```

---

## Conclusion

Offline-first is not a luxury — it is an operational requirement wherever connectivity is unreliable. The Transactional Outbox pattern gives you exactly-once semantics in practice: local writes are instant and durable, and cloud synchronization happens asynchronously, idempotently, and cost-efficiently. Combined with SQLite WAL locally and a serverless Postgres remotely, you get a system that works offline, scales cheaply, and never loses a record.
