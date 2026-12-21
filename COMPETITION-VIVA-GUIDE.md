# Competition Judge Evaluation & Technical Viva Guide (`cs-workshop-hub-v12`)

> **Honesty Rule:** Scores below reflect verified code/architecture evidence in this repository. Physical browser visual QA (`320px–1920px`) was **not** executed automatically in this session (Chrome `DevToolsActivePort` unavailable), so live-runtime visual marks remain conservatively capped until the student verifies them in Chrome/Edge/mobile.

---

## 1. Strict Evidence-Based Rubric Evaluation (100 Marks)

| Category | Max | Evidence-Based Estimate | Strengths Verified | Honest Weaknesses / Gaps | High-Impact Priority Before Judging |
| --- | :---: | :---: | --- | --- | --- |
| **UI/UX** | 20 | **17 / 20** | Official 17-color palette tokenized in `css/tokens.css`; 12 WCAG AA contrast pairs ≥ 4.5:1; `Space Grotesk` + `Inter`; cohesive light surfaces + dark navy IDE; 21 bespoke topic SVGs replacing mismatched stock images. | Live multi-viewport visual check (`320px–1920px`) not yet confirmed via automated browser; hero panel is tall on small phones. | Hard-refresh & inspect mobile `375px` hero spacing and table scrolling on a real phone before demo day. |
| **Creativity** | 15 | **13.5 / 15** | Equal **CS + Mathematics + Electronics** triad, animated interdisciplinary pipeline, zero-WebGL interactive concept labs (Algorithm, Calculus/Matrix/Probability, Logic Gate/Oscilloscope/IoT), simulated QR + Skill Passport. | Sample data is dense; judges see "DEMO" badges across many items. | Highlight 1 live flow end-to-end (e.g., switch Match Engine from `Math` → `Electronics`, then toggle Logic Gate `A`/`B`). |
| **Functionality & Responsiveness** | 15 | **12.5 / 15** | Zero-backend CRUD across Workshops, Calendar, Reminders, Projects/Ideas, Community Q&A, Mentor Connect, Learning Hub (`Recently Viewed`), Opportunity Radar search/details, QR duplicate guard, Leaderboard live point sync; Node VM suite passed `exit 0`. | Physical Chrome/Safari mobile touch check pending; `localStorage` data is single-browser only (inherent static constraint). | Test every tab and modal once on desktop Chrome + one Android/iOS phone before presenting. |
| **Prompt Engineering** | 15 | **13 / 15** | `PROMPT-ENGINEERING-LOG.md` & iterative architecture upgrades preserved existing features across audits, palette refinement, interdisciplinary expansion, and security checks. | Prompt log should be updated by the student to record exact final prompt iterations used. | Add your final prompt reflections to `PROMPT-ENGINEERING-LOG.md` before submission. |
| **Technical Implementation & GitHub** | 10 | **9 / 10** | Clean classic-script modular `window.CSHub` architecture (`18` JS modules, `6` CSS files), centralized `store.js`, corruption recovery, non-destructive migration, XSS escaping (`esc()`), subpath-scoped PWA `sw.js` (`v12`), zero secrets/absolute paths. | No automated Playwright/CI test workflow yet; earlier ZIP artifact predates `v12`. | Push latest root files to GitHub `main` and confirm live GitHub Pages URL returns zero 404s. |
| **AI Usage & Individual Contribution** | 10 | **Pending Student Input** | Transparent `AI-USE-DECLARATION.md` + honest rule-based engine disclosure (never claims external AI API). | Judges evaluate **your own** personal edits, design choices, and understanding — AI cannot fabricate this score. | Fill in your exact personal contributions & AI-assisted vs manual edits in `AI-USE-DECLARATION.md`. |
| **Live Demonstration & Viva** | 15 | **Pending Live Delivery** | Prepared architecture, limitations, and 3-minute demo flow below. | Depends entirely on student rehearsal and clear explanation of trade-offs. | Rehearse the 3-minute flow twice without rushing. |

