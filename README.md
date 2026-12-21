# CS Workshop Hub — Technofest 2026–27

**Tagline:** *Learn. Build. Connect. Innovate.*  
**Institution:** Sangamner Nagarpalika Arts, D. J. Malpani Commerce and B. N. Sarda Science College (Empowered Autonomous), Sangamner, Maharashtra, India  
**Department:** Department of Computer Science  
**Event:** Individual Competition Entry — Technofest 2026–27

---

## 1. Project Objective

CS Workshop Hub is a unified **frontend-only Interdisciplinary Academic Innovation Platform** supporting **Computer Science**, **Mathematics**, and **Electronics** equally — connecting institutional leadership, faculty, students (FY BCS to MCA), guest speakers, industry experts, and alumni on one accessible, static **GitHub Pages** website (`cs-workshop-hub-v11`).

## Documentation Index
- [FEATURES.md](FEATURES.md) — Complete module-by-module feature inventory
- [PROJECT-ARCHITECTURE.md](PROJECT-ARCHITECTURE.md) — Script load order, stylesheets & PWA structure
- [DATA-STRUCTURE.md](DATA-STRUCTURE.md) — Centralized `localStorage` state schema
- [USER-ROLES-AND-DEMO-PERMISSIONS.md](USER-ROLES-AND-DEMO-PERMISSIONS.md) — 7 demo roles & simulated permissions matrix
- [DEPLOYMENT-GUIDE.md](DEPLOYMENT-GUIDE.md) — Local preview & GitHub Pages setup
- [FRONTEND-LIMITATIONS.md](FRONTEND-LIMITATIONS.md) — Honest frontend-only prototype disclosures
- [TEST-REPORT.md](TEST-REPORT.md) — Automated verification output & manual QA checklist
- [COMPETITION-VIVA-GUIDE.md](COMPETITION-VIVA-GUIDE.md) — Strict judge rubric evaluation, 3-minute demo flow & viva Q&A

Ecosystem Journey:  
`DISCOVER → LEARN → PARTICIPATE → COLLABORATE → BUILD → SHOWCASE → CONNECT → GROW`

---

## 2. Completed Modules

1. **Public Website (12-Section Landing Page)** — Hero, Department Introduction, AI Workshop Finder preview, Upcoming Workshops, Featured Projects, Innovation Wall, Faculty & Expert section, Student Achievements preview, Live & Recorded Learning, Announcements, Alumni & Industry connections, Contact & Footer.
2. **AI Workshop Finder** — Natural-language query parser + multi-factor rule-based recommendation engine with match scores, explanations, skill growth tags, and next-workshop suggestions.
3. **Workshop Marketplace, Campus Venues & 2-Day Schedule** — 15 categories, Free (₹0) and Paid (INR demo) filtering, price cap, Online/Offline/Hybrid mode, Meet/Zoom/Teams labels, eligibility, duration, level, language, certificate and **venue-wise filters**, side-by-side comparison (up to 3 tracks), bookmarks, detail modal with Campus Venue card, local registration validation, **Campus Venues** upcoming schedules tab, and Day 01 / Day 02 timetable.
4. **Campus Venue Management Module** — Dedicated official venue options (`Kaushalya Bhavan – Classrooms`, `Kaushalya Bhavan – Computer Labs`, `Sai Baba Hall`, `B.Ed Hall`) with editable capacity/location/availability (no invented seat counts), dropdown selection while creating/scheduling workshops, live **demo scheduling conflict warnings** on overlapping time slots, venue filter in the **Event Calendar**, and a full **Venue Management** page for Principal, HOD, and Admin dashboards.
5. **Workshop Calendar & Smart Reminder System** — Dedicated `#calendar` page with **Monthly**, **Weekly**, **Upcoming List**, and **Previous Events** views; category/venue/mode/status filters; visual event-category indicators; cross-source venue conflict alerts; role-gated event creation, editing, and cancellation (demo mode); `#reminders` **Reminder Center** (`1 day before`, `12 hours before`, `1 hour before`, or `Custom`, edit/complete/cancel); enhanced **Notification Center** (All/Unread/History filters, per-item mark read, mark all read, clear all); and deep integration into Student, Faculty, HOD, Principal, Guest, and Admin dashboards. All reminders and notifications are in-app `localStorage` demo features only (no push, email, or SMS).
6. **Computer Science-Inspired Mobile-First Motion Engine (`js/experience-3d.js` + `css/motion-3d.css`)** — Zero-WebGL, battery-friendly pure HTML/CSS/SVG visualizations tailored to Computer Science across every phone (`320px–430px`), tablet, and desktop: **Interactive Live Coding IDE & Terminal** (`innovate.py`, `matcher.js`, `campus.sql` with live `Run` output), **Interactive Algorithm Visualizer** (Bubble Sort bars, Binary Search Tree In-Order traversal, Graph BFS shortest path), **AI Neural Network Signal Flow** (`#home` & `#ai-finder`), **Cybersecurity Shield & Hygiene Card**, touch-safe desktop-only subtle card tilt, scroll-triggered counters, and optional lazy-loaded **GSAP 3.12.5 + ScrollTrigger** on desktop (`prefers-reduced-motion` compliant).
7. **Global Search & Command Palette (`⌘K` / `Ctrl+K`)** — `js/ui-command.js` searches Workshops, Projects, Mentors, Events, Challenges, Campus Venues, Learning Resources, Opportunities, and Announcements with quick actions and full keyboard navigation (`↑`/`↓`/`Enter`/`Esc`).
8. **Six Advanced Innovation Modules** (no duplicates — overlapping features unified cleanly!):
   - **Student Skill & Innovation Passport** (upgrades the existing Student Dashboard Passport with technical & soft skill proficiency meters, 3D floating badges, JSON export, and print stylesheet)
   - **Innovation Challenge Arena** (`#innovation` / `#arena` — 6 categories, deadlines, demo submissions, evaluation criteria, demo scores, winner placeholders)
   - **Workshop QR Check-in Demo** (`#qr` — deterministic SVG QR-style pattern, simulated check-in toggle, live attendee count, attendance history & chart; explicitly marked frontend simulation)
   - **Mentor Connect & Expert Office Hours** (`#community` → `Mentor Connect` / `#mentors` — uses exact supplied faculty names with zero invented bios/contact/photos, plus Alumni/Industry demo slots and office hour booking)
   - **Innovation Leaderboard** (`#leaderboard` — 3D elevated podium, category filters, progress bars, trend deltas; explicitly labelled fictional DEMO DATA)
   - **Campus Activity Timeline** (`#timeline` — unified feed combining workshops, guest lectures, challenges, college events, and announcements with date/category filters)
