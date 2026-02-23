const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const out = path.join(__dirname, 'marquee-promo-tile-1400x560.png');
  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0;
    width: 1400px;
    height: 560px;
    overflow: hidden;
    font-family: "Avenir Next", "Segoe UI", sans-serif;
    background:
      radial-gradient(circle at 86% 8%, #9dfff2 0%, #e2fff8 26%, transparent 46%),
      linear-gradient(120deg, #d9eef1 0%, #ecf5f7 48%, #e3edf3 100%);
    color: #0f172a;
  }
  .wrap {
    width: 100%;
    height: 100%;
    padding: 28px;
    display: grid;
    grid-template-columns: 1.15fr .85fr;
    gap: 18px;
  }
  .left {
    border: 1px solid #cddbe8;
    border-radius: 24px;
    background: rgba(255,255,255,.80);
    box-shadow: 0 24px 48px rgba(2, 6, 23, 0.10);
    padding: 28px;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  .eyebrow {
    font-size: 14px;
    letter-spacing: .14em;
    text-transform: uppercase;
    color: #0f766e;
    font-weight: 800;
    margin-bottom: 12px;
  }
  .brand {
    font-size: 86px;
    line-height: .92;
    letter-spacing: -1.5px;
    font-weight: 900;
    margin: 0 0 10px;
  }
  .headline {
    font-size: 34px;
    line-height: 1.15;
    font-weight: 800;
    margin: 0 0 14px;
  }
  .sub {
    font-size: 22px;
    line-height: 1.3;
    color: #4f5f79;
    margin: 0 0 18px;
    max-width: 92%;
  }
  .actions { display: flex; gap: 10px; align-items: center; }
  .cta {
    display: inline-block;
    background: linear-gradient(135deg, #0f766e, #0b4f67);
    color: #fff;
    border-radius: 14px;
    padding: 13px 20px;
    font-weight: 900;
    font-size: 20px;
  }
  .badge {
    display: inline-block;
    border: 1px solid #93e5d8;
    background: #ecfffb;
    color: #0f766e;
    border-radius: 999px;
    padding: 8px 14px;
    font-size: 14px;
    font-weight: 800;
  }

  .right {
    border: 1px solid #d2dfeb;
    border-radius: 22px;
    background: rgba(255,255,255,.88);
    box-shadow: 0 20px 42px rgba(2, 6, 23, 0.08);
    padding: 18px;
    display: grid;
    gap: 12px;
    align-content: start;
  }
  .toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .toolbar .title { font-size: 26px; font-weight: 900; }
  .toolbar .meta { font-size: 15px; color: #5d6c86; }
  .tabs {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
  }
  .tab {
    border: 1px solid #d1dcea;
    border-radius: 10px;
    background: #fff;
    text-align: center;
    padding: 7px 8px;
    font-size: 13px;
    font-weight: 800;
  }
  .tab.active {
    border-color: #0f766e;
    color: #0f766e;
    background: #edfffb;
  }
  .cards {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }
  .card {
    border: 1px solid #d4dfec;
    border-radius: 12px;
    overflow: hidden;
    background: #fff;
  }
  .thumb { height: 120px; background: linear-gradient(130deg, #d2ebff, #ffe6d7); }
  .thumb.alt { background: linear-gradient(130deg, #dfd8ff, #ccfff2); }
  .content { padding: 10px; }
  .content .name {
    font-size: 18px;
    font-weight: 900;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    margin-bottom: 6px;
  }
  .pill {
    display: inline-block;
    border: 1px solid #9af4e5;
    background: #e9fffb;
    color: #0f766e;
    border-radius: 999px;
    padding: 3px 9px;
    font-size: 11px;
    font-weight: 800;
    margin-bottom: 6px;
  }
  .meta2 {
    display: flex;
    justify-content: space-between;
    font-size: 12px;
    color: #60708b;
  }
</style>
</head>
<body>
  <div class="wrap">
    <section class="left">
      <div class="eyebrow">Memory Resurfacing Extension</div>
      <h1 class="brand">Reminisce</h1>
      <h2 class="headline">Save less. Revisit more.</h2>
      <p class="sub">Turn forgotten bookmarks into resurfaced knowledge with a local-first Today feed designed for real recall.</p>
      <div class="actions">
        <span class="cta">Today to revisit</span>
        <span class="badge">Local-first · No backend</span>
      </div>
    </section>
    <section class="right">
      <div class="toolbar">
        <div class="title">Today to revisit</div>
        <div class="meta">3 items</div>
      </div>
      <div class="tabs">
        <div class="tab active">Today</div>
        <div class="tab">Queue</div>
        <div class="tab">Library</div>
        <div class="tab">Starred</div>
      </div>
      <div class="cards">
        <article class="card">
          <div class="thumb"></div>
          <div class="content">
            <div class="name">Stitch - Docs</div>
            <span class="pill">Inspiration</span>
            <div class="meta2"><span>stitch.withgoogle.com</span><span>1 min</span></div>
          </div>
        </article>
        <article class="card">
          <div class="thumb alt"></div>
          <div class="content">
            <div class="name">The Software Shakeout</div>
            <span class="pill">Articles</span>
            <div class="meta2"><span>danhock.co</span><span>14 min</span></div>
          </div>
        </article>
      </div>
    </section>
  </div>
</body>
</html>`;

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1400, height: 560 } });
  await page.setContent(html, { waitUntil: 'load' });
  await page.screenshot({ path: out, type: 'png' });
  await browser.close();

  console.log(out);
})();
