/* ==========================================================================
   CS WORKSHOP HUB — LOCAL STORAGE STATE STORE
   Stores ONLY demo preferences, saved items, demo submissions, role session,
   and local notifications. NEVER stores real passwords or payment details.
   ========================================================================== */

window.CSHub = window.CSHub || {};

(function () {
  'use strict';

  const STORAGE_KEY = 'cs_workshop_hub_demo_state_v1';

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function createInitialState() {
    const D = window.CSHub.DATA;
    return {
      version: 1,
      session: {
        role: null, // null | principal | hod | faculty | student | guest | alumni | admin
        facultyId: 'fac-sitaram-kawade',
        displayName: '',
        rememberedRole: null // role id only, never password!
      },
      savedWorkshops: ['ws-ai-prompt'],
      savedProjects: ['proj-agri-leaf'],
      savedResources: ['res-1'],
      recentlyViewedResources: [],
      savedDiscussions: [],
      savedOpportunities: [],
      compareList: [],
      registeredWorkshops: ['ws-ai-prompt'],
      registrationsLog: [],
      upvotedDiscussions: [],
      appreciatedProjects: [],
      mentorshipRequests: [
        {
          id: 'mr-1',
          from: 'Demo Student (TY BCS)',
          to: 'CS Department Faculty / Alumni Mentor',
          topic: 'Final-year project architecture review',
          status: 'Pending',
          date: 'Demo Request'
        }
      ],
      studentProfile: clone(D.demoPassport),
      guestProfile: clone(D.guests[1]),
      alumniProfile: clone(D.alumni[0]),
      facultyProfiles: clone(D.faculty),
      venues: clone(D.venues),
      workshops: clone(D.workshops),
      calendarEvents: clone(D.calendarEvents || []),
      reminders: clone(D.reminders || []),
      challenges: clone(D.challenges || []),
      challengeSubmissions: [],
      leaderboard: clone(D.leaderboard || []),
      officeHourSlots: clone(D.officeHourSlots || []),
      qrCheckins: ['ws-emerging-edge'],
      waitlist: {},
      activityLog: [],
      lastUnlockedBadges: ['bdg-exp', 'bdg-reg', 'bdg-qr'],
      scoreHistory: [],
      matchHistory: [],
      subscribedTopics: ['AI', 'Python', 'Web Development'],
      notifPrefs: {
        workshop: true,
        guest: true,
        registration: true,
        schedule: true,
        approval: true,
        reminder: true,
        announcement: true,
        info: true
      },
      facultyWorkloadDemo: {
        'fac-sitaram-kawade': { weeklyHours: '', note: 'Editable demo workload (subject to confirmation)' },
        'fac-dipa-gite': { weeklyHours: '', note: 'Editable demo workload (subject to confirmation)' },
        'fac-vinita-deshmukh': { weeklyHours: '', note: 'Editable demo workload (subject to confirmation)' },
        'fac-harshal-pawase': { weeklyHours: '', note: 'Editable demo workload (subject to confirmation)' }
      },
      demoCertificates: clone(D.demoPassport.certificates || []),
      studentAttendanceHistory: [
        { workshopId: 'ws-emerging-edge', title: 'Cloud & Edge Computing Fundamentals', date: '2026-09-14', venue: 'Sai Baba Hall', code: 'CSHUB-DEMO-CLD', status: 'Checked In (Demo)' }
      ],
      attendanceDemo: {
        'ws-ai-prompt': 41,
        'ws-ml-foundations': 48,
        'ws-data-science': 69,
        'ws-web-dev': 44
      },
      projects: clone(D.projects),
      guestInvitations: clone(D.guestInvitations),
      learningResources: clone(D.learningResources),
      liveSessions: clone(D.liveSessions),
      discussions: clone(D.discussions),
      opportunities: clone(D.opportunities),
      alumniList: clone(D.alumni),
      problemBank: clone(D.problemBank),
      announcements: clone(D.announcements),
      feedback: clone(D.feedback),
      notifications: clone(D.notifications),
      categories: clone(D.constants.workshopCategories),
      sampleUsers: [
        { id: 'u-1', name: 'Dr. Arun Gaikwad', role: 'Principal', status: 'Active (Demo)' },
        { id: 'u-2', name: 'Prof. Shivaji Pansare', role: 'HOD (CS)', status: 'Active (Demo)' },
        { id: 'u-3', name: 'Prof. Sitaram Kawade', role: 'Faculty / Staff', status: 'Active (Demo)' },
        { id: 'u-4', name: 'Dipa Gite', role: 'Faculty / Staff', status: 'Active (Demo)' },
        { id: 'u-5', name: 'Vinita Deshmukh', role: 'Faculty / Staff', status: 'Active (Demo)' },
        { id: 'u-6', name: 'Harshal Pawase', role: 'Faculty / Staff', status: 'Active (Demo)' },
        { id: 'u-7', name: 'Demo Student Explorer', role: 'Student (TY BCS)', status: 'Active (Demo)' },
        { id: 'u-8', name: 'Demo Guest Expert', role: 'Guest Speaker', status: 'Demo Slot' },
        { id: 'u-9', name: 'Demo Alumni Mentor', role: 'Alumni', status: 'Active (Demo)' }
      ]
    };
  }

  let state = null;

  function normalizeWorkshopsAndCollections(target) {
    if (Array.isArray(target.workshops)) {
      target.workshops.forEach((w) => {
        if (!w.domain) {
          if (['ws-data-science', 'ws-seminar-quantum'].includes(w.id)) w.domain = 'Interdisciplinary';
          else if (w.id === 'ws-iot-smart-campus') w.domain = 'Electronics';
          else w.domain = 'Computer Science';
        }
        if (!w.meetingStatus) {
          w.meetingStatus = w.cancelled ? 'Cancelled' : (w.status === 'past' ? 'Completed' : 'Scheduled');
        }
        if (typeof w.meetingInstructions !== 'string') w.meetingInstructions = '';
        if (typeof w.meetingAccessNote !== 'string') w.meetingAccessNote = '';
        if (!w.platform) w.platform = w.mode === 'Offline' ? 'On Campus' : 'Google Meet';
      });
    }
  }

  function load() {
    const defaults = createInitialState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        normalizeWorkshopsAndCollections(defaults);
        state = defaults;
        return state;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== 1) {
        state = defaults;
        return state;
      }
      // Shallow merge ensuring new keys exist safely
      state = Object.assign(defaults, parsed);
      state.session = Object.assign(defaults.session, parsed.session || {});
      state.studentProfile = Object.assign(defaults.studentProfile, parsed.studentProfile || {});
      // Backfill Campus Venues cleanly for older localStorage snapshots
      if (!Array.isArray(state.venues) || state.venues.length === 0) {
        state.venues = clone(window.CSHub.DATA.venues);
      }
      if (Array.isArray(state.workshops) && window.CSHub.venues) {
        state.workshops.forEach((w) => window.CSHub.venues.migrateWorkshopVenueId(w));
      }
      // Additive interdisciplinary upgrade backfill (never overwrites user-edited records)
      const D = window.CSHub.DATA;
      if (Array.isArray(state.workshops) && D && Array.isArray(D.workshops)) {
        state.workshops.forEach((w) => {
          if (!w.domain) {
            if (['ws-data-science', 'ws-seminar-quantum'].includes(w.id)) w.domain = 'Interdisciplinary';
            else if (w.id === 'ws-iot-smart-campus') w.domain = 'Electronics';
            else w.domain = 'Computer Science';
          }
          if (!w.meetingStatus) {
            w.meetingStatus = w.cancelled ? 'Cancelled' : (w.status === 'past' ? 'Completed' : 'Scheduled');
          }
          if (typeof w.meetingInstructions !== 'string') w.meetingInstructions = '';
          if (typeof w.meetingAccessNote !== 'string') w.meetingAccessNote = '';
          if (!w.platform) w.platform = w.mode === 'Offline' ? 'On Campus' : 'Google Meet';
        });
        D.workshops.forEach((dw) => {
          if (!state.workshops.some((w) => w.id === dw.id)) {
            state.workshops.push(clone(dw));
          }
        });
      }
      if (Array.isArray(state.learningResources) && D && Array.isArray(D.learningResources)) {
        const resVisualMap = {
          'res-1': { domain: 'Computer Science', visualKey: 'ai-ml' },
          'res-2': { domain: 'Computer Science', visualKey: 'web-dev' },
          'res-3': { domain: 'Computer Science', visualKey: 'ai-ml' },
          'res-4': { domain: 'Computer Science', visualKey: 'cybersecurity' },
          'res-5': { domain: 'Computer Science', visualKey: 'cloud' }
        };
        state.learningResources.forEach((r) => {
          if (resVisualMap[r.id]) {
            if (!r.domain) r.domain = resVisualMap[r.id].domain;
            if (!r.visualKey) r.visualKey = resVisualMap[r.id].visualKey;
          } else if (!r.domain) {
            r.domain = 'Computer Science';
          }
        });
        D.learningResources.forEach((dr) => {
          if (!state.learningResources.some((r) => r.id === dr.id)) {
            state.learningResources.push(clone(dr));
          }
        });
      }
      if (Array.isArray(state.projects) && D && Array.isArray(D.projects)) {
        state.projects.forEach((p) => {
          if (!p.domain) {
            if (p.id === 'proj-water-iot') p.domain = 'Electronics';
            else if (p.id === 'proj-placement-ds') p.domain = 'Interdisciplinary';
            else p.domain = 'Computer Science';
          }
        });
        D.projects.forEach((dp) => {
          if (!state.projects.some((p) => p.id === dp.id)) {
            state.projects.push(clone(dp));
          }
        });
      }
      if (Array.isArray(state.categories) && D && D.constants && Array.isArray(D.constants.workshopCategories)) {
        D.constants.workshopCategories.forEach((c) => {
          if (!state.categories.includes(c)) state.categories.push(c);
        });
      }
      // Backfill Calendar Events, Reminders & Attendance for older localStorage snapshots
      if (!Array.isArray(state.calendarEvents)) {
        state.calendarEvents = clone(window.CSHub.DATA.calendarEvents || []);
      }
      if (!Array.isArray(state.reminders)) {
        state.reminders = clone(window.CSHub.DATA.reminders || []);
      }
      if (!state.attendanceDemo || typeof state.attendanceDemo !== 'object') {
        state.attendanceDemo = clone(defaults.attendanceDemo);
      }
      if (!Array.isArray(state.challenges)) state.challenges = clone(window.CSHub.DATA.challenges || []);
      else if (D && Array.isArray(D.challenges)) {
        D.challenges.forEach((dc) => {
          if (!state.challenges.some((c) => c.id === dc.id)) state.challenges.push(clone(dc));
        });
      }
      if (!Array.isArray(state.recentlyViewedResources)) state.recentlyViewedResources = [];
      if (!Array.isArray(state.challengeSubmissions)) state.challengeSubmissions = [];
      if (!Array.isArray(state.leaderboard)) state.leaderboard = clone(window.CSHub.DATA.leaderboard || []);
      if (!Array.isArray(state.officeHourSlots)) state.officeHourSlots = clone(window.CSHub.DATA.officeHourSlots || []);
      if (!Array.isArray(state.qrCheckins)) state.qrCheckins = ['ws-emerging-edge'];
      if (!state.waitlist || typeof state.waitlist !== 'object') state.waitlist = {};
      if (!Array.isArray(state.activityLog)) state.activityLog = [];
      if (!Array.isArray(state.lastUnlockedBadges)) state.lastUnlockedBadges = ['bdg-exp'];
      if (!Array.isArray(state.scoreHistory)) state.scoreHistory = [];
      if (!Array.isArray(state.matchHistory)) state.matchHistory = [];
      if (!Array.isArray(state.subscribedTopics)) state.subscribedTopics = ['AI', 'Python', 'Web Development'];
      if (!state.notifPrefs || typeof state.notifPrefs !== 'object') state.notifPrefs = clone(defaults.notifPrefs);
      if (!state.facultyWorkloadDemo || typeof state.facultyWorkloadDemo !== 'object') state.facultyWorkloadDemo = clone(defaults.facultyWorkloadDemo);
      if (!Array.isArray(state.demoCertificates)) state.demoCertificates = clone(defaults.demoCertificates);
      if (!Array.isArray(state.studentAttendanceHistory)) state.studentAttendanceHistory = clone(defaults.studentAttendanceHistory);
      return state;
    } catch {
      state = defaults;
      return state;
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota / privacy mode errors gracefully
    }
  }

  function getState() {
    if (!state) load();
    return state;
  }

  function resetDemoData() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    state = createInitialState();
    save();
    if (window.CSHub.events) window.CSHub.events.emit('state:reset', {});
    return state;
  }

  function addNotification(title, body, type = 'info') {
    const s = getState();
    const prefs = s.notifPrefs || {};
    const criticalTypes = ['registration', 'schedule', 'approval', 'warning'];
    if (!criticalTypes.includes(type) && prefs[type] === false) {
      return; // Respect student category preference (in-app demo only)
    }
    const note = {
      id: window.CSHub.utils.uid('nt'),
      title,
      body,
      type,
      date: window.CSHub.utils.formatIST ? window.CSHub.utils.formatIST() : 'Just now (Local Demo)',
      read: false
    };
    s.notifications.unshift(note);
    if (s.notifications.length > 30) s.notifications.length = 30;
    save();
    updateNotifBadge();
    if (window.CSHub.events) window.CSHub.events.emit('notification:created', note);
  }

  function markNotificationRead(id) {
    const s = getState();
    const n = s.notifications.find((x) => x.id === id);
    if (n && !n.read) {
      n.read = true;
      save();
      updateNotifBadge();
      if (window.CSHub.events) window.CSHub.events.emit('notification:read', { id });
    }
  }

  function markAllNotificationsRead() {
    const s = getState();
    s.notifications.forEach((n) => { n.read = true; });
    save();
    updateNotifBadge();
    if (window.CSHub.events) window.CSHub.events.emit('notification:read', { all: true });
  }

  function clearNotifications() {
    const s = getState();
    s.notifications = [];
    save();
    updateNotifBadge();
    if (window.CSHub.events) window.CSHub.events.emit('notification:deleted', { all: true });
  }

  function unreadCount() {
    return getState().notifications.filter((n) => !n.read).length;
  }

  function updateNotifBadge() {
    const dot = document.getElementById('notif-badge');
    if (!dot) return;
    const count = unreadCount();
    dot.textContent = count > 9 ? '9+' : String(count);
    dot.hidden = count === 0;
  }

  function toggleInArray(arrName, itemId) {
    const s = getState();
    if (!Array.isArray(s[arrName])) s[arrName] = [];
    const idx = s[arrName].indexOf(itemId);
    if (idx >= 0) {
      s[arrName].splice(idx, 1);
      save();
      return false;
    }
    s[arrName].push(itemId);
    save();
    return true;
  }

  window.CSHub.store = {
    load,
    save,
    getState,
    resetDemoData,
    addNotification,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    unreadCount,
    updateNotifBadge,
    toggleInArray
  };
})();
