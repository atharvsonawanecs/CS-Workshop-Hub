# CS Workshop Hub — Data Structure (`localStorage`)

All mutable runtime data is stored exclusively under a single browser key managed by `js/store.js`:

- **Storage key:** `cs_workshop_hub_demo_state_v1`
- **Schema version:** `1` (corrupted JSON resets cleanly to seed defaults; older snapshots backfill new arrays/fields non-destructively inside `store.load()`).

## Top-Level State Keys

| Key | Type | Purpose |
| --- | --- | --- |
| `session` | `Object` | Current demo `role`, `facultyId`, `displayName`, `rememberedRole` (**never stores passwords**) |
| `workshops` | `Array<Workshop>` | 25 seed tracks + faculty/admin edits (`id`, `domain`, `title`, `category`, `approvalStatus`, `status`, `price`, `paymentType`, `mode`, `venueId`, `date`, `time`, `capacity`, `enrolledDemo`, `cancelled`, `approvalHistory`) |
| `venues` | `Array<Venue>` | 4 official campus venues (`Kaushalya Bhavan – Classrooms`, `Kaushalya Bhavan – Computer Labs`, `Sai Baba Hall`, `B.Ed Hall`), editable capacities left blank when unconfirmed |
| `projects` | `Array<Project>` | 6 demo projects + 10 interdisciplinary sample project ideas (`isSampleIdea: true`, `domain`, `visualKey`, `status`, `featured`, `stack`, `team`, `appreciations`, `feedback`) |
| `learningResources` | `Array<Resource>` | 22 resources (`domain`, `visualKey`, `type`, `category`, `duration`, `youtubeUrl`, `externalUrl`) |
| `recentlyViewedResources` | `Array<string>` | Last 4 opened Learning Hub resource IDs |
| `savedResources`, `savedWorkshops`, `savedProjects`, `savedDiscussions`, `savedOpportunities` | `Array<string>` | Bookmark ID lists |
| `compareList` | `Array<string>` | Up to 3 workshop IDs for side-by-side comparison |
| `registeredWorkshops`, `registrationsLog`, `waitlist` | `Array / Object` | Student registration IDs, audit log, and per-workshop waitlist queues |
| `calendarEvents` | `Array<Event>` | Custom institutional events merged with workshops & guest lectures in `calendar.getAllEvents()` |
| `reminders` | `Array<Reminder>` | In-app demo reminders (`Active`, `Completed`, `Cancelled`) |
| `notifications`, `notifPrefs`, `subscribedTopics` | `Array / Object` | Local notification history (max 30) & category preferences |
| `challenges`, `challengeSubmissions` | `Array` | 8 Innovation Arena challenges + demo entries & judging scores |
| `leaderboard`, `scoreHistory`, `lastUnlockedBadges` | `Array` | Baseline demo rows blended dynamically with live user score (`POINTS_RULES`) |
| `qrCheckins`, `attendanceDemo`, `studentAttendanceHistory` | `Array / Object` | Simulated QR attendance state with duplicate prevention |
| `discussions`, `upvotedDiscussions` | `Array` | Q&A threads (incl. `Mathematics` & `Electronics`) with `isUserCreated` flag for edit/delete |
| `officeHourSlots`, `mentorshipRequests` | `Array` | Mentor Connect slots & `Pending / Accepted / Declined / Cancelled` requests |
| `matchHistory` | `Array<MatchResult>` | Last 6 deterministic Innovator Match Engine executions |
| `demoCertificates`, `studentProfile`, `guestProfile`, `alumniProfile`, `facultyProfiles`, `facultyWorkloadDemo` | `Array / Object` | Editable demo profiles, certificates, and blank editable faculty workload hours |
| `guestInvitations`, `opportunities`, `alumniList`, `problemBank`, `announcements`, `feedback`, `activityLog`, `sampleUsers`, `categories` | `Array` | Supporting ecosystem collections |

## Reset & Export
- **Export JSON:** Platform Admin → Data Controls → *Export Current State (JSON)*
- **Reset Demo Data:** Footer button or Admin panel calls `store.resetDemoData()`, clearing `localStorage` and re-seeding defaults.