9. **Workshop Feedback Insights** — Star distribution and average rating analytics (`DEMO DATA`) integrated into `#about` alongside the preserved 5-star feedback form.
10. **Event-Driven Dynamic Engine (`js/events.js` + `js/engine.js`)** — Pub/Sub event bus (`workshop:created`, `workshop:published`, `workshop:deleted`, `registration:created`, `waitlist:promoted`, `project:approved`, `challenge:submitted`, `mentor:requested`, `attendance:checked-in`, `achievement:unlocked`, `score:updated`, `notification:created`, `state:reset`) paired with an Action-Response Animation Manager (3D enter/exit/flash cards, QR scan sweep + success ring, orbiting mentor dot, celebration particle burst, 3D badge-unlock toast). Includes live derived analytics (`computeAnalytics()`), animated SVG circular progress rings (`charts.progressRing`), Hero live counters + floating live activity feed, and automatic `localStorage` recovery.
11. **Project Showcase & Innovation Wall** — 12 project categories, 7 lifecycle stages (`Idea → Showcase`), full demo CRUD (submit/edit/delete/approve for Innovation Wall/request mentor), appreciation counter, mentor feedback, GitHub/demo links, LinkedIn caption share, and editorial Innovation Wall gallery.
12. **Community Hub**:
    - Student Q&A Forum (7 categories, upvotes, bookmarks, Faculty Answer / Mentor Answer / Accepted Answer labels)
    - AI Team Finder (transparent rule-based teammate matching)
    - Opportunity Radar (9 categories; zero invented URLs or fake deadlines)
    - Alumni Network (manual LinkedIn URL entry, mentorship requests)
    - Campus Problem Bank (7 local-impact categories, `Problem → Demo Day` workflow)
    - Guest Speaker Showcase (8 guest categories, pending/demo labels)
