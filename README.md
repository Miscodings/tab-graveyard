# 🦴 Tab Graveyard

> Guilt-free tab management. Archive stale tabs automatically, find them with AI, restore any tab instantly.

---

## What it does

Most tab managers just hide your tabs. Tab Graveyard actually closes them — and gives you superpowers to get them back.

- **Auto-archive** — Tabs you haven't visited in X days are silently archived and closed. No prompts, no decisions.
- **Full snapshots** — The page text is compressed and saved locally. You can read what a page said even if the site goes down.
- **AI clustering** — An on-device ONNX model groups your archived tabs into topic clusters ("React Tutorials", "Trip Planning", "Medical Research") automatically.
- **Ghost Engine** — The standout feature. When you visit a page that's semantically similar to something you archived, a subtle banner appears: *"You looked at something like this 3 weeks ago — want it back?"* Runs entirely on-device. Zero API calls.
- **Graveyard view** — A full-page dark UI to browse, search, and restore any archived tab.
- **Weekly digest** — A Chrome notification showing how many tabs you archived and never needed. The slow psychological nudge toward closing tabs fearlessly.

Everything runs locally. No servers, no accounts, no telemetry.

---

## Screenshots

| Graveyard | Ghost Engine |
|---|---|
| ![Graveyard](store-assets/screenshot-1-graveyard.html) | ![Ghost](store-assets/screenshot-2-ghost.html) |

---

## Tech stack

| Layer | Technology |
|---|---|
| Extension framework | [WXT](https://wxt.dev) ~0.18 (MV3) |
| UI | React 18 + TypeScript |
| AI embeddings | [@xenova/transformers](https://github.com/xenova/transformers.js) — `all-MiniLM-L6-v2` ONNX, runs in offscreen document |
| Storage | IndexedDB via [idb](https://github.com/jakearchibald/idb) + `chrome.storage.local` |
| Compression | [lz-string](https://github.com/pieroxy/lz-string) (50–90% smaller snapshots) |
| Clustering | Custom k-means with cosine distance |
| Build | Vite 5 via WXT |

---

## Getting started

### Requirements
- Node.js ≥ 18 (tested on v22.2)
- Chrome 116+

### 1. Install dependencies
```bash
npm install
```

### 2. Generate icons
```bash
node scripts/generate-icons.mjs
```

### 3. Download the AI model (~25 MB, one time)
```bash
npm run download-model
```

This downloads the quantized `all-MiniLM-L6-v2` ONNX model from Hugging Face into `public/models/`. The model is excluded from the repo due to its size — you must run this step before building.

### 4. Build
```bash
npm run build
```

Output is in `.output/chrome-mv3/`.

### 5. Load in Chrome
1. Open `chrome://extensions/`
2. Enable **Developer mode**
3. Click **Load unpacked** → select `.output/chrome-mv3/`

### Development (hot reload)
```bash
npm run dev
```

---

## Project structure

```
src/
├── entrypoints/
│   ├── background.ts          # Service worker — archival, ghost matching, clustering
│   ├── content/               # Content script + Ghost Engine banner (Shadow DOM)
│   ├── offscreen/             # ONNX embedding model runner
│   ├── popup/                 # Extension popup (React)
│   ├── graveyard/             # Full-page graveyard UI (React)
│   └── options/               # Settings page (React)
├── shared/
│   ├── types.ts               # All TypeScript interfaces + message map
│   ├── constants.ts           # App-wide constants and defaults
│   ├── cosine.ts              # Cosine similarity
│   └── kmeans.ts              # K-means++ with cosine distance + cluster labeling
├── lib/
│   ├── db/                    # IndexedDB layer (idb)
│   ├── storage/               # chrome.storage wrappers
│   └── messaging.ts           # Typed message passing
└── utils/
    ├── time.ts                # Relative/absolute date formatting
    ├── domain.ts              # URL helpers + exclusion matching
    ├── ids.ts                 # UUID generation
    └── compression.ts         # lz-string wrappers

scripts/
├── download-model.mjs         # Fetches ONNX model from Hugging Face
└── generate-icons.mjs         # Generates PNG icons via sharp

store-assets/                  # Chrome Web Store screenshots + promo tile
public/
└── icons/                     # Extension icons (16, 32, 48, 128px)
```

---

## How the AI pipeline works

```
Tab becomes stale
  → content script extracts page text
  → lz-string compresses full text → stored as snapshot
  → offscreen document embeds title + first 2000 chars (all-MiniLM-L6-v2)
  → 384-dim float32 vector stored in IndexedDB
  → k-means re-clusters all archived tabs
  → tab is closed

User navigates to a page
  → content script sends title + first 500 chars to service worker
  → service worker embeds the text via offscreen document
  → cosine similarity against every stored embedding (in-memory, ~1ms per 1000 tabs)
  → if best match score > threshold (default 0.82) → Ghost banner appears
```

---

## Settings

| Setting | Default | Description |
|---|---|---|
| Stale threshold | 14 days | Archive tabs older than this |
| Ghost threshold | 82% | Similarity score to trigger ghost banner |
| Max clusters | 10 | Maximum AI topic clusters |
| Weekly digest | On | Chrome notification with weekly stats |
| Auto-archive | On | Background archival every hour |
| Excluded domains | See below | Sites never auto-archived |

**Default excluded domains:** `mail.google.com`, `calendar.google.com`, `docs.google.com`, `notion.so`, `figma.com`

---

## Privacy

All processing is local. The AI model runs in your browser via WebAssembly. No tab data, embeddings, or page content ever leaves your device.

The only external network request is the one-time model download from Hugging Face during setup.

[Full privacy policy →](https://miscodings.github.io/tab-graveyard/store-assets/)

---

## License

MIT
