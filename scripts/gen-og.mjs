// Gera public/og.png (1200x630) no estilo neobrutal via Playwright.
// Uso: node scripts/gen-og.mjs
import { chromium } from 'playwright';

const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    width: 1200px; height: 630px;
    background: #FFF6E5;
    font-family: 'Segoe UI', Arial, sans-serif;
    display: flex; flex-direction: column; justify-content: center;
    padding: 60px;
    border: 12px solid #111;
  }
  .tag {
    display: inline-block; align-self: flex-start;
    background: #FFD23F; border: 4px solid #111; border-radius: 8px;
    padding: 8px 20px; font-size: 22px; font-weight: 800;
    letter-spacing: 2px; text-transform: uppercase; margin-bottom: 28px;
  }
  h1 {
    font-size: 96px; font-weight: 900; color: #111; line-height: 1.02;
    letter-spacing: -2px; margin-bottom: 20px;
  }
  h1 span { color: #2563EB; }
  p { font-size: 30px; color: #444; max-width: 900px; line-height: 1.35; }
  .url { margin-top: 40px; font-size: 26px; font-weight: 700; color: #111;
    background: #fff; border: 4px solid #111; border-radius: 8px;
    padding: 12px 24px; display: inline-block; align-self: flex-start; }
</style></head>
<body>
  <div class="tag">Portfolio · Engenharia de Software</div>
  <h1>Juliano <span>BC</span></h1>
  <p>Sistemas escaláveis, offline-first e pipelines de automação. Go, TypeScript, arquitetura distribuída.</p>
  <div class="url">julianobc.vercel.app</div>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.screenshot({ path: 'public/og.png', type: 'png' });
await browser.close();
console.log('public/og.png gerado (1200x630)');
