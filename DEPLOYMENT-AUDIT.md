# Deployment & Security Audit — CS Workshop Hub

**Audit Date:** 20 December 2026  
**Project:** CS Workshop Hub — *Learn. Build. Connect. Innovate.* (Technofest 2026–27)  
**Target Hosting:** GitHub Pages (`https://<your-username>.github.io/CS-Workshop-Hub/`)  
**Architecture:** Static HTML5 / CSS3 / Vanilla ES6+ JavaScript / JSON / `localStorage` / Progressive Web App (PWA)

---

## 1. Bundle & Asset Footprint (Measured)

| Category | Size (Bytes) | Size (KB) | Notes |
| :--- | ---: | ---: | :--- |
| HTML (`index.html`) | 14,722 | 14.4 KB | Root entry point, semantic markup, PWA links |
| CSS (6 modular files) | 99,784 | 97.4 KB | Balanced braces, modular tokens/layout/components/dashboards/calendar/motion-3d |
| JavaScript (17 modules + `sw.js`) | 714,063 | 697.3 KB | Classic `defer` scripts under `window.CSHub` (zero framework overhead) |
| JSON (`demo-ecosystem.json` + `manifest.webmanifest`) | 109,869 | 107.3 KB | Mirrored in `js/data.js` for `file://` offline compatibility |
| Images (4 compressed `.jpg` illustrations) | 386,953 | 377.9 KB | Reduced from ~2.2 MB (~82% savings), `loading="lazy" decoding="async"` |
| App Icons (`icon.svg`, `icon-192.png`, `icon-512.png`) | 13,228 | 12.9 KB | Eliminates `favicon.ico` 404 |
| Documentation (`.md`) | 40,167 | 39.2 KB | Excluded from SW cache install |
| **Total Uncompressed** | **1,378,786** | **1,346.5 KB** | **~612 KB zipped** |

---

## 2. Security & Privacy Audit

| Check | Status | Evidence |
| :--- | :--- | :--- |
| `eval()`, `new Function()`, `document.write()` | **PASS** | 0 occurrences across all 18 JS files |
| `target="_blank"` missing `rel="noopener noreferrer"` | **PASS** | 0 occurrences across HTML & JS |
| Insecure `http://` external links | **PASS** | 0 occurrences |
| Hardcoded API keys, tokens, credentials | **PASS** | 0 real secrets (only substring `sk-` false positive inside `#qa-ask-btn`) |
| Dynamic `href`/`src` without `esc()` / `safeUrl()` | **PASS** | 0 findings |
| XSS URL sanitization (`javascript:`, `data:`) | **PASS** | Verified blocked by `utils.safeUrl()` |
| LinkedIn domain spoof check | **PASS** | Verified `https://evil.com/linkedin.com` returns `false` |
| Passwords / payment storage | **PASS** | Password fields never stored; zero real payment gateway |
| Real institutional / staff privacy | **PASS** | Zero invented bios, qualifications, emails, phones, photos, or capacities |

---

## 3. External Runtime Dependencies

| Origin | Resource | Purpose | Offline Fallback |
| :--- | :--- | :--- | :--- |
| `fonts.googleapis.com` / `fonts.gstatic.com` | Inter, Space Grotesk, JetBrains Mono | Typography | System UI sans/mono fallback |
| `cdn.jsdelivr.net` | `three@0.147.0/build/three.min.js` | Optional WebGL Hero (`high` tier desktop only) | Pure-JS Canvas 3D projection |
| `cdn.jsdelivr.net` | `gsap@3.12.5/dist/gsap.min.js` + `ScrollTrigger.min.js` | Optional scroll parallax & staggered reveals | CSS + `IntersectionObserver` |
| `www.sangamnercollege.edu.in` | Official link only | Footer verification link | External user click |

---

## 4. PWA & GitHub Pages Subpath Compatibility (`/CS-Workshop-Hub/`)

- `.nojekyll` present at root (prevents Jekyll ignoring files/folders).
- `index.html` directly at repository root — zero wrapper folder, zero `__MACOSX` or `.DS_Store`.
- All CSS, JS, image, icon, and manifest references are relative and **Linux case-sensitive verified** (`0` broken refs).
- `manifest.webmanifest` uses `"start_url": "./index.html"` and `"scope": "./"`.
- `sw.js` (`cs-workshop-hub-v4`) isolates fetches with `reqUrl.href.startsWith(self.registration.scope)` so sibling repos under the same `github.io` origin never collide, serves `./index.html` offline **only** for `navigate` requests, and returns `Response.error()` for missing sub-resources.
- **Honest disclosure:** A PWA is installable where supported by browsers, but is not automatically a native Android/iOS app store binary.

---

## 5. Honest Frontend-Only Limitations

- `localStorage` data is **local to the current browser/device** and does not sync across students or devices.
- Login/RBAC permissions, institutional approvals, INR fee labels, digital certificates, email/SMS/push alerts, QR scanning, and rule-based AI recommendations are transparent frontend simulations.
- Bump `CACHE_NAME` in `sw.js` whenever publishing future code updates so returning browsers refresh cached files cleanly.

---

## 6. Deployment Steps (Manual GitHub Pages Push)

1. Push the contents inside `/Users/macbookfixer/Documents/CS Workshop/` directly to the `main` branch root of your repository (e.g., `CS-Workshop-Hub`).
2. Open **Settings → Pages → Build and deployment**.
3. Set **Source:** `Deploy from a branch`, **Branch:** `main`, **Folder:** `/ (root)` and click **Save**.
4. After deployment, open `https://<your-username>.github.io/CS-Workshop-Hub/` on desktop and mobile to complete the live browser visual verification checklist in `TEST-REPORT.md`.
