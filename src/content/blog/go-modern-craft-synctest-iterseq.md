---
title: "Go 1.24+ em produção: synctest, swiss tables, os.Root e o craft que importa"
titleEn: "Go 1.24+ in Production: synctest, Swiss Tables, os.Root, and the Craft That Matters"
description: "Padrões Go modernos que usamos em produção: testing/synctest, Swiss Tables runtime, iter.Seq, os.Root anti-path-traversal, e os bugs de concorrência que só E2E pega."
descriptionEn: "Modern Go patterns we use in production: testing/synctest, Swiss Tables runtime, iter.Seq, os.Root anti-path-traversal, and the concurrency bugs only E2E catches."
pubDate: "2026-11-29"
tags: ["Go", "Concorrência", "Testes", "Performance", "Backend"]
---

# Go 1.24+ em produção: synctest, swiss tables, os.Root e o craft que importa

Go não é a linguagem com mais features — é a linguagem com **features certas na hora certa**. Este post cobre o que usamos em produção: o que é hype, o que é real, e os bugs de concorrência que unit test nunca pega.

---

## 1. O que mudou no Go 1.24+ (e o que vale a pena)

| Feature | O que faz | Quando usar |
|---------|-----------|-------------|
| **Swiss Tables** (runtime de maps) | SIMD, ~30% menos memória, lookup ~2x mais rápido | Catálogos grandes em RAM |
| **`iter.Seq` / range-over-func** | Iteradores nativos com `yield`, streaming sem alocar slice inteiro | Processamento de streams |
| **`r.PathValue`** | Roteamento REST nativo no `ServeMux` | API local sem Gin/Chi |
| **`os.Root`** | Sandbox de diretório contra path traversal | Abrir arquivos só dentro de uma raiz |
| **`weak.Pointer`** | Referências fracas para caches não-bloqueantes de GC | Caches em memória |
| **`b.Loop()`** | Idiom moderno de benchmark que elimina armadilhas de `b.N` | Benchmarks corretos |
| **`slog`** | Logging estruturado zero-allocation com handler JSON nativo | Logs estruturados |
| **`tool` directive** | Dependências de ferramenta CLI gravadas no `go.mod` | Adeus `tools.go` hack |

---

## 2. `testing/synctest`: testes determinísticos de timing

O maior problema de testar código concorrente é o **timing flaky**: `time.Sleep` em teste é loteria. Go 1.24 resolve com `testing/synctest` — um bubble de tempo virtual onde `time.Sleep`, `time.After` e timers correm instantaneamente quando não há goroutine bloqueada:

```go
func TestScheduler(t *testing.T) {
    synctest.Test(t, func(t *testing.T) {
        // time.Sleep(5*time.Second) corre instantâneo no bubble
        // goroutines bloqueadas acordam deterministicamente
        scheduler.Start()
        assertJobRan(t)
    })
}
```

**Por que isso importa**: teste de concorrência que depende de timing real é flaky por definição. `synctest` elimina a loteria — o teste roda em milissegundos e é determinístico. Para workers, schedulers e retry loops, é a diferença entre "suite verde" e "suite que falha 1x a cada 20 runs".

---

## 3. `os.Root`: sandbox contra path traversal

Go 1.24 introduziu `os.Root` — um handle de diretório que **garante** que operações de arquivo não escapem da raiz:

```go
root, err := os.OpenRoot("/data/uploads")
// root.Open("../../etc/passwd") → erro garantido
// Não é validação de string — é garantia do runtime
```

Isso substitui o padrão frágil de `filepath.Clean` + `strings.HasPrefix` que todo mundo implementa errado. Para qualquer app que serve arquivos de um diretório (uploads, assets, exports), `os.Root` é a resposta correta — path traversal vira impossibilidade estrutural, não convenção.

---

## 4. Context: a diferença entre ctx de request e ctx de processo

O bug mais caro do projeto inteiro:

```go
// ❌ BUG REAL: derivar ctx de processo de r.Context()
func (e *Engine) Run(ctx context.Context) {
    runCtx := ctx // vem do handler HTTP
    go e.scheduler.run(runCtx) // morre quando handler retorna!
}

// ✅ CORRETO: engine guarda ctx de vida próprio
func (e *Engine) Run() {
    e.runCtx, e.cancel = context.WithCancel(context.Background())
    go e.scheduler.run(e.runCtx) // vive enquanto engine viver
}
```

Go cancela `r.Context()` quando o handler HTTP retorna. Todo run async do scheduler **morria instantaneamente** com `canceled` — e o bug só apareceu em produção porque unit test chamava a função diretamente, sem HTTP.

**Lição universal**: nunca derivar contexto de processo de request HTTP. O ciclo de vida do processo é do engine, não do request.

---

## 5. Concorrência: os bugs que só E2E pega

### Deadlock de canal único

```go
// ❌ BUG: Wait em goroutine com buffer 1 + leitura dupla
exited := make(chan struct{}, 1)
go func() { <-exited }() // lê uma vez
go func() { <-exited }() // lê de novo — deadlock!

// ✅ Lição: resultado de canal único se colhe exatamente UMA vez
// Separar "colher resultado" de "matar + reap"
```

### Erro sentinela vs fmt.Errorf

```go
// ❌ fmt.Errorf puro cai em 400 genérico
return fmt.Errorf("task already running")

// ✅ Erros sentinela de domínio mapeados corretamente
var ErrTaskBusy = errors.New("task busy")
return fmt.Errorf("%w: %s", ErrTaskBusy, taskID)
// Handler: errors.Is(err, ErrTaskBusy) → 409 Conflict
```

---

## 6. Produção Go: as práticas que importam

- **`modernc.org/sqlite`** em vez de `mattn/go-sqlite3` — SQLite em Go puro, **binário único Windows sem CGO**, sem toolchain C
- **`//go:embed`** para assets — UI sem dependência de filesystem em produção
- **`atomic.Uint64`** para sufixos monotônicos — sem mutex, sem race
- **HTTP client com timeout** — nunca `http.Get` sem ctx/timeout em worker
- **`go.mod` com versão de toolchain explícita** — build reproduzível
- **Graceful shutdown** coordenado: server + workers + webview

---

## Resultados

- Testes de concorrência determinísticos via `synctest` — zero flaky
- Path traversal eliminado estruturalmente via `os.Root`
- Binário único Windows, sem runtime, sem instalador
- Concorrência correta em multi-processo sem corrupção de estado

## Trade-off assumido

`modernc.org/sqlite` é mais lento que `mattn/go-sqlite3` (CGO) — aceito pela portabilidade (binário único, sem toolchain C). Para SQLite local em desktop, a diferença é imperceptível.

---

## Referências

- Post `/blog/golang-para-microsservicos-locais` — Go para microsserviços (ângulo diferente)
- Padrões compartilhados com LauncherMultiApp e LicenserJBC
