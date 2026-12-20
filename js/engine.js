/* ==========================================================================
   CS WORKSHOP HUB — CENTRALIZED DYNAMIC APPLICATION ENGINE
   Single source of truth for cross-module state mutations, duplicate
   prevention, waitlist promotion, transparent leaderboard point rules,
   dynamic Skill Passport achievements, activity history, and due reminders.
   100% Frontend Vanilla JS + localStorage (no backend, no external APIs).
   ========================================================================== */

window.CSHub = window.CSHub || {};

(function () {
  'use strict';

  const { uid, toast } = window.CSHub.utils;
  const store = window.CSHub.store;

  function emit(name, payload) {
    if (window.CSHub.events) window.CSHub.events.emit(name, payload);
  }

  const POINTS_RULES = {
    workshopReg: 50,
    qrCheckin: 80,
    projectSubmitted: 120,
    projectWallApproved: 100,
    challengeSubmitted: 150,
    challengeWinner: 250,
    mentorshipAccepted: 60,
    discussionPost: 25
  };

  const ROLE_PERMISSIONS = {
    principal: ['approve:principal', 'approve:hod', 'publish', 'cancel:workshop', 'delete:workshop', 'manage:venues', 'manage:reports', 'announce:college', 'judge:challenge'],
    hod: ['approve:hod', 'forward:principal', 'publish', 'cancel:workshop', 'delete:workshop', 'manage:venues', 'manage:workload', 'manage:reports', 'announce:dept', 'judge:challenge'],
    faculty: ['create:workshop', 'edit:workshop', 'cancel:workshop', 'review:project', 'issue:certificate', 'judge:challenge', 'manage:mentorship', 'announce:dept'],
    student: ['register:workshop', 'submit:project', 'submit:challenge', 'request:mentor', 'checkin:demo', 'verify:certificate'],
    guest: ['respond:invite', 'upload:presentation', 'answer:qa'],
    alumni: ['manage:mentorship', 'share:opportunity', 'answer:qa', 'review:project'],
    admin: ['approve:principal', 'approve:hod', 'publish', 'cancel:workshop', 'delete:workshop', 'manage:venues', 'manage:workload', 'manage:reports', 'announce:college', 'judge:challenge', 'reset:demo', 'issue:certificate']
  };

  function canPerform(role, action) {
    if (!role) return false;
    return Boolean(ROLE_PERMISSIONS[role] && ROLE_PERMISSIONS[role].includes(action));
  }

  function isDeadlinePassed(deadlineStr) {
    if (!deadlineStr || /tba|rolling|open|none/i.test(String(deadlineStr))) return false;
    const d = new Date(deadlineStr);
    if (Number.isNaN(d.getTime())) return false;
    // Compare end-of-day IST
    d.setHours(23, 59, 59, 999);
    return d.getTime() < Date.now();
  }

  function getPublishedWorkshops(includePast = true) {
    return store.getState().workshops.filter((w) => {
      if (w.approvalStatus !== 'Published') return false;
      if (!includePast && w.status === 'past') return false;
      return true;
    });
  }

  function seatsRemaining(ws) {
    const cap = Math.max(0, Number(ws.capacity || 0));
    const taken = Math.max(0, Number(ws.enrolledDemo || 0));
    return Math.max(0, cap - taken);
  }

  function logActivity({ category = 'System', title, desc = '', route = 'innovation', subtab = 'timeline', actor = '' }) {
    const s = store.getState();
    if (!Array.isArray(s.activityLog)) s.activityLog = [];
    const role = s.session.role || 'public';
    s.activityLog.unshift({
      id: uid('act'),
      date: new Date().toISOString().slice(0, 10),
      time: window.CSHub.utils.formatIST ? window.CSHub.utils.formatIST() : new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) + ' IST',
      category,
      title,
      desc,
      route,
      subtab,
      actor: actor || role.toUpperCase() + ' (Demo)',
      isUserCreated: true
    });
    if (s.activityLog.length > 50) s.activityLog.length = 50;
    store.save();
  }

  /* ------------------------------------------------------------------------
     Workshop Registration, Duplicate Guard, Seat Count & Waitlist Promotion
     ------------------------------------------------------------------------ */
  function registerForWorkshop(wsId, details = {}) {
    const s = store.getState();
    const ws = s.workshops.find((w) => w.id === wsId);
    if (!ws) return { ok: false, reason: 'Workshop not found.' };
    if (ws.cancelled) return { ok: false, reason: 'This event has been cancelled.' };
    if (ws.approvalStatus !== 'Published') {
      return { ok: false, reason: 'Only published events are open for student registration.' };
    }
    if (ws.status === 'past') {
      return { ok: false, reason: 'This event has already ended.' };
    }
    if (isDeadlinePassed(ws.deadline)) {
      return { ok: false, reason: `Registration deadline (${ws.deadline}) has passed.` };
    }
    if (s.registeredWorkshops.includes(wsId)) {
      return { ok: false, reason: 'Already registered for this workshop (duplicate prevented).' };
    }
    s.waitlist = s.waitlist || {};
    const wl = Array.isArray(s.waitlist[wsId]) ? s.waitlist[wsId] : [];
    const studentLabel = details.studentName || s.studentProfile.studentName || 'Demo Student';
    const left = seatsRemaining(ws);

    if (left <= 0) {
      if (wl.some((x) => x.studentName === studentLabel)) {
        return { ok: false, reason: 'Already on the waiting list for this workshop.' };
      }
      wl.push({ id: uid('wl'), studentName: studentLabel, course: details.course || s.studentProfile.course, roll: details.roll || 'DEMO', date: new Date().toLocaleDateString('en-IN') });
      s.waitlist[wsId] = wl;
      store.save();
      store.addNotification('Joined Waiting List (Demo)', `Added to waitlist (#${wl.length}) for "${ws.title}".`, 'registration');
      logActivity({ category: 'Workshop', title: `Joined Waitlist: ${ws.title}`, desc: `${studentLabel} waitlisted (#${wl.length})`, route: 'workshops' });
      return { ok: true, waitlisted: true, position: wl.length };
    }

    s.registeredWorkshops.push(wsId);
    ws.enrolledDemo = Number(ws.enrolledDemo || 0) + 1;
    s.registrationsLog.unshift({
      id: uid('reg'),
      workshopId: wsId,
      workshopTitle: ws.title,
      studentName: studentLabel,
      course: details.course || s.studentProfile.course,
      roll: details.roll || 'DEMO',
      paymentStatus: ws.price > 0 ? 'Demo Pending (No Real Payment)' : 'Free Demo Registration',
      status: 'Registered (Demo)',
      date: new Date().toLocaleDateString('en-IN'),
      isUserCreated: true
    });
    store.save();
    store.addNotification('Workshop Registration Confirmation (Demo)', `Registered for "${ws.title}". Seat count updated (${seatsRemaining(ws)} left).`, 'registration');
    logActivity({ category: 'Workshop', title: `Registered: ${ws.title}`, desc: `${studentLabel} registered (${details.course || s.studentProfile.course}).`, route: 'workshops' });
    emit('registration:created', { workshopId: wsId, studentName: studentLabel, seatsLeft: seatsRemaining(ws) });
    checkAchievementsAndScore(`Registered for ${ws.title}`);
    return { ok: true, waitlisted: false, seatsLeft: seatsRemaining(ws) };
  }

  function cancelWorkshopRegistration(wsId) {
    const s = store.getState();
    const ws = s.workshops.find((w) => w.id === wsId);
    const idx = s.registeredWorkshops.indexOf(wsId);
    if (idx < 0 || !ws) return { ok: false, reason: 'No active registration found.' };

    s.registeredWorkshops.splice(idx, 1);
    ws.enrolledDemo = Math.max(0, Number(ws.enrolledDemo || 1) - 1);

    const logItem = s.registrationsLog.find((r) => r.workshopId === wsId && r.status !== 'Cancelled (Demo)');
    if (logItem) logItem.status = 'Cancelled (Demo)';

    // Auto-promote first waitlisted student in demo simulation
    s.waitlist = s.waitlist || {};
    let promoted = null;
    if (Array.isArray(s.waitlist[wsId]) && s.waitlist[wsId].length > 0) {
      promoted = s.waitlist[wsId].shift();
      ws.enrolledDemo = Number(ws.enrolledDemo || 0) + 1;
      s.registrationsLog.unshift({
        id: uid('reg'),
        workshopId: wsId,
        workshopTitle: ws.title,
        studentName: promoted.studentName,
        course: promoted.course,
        roll: promoted.roll,
        paymentStatus: 'Promoted from Waitlist (Demo)',
        status: 'Registered (Demo)',
        date: new Date().toLocaleDateString('en-IN'),
        isUserCreated: true
      });
    }

    store.save();
    store.addNotification(
      'Registration Cancelled (Demo)',
      promoted
        ? `Cancelled "${ws.title}". First waitlisted demo learner (${promoted.studentName}) was promoted.`
        : `Cancelled demo registration for "${ws.title}". Seat released (${seatsRemaining(ws)} left).`,
      'schedule'
    );
    logActivity({ category: 'Workshop', title: `Registration Cancelled: ${ws.title}`, desc: promoted ? `Auto-promoted ${promoted.studentName} from waitlist (demo).` : 'Seat returned to pool.', route: 'workshops' });
    emit('registration:cancelled', { workshopId: wsId, promoted });
    if (promoted) emit('waitlist:promoted', { workshopId: wsId, studentName: promoted.studentName });
    checkAchievementsAndScore(`Updated registration for ${ws.title}`);
    return { ok: true, promoted };
  }

  /* ------------------------------------------------------------------------
     Dynamic Workshop Approval Status Transition, Unpublish & Delete
     ------------------------------------------------------------------------ */
  function transitionWorkshopStatus(wsId, newStatus, actorLabel, note = '') {
    const s = store.getState();
    const ws = s.workshops.find((w) => w.id === wsId);
    if (!ws) return false;
    ws.approvalStatus = newStatus;
    ws.approvalHistory = ws.approvalHistory || [];
    ws.approvalHistory.push({
      stage: newStatus,
      actor: actorLabel,
      date: new Date().toLocaleDateString('en-IN'),
      note: note || `Status updated to ${newStatus} in demo mode.`
    });
    store.save();

    const nType = newStatus === 'Published' ? 'workshop' : (newStatus === 'Rejected' ? 'schedule' : 'approval');
    const nTitle = newStatus === 'Published'
      ? `Workshop Approved & Published (Demo)`
      : newStatus === 'Rejected'
        ? `Workshop Rejected (Demo)`
        : `Workshop Status: ${newStatus} (Demo)`;
    store.addNotification(nTitle, `"${ws.title}" updated by ${actorLabel}. Marketplace, Calendar, Search & AI Finder updated.`, nType);
    logActivity({
      category: newStatus === 'Published' ? 'Workshop' : 'Announcement',
      title: `${newStatus}: ${ws.title}`,
      desc: `Updated by ${actorLabel}${note ? ` — ${note}` : ''}`,
      route: newStatus === 'Published' ? 'workshops' : 'dashboard'
    });
    emit(newStatus === 'Published' ? 'workshop:published' : 'workshop:updated', { id: wsId, status: newStatus, actor: actorLabel });
    return true;
  }

  function unpublishWorkshop(wsId, actorLabel = 'Demo Role') {
    return transitionWorkshopStatus(wsId, 'Draft', actorLabel, 'Unpublished to Draft — removed from public Marketplace & Calendar.');
  }

  function cancelWorkshop(wsId, actorLabel = 'Demo Role', reason = 'Session cancelled in demo mode.') {
    const s = store.getState();
    const ws = s.workshops.find((w) => w.id === wsId);
    if (!ws) return false;
    ws.cancelled = true;
    ws.approvalHistory = ws.approvalHistory || [];
    ws.approvalHistory.push({
      stage: 'Cancelled',
      actor: actorLabel,
      date: window.CSHub.utils.formatIST ? window.CSHub.utils.formatIST() : new Date().toLocaleDateString('en-IN'),
      note: reason
    });
    s.registrationsLog.forEach((r) => {
      if (r.workshopId === wsId && r.status === 'Registered (Demo)') r.status = 'Event Cancelled (Demo)';
    });
    store.save();
    store.addNotification('Event Cancellation Notice (Demo)', `"${ws.title}" was cancelled by ${actorLabel}. Reason: ${reason}`, 'schedule');
    logActivity({ category: 'Workshop', title: `Cancelled: ${ws.title}`, desc: reason, route: 'calendar' });
    emit('workshop:updated', { id: wsId, cancelled: true });
    return true;
  }

  /* ------------------------------------------------------------------------
     Digital Certificate Center (Demo Issue & Local Verification)
     ------------------------------------------------------------------------ */
  function verifyCertificate(certId) {
    const clean = String(certId || '').trim().toUpperCase();
    if (!clean) return { found: false, reason: 'Enter a certificate ID to verify.' };
    const s = store.getState();
    const all = [...(s.demoCertificates || []), ...(s.studentProfile.certificates || [])];
    const match = all.find((c) => String(c.id || '').toUpperCase() === clean);
    if (!match) return { found: false, reason: 'No matching local DEMO certificate found in this browser.' };
    return { found: true, certificate: match };
  }

  function issueDemoCertificate(wsId, studentName) {
    const s = store.getState();
    const ws = s.workshops.find((w) => w.id === wsId);
    if (!ws) return { ok: false, reason: 'Workshop not found.' };
    const holder = (studentName || s.studentProfile.studentName || 'Demo Student').trim();
    s.demoCertificates = s.demoCertificates || [];
    const existing = s.demoCertificates.find((c) => c.workshopId === wsId && c.holder === holder);
    if (existing) return { ok: false, reason: `Demo certificate already issued (${existing.id}).` };
    const cert = {
      id: `CSHUB-DEMO-${wsId.replace(/^ws-/, '').toUpperCase().slice(0, 8)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
      workshopId: wsId,
      holder,
      title: `Participation — ${ws.title}`,
      issuer: 'Dept. of Computer Science, Sangamner College (Demo)',
      date: new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })
    };
    s.demoCertificates.unshift(cert);
    s.studentProfile.certificates.unshift(cert);
    store.save();
    store.addNotification('Demo Certificate Issued', `Issued ${cert.id} for "${ws.title}" (Frontend demo only).`, 'workshop');
    logActivity({ category: 'Achievement', title: `Demo Certificate: ${ws.title}`, desc: `Issued ${cert.id} to ${holder}`, route: 'dashboard' });
    emit('achievement:unlocked', { id: cert.id, title: 'Demo Certificate Issued', desc: cert.title });
    return { ok: true, certificate: cert };
  }

  /* ------------------------------------------------------------------------
     Multi-Format Executive Report Generator (100% Live Data!)
     ------------------------------------------------------------------------ */
  function generateExecutiveReport(type = 'monthly') {
    const s = store.getState();
    const an = computeAnalytics();
    const generatedAt = window.CSHub.utils.formatIST ? window.CSHub.utils.formatIST() : new Date().toISOString();
    const base = { generatedAt, demoDisclaimer: 'DEMO DATA ONLY — frontend localStorage snapshot, not official institutional records.' };

    if (type === 'faculty') {
      return {
        ...base,
        reportType: 'Faculty Activity Report (Demo)',
        rows: s.facultyProfiles.map((f) => ({
          name: f.name,
          designation: f.designation,
          assignedWorkshops: s.workshops.filter((w) => w.assignedFacultyId === f.id).length,
          editableWeeklyHoursDemo: (s.facultyWorkloadDemo && s.facultyWorkloadDemo[f.id] && s.facultyWorkloadDemo[f.id].weeklyHours) || 'Not set (Editable)',
          note: 'Subject to official confirmation'
        }))
      };
    }
    if (type === 'participation') {
      return {
        ...base,
        reportType: 'Workshop Participation Report (Demo)',
        totalDemoEnrolled: an.totalEnrolled,
        fillRatePct: an.fillRatePct,
        byCourse: an.participationByCourse,
        workshops: s.workshops.map((w) => ({
          title: w.title,
          status: w.cancelled ? 'Cancelled' : w.approvalStatus,
          enrolledDemo: w.enrolledDemo || 0,
          capacity: w.capacity || 0,
          waitlistCount: (s.waitlist && s.waitlist[w.id] ? s.waitlist[w.id].length : 0)
        }))
      };
    }
    if (type === 'achievements') {
      return {
        ...base,
        reportType: 'Student Achievement Report (Demo)',
        featuredProjects: s.projects.filter((p) => p.featured).map((p) => ({ title: p.title, category: p.category, status: p.status })),
        challengeWinners: (s.challengeSubmissions || []).filter((c) => c.isWinner).map((c) => ({ title: c.title, team: c.team, score: c.judgeScore })),
        demoCertificatesCount: (s.demoCertificates || []).length,
        passportSummary: computePassportSummary()
      };
    }
    if (type === 'feedback') {
      const fbs = s.feedback || [];
      const avg = fbs.length ? Number((fbs.reduce((sum, f) => sum + Number(f.rating || 0), 0) / fbs.length).toFixed(2)) : 0;
      return { ...base, reportType: 'Event Feedback Report (Demo)', totalResponses: fbs.length, averageRating: avg, responses: fbs };
    }
    if (type === 'semester') {
      return {
        ...base,
        reportType: 'Semester Summary Report (Demo)',
        analytics: an,
        totalProjects: s.projects.length,
        totalChallenges: (s.challenges || []).length,
        guestInvitations: s.guestInvitations.length,
        venuesConfigured: s.venues.length
      };
    }
    return { ...base, reportType: 'Monthly Activity Report (Demo)', analytics: an, recentActivity: (s.activityLog || []).slice(0, 15) };
  }

  function deleteWorkshop(wsId, actorLabel = 'Demo Role') {
    const s = store.getState();
    const idx = s.workshops.findIndex((w) => w.id === wsId);
    if (idx < 0) return false;
    const [removed] = s.workshops.splice(idx, 1);
    s.savedWorkshops = s.savedWorkshops.filter((id) => id !== wsId);
    s.compareList = s.compareList.filter((id) => id !== wsId);
    s.registeredWorkshops = s.registeredWorkshops.filter((id) => id !== wsId);
    if (s.waitlist && s.waitlist[wsId]) delete s.waitlist[wsId];
    store.save();
    store.addNotification('Workshop Removed (Demo)', `"${removed.title}" was deleted by ${actorLabel}. Connected views updated.`, 'schedule');
    logActivity({ category: 'Workshop', title: `Deleted: ${removed.title}`, desc: `Removed by ${actorLabel} (demo).`, route: 'workshops' });
    emit('workshop:deleted', { id: wsId, title: removed.title });
    checkAchievementsAndScore(`Removed ${removed.title}`);
    return true;
  }

  /* ------------------------------------------------------------------------
     Dynamic Achievement Unlock & Score History Tracking
     ------------------------------------------------------------------------ */
  function checkAchievementsAndScore(reason = 'Activity updated') {
    const s = store.getState();
    const summary = computePassportSummary();
    if (!Array.isArray(s.lastUnlockedBadges)) s.lastUnlockedBadges = [];
    if (!Array.isArray(s.scoreHistory)) s.scoreHistory = [];

    const currentlyUnlocked = summary.unlockedBadges.filter((b) => b.unlocked);
    currentlyUnlocked.forEach((b) => {
      if (!s.lastUnlockedBadges.includes(b.id)) {
        s.lastUnlockedBadges.push(b.id);
        emit('achievement:unlocked', { id: b.id, title: b.title, desc: b.desc });
      }
    });

    const lastScore = s.scoreHistory.length ? s.scoreHistory[0].score : null;
    if (lastScore !== summary.points) {
      s.scoreHistory.unshift({
        id: uid('sc'),
        score: summary.points,
        reason,
        date: new Date().toLocaleDateString('en-IN')
      });
      if (s.scoreHistory.length > 25) s.scoreHistory.length = 25;
      emit('score:updated', { score: summary.points, reason });
    }
    store.save();
    return summary;
  }

  /* ------------------------------------------------------------------------
     100% Live Derived Analytics (Zero Hardcoded Dashboard Numbers!)
     ------------------------------------------------------------------------ */
  function computeAnalytics() {
    const s = store.getState();
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthBuckets = new Map();
    s.workshops.forEach((w) => {
      let label = 'TBA';
      if (w.date && /^\d{4}-\d{2}/.test(w.date)) {
        const mIdx = Number(w.date.slice(5, 7)) - 1;
        label = monthNames[mIdx] || 'TBA';
      }
      monthBuckets.set(label, (monthBuckets.get(label) || 0) + 1);
    });
    const workshopsByMonth = Array.from(monthBuckets.entries()).map(([label, value]) => ({ label, value }));

    const courseBuckets = new Map();
    s.workshops.forEach((w) => {
      const enrolled = Number(w.enrolledDemo) || 0;
      const elig = (w.eligibility && w.eligibility.length) ? w.eligibility : ['All UG / PG'];
      const primary = elig[0].length > 10 ? elig[0].replace('Computer Science', 'CS').slice(0, 10) : elig[0];
      courseBuckets.set(primary, (courseBuckets.get(primary) || 0) + Math.max(1, enrolled));
    });
    const participationByCourse = Array.from(courseBuckets.entries()).slice(0, 6).map(([label, value]) => ({ label, value }));

    let ugCount = 0;
    let pgCount = 0;
    s.workshops.forEach((w) => {
      const joined = (w.eligibility || []).join(' ').toLowerCase();
      const enrolled = Math.max(1, Number(w.enrolledDemo) || 0);
      if (joined.includes('msc') || joined.includes('mca') || joined.includes('pg')) pgCount += enrolled;
      else ugCount += enrolled;
      if (joined.includes('all')) ugCount += Math.round(enrolled * 0.5);
    });
    const ugVsPg = [
      { label: 'UG Tracks', value: ugCount, color: '#2855C5' },
      { label: 'PG Tracks', value: pgCount, color: '#14243A' }
    ];

    const stageCounts = {};
    s.projects.forEach((p) => { stageCounts[p.status] = (stageCounts[p.status] || 0) + 1; });
    const projectStages = Object.entries(stageCounts).map(([label, value]) => ({ label, value }));

    const totalEnrolled = s.workshops.reduce((sum, w) => sum + (Number(w.enrolledDemo) || 0), 0);
    const totalCapacity = Math.max(1, s.workshops.reduce((sum, w) => sum + (Number(w.capacity) || 0), 0));

    return {
      workshopsByMonth,
      participationByCourse,
      ugVsPg,
      projectStages,
      freeCount: s.workshops.filter((w) => w.paymentType === 'Free').length,
      paidCount: s.workshops.filter((w) => w.paymentType === 'Paid').length,
      onlineCount: s.workshops.filter((w) => w.mode === 'Online').length,
      offlineCount: s.workshops.filter((w) => w.mode === 'Offline').length,
      hybridCount: s.workshops.filter((w) => w.mode === 'Hybrid').length,
      totalEnrolled,
      totalCapacity,
      fillRatePct: Math.min(100, Math.round((totalEnrolled / totalCapacity) * 100)),
      pendingApprovals: s.workshops.filter((w) => ['Submitted', 'HOD Review', 'Principal Approval', 'Needs Revision'].includes(w.approvalStatus)).length,
      publishedCount: s.workshops.filter((w) => w.approvalStatus === 'Published').length,
      facultyActivity: s.facultyProfiles.map((f) => ({ label: f.name, value: (f.workshopsCountDemo || 0) + (f.projectsGuidedDemo || 0) })),
      challengeSubsCount: (s.challengeSubmissions || []).length
    };
  }

  /* ------------------------------------------------------------------------
     Dynamic Student Skill Passport Calculation (Derived From Real Demo Actions!)
     ------------------------------------------------------------------------ */
  function computePassportSummary() {
    const s = store.getState();
    const p = s.studentProfile;
    const regCount = s.registeredWorkshops.length;
    const qrCount = (s.qrCheckins || []).length;
    const userProjects = s.projects.filter((pr) => pr.isUserCreated);
    const totalWallProjects = s.projects.filter((pr) => pr.featured).length;
    const challengeCount = (s.challengeSubmissions || []).length;
    const wonChallenges = (s.challengeSubmissions || []).filter((c) => c.isWinner).length;
    const acceptedMentors = (s.mentorshipRequests || []).filter((m) => m.status === 'Accepted').length;
    const savedRes = (s.savedResources || []).length;
    const qaPosts = s.discussions.filter((d) => d.isUserCreated).length;

    const points =
      regCount * POINTS_RULES.workshopReg +
      qrCount * POINTS_RULES.qrCheckin +
      userProjects.length * POINTS_RULES.projectSubmitted +
      userProjects.filter((pr) => pr.featured).length * POINTS_RULES.projectWallApproved +
      challengeCount * POINTS_RULES.challengeSubmitted +
      wonChallenges * POINTS_RULES.challengeWinner +
      acceptedMentors * POINTS_RULES.mentorshipAccepted +
      qaPosts * POINTS_RULES.discussionPost;

    const unlockedBadges = [
      { id: 'bdg-exp', title: 'Early Explorer', desc: 'Active inside CS Workshop Hub demo ecosystem', icon: 'compass', tone: 'blue', unlocked: true },
      { id: 'bdg-reg', title: 'Workshop Learner', desc: `Registered for ${regCount} demo workshop(s)`, icon: 'layers', tone: 'blue', unlocked: regCount >= 1 },
      { id: 'bdg-qr', title: 'Attendance Checked', desc: `Completed ${qrCount} simulated QR check-in(s)`, icon: 'shieldCheck', tone: 'green', unlocked: qrCount >= 1 },
      { id: 'bdg-bld', title: 'Project Builder', desc: `Submitted ${userProjects.length} custom project(s)`, icon: 'rocket', tone: 'navy', unlocked: userProjects.length >= 1 },
      { id: 'bdg-chl', title: 'Arena Challenger', desc: `Entered ${challengeCount} innovation challenge(s)`, icon: 'zap', tone: 'navy', unlocked: challengeCount >= 1 },
      { id: 'bdg-mnt', title: 'Mentor Connected', desc: `${acceptedMentors} accepted mentorship session(s)`, icon: 'userCheck', tone: 'green', unlocked: acceptedMentors >= 1 },
      { id: 'bdg-lib', title: 'Curated Learner', desc: `Saved ${savedRes} learning resource(s)`, icon: 'bookOpen', tone: 'blue', unlocked: savedRes >= 1 },
      { id: 'bdg-qa', title: 'Community Peer', desc: `Posted ${qaPosts} Q&A question(s)`, icon: 'messageSquare', tone: 'blue', unlocked: qaPosts >= 1 }
    ];

    const completionPct = Math.min(100, Math.round((unlockedBadges.filter((b) => b.unlocked).length / unlockedBadges.length) * 100));

    return {
      profile: p,
      regCount,
      qrCount,
      userProjectsCount: userProjects.length,
      totalWallProjects,
      challengeCount,
      wonChallenges,
      acceptedMentors,
      savedRes,
      qaPosts,
      points,
      unlockedBadges,
      completionPct
    };
  }

  /* ------------------------------------------------------------------------
     Dynamic Innovation Leaderboard (Live Student Score Blended With Demo Rows)
     ------------------------------------------------------------------------ */
  function computeLeaderboard() {
    const s = store.getState();
    const summary = computePassportSummary();
    const baseRows = (s.leaderboard || []).map((row) => ({ ...row, isLiveYou: false }));

    const liveRow = {
      id: 'lb-live-you',
      name: `${s.studentProfile.studentName} (Live Demo)`,
      course: s.studentProfile.course || 'TY BCS',
      category: summary.challengeCount > 0 ? 'Challenges' : (summary.userProjectsCount > 0 ? 'Projects' : 'Workshops'),
      score: summary.points,
      badge: `${summary.unlockedBadges.filter((b) => b.unlocked).length} Badges Unlocked`,
      delta: summary.points > 0 ? 'LIVE' : '0',
      isLiveYou: true
    };

    return [...baseRows, liveRow].sort((a, b) => b.score - a.score);
  }

  /* ------------------------------------------------------------------------
     Due Reminder Check (In-App Only — Zero Background Push/Email/SMS)
     ------------------------------------------------------------------------ */
  function checkDueReminders() {
    const s = store.getState();
    const now = Date.now();
    let triggered = 0;
    (s.reminders || []).forEach((r) => {
      if (r.status !== 'Active' || r.notifiedDue) return;
      if (r.timing === 'Custom' && r.customDateTime) {
        const dt = new Date(r.customDateTime).getTime();
        if (!Number.isNaN(dt) && dt <= now) {
          r.notifiedDue = true;
          triggered++;
          store.addNotification('Reminder Due (In-App Demo)', `"${r.eventTitle}" custom reminder is due now.`, 'reminder');
        }
      }
    });
    if (triggered > 0) {
      store.save();
      toast(`${triggered} local demo reminder(s) became due.`, 'info');
    }
    return triggered;
  }

  /* ------------------------------------------------------------------------
     Delete Individual Notification
     ------------------------------------------------------------------------ */
  function deleteNotification(notifId) {
    const s = store.getState();
    s.notifications = s.notifications.filter((n) => n.id !== notifId);
    store.save();
    store.updateNotifBadge();
    emit('notification:deleted', { id: notifId });
  }

  window.CSHub.engine = {
    POINTS_RULES,
    ROLE_PERMISSIONS,
    canPerform,
    isDeadlinePassed,
    getPublishedWorkshops,
    seatsRemaining,
    logActivity,
    registerForWorkshop,
    cancelWorkshopRegistration,
    transitionWorkshopStatus,
    unpublishWorkshop,
    cancelWorkshop,
    deleteWorkshop,
    verifyCertificate,
    issueDemoCertificate,
    generateExecutiveReport,
    checkAchievementsAndScore,
    computeAnalytics,
    computePassportSummary,
    computeLeaderboard,
    checkDueReminders,
    deleteNotification
  };
})();
