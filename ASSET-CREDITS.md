# Asset Credits — CS Workshop Hub

## 1. Generated Visual Illustrations (Local Static Assets)

All decorative artwork in `assets/images/` was freshly generated for this Technofest 2026–27 competition prototype using the exact project palette (`#14243A`, `#2855C5`, `#DCEBFA`, `#F5F7FA`, `#25836A`) with no text, logos, or copyrighted photographs:

| File | Usage | Description | Source |
| :--- | :--- | :--- | :--- |
| `assets/images/hero-ecosystem.jpg` | Hero Banner, Archive, Project cards | Minimalist 3D geometric architectural sculpture on deep navy | AI-generated bespoke illustration |
| `assets/images/cs-innovation-lab.jpg` | Department Intro, Project & Learning cards | Isometric editorial university CS innovation lab | AI-generated bespoke illustration |
| `assets/images/project-ai-research.jpg` | Project Showcase, Innovation Wall, Resources | Geometric AI/ML decision-node research illustration | AI-generated bespoke illustration |
| `assets/images/archive-systems.jpg` | Archive Gallery, Cyber Security & Cloud cards | Swiss editorial modular cloud/security/web architecture graphic | AI-generated bespoke illustration |

> These illustrations are clearly labelled as prototype visuals and are intended to be replaced by authentic Sangamner College photographs when officially released.

## 2. Typography

Loaded via Google Fonts (with crisp system fallbacks when offline):
- **Space Grotesk** — Headings & UI Display (`https://fonts.google.com/specimen/Space+Grotesk`)
- **Inter** — Body text & Controls (`https://fonts.google.com/specimen/Inter`)
- **JetBrains Mono** — Badges, codes & numeric labels (`https://fonts.google.com/specimen/JetBrains+Mono`)

## 3. Icons & Charts

- **Icons (`js/icons.js`):** Clean inline 24×24 SVG icon paths inspired by Lucide open-source stroke geometry (ISC license style), bundled locally so zero CDN outages break the UI.
- **Brand Monogram (`js/icons.js`):** Custom inline SVG monogram preserved from the original CS Workshop Hub prototype.
- **PWA App Icons (`assets/icons/`):** Original `icon.svg`, `icon-192.png`, and `icon-512.png` generated from the project's navy/royal-blue CS brand mark (no third-party artwork).
- **Charts (`js/charts.js`):** Custom accessible inline SVG bar, donut, horizontal progress, and animated circular progress ring charts rendered directly from live demo state with zero third-party charting libraries.

## 3B. Optional Progressive-Enhancement Libraries (CDN with Offline Fallback)

Lazy-loaded only when online on desktop/tablet (`prefers-reduced-motion` off), with instant zero-breakage offline fallback to pure-JS Canvas 3D and `IntersectionObserver`:
- **Three.js r147** (`https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js`) — MIT License, WebGL Hero Innovation Universe.
- **GSAP 3.12.5 & ScrollTrigger** (`https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js`, `ScrollTrigger.min.js`) — Standard GreenSock free usage license for non-commercial / academic prototypes.

## 4. Institutional Identity

Verified public institutional metadata retained from the existing project:
- Name: Sangamner Nagarpalika Arts, D. J. Malpani Commerce and B. N. Sarda Science College (Empowered Autonomous), Sangamner, Maharashtra
- Accreditation notes: NAAC A+ (CGPA 3.58), DBT STAR Status, DST FIST
- Public office line: `02425-223181`
- Official website: `https://www.sangamnercollege.edu.in/`
