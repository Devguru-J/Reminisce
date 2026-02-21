# Reminisce

A local-first Chrome extension for **memory resurfacing**.

Most people save useful articles and never return to them. Reminisce is built to solve that by ranking and resurfacing saved knowledge in a **Today to revisit** feed instead of acting like a simple bookmark list.

## Why Reminisce

- Save content quickly from any page
- Add memory context right at save time (note, favorite, collection)
- Auto-tag and auto-collect content with lightweight rules
- Revisit old knowledge with a score-driven resurfacing algorithm
- Stay local-first: all data in `chrome.storage.local` (no backend)

## Core Product Flow

1. User finds useful content.
2. Clicks **Save to Reminisce** (floating button, context menu, or popup action).
3. Overlay opens in page context (Shadow DOM) with note/favorite/collection controls.
4. Extension extracts metadata and stores/upserts item locally.
5. Popup recalculates revisit scores and surfaces the best items in **Today**.

## Key Features

### Save UX (in-page overlay)

- Floating Save button on pages
- Shadow DOM UI to avoid page CSS/layout conflicts
- Keyboard shortcuts:
  - `Enter`: save
  - `Escape`: cancel
- Click outside to close
- Auto tags + suggested collection prefilled

### Smart Auto Processing

On save, extension computes:

- Metadata: title, description, image, favicon, domain
- `cleanedTitle` heuristics (strip noisy site suffix patterns)
- `readingTime` from content text (`words / 200 WPM`)
- Rule-based tags (e.g. `github -> dev, code`, `youtube -> video`, news domain -> `news`)
- Suggested collection (e.g. `Watch later`, `Dev`, `Inspiration`, `Articles`, default `Reading Queue`)

### Resurfacing Algorithm

Every popup open triggers score recalculation.

```text
score =
(daysSinceSaved * 0.6)
+ (starred ? 15 : 0)
+ (neverOpened ? 20 : 0)
+ (daysSinceLastOpen * 0.8)
+ (recentTagInterestBoost)
```

`recentTagInterestBoost` adds `+10` when similar tags were saved recently.

### Popup Experience

Tabs:

- `Today` (default): resurfaced by highest revisit score
- `Queue`: never opened items
- `Library`: all memories
- `Starred`: favorites only

Card actions:

- Open item in new tab (tracks `lastOpenedAt`)
- Star toggle (rescoring impact)
- Delete with Undo toast
- Undo and dismiss behaviors supported

### Memory Search

Search targets:

- `title`
- `domain`
- `tags`
- `note`
- relative time terms like `today`, `last week`, `this week`

## Data Model

Each saved item uses this shape:

```ts
{
  id: string;              // stable hash of normalized URL
  url: string;
  title: string;
  description: string;
  image: string | null;
  favicon: string | null;
  domain: string;
  tags: string[];
  collection: string;
  note: string;
  readingTime: number;
  savedAt: number;
  lastOpenedAt: number | null;
  starred: boolean;
  revisitScore: number;
}
```

## Architecture

### `background.js`

- Context menu registration (`Save to Reminisce`)
- Message hub for save/get/toggle/delete/restore/opened events
- URL deduplication + upsert
- Revisit score recalculation and persistence

### `contentScript.js`

- Metadata extraction from live page
- Floating Save button injection
- Shadow DOM overlay rendering and interactions
- Save payload dispatch to background

### `popup.js` + `popup.html` + `popup.css`

- Tabbed resurfacing UI
- Search/filter/sort logic
- Card rendering and actions
- Undo toast flow and state updates

### `utils.js`

- URL normalization and stable hashing
- Domain/title processing
- Reading-time estimate
- Tag and collection inference
- Search matching helpers

### `storage.js`

- `chrome.storage.local` wrapper
- CRUD helpers for memory items
- Upsert merge and dedupe behavior

### `revisitScore.js`

- Score formula and recompute helpers

## Tech Stack

- Chrome Extension Manifest V3
- Vanilla JavaScript + CSS
- No framework
- No backend
- Local persistence via `chrome.storage.local`

## Project Structure

```text
.
├── manifest.json
├── background.js
├── contentScript.js
├── popup.html
├── popup.js
├── popup.css
├── utils.js
├── storage.js
├── revisitScore.js
├── image.png
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

## How to Load (Development)

1. Open Chrome and go to `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked**.
4. Select this folder (`reminisce`).
5. Pin the extension from the puzzle menu.

## How to Test

1. Open any article page.
2. Click floating **Save to Reminisce**.
3. Add note/star/collection and save.
4. Open popup and verify item appears in `Today`.
5. Open card and check it leaves `Queue` (tracks `lastOpenedAt`).
6. Toggle star and confirm ranking impact.
7. Delete item, test `Undo`, and test toast dismiss.
8. Save same URL again and verify upsert (no duplicate new item).
9. Restart browser and confirm data persists.

## Current Limitations (MVP)

- Rule-based tagging is intentionally simple
- No sync across devices/accounts (local-only)
- No full-text semantic search model yet

## Privacy

- Data stays local in browser storage
- No external server calls for memory data
- No tracking pipeline implemented

## Roadmap Ideas

- Better tagging via local ML heuristics
- Daily resurfacing notifications
- Reading streak and spaced repetition tuning
- Import/export utilities
- Optional encrypted sync

## Contributing

Contributions and issue reports are welcome.

Recommended contributions:

- scoring experiments for better recall
- new tag/domain heuristics
- UI polish and accessibility improvements
- test coverage for save/search/resurface flows

## License

MIT. See `LICENSE`.

## Deployment Docs

- Privacy policy: `PRIVACY.md`
- Release checklist: `RELEASE_CHECKLIST.md`
- Store copy template: `STORE_LISTING_TEMPLATE.md`
- Change history: `CHANGELOG.md`
