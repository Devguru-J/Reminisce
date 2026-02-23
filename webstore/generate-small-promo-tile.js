const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const out = path.join(__dirname, 'small-promo-tile-440x280.png');
  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0;
    width: 440px;
    height: 280px;
    overflow: hidden;
    font-family: "Avenir Next", "Segoe UI", sans-serif;
    background: radial-gradient(circle at 82% 12%, #90fff0 0%, #d9fff8 28%, #e9f5f3 58%, #dcecf0 100%);
    color: #0f172a;
  }
  .wrap {
    width: 100%;
    height: 100%;
    padding: 16px;
    display: grid;
    grid-template-columns: 1.15fr .85fr;
    gap: 12px;
  }
  .panel {
    border-radius: 14px;
    border: 1px solid #c8d9e5;
    background: rgba(255,255,255,.82);
    box-shadow: 0 14px 28px rgba(2, 6, 23, 0.09);
    padding: 12px;
  }
  .eyebrow {
    font-size: 9px;
    font-weight: 800;
    letter-spacing: .12em;
    color: #0f766e;
    text-transform: uppercase;
    margin-bottom: 8px;
  }
  .brand {
    font-size: 34px;
    line-height: .95;
    font-weight: 900;
    letter-spacing: -0.8px;
    margin-bottom: 8px;
  }
  .sub {
    font-size: 12px;
    line-height: 1.25;
    color: #475569;
    margin-bottom: 10px;
  }
  .cta {
    display: inline-block;
    padding: 7px 10px;
    border-radius: 10px;
    font-size: 10px;
    font-weight: 800;
    color: #fff;
    background: linear-gradient(135deg, #0f766e, #0b4f67);
  }
  .stack { display: grid; gap: 8px; }
  .card {
    border: 1px solid #d3deeb;
    background: #fff;
    border-radius: 10px;
    padding: 8px;
  }
  .title {
    font-size: 11px;
    font-weight: 800;
    margin-bottom: 6px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .meta {
    display: flex;
    justify-content: space-between;
    font-size: 9px;
    color: #64748b;
  }
  .pill {
    display: inline-block;
    border: 1px solid #99f6e4;
    background: #ecfeff;
    color: #115e59;
    border-radius: 999px;
    padding: 2px 6px;
    font-size: 8px;
    font-weight: 800;
    margin-bottom: 6px;
  }
</style>
</head>
<body>
  <div class="wrap">
    <section class="panel">
      <div class="eyebrow">Memory Resurfacing</div>
      <div class="brand">Reminisce</div>
      <div class="sub">Rediscover saved knowledge at the right time.</div>
      <span class="cta">Today to revisit</span>
    </section>
    <section class="stack">
      <article class="card">
        <div class="title">Stitch - Docs</div>
        <span class="pill">Inspiration</span>
        <div class="meta"><span>stitch.withgoogle.com</span><span>1 min</span></div>
      </article>
      <article class="card">
        <div class="title">The Software Shakeout</div>
        <span class="pill">Articles</span>
        <div class="meta"><span>danhock.co</span><span>14 min</span></div>
      </article>
    </section>
  </div>
</body>
</html>`;

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 440, height: 280 } });
  await page.setContent(html, { waitUntil: 'load' });
  await page.screenshot({ path: out, type: 'png' });
  await browser.close();

  console.log(out);
})();
