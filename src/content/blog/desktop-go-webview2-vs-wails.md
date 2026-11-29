---
title: "App desktop em Go sem Wails nem Electron: WebView2 + servidor local"
titleEn: "Desktop Apps in Go Without Wails or Electron: WebView2 + Local Server"
description: "Por que escolhemos jchv/go-webview2 direto sobre um servidor HTTP local já existente — menos dependência, mesma janela nativa, e os 3 bugs que todo mundo paga."
descriptionEn: "Why we chose jchv/go-webview2 directly over an existing local HTTP server — less dependency, same native window, and the 3 bugs everyone pays for."
pubDate: "2026-11-29"
tags: ["Go", "Desktop", "WebView2", "Windows", "Arquitetura"]
---

# App desktop em Go sem Wails nem Electron: WebView2 + servidor local

Precisávamos de janela desktop nativa no Windows para ferramentas internas — painel de licenças, launcher, console de laboratório — para usuários não técnicos. Os requisitos: leve, sem Electron, sem instalação de runtime, com servidor local embutido.

A decisão de arquitetura não foi óbvia. Este post documenta por que escolhemos **`jchv/go-webview2` direto** em vez de Wails — e os 3 bugs que todo mundo paga nesse caminho.

---

## 1. WebView2 vs Wails: quando cada um vence

| Critério | Wails | `go-webview2` direto |
|----------|-------|----------------------|
| Acoplamento | Framework completo, build tags complexos | Biblioteca mínima, você controla tudo |
| Curva de aprendizado | Precisa aprender Wails | Só precisa saber que é um webview |
| Servidor local existente | Precisa adaptar para o modelo Wails | **O app já era um servidor web — a janela é só um wrapper** |
| UI serve também browser/mobile | Não (webview só) | **Sim — mesma UI serve desktop, navegador e LAN** |
| Dependência | Wails inteiro | Só `jchv/go-webview2` |

**A decisão**: o app Go já era um servidor HTTP local com rotas admin. Usar Wails significaria reescrever a camada de apresentação para o modelo dele. Usar `go-webview2` direto significava adicionar **um wrapper de janela** sobre o servidor que já existia — menos dependência, mesmo resultado visual.

---

## 2. A arquitetura: servidor local + janela wrapper

```
┌─────────────────────────────────────┐
│   Janela WebView2 (UI)              │
│   HTML/CSS/JS servido localmente    │
└──────────────┬──────────────────────┘
               │ HTTP localhost
               ▼
┌─────────────────────────────────────┐
│   Servidor Go local                 │
│   - Rotas admin                     │
│   - Webhook receiver                │
│   - Lógica de negócio               │
│   - SQLite/estado local             │
└─────────────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│   Systray + Single-instance         │
│   - Ícone na bandeja                │
│   - Takeover na 2ª execução         │
└─────────────────────────────────────┘
```

O mesmo binário serve:
- **Desktop** via janela WebView2
- **Navegador** via URL local (`localhost:PORT`)
- **Mobile/LAN** via IP local — a UI é a mesma, só muda o endpoint

---

## 3. Os 3 bugs que todo mundo paga

### Bug 1: `EnvironmentCompleted` com `env nil` panicava

Na primeira execução, o WebView2 cria um user-data-folder novo. O callback `EnvironmentCompleted` pode chegar com `env == nil` — e o código assumia não-nil:

```go
// ❌ Panic na primeira execução
webviewEnv.OnEnvironmentCompleted(func() {
    w := webview.NewWindow()
    w.Run() // env nil → panic
})

// ✅ Tratamento correto
webviewEnv.OnEnvironmentCompleted(func() {
    if env == nil { /* fallback para navegador */ return }
    // ...
})
```

### Bug 2: Perfil padrão muda por nome de exe

O WebView2 usa `%AppData%/<nome-do-exe>` como perfil padrão. Mudar o nome do executável = **perfil novo** = cookies e sessão somem a cada build.

**Fix**: `WebViewOptions.DataPath` fixo em `<data-dir>/webview2` — perfil persiste entre restarts e independente do nome do binário.

### Bug 3: `w.Run()` esquecido = janela congela

O message pump do WebView2 **precisa rodar em goroutine dedicada**. Esquecer `w.Run()` ou chamar no goroutine errado = janela congela ou processo morre silenciosamente.

```go
// ✅ Padrão correto
go func() {
    w := webview.NewWindow()
    w.Run() // message pump — não derruba o servidor HTTP
}()
```

---

## 4. Single-instance takeover

Padrão para ferramentas locais que sobem servidor web e abrem navegador:

- Instância única por mutex/porta
- Segunda execução **assume** a primeira (takeover) em vez de falhar ou duplicar
- Reuso de porta sem conflito; fecha versão antiga ao abrir nova
- **Sem CDN** — UI 100% local funciona em máquina offline/fechada

Isso é o que separa "ferramenta interna que funciona" de "ferramenta que abre 3 janelas e trava a porta".

---

## 5. Caso concreto: painel de licenças

O LicenserJBC roda como:
- Servidor HTTP local (rotas admin)
- Janela WebView2 (UI)
- Systray (ícone na bandeja)
- Webhook receiver (pagamento → licença)

O mesmo binário serve painel desktop e API local para o launcher consumir via IPC. Estado em `licenser.json` versionável + chaves em repo separado — a mesma arquitetura de supply-chain do post de licenciamento.

---

## Resultados

- App desktop nativo **sem Electron, sem Wails, sem runtime instalado**
- UI única servindo desktop, navegador e LAN
- Binário único Windows, ~10-18MB, <50MB RAM em repouso
- Perfil persistente, fallback para navegador, single-instance takeover

## Trade-off assumido

`go-webview2` é menos documentado que Wails — a curva é menor mas os bugs são mais silenciosos (message pump, env nil). Aceitamos porque o app já era um servidor web e a alternativa era reescrever a camada de apresentação.

---

## Referências

- Post `/blog/apps-desktop-leves-com-wails-go` — comparativo Wails vs Electron (ângulo diferente)
- Skill `desktop-webview2-go` documenta o padrão completo
- Case `/cases/licensing-launcher` — sistema que usa este padrão
