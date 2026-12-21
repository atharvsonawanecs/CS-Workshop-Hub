# Frontend-Only Limitations & Transparency Disclosure

CS Workshop Hub is built strictly with **HTML5, CSS3, Vanilla JavaScript, local JSON data, and browser `localStorage`**. By design, it includes **no backend infrastructure**.

## Honest Boundaries
1. **Local Browser Persistence Only (`localStorage`):** All edits, workshop registrations, project submissions, reminders, Q&A posts, certificates, and match history live **only in the current browser on the current device**. Changes do not sync across different users, browsers, or phones.
2. **Demo Role Switching (Not Real Authentication):** The 7 login portals (`Principal`, `HOD`, `Faculty`, `Student`, `Guest`, `Alumni`, `Admin`) simulate role-specific UX locally. Password inputs are never stored or verified. Frontend permissions can be bypassed in DevTools.
3. **Rule-Based Recommendations (Not External AI/LLM):** Both the **AI Workshop Finder** and **Interdisciplinary Innovator Match Engine** execute deterministic local JavaScript rules against local demo records. No OpenAI, Gemini, or external AI API is called.
4. **Simulated Payments & Approvals:** INR fee labels, refund text, and multi-stage approval workflows (`Draft → Submitted → HOD Review → Principal Approval → Published`) are interface demonstrations. No money is charged and no official institutional approvals occur.
5. **Simulated Notifications & Reminders:** Alerts and scheduled reminders appear **in-app only** while using the browser. No push notifications, emails, or SMS messages are delivered.
6. **Simulated QR Check-in & Demo Certificates:** QR matrices are deterministic decorative SVGs and certificate IDs are verified locally in `localStorage` — they do not provide camera anti-fraud scanning, identity verification, or cryptographic signatures.
7. **Placeholder Data Disclosure:** Sample workshops (beyond supplied institutional framing), sample project ideas, demo venue capacities/availability (blank/editable), leaderboard rows, alumni/guest slots, and dates marked `TBA (Demo)` are demonstration records and do not represent confirmed Sangamner College data.
8. **No Invented Personal Details:** No biographies, qualifications, photos, or personal contact details were invented for Principal Dr. Arun Gaikwad, HOD Prof. Shivaji Pansare, or faculty/staff (`Prof. Sitaram Kawade`, `Dipa Gite`, `Vinita Deshmukh`, `Harshal Pawase`).
