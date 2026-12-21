# Test Report — CS Workshop Hub

**Report Date:** 20 December 2026  
**Environment:** macOS CLI / Node.js v26.15.0 (Static Analysis + Mocked DOM VM Runtime)  
**Browser Automation Status:** Unavailable (`playwright`, `chromium`, `google-chrome` not installed; Chrome `DevToolsActivePort` not active).

---

## 1. Test Summary Matrix

| Suite | Status | Method | Details |
| :--- | :--- | :--- | :--- |
| JS & Service Worker Syntax (17 modules + `sw.js`) | **Passed** | `node --check` | Zero syntax errors |
| CSS Brace Balance (6 files) | **Passed** | Node static check | All `{` and `}` balanced |
| HTML Structural Balance (`index.html`) | **Passed** | Node static check | Balanced `<div>` (29) and `<nav>` (2) |
| JSON & PWA Manifest Validation | **Passed** | `JSON.parse` | Subpath-safe `./index.html` and scope `./` |
| Linux Case-Sensitive Asset Paths | **Passed** | Node filesystem walk | 0 broken or mismatched references across 26 files |
| Service Worker `CORE_ASSETS` Existence | **Passed** | Node filesystem check | All 33 cached assets exist on disk |
| Subpath SW Fetch Isolation (`/CS-Workshop-Hub/`) | **Passed** | Node VM simulation | Sibling repo ignored; offline nav returns `index.html`; missing JS returns `Response.error()` |
| Security / XSS / Link Hygiene | **Passed** | Node static + VM check | 0 real issues; `javascript:`, `data:`, spoofed LinkedIn URLs blocked |
| Cross-Module Workflow 1 (Workshop Lifecycle) | **Passed** | Node VM runtime | Faculty → HOD → Principal → Published → Marketplace / Calendar / AI Finder / Command Search |
| Cross-Module Workflow 2 (Registration) | **Passed** | Node VM runtime | Seat count updated, duplicate blocked, history & notification logged, waitlist auto-promotion verified |
| Cross-Module Workflow 3 (Project Showcase) | **Passed** | Node VM runtime | Project → Wall approval → Passport (`+220 pts`) → Leaderboard → Activity Timeline |
| Cross-Module Workflow 4 (Mentorship) | **Passed** | Node VM runtime | Request → Accepted → Passport & Notification updated |
| Cross-Module Workflow 5 (Challenge Arena) | **Passed** | Node VM runtime | Submission + Winner → Passport & Leaderboard (`+400 pts` exact) |
| Hardware Capability Tiering Matrix (10 profiles) | **Passed** | Node VM simulation | Windows, Intel Mac, Apple Silicon Safari, Budget Laptop, Software GPU, Android, iPhone, iPad, Save-Data, Reduced Motion |
| WebGL Probe Context Release & Modal Reflow | **Passed** | Node VM check | `WEBGL_lose_context` called; `void backdrop.offsetWidth` before `.is-open` |
| Computer Science Motion Suite (IDE, Algorithms, Neural Net, Cyber Shield) | **Passed** | Node VM runtime | Zero WebGL contexts, zero Three.js downloads, exact Python `innovate()` output, 10 viewports (`320px–1920px`) + reduced-motion verified |
| Live Browser Rendering & Visual QA (`320px–1920px`) | **Not Tested** | — | No automated browser available in environment |
| Real Hardware FPS / Touch / GPU Profiling | **Not Tested** | — | Requires physical Chrome / Edge / Firefox / Safari / Android / iPhone / iPad |
| Live Online CDN Load (Three.js, GSAP, Fonts) | **Not Tested** | — | Sandbox has no network access |

---

## 2. Manual Browser Verification Checklist (Post-Deploy)

Before final competition demo or grading, verify live in a browser (`http://127.0.0.1:8765/` locally, then on GitHub Pages):
- [ ] Hard-refresh (`Cmd/Ctrl + Shift + R`) and confirm DevTools **Application → Service Workers** activates `cs-workshop-hub-v5`.
- [ ] Confirm DevTools **Console** has zero runtime errors and Google Fonts load cleanly.
- [ ] Confirm the **Live Coding Hero IDE** (`innovate.py` / `matcher.js` / `campus.sql`), `Run` terminal button, **Algorithm Visualizer** (Bubble Sort / Binary Tree / Graph BFS), **AI Neural Network**, and **Cybersecurity Shield** work smoothly on desktop and mobile (`320px–1920px`).
- [ ] Test resizing across `1920px`, `1440px`, `1366px`, `1024px`, `768px`, `430px`, `390px`, `360px`, and `320px` — check zero horizontal overflow, orbital rings unclipped, and mobile bottom 5-tab bar clear of footer/compare dock.
- [ ] Walk through Faculty Create Workshop → HOD Review Comment → Principal Approve & Publish → Student Register → QR Demo Check-in → Certificate Center → Leaderboard → Reset Demo Data.
- [ ] Toggle DevTools **Network → Offline** and reload under `/CS-Workshop-Hub/` to verify offline fallback.
- [ ] Toggle OS **Reduce Motion** to confirm continuous animations halt cleanly.
