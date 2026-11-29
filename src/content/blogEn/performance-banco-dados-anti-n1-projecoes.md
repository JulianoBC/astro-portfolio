---
title: "Database Performance: Eliminating N+1 Bottlenecks and Optimizing Projections"
description: "Identify and fix the main performance mistakes in ORMs and SQL queries: the N+1 problem, Lazy Loading traps, and the impact of data-specific projections."
pubDate: "2026-07-25"
tags: ["SQL", "Database", "Performance", "Architecture", "Backend"]
---

# Database Performance: Eliminating N+1 Bottlenecks and Optimizing Projections

In corporate applications, most slowness reported by end users is not caused by server CPU or the frontend framework: **the bottleneck almost always lies in inefficient database queries**.

Two mistakes are responsible for over 80% of performance degradations:
1. The **N+1** query problem caused by Lazy Loading in ORMs.
2. Indiscriminate use of **`SELECT *`** on tables with dozens of columns or long text fields.

Below, we analyze how these problems occur in practice and how to eliminate them in software architecture.

---

## 1. The Silent N+1 Problem

Imagine you need to list 100 orders with the associated customer name. In code with Lazy Loading enabled (common in misconfigured Entity Framework, Hibernate, Prisma, or GORM):

```csharp
// ❌ ANTI-PATTERN: fires 1 initial query + 100 individual queries
var pedidos = dbContext.Pedidos.Take(100).ToList(); // 1 query: SELECT * FROM Pedidos LIMIT 100

foreach (var p in pedidos)
{
    // Each iteration, the ORM intercepts the property and runs a separate query!
    Console.WriteLine($"{p.Numero}: {p.Cliente.Nome}"); // +100 queries: SELECT * FROM Clientes WHERE Id = ?
}
// Total: 101 connections and round-trips to the database!
```

If the latency between the application server and the database is a modest 5ms, just the round-trip overhead adds more than **500ms** of wait for the user, on top of exhausting the database connection pool.

### The Solution: Mandatory Eager Loading

The solution is requiring related entities to be loaded in the same query via `JOIN` or `INCLUDE`:

```csharp
// ✅ CORRECT: 1 single optimized query with JOIN
var pedidos = dbContext.Pedidos
    .Include(p => p.Cliente)
    .Take(100)
    .ToList();
```

---

## 2. The Devastating Impact of `SELECT *` Without Projection

Another common vice in APIs is returning the full database entity to the view layer:

```sql
-- ❌ Inefficient: loads dozens of columns, audit fields, TEXT and BLOB fields
SELECT * FROM Atendimentos WHERE st_ativo = true;
```

Accumulated negative impacts:
1. **Memory Consumption in the Database**: The database must allocate buffer memory to read heavy columns the screen will never display.
2. **Wasted Network Egress**: If a table has JSON history or long clinical notes, you may be transferring 50KB per row instead of 500 bytes. On clouds with egress billing (like AWS or Neon), this inflates the bill unnecessarily.
3. **No Index-Only Scans**: If a query needs only 3 columns and all are present in the index, the database **never touches the table on disk**. With `SELECT *`, a table read is mandatory.

### The Solution: Direct Projection with DTOs

Always explicitly project only the fields the client consumes:

```csharp
// ✅ Explicit projection in C# (.Select) mapping directly to the DTO
var lista = await dbContext.Atendimentos
    .Where(a => a.StAtivo)
    .Select(a => new AtendimentoResumoDto
    {
        Id = a.Id,
        TxNomePaciente = a.Paciente.TxNome,
        DtAtendimento = a.DtAtendimento,
        VlTotal = a.VlTotal
    })
    .Take(50)
    .ToListAsync();
```

The ORM translates this to:

```sql
SELECT a.id, p.tx_nome, a.dt_atendimento, a.vl_total
FROM atendimentos a
INNER JOIN pacientes p ON p.id = a.paciente_id
WHERE a.st_ativo = true
LIMIT 50;
```

---

## 3. Architecture Guidelines for High Performance

To shield your applications from database regressions:

1. **Disable global Lazy Loading**: Ensure accessing unloaded navigation properties throws an explicit error in development, forcing the developer to declare the `Include`.
2. **Mandatory Pagination**: Never run an open `.ToList()` or `SELECT` without a `LIMIT / OFFSET` clause or cursor-based pagination (*keyset pagination*).
3. **EXPLAIN ANALYZE Inspection**: Before approving new routes, inspect execution plans to identify *Sequential Scans* on tables with more than 10,000 records and create composite indexes focused on the most frequent filters.

---

## Conclusion

Fast systems do not depend on expensive servers: they depend on smart queries. Eliminating N+1 and projecting data consciously reduces API response times by up to **90%**, while extending the lifespan of any database infrastructure.
