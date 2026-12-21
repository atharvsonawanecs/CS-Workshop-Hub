# CS Workshop Hub — Features Inventory (`cs-workshop-hub-v11`)

Frontend-only interdisciplinary academic innovation platform for **Sangamner College (Empowered Autonomous)** supporting **Computer Science**, **Mathematics**, and **Electronics**.

## Public Website Modules
1. **Home (`#home`)** — Hero (*"Where Code Meets Mathematics and Electronics."*), **Interdisciplinary Innovator Match Engine**, 3 Domain Discovery Cards, Animated Interdisciplinary Flow (`Mathematics → Algorithms → Computer Science → Electronics → Real-world Innovation`), CS Algorithm Lab, Mathematics Visual Lab, Electronics Visual Lab, Cybersecurity Hygiene Card, Featured Workshops, Projects & Innovation Wall preview, Official Campus Venues, Leadership & Faculty, Live & Recorded Learning preview, Announcements, Alumni/Industry callout, and Contact.
2. **AI Workshop Finder (`#ai-finder`)** — Deterministic JavaScript rule-based recommender with Academic Domain, Course, Career Goal, Budget, Mode, Level, Duration, Skills, Interests, and Certificate inputs. Displays match scores, reasons, **skill gaps covered**, **career relevance**, **suggested Learning Hub resource**, and next workshop.
3. **Workshop Marketplace (`#workshops`)** — 25 workshops across **Computer Science (`12`)**, **Electronics (`5`)**, **Mathematics (`4`)**, and **Interdisciplinary (`4`)**; Featured Workshop Banner; Academic Domain filter; category, price, mode, level, duration, eligibility, language, certificate, venue, status, and sort filters; compare up to 3 workshops side-by-side (including Academic Domain); save/bookmark; registration & waitlist; Campus Venues tab; and 2-Day Schedule tab.
4. **Academic Event Calendar (`#calendar`) & Reminder Center (`#reminders`)** — Monthly, **Timeline View**, Weekly, Upcoming List, and Previous Events views; domain/category/venue/mode/status filters; live `Days : Hours : Minutes` countdown for valid future dates only; event conflict alerts; role-gated CRUD; in-app reminders (`1 day before`, `12 hours before`, `1 hour before`, `Custom`).
5. **Projects Showcase (`#projects`) & Innovation Wall (`#innovation-wall`)** — 6 demo student projects + **10 clearly labelled Interdisciplinary Sample Project Ideas**; Domain filter + `Sample Ideas Only` toggle; 7-stage lifecycle (`Idea → Showcase`); submit/edit/delete/appreciate/review/approve-for-wall demo flows; Git contribution activity grid.
6. **Innovation Arena & Hub (`#innovation`)** —
   - **Challenge Arena (`#arena`)**: 8 challenges covering `AI/ML`, `Web Development`, `Cybersecurity`, `IoT`, `Data Science`, `Mathematics`, `Electronics`, and `Social Innovation`.
   - **Leaderboard (`#leaderboard`)**: Live demo score calculation blended with sample rows (`+50` reg, `+80` QR, `+120` project, `+100` Wall approval, `+150` challenge, `+250` winner, `+60` accepted mentor, `+25` Q&A post).
   - **QR Check-in Demo (`#qr`)**: Simulated SVG QR pattern, **explicit duplicate check-in prevention**, separate Undo button, and attendance history.
   - **Campus Activity Timeline (`#timeline`)**: Unified filterable feed of workshops, guest lectures, challenges, announcements, and live actions.
7. **Community Hub (`#community`)** — Q&A Forum (9 categories incl. `Mathematics` & `Electronics`, create/edit/delete own demo posts, reply, upvote, save, Faculty/Mentor/Accepted badges), AI Team Finder, **Mentor Connect** (search by expertise, request/accept/decline/cancel), Opportunity Radar (no invented URLs/deadlines), Alumni Network (manual LinkedIn URL), Campus Problem Bank (`Problem → Demo Day`), and Guest Speaker Showcase.
8. **Learning Hub (`#learning-hub`)** — 22 topic-matched resources (21 distinct bespoke SVG technical illustrations across CS, Mathematics, and Electronics), **Recently Viewed** strip, Domain filter, inline Save/Unsave syncing **My Learning Progress**, search, optional local YouTube URL preview, and Live Sessions tab.
9. **Announcements (`#announcements`)**, **About (`#about` — leadership, faculty, archive lightbox, feedback insights & 5-star form)**, **Contact (`#contact`)**, **Global Command Palette (`⌘K` / `Ctrl+K`)**, and **Notification Center drawer**.

## Seven Demo Role Portals (`#login` / `#dashboard`)
- **Principal Command Center** (`Dr. Arun Gaikwad`)
- **HOD Dashboard** (`Prof. Shivaji Pansare`)
- **Faculty Studio** (switchable among the 4 supplied faculty/staff names)
- **Student Innovation Hub** (My Events, Skill Passport, Digital Certificate Center, Reminders, Career Roadmap)
- **Guest Speaker & Expert Portal**
- **Alumni Network Dashboard**
- **Platform Admin CMS** (JSON export + Reset Demo Data)

> All features run strictly in the browser using `localStorage` demo state — zero backend, real auth, payments, emails, push notifications, or external AI APIs.
