# How to capture the store assets

All files are pre-sized. One command captures each screenshot perfectly.

## Screenshots (1280×800 each)

Open each HTML file in Chrome, then press **F12** to open DevTools.
Press **Ctrl+Shift+P**, type `capture full`, select **"Capture full size screenshot"**.
Chrome saves a PNG automatically to your Downloads folder.

| File | Screenshot name |
|---|---|
| `screenshot-1-graveyard.html` | The main graveyard view |
| `screenshot-2-ghost.html` | Ghost banner on a webpage |
| `screenshot-3-popup.html` | Popup with feature callouts |
| `screenshot-4-options.html` | Settings page |

Rename the downloaded files to `screenshot-1.png`, `screenshot-2.png`, etc.

## Promo tile (440×280)

Open `promo-tile.html` in Chrome.
F12 → Ctrl+Shift+P → **"Capture full size screenshot"**.

## Store icon (128×128)

Open `store-icon.html` in Chrome.
F12 → Ctrl+Shift+P → **"Capture full size screenshot"**.

## Privacy policy URL

You need to host `privacy-policy.html` somewhere public. Easiest options:

**Option A — Netlify Drop (30 seconds, free forever):**
1. Go to https://app.netlify.com/drop
2. Drag the `privacy-policy.html` file onto the page
3. Netlify gives you a URL like `https://random-name.netlify.app`
4. That's your privacy policy URL

**Option B — GitHub Pages:**
1. Create a new public GitHub repo (e.g. `tab-graveyard-privacy`)
2. Upload `privacy-policy.html` and rename it to `index.html`
3. Go to Settings → Pages → Deploy from main branch
4. Your URL: `https://yourusername.github.io/tab-graveyard-privacy/`

## Chrome Web Store listing copy

**Short description (132 chars max):**
Archive stale tabs automatically. Search by meaning. Restore any tab instantly. 100% local AI — no data leaves your device.

**Detailed description:**
Tab Graveyard silently archives tabs you haven't visited in X days, compresses and saves the full page text, organizes everything into AI-generated topic clusters, and lets you search and restore any tab instantly.

The Ghost Engine watches every page you visit and whispers "you looked at something like this 3 weeks ago" when it finds a match — running entirely on-device with no API calls.

Features:
• Auto-archive stale tabs (configurable threshold, default 14 days)
• Full page snapshots — compressed and saved locally forever
• AI topic clustering — "React Tutorials", "Trip Planning", "Medical Research"
• Ghost Engine — on-device semantic similarity using all-MiniLM-L6-v2 ONNX model
• Beautiful dark graveyard view with search, cluster browser, and tab detail panel
• Weekly digest notification showing how many tabs you archived and never needed
• 100% private — zero telemetry, zero servers, all AI runs in your browser
