const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const outDir = path.join(__dirname, 'screenshots');
fs.mkdirSync(outDir, { recursive: true });

const baseCss = `
  :root {
    --bg: #e8f5f2;
    --ink: #0f172a;
    --muted: #51607a;
    --line: #c8d4e2;
    --brand: #0f766e;
    --brand-2: #0b4f67;
    --card: #ffffff;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    width: 1280px;
    height: 800px;
    overflow: hidden;
    font-family: "Avenir Next", "Segoe UI", sans-serif;
    color: var(--ink);
    background: radial-gradient(circle at top right, #b8fff0, transparent 42%), var(--bg);
  }
  .frame { padding: 28px; width: 100%; height: 100%; }
  .hero {
    display: grid;
    grid-template-columns: 1.2fr 1fr;
    gap: 24px;
    height: 100%;
  }
  .panel {
    background: #ffffffd6;
    border: 1px solid #d7e4ed;
    border-radius: 24px;
    box-shadow: 0 24px 48px rgba(2, 6, 23, 0.08);
    padding: 22px;
  }
  h1 { margin: 0; font-size: 56px; letter-spacing: -1.1px; line-height: 1.05; }
  h2 { margin: 0; font-size: 30px; }
  p { margin: 0; color: var(--muted); }
  .eyebrow { font-size: 14px; font-weight: 700; color: #0f766e; margin-bottom: 12px; text-transform: uppercase; letter-spacing: .08em; }
  .cta {
    margin-top: 22px;
    background: linear-gradient(135deg, var(--brand), var(--brand-2));
    border: 0;
    color: #fff;
    border-radius: 14px;
    padding: 14px 20px;
    font-weight: 800;
    font-size: 18px;
    display: inline-block;
  }
  .kpis { margin-top: 18px; display: grid; grid-template-columns: repeat(3,1fr); gap: 10px; }
  .kpi { background: #f8fbff; border: 1px solid #dde8f2; border-radius: 12px; padding: 10px; }
  .kpi b { font-size: 22px; display: block; }

  .cards { display: grid; grid-template-columns: repeat(2,1fr); gap: 14px; margin-top: 14px; }
  .card { border: 1px solid var(--line); border-radius: 14px; overflow: hidden; background: var(--card); }
  .thumb { height: 132px; background: linear-gradient(130deg, #cfe9ff, #ffe7d6); }
  .thumb.alt { background: linear-gradient(130deg, #dad7ff, #c8fff3); }
  .content { padding: 12px; }
  .title { font-size: 24px; font-weight: 800; margin-bottom: 8px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .meta { color: #5b6c86; font-size: 18px; display: flex; justify-content: space-between; }
  .pill { display:inline-block; border-radius:999px; padding:4px 10px; font-weight:700; font-size:14px; margin: 8px 0; border:1px solid #93e5d8; background:#eafffa; color:#0f766e; }
  .note { margin-top: 8px; color: #334155; font-size: 16px; }

  .toolbar { display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; }
  .tabs { display:grid; grid-template-columns: repeat(4,1fr); gap:8px; margin: 10px 0 14px; }
  .tab { border:1px solid #d3dfeb; border-radius:10px; padding:8px 10px; text-align:center; font-weight:700; background:#fff; }
  .tab.active { border-color:#0f766e; color:#0f766e; background:#edfffb; }

  .overlay {
    position: relative;
    height: 100%;
    display: grid;
    place-items: center;
    background: linear-gradient(120deg, #10243f, #111827);
  }
  .save-card {
    width: 760px;
    background: #fff;
    border: 1px solid #dce7f2;
    border-radius: 20px;
    padding: 24px;
  }
  .save-title { color:#0f766e; font-size:46px; font-weight:900; margin-bottom:8px; }
  .field { margin-top:12px; }
  .label { font-size:20px; font-weight:800; margin-bottom:6px; }
  .input, .select, .textarea {
    width:100%; border:1px solid #cbd5e1; border-radius:12px; padding:12px 14px; font-size:24px;
  }
  .textarea { min-height: 96px; }
  .actions { margin-top:14px; display:flex; justify-content:flex-end; gap:10px; }
  .btn { border:0; border-radius:12px; padding:10px 18px; font-size:22px; font-weight:800; }
  .btn.ghost { background:#eef2f7; }
  .btn.main { background:#0f766e; color:#fff; }
`;

function pageTemplate(inner) {
  return `<!doctype html><html><head><meta charset="utf-8" /><style>${baseCss}</style></head><body>${inner}</body></html>`;
}