13. **Learning Hub & Live Sessions** — Recorded library (search, topic filter, saved toggle, optional local YouTube embed preview) and Live Sessions (`Upcoming`, `Live Now`, `Completed`, Google Meet / Zoom / Teams links with honest unconfigured guards).
14. **Announcements, Notifications Drawer & Event Calendar** — Slide-over local demo notification center (with individual delete, mark read, mark all read, clear all) and interactive monthly/weekly Event Calendar views.
15. **About, Archive & Feedback** — Institutional profile, leadership (`Dr. Arun Gaikwad`, `Prof. Shivaji Pansare`), 4 faculty/staff cards (`Prof. Sitaram Kawade`, `Dipa Gite`, `Vinita Deshmukh`, `Harshal Pawase` — no invented bios/qualifications/photos), Workshop Archive lightbox with official empty-state toggle, and 5-star demo feedback form.
16. **Separate Demo Login Gateway (7 Roles)** — Dedicated role-branded login interfaces with username/password fields (never stored), show/hide toggle, remember-role checkbox, forgot-password hint, and demo instructions.
17. **Role-Based Dashboards (Demo Mode)**:
    - **Principal Command Center** (`Dr. Arun Gaikwad`) — KPIs, **College Achievement Wall**, Approval Requests with **Review Comments**, SVG live analytics + progress rings, **6 Executive Reports** (Monthly, Semester, Faculty, Participation, Achievements, Feedback — JSON + print), Feedback Insights, and institutional announcements.
    - **HOD Dashboard** (`Prof. Shivaji Pansare`) — Workshop approval pipeline (`Draft → Submitted → HOD Review → Principal Approval → Published`) with **Review Comments**, **Faculty Workload Planner** (editable demo hours, zero invented figures), project review, guest invitation creator, venue conflicts, and **6 live Department Reports**.
    - **Faculty & Staff Studio** — Switch between all 4 named staff members, **Save as Draft** or Submit (`Workshop`, `Webinar`, `Guest Lecture`, `Technical Seminar`, `Bootcamp`, `Certification`), **Participant Rosters & Waitlist**, **Cancel Event** with student notices, approval comment feedback, project reviews, Q&A answers, mentorship responses, browser-only resource notice, and editable demo profile.
    - **Student Dashboard** — FY BCS to MCA profile editor, **My Events & Prefs** (Registered / Waitlisted / Cancelled / QR Attendance status, **Topic Subscriptions**, **Notification Preferences**), AI recommended tracks, team finder, career roadmap, **Digital Certificate Center** (issue + verify local demo IDs), and printable **Dynamic Skill & Innovation Passport**.
    - **Guest Speaker & Expert Portal** — Invitation Accept/Decline/Pending workflow, schedule, presentation link uploader, mentor Q&A answers, session feedback summary, profile editor.
    - **Alumni Network Dashboard** — Mentorship requests, share opportunity to radar, Q&A mentoring, project review, manual LinkedIn URL editor.
    - **Platform Admin & CMS Dashboard** — Manage sample users, workshops, featured projects, announcements, guest invitations, categories, resources, Q&A moderation, JSON export, and **Reset Demo Data**.

---

## 3. Role-Based Design & Demo Login Limitations

> **Important Honesty & Safety Notice:** This is a **static, frontend-only competition prototype**.

It explicitly does **NOT** provide or claim:
- Real secure authentication or institutional credential verification
- Shared multi-user database persistence (all edits live in browser `localStorage`)
- Real payment processing (INR fees are demonstration labels only)
- Real email sending (guest invitations are previews only)
- Real institutional approvals (workflow actions simulate status changes locally)
- Real external AI API / LLM connectivity (AI Workshop Finder and AI Team Finder use deterministic JavaScript rules)

Never enter real passwords, banking information, or confidential records into this prototype.

---

## 4. AI Workshop Finder Logic

Located in `js/ai-engine.js`, the recommendation engine runs 100% client-side:
1. **Natural Language Parser (`parseNaturalQuery`)** extracts topic keywords (AI, Python, Data Science, etc.), budget (`free`, `under ₹500`, etc.), mode (`Online`, `Offline`, `Hybrid`), course (`TY BCS`, `MSc CS`, etc.), learning level, certificate intent, and Sangamner proximity.
2. **Weighted Scoring (`recommendWorkshops`)** scores each upcoming workshop on topic match (+30), keyword overlap (+18 max), interests (+18 max), career goal (+18), course eligibility (+10 / -18), budget fit (+14 / -40 if over cap), mode (+12 / -22), level (+10), duration (+4 / -10), certificate (+6 / -12), and skill progression (+8).
3. **Explainability** returns match score (8–99%), plain-English reasons, skills developed, career relevance, and a logical next suggested workshop.

---

## 5. Technology Stack

