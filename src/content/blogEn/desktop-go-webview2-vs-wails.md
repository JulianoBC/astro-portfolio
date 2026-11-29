---
title: "Desktop Apps in Go Without Wails or Electron: WebView2 + Local Server"
description: "Why we chose jchv/go-webview2 directly over an existing local HTTP server — less dependency, same native window, and the 3 bugs everyone pays for."
pubDate: "2026-11-29"
tags: ["Go", "Desktop", "WebView2", "Windows", "Architecture"]
---

# Desktop Apps in Go Without Wails or Electron: WebView2 + Local Server

We needed a native Windows desktop window for internal tools — license panel, launcher, lab console — for non-technical users. Requirements: lightweight, no Electron, no runtime installation, with an embedded local server.

The architecture decision wasn't obvious. This post documents why we chose **`jchv/go-webview2` directly** instead of Wails — and the 3 bugs everyone pays for on this path.

---

## 1. WebView2 vs Wails: when each wins

| Criterion | Wails | `go-webview2` direct |
|-----------|-------|----------------------|
| Coupling | Full framework, complex build tags | Minimal library, you control everything |
| Learning curve | Need to learn Wails | Just need to know it's a webview |
| Existing local server | Must adapt to Wails model | **The app was already a web server — the window is just a wrapper** |
| UI also serves browser/mobile | No (webview only) | **Yes — same UI serves desktop, browser, and LAN** |
| Dependency | Entire Wails | Only `jchv/go-webview2` |

**The decision**: the Go app was already a local HTTP server with admin routes. Using Wails meant rewriting the presentation layer for its model. Using `go-webview2` directly meant adding **a window wrapper** over the existing server — less dependency, same visual result.

---

## 2. The architecture: local server + window wrapper

```
┌─────────────────────────────────────┐
│   WebView2 Window (UI)              │
│   HTML/CSS/JS served locally        │
└──────────────┬──────────────────────┘
               │ HTTP localhost
               ▼
┌─────────────────────────────────────┐
│   Local Go Server                   │
│   - Admin routes                    │
│   - Webhook receiver                │
│   - Business logic                  │
│   - SQLite/local state              │
└─────────────────────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│   Systray + Single-instance         │
│   - Tray icon                       │
│   - Takeover on 2nd launch          │
└─────────────────────────────────────┘
```

The same binary serves:
- **Desktop** via WebView2 window
- **Browser** via local URL (`localhost:PORT`)
- **Mobile/LAN** via local IP — same UI, different endpoint

---

## 3. The 3 bugs everyone pays for

### Bug 1: `EnvironmentCompleted` with `env nil` panicked

On first run, WebView2 creates a new user-data-folder. The `EnvironmentCompleted` callback can arrive with `env == nil` — and the code assumed non-nil:

```go
// ❌ Panic on first run
webviewEnv.OnEnvironmentCompleted(func() {
    w := webview.NewWindow()
    w.Run() // env nil → panic
})

// ✅ Correct handling
webviewEnv.OnEnvironmentCompleted(func() {
    if env == nil { /* fallback to browser */ return }
    // ...
})
```

### Bug 2: Default profile changes per exe name

WebView2 uses `%AppData%/<exe-name>` as default profile. Changing the executable name = **new profile** = cookies and session disappear on every build.

**Fix**: `WebViewOptions.DataPath` fixed at `<data-dir>/webview2` — profile persists across restarts and independent of binary name.

### Bug 3: `w.Run()` forgotten = window freezes

The WebView2 message pump **must run in a dedicated goroutine**. Forgetting `w.Run()` or calling it in the wrong goroutine = window freezes or process silently dies.

```go
// ✅ Correct pattern
go func() {
    w := webview.NewWindow()
    w.Run() // message pump — doesn't take down the HTTP server
}()
```

---

## 4. Single-instance takeover

Pattern for local tools that run a web server and open a browser:

- Single instance via mutex/port
- Second launch **takes over** the first (takeover) instead of failing or duplicating
- Port reuse without conflict; closes old version on new open
- **No CDN** — 100% local UI works on offline/closed machines

This is what separates "internal tool that works" from "tool that opens 3 windows and locks the port".

---

## 5. Concrete case: license panel

LicenserJBC runs as:
- Local HTTP server (admin routes)
- WebView2 window (UI)
- Systray (tray icon)
- Webhook receiver (payment → license)

The same binary serves the desktop panel and local API for the launcher to consume via IPC. State in versionable `licenser.json` + keys in separate repo — same supply-chain architecture as the licensing post.

---

## Results

- Native desktop app **without Electron, without Wails, without installed runtime**
- Single UI serving desktop, browser, and LAN
- Single Windows binary, ~10-18MB, <50MB RAM idle
- Persistent profile, browser fallback, single-instance takeover

## Accepted trade-off

`go-webview2` is less documented than Wails — lower curve but more silent bugs (message pump, env nil). We accepted it because the app was already a web server and the alternative was rewriting the presentation layer.

---

## References

- Post `/blog/apps-desktop-leves-com-wails-go` — Wails vs Electron comparison (different angle)
- Skill `desktop-webview2-go` documents the complete pattern
- Case `/cases/licensing-launcher` — system using this pattern
