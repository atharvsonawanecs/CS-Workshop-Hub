# CS Workshop Hub — Project Architecture

Static, zero-framework, zero-backend architecture designed for **GitHub Pages** and offline `file://` execution.

## Script Load Order (`index.html`, classic `defer`)
All modules register under the single namespace `window.CSHub`:

| File | Responsibility |
| --- | --- |
| `js/icons.js` | Offline-safe Lucide-compatible inline SVG icons & brand mark |
| `js/utils.js` | XSS-safe HTML escaping (`esc`), URL validation, IST formatting, toasts, modals, confirm dialog, JSON export |
| `js/events.js` | Pub/Sub event bus & action-response motion feedback |
| `js/data.js` | Canonical seed dataset mirroring `data/demo-ecosystem.json` (workshops, Math/Electronics/CS records, projects, 10 sample ideas, resources, challenges, venues, roles) |
| `js/visuals.js` | Domain badges, 21 unique SVG topic illustrations, **Mathematics Visual Lab** & **Electronics Visual Lab** |
| `js/venues.js` | Official 4 campus venues, time-range parsing & overlapping booking conflict detection |
| `js/store.js` | **Centralized `localStorage` persistence** (`cs_workshop_hub_demo_state_v1`), corruption recovery, non-destructive migration backfill, notifications |
| `js/engine.js` | Business logic: RBAC demo matrix, registration/waitlist/cancellation, approval workflow, certificate issue/verify, `computeAnalytics()`, `computePassportSummary()`, `computeLeaderboard()`, 6 live executive reports |
| `js/charts.js` | Accessible inline SVG bar, donut, and progress-ring charts |
| `js/ai-engine.js` | Deterministic rule engines: `parseNaturalQuery`, `recommendWorkshops`, `findTeammates`, and `runInnovatorMatch` (17 tracks across CS, Math, Electronics, Interdisciplinary) |
| `js/ui-modals.js` | Workshop detail, Registration, Comparison (incl. Academic Domain), Project CRUD/detail, Resource modal (tracks Recently Viewed), Calendar quick modal, Venue/Schedule editors, Notifications drawer, Lightbox |
| `js/ui-calendar.js` | Dedicated `#calendar` / `#reminders` views (Month, Timeline, Weekly, Upcoming, Previous, Reminder Center, live future-date countdown) |
| `js/ui-innovation.js` | `#innovation` (Arena, Leaderboard, QR Check-in Demo with duplicate guard, Activity Timeline), Mentor Connect (Accept/Decline/Cancel + search), Feedback Insights |
| `js/ui-command.js` | Global Search & Command Palette (`⌘K` / `Ctrl+K`) |
| `js/experience-3d.js` | Zero-WebGL CS Motion Engine: 6-step **Innovator Match** studio (persisted `matchHistory`), Algorithm Lab (Bubble Sort, Binary Search, BST, Graph BFS), desktop-only subtle tilt, counters, optional desktop GSAP |
| `js/ui-public.js` | Public views (`home`, `ai-finder`, `workshops`, `projects`, `innovation-wall`, `community`, `learning-hub`, `announcements`, `about`, `contact`) |
| `js/ui-dashboards.js` | Demo Login Gateway & 7 role-specific dashboards |
| `js/app.js` | Hash router, mobile drawer, compare dock, footer terminal, `sw.js` registration |

## Stylesheets (Official Design System)
- `css/tokens.css` — Official 17-color palette (`#14243A`, `#2855C5`, `#3867E8`, `#39B8D5`, `#F5F7FA`, `#FFFFFF`, `#DCEBFA`, `#101D30`, `#202B3C`, `#667085`, `#F8FAFC`, `#B8C5D6`, `#E5EAF1`, `#2A3B52`, `#25836A`, `#D99A32`, `#D9534F`), `Space Grotesk` / `Inter` / `JetBrains Mono` tokens, reduced motion.
- `css/layout.css` — Header, hero, grids, sections, footer, mobile drawer & bottom quick-nav (`<= 640px`).
- `css/components.css` — Cards, buttons, forms, badges, tables, modals, toasts.
- `css/dashboards.css` — Login gateway, collapsible sidebar, KPI grids, approval workflow, print styles.
- `css/calendar.css` — Monthly/Weekly grids, summary strip, countdown banner, Timeline View, reminder cards.
- `css/motion-3d.css` — Innovator Match IDE, Algorithm/Math/Electronics labs, domain discovery cards, interdisciplinary flow, SVG topic media, command palette.

## Progressive Web App
- `manifest.webmanifest` + `sw.js` (`CACHE_NAME = 'cs-workshop-hub-v11'`) with subpath scope isolation (`reqUrl.href.startsWith(scope)`) for GitHub Pages (`/CS-Workshop-Hub/`).