- **HTML5** — Semantic landmarks, ARIA dialogs/tabs, accessible forms
- **CSS3** — Modular design system (`tokens.css`, `layout.css`, `components.css`, `dashboards.css`) using CSS Custom Properties, Grid, Flexbox, print stylesheet, and `prefers-reduced-motion`
- **Vanilla JavaScript** — Zero-framework IIFE modules under `window.CSHub` with `localStorage` persistence and XSS-safe HTML escaping (`esc()`)
- **Pure Inline SVG Icons, Topic Artwork & Charts** — Lucide-compatible 24×24 icons (`js/icons.js`), 21 distinct CS/Math/Electronics SVG topic illustrations & interactive concept labs (`js/visuals.js`), and accessible SVG bar/donut/progress-ring charts (`js/charts.js`) with zero runtime CDN failures
- **PWA Ready** — `manifest.webmanifest` + subpath-scoped `sw.js` (`cs-workshop-hub-v12`)
- **Google Fonts** — `Space Grotesk` (headings), `Inter` (body), `JetBrains Mono` (labels/metrics)
- **Local JSON Data** — `data/demo-ecosystem.json` mirrored in `js/data.js` so the app works equally well via GitHub Pages **and** local `file://` preview

---

## 6. Folder Structure

```text
CS Workshop/
├── index.html
├── assets/
│   └── images/
│       ├── hero-ecosystem.jpg
│       ├── cs-innovation-lab.jpg
│       ├── project-ai-research.jpg
│       └── archive-systems.jpg
├── css/
│   ├── tokens.css
│   ├── layout.css
│   ├── components.css
│   ├── dashboards.css
│   ├── calendar.css
│   └── motion-3d.css
├── data/
│   └── demo-ecosystem.json
├── js/
│   ├── icons.js
│   ├── utils.js
│   ├── events.js
│   ├── data.js
│   ├── venues.js
│   ├── store.js
│   ├── engine.js
│   ├── charts.js
│   ├── ai-engine.js
│   ├── experience-3d.js
│   ├── ui-command.js
│   ├── ui-innovation.js
│   ├── ui-modals.js
│   ├── ui-calendar.js
│   ├── ui-public.js
│   ├── ui-dashboards.js
│   └── app.js
├── README.md
├── DEPLOYMENT-AUDIT.md
├── TEST-REPORT.md
├── PROMPT-ENGINEERING-LOG.md
├── AI-USE-DECLARATION.md
├── ASSET-CREDITS.md
├── VIVA-NOTES.md
├── .nojekyll
├── manifest.webmanifest
└── sw.js
```

---

## 7. How to Run Locally

Option A (Recommended — Local HTTP server):
```bash
python3 -m http.server 8080
```
Then open `http://localhost:8080` in your browser.

Option B (Zero-server direct open):
Double-click `index.html`. Because canonical data is mirrored in `js/data.js` and icons/charts are inline SVG, core functionality works offline without CORS errors.

---

## 8. GitHub Pages Deployment Guide

This project is pre-configured for free static hosting on GitHub Pages:
- `index.html` is at the repository root.
- All asset, CSS, and JS paths are relative (`css/...`, `js/...`, `assets/images/...`).
- Zero localhost dependencies, zero backend dependencies, zero API secrets.

Steps (perform only when you are ready to publish):
1. Create a new GitHub repository (e.g., `cs-workshop-hub`).
2. Push all project files to the `main` branch.
3. Open **Settings → Pages → Build and deployment**.
4. Set **Source** to **Deploy from a branch**, select **Branch: `main`**, folder **`/ (root)`**, and click **Save**.
5. Wait ~1–2 minutes for GitHub Pages to serve your site at `https://<your-username>.github.io/<repo-name>/`.

---

## 9. Future Backend & AI Integration Roadmap

1. **Authentication & RBAC** — Replace `DEMO LOGIN` with SSO / OAuth2 or JWT backend auth (e.g., FastAPI/Node.js + PostgreSQL) enforcing server-side Principal/HOD/Faculty/Student permissions.
2. **Real Database & Audit Log** — Persist workshops, approval history, certificates (with verifiable QR hashes), Q&A threads, and Campus Problem Bank submissions in PostgreSQL.
3. **Authorized Payment Gateway** — Integrate institutional Razorpay/UPI gateway with server-side webhook verification for paid workshops.
4. **Email & Calendar Sync** — Trigger official guest invitations via institutional SMTP/SES and export `.ics` invites.
5. **Verified AI Assistant** — Optionally connect an authorized server-side LLM API with RAG over official department circulars while preserving transparent citations and fallback rule-based ranking.
