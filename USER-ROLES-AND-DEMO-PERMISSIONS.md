# User Roles & Demo Permissions

> **Security Disclosure:** All role checks inside `js/engine.js` (`ROLE_PERMISSIONS` / `canPerform`) are **simulated frontend UI permissions only**. There is no server-side authentication or RBAC enforcement — users can freely switch demo roles or modify `localStorage` in browser DevTools.

## Institutional & Faculty Records
- **Principal:** Dr. Arun Gaikwad
- **HOD (Computer Science):** Prof. Shivaji Pansare
- **Faculty / Staff (supplied names; designations editable / subject to confirmation, no invented bios or contacts):**
  - Prof. Sitaram Kawade
  - Dipa Gite
  - Vinita Deshmukh
  - Harshal Pawase

## Simulated Frontend Permissions Matrix

| Role | Simulated Actions Allowed in Demo UI |
| --- | --- |
| **Principal** | View institutional analytics & 6 Executive Reports, final workshop approval (`Principal Approval → Published`), reject/request revision, cancel/delete workshops, manage Campus Venues, create announcements, judge challenges, manage Calendar events, accept/decline mentor requests. |
| **HOD** | Department workshop review (`Submitted → HOD Review / Forward / Publish`), review comments, Faculty Workload Planner (editable blank hours), cancel/delete workshops, manage Campus Venues, Guest invitations, department announcements, judge challenges, accept/decline mentor requests. |
| **Faculty** | Create/edit workshops (`Draft`, `Submitted`), cancel own demo events, view participant rosters & waitlist, review/approve student projects for Innovation Wall, issue demo certificates, judge challenges, post Faculty Q&A answers, manage mentorship requests. |
| **Student** | Browse/filter/compare workshops, register/cancel/waitlist, submit projects, submit Arena challenge entries, simulate QR check-in (duplicate guarded), set reminders, manage Skill Passport & profile, request/cancel mentorship, post/edit/delete own Q&A posts, save learning resources. |
| **Guest Speaker** | View & Accept/Decline invited sessions, attach presentation link (local only), respond to Q&A with Mentor Answer label, view session feedback summary. |
| **Alumni** | Manage alumni profile & manual LinkedIn URL, accept/decline mentorship requests, share demo opportunities to radar, review projects, answer Q&A. |
| **Platform Admin** | Full demo CMS access: sample users, workshops, featured projects, announcements, guest invites, categories, resources, Q&A moderation, Campus Venues, JSON export, and Reset Demo Data. |
