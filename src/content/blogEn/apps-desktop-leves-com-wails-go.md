---
title: "Creating Ultra-Light Desktop Apps with Wails (Go + Web)"
description: "Why Wails is the modern alternative to Electron for building desktop tools with rich web interfaces and native Go performance."
pubDate: "2026-08-30"
tags: ["Wails", "Go", "Desktop", "Performance", "Webview"]
---

# Creating Ultra-Light Desktop Apps with Wails (Go + Web)

Desktop application development has always faced a historical dilemma:
- **Native languages (C++, C#, Rust)**: Offer excellent performance and low memory consumption, but building modern, fluid, responsive interfaces is usually slow and laborious.
- **Electron (JavaScript/Node.js)**: Lets you use modern web technologies (HTML, CSS, React, Vue), but packages an entire Chromium browser instance and Node.js into every executable.

The Electron result is widely known to users: executables weighing over 150MB to download and consuming **300MB to 600MB of RAM at idle**.

**Wails** emerges as the ideal balance point: **Web-technology frontend + native Go backend**.

---

## 1. How Wails Works Under the Hood

Unlike Electron, Wails **does not bundle a browser** into the executable. Instead, it leverages the native rendering engine already present in the user's operating system:

- **Windows**: Microsoft Edge WebView2 (Windows 10/11's native Chromium engine)
- **macOS**: Apple's native WebKit
- **Linux**: WebKitGTK

The backend is compiled directly to native machine code with Go. Wails establishes an ultra-high-speed IPC (Inter-Process Communication) bridge between Go and the web rendering layer.

```
┌──────────────────────────────────────────────┐
│             VISUAL INTERFACE                 │
│     HTML5 / CSS / Astro / TypeScript         │
│          (Rendered via WebView)              │
└──────────────────────┬───────────────────────┘
                       │
       Bidirectional IPC Bindings in Go
                       │
┌──────────────────────▼───────────────────────┐
│              GO BACKEND                      │
│  - Real concurrency with Goroutines          │
│  - Embedded local SQLite                     │
│  - Direct OS API and file access             │
└──────────────────────────────────────────────┘
```

---

## 2. Practical Comparison: Wails vs. Electron

| Metric | Electron | Wails (Go + Web) |
| :--- | :--- | :--- |
| **Installer Size** | ~120MB - 200MB | **~10MB - 18MB** |
| **Idle RAM Consumption** | 250MB - 450MB | **25MB - 50MB** |
| **Startup Time** | 2s to 5s | **< 0.5s (instant)** |
| **Backend Language** | JavaScript (Node.js) | Native compiled Go |
| **Access to Real Threads** | Limited (Worker Threads) | Full (Goroutines) |

---

## 3. Automatic Strict Typing Between Go and TypeScript

One of Wails' most productive features is automatic TypeScript binding generation. When you declare a method on Go's main struct, the Wails compiler exports typed signatures for the frontend:

```go
// backend/app.go
package main

type StatusSistema struct {
    Online          bool   `json:"online"`
    ItensPendentes  int    `json:"itensPendentes"`
    UsoMemoriaMB    uint64 `json:"usoMemoriaMB"`
}

func (a *App) ObterStatus() StatusSistema {
    var m runtime.MemStats
    runtime.ReadMemStats(&m)
    return StatusSistema{
        Online:         true,
        ItensPendentes: 0,
        UsoMemoriaMB:   m.Alloc / 1024 / 1024,
    }
}
```

In the frontend (TypeScript), the function can be imported and executed with autocompletion and compile-time type validation:

```typescript
// frontend/src/index.ts
import { ObterStatus } from '../wailsjs/go/main/App';

async function carregarDashboard() {
  const status = await ObterStatus();
  console.log(`Current usage: ${status.usoMemoriaMB} MB`);
}
```

---

## 4. Ideal Use Cases

Wails is the perfect choice for:
1. **Sync tools and local daemons** with an administrative control panel.
2. **Software for physical points of operation** (clinics, stores, offices) that need embedded SQLite and offline operation.
3. **Developer utilities and system monitors** that need to stay open in the taskbar (*system tray*) all day without devouring the user's memory.

---

## Conclusion

Building modern desktop software no longer requires choosing between the ease of web development and respect for machine resources. With **Wails and Go**, you deliver fast, elegant applications with nearly imperceptible hardware consumption.