---

## 2. 3-Minute Live Competition Demo Sequence
1. **0:00–0:35 (Home & Identity):** Point out *"Where Code Meets Mathematics and Electronics"*, official Sangamner College leadership/venues, and **transparent Demo Notice**.
2. **0:35–1:15 (Innovator Match Engine):** Show **Interdisciplinary** run → switch domain to **Mathematics** or **Electronics** → click **`▶ Run Engine`** → point out 6-step line highlight, deterministic rule explanation, persisted **Execution History**, and click **`Explore Match →`**.
3. **1:15–1:50 (Concept Labs):** Open **2×2 Matrix Transform** slider (`det(A)`) and **Logic Gate Simulator** (toggle `A`/`B` to turn LED ON/OFF).
4. **1:50–2:25 (Dynamic Cross-Module Flow):** Register for a workshop → show **seat count drop**, **Notification bell increment**, **Calendar Agenda/Timeline**, and **Student Skill Passport + Leaderboard live points update**.
5. **2:25–3:00 (Role Demo & Transparency):** Switch to **HOD / Principal** dashboard to show approvals & live analytics, then close honestly on **Frontend-Only Limitations**.

---

## 3. High-Probability Technical Viva Questions & Answers

1. **Why use `localStorage` and Vanilla JS instead of React or a backend?**  
   *Answer:* GitHub Pages hosts static files only. Classic `defer` Vanilla JS modules under `window.CSHub` require zero build step, load fast offline/via `file://`, and cleanly demonstrate centralized state (`store.js`), event-driven updates (`events.js`), and cross-module logic (`engine.js`).
2. **Is the "AI Workshop Finder" real AI?**  
   *Answer:* No — and we disclose this clearly in the UI. It is a **deterministic rule-based JavaScript engine** (`ai-engine.js`) parsing natural-language tokens, domain, budget, mode, level, and skills with transparent additive weights.
3. **How do you prevent XSS when rendering user input into `innerHTML`?**  
   *Answer:* Every user-controlled string passes through `utils.esc()` escaping `&`, `<`, `>`, `"`, and `'`. External links pass through `safeUrl()` allowing only `http:` / `https:` (and `isValidLinkedInUrl()` checks hostnames strictly).
4. **How do you handle corrupted `localStorage` data?**  
   *Answer:* `store.load()` wraps `JSON.parse()` in `try/catch`, checks `version === 1`, falls back cleanly to seed defaults on corruption, and runs non-destructive backfills for newly added collections (`venues`, `matchHistory`, `recentlyViewedResources`, Math/Electronics records).
5. **What happens if two workshops overlap at the same campus venue?**  
   *Answer:* `js/venues.js` parses start/end times into minutes and detects overlapping ranges on the same `venueId` + `date`, raising live warning banners in the modal, Calendar, and Venue Management dashboard.
6. **Is Demo Login secure authentication?**  
   *Answer:* No. It simulates 7 role experiences locally to demonstrate UX workflows; passwords are never stored, and real institutional deployment would require server-side authentication and database RBAC (e.g., PostgreSQL + Row Level Security).
7. **How does the Service Worker stay safe on a GitHub Pages subpath (`/CS-Workshop-Hub/`)?**  
   *Answer:* `sw.js` uses relative `./` paths in `CORE_ASSETS`, scopes fetch interception with `reqUrl.href.startsWith(self.registration.scope)`, and returns `Response.error()` instead of `index.html` when static JS/CSS/images are missing offline.

---

## 4. Student Self-Declaration Reminder (Do Not Fabricate)
Before presenting, manually verify and customize in **`AI-USE-DECLARATION.md`**:
- Which AI tool(s) assisted you (prompt design, layout refinement, debugging)
- Which decisions, testing, content verification, and final edits **you** made personally
- Any known limitations you will disclose upfront to judges