const scenes = [
  {
    name: '01-value-proposition.png',
    html: pageTemplate(`
      <div class="frame">
        <div class="hero">
          <div class="panel">
            <div class="eyebrow">Memory Resurfacing Extension</div>
            <h1>Save less. Revisit more.</h1>
            <p style="font-size:24px; margin-top:14px;">Reminisce helps you rediscover saved knowledge at the right time instead of losing it in bookmark folders.</p>
            <div class="kpis">
              <div class="kpi"><b>Today Feed</b><span>Priority resurfacing</span></div>
              <div class="kpi"><b>Local First</b><span>chrome.storage.local</span></div>
              <div class="kpi"><b>Fast Save</b><span>Overlay + Context menu</span></div>
            </div>
            <div class="cta">Install Reminisce</div>
          </div>
          <div class="panel">
            <div class="toolbar"><h2>Today to revisit</h2><span style="font-size:18px;color:#5d6d88;">3 items</span></div>
            <div class="cards">
              <article class="card"><div class="thumb"></div><div class="content"><div class="title">Stitch - Docs</div><span class="pill">Inspiration</span><div class="meta"><span>stitch.withgoogle.com</span><span>1 min</span></div></div></article>
              <article class="card"><div class="thumb alt"></div><div class="content"><div class="title">The Software Shakeout</div><span class="pill">Articles</span><div class="meta"><span>danhock.co</span><span>14 min</span></div></div></article>
            </div>
          </div>
        </div>
      </div>
    `)
  },
  {
    name: '02-save-overlay.png',
    html: pageTemplate(`
      <div class="overlay">
        <div class="save-card">
          <div class="save-title">Saved to Reminisce ✓</div>
          <div style="font-size:22px;color:#64748b;">Stitch - Docs</div>
          <div class="field"><div class="label">Auto Tags</div><span class="pill">design</span><span class="pill">inspiration</span></div>
          <div class="field"><div class="label">Collection</div><div class="select">Inspiration</div></div>
          <div class="field"><div class="label">Add note...</div><div class="textarea">Use this for onboarding flow references.</div></div>
          <div class="actions"><button class="btn ghost">Cancel</button><button class="btn main">Save</button></div>
        </div>
      </div>
    `)
  },
  {
    name: '03-tabs-and-search.png',
    html: pageTemplate(`
      <div class="frame">
        <div class="panel" style="height:100%;">
          <div class="toolbar">
            <div>
              <h2 style="font-size:52px;">Reminisce</h2>
              <p style="font-size:24px;">Resurface what matters</p>
            </div>
            <div class="cta" style="margin-top:0;">Save current page</div>
          </div>
          <div class="input" style="font-size:28px;">Search by memory...</div>
          <div class="tabs">
            <div class="tab active">Today</div><div class="tab">Queue</div><div class="tab">Library</div><div class="tab">Starred</div>
          </div>
          <div class="cards" style="grid-template-columns:repeat(3,1fr);">
            <article class="card"><div class="thumb"></div><div class="content"><div class="title">White-Collar Apocalypse</div><span class="pill">Reading Queue</span><div class="meta"><span>weightythoughts.com</span><span>21 min</span></div></div></article>
            <article class="card"><div class="thumb alt"></div><div class="content"><div class="title">Design System Checklist</div><span class="pill">Dev</span><div class="meta"><span>github.com</span><span>9 min</span></div></div></article>
            <article class="card"><div class="thumb"></div><div class="content"><div class="title">AI Product Notes</div><span class="pill">Articles</span><div class="meta"><span>medium.com</span><span>6 min</span></div></div></article>
          </div>
        </div>
      </div>
    `)
  },
  {
    name: '04-custom-collections.png',
    html: pageTemplate(`
      <div class="frame">
        <div class="hero">
          <div class="panel">
            <div class="eyebrow">Collection Management</div>
            <h1 style="font-size:46px;">Create your own memory categories</h1>
            <p style="font-size:22px; margin-top:12px;">Build custom collections for your workflow and reassign saved items anytime.</p>
            <div class="kpis" style="grid-template-columns:1fr 1fr;">
              <div class="kpi"><b>Create</b><span>Add new collections</span></div>
              <div class="kpi"><b>Delete</b><span>Clean up categories</span></div>
              <div class="kpi"><b>Reassign</b><span>Per-item collection switch</span></div>
              <div class="kpi"><b>Filter</b><span>View by collection</span></div>
            </div>
          </div>
          <div class="panel">
            <div class="input" style="font-size:20px;">Create collection: "Launch Research"</div>
            <div style="height:10px"></div>
            <div class="collection" style="display:grid;gap:8px;">
              <div class="kpi" style="display:flex;justify-content:space-between;align-items:center;"><span>Reading Queue</span><span style="color:#991b1b;">Delete</span></div>
              <div class="kpi" style="display:flex;justify-content:space-between;align-items:center;"><span>Inspiration</span><span style="color:#991b1b;">Delete</span></div>
              <div class="kpi" style="display:flex;justify-content:space-between;align-items:center;"><span>Launch Research</span><span style="color:#991b1b;">Delete</span></div>
            </div>
            <div style="height:14px"></div>
            <article class="card"><div class="thumb alt"></div><div class="content"><div class="title">Trend Report</div><div class="meta"><span>Collection</span><span>Launch Research</span></div></div></article>
          </div>
        </div>
      </div>
    `)
  },
  {
    name: '05-local-first-privacy.png',
    html: pageTemplate(`
      <div class="frame">
        <div class="hero" style="grid-template-columns: 1fr 1fr;">
          <div class="panel" style="display:flex;flex-direction:column;justify-content:center;">
            <div class="eyebrow">Local-first by design</div>
            <h1 style="font-size:52px;">Your memory data stays in your browser</h1>
            <p style="font-size:23px; margin-top:14px;">Reminisce stores memories in chrome.storage.local so you can keep personal knowledge private and fast.</p>
            <div class="cta">No backend required</div>
          </div>
          <div class="panel" style="display:grid;gap:10px;align-content:start;">
            <div class="kpi"><b>Stored locally</b><span>Title, note, tags, collection, timestamps</span></div>
            <div class="kpi"><b>Resurfacing score</b><span>Prioritizes what you should revisit</span></div>
            <div class="kpi"><b>Delete anytime</b><span>Remove items or undo instantly</span></div>
            <div class="kpi"><b>Built for recall</b><span>Not just another bookmark archive</span></div>
          </div>
        </div>
      </div>
    `)
  }
];

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

  for (const scene of scenes) {
    await page.setContent(scene.html, { waitUntil: 'load' });
    await page.screenshot({ path: path.join(outDir, scene.name), type: 'png' });
  }

  await browser.close();
  console.log(`Generated ${scenes.length} screenshots in ${outDir}`);
})();
