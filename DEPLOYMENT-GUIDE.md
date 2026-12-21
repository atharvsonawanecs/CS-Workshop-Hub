# Deployment Guide (Local Preview & GitHub Pages)

CS Workshop Hub is a **static frontend-only site** requiring **zero build step**, **zero Node server**, and **zero database setup**.

## 1. Run Locally on Any Device
```bash
cd "/Users/macbookfixer/Documents/CS Workshop"
python3 -m http.server 8765 --bind 127.0.0.1
```
Open `http://127.0.0.1:8765/` and press **`Cmd + Shift + R`** (macOS) or **`Ctrl + Shift + R`** (Windows/Linux) after updates so the Service Worker updates to **`cs-workshop-hub-v11`**.

## 2. Deploy to GitHub Pages
1. Push the contents of this folder directly to the **root** of your GitHub repository's `main` branch (do **not** wrap files inside an extra subfolder, and exclude `.git/`, `.DS_Store`, `__MACOSX`).
   - Confirm `index.html`, `.nojekyll`, `manifest.webmanifest`, `sw.js`, `css/`, `js/`, `data/`, and `assets/` sit at repository root.
2. In GitHub: **Settings → Pages → Source: Deploy from a branch → Branch: `main` / `/ (root)` → Save**.
3. Wait 1–2 minutes for GitHub Pages to publish `https://<username>.github.io/<repo-name>/`.
4. Relative paths (`css/...`, `js/...`, `assets/...`) and subpath-scoped Service Worker (`reqUrl.href.startsWith(self.registration.scope)`) work seamlessly under any repo subpath.

## 3. Post-Deploy Verification Checklist
- Hard-refresh once after updating `sw.js` cache version.
- Check DevTools Console for zero 404s / JS errors.
- Verify `Space Grotesk` and `Inter` Google Fonts load (falls back gracefully to `system-ui` offline).
- Test `#home`, `#ai-finder`, `#workshops`, `#calendar`, `#innovation`, `#projects`, `#community`, `#learning-hub`, and `#login` across phone (`375px`), tablet (`768px`), and desktop (`1440px`).
