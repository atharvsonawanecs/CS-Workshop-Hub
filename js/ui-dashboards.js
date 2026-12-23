/* ==========================================================================
   CS WORKSHOP HUB — LOGIN GATEWAY & 7 ROLE DASHBOARDS
   Principal, HOD, Faculty (4 profiles), Student, Guest, Alumni, Admin
   Frontend-only DEMO LOGIN — never collects or stores real passwords.
   ========================================================================== */

window.CSHub = window.CSHub || {};

(function () {
  'use strict';

  const { esc, safeUrl, isValidLinkedInUrl, initials, uid, formatINR, formatDateShort, statusBadgeClass, toast, copyText, openModal, closeModal, confirmAction, downloadJson } = window.CSHub.utils;
  const { icon } = window.CSHub.icons;
  const store = window.CSHub.store;
  const charts = window.CSHub.charts;
  const ai = window.CSHub.aiEngine;
  const modals = window.CSHub.modals;

  const NETWORK_SECTIONS = [
    'enrollment-analytics', 'dept-performance', 'dev-profile', 'directory',
    'teams', 'tracker', 'wallet', 'my-timeline', 'skill-gap', 'dev-leaderboard'
  ];

  const INST_SECTIONS = [
    'command-overview', 'dept-overview', 'mapping', 'supervision', 'workload',
    'my-students', 'dedup-analytics', 'approval-center', 'comm-center',
    'research-hub', 'my-supervisor', 'inst-reports'
  ];

  const ui = {
    selectedLoginRole: null,
    selectedFacultyId: 'fac-sitaram-kawade',
    activeSection: 'overview',
    sidebarCollapsed: false
  };

  /* ------------------------------------------------------------------------
     Helper Analytics Computed From Current Local State
     ------------------------------------------------------------------------ */
  function computeMetrics() {
    const s = store.getState();
    const freeCount = s.workshops.filter((w) => w.paymentType === 'Free').length;
    const paidCount = s.workshops.filter((w) => w.paymentType === 'Paid').length;
    const onlineCount = s.workshops.filter((w) => w.mode === 'Online').length;
    const offlineCount = s.workshops.filter((w) => w.mode === 'Offline').length;
    const hybridCount = s.workshops.filter((w) => w.mode === 'Hybrid').length;
    const totalDemoEnrolled = s.workshops.reduce((sum, w) => sum + (Number(w.enrolledDemo) || 0), 0);
    const pendingApprovals = s.workshops.filter((w) => ['Submitted', 'HOD Review', 'Principal Approval', 'Needs Revision'].includes(w.approvalStatus)).length;
    return { freeCount, paidCount, onlineCount, offlineCount, hybridCount, totalDemoEnrolled, pendingApprovals };
  }

  function roleDef(roleId) {
    return window.CSHub.DATA.demoRoles.find((r) => r.id === roleId) || window.CSHub.DATA.demoRoles[3];
  }

  function getDisplayUser() {
    const s = store.getState();
    const r = s.session.role;
    const D = window.CSHub.DATA;
    if (r === 'principal') return { name: D.leadership.principal.name, roleLabel: 'Principal (Demo Mode)' };
    if (r === 'hod') return { name: D.leadership.hod.name, roleLabel: 'HOD, Computer Science (Demo)' };
    if (r === 'faculty') {
      const f = s.facultyProfiles.find((x) => x.id === s.session.facultyId) || s.facultyProfiles[0];
      return { name: f.name, roleLabel: 'Faculty / Staff (Demo)' };
    }
    if (r === 'student') return { name: s.studentProfile.studentName, roleLabel: `${s.studentProfile.course} • Student (Demo)` };
    if (r === 'guest') return { name: s.guestProfile.name, roleLabel: 'Guest Expert (Demo)' };
    if (r === 'alumni') return { name: s.alumniProfile.name, roleLabel: 'Alumni Mentor (Demo)' };
    if (r === 'admin') return { name: 'Demo Platform Admin', roleLabel: 'Admin CMS (Demo)' };
    return { name: 'Guest Visitor', roleLabel: 'Public' };
  }

  /* ------------------------------------------------------------------------
     LOGIN GATEWAY (7 Separate Branded Role Modules)
     ------------------------------------------------------------------------ */
  function renderLogin() {
    const D = window.CSHub.DATA;
    const s = store.getState();

    if (!ui.selectedLoginRole) {
      return `
        <section class="page-hero-band">
          <div class="container page-hero-inner">
            <div>
              <span class="badge badge-amber mb-2">${icon('shield', 12)} DEMO LOGIN GATEWAY — NO REAL AUTHENTICATION</span>
              <h1>Select Your Portal</h1>
              <p class="section-lead">Choose a role below to explore a dedicated dashboard interface inside this frontend-only Technofest 2026–27 prototype.</p>
            </div>
            ${s.session.rememberedRole ? `<button type="button" class="btn btn-primary btn-sm" data-pick-role="${esc(s.session.rememberedRole)}">${icon('logIn', 15)} Resume ${esc(s.session.rememberedRole.toUpperCase())} Demo</button>` : ''}
          </div>
        </section>

        <section class="login-gateway-wrap">
          <div class="container">
            <div class="notice-banner notice-banner--amber mb-4">
              ${icon('alertTriangle', 18)}
              <div><strong>Important Security & Honesty Notice:</strong> This is a static frontend competition prototype using a simulated <strong>DEMO LOGIN</strong>. Do <strong>not</strong> enter real college, email, or personal passwords. Nothing entered in password fields is stored or transmitted.</div>
            </div>

            <div class="role-select-grid">
              ${D.demoRoles.map((r) => `
                <button type="button" class="role-card" style="--role-accent:${r.accent};--role-bg:${r.bg};" data-pick-role="${esc(r.id)}">
                  <div class="flex-between w-full">
                    <div class="role-icon-box">${icon(r.icon, 22)}</div>
                    <span class="badge badge-demo">Demo Role</span>
                  </div>
                  <h2 style="font-size:1.12rem;">${esc(r.label)}</h2>
                  <p class="text-xs fw-600" style="color:${r.accent};">${esc(r.personName)}</p>
                  <p class="text-xs text-muted">${esc(r.subtitle)}</p>
                  <span class="text-xs fw-600 text-royal mt-auto" style="display:inline-flex;align-items:center;gap:0.3rem;">Open Login Screen ${icon('arrowRight', 13)}</span>
                </button>
              `).join('')}
            </div>
          </div>
        </section>
      `;
    }

    const r = roleDef(ui.selectedLoginRole);
    const facultyPickerHtml = r.id === 'faculty' ? `
      <div class="form-group">
        <label class="form-label" for="login-faculty-pick">Select Faculty / Staff Profile (Demo)</label>
        <select id="login-faculty-pick" class="form-control">
          ${s.facultyProfiles.map((f) => `<option value="${esc(f.id)}" ${f.id === ui.selectedFacultyId ? 'selected' : ''}>${esc(f.name)} — Dept. of CS</option>`).join('')}
        </select>
        <span class="form-hint">Designations are editable inside the Faculty Dashboard and subject to confirmation.</span>
      </div>
    ` : '';

    return `
      <section class="login-gateway-wrap">
        <div class="container">
          <div class="mb-3">
            <button type="button" class="btn btn-outline btn-sm" id="login-back-btn">${icon('arrowLeft', 15)} Back to Role Selection</button>
          </div>
          <div class="role-login-shell">
            <div class="role-login-brand" style="--role-dark:${r.dark};">
              <div>
                <span class="badge badge-sky mb-3">${icon(r.icon, 12)} ${esc(r.label)} • DEMO</span>
                <h2 class="mb-2">${esc(r.title)}</h2>
                <p>${esc(r.welcome)}</p>
              </div>
              <div class="notice-banner notice-banner--navy">
                ${icon('info', 16)}
                <div>
                  <strong>Demo Login Instructions:</strong><br>
                  Username: <code style="color:var(--soft-sky-blue);">${esc(r.demoUser)}</code><br>
                  Password: leave blank or type any placeholder (never stored).
                </div>
              </div>
            </div>

            <div class="role-login-form-side">
              <div>
                <span class="badge badge-amber mb-2">DEMO LOGIN — NOT REAL AUTHENTICATION</span>
                <h3 style="font-size:1.35rem;">Sign In to ${esc(r.personName)}</h3>
                <p class="text-xs text-muted mt-1">Sangamner College • Department of Computer Science</p>
              </div>

              <form id="role-login-form" style="display:flex;flex-direction:column;gap:0.9rem;" novalidate>
                ${facultyPickerHtml}
                <div class="form-group">
                  <label class="form-label" for="login-username">Email / Username (Demo)</label>
                  <input id="login-username" class="form-control" type="text" value="${esc(r.demoUser)}" autocomplete="off">
                </div>
                <div class="form-group">
                  <label class="form-label" for="login-password">Password (Placeholder Only — Never Stored)</label>
                  <div class="password-wrap">
                    <input id="login-password" class="form-control" type="password" placeholder="Optional demo placeholder" autocomplete="off">
                    <button type="button" class="password-toggle" id="login-pw-toggle" aria-label="Show password">${icon('eye', 16)}</button>
                  </div>
                </div>
                <div class="flex-between">
                  <label class="checkbox-row"><input id="login-remember" type="checkbox" ${s.session.rememberedRole === r.id ? 'checked' : ''}> Remember role selection (never password)</label>
                  <button type="button" class="btn btn-ghost btn-xs" id="login-forgot-btn">Forgot password?</button>
                </div>
                <button type="submit" class="btn btn-primary w-full">${icon('logIn', 16)} Enter ${esc(r.title)}</button>
              </form>

              <p class="text-xs text-muted" style="border-top:1px solid var(--border-gray);padding-top:0.8rem;">
                Do not enter real institutional credentials. This UI demonstrates role-based frontend navigation for Technofest 2026–27.
              </p>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     Sidebar Navigation Definitions Per Role
     ------------------------------------------------------------------------ */
  function getMenuForRole(role) {
    const s = store.getState();
    const pending = s.workshops.filter((w) => ['Submitted', 'HOD Review', 'Principal Approval', 'Needs Revision'].includes(w.approvalStatus)).length;
    const activeRems = (s.reminders || []).filter((r) => r.status === 'Active').length;
    if (role === 'principal') {
      return [
        ['overview', 'barChart', 'Institutional Overview'],
        ['command-overview', 'shieldCheck', 'Command Center (Live)'],
        ['mapping', 'gitBranch', 'Faculty–Student Map'],
        ['supervision', 'rocket', 'Project Supervision'],
        ['workload', 'users', 'Faculty Workload'],
        ['dedup-analytics', 'barChart', 'Unique Analytics'],
        ['approval-center', 'checkCircle', 'Approval Center'],
        ['research-hub', 'bookOpen', 'Research Hub'],
        ['calendar', 'calendar', 'College Calendar'],
        ['approvals', 'checkCircle', 'Workshop Approvals', pending],
        ['venues', 'building', 'Venue Management', s.venues.length],
        ['enrollment-analytics', 'barChart', 'Enrollment Analytics'],
        ['dept-performance', 'pieChart', 'Dept. Performance'],
        ['analytics', 'pieChart', 'Detailed Analytics'],
        ['announcements', 'megaphone', 'Announcements'],
        ['inst-reports', 'download', 'Reports & CSV'],
        ['reports', 'fileText', 'Executive Reports']
      ];
    }
    if (role === 'hod') {
      return [
        ['overview', 'layers', 'Department Overview'],
        ['dept-overview', 'shieldCheck', 'Scoped Dept. Hub'],
        ['mapping', 'gitBranch', 'Faculty–Student Map'],
        ['supervision', 'rocket', 'Project Supervision'],
        ['workload', 'users', 'Workload & Reports'],
        ['dedup-analytics', 'barChart', 'Unique Analytics'],
        ['approval-center', 'checkCircle', 'Approval Center'],
        ['comm-center', 'messageSquare', 'Comm Center (Demo)'],
        ['research-hub', 'bookOpen', 'Research Hub'],
        ['calendar', 'calendar', 'Dept. Calendar'],
        ['workflow', 'gitBranch', 'Workshop Workflow', pending],
        ['venues', 'building', 'Venue Management', s.venues.length],
        ['enrollment-analytics', 'barChart', 'Enrollment Analytics'],
        ['dept-performance', 'pieChart', 'Dept. Performance'],
        ['faculty', 'users', 'Faculty & Workload'],
        ['projects', 'rocket', 'Project Showcase'],
        ['guests', 'award', 'Guest Coordination', s.guestInvitations.length],
        ['announcements', 'megaphone', 'Announcements'],
        ['inst-reports', 'download', 'Dept. Reports & CSV'],
        ['analytics', 'barChart', 'Reports & Analytics']
      ];
    }
    if (role === 'faculty') {
      return [
        ['overview', 'bookOpen', 'Overview'],
        ['my-students', 'users', 'My Students & Notes'],
        ['supervision', 'rocket', 'Project Supervision'],
        ['approval-center', 'checkCircle', 'Approval Center'],
        ['comm-center', 'messageSquare', 'Comm Center (Demo)'],
        ['research-hub', 'bookOpen', 'Research Hub'],
        ['calendar', 'calendar', 'Calendar & Events'],
        ['my-workshops', 'layers', 'My Events & Rosters'],
        ['create-workshop', 'plus', 'Create Workshop'],
        ['attendance', 'userCheck', 'Attendance (Demo)'],
        ['enrollment-analytics', 'barChart', 'Enrollment Analytics'],
        ['projects', 'rocket', 'Showcase Projects'],
        ['qa', 'messageSquare', 'Student Q&A'],
        ['mentorship', 'userCheck', 'Mentorship Requests'],
        ['live-resources', 'video', 'Live & Resources'],
        ['announcements', 'megaphone', 'Announcements'],
        ['inst-reports', 'download', 'Reports & CSV'],
        ['profile', 'user', 'Profile Editor']
      ];
    }
    if (role === 'student') {
      return [
        ['overview', 'graduationCap', 'Dashboard Home'],
        ['my-supervisor', 'userCheck', 'My Faculty & Progress'],
        ['supervision', 'rocket', 'Supervised Projects'],
        ['comm-center', 'messageSquare', 'Faculty Messages'],
        ['research-hub', 'bookOpen', 'Research Hub'],
        ['reminders', 'bell', 'My Reminders', activeRems],
        ['passport', 'award', 'Innovation Passport'],
        ['dev-profile', 'user', 'Developer Profile'],
        ['directory', 'users', 'Student Directory'],
        ['teams', 'gitBranch', 'Project Teams'],
        ['workshops', 'layers', 'My Registrations'],
        ['recommended', 'sparkles', 'AI Recommended'],
        ['tracker', 'briefcase', 'Internship Tracker'],
        ['wallet', 'badgeCheck', 'Achievement Wallet'],
        ['skill-gap', 'target', 'Skill Gap Analyzer'],
        ['dev-leaderboard', 'award', 'Dev Leaderboard'],
        ['my-timeline', 'clock', 'Activity Timeline'],
        ['projects', 'rocket', 'My Projects'],
        ['team', 'users', 'My Team Finder'],
        ['roadmap', 'target', 'Skills & Roadmap'],
        ['certificates', 'badgeCheck', 'Certificate Center'],
        ['qa', 'messageSquare', 'Q&A Discussions'],
        ['profile', 'user', 'My Profile']
      ];
    }
    if (role === 'guest') {
      return [
        ['overview', 'award', 'Speaking Summary'],
        ['invitations', 'mail', 'Invited Workshops', s.guestInvitations.length],
        ['schedule', 'calendar', 'Schedule & Meetings'],
        ['reminders', 'bell', 'Session Reminders', activeRems],
        ['presentations', 'fileText', 'Presentation Links'],
        ['qa', 'messageSquare', 'Student Questions'],
        ['feedback', 'star', 'Session Feedback'],
        ['profile', 'user', 'My Profile']
      ];
    }
    if (role === 'alumni') {
      return [
        ['overview', 'briefcase', 'Alumni Home'],
        ['mentorship', 'userCheck', 'Mentorship Requests'],
        ['opportunities', 'compass', 'Share Opportunity'],
        ['qa', 'messageSquare', 'Answer Q&A'],
        ['projects', 'rocket', 'Review Projects'],
        ['profile', 'linkedin', 'Career & LinkedIn']
      ];
    }
    return [
      ['overview', 'settings', 'CMS Overview'],
      ['users', 'users', 'Sample Users'],
      ['workshops', 'layers', 'Manage Workshops'],
      ['calendar', 'calendar', 'Calendar Events'],
      ['venues', 'building', 'Campus Venues', s.venues.length],
      ['enrollment-analytics', 'barChart', 'Enrollment Analytics'],
      ['dept-performance', 'pieChart', 'Dept. Performance'],
      ['projects', 'rocket', 'Manage Projects'],
      ['announcements', 'megaphone', 'Announcements'],
      ['guests', 'mail', 'Guest Invitations'],
      ['categories', 'grid', 'Categories'],
      ['resources', 'bookOpen', 'Learning Resources'],
      ['moderation', 'shield', 'Moderate Q&A'],
      ['data', 'database', 'Data & Reset']
    ];
  }

  /* ------------------------------------------------------------------------
     Shared Dashboard Snippets
     ------------------------------------------------------------------------ */
  function kpiCard(label, value, meta, ic) {
    const isNum = typeof value === 'number' && Number.isFinite(value);
    return `
      <div class="kpi-card tilt-3d">
        <div class="kpi-top">
          <span class="kpi-label">${esc(label)}</span>
          <span class="kpi-icon">${icon(ic, 16)}</span>
        </div>
        <div class="kpi-value"${isNum ? ` data-count-to="${value}"` : ''}>${esc(value)}</div>
        <span class="kpi-meta">${esc(meta)}</span>
      </div>
    `;
  }

  function guestInviteFormHtml() {
    const D = window.CSHub.DATA;
    return `
      <div class="card mb-3">
        <div class="flex-between mb-2">
          <h3 style="font-size:1.05rem;">Create Guest Invitation (Demo — No Real Email Sent)</h3>
          <select id="inv-template-pick" class="form-control filter-select" aria-label="Load invitation template">
            <option value="">Load sample invitation template...</option>
            ${D.constants.invitationTemplates.map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')}
          </select>
        </div>
        <form id="guest-inv-form" class="form-grid">
          <div class="form-group"><label class="form-label" for="gi-name">Guest Name *</label><input id="gi-name" class="form-control" required placeholder="e.g. Guest Expert (Demo)"></div>
          <div class="form-group"><label class="form-label" for="gi-email">Email (Demo placeholder)</label><input id="gi-email" type="email" class="form-control" placeholder="guest@example.invalid"></div>
          <div class="form-group"><label class="form-label" for="gi-org">Organization</label><input id="gi-org" class="form-control" placeholder="University / Company"></div>
          <div class="form-group"><label class="form-label" for="gi-cat">Category</label><select id="gi-cat" class="form-control">${D.constants.guestCategories.map((c) => `<option>${esc(c)}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label" for="gi-topic">Session Topic *</label><input id="gi-topic" class="form-control" required placeholder="e.g. Practical Cloud Security"></div>
          <div class="form-group"><label class="form-label" for="gi-date">Proposed Date</label><input id="gi-date" type="date" class="form-control" value="2027-01-29"></div>
          <div class="form-group"><label class="form-label" for="gi-dur">Duration</label><input id="gi-dur" class="form-control" value="2 Hours"></div>
          <div class="form-group"><label class="form-label" for="gi-mode">Mode</label><select id="gi-mode" class="form-control"><option>Online</option><option>Offline</option><option>Hybrid</option></select></div>
          <div class="form-group"><label class="form-label" for="gi-prov">Meeting Provider</label><select id="gi-prov" class="form-control">${D.constants.meetingProviders.map((m) => `<option>${esc(m)}</option>`).join('')}<option>On Campus</option></select></div>
          <div class="form-group form-full"><label class="form-label" for="gi-msg">Invitation Message</label><textarea id="gi-msg" class="form-control" rows="4" placeholder="Write invitation message or load a template above..."></textarea></div>
          <div class="form-full flex-row" style="justify-content:flex-end;">
            <button type="button" class="btn btn-outline btn-sm" id="gi-preview-btn">${icon('eye', 14)} Preview Invitation</button>
            <button type="submit" class="btn btn-primary btn-sm">${icon('send', 14)} Save Demo Invitation</button>
          </div>
        </form>
      </div>
    `;
  }

  function announcementCreatorHtml(defaultAuthor) {
    return `
      <div class="card mb-3">
        <h3 style="font-size:1rem;margin-bottom:0.65rem;">Publish Announcement (Local Demo)</h3>
        <form id="dash-ann-form" class="form-grid">
          <div class="form-group"><label class="form-label" for="da-title">Headline *</label><input id="da-title" class="form-control" required></div>
          <div class="form-group"><label class="form-label" for="da-cat">Category</label><select id="da-cat" class="form-control"><option>Institutional</option><option>Department</option><option>Workshop</option><option>Guest Session</option><option>Opportunity</option></select></div>
          <div class="form-group form-full"><label class="form-label" for="da-body">Notice Text *</label><textarea id="da-body" class="form-control" required></textarea></div>
          <div class="form-full flex-between">
            <label class="checkbox-row"><input id="da-pin" type="checkbox"> Pin to top</label>
            <button type="submit" class="btn btn-primary btn-sm" data-ann-author="${esc(defaultAuthor)}">Publish Locally</button>
          </div>
        </form>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     CAMPUS VENUE MANAGEMENT (Principal, HOD, Admin)
     ------------------------------------------------------------------------ */
  function renderVenueManagementSection() {
    const s = store.getState();
    const V = window.CSHub.venues;
    const conflicts = V ? V.getAllConflicts(s.workshops, s.venues) : [];
    const totalAssigned = s.workshops.filter((w) => w.venueId && w.status !== 'past').length;
    const onlineUpcoming = s.workshops.filter((w) => !w.venueId && w.status === 'upcoming').length;

    return `
      <div class="notice-banner notice-banner--amber">
        ${icon('info', 18)}
        <div><strong>Demo Venue Scheduling Data:</strong> Only officially supplied campus venue names are seeded. Unknown details such as capacity and availability remain editable until officially confirmed by the college office.</div>
      </div>

      <div class="kpi-grid">
        ${kpiCard('Campus Venues', s.venues.length, 'Editable venue records', 'building')}
        ${kpiCard('Scheduled Sessions', totalAssigned, 'Upcoming venue bookings (demo)', 'calendar')}
        ${kpiCard('Online-Only Slots', onlineUpcoming, 'No campus room needed', 'globe')}
        ${kpiCard('Demo Conflicts', conflicts.length, conflicts.length ? 'Review overlaps below' : 'All slots clear (demo)', 'alertTriangle')}
      </div>

      ${conflicts.length ? `
        <div class="notice-banner notice-banner--danger conflict-pulse" role="alert">
          ${icon('alertTriangle', 18)}
          <div>
            <strong>Demo Scheduling Conflicts Detected (${conflicts.length}):</strong>
            <ul style="margin:0.35rem 0 0;padding-left:1.1rem;font-size:0.82rem;">
              ${conflicts.map((c) => `<li><strong>${esc(c.venueName)}</strong> on <strong>${esc(c.date)}</strong>: "${esc(c.first.title)}" (${esc(c.first.time)}) overlaps with "${esc(c.second.title)}" (${esc(c.second.time)}). <button type="button" class="btn btn-outline btn-xs" style="margin-left:0.35rem;" data-edit-ws-sched="${esc(c.second.id)}">Reschedule</button></li>`).join('')}
            </ul>
          </div>
        </div>
      ` : ''}

      <div class="flex-between">
        <div>
          <h3 style="font-size:1.12rem;">Official Campus Venues & Upcoming Schedules</h3>
          <p class="text-xs text-muted">Authorized demo roles can add, edit, and review venue capacities, locations, and bookings.</p>
        </div>
        <div class="flex-row">
          <button type="button" class="btn btn-outline btn-sm" data-open-calendar>${icon('calendar', 14)} Calendar View</button>
          <button type="button" class="btn btn-primary btn-sm" id="btn-add-venue">${icon('plus', 14)} Add Campus Venue</button>
        </div>
      </div>

      <div class="grid-2">
        ${s.venues.map((v) => {
          const upcoming = V ? V.getUpcomingForVenue(v.id, s.workshops) : [];
          const vConflicts = conflicts.filter((c) => c.venueId === v.id);
          return `
            <article class="card" style="border-top:4px solid var(--deep-navy);">
              <div class="card-top">
                <div class="flex-row">
                  <span class="badge badge-sky">${esc(v.type)}</span>
                  ${vConflicts.length ? `<span class="badge badge-danger">${vConflicts.length} Conflict(s)</span>` : '<span class="badge badge-green">No Demo Conflict</span>'}
                </div>
                <span class="badge badge-demo">Demo Data</span>
              </div>
              <h3 class="card-title">${esc(v.name)}</h3>
              <div class="text-xs text-muted mb-2">
                <strong>Location:</strong> ${esc(v.location)}<br>
                <strong>Capacity:</strong> ${esc(V ? V.formatCapacity(v.capacity) : 'Not specified (Editable)')}<br>
                <strong>Availability:</strong> ${esc(v.availability || 'Subject to Confirmation (Demo)')}
              </div>
              ${Number(v.capacity) > 0 ? (() => {
                const maxSlot = Math.max(0, ...upcoming.map((w) => Number(w.enrolledDemo) || 0));
                const capPct = Math.min(100, Math.round((maxSlot / Number(v.capacity)) * 100));
                return `<div class="mb-2"><div class="flex-between text-xs mb-1"><span>Peak Demo Load</span><span class="mono">${maxSlot}/${v.capacity} (${capPct}%)</span></div><div class="progress-track"><div class="progress-fill" style="width:${capPct}%;"></div></div></div>`;
              })() : ''}
              ${v.notes ? `<p class="text-xs text-muted mb-2">${esc(v.notes)}</p>` : ''}

              <div class="mb-3" style="border-top:1px solid var(--border-gray);padding-top:0.7rem;">
                <div class="fw-600 text-xs mb-2">Upcoming Workshop Schedule (${upcoming.length})</div>
                ${upcoming.length ? `
                  <div style="display:flex;flex-direction:column;gap:0.45rem;">
                    ${upcoming.map((w) => `
                      <div class="card card-flat" style="padding:0.6rem 0.75rem;flex-direction:row;align-items:center;justify-content:space-between;gap:0.5rem;flex-wrap:wrap;">
                        <div style="min-width:0;">
                          <div class="fw-600 text-xs">${esc(w.title)}</div>
                          <div class="text-xs text-muted">${esc(w.date || 'TBA')} • ${esc(w.time)} • ${esc(w.mode)}</div>
                        </div>
                        <button type="button" class="btn btn-outline btn-xs" data-edit-ws-sched="${esc(w.id)}">Reschedule</button>
                      </div>
                    `).join('')}
                  </div>
                ` : '<p class="text-xs text-muted">No upcoming workshops assigned to this venue yet.</p>'}
              </div>

              <div class="card-footer">
                <div class="flex-row" style="gap:0.35rem;">
                  <button type="button" class="btn btn-primary btn-xs" data-edit-venue="${esc(v.id)}">${icon('edit', 12)} Edit Details</button>
                  <button type="button" class="btn btn-soft btn-xs" data-cal-venue="${esc(v.id)}">${icon('calendar', 12)} Calendar</button>
                </div>
                <button type="button" class="btn btn-danger-outline btn-xs" data-del-venue="${esc(v.id)}">Delete</button>
              </div>
            </article>
          `;
        }).join('')}
      </div>

      <div class="card">
        <div class="flex-between mb-2">
          <h3 style="font-size:1.02rem;">All Upcoming Workshop Venue Assignments (Demo)</h3>
          <span class="badge badge-demo">Editable Schedules</span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Workshop</th><th>Mode</th><th>Venue</th><th>Date & Time</th><th>Action</th></tr></thead>
            <tbody>
              ${s.workshops.filter((w) => w.status === 'upcoming').map((w) => {
                const vObj = V ? V.findVenue(s.venues, w.venueId) : null;
                const rowConf = V ? V.findConflicts({ venueId: w.venueId, date: w.date, time: w.time, excludeWorkshopId: w.id }, s.workshops) : [];
                return `
                  <tr>
                    <td class="fw-600">${esc(w.title)}</td>
                    <td>${esc(w.mode)}</td>
                    <td>${esc(vObj ? vObj.name : 'Online / TBA')} ${rowConf.length ? '<span class="badge badge-danger">Conflict</span>' : ''}</td>
                    <td>${esc(w.date || 'TBA')} • ${esc(w.time)}</td>
                    <td><button type="button" class="btn btn-outline btn-xs" data-edit-ws-sched="${esc(w.id)}">Assign / Edit</button></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     PRINCIPAL COMMAND CENTER
     ------------------------------------------------------------------------ */
  function renderPrincipalSection(sec) {
    if (sec === 'venues') return renderVenueManagementSection();
    if (sec === 'enrollment-analytics' && window.CSHub.network) return window.CSHub.network.renderEnrollmentAnalytics();
    if (sec === 'dept-performance' && window.CSHub.network) return window.CSHub.network.renderDeptPerformance();
    if (window.CSHub.institutional) {
      if (sec === 'command-overview') return window.CSHub.institutional.renderPrincipalCommandOverview();
      if (sec === 'mapping') return window.CSHub.institutional.renderFacultyMapping('principal');
      if (sec === 'supervision') return window.CSHub.institutional.renderProjectSupervision('principal');
      if (sec === 'workload') return window.CSHub.institutional.renderFacultyWorkload('principal');
      if (sec === 'dedup-analytics') return window.CSHub.institutional.renderDedupAnalytics('principal');
      if (sec === 'approval-center') return window.CSHub.institutional.renderApprovalCenter('principal');
      if (sec === 'research-hub') return window.CSHub.institutional.renderResearchHub('principal');
      if (sec === 'inst-reports') return window.CSHub.institutional.renderReportsHub('principal');
    }
    if (sec === 'calendar') {
      const cal = window.CSHub.calendar;
      const s = store.getState();
      const allEvs = cal ? cal.getAllEvents() : [];
      const upcomingMajor = allEvs.filter((e) => !e.isPast && !e.cancelled).slice(0, 6);
      const utilItems = s.venues.map((v) => ({
        label: v.name,
        value: allEvs.filter((e) => e.venueId === v.id && !e.isPast && !e.cancelled).length
      }));
      return `
        <div class="flex-between">
          <div><h3 style="font-size:1.12rem;">College-Wide Event Calendar (Demo)</h3><p class="text-xs text-muted">Upcoming workshops, seminars, guest lectures, and venue utilization.</p></div>
          <div class="flex-row">
            <button type="button" class="btn btn-outline btn-sm" data-nav="calendar">${icon('calendar', 14)} Open Full Calendar</button>
            <button type="button" class="btn btn-primary btn-sm" data-cal-create-event>${icon('plus', 14)} Create Event</button>
          </div>
        </div>
        ${cal ? cal.renderNextEventCountdown() : ''}
        <div class="grid-2">
          ${charts.horizontalBars({ title: 'Venue Utilization (Active Demo Events)', items: utilItems, unit: ' slot(s)' })}
          <div class="card">
            <div class="flex-between mb-2"><h3 style="font-size:0.98rem;">Major Event Reminders</h3><button type="button" class="btn btn-ghost btn-xs" data-cal-new-rem>+ Add</button></div>
            ${cal ? cal.renderMiniRemindersList(4) : ''}
          </div>
        </div>
        <h3 style="font-size:1.05rem;">Upcoming Workshops & Seminars</h3>
        <div style="display:flex;flex-direction:column;gap:0.65rem;">
          ${upcomingMajor.map((e) => cal.eventCardHtml(e)).join('')}
        </div>
      `;
    }
    const s = store.getState();
    const D = window.CSHub.DATA;
    const m = computeMetrics();
    const queue = s.workshops.filter((w) => w.requiresPrincipal || ['Principal Approval', 'HOD Review', 'Needs Revision', 'Published'].includes(w.approvalStatus));

    if (sec === 'approvals') {
      return `
        <div class="notice-banner notice-banner--amber">
          ${icon('shield', 18)}
          <div><strong>Demo Approval Workflow:</strong> Actions below simulate Principal review locally inside your browser. They do not represent real Sangamner College approvals.</div>
        </div>
        <div style="display:flex;flex-direction:column;gap:0.9rem;">
          ${queue.map((w) => `
            <article class="approval-card approval-card--${w.approvalStatus === 'Published' ? 'approved' : w.approvalStatus === 'Rejected' ? 'rejected' : 'pending'}">
              <div class="flex-between">
                <div class="flex-row">
                  <span class="badge badge-sky">${esc(w.category)}</span>
                  <span class="badge ${statusBadgeClass(w.approvalStatus)}">${esc(w.approvalStatus)}</span>
                  ${w.requiresPrincipal ? '<span class="badge badge-navy">Principal Level</span>' : ''}
                </div>
                <span class="text-xs mono text-muted">${esc(formatINR(w.price))} • ${esc(w.mode)}</span>
              </div>
              <h3 style="font-size:1.08rem;">${esc(w.title)}</h3>
              <p class="text-xs text-muted"><strong>Organizer:</strong> ${esc(w.organizer)} • <strong>Purpose (demo):</strong> ${esc(w.purposeDemo || w.shortDesc)}<br><strong>Budget (demo):</strong> ${esc(w.budgetDemo || 'N/A')} • <strong>Docs:</strong> ${esc((w.supportingDocsDemo || []).join(', ') || 'None')}</p>
              ${modals.renderWorkflowStepper(w.approvalStatus, D.constants.approvalStages)}
              <div class="flex-row">
                <button type="button" class="btn btn-success btn-xs" data-principal-act="Published|${esc(w.id)}">Approve & Publish</button>
                <button type="button" class="btn btn-outline btn-xs" data-principal-act="Needs Revision|${esc(w.id)}">Needs Revision</button>
                <button type="button" class="btn btn-danger-outline btn-xs" data-principal-act="Rejected|${esc(w.id)}">Reject</button>
                <button type="button" class="btn btn-soft btn-xs" data-edit-ws-sched="${esc(w.id)}">Venue / Slot</button>
                <button type="button" class="btn btn-ghost btn-xs" data-open-workshop="${esc(w.id)}">Full Detail</button>
              </div>
            </article>
          `).join('')}
        </div>
      `;
    }
    if (sec === 'analytics') {
      const live = window.CSHub.engine ? window.CSHub.engine.computeAnalytics() : null;
      return `
        <div class="grid-4 mb-3">
          ${charts.progressRing({ label: 'Seat Fill Rate', value: live ? live.fillRatePct : 0, max: 100, color: '#2855C5', subtitle: `${live ? live.totalEnrolled : m.totalDemoEnrolled} demo seats` })}
          ${charts.progressRing({ label: 'Published Tracks', value: live ? live.publishedCount : s.workshops.length, max: Math.max(1, s.workshops.length), color: '#25836A', subtitle: `of ${s.workshops.length} workshops` })}
          ${charts.progressRing({ label: 'Wall Featured', value: s.projects.filter((p) => p.featured).length, max: Math.max(1, s.projects.length), color: '#14243A', subtitle: `of ${s.projects.length} projects` })}
          ${charts.progressRing({ label: 'Free Accessibility', value: m.freeCount, max: Math.max(1, s.workshops.length), color: '#39B8D5', subtitle: `${m.freeCount} free tracks` })}
        </div>
        <div class="grid-2">
          ${charts.barChart({ title: 'Workshops by Month (Live)', subtitle: 'Derived from current state', items: live ? live.workshopsByMonth : D.analyticsDemo.workshopsByMonth, color: '#2855C5' })}
          ${charts.barChart({ title: 'Participation by Course (Live)', subtitle: 'Derived from current state', items: live ? live.participationByCourse : D.analyticsDemo.participationByCourse, color: '#14243A' })}
          ${charts.donutChart({ title: 'Free vs Paid Workshops', centerLabel: 'Tracks', items: [{ label: 'Free (₹0)', value: m.freeCount, color: '#25836A' }, { label: 'Paid (Demo)', value: m.paidCount, color: '#2855C5' }] })}
          ${charts.donutChart({ title: 'Online vs Offline vs Hybrid', centerLabel: 'Modes', items: [{ label: 'Online', value: m.onlineCount, color: '#2855C5' }, { label: 'Offline', value: m.offlineCount, color: '#14243A' }, { label: 'Hybrid', value: m.hybridCount, color: '#25836A' }] })}
          ${charts.donutChart({ title: 'UG vs PG Participation (Live)', centerLabel: 'Demo', items: live ? live.ugVsPg : D.analyticsDemo.ugVsPg })}
          ${charts.horizontalBars({ title: 'Faculty Involvement Snapshot', items: live ? live.facultyActivity : s.facultyProfiles.map((f) => ({ label: f.name, value: f.workshopsCountDemo + f.projectsGuidedDemo })) })}
        </div>
      `;
    }
    if (sec === 'announcements') {
      return `
        ${announcementCreatorHtml('Dr. Arun Gaikwad — Principal (Demo)')}
        <div style="display:flex;flex-direction:column;gap:0.75rem;">
          ${s.announcements.map((a) => `<div class="card" style="padding:1rem;"><div class="flex-between mb-1"><span class="badge badge-sky">${esc(a.category)}</span><span class="text-xs text-muted">${esc(a.author)}</span></div><div class="fw-700">${esc(a.title)}</div><p class="text-xs text-muted mt-1">${esc(a.body)}</p></div>`).join('')}
        </div>
      `;
    }
    if (sec === 'reports') {
      const reportTypes = [
        ['monthly', 'Monthly Activity Report'],
        ['semester', 'Semester Summary Report'],
        ['faculty', 'Faculty Activity Report'],
        ['participation', 'Workshop Participation Report'],
        ['achievements', 'Student Achievement Report'],
        ['feedback', 'Event Feedback Report']
      ];
      return `
        <div class="card mb-3">
          <div class="flex-between mb-3">
            <div><h3 style="font-size:1.1rem;">Executive Reports Center (DEMO DATA)</h3><p class="text-xs text-muted">Live frontend reports derived from current localStorage records (Asia/Kolkata IST).</p></div>
            <div class="flex-row">
              <button type="button" class="btn btn-outline btn-sm no-print" onclick="window.print()">${icon('printer', 14)} Print</button>
              <button type="button" class="btn btn-primary btn-sm" id="btn-export-report">${icon('download', 14)} Export Monthly JSON</button>
            </div>
          </div>
          <div class="grid-3 mb-3">
            ${reportTypes.map(([rt, lbl]) => `
              <div class="card card-flat" style="padding:0.9rem;">
                <strong class="text-sm">${esc(lbl)}</strong>
                <span class="text-xs text-muted mt-1 mb-2">Calculated live from app state</span>
                <button type="button" class="btn btn-soft btn-xs" data-export-exec-report="${rt}">${icon('download', 12)} Download JSON</button>
              </div>
            `).join('')}
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Metric</th><th>Current Demo Value</th><th>Notes</th></tr></thead>
              <tbody>
                <tr><td>Total Workshops</td><td>${s.workshops.length}</td><td>${m.freeCount} Free, ${m.paidCount} Paid (Demo)</td></tr>
                <tr><td>Pending Approvals</td><td>${m.pendingApprovals}</td><td>Simulated workflow</td></tr>
                <tr><td>Demo Registrations</td><td>${m.totalDemoEnrolled}</td><td>Illustrative seat counts</td></tr>
                <tr><td>Showcase Projects</td><td>${s.projects.length}</td><td>Across UG & PG tracks</td></tr>
                <tr><td>Demo Certificates Issued</td><td>${(s.demoCertificates || []).length}</td><td>Local demo registry</td></tr>
                <tr><td>Guest Invitations</td><td>${s.guestInvitations.length}</td><td>No real emails sent</td></tr>
                <tr><td>Faculty / Staff Listed</td><td>${s.facultyProfiles.length}</td><td>Designations subject to confirmation</td></tr>
              </tbody>
            </table>
          </div>
        </div>
        ${window.CSHub.innovation ? window.CSHub.innovation.renderFeedbackInsights() : ''}
      `;
    }
    // overview
    return `
      <div class="profile-header-card" style="border-top:4px solid var(--deep-navy);">
        <div class="flex-row" style="gap:1rem;">
          <div class="avatar avatar-lg avatar-navy">${esc(initials(D.leadership.principal.name))}</div>
          <div>
            <span class="badge badge-sky mb-1">Principal Command Center • DEMO DATA</span>
            <h2 style="font-size:1.35rem;">${esc(D.leadership.principal.name)}</h2>
            <p class="text-xs text-muted">${esc(D.meta.institution)}</p>
          </div>
        </div>
        <button type="button" class="btn btn-outline btn-sm" data-open-calendar>${icon('calendar', 14)} Event Calendar</button>
      </div>
      <div class="kpi-grid">
        ${kpiCard('Total Workshops (Demo)', s.workshops.length, `${m.freeCount} Free • ${m.paidCount} Paid`, 'layers')}
        ${kpiCard('Demo Participation', m.totalDemoEnrolled, 'Illustrative enrollments', 'users')}
        ${kpiCard('Pending Approvals', m.pendingApprovals, 'Demo review queue', 'checkCircle')}
        ${kpiCard('Innovation Projects', s.projects.length, 'FY BCS to MCA demos', 'rocket')}
      </div>
      <div class="grid-2">
        ${(() => {
          const live = window.CSHub.engine ? window.CSHub.engine.computeAnalytics() : null;
          return charts.barChart({ title: 'Department Workshops by Month (Live)', subtitle: 'Derived from current state', items: live ? live.workshopsByMonth : D.analyticsDemo.workshopsByMonth }) +
            charts.donutChart({ title: 'UG vs PG Participation (Live)', centerLabel: 'Demo', items: live ? live.ugVsPg : D.analyticsDemo.ugVsPg });
        })()}
      </div>
      <div class="card mb-3">
        <div class="flex-between mb-2">
          <h3 style="font-size:1rem;">${icon('award', 15)} College Achievement Wall (Live Demo)</h3>
          <button type="button" class="btn btn-outline btn-xs" data-nav="innovation-wall">Open Full Wall →</button>
        </div>
        <div class="grid-3">
          ${s.projects.filter((pr) => pr.featured).slice(0, 3).map((pr) => `
            <button type="button" class="card card-flat card-interactive" style="padding:0.8rem;text-align:left;cursor:pointer;" data-open-project="${esc(pr.id)}">
              <span class="badge badge-green mb-1">Wall Featured</span>
              <strong class="text-xs">${esc(pr.title)}</strong>
              <span class="text-xs text-muted">${esc(pr.category)} • ${esc(pr.course)}</span>
            </button>
          `).join('')}
        </div>
      </div>
      <p class="text-xs text-muted">${esc(D.analyticsDemo.note)}</p>
    `;
  }

  /* ------------------------------------------------------------------------
     HOD DASHBOARD
     ------------------------------------------------------------------------ */
  function renderHodSection(sec) {
    if (sec === 'venues') return renderVenueManagementSection();
    if (sec === 'enrollment-analytics' && window.CSHub.network) return window.CSHub.network.renderEnrollmentAnalytics();
    if (sec === 'dept-performance' && window.CSHub.network) return window.CSHub.network.renderDeptPerformance();
    if (window.CSHub.institutional) {
      if (sec === 'dept-overview') return window.CSHub.institutional.renderHodDeptOverview();
      if (sec === 'mapping') return window.CSHub.institutional.renderFacultyMapping('hod');
      if (sec === 'supervision') return window.CSHub.institutional.renderProjectSupervision('hod');
      if (sec === 'workload') return window.CSHub.institutional.renderFacultyWorkload('hod');
      if (sec === 'dedup-analytics') return window.CSHub.institutional.renderDedupAnalytics('hod');
      if (sec === 'approval-center') return window.CSHub.institutional.renderApprovalCenter('hod');
      if (sec === 'comm-center') return window.CSHub.institutional.renderCommunicationCenter('hod');
      if (sec === 'research-hub') return window.CSHub.institutional.renderResearchHub('hod');
      if (sec === 'inst-reports') return window.CSHub.institutional.renderReportsHub('hod');
    }
    if (sec === 'calendar') {
      const cal = window.CSHub.calendar;
      const s = store.getState();
      const allEvs = cal ? cal.getAllEvents() : [];
      const conflicts = cal ? cal.findAllEventConflicts(allEvs) : [];
      const pendingWs = s.workshops.filter((w) => ['Submitted', 'HOD Review', 'Principal Approval', 'Needs Revision'].includes(w.approvalStatus));
      const deptUpcoming = allEvs.filter((e) => !e.isPast && !e.cancelled).slice(0, 6);
      return `
        <div class="flex-between">
          <div><h3 style="font-size:1.12rem;">Department Workshop Calendar (Demo)</h3><p class="text-xs text-muted">Pending schedules, venue conflict check, and upcoming events.</p></div>
          <div class="flex-row">
            <button type="button" class="btn btn-outline btn-sm" data-nav="calendar">${icon('calendar', 14)} Full Calendar</button>
            <button type="button" class="btn btn-primary btn-sm" data-cal-create-event>${icon('plus', 14)} Schedule Event</button>
          </div>
        </div>
        <div class="kpi-grid">
          ${kpiCard('Upcoming Events', allEvs.filter((e) => !e.isPast && !e.cancelled).length, 'All CS tracks (demo)', 'calendar')}
          ${kpiCard('Pending Schedules', pendingWs.length, 'Awaiting approval', 'clock')}
          ${kpiCard('Venue Conflicts', conflicts.length, conflicts.length ? 'Resolve overlaps' : 'All slots clear', 'alertTriangle')}
        </div>
        ${conflicts.length ? `<div class="notice-banner notice-banner--danger">${icon('alertTriangle', 17)}<div><strong>Demo Venue Conflicts:</strong> ${conflicts.map((c) => `${esc(c.venueName)} (${esc(c.date)}): ${esc(c.first.title)} & ${esc(c.second.title)}`).join(' • ')}</div></div>` : ''}
        <div style="display:flex;flex-direction:column;gap:0.65rem;">${deptUpcoming.map((e) => cal.eventCardHtml(e)).join('')}</div>
      `;
    }
    const s = store.getState();
    const D = window.CSHub.DATA;
    const m = computeMetrics();

    if (sec === 'workflow') {
      return `
        <div class="notice-banner mb-2">
          ${icon('gitBranch', 18)}
          <div><strong>Approval Pipeline:</strong> Faculty Submission → HOD Review → Principal Approval (where required) → Published. Actions below update approval history locally.</div>
        </div>
        <div style="display:flex;flex-direction:column;gap:0.9rem;">
          ${s.workshops.map((w) => `
            <article class="approval-card approval-card--${w.approvalStatus === 'Published' ? 'approved' : w.approvalStatus === 'Rejected' ? 'rejected' : 'pending'}">
              <div class="flex-between">
                <div class="flex-row"><span class="badge badge-sky">${esc(w.category)}</span><span class="badge ${statusBadgeClass(w.approvalStatus)}">${esc(w.approvalStatus)}</span></div>
                <span class="text-xs text-muted">${esc(formatINR(w.price))} • ${esc(w.mode)}</span>
              </div>
              <h3 style="font-size:1.05rem;">${esc(w.title)}</h3>
              ${modals.renderWorkflowStepper(w.approvalStatus, D.constants.approvalStages)}
              <div class="flex-row">
                <select class="form-control filter-select filter-select--compact" data-assign-fac="${esc(w.id)}" aria-label="Assign faculty">
                  ${s.facultyProfiles.map((f) => `<option value="${esc(f.id)}" ${w.assignedFacultyId === f.id ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}
                </select>
                <button type="button" class="btn btn-soft btn-xs" data-hod-act="Principal Approval|${esc(w.id)}">Forward to Principal</button>
                <button type="button" class="btn btn-success btn-xs" data-hod-act="Published|${esc(w.id)}">Publish</button>
                <button type="button" class="btn btn-outline btn-xs" data-hod-act="Needs Revision|${esc(w.id)}">Needs Revision</button>
                <button type="button" class="btn btn-outline btn-xs" data-edit-ws-sched="${esc(w.id)}">${icon('building', 12)} Venue / Slot</button>
              </div>
            </article>
          `).join('')}
        </div>
      `;
    }
    if (sec === 'faculty') {
      const wlMap = s.facultyWorkloadDemo || {};
      const chartItems = s.facultyProfiles.map((f) => ({
        label: f.name,
        value: Number((wlMap[f.id] && wlMap[f.id].weeklyHours) || 0) || s.workshops.filter((w) => w.assignedFacultyId === f.id).length
      }));
      return `
        <div class="notice-banner notice-banner--amber mb-3">
          ${icon('info', 18)}
          <div><strong>Faculty Workload Planner (Editable Demo Data):</strong> Weekly hours are blank until entered by the department. Zero real workload figures are invented.</div>
        </div>
        <div class="grid-2 mb-3">
          ${s.facultyProfiles.map((f) => {
            const wObj = wlMap[f.id] || { weeklyHours: '', note: '' };
            const assigned = s.workshops.filter((w) => w.assignedFacultyId === f.id).length;
            return `
              <div class="card">
                <div class="flex-row mb-2">
                  <div class="avatar">${esc(initials(f.name))}</div>
                  <div><h3>${esc(f.name)}</h3><p class="text-xs text-royal">${esc(f.designation)}</p></div>
                </div>
                <p class="text-xs text-muted mb-2">Assigned Workshops: <strong>${assigned}</strong> (demo mapping)</p>
                <div class="form-group">
                  <label class="form-label" for="wl-${esc(f.id)}">Weekly Hours (Editable Demo)</label>
                  <input id="wl-${esc(f.id)}" type="number" min="0" max="48" class="form-control" style="max-width:140px;" value="${esc(wObj.weeklyHours)}" placeholder="Not set" data-fac-workload="${esc(f.id)}">
                </div>
              </div>
            `;
          }).join('')}
        </div>
        ${charts.horizontalBars({ title: 'Faculty Workload / Assignment Snapshot', subtitle: 'Updates live when edited above', items: chartItems })}
      `;
    }
    if (sec === 'projects') {
      return `
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Project</th><th>Category</th><th>Course</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${s.projects.map((p) => `
                <tr>
                  <td class="fw-600">${esc(p.title)}</td>
                  <td>${esc(p.category)}</td>
                  <td>${esc(p.course)}</td>
                  <td><span class="badge ${statusBadgeClass(p.status)}">${esc(p.status)}</span></td>
                  <td><button type="button" class="btn btn-outline btn-xs" data-open-project="${esc(p.id)}">Review</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
    if (sec === 'guests') {
      return `
        ${guestInviteFormHtml()}
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Guest Slot</th><th>Topic</th><th>Proposed Date</th><th>Mode</th><th>Status</th><th>Preview</th></tr></thead>
            <tbody>
              ${s.guestInvitations.map((g) => `
                <tr>
                  <td class="fw-600">${esc(g.guestName)}</td>
                  <td>${esc(g.topic)}</td>
                  <td>${esc(g.date)}</td>
                  <td>${esc(g.mode)} (${esc(g.provider)})</td>
                  <td><span class="badge ${statusBadgeClass(g.status)}">${esc(g.status)}</span></td>
                  <td><button type="button" class="btn btn-outline btn-xs" data-preview-inv="${esc(g.id)}">Preview</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }
    if (sec === 'announcements') {
      return announcementCreatorHtml('Prof. Shivaji Pansare — HOD CS (Demo)') +
        s.announcements.map((a) => `<div class="card" style="padding:0.95rem;"><strong>${esc(a.title)}</strong><p class="text-xs text-muted mt-1">${esc(a.body)}</p></div>`).join('');
    }
    if (sec === 'analytics') {
      const live = window.CSHub.engine ? window.CSHub.engine.computeAnalytics() : null;
      return `
        <div class="grid-2 mb-3">${charts.barChart({ title: 'Participation by Course (Live)', subtitle: 'Derived from current state', items: live ? live.participationByCourse : D.analyticsDemo.participationByCourse })}${charts.donutChart({ title: 'Workshop Delivery Modes', centerLabel: 'Modes', items: [{ label: 'Online', value: m.onlineCount, color: '#2855C5' }, { label: 'Offline', value: m.offlineCount, color: '#14243A' }, { label: 'Hybrid', value: m.hybridCount, color: '#25836A' }] })}</div>
        <div class="card">
          <div class="flex-between mb-2"><h3 style="font-size:1rem;">Department Executive Reports (Demo)</h3><span class="badge badge-demo">Asia/Kolkata IST</span></div>
          <div class="flex-row">
            ${[['monthly', 'Monthly'], ['semester', 'Semester'], ['faculty', 'Faculty'], ['participation', 'Participation'], ['achievements', 'Achievements'], ['feedback', 'Feedback']].map(([rt, lbl]) => `<button type="button" class="btn btn-outline btn-xs" data-export-exec-report="${rt}">${icon('download', 12)} ${lbl} JSON</button>`).join('')}
          </div>
        </div>
      `;
    }
    return `
      <div class="profile-header-card" style="border-top:4px solid var(--royal-blue);">
        <div class="flex-row" style="gap:1rem;">
          <div class="avatar avatar-lg">${esc(initials(D.leadership.hod.name))}</div>
          <div>
            <span class="badge badge-sky mb-1">Head of Department • Computer Science</span>
            <h2>${esc(D.leadership.hod.name)}</h2>
            <p class="text-xs text-muted">Workshop coordination, faculty assignment & guest speaker workflow (Demo Data).</p>
          </div>
        </div>
        <button type="button" class="btn btn-outline btn-sm" data-open-calendar>${icon('calendar', 14)} Event Calendar</button>
      </div>
      <div class="kpi-grid">
        ${kpiCard('Faculty / Staff', s.facultyProfiles.length, 'Editable demo profiles', 'users')}
        ${kpiCard('Workshops Tracked', s.workshops.length, `${m.pendingApprovals} pending review`, 'layers')}
        ${kpiCard('Guest Invitations', s.guestInvitations.length, 'No real emails sent', 'mail')}
        ${kpiCard('Student Projects', s.projects.length, 'In supervision queue', 'rocket')}
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     FACULTY & STAFF STUDIO (4 Named Members)
     ------------------------------------------------------------------------ */
  function renderFacultySection(sec) {
    if (sec === 'enrollment-analytics' && window.CSHub.network) return window.CSHub.network.renderEnrollmentAnalytics();
    if (window.CSHub.institutional) {
      if (sec === 'my-students') return window.CSHub.institutional.renderFacultyStudentsWorkspace();
      if (sec === 'supervision') return window.CSHub.institutional.renderProjectSupervision('faculty');
      if (sec === 'approval-center') return window.CSHub.institutional.renderApprovalCenter('faculty');
      if (sec === 'comm-center') return window.CSHub.institutional.renderCommunicationCenter('faculty');
      if (sec === 'research-hub') return window.CSHub.institutional.renderResearchHub('faculty');
      if (sec === 'inst-reports') return window.CSHub.institutional.renderReportsHub('faculty');
    }
    const s = store.getState();
    const D = window.CSHub.DATA;
    const activeFac = s.facultyProfiles.find((f) => f.id === s.session.facultyId) || s.facultyProfiles[0];
    const myWs = s.workshops.filter((w) => w.assignedFacultyId === activeFac.id);

    if (sec === 'calendar') {
      const cal = window.CSHub.calendar;
      const allEvs = cal ? cal.getAllEvents() : [];
      const myUpcoming = allEvs.filter((e) => !e.isPast && !e.cancelled && (e.assignedFacultyId === activeFac.id || e.source === 'custom')).slice(0, 6);
      return `
        <div class="flex-between">
          <div><h3 style="font-size:1.1rem;">My Scheduled Workshops & Events</h3><p class="text-xs text-muted">Manage events assigned to ${esc(activeFac.name)} (Demo Data).</p></div>
          <div class="flex-row">
            <button type="button" class="btn btn-outline btn-sm" data-nav="calendar">${icon('calendar', 14)} Full Calendar</button>
            <button type="button" class="btn btn-primary btn-sm" data-cal-create-event>${icon('plus', 14)} Create Event</button>
          </div>
        </div>
        ${cal ? cal.renderNextEventCountdown((e) => e.assignedFacultyId === activeFac.id) : ''}
        <div style="display:flex;flex-direction:column;gap:0.65rem;">${myUpcoming.length ? myUpcoming.map((e) => cal.eventCardHtml(e)).join('') : '<div class="empty-state"><p class="text-sm">No upcoming events assigned yet.</p></div>'}</div>
      `;
    }
    if (sec === 'attendance') {
      return `
        <div class="notice-banner notice-banner--amber">
          ${icon('info', 18)}
          <div><strong>Demo Attendance Overview:</strong> Editable local demonstration counts only — not official college attendance records.</div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Workshop</th><th>Date</th><th>Demo Registered</th><th>Demo Present</th><th>Rate</th></tr></thead>
            <tbody>
              ${s.workshops.filter((w) => w.status === 'upcoming').slice(0, 8).map((w) => {
                const reg = Number(w.enrolledDemo || 0);
                const pres = Number((s.attendanceDemo && s.attendanceDemo[w.id]) || 0);
                const pct = reg > 0 ? Math.min(100, Math.round((pres / reg) * 100)) : 0;
                return `
                  <tr>
                    <td class="fw-600">${esc(w.title)}</td>
                    <td>${esc(w.date || 'TBA')}</td>
                    <td>${reg}</td>
                    <td><input type="number" min="0" max="${Math.max(1, reg)}" value="${pres}" data-att-input="${esc(w.id)}" class="form-control" style="max-width:86px;padding:0.28rem 0.45rem;" aria-label="Demo present count for ${esc(w.title)}"></td>
                    <td><span class="badge ${pct >= 75 ? 'badge-green' : 'badge-amber'}">${pct}%</span></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    if (sec === 'my-workshops') {
      return `
        <div class="flex-between mb-2">
          <h3 style="font-size:1.1rem;">My Assigned Events & Participant Rosters (${myWs.length})</h3>
          <button type="button" class="btn btn-primary btn-xs" data-dash-sec="create-workshop">${icon('plus', 14)} Create Workshop / Webinar</button>
        </div>
        <div class="grid-2">${myWs.length ? myWs.map((w) => {
          const wlCount = (s.waitlist && s.waitlist[w.id]) ? s.waitlist[w.id].length : 0;
          const lastHist = (w.approvalHistory && w.approvalHistory.length) ? w.approvalHistory[w.approvalHistory.length - 1] : null;
          return `
            <div class="card">
              <div class="card-top"><span class="badge badge-sky">${esc(w.eventType || w.category)}</span><span class="badge ${w.cancelled ? 'badge-danger' : statusBadgeClass(w.approvalStatus)}">${w.cancelled ? 'Cancelled' : esc(w.approvalStatus)}</span></div>
              <h4 class="card-title">${esc(w.title)}</h4>
              <p class="text-xs text-muted mb-2">${esc(formatINR(w.price))} • ${esc(w.mode)}${w.mode !== 'Offline' ? ` (${esc(w.platform || 'Online')})` : ''} • Enrolled: <strong>${w.enrolledDemo || 0}/${w.capacity || 0}</strong>${wlCount ? ` • Waitlist: <strong>${wlCount}</strong>` : ''}</p>
              ${w.mode !== 'Offline' ? `<div class="mb-2 flex-row" style="gap:0.35rem;"><span class="badge ${statusBadgeClass((w.cancelled ? 'Cancelled' : (w.meetingStatus || 'Scheduled')) === 'Live' ? 'Live Now' : (w.cancelled ? 'Cancelled' : (w.meetingStatus || 'Scheduled')))}">Meeting: ${esc(w.cancelled ? 'Cancelled' : (w.meetingStatus || 'Scheduled'))}</span><span class="badge badge-demo">${w.meetingUrl ? 'Link Set' : 'No Link Yet'}</span></div>` : ''}
              ${lastHist ? `<div class="card card-flat mb-2" style="padding:0.5rem 0.7rem;font-size:0.73rem;"><strong>Latest review (${esc(lastHist.actor)}):</strong> ${esc(lastHist.note)}</div>` : ''}
              <div class="flex-row">
                <button type="button" class="btn btn-outline btn-xs" data-open-workshop="${esc(w.id)}">View Details</button>
                <button type="button" class="btn btn-soft btn-xs" data-manage-meeting="${esc(w.id)}">${icon('video', 12)} Manage Meeting</button>
                ${!w.cancelled ? `<button type="button" class="btn btn-danger-outline btn-xs" data-fac-cancel-ws="${esc(w.id)}">Cancel Event</button>` : ''}
              </div>
            </div>
          `;
        }).join('') : '<div class="empty-state"><p class="text-sm">No workshops assigned yet.</p></div>'}</div>
      `;
    }
    if (sec === 'create-workshop') {
      return `
        <div class="card">
          <h3 style="font-size:1.12rem;margin-bottom:0.35rem;">Create Workshop Proposal (Enters Workflow)</h3>
          <p class="text-xs text-muted mb-3">Saved locally as <strong>Submitted</strong> for HOD Review in demo mode.</p>
          <form id="fac-create-ws" class="form-grid">
            <div class="form-group form-full"><label class="form-label" for="fw-title">Workshop Name *</label><input id="fw-title" class="form-control" required></div>
            <div class="form-group"><label class="form-label" for="fw-cat">Category</label><select id="fw-cat" class="form-control">${s.categories.map((c) => `<option>${esc(c)}</option>`).join('')}</select></div>
            <div class="form-group"><label class="form-label" for="fw-type">Event Type</label><select id="fw-type" class="form-control"><option>Workshop</option><option>Webinar</option><option>Guest Lecture</option><option>Technical Seminar</option><option>Bootcamp</option><option>Certification Program</option></select></div>
            <div class="form-group"><label class="form-label" for="fw-trainer">Trainer / Speaker</label><input id="fw-trainer" class="form-control" placeholder="TBA / Guest slot"></div>
            <div class="form-group"><label class="form-label" for="fw-price">Price (INR, 0 for Free)</label><input id="fw-price" type="number" min="0" value="0" class="form-control"></div>
            <div class="form-group"><label class="form-label" for="fw-mode">Delivery Mode</label><select id="fw-mode" class="form-control"><option>Offline</option><option>Online</option><option>Hybrid</option></select></div>
            <div class="form-group"><label class="form-label" for="fw-domain">Academic Domain</label><select id="fw-domain" class="form-control"><option>Computer Science</option><option>Mathematics</option><option>Electronics</option><option>Interdisciplinary</option></select></div>
            <div class="form-group"><label class="form-label" for="fw-date">Meeting / Workshop Date</label><input id="fw-date" type="date" value="2027-02-14" class="form-control"></div>
            <div class="form-group"><label class="form-label" for="fw-start">Start Time</label><input id="fw-start" class="form-control" value="10:00 AM" placeholder="10:00 AM"></div>
            <div class="form-group"><label class="form-label" for="fw-end">End Time</label><input id="fw-end" class="form-control" value="01:00 PM" placeholder="01:00 PM"></div>
            <div class="form-group"><label class="form-label" for="fw-dur">Duration</label><input id="fw-dur" class="form-control" value="3 Hours"></div>
            <div class="form-group"><label class="form-label" for="fw-cap">Target Demo Seats</label><input id="fw-cap" type="number" min="5" value="60" class="form-control"></div>
            <div class="form-group"><label class="form-label" for="fw-venue-id">Official Campus Venue (Offline / Hybrid)</label><select id="fw-venue-id" class="form-control">${window.CSHub.venues ? window.CSHub.venues.renderVenueOptionsHtml(s.venues, 'venue-kb-labs', true) : ''}</select></div>
            <div id="fw-venue-meta" class="form-full"></div>
            <div id="fw-conflict-box" class="form-full"></div>
            <div id="fw-online-fields" class="form-full card card-flat" style="padding:0.9rem;display:none;">
              <div class="flex-between mb-2">
                <strong class="text-sm">${icon('video', 14)} Online Meeting Configuration (Private to Registered Students)</strong>
                <span class="badge badge-demo">Demo Local Storage</span>
              </div>
              <div class="form-grid">
                <div class="form-group"><label class="form-label" for="fw-platform">Meeting Platform</label><select id="fw-platform" class="form-control"><option>Google Meet</option><option>Zoom</option><option>Microsoft Teams</option><option>Other</option></select></div>
                <div class="form-group"><label class="form-label" for="fw-meet-status">Meeting Status</label><select id="fw-meet-status" class="form-control"><option>Scheduled</option><option>Live</option><option>Completed</option><option>Cancelled</option></select></div>
                <div class="form-group form-full"><label class="form-label" for="fw-url">Meeting URL <span id="fw-url-req" class="req">*</span></label><input id="fw-url" type="url" class="form-control" placeholder="https://meet.google.com/... (required for Online mode)"></div>
                <div class="form-group form-full"><label class="form-label" for="fw-meet-inst">Meeting Instructions</label><textarea id="fw-meet-inst" class="form-control" placeholder="Join 10 minutes early, keep mic muted..."></textarea></div>
                <div class="form-group form-full"><label class="form-label" for="fw-meet-pass">Optional Meeting Password / Access Instructions (Private Demo Note)</label><input id="fw-meet-pass" class="form-control" placeholder="Optional passcode — hidden from public/unregistered views"></div>
              </div>
            </div>
            <div class="form-group"><label class="form-label" for="fw-elig">Eligibility</label><input id="fw-elig" class="form-control" value="FY to PG CS Students"></div>
            <div class="form-group"><label class="form-label" for="fw-dead">Registration Deadline</label><input id="fw-dead" class="form-control" value="TBA"></div>
            <div class="form-group form-full"><label class="form-label" for="fw-desc">Description *</label><textarea id="fw-desc" class="form-control" required></textarea></div>
            <div class="form-group form-full"><label class="form-label" for="fw-res">Resources / Topics (comma separated)</label><input id="fw-res" class="form-control" placeholder="Slide deck, Starter lab repo"></div>
            <div class="form-full flex-between">
              <label class="checkbox-row"><input id="fw-cert" type="checkbox" checked> Certificate Included (Demo)</label>
              <div class="flex-row">
                <button type="button" class="btn btn-outline btn-sm" id="fw-save-draft">Save as Draft</button>
                <button type="submit" class="btn btn-primary btn-sm">Submit for HOD Review (Demo)</button>
              </div>
            </div>
          </form>
        </div>
      `;
    }
    if (sec === 'projects') {
      return s.projects.map((p) => `
        <div class="card" style="padding:1rem;">
          <div class="flex-between mb-1"><span class="badge badge-sky">${esc(p.category)}</span><span class="badge ${statusBadgeClass(p.status)}">${esc(p.status)}</span></div>
          <div class="fw-700">${esc(p.title)}</div>
          <p class="text-xs text-muted mt-1 mb-2">${esc(p.shortDesc)}</p>
          <button type="button" class="btn btn-outline btn-xs" data-open-project="${esc(p.id)}" style="align-self:flex-start;">Review & Comment</button>
        </div>
      `).join('');
    }
    if (sec === 'qa') {
      return s.discussions.map((d) => `
        <div class="card" style="padding:1rem;">
          <div class="flex-between"><span class="badge badge-sky">${esc(d.category)}</span><span class="text-xs text-muted">${esc(d.author)}</span></div>
          <div class="fw-700 mt-1">${esc(d.title)}</div>
          <p class="text-xs text-muted mt-1 mb-2">${esc(d.body)}</p>
          <button type="button" class="btn btn-navy btn-xs" style="align-self:flex-start;" data-fac-answer="${esc(d.id)}">Post Official Faculty Answer</button>
        </div>
      `).join('');
    }
    if (sec === 'mentorship') {
      return s.mentorshipRequests.map((mr) => `
        <div class="card" style="padding:1rem;flex-direction:row;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.75rem;">
          <div><strong>${esc(mr.from)}</strong><div class="text-xs text-muted">${esc(mr.topic)} • ${esc(mr.date)}</div></div>
          <div class="flex-row">
            <span class="badge ${statusBadgeClass(mr.status)}">${esc(mr.status)}</span>
            <button type="button" class="btn btn-success btn-xs" data-mr-act="Accepted|${esc(mr.id)}">Accept</button>
            <button type="button" class="btn btn-outline btn-xs" data-mr-act="Declined|${esc(mr.id)}">Decline</button>
          </div>
        </div>
      `).join('');
    }
    if (sec === 'live-resources') {
      return `
        <div class="notice-banner notice-banner--amber mb-3">
          ${icon('info', 18)}
          <div><strong>Browser-Only Resource Storage:</strong> Links added here are saved exclusively in this browser's <code>localStorage</code> and are not shared across students' devices.</div>
        </div>
        <div class="card mb-3">
          <h3 style="font-size:1rem;margin-bottom:0.6rem;">Add Recorded Resource (Demo)</h3>
          <form id="fac-res-form" class="form-grid">
            <div class="form-group"><label class="form-label" for="fr-title">Title *</label><input id="fr-title" class="form-control" required></div>
            <div class="form-group"><label class="form-label" for="fr-type">Type</label><select id="fr-type" class="form-control"><option>Recorded Workshop</option><option>PDF Notes</option><option>PPT Presentation</option><option>Tutorial</option></select></div>
            <div class="form-group"><label class="form-label" for="fr-cat">Topic</label><select id="fr-cat" class="form-control">${s.categories.map((c) => `<option>${esc(c)}</option>`).join('')}</select></div>
            <div class="form-group"><label class="form-label" for="fr-url">YouTube / External URL (optional)</label><input id="fr-url" class="form-control" placeholder="https://..."></div>
            <div class="form-full"><button type="submit" class="btn btn-primary btn-sm">Add Resource Locally</button></div>
          </form>
        </div>
        <button type="button" class="btn btn-outline btn-sm" data-nav="learning-hub" data-subtab="live">${icon('video', 14)} Configure Live Session Links →</button>
      `;
    }
    if (sec === 'announcements') {
      return announcementCreatorHtml(`${activeFac.name} (Demo)`);
    }
    if (sec === 'profile') {
      return `
        <div class="card">
          <h3 style="font-size:1.1rem;margin-bottom:0.25rem;">Faculty Profile Editor (Demo Mode)</h3>
          <p class="text-xs text-muted mb-3">Edits save only to local browser storage. Designations are editable and subject to confirmation.</p>
          <form id="fac-profile-form" class="form-grid">
            <div class="form-group"><label class="form-label" for="fp-name">Name</label><input id="fp-name" class="form-control" value="${esc(activeFac.name)}"></div>
            <div class="form-group"><label class="form-label" for="fp-desig">Designation (Editable)</label><input id="fp-desig" class="form-control" value="${esc(activeFac.designation)}"></div>
            <div class="form-group"><label class="form-label" for="fp-int">Teaching Interests</label><input id="fp-int" class="form-control" value="${esc(activeFac.teachingInterests)}" placeholder="Enter manually if desired"></div>
            <div class="form-group"><label class="form-label" for="fp-exp">Areas of Expertise</label><input id="fp-exp" class="form-control" value="${esc(activeFac.expertise)}" placeholder="Enter manually if desired"></div>
            <div class="form-group form-full"><label class="form-label" for="fp-li">LinkedIn URL (optional https://)</label><input id="fp-li" class="form-control" value="${esc(activeFac.linkedin)}" placeholder="https://www.linkedin.com/in/..."></div>
            <div class="form-full"><button type="submit" class="btn btn-primary btn-sm">Save Profile Locally</button></div>
          </form>
        </div>
      `;
    }
    return `
      <div class="profile-header-card" style="border-top:4px solid var(--muted-green);">
        <div class="flex-row" style="gap:1rem;">
          <div class="avatar avatar-lg avatar-green">${esc(initials(activeFac.name))}</div>
          <div>
            <span class="badge badge-green mb-1">Faculty / Staff Dashboard (Demo)</span>
            <h2>${esc(activeFac.name)}</h2>
            <p class="text-xs text-muted">${esc(activeFac.designation)} • ${esc(activeFac.department)}</p>
          </div>
        </div>
        <select id="fac-switch-select" class="form-control filter-select" aria-label="Switch faculty profile">
          ${s.facultyProfiles.map((f) => `<option value="${esc(f.id)}" ${f.id === activeFac.id ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}
        </select>
      </div>
      <div class="kpi-grid">
        ${kpiCard('My Workshops', myWs.length, 'Demo assignment', 'layers')}
        ${kpiCard('Projects to Review', s.projects.length, 'Department showcase', 'rocket')}
        ${kpiCard('Open Q&A Threads', s.discussions.length, 'Student questions', 'messageSquare')}
        ${kpiCard('Mentorship Requests', s.mentorshipRequests.length, 'Demo queue', 'userCheck')}
      </div>
      <div class="flex-row">
        <button type="button" class="btn btn-soft btn-sm" data-nav="innovation" data-subtab="qr">${icon('shieldCheck', 14)} Open QR Check-in Demo</button>
        <button type="button" class="btn btn-outline btn-sm" data-nav="community" data-subtab="mentors">${icon('userCheck', 14)} Mentor Connect</button>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     STUDENT DASHBOARD (incl. Innovation Passport & Learning Roadmap)
     ------------------------------------------------------------------------ */
  function renderStudentSection(sec) {
    if (sec === 'dev-profile' && window.CSHub.network) return window.CSHub.network.renderDevProfile();
    if (sec === 'directory' && window.CSHub.network) return window.CSHub.network.renderDirectory();
    if (sec === 'teams' && window.CSHub.network) return window.CSHub.network.renderTeams();
    if (sec === 'tracker' && window.CSHub.network) return window.CSHub.network.renderTracker();
    if (sec === 'wallet' && window.CSHub.network) return window.CSHub.network.renderWallet();
    if (sec === 'my-timeline' && window.CSHub.network) return window.CSHub.network.renderMyTimeline();
    if (sec === 'skill-gap' && window.CSHub.network) return window.CSHub.network.renderSkillGap();
    if (sec === 'dev-leaderboard' && window.CSHub.network) return window.CSHub.network.renderDevLeaderboard();
    if (window.CSHub.institutional) {
      if (sec === 'my-supervisor') return window.CSHub.institutional.renderStudentSupervisionCard();
      if (sec === 'supervision') return window.CSHub.institutional.renderProjectSupervision('student');
      if (sec === 'comm-center') return window.CSHub.institutional.renderCommunicationCenter('student');
      if (sec === 'research-hub') return window.CSHub.institutional.renderResearchHub('student');
    }
    const s = store.getState();
    const D = window.CSHub.DATA;
    const p = s.studentProfile;
    if (sec === 'reminders') {
      const cal = window.CSHub.calendar;
      return cal ? cal.renderRemindersPanel(cal.ui.reminderFilter) : '';
    }

    if (sec === 'passport') {
      const sum = window.CSHub.engine ? window.CSHub.engine.computePassportSummary() : null;
      const badgeList = sum ? sum.unlockedBadges : p.badges;
      const livePts = sum ? sum.points : 0;
      const pctDone = sum ? sum.completionPct : 50;
      return `
        <div class="passport-hero">
          <div>
            <span class="badge badge-sky mb-2">${icon('award', 12)} Dynamic Skill & Innovation Passport • DEMO</span>
            <h2 style="font-size:1.6rem;">${esc(p.studentName)}</h2>
            <p class="text-sm mt-1" style="color:var(--navy-text-muted);">${esc(p.course)} • ${esc(p.academicYear)} • Target: ${esc(p.careerGoal)}</p>
            <div class="tag-list mt-3">${(p.skills || []).map((sk) => `<span class="badge badge-sky">${esc(sk)}</span>`).join('')}</div>
            <div class="mt-3" style="max-width:340px;">
              <div class="flex-between text-xs mb-1" style="color:var(--soft-sky-blue);"><span>Passport Completion</span><span class="mono">${pctDone}% • ${livePts} Live Demo Pts</span></div>
              <div class="progress-track" style="background:rgba(255,255,255,0.16);"><div class="progress-fill" style="width:${pctDone}%;background:var(--cyan-accent);"></div></div>
            </div>
            <div class="flex-row mt-3">
              <button type="button" class="btn btn-primary btn-sm no-print" id="passport-print">${icon('printer', 14)} Print / Save PDF</button>
              <button type="button" class="btn btn-secondary btn-sm no-print" id="passport-export">${icon('download', 14)} Export JSON</button>
              <button type="button" class="btn btn-secondary btn-sm no-print" id="passport-copy">${icon('share', 14)} Copy Summary</button>
            </div>
          </div>
          <div class="grid-2" style="gap:0.65rem;">
            <div style="background:rgba(255,255,255,0.08);padding:0.85rem;border-radius:var(--radius-sm);border:1px solid var(--navy-border);"><div style="font-size:1.5rem;font-weight:700;color:var(--soft-sky-blue);">${sum ? sum.regCount : p.workshopsAttended.length}</div><div class="text-xs" style="color:var(--navy-text-muted);">Registered</div></div>
            <div style="background:rgba(255,255,255,0.08);padding:0.85rem;border-radius:var(--radius-sm);border:1px solid var(--navy-border);"><div style="font-size:1.5rem;font-weight:700;color:var(--soft-sky-blue);">${sum ? sum.qrCount : 0}</div><div class="text-xs" style="color:var(--navy-text-muted);">QR Check-ins</div></div>
            <div style="background:rgba(255,255,255,0.08);padding:0.85rem;border-radius:var(--radius-sm);border:1px solid var(--navy-border);"><div style="font-size:1.5rem;font-weight:700;color:var(--soft-sky-blue);">${sum ? sum.userProjectsCount : p.projectsCompleted.length}</div><div class="text-xs" style="color:var(--navy-text-muted);">My Projects</div></div>
            <div style="background:rgba(255,255,255,0.08);padding:0.85rem;border-radius:var(--radius-sm);border:1px solid var(--navy-border);"><div style="font-size:1.5rem;font-weight:700;color:var(--cyan-accent);">${badgeList.filter((b) => b.unlocked !== false).length}/${badgeList.length}</div><div class="text-xs" style="color:var(--navy-text-muted);">Badges</div></div>
          </div>
        </div>
        <div class="grid-3 mb-3">
          ${charts.progressRing({ label: 'Passport Progress', value: pctDone, max: 100, color: '#39B8D5', subtitle: `${livePts} live demo pts` })}
          ${charts.progressRing({ label: 'Badges Unlocked', value: badgeList.filter((b) => b.unlocked !== false).length, max: Math.max(1, badgeList.length), color: '#25836A', subtitle: `${badgeList.filter((b) => b.unlocked !== false).length} of ${badgeList.length}` })}
          ${charts.progressRing({ label: 'Demo Attendance', value: sum ? sum.qrCount : 0, max: Math.max(1, sum ? Math.max(sum.regCount, 1) : 1), color: '#2855C5', subtitle: `${sum ? sum.qrCount : 0} QR check-in(s)` })}
        </div>
        <div class="grid-2">
          <div class="card">
            <h3 style="font-size:1rem;margin-bottom:0.75rem;">Technical Skill Proficiency (Demo)</h3>
            <div style="display:flex;flex-direction:column;gap:0.65rem;">
              ${(p.technicalSkills || []).map((sk) => `<div class="skill-meter-row"><div class="flex-between text-xs"><span class="fw-600">${esc(sk.name)}</span><span class="mono text-muted">${sk.level}%</span></div><div class="progress-track"><div class="progress-fill" style="width:${sk.level}%;"></div></div></div>`).join('')}
            </div>
          </div>
          <div class="card">
            <h3 style="font-size:1rem;margin-bottom:0.75rem;">Soft Skills & Collaboration (Demo)</h3>
            <div style="display:flex;flex-direction:column;gap:0.65rem;">
              ${(p.softSkills || []).map((sk) => `<div class="skill-meter-row"><div class="flex-between text-xs"><span class="fw-600">${esc(sk.name)}</span><span class="mono text-muted">${sk.level}%</span></div><div class="progress-track"><div class="progress-fill progress-fill--green" style="width:${sk.level}%;"></div></div></div>`).join('')}
            </div>
          </div>
        </div>
        <div class="passport-badge-grid">
          ${badgeList.map((b) => `<div class="digital-badge-card tilt-3d" style="${b.unlocked === false ? 'opacity:0.55;' : ''}"><div class="badge-emblem emblem-3d ${b.tone === 'green' ? 'badge-emblem--green' : b.tone === 'navy' ? 'badge-emblem--navy' : ''}">${icon(b.icon, 22)}</div><strong class="text-sm">${esc(b.title)}</strong><span class="text-xs text-muted">${esc(b.desc)}</span><span class="badge ${b.unlocked === false ? 'badge-gray' : 'badge-green'}">${b.unlocked === false ? 'Locked' : 'Unlocked'}</span></div>`).join('')}
        </div>
        <div class="grid-2">
          <div class="card">
            <h3 style="font-size:1rem;margin-bottom:0.65rem;">Achievement Timeline (Demo)</h3>
            ${p.timeline.map((t) => `<div style="border-left:2px solid var(--royal-blue);padding:0 0 0.85rem 0.9rem;"><span class="badge badge-sky mb-1">${esc(t.date)}</span><div class="fw-600 text-sm">${esc(t.title)}</div><p class="text-xs text-muted">${esc(t.desc)}</p></div>`).join('')}
          </div>
          <div class="card">
            <h3 style="font-size:1rem;margin-bottom:0.65rem;">Milestones & Mentorship (Demo)</h3>
            <p class="text-xs text-muted mb-2"><strong>Competitions:</strong> ${esc(p.competitions.join('; '))}</p>
            <p class="text-xs text-muted mb-2"><strong>Hackathons:</strong> ${esc(p.hackathons.join('; '))}</p>
            <p class="text-xs text-muted"><strong>Mentorship:</strong> ${esc(p.mentorship)}</p>
          </div>
        </div>
      `;
    }
    if (sec === 'workshops') {
      const reg = s.workshops.filter((w) => s.registeredWorkshops.includes(w.id));
      const saved = s.workshops.filter((w) => s.savedWorkshops.includes(w.id));
      const cancelledLog = (s.registrationsLog || []).filter((r) => /cancel/i.test(r.status || ''));
      const waitlistedIds = Object.keys(s.waitlist || {}).filter((k) => (s.waitlist[k] || []).length > 0);
      const subTopics = s.subscribedTopics || [];
      const prefs = s.notifPrefs || {};
      return `
        <h3 style="font-size:1.08rem;">My Registrations (${reg.length} Demo)</h3>
        <p class="text-xs text-muted mb-2">Online meeting links and optional passcodes are shown strictly here for your registered sessions (demo privacy simulation — never exposed publicly). Reminders are in-app only.</p>
        <div class="grid-2 mb-3">${reg.length ? reg.map((w) => {
          const checkedIn = (s.qrCheckins || []).includes(w.id);
          const isOnlineOrHybrid = w.mode === 'Online' || w.mode === 'Hybrid';
          const mUrl = safeUrl(w.meetingUrl);
          const mStatus = w.cancelled ? 'Cancelled' : (w.meetingStatus || (w.status === 'past' ? 'Completed' : 'Scheduled'));
          const canJoin = isOnlineOrHybrid && Boolean(mUrl) && mStatus !== 'Completed' && mStatus !== 'Cancelled';
          return `
            <div class="card" style="border-top:3px solid ${isOnlineOrHybrid ? 'var(--cyan-accent)' : 'var(--royal-blue)'};">
              <div class="flex-between mb-1">
                <div class="flex-row" style="gap:0.3rem;">
                  <span class="badge ${w.cancelled ? 'badge-danger' : checkedIn ? 'badge-green' : 'badge-sky'}">${w.cancelled ? 'Event Cancelled' : checkedIn ? 'Attended (Demo QR)' : 'Registered (Demo)'}</span>
                  ${isOnlineOrHybrid ? `<span class="badge ${statusBadgeClass(mStatus === 'Live' ? 'Live Now' : mStatus)}">${esc(mStatus)}</span>` : ''}
                </div>
                <span class="text-xs">${esc(formatINR(w.price))}</span>
              </div>
              <div class="fw-700">${esc(w.title)}</div>
              <span class="text-xs text-muted">${esc(w.date || 'TBA')} • ${esc(w.time || '')} IST</span>
              ${w.mode === 'Hybrid' ? `<div class="text-xs text-muted mt-1"><strong>Physical Venue:</strong> ${esc(w.location)}</div>` : (w.mode === 'Offline' ? `<div class="text-xs text-muted mt-1"><strong>Venue:</strong> ${esc(w.location)}</div>` : '')}
              ${isOnlineOrHybrid ? `
                <div class="card card-flat mt-2" style="padding:0.65rem 0.8rem;font-size:0.78rem;">
                  <div><strong>Platform:</strong> ${esc(w.platform || 'Google Meet')} &nbsp;•&nbsp; <strong>Status:</strong> ${esc(mStatus)}</div>
                  ${w.meetingInstructions ? `<div class="text-muted mt-1"><strong>Instructions:</strong> ${esc(w.meetingInstructions)}</div>` : ''}
                  ${w.meetingAccessNote && mStatus !== 'Cancelled' ? `<div class="mt-1"><strong>Access Note:</strong> <span class="mono">${esc(w.meetingAccessNote)}</span></div>` : ''}
                  ${canJoin
                    ? `<a href="${esc(mUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-xs mt-2" style="align-self:flex-start;">${icon('externalLink', 12)} Join Meeting</a>`
                    : (mStatus === 'Cancelled'
                        ? '<div class="text-danger mt-1 fw-600">This meeting has been cancelled.</div>'
                        : mStatus === 'Completed'
                          ? '<div class="text-muted mt-1">This meeting has ended (Completed).</div>'
                          : '<div class="text-amber mt-1">Meeting link is not yet available — check back soon.</div>')}
                </div>
              ` : ''}
              <div class="flex-row mt-2">
                <button type="button" class="btn btn-outline btn-xs" data-open-workshop="${esc(w.id)}">View Details</button>
                <button type="button" class="btn btn-soft btn-xs" data-cal-remind="${esc(w.id)}">${icon('bell', 12)} Set Reminder</button>
                <button type="button" class="btn btn-danger-outline btn-xs" data-stu-cancel-reg="${esc(w.id)}">Cancel Reg</button>
              </div>
            </div>
          `;
        }).join('') : '<div class="empty-state"><p class="text-xs">No active registrations yet.</p></div>'}</div>
        ${waitlistedIds.length ? `<div class="notice-banner notice-banner--amber mb-3">${icon('clock', 16)}<div><strong>Waiting List (${waitlistedIds.length}):</strong> ${waitlistedIds.map((id) => { const w = s.workshops.find((x) => x.id === id); return w ? esc(w.title) : id; }).join(', ')}</div></div>` : ''}
        ${cancelledLog.length ? `<div class="card card-flat mb-3" style="padding:0.9rem;"><h4 style="font-size:0.9rem;margin-bottom:0.4rem;">Cancelled History (${cancelledLog.length})</h4>${cancelledLog.slice(0, 4).map((r) => `<div class="text-xs text-muted">• ${esc(r.workshopTitle)} — ${esc(r.status)} (${esc(r.date)})</div>`).join('')}</div>` : ''}
        <div class="grid-2 mb-3">
          <div class="card">
            <h3 style="font-size:0.98rem;margin-bottom:0.5rem;">Topic Subscriptions (Demo)</h3>
            <p class="text-xs text-muted mb-2">Toggle topics you follow for personalized local highlights:</p>
            <div class="pill-group">
              ${['AI', 'Machine Learning', 'Python', 'Data Science', 'Web Development', 'Cyber Security', 'Cloud Computing', 'IoT'].map((tp) => `<button type="button" class="pill-btn ${subTopics.includes(tp) ? 'is-active' : ''}" data-toggle-topic="${esc(tp)}">${esc(tp)}</button>`).join('')}
            </div>
          </div>
          <div class="card">
            <h3 style="font-size:0.98rem;margin-bottom:0.5rem;">Notification Preferences (In-App Demo)</h3>
            <div style="display:flex;flex-direction:column;gap:0.4rem;">
              ${[['workshop', 'New Workshops & Webinars'], ['guest', 'Guest Lectures & Mentors'], ['reminder', 'Upcoming Reminders'], ['announcement', 'Announcements']].map(([k, lbl]) => `<label class="checkbox-row"><input type="checkbox" data-notif-pref="${k}" ${prefs[k] !== false ? 'checked' : ''}> ${lbl}</label>`).join('')}
            </div>
          </div>
        </div>
        <h3 style="font-size:1.05rem;">Saved Workshops (${saved.length})</h3>
        <div class="grid-2">${saved.map((w) => `<div class="card"><div class="fw-700">${esc(w.title)}</div><span class="text-xs text-muted">${esc(w.category)} • ${esc(w.mode)}</span><button type="button" class="btn btn-outline btn-xs mt-2" style="align-self:flex-start;" data-open-workshop="${esc(w.id)}">Open</button></div>`).join('')}</div>
      `;
    }
    if (sec === 'recommended') {
      const recPool = window.CSHub.engine ? window.CSHub.engine.getPublishedWorkshops(false) : s.workshops.filter((w) => w.approvalStatus === 'Published' && !w.cancelled && w.status === 'upcoming');
      const rec = ai.recommendWorkshops(recPool, { course: p.course, careerGoal: p.careerGoal, skills: p.skills.join(','), interests: p.interests.join(','), budget: 'any', mode: 'Any', level: 'Any' });
      return `
        <p class="text-xs text-muted">Personalized via rule-based matching using your profile (${esc(p.course)} • ${esc(p.careerGoal)}).</p>
        <div class="grid-2">${rec.results.slice(0, 4).map((r) => `<div class="card"><div class="flex-between mb-1"><span class="badge badge-sky">${esc(r.workshop.category)}</span><span class="badge-match">${r.score}%</span></div><div class="fw-700">${esc(r.workshop.title)}</div><p class="text-xs text-muted mt-1 mb-2">${esc(r.reasons[0])}</p><button type="button" class="btn btn-primary btn-xs" style="align-self:flex-start;" data-open-workshop="${esc(r.workshop.id)}">Inspect</button></div>`).join('')}</div>
      `;
    }
    if (sec === 'projects') {
      return `
        <div class="flex-between"><h3 style="font-size:1.08rem;">Projects Showcase & Submissions</h3><button type="button" class="btn btn-primary btn-xs" id="stu-add-proj">${icon('plus', 14)} Submit Project</button></div>
        <div class="grid-2">${s.projects.slice(0, 4).map((pr) => `<div class="card"><span class="badge ${statusBadgeClass(pr.status)} mb-1" style="align-self:flex-start;">${esc(pr.status)}</span><div class="fw-700">${esc(pr.title)}</div><p class="text-xs text-muted mt-1 mb-2">${esc(pr.shortDesc)}</p><button type="button" class="btn btn-outline btn-xs" style="align-self:flex-start;" data-open-project="${esc(pr.id)}">Inspect</button></div>`).join('')}</div>
      `;
    }
    if (sec === 'team') {
      const mates = ai.findTeammates(D.sampleStudents, { idea: p.careerGoal, technologies: p.skills.join(','), roles: 'Frontend, Backend', group: 'Any' });
      return `
        <div class="flex-between"><p class="text-xs text-muted">Top rule-based teammate suggestions for your current skill profile.</p><button type="button" class="btn btn-outline btn-xs" data-nav="community" data-subtab="team">Open Full Team Finder →</button></div>
        <div class="grid-2">${mates.slice(0, 4).map((m) => `<div class="card"><div class="flex-between"><strong>${esc(m.student.name)}</strong><span class="badge-match">${m.score}%</span></div><span class="text-xs text-muted">${esc(m.student.course)}</span><p class="text-xs text-muted mt-1">${esc(m.explanation)}</p></div>`).join('')}</div>
      `;
    }
    if (sec === 'roadmap') {
      const steps = D.roadmaps[p.careerGoal] || D.roadmaps['Software Developer'];
      return `
        <div class="card">
          <div class="flex-between mb-3">
            <div><h3>Learning Roadmap: ${esc(p.careerGoal)}</h3><p class="text-xs text-muted">Update your career goal inside My Profile to switch paths.</p></div>
            <span class="badge badge-demo">Guided Path</span>
          </div>
          <div class="timeline">
            ${steps.map((st, i) => `<div class="timeline-item" style="grid-template-columns:80px 1fr;"><div class="timeline-time"><span class="time-slot">0${i + 1}</span></div><div class="fw-600">${esc(st)}</div></div>`).join('')}
          </div>
        </div>
      `;
    }
    if (sec === 'certificates') {
      const certs = s.demoCertificates || p.certificates || [];
      const eligible = s.workshops.filter((w) => (s.qrCheckins || []).includes(w.id) || s.registeredWorkshops.includes(w.id));
      return `
        <div class="notice-banner notice-banner--amber mb-3">
          ${icon('badgeCheck', 18)}
          <div><strong>Digital Certificate Center (Demo Simulation):</strong> Certificates are stored in local browser storage with demo verification IDs. Not cryptographically signed or official institutional credentials.</div>
        </div>
        <div class="grid-2 mb-3">
          <div class="card">
            <h3 style="font-size:1rem;margin-bottom:0.5rem;">Verify Demo Certificate ID</h3>
            <form id="cert-verify-form" class="flex-row" style="flex-wrap:nowrap;">
              <input id="cert-verify-input" class="form-control" placeholder="e.g. CSHUB-DEMO-..." required>
              <button type="submit" class="btn btn-primary btn-sm">Verify</button>
            </form>
            <div id="cert-verify-result" class="mt-2 text-xs"></div>
          </div>
          <div class="card">
            <h3 style="font-size:1rem;margin-bottom:0.5rem;">Issue Demo Certificate</h3>
            <p class="text-xs text-muted mb-2">Generate a local demo participation certificate for registered/checked-in tracks.</p>
            <div class="flex-row">
              <select id="cert-issue-ws" class="form-control" style="flex:1 1 auto;">
                ${eligible.map((w) => `<option value="${esc(w.id)}">${esc(w.title)}</option>`).join('')}
              </select>
              <button type="button" class="btn btn-success btn-sm" id="btn-issue-cert">Issue</button>
            </div>
          </div>
        </div>
        <div class="grid-2">${certs.map((c) => `<div class="card tilt-3d" style="border-top:4px solid var(--royal-blue);"><div class="flex-between mb-1"><span class="badge badge-demo">DEMO CERTIFICATE</span><span class="mono text-xs">${esc(c.id)}</span></div><h3 class="card-title">${esc(c.title)}</h3><p class="text-xs text-muted">${esc(c.issuer)} • ${esc(c.date)}</p></div>`).join('')}</div>
      `;
    }
    if (sec === 'qa') {
      return `<div class="flex-between"><h3 style="font-size:1.05rem;">Q&A Discussions</h3><button type="button" class="btn btn-primary btn-xs" data-nav="community" data-subtab="qa">Open Forum →</button></div>` +
        s.discussions.map((d) => `<div class="card" style="padding:0.95rem;"><strong>${esc(d.title)}</strong><span class="text-xs text-muted mt-1">${esc(d.category)} • ${(d.replies || []).length} replies</span></div>`).join('');
    }
    if (sec === 'profile') {
      return `
        <div class="card">
          <h3 style="font-size:1.1rem;margin-bottom:0.25rem;">Student Profile Editor (Demo)</h3>
          <p class="text-xs text-muted mb-3">Supports FY BCS through MCA. Enter optional LinkedIn, GitHub, and Portfolio URLs manually.</p>
          <form id="stu-profile-form" class="form-grid">
            <div class="form-group"><label class="form-label" for="sp-name">Name</label><input id="sp-name" class="form-control" value="${esc(p.studentName)}"></div>
            <div class="form-group"><label class="form-label" for="sp-course">Course</label><select id="sp-course" class="form-control">${D.constants.courses.map((c) => `<option value="${esc(c)}" ${p.course === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
            <div class="form-group"><label class="form-label" for="sp-year">Academic Year</label><input id="sp-year" class="form-control" value="${esc(p.academicYear)}"></div>
            <div class="form-group"><label class="form-label" for="sp-goal">Career Goal</label><select id="sp-goal" class="form-control">${D.constants.careerGoals.map((g) => `<option value="${esc(g)}" ${p.careerGoal === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></div>
            <div class="form-group"><label class="form-label" for="sp-skills">Skills (comma separated)</label><input id="sp-skills" class="form-control" value="${esc((p.skills || []).join(', '))}"></div>
            <div class="form-group"><label class="form-label" for="sp-int">Interests (comma separated)</label><input id="sp-int" class="form-control" value="${esc((p.interests || []).join(', '))}"></div>
            <div class="form-group"><label class="form-label" for="sp-li">LinkedIn URL</label><input id="sp-li" class="form-control" value="${esc(p.linkedin || '')}" placeholder="https://linkedin.com/in/..."></div>
            <div class="form-group"><label class="form-label" for="sp-gh">GitHub URL</label><input id="sp-gh" class="form-control" value="${esc(p.github || '')}" placeholder="https://github.com/..."></div>
            <div class="form-group form-full"><label class="form-label" for="sp-port">Portfolio URL</label><input id="sp-port" class="form-control" value="${esc(p.portfolio || '')}" placeholder="https://..."></div>
            <div class="form-full"><button type="submit" class="btn btn-primary btn-sm">Save Student Profile Locally</button></div>
          </form>
        </div>
      `;
    }
    return `
      <div class="profile-header-card">
        <div class="flex-row" style="gap:1rem;">
          <div class="avatar avatar-lg">${esc(initials(p.studentName))}</div>
          <div>
            <span class="badge badge-sky mb-1">${esc(p.course)} • Demo Student</span>
            <h2>${esc(p.studentName)}</h2>
            <p class="text-xs text-muted">Target Career: ${esc(p.careerGoal)} • Saved Opportunities: ${s.savedOpportunities.length}</p>
          </div>
        </div>
        <button type="button" class="btn btn-primary btn-sm" data-dash-sec="passport">${icon('award', 14)} Open Innovation Passport</button>
      </div>
      <div class="kpi-grid">
        ${kpiCard('Registered Workshops', s.registeredWorkshops.length, 'Demo enrollments', 'layers')}
        ${kpiCard('Active Reminders', (s.reminders || []).filter((r) => r.status === 'Active').length, 'In-app demo alerts', 'bell')}
        ${kpiCard('Certificates', (s.demoCertificates || p.certificates || []).length, 'Demo credentials', 'badgeCheck')}
        ${kpiCard('Digital Badges', p.badges.length, 'Passport progress', 'award')}
      </div>
      ${window.CSHub.calendar ? window.CSHub.calendar.renderNextEventCountdown((e) => s.registeredWorkshops.includes(e.sourceId)) : ''}
      <div class="grid-2">
        <div class="card">
          <div class="flex-between mb-2">
            <h3 style="font-size:1rem;">Personal Workshop Calendar</h3>
            <button type="button" class="btn btn-outline btn-xs" data-nav="calendar">Full Calendar →</button>
          </div>
          ${(() => {
            const cal = window.CSHub.calendar;
            const mine = cal ? cal.getAllEvents().filter((e) => !e.isPast && !e.cancelled && s.registeredWorkshops.includes(e.sourceId)).slice(0, 3) : [];
            return mine.length
              ? `<div style="display:flex;flex-direction:column;gap:0.5rem;">${mine.map((e) => `<button type="button" class="card card-flat card-interactive" style="padding:0.65rem 0.8rem;text-align:left;cursor:pointer;" data-cal-open-ev="${esc(e.id)}"><strong class="text-xs">${esc(e.title)}</strong><span class="text-xs text-muted">${esc(e.date)} • ${esc(e.startTime)} • ${esc(e.venueName)}</span></button>`).join('')}</div>`
              : '<p class="text-xs text-muted">Register for a demo workshop to see it on your personal schedule.</p>';
          })()}
        </div>
        <div class="card">
          <div class="flex-between mb-2">
            <h3 style="font-size:1rem;">My Upcoming Reminders</h3>
            <button type="button" class="btn btn-soft btn-xs" data-dash-sec="reminders">Manage All</button>
          </div>
          ${window.CSHub.calendar ? window.CSHub.calendar.renderMiniRemindersList(2) : ''}
        </div>
      </div>
      <div class="card">
        <div class="flex-between mb-2">
          <h3 style="font-size:1rem;">Recent Notifications (Local Demo)</h3>
          <button type="button" class="btn btn-outline btn-xs" data-open-notifications>Notification Center</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:0.45rem;">
          ${s.notifications.slice(0, 3).map((n) => `<div class="card card-flat" style="padding:0.65rem 0.8rem;border-left:3px solid ${n.read ? 'var(--border-gray)' : 'var(--royal-blue)'};"><strong class="text-xs">${esc(n.title)}</strong><span class="text-xs text-muted">${esc(n.body)}</span></div>`).join('')}
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     GUEST SPEAKER & EXPERT PORTAL
     ------------------------------------------------------------------------ */
  function renderGuestSection(sec) {
    const s = store.getState();
    const D = window.CSHub.DATA;
    const g = s.guestProfile;
    if (sec === 'reminders') {
      const cal = window.CSHub.calendar;
      return cal ? cal.renderRemindersPanel(cal.ui.reminderFilter) : '';
    }

    if (sec === 'invitations') {
      return `
        <div style="display:flex;flex-direction:column;gap:0.9rem;">
          ${s.guestInvitations.map((inv) => `
            <div class="approval-card approval-card--${inv.status === 'Accepted' || inv.status === 'Completed' ? 'approved' : inv.status === 'Declined' ? 'rejected' : 'pending'}">
              <div class="flex-between">
                <span class="badge badge-sky">${esc(inv.category)}</span>
                <span class="badge ${statusBadgeClass(inv.status)}">${esc(inv.status)}</span>
              </div>
              <h3 style="font-size:1.05rem;">${esc(inv.topic)}</h3>
              <p class="text-xs text-muted">${esc(inv.date)} • ${esc(inv.duration)} • ${esc(inv.mode)} (${esc(inv.provider)})</p>
              <div class="flex-row">
                <button type="button" class="btn btn-success btn-xs" data-guest-inv-act="Accepted|${esc(inv.id)}">Accept Invitation</button>
                <button type="button" class="btn btn-outline btn-xs" data-guest-inv-act="Pending Response|${esc(inv.id)}">Mark Pending</button>
                <button type="button" class="btn btn-danger-outline btn-xs" data-guest-inv-act="Declined|${esc(inv.id)}">Decline</button>
                <button type="button" class="btn btn-ghost btn-xs" data-preview-inv="${esc(inv.id)}">Preview</button>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }
    if (sec === 'schedule') {
      return `<div class="grid-2">${s.guestInvitations.map((inv) => `<div class="card"><span class="badge ${statusBadgeClass(inv.status)} mb-1" style="align-self:flex-start;">${esc(inv.status)}</span><strong>${esc(inv.topic)}</strong><span class="text-xs text-muted mt-1">${esc(inv.date)} • ${esc(inv.duration)} • ${esc(inv.mode)} • ${esc(inv.provider)}</span></div>`).join('')}</div>`;
    }
    if (sec === 'presentations') {
      return s.guestInvitations.map((inv) => `
        <div class="card" style="padding:1rem;">
          <div class="fw-700 mb-1">${esc(inv.topic)}</div>
          <div class="flex-row">
            <input class="form-control" style="flex:1 1 220px;" data-pres-input="${esc(inv.id)}" value="${esc(inv.presentationLink || '')}" placeholder="https://... presentation slides link (demo local)">
            <button type="button" class="btn btn-primary btn-xs" data-pres-save="${esc(inv.id)}">Save Link</button>
          </div>
        </div>
      `).join('');
    }
    if (sec === 'qa') {
      return s.discussions.map((d) => `<div class="card" style="padding:1rem;"><strong>${esc(d.title)}</strong><p class="text-xs text-muted mt-1 mb-2">${esc(d.body)}</p><button type="button" class="btn btn-outline btn-xs" style="align-self:flex-start;" data-guest-answer="${esc(d.id)}">Post Mentor Answer</button></div>`).join('');
    }
    if (sec === 'feedback') {
      return `<div class="card"><h3>Session Feedback (Demo Summary)</h3><p class="text-sm text-muted mt-2">Completed session sample rating: <strong>4.8 / 5.0 (Demo Data)</strong>. Verified attendee feedback will populate automatically after live college sessions conclude.</p></div>`;
    }
    if (sec === 'profile') {
      return `
        <div class="card">
          <h3 style="margin-bottom:0.75rem;">Guest Profile Editor (Demo)</h3>
          <form id="guest-profile-form" class="form-grid">
            <div class="form-group"><label class="form-label" for="gp-name">Full Name</label><input id="gp-name" class="form-control" value="${esc(g.name)}"></div>
            <div class="form-group"><label class="form-label" for="gp-cat">Guest Category</label><select id="gp-cat" class="form-control">${D.constants.guestCategories.map((c) => `<option value="${esc(c)}" ${g.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
            <div class="form-group"><label class="form-label" for="gp-desig">Designation</label><input id="gp-desig" class="form-control" value="${esc(g.designation)}"></div>
            <div class="form-group"><label class="form-label" for="gp-org">Organization</label><input id="gp-org" class="form-control" value="${esc(g.organization)}"></div>
            <div class="form-group"><label class="form-label" for="gp-li">LinkedIn URL</label><input id="gp-li" class="form-control" value="${esc(g.linkedin || '')}"></div>
            <div class="form-group"><label class="form-label" for="gp-web">Website</label><input id="gp-web" class="form-control" value="${esc(g.website || '')}"></div>
            <div class="form-group form-full"><label class="form-label" for="gp-bio">Biography</label><textarea id="gp-bio" class="form-control">${esc(g.bio)}</textarea></div>
            <div class="form-full"><button type="submit" class="btn btn-primary btn-sm">Save Guest Profile</button></div>
          </form>
        </div>
      `;
    }
    return `
      <div class="kpi-grid">
        ${kpiCard('Invited Workshops', s.guestInvitations.length, 'Demo invitations', 'mail')}
        ${kpiCard('Accepted', s.guestInvitations.filter((x) => x.status === 'Accepted').length, 'Confirmed in demo', 'checkCircle')}
        ${kpiCard('Completed Sessions', s.guestInvitations.filter((x) => x.status === 'Completed').length, 'Past engagements', 'award')}
        ${kpiCard('Session Reminders', (s.reminders || []).filter((r) => r.status === 'Active').length, 'In-app demo alerts', 'bell')}
      </div>
      ${window.CSHub.calendar ? window.CSHub.calendar.renderNextEventCountdown((e) => e.source === 'guest') : ''}
      <div class="notice-banner">${icon('info', 18)}<div>Guest invitations workflow: Faculty/HOD Creates Invitation → Preview → Guest Acceptance → Session Confirmation → Workshop Conducted → Feedback.</div></div>
    `;
  }

  /* ------------------------------------------------------------------------
     ALUMNI DASHBOARD
     ------------------------------------------------------------------------ */
  function renderAlumniSection(sec) {
    const s = store.getState();
    const al = s.alumniProfile;
    if (sec === 'mentorship') {
      return s.mentorshipRequests.map((mr) => `<div class="card" style="padding:1rem;flex-direction:row;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.75rem;"><div><strong>${esc(mr.from)}</strong><div class="text-xs text-muted">${esc(mr.topic)}</div></div><div class="flex-row"><span class="badge ${statusBadgeClass(mr.status)}">${esc(mr.status)}</span><button type="button" class="btn btn-success btn-xs" data-mr-act="Accepted|${esc(mr.id)}">Accept</button><button type="button" class="btn btn-outline btn-xs" data-mr-act="Declined|${esc(mr.id)}">Decline</button></div></div>`).join('');
    }
    if (sec === 'opportunities') {
      return `
        <div class="card">
          <h3 style="margin-bottom:0.65rem;">Share Opportunity to Radar (Demo)</h3>
          <form id="alu-opp-form" class="form-grid">
            <div class="form-group"><label class="form-label" for="ao-title">Title *</label><input id="ao-title" class="form-control" required></div>
            <div class="form-group"><label class="form-label" for="ao-cat">Category</label><select id="ao-cat" class="form-control">${window.CSHub.DATA.constants.opportunityCategories.map((c) => `<option>${esc(c)}</option>`).join('')}</select></div>
            <div class="form-group"><label class="form-label" for="ao-elig">Eligibility</label><input id="ao-elig" class="form-control" value="TY BCS / MSc / MCA"></div>
            <div class="form-group"><label class="form-label" for="ao-url">Verified Official URL (optional)</label><input id="ao-url" class="form-control" placeholder="https://..."></div>
            <div class="form-full"><button type="submit" class="btn btn-primary btn-sm">Add to Opportunity Radar</button></div>
          </form>
        </div>
      `;
    }
    if (sec === 'qa') {
      return s.discussions.map((d) => `<div class="card" style="padding:1rem;"><strong>${esc(d.title)}</strong><p class="text-xs text-muted mt-1 mb-2">${esc(d.body)}</p><button type="button" class="btn btn-outline btn-xs" style="align-self:flex-start;" data-guest-answer="${esc(d.id)}">Post Mentor Answer</button></div>`).join('');
    }
    if (sec === 'projects') {
      return `<div class="grid-2">${s.projects.slice(0, 4).map((p) => `<div class="card"><strong>${esc(p.title)}</strong><span class="text-xs text-muted mt-1 mb-2">${esc(p.course)} • ${esc(p.status)}</span><button type="button" class="btn btn-outline btn-xs" style="align-self:flex-start;" data-open-project="${esc(p.id)}">Review Project</button></div>`).join('')}</div>`;
    }
    if (sec === 'profile') {
      return `
        <div class="card">
          <h3 style="margin-bottom:0.6rem;">Alumni Profile & Manual LinkedIn URL</h3>
          <form id="alu-profile-form" class="form-grid">
            <div class="form-group"><label class="form-label" for="ap-name">Name</label><input id="ap-name" class="form-control" value="${esc(al.name)}"></div>
            <div class="form-group"><label class="form-label" for="ap-role">Current Role</label><input id="ap-role" class="form-control" value="${esc(al.role)}"></div>
            <div class="form-group"><label class="form-label" for="ap-org">Organization</label><input id="ap-org" class="form-control" value="${esc(al.organization)}"></div>
            <div class="form-group"><label class="form-label" for="ap-li">LinkedIn URL (Manual Entry)</label><input id="ap-li" class="form-control" value="${esc(al.linkedin || '')}" placeholder="https://www.linkedin.com/in/..."></div>
            <div class="form-group form-full"><label class="form-label" for="ap-jrn">Career Journey Summary</label><textarea id="ap-jrn" class="form-control">${esc(al.journey)}</textarea></div>
            <div class="form-full"><button type="submit" class="btn btn-primary btn-sm">Save Locally</button></div>
          </form>
        </div>
      `;
    }
    return `
      <div class="kpi-grid">
        ${kpiCard('Mentorship Requests', s.mentorshipRequests.length, 'Student inquiries', 'userCheck')}
        ${kpiCard('Shared Opportunities', s.opportunities.length, 'Opportunity Radar', 'compass')}
        ${kpiCard('Alumni Directory', s.alumniList.length, 'Demo alumni entries', 'users')}
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     ADMIN & CMS DASHBOARD
     ------------------------------------------------------------------------ */
  function renderAdminSection(sec) {
    if (sec === 'venues') return renderVenueManagementSection();
    if (sec === 'enrollment-analytics' && window.CSHub.network) return window.CSHub.network.renderEnrollmentAnalytics();
    if (sec === 'dept-performance' && window.CSHub.network) return window.CSHub.network.renderDeptPerformance();
    if (sec === 'calendar') {
      const cal = window.CSHub.calendar;
      const evs = cal ? cal.getAllEvents().filter((e) => e.source === 'custom') : [];
      return `
        <div class="flex-between">
          <div><h3 style="font-size:1.1rem;">Manage Custom Calendar Events</h3><p class="text-xs text-muted">Create, edit, or cancel college events and seminars (DEMO DATA).</p></div>
          <div class="flex-row">
            <button type="button" class="btn btn-outline btn-sm" data-nav="calendar">Open Calendar</button>
            <button type="button" class="btn btn-primary btn-sm" data-cal-create-event>${icon('plus', 14)} Create Event</button>
          </div>
        </div>
        <div style="display:flex;flex-direction:column;gap:0.65rem;">
          ${evs.map((e) => cal.eventCardHtml(e)).join('')}
        </div>
      `;
    }
    const s = store.getState();
    if (sec === 'users') {
      return `
        <div class="table-wrap"><table class="data-table"><thead><tr><th>Name</th><th>Role</th><th>Status</th></tr></thead><tbody>
          ${s.sampleUsers.map((u) => `<tr><td class="fw-600">${esc(u.name)}</td><td>${esc(u.role)}</td><td><span class="badge badge-green">${esc(u.status)}</span></td></tr>`).join('')}
        </tbody></table></div>
      `;
    }
    if (sec === 'workshops') {
      return `
        <div class="table-wrap"><table class="data-table"><thead><tr><th>Title</th><th>Fee</th><th>Mode</th><th>Approval</th><th>Actions</th></tr></thead><tbody>
          ${s.workshops.map((w) => `<tr><td class="fw-600">${esc(w.title)}</td><td>${esc(formatINR(w.price))}</td><td>${esc(w.mode)}</td><td><span class="badge ${statusBadgeClass(w.approvalStatus)}">${esc(w.approvalStatus)}</span></td><td><button type="button" class="btn btn-soft btn-xs" data-edit-ws-sched="${esc(w.id)}">Venue/Slot</button> <button type="button" class="btn btn-outline btn-xs" data-open-workshop="${esc(w.id)}">View</button> <button type="button" class="btn btn-danger-outline btn-xs" data-del-ws="${esc(w.id)}">Delete</button></td></tr>`).join('')}
        </tbody></table></div>
      `;
    }
    if (sec === 'projects') {
      return `
        <div class="table-wrap"><table class="data-table"><thead><tr><th>Project</th><th>Status</th><th>Innovation Wall</th><th>Actions</th></tr></thead><tbody>
          ${s.projects.map((p) => `<tr><td class="fw-600">${esc(p.title)}</td><td><span class="badge ${statusBadgeClass(p.status)}">${esc(p.status)}</span></td><td><button type="button" class="btn ${p.featured ? 'btn-soft' : 'btn-outline'} btn-xs" data-feat-proj="${esc(p.id)}">${p.featured ? 'Featured ✓' : 'Feature'}</button></td><td><button type="button" class="btn btn-danger-outline btn-xs" data-del-proj="${esc(p.id)}">Delete</button></td></tr>`).join('')}
        </tbody></table></div>
      `;
    }
    if (sec === 'announcements') {
      return announcementCreatorHtml('Platform Admin (Demo)') +
        s.announcements.map((a) => `<div class="card" style="padding:0.9rem;flex-direction:row;justify-content:space-between;align-items:center;gap:1rem;"><div><strong>${esc(a.title)}</strong><div class="text-xs text-muted">${esc(a.category)} • ${esc(a.date)}</div></div><button type="button" class="btn btn-danger-outline btn-xs" data-del-ann="${esc(a.id)}">Delete</button></div>`).join('');
    }
    if (sec === 'guests') {
      return guestInviteFormHtml() + s.guestInvitations.map((g) => `<div class="card" style="padding:0.9rem;flex-direction:row;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;"><div><strong>${esc(g.guestName)}</strong> — ${esc(g.topic)}</div><span class="badge ${statusBadgeClass(g.status)}">${esc(g.status)}</span></div>`).join('');
    }
    if (sec === 'categories') {
      return `
        <div class="card mb-3">
          <form id="admin-cat-form" class="flex-row">
            <input id="ac-input" class="form-control" style="flex:1 1 200px;" placeholder="New workshop category name..." required>
            <button type="submit" class="btn btn-primary btn-sm">Add Category</button>
          </form>
        </div>
        <div class="pill-group">${s.categories.map((c) => `<span class="badge badge-sky">${esc(c)} <button type="button" style="border:none;background:none;color:inherit;cursor:pointer;padding:0 0 0 4px;" data-rm-cat="${esc(c)}" aria-label="Remove ${esc(c)}">×</button></span>`).join('')}</div>
      `;
    }
    if (sec === 'resources') {
      return s.learningResources.map((r) => `<div class="card" style="padding:0.9rem;flex-direction:row;justify-content:space-between;align-items:center;gap:1rem;"><div><strong>${esc(r.title)}</strong><div class="text-xs text-muted">${esc(r.type)} • ${esc(r.category)}</div></div><button type="button" class="btn btn-danger-outline btn-xs" data-del-res="${esc(r.id)}">Delete</button></div>`).join('');
    }
    if (sec === 'moderation') {
      return s.discussions.map((d) => `<div class="card" style="padding:0.9rem;flex-direction:row;justify-content:space-between;align-items:center;gap:1rem;"><div><strong>${esc(d.title)}</strong><div class="text-xs text-muted">${esc(d.category)} • ${d.upvotes} upvotes</div></div><button type="button" class="btn btn-danger-outline btn-xs" data-del-qa="${esc(d.id)}">Remove</button></div>`).join('');
    }
    if (sec === 'data') {
      return `
        <div class="card">
          <h3 style="margin-bottom:0.4rem;">Local Demo Data Controls</h3>
          <p class="text-sm text-muted mb-3">All edits stay inside browser <code>localStorage</code>. Export your current demo state as JSON or reset back to factory sample data.</p>
          <div class="flex-row">
            <button type="button" class="btn btn-primary btn-sm" id="admin-export-json">${icon('download', 14)} Export Current State (JSON)</button>
            <button type="button" class="btn btn-danger-outline btn-sm" id="admin-reset-demo">${icon('rotateCcw', 14)} Reset Demo Data</button>
          </div>
        </div>
      `;
    }
    return `
      <div class="kpi-grid">
        ${kpiCard('Sample Users', s.sampleUsers.length, 'Local demo roster', 'users')}
        ${kpiCard('Workshops', s.workshops.length, 'Editable listings', 'layers')}
        ${kpiCard('Projects', s.projects.length, 'Innovation Wall', 'rocket')}
        ${kpiCard('Q&A Threads', s.discussions.length, 'Moderation queue', 'messageSquare')}
      </div>
      <div class="notice-banner notice-banner--amber">${icon('database', 18)}<div>Frontend-only Admin CMS simulation. Never deploy without real backend RBAC authentication for institutional use.</div></div>
    `;
  }

  /* ------------------------------------------------------------------------
     MAIN DASHBOARD SHELL RENDER
     ------------------------------------------------------------------------ */
  function renderDashboard() {
    const s = store.getState();
    const role = s.session.role;
    if (!role) return renderLogin();
    const menu = getMenuForRole(role);
    if (!menu.some((item) => item[0] === ui.activeSection)) ui.activeSection = menu[0][0];
    const user = getDisplayUser();
    const r = roleDef(role);

    let bodyHtml = '';
    if (role === 'principal') bodyHtml = renderPrincipalSection(ui.activeSection);
    else if (role === 'hod') bodyHtml = renderHodSection(ui.activeSection);
    else if (role === 'faculty') bodyHtml = renderFacultySection(ui.activeSection);
    else if (role === 'student') bodyHtml = renderStudentSection(ui.activeSection);
    else if (role === 'guest') bodyHtml = renderGuestSection(ui.activeSection);
    else if (role === 'alumni') bodyHtml = renderAlumniSection(ui.activeSection);
    else bodyHtml = renderAdminSection(ui.activeSection);

    const activeMenuTitle = (menu.find((m) => m[0] === ui.activeSection) || [])[2] || r.title;

    return `
      <div class="dashboard-shell ${ui.sidebarCollapsed ? 'is-collapsed' : ''}">
        <aside class="dash-sidebar" aria-label="Dashboard navigation">
          <button type="button" class="dash-collapse-btn" id="dash-collapse-toggle" aria-expanded="${ui.sidebarCollapsed ? 'false' : 'true'}" aria-label="${ui.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}" title="${ui.sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}">
            <span>Collapse Menu</span>
            ${icon(ui.sidebarCollapsed ? 'arrowRight' : 'arrowLeft', 14)}
          </button>

          <div class="dash-user-card" title="${esc(user.name)} — ${esc(user.roleLabel)}">
            <div class="avatar avatar-sm" style="background:var(--soft-sky-blue);color:var(--deep-navy);">${esc(initials(user.name))}</div>
            <div class="dash-user-meta" style="min-width:0;">
              <div class="dash-user-name">${esc(user.name)}</div>
              <div class="dash-user-role">${esc(user.roleLabel)}</div>
            </div>
          </div>

          <div>
            <div class="dash-nav-group-label">${esc(r.title)}</div>
            <div class="dash-nav-list">
              ${menu.map(([id, ic, lbl, count]) => `
                <button type="button" class="dash-nav-item ${ui.activeSection === id ? 'is-active' : ''}" data-dash-sec="${esc(id)}" title="${esc(lbl)}" ${ui.activeSection === id ? 'aria-current="page"' : ''}>
                  <span class="dash-nav-item-left">${icon(ic, 16)} <span>${esc(lbl)}</span></span>
                  ${typeof count === 'number' ? `<span class="dash-count-pill">${count}</span>` : ''}
                </button>
              `).join('')}
            </div>
          </div>

          <div class="dash-sidebar-footer">
            <button type="button" class="dash-nav-item" data-nav="home" title="Public Website"><span class="dash-nav-item-left">${icon('globe', 16)} <span>Public Website</span></span></button>
            <button type="button" class="dash-nav-item" id="dash-switch-role" title="Switch Demo Role"><span class="dash-nav-item-left">${icon('users', 16)} <span>Switch Demo Role</span></span></button>
            <button type="button" class="dash-nav-item" id="dash-signout" title="Sign Out Demo"><span class="dash-nav-item-left">${icon('logOut', 16)} <span>Sign Out Demo</span></span></button>
          </div>
        </aside>

        <div class="dash-main">
          <div class="dash-topbar">
            <div>
              <div class="flex-row mb-1">
                <span class="badge badge-sky">${esc(r.label.replace(' Login', ''))}</span>
                <span class="badge badge-demo">Demo Data • Local Storage</span>
              </div>
              <h1>${esc(activeMenuTitle)}</h1>
            </div>
            <div class="flex-row no-print">
              <button type="button" class="btn btn-outline btn-xs" data-open-calendar>${icon('calendar', 14)} Calendar</button>
              <button type="button" class="btn btn-outline btn-xs" id="dash-top-switch">Switch Role</button>
              <button type="button" class="btn btn-ghost btn-xs" id="dash-top-reset">${icon('rotateCcw', 13)} Reset Demo</button>
            </div>
          </div>

          <div class="dash-mobile-nav-bar no-print" aria-label="Dashboard sections">
            ${menu.map(([id, , lbl]) => `<button type="button" class="pill-btn ${ui.activeSection === id ? 'is-active' : ''}" data-dash-sec="${esc(id)}">${esc(lbl)}</button>`).join('')}
          </div>

          ${bodyHtml}
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     Bind Events for Login & Dashboard Views
     ------------------------------------------------------------------------ */
  function bind(root, rerender) {
    // Login role selection
    root.querySelectorAll('[data-pick-role]').forEach((b) => {
      b.addEventListener('click', () => {
        ui.selectedLoginRole = b.dataset.pickRole;
        rerender();
      });
    });
    const backBtn = root.querySelector('#login-back-btn');
    if (backBtn) backBtn.addEventListener('click', () => { ui.selectedLoginRole = null; rerender(); });
    const pwToggle = root.querySelector('#login-pw-toggle');
    if (pwToggle) {
      pwToggle.addEventListener('click', () => {
        const inp = root.querySelector('#login-password');
        const show = inp.type === 'password';
        inp.type = show ? 'text' : 'password';
        pwToggle.innerHTML = icon(show ? 'eyeOff' : 'eye', 16);
      });
    }
    const forgotBtn = root.querySelector('#login-forgot-btn');
    if (forgotBtn) forgotBtn.addEventListener('click', () => toast('Demo Mode: No real passwords exist. Simply leave password blank or enter any placeholder to explore.', 'info'));

    const loginForm = root.querySelector('#role-login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const s = store.getState();
        s.session.role = ui.selectedLoginRole;
        const facSel = root.querySelector('#login-faculty-pick');
        if (facSel) { s.session.facultyId = facSel.value; ui.selectedFacultyId = facSel.value; }
        const rem = root.querySelector('#login-remember');
        s.session.rememberedRole = rem && rem.checked ? ui.selectedLoginRole : null;
        store.save();
        ui.activeSection = 'overview';
        toast(`Entered ${roleDef(ui.selectedLoginRole).title} (DEMO LOGIN).`, 'success');
        window.CSHub.app.navigate('dashboard');
      });
    }

    // Dashboard sidebar nav & role switching
    const colBtn = root.querySelector('#dash-collapse-toggle');
    if (colBtn) {
      colBtn.addEventListener('click', () => { ui.sidebarCollapsed = !ui.sidebarCollapsed; rerender(); });
    }
    root.querySelectorAll('[data-dash-sec]').forEach((b) => {
      b.addEventListener('click', () => { ui.activeSection = b.dataset.dashSec; rerender(); });
    });
    const switchFn = () => { ui.selectedLoginRole = null; store.getState().session.role = null; store.save(); window.CSHub.app.navigate('login'); };
    ['#dash-switch-role', '#dash-signout', '#dash-top-switch'].forEach((sel) => {
      const el = root.querySelector(sel);
      if (el) el.addEventListener('click', switchFn);
    });
    const topReset = root.querySelector('#dash-top-reset') || root.querySelector('#admin-reset-demo');
    if (topReset) {
      topReset.addEventListener('click', () => {
        confirmAction('Reset All Demo Data?', 'This restores workshops, projects, approvals, saved items, and profiles back to factory demonstration defaults.', () => {
          store.resetDemoData();
          ui.selectedLoginRole = null;
          toast('Demo data reset to factory defaults.', 'success');
          window.CSHub.app.navigate('home');
        }, 'Reset Demo Data', true);
      });
    }
    const adminReset = root.querySelector('#admin-reset-demo');
    if (adminReset && adminReset !== topReset) {
      adminReset.addEventListener('click', () => {
        confirmAction('Reset All Demo Data?', 'Restore all local demo data back to factory defaults?', () => {
          store.resetDemoData();
          ui.selectedLoginRole = null;
          toast('Demo data reset to factory defaults.', 'success');
          window.CSHub.app.navigate('home');
        }, 'Reset Demo Data', true);
      });
    }

    // Principal & HOD approval transitions with optional review comment modal
    root.querySelectorAll('[data-principal-act], [data-hod-act]').forEach((b) => {
      b.addEventListener('click', () => {
        const raw = b.dataset.principalAct || b.dataset.hodAct;
        const [newStatus, wsId] = raw.split('|');
        const actor = b.dataset.principalAct ? 'Dr. Arun Gaikwad (Demo)' : 'Prof. Shivaji Pansare (Demo)';
        const ws = store.getState().workshops.find((w) => w.id === wsId);
        if (!ws) return;
        openModal({
          title: `${newStatus} — ${ws.title}`,
          subtitle: `Reviewing as ${actor} (Demo workflow — not real institutional approval)`,
          size: 'sm',
          bodyHtml: `
            <form id="rev-comment-form">
              <div class="form-group mb-3">
                <label class="form-label" for="rc-note">Review Comment (Optional)</label>
                <textarea id="rc-note" class="form-control" rows="3" placeholder="Add guidance, reason, or conditions visible to Faculty..."></textarea>
              </div>
              <div class="flex-row" style="justify-content:flex-end;">
                <button type="button" class="btn btn-outline btn-sm" data-close-modal>Cancel</button>
                <button type="submit" class="btn btn-primary btn-sm">Confirm ${esc(newStatus)}</button>
              </div>
            </form>
          `,
          onMount(body) {
            body.querySelector('#rev-comment-form').addEventListener('submit', (ev) => {
              ev.preventDefault();
              const note = body.querySelector('#rc-note').value.trim();
              if (window.CSHub.engine && window.CSHub.engine.transitionWorkshopStatus(wsId, newStatus, actor, note)) {
                toast(`Workshop marked "${newStatus}" — Marketplace, Calendar, Search & AI Finder synced!`, 'success');
                closeModal();
                rerender();
              }
            });
          }
        });
      });
    });

    // Multi-format executive reports download (Principal & HOD)
    root.querySelectorAll('[data-export-exec-report]').forEach((b) => {
      b.addEventListener('click', () => {
        if (!window.CSHub.engine) return;
        const type = b.dataset.exportExecReport;
        const rep = window.CSHub.engine.generateExecutiveReport(type);
        downloadJson(`cs-workshop-hub-${type}-report-demo.json`, rep);
        toast(`Exported ${rep.reportType} JSON.`, 'success');
      });
    });

    // HOD Faculty Workload Planner inline editing (editable demo values)
    root.querySelectorAll('[data-fac-workload]').forEach((inp) => {
      inp.addEventListener('change', (e) => {
        const fid = inp.dataset.facWorkload;
        const s = store.getState();
        s.facultyWorkloadDemo = s.facultyWorkloadDemo || {};
        s.facultyWorkloadDemo[fid] = s.facultyWorkloadDemo[fid] || {};
        s.facultyWorkloadDemo[fid].weeklyHours = e.target.value.trim();
        store.save();
        toast('Editable demo workload updated locally.', 'info');
        rerender();
      });
    });

    // Faculty Cancel Event button
    root.querySelectorAll('[data-fac-cancel-ws]').forEach((b) => {
      b.addEventListener('click', () => {
        const wsId = b.dataset.facCancelWs;
        const ws = store.getState().workshops.find((w) => w.id === wsId);
        if (!ws) return;
        confirmAction('Cancel Event (Demo)?', `Mark "${ws.title}" as Cancelled? Enrolled students receive a local cancellation notice.`, () => {
          if (window.CSHub.engine) window.CSHub.engine.cancelWorkshop(wsId, getDisplayUser().name);
          toast('Event cancelled locally — Calendar & Students notified.', 'info');
          rerender();
        }, 'Cancel Event', true);
      });
    });

    // Student Topic Subscriptions & Notification Preferences
    root.querySelectorAll('[data-toggle-topic]').forEach((b) => {
      b.addEventListener('click', () => {
        const added = store.toggleInArray('subscribedTopics', b.dataset.toggleTopic);
        toast(added ? `Subscribed to ${b.dataset.toggleTopic} (demo).` : `Unsubscribed from ${b.dataset.toggleTopic}.`, 'info');
        rerender();
      });
    });
    root.querySelectorAll('[data-notif-pref]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const s = store.getState();
        s.notifPrefs = s.notifPrefs || {};
        s.notifPrefs[cb.dataset.notifPref] = cb.checked;
        store.save();
        toast('Local notification preference saved.', 'info');
      });
    });

    // Digital Certificate Center (Verify & Issue Demo)
    const cvForm = root.querySelector('#cert-verify-form');
    if (cvForm) {
      cvForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const resEl = root.querySelector('#cert-verify-result');
        const id = root.querySelector('#cert-verify-input').value.trim();
        const res = window.CSHub.engine ? window.CSHub.engine.verifyCertificate(id) : { found: false, reason: 'Unavailable' };
        if (resEl) {
          resEl.innerHTML = res.found
            ? `<div class="notice-banner notice-banner--green" style="padding:0.55rem 0.75rem;">${icon('checkCircle', 15)}<div><strong>Verified in Local Demo Registry:</strong> ${esc(res.certificate.title)} (${esc(res.certificate.id)})</div></div>`
            : `<div class="notice-banner notice-banner--danger" style="padding:0.55rem 0.75rem;">${icon('alertTriangle', 15)}<div>${esc(res.reason)}</div></div>`;
        }
      });
    }
    const issueCertBtn = root.querySelector('#btn-issue-cert');
    if (issueCertBtn) {
      issueCertBtn.addEventListener('click', () => {
        const sel = root.querySelector('#cert-issue-ws');
        if (!sel || !sel.value || !window.CSHub.engine) return toast('Register or check in to a workshop first.', 'warning');
        const res = window.CSHub.engine.issueDemoCertificate(sel.value);
        if (!res.ok) return toast(res.reason, 'warning');
        toast(`Demo certificate issued: ${res.certificate.id}`, 'success');
        rerender();
      });
    }
    root.querySelectorAll('[data-stu-cancel-reg]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.stuCancelReg;
        confirmAction('Cancel Demo Registration?', 'Release your seat and auto-promote waitlisted learner (if any)?', () => {
          if (window.CSHub.engine) {
            const res = window.CSHub.engine.cancelWorkshopRegistration(id);
            toast(res.promoted ? `Cancelled. Promoted ${res.promoted.studentName} from waitlist (demo).` : 'Registration cancelled locally.', 'info');
            rerender();
          }
        }, 'Cancel Registration', true);
      });
    });
    root.querySelectorAll('[data-assign-fac]').forEach((sel) => {
      sel.addEventListener('change', (e) => {
        const ws = store.getState().workshops.find((w) => w.id === sel.dataset.assignFac);
        if (ws) { ws.assignedFacultyId = e.target.value; store.save(); toast('Faculty assignment updated locally.', 'success'); }
      });
    });

    // Faculty switch & creation forms
    const facSw = root.querySelector('#fac-switch-select');
    if (facSw) facSw.addEventListener('change', (e) => { store.getState().session.facultyId = e.target.value; store.save(); rerender(); });

    const facCreateWs = root.querySelector('#fac-create-ws');
    if (facCreateWs) {
      const V = window.CSHub.venues;
      const modeEl = root.querySelector('#fw-mode');
      const venueEl = root.querySelector('#fw-venue-id');
      const dateEl = root.querySelector('#fw-date');
      const startEl = root.querySelector('#fw-start');
      const endEl = root.querySelector('#fw-end');
      const metaEl = root.querySelector('#fw-venue-meta');
      const confEl = root.querySelector('#fw-conflict-box');
      const onlineBox = root.querySelector('#fw-online-fields');
      const urlReq = root.querySelector('#fw-url-req');

      const updateVenuePreview = () => {
        if (!V || !venueEl) return;
        const mVal = modeEl ? modeEl.value : 'Offline';
        if (mVal === 'Online') venueEl.value = '';
        if (onlineBox) onlineBox.style.display = (mVal === 'Online' || mVal === 'Hybrid') ? 'block' : 'none';
        if (urlReq) urlReq.style.display = mVal === 'Online' ? 'inline' : 'none';
        const vObj = V.findVenue(store.getState().venues, venueEl.value);
        if (metaEl) {
          metaEl.innerHTML = vObj
            ? `<div class="card card-flat" style="padding:0.7rem 0.85rem;font-size:0.8rem;"><strong>${esc(vObj.name)}</strong> • ${esc(vObj.type)}<br><span class="text-muted">${esc(vObj.location)} • Capacity: ${esc(V.formatCapacity(vObj.capacity))} • ${esc(vObj.availability)}</span></div>`
            : '<div class="text-xs text-muted">Online session selected — no campus venue assigned.</div>';
        }
        const combinedTime = (startEl && endEl) ? `${startEl.value.trim()} – ${endEl.value.trim()}` : '';
        if (confEl) {
          const conflicts = V.findConflicts({ venueId: venueEl.value, date: dateEl ? dateEl.value : '', time: combinedTime }, store.getState().workshops);
          confEl.innerHTML = V.renderConflictBannerHtml(conflicts);
        }
      };
      updateVenuePreview();
      [modeEl, venueEl, dateEl, startEl, endEl].filter(Boolean).forEach((el) => el.addEventListener('change', updateVenuePreview));
      if (startEl) startEl.addEventListener('input', updateVenuePreview);
      if (endEl) endEl.addEventListener('input', updateVenuePreview);

      const saveDraftBtn = root.querySelector('#fw-save-draft');
      let submitAsDraft = false;
      if (saveDraftBtn) {
        saveDraftBtn.addEventListener('click', () => {
          submitAsDraft = true;
          if (typeof facCreateWs.requestSubmit === 'function') facCreateWs.requestSubmit();
          else facCreateWs.dispatchEvent(new Event('submit', { cancelable: true }));
        });
      }

      facCreateWs.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = root.querySelector('#fw-title').value.trim();
        const desc = root.querySelector('#fw-desc').value.trim();
        if (title.length < 4 || desc.length < 8) { submitAsDraft = false; return toast('Enter workshop name and description.', 'warning'); }
        const price = Number(root.querySelector('#fw-price').value || 0);
        const mode = modeEl.value;
        const startT = startEl ? startEl.value.trim() : '10:00 AM';
        const endT = endEl ? endEl.value.trim() : '01:00 PM';
        if (V && startT && endT) {
          const ms = V.parseTimeMinutes(startT);
          const me = V.parseTimeMinutes(endT);
          if (ms === null || me === null) { submitAsDraft = false; return toast('Enter valid start/end times like "10:00 AM" and "01:00 PM".', 'warning'); }
          if (me <= ms) { submitAsDraft = false; return toast('End time must be after start time.', 'warning'); }
        }
        const combinedTime = `${startT} – ${endT}`;
        const rawUrl = (root.querySelector('#fw-url') ? root.querySelector('#fw-url').value : '').trim();
        const cleanUrl = rawUrl ? safeUrl(rawUrl) : '';
        if (rawUrl && !cleanUrl) { submitAsDraft = false; return toast('Please enter a valid https:// or http:// meeting URL.', 'warning'); }
        if (mode === 'Online' && !cleanUrl && !submitAsDraft) { submitAsDraft = false; return toast('Online workshops require a valid meeting URL before submission.', 'warning'); }

        const platform = mode === 'Offline' ? 'On Campus' : (root.querySelector('#fw-platform') ? root.querySelector('#fw-platform').value : 'Google Meet');
        const meetingStatus = root.querySelector('#fw-meet-status') ? root.querySelector('#fw-meet-status').value : 'Scheduled';
        const meetingInstructions = root.querySelector('#fw-meet-inst') ? root.querySelector('#fw-meet-inst').value.trim() : '';
        const meetingAccessNote = root.querySelector('#fw-meet-pass') ? root.querySelector('#fw-meet-pass').value.trim() : '';
        const evTypeEl = root.querySelector('#fw-type');
        const initialStage = submitAsDraft ? 'Draft' : 'Submitted';
        submitAsDraft = false;
        const selectedVenueId = mode === 'Online' ? '' : (venueEl ? venueEl.value : '');
        const venueObj = V ? V.findVenue(store.getState().venues, selectedVenueId) : null;
        const conflicts = V ? V.findConflicts({ venueId: selectedVenueId, date: dateEl.value, time: combinedTime }, store.getState().workshops) : [];
        const newWs = {
          id: uid('ws'),
          domain: root.querySelector('#fw-domain') ? root.querySelector('#fw-domain').value : 'Computer Science',
          title,
          category: root.querySelector('#fw-cat').value,
          eventType: evTypeEl ? evTypeEl.value : 'Workshop',
          status: 'upcoming',
          approvalStatus: initialStage,
          requiresPrincipal: price >= 500,
          featured: false,
          price,
          paymentType: price > 0 ? 'Paid' : 'Free',
          feeBreakdown: price > 0 ? `Demo fee: ₹${price} (no real collection).` : 'Free session (₹0).',
          inclusions: ['Session worksheet (demo)'],
          refundPolicy: 'Demo policy placeholder.',
          mode,
          platform,
          venueId: selectedVenueId,
          location: mode === 'Online' ? `Online (${platform})` : (venueObj ? (mode === 'Hybrid' ? `${venueObj.name} + ${platform}` : venueObj.name) : 'Campus Venue TBA'),
          meetingUrl: mode === 'Offline' ? '' : cleanUrl,
          meetingStatus: mode === 'Offline' ? '' : meetingStatus,
          meetingInstructions: mode === 'Offline' ? '' : meetingInstructions,
          meetingAccessNote: mode === 'Offline' ? '' : meetingAccessNote,
          date: dateEl.value,
          dateDisplay: dateEl.value ? `${dateEl.value} (Demo)` : 'Dates TBA',
          time: combinedTime,
          duration: root.querySelector('#fw-dur').value.trim(),
          durationHours: 3,
          level: 'Beginner',
          language: 'English',
          certificate: root.querySelector('#fw-cert').checked,
          capacity: Number(root.querySelector('#fw-cap').value || 60),
          enrolledDemo: 0,
          deadline: root.querySelector('#fw-dead').value.trim() || 'TBA',
          organizer: 'Department of Computer Science',
          assignedFacultyId: store.getState().session.facultyId,
          speaker: root.querySelector('#fw-trainer').value.trim() || 'Speaker TBA',
          eligibility: ['All UG / PG'],
          skills: root.querySelector('#fw-res').value.split(',').map((x) => x.trim()).filter(Boolean),
          careerGoals: ['Software Developer'],
          shortDesc: desc.slice(0, 140),
          fullDesc: desc,
          topics: ['Core workshop concepts'],
          budgetDemo: 'Demo estimate pending',
          purposeDemo: desc,
          supportingDocsDemo: [],
          approvalHistory: [{ stage: initialStage, actor: 'Faculty Demo', date: window.CSHub.utils.formatIST ? window.CSHub.utils.formatIST() : 'Just now', note: conflicts.length ? `${initialStage} (Demo venue conflict noted with ${conflicts[0].title}).` : (initialStage === 'Draft' ? 'Saved as local draft.' : 'Submitted for HOD review.') }],
          resources: root.querySelector('#fw-res').value.split(',').map((x) => x.trim()).filter(Boolean)
        };
        store.getState().workshops.unshift(newWs);
        store.save();
        if (cleanUrl) {
          store.addNotification('Meeting Link Added (Demo)', `Meeting URL configured for "${title}" (${platform}). Visible only to registered students.`, 'schedule');
        }
        if (window.CSHub.engine) window.CSHub.engine.logActivity({ category: 'Workshop', title: `Proposal Submitted: ${title}`, desc: `${mode} • Awaiting HOD review (demo).`, route: 'dashboard' });
        if (window.CSHub.events) {
          window.CSHub.events.emit('workshop:created', { id: newWs.id, title });
          if (conflicts.length) window.CSHub.events.emit('venue:conflict', { workshopId: newWs.id, conflicts });
        }
        if (initialStage === 'Draft') {
          toast('Saved locally as Draft — visible only in Faculty My Workshops until submitted.', 'info');
        } else if (conflicts.length) {
          store.addNotification('Demo Venue Conflict Alert', `"${title}" overlaps with ${conflicts[0].title} at ${venueObj ? venueObj.name : 'selected venue'} on ${dateEl.value}.`, 'warning');
          toast(`Submitted with DEMO CONFLICT warning (${conflicts.length} overlap).`, 'warning');
        } else {
          store.addNotification('New Workshop Submitted (Demo)', `"${title}" is awaiting HOD review.`, 'approval');
          toast('Workshop proposal submitted to HOD demo queue!', 'success');
        }
        ui.activeSection = 'my-workshops';
        rerender();
      });
    }

    // Campus Venue Management bindings (Principal, HOD, Admin)
    const addVenueBtn = root.querySelector('#btn-add-venue');
    if (addVenueBtn) addVenueBtn.addEventListener('click', () => modals.openVenueEditorModal(''));
    root.querySelectorAll('[data-edit-venue]').forEach((b) => b.addEventListener('click', () => modals.openVenueEditorModal(b.dataset.editVenue)));
    root.querySelectorAll('[data-edit-ws-sched]').forEach((b) => b.addEventListener('click', () => modals.openWorkshopScheduleModal(b.dataset.editWsSched)));
    root.querySelectorAll('[data-manage-meeting]').forEach((b) => b.addEventListener('click', () => modals.openMeetingManagerModal(b.dataset.manageMeeting)));
    root.querySelectorAll('[data-cal-venue]').forEach((b) => b.addEventListener('click', () => modals.openCalendarModal(b.dataset.calVenue)));
    root.querySelectorAll('[data-del-venue]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.delVenue;
      const s = store.getState();
      const v = s.venues.find((x) => x.id === id);
      if (!v) return;
      const linked = s.workshops.filter((w) => w.venueId === id && w.status !== 'past');
      if (linked.length) {
        return toast(`Reassign ${linked.length} upcoming workshop(s) before deleting "${v.name}".`, 'warning');
      }
      confirmAction('Delete Campus Venue?', `Remove "${v.name}" from local demo venues?`, () => {
        s.venues = s.venues.filter((x) => x.id !== id);
        store.save();
        if (window.CSHub.events) window.CSHub.events.emit('venue:deleted', { id, name: v.name });
        toast('Venue removed locally.', 'info');
        rerender();
      }, 'Delete', true);
    }));

    const facResForm = root.querySelector('#fac-res-form');
    if (facResForm) {
      facResForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = root.querySelector('#fr-title').value.trim();
        const url = root.querySelector('#fr-url').value.trim();
        if (!title) return;
        store.getState().learningResources.unshift({
          id: uid('res'), title, type: root.querySelector('#fr-type').value, category: root.querySelector('#fr-cat').value,
          duration: 'Demo Entry', speaker: 'Faculty Studio (Demo)', youtubeUrl: url.includes('youtu') ? url : '', externalUrl: url && !url.includes('youtu') ? safeUrl(url) : '',
          thumbnail: 'assets/images/cs-innovation-lab.jpg', desc: 'Resource added locally in Faculty Demo Mode.'
        });
        store.save();
        toast('Resource added to Learning Hub locally.', 'success');
        facResForm.reset();
      });
    }

    const facProfForm = root.querySelector('#fac-profile-form');
    if (facProfForm) {
      facProfForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const f = store.getState().facultyProfiles.find((x) => x.id === store.getState().session.facultyId);
        if (!f) return;
        f.name = root.querySelector('#fp-name').value.trim() || f.name;
        f.designation = root.querySelector('#fp-desig').value.trim() || f.designation;
        f.teachingInterests = root.querySelector('#fp-int').value.trim();
        f.expertise = root.querySelector('#fp-exp').value.trim();
        const li = root.querySelector('#fp-li').value.trim();
        if (li && !isValidLinkedInUrl(li)) return toast('Enter a valid LinkedIn URL or leave blank.', 'warning');
        f.linkedin = li ? safeUrl(li) : '';
        store.save();
        toast('Faculty profile updated locally.', 'success');
        rerender();
      });
    }

    // Student forms & passport actions
    const stuAddProj = root.querySelector('#stu-add-proj');
    if (stuAddProj) stuAddProj.addEventListener('click', () => modals.openProjectSubmitModal());
    const passPrint = root.querySelector('#passport-print');
    if (passPrint) passPrint.addEventListener('click', () => window.print());
    const passExport = root.querySelector('#passport-export');
    if (passExport) passExport.addEventListener('click', () => downloadJson('cs-skill-passport-demo.json', store.getState().studentProfile));
    const passCopy = root.querySelector('#passport-copy');
    if (passCopy) passCopy.addEventListener('click', () => {
      const p = store.getState().studentProfile;
      copyText(`${p.studentName} (${p.course}) — Innovation Passport (DEMO) | Career Goal: ${p.careerGoal} | Skills: ${p.skills.join(', ')}`, 'Innovation Passport summary copied.');
    });
    const stuProfForm = root.querySelector('#stu-profile-form');
    if (stuProfForm) {
      stuProfForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const p = store.getState().studentProfile;
        p.studentName = root.querySelector('#sp-name').value.trim() || p.studentName;
        p.course = root.querySelector('#sp-course').value;
        p.academicYear = root.querySelector('#sp-year').value.trim() || p.academicYear;
        p.careerGoal = root.querySelector('#sp-goal').value;
        p.skills = root.querySelector('#sp-skills').value.split(',').map((x) => x.trim()).filter(Boolean);
        p.interests = root.querySelector('#sp-int').value.split(',').map((x) => x.trim()).filter(Boolean);
        p.linkedin = safeUrl(root.querySelector('#sp-li').value);
        p.github = safeUrl(root.querySelector('#sp-gh').value);
        p.portfolio = safeUrl(root.querySelector('#sp-port').value);
        store.save();
        toast('Student profile saved locally.', 'success');
        rerender();
      });
    }

    // Guest Invitation creator + templates + responses
    const tplPick = root.querySelector('#inv-template-pick');
    if (tplPick) {
      tplPick.addEventListener('change', () => {
        const tpl = window.CSHub.DATA.constants.invitationTemplates.find((t) => t.id === tplPick.value);
        if (!tpl) return;
        const msg = tpl.body
          .replace('{guestName}', root.querySelector('#gi-name').value || 'Guest Expert')
          .replace('{organization}', root.querySelector('#gi-org').value || 'Your Organization')
          .replace('{topic}', root.querySelector('#gi-topic').value || 'Technical Workshop')
          .replace('{date}', root.querySelector('#gi-date').value || 'TBA')
          .replace('{duration}', root.querySelector('#gi-dur').value || '2 Hours')
          .replace('{mode}', root.querySelector('#gi-mode').value || 'Online')
          .replace('{provider}', root.querySelector('#gi-prov').value || 'Google Meet');
        root.querySelector('#gi-msg').value = msg;
      });
    }
    const giPrev = root.querySelector('#gi-preview-btn');
    if (giPrev) {
      giPrev.addEventListener('click', () => {
        modals.openGuestInvitePreview({
          guestName: root.querySelector('#gi-name').value || 'Guest Expert (Demo)',
          organization: root.querySelector('#gi-org').value || 'TBA',
          category: root.querySelector('#gi-cat').value,
          topic: root.querySelector('#gi-topic').value || 'Technical Session',
          date: root.querySelector('#gi-date').value || 'TBA',
          duration: root.querySelector('#gi-dur').value || '2 Hours',
          mode: root.querySelector('#gi-mode').value,
          provider: root.querySelector('#gi-prov').value,
          message: root.querySelector('#gi-msg').value || 'Sample invitation message preview.',
          status: 'Pending Response'
        });
      });
    }
    const giForm = root.querySelector('#guest-inv-form');
    if (giForm) {
      giForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const guestName = root.querySelector('#gi-name').value.trim();
        const topic = root.querySelector('#gi-topic').value.trim();
        if (!guestName || !topic) return toast('Enter guest name and session topic.', 'warning');
        store.getState().guestInvitations.unshift({
          id: uid('inv'), guestName, email: root.querySelector('#gi-email').value.trim() || 'placeholder@example.invalid',
          organization: root.querySelector('#gi-org').value.trim() || 'TBA', category: root.querySelector('#gi-cat').value,
          topic, date: root.querySelector('#gi-date').value, duration: root.querySelector('#gi-dur').value,
          mode: root.querySelector('#gi-mode').value, provider: root.querySelector('#gi-prov').value,
          message: root.querySelector('#gi-msg').value.trim() || 'Demo invitation message (no email sent).',
          status: 'Invited', presentationLink: '', feedbackAvgDemo: null
        });
        store.save();
        store.addNotification('Guest Invitation Created (Demo)', `${guestName} invited for "${topic}". No real email sent.`, 'guest');
        toast('Demo guest invitation saved (no email sent).', 'success');
        rerender();
      });
    }
    root.querySelectorAll('[data-preview-inv]').forEach((b) => {
      b.addEventListener('click', () => {
        const inv = store.getState().guestInvitations.find((x) => x.id === b.dataset.previewInv);
        if (inv) modals.openGuestInvitePreview(inv);
      });
    });
    root.querySelectorAll('[data-guest-inv-act]').forEach((b) => {
      b.addEventListener('click', () => {
        const [st, id] = b.dataset.guestInvAct.split('|');
        const inv = store.getState().guestInvitations.find((x) => x.id === id);
        if (inv) { inv.status = st; store.save(); toast(`Invitation marked "${st}" locally.`, 'success'); rerender(); }
      });
    });
    root.querySelectorAll('[data-pres-save]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.presSave;
        const inp = root.querySelector(`[data-pres-input="${id}"]`);
        const inv = store.getState().guestInvitations.find((x) => x.id === id);
        if (!inv || !inp) return;
        const val = inp.value.trim();
        if (val && !safeUrl(val)) return toast('Enter a valid https:// URL.', 'warning');
        inv.presentationLink = val ? safeUrl(val) : '';
        store.save();
        toast('Presentation link saved locally.', 'success');
      });
    });

    // Mentorship actions & Q&A labeled answers
    root.querySelectorAll('[data-mr-act]').forEach((b) => {
      b.addEventListener('click', () => {
        const [st, id] = b.dataset.mrAct.split('|');
        const mr = store.getState().mentorshipRequests.find((x) => x.id === id);
        if (mr) {
          mr.status = st;
          store.save();
          store.addNotification(`Mentorship Request ${st} (Demo)`, `"${mr.topic}" with ${mr.to} was marked ${st}.`, st === 'Accepted' ? 'guest' : 'info');
          if (window.CSHub.engine) {
            window.CSHub.engine.logActivity({ category: 'Mentorship', title: `Mentorship ${st}: ${mr.to}`, desc: mr.topic, route: 'community', subtab: 'mentors' });
            window.CSHub.engine.checkAchievementsAndScore(`Mentorship ${st}: ${mr.to}`);
          }
          if (window.CSHub.events) window.CSHub.events.emit('mentor:updated', { id: mr.id, status: st });
          toast(`Request marked ${st} (demo).`, 'success');
          rerender();
        }
      });
    });
    root.querySelectorAll('[data-fac-answer], [data-guest-answer]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.facAnswer || b.dataset.guestAnswer;
        const isFac = Boolean(b.dataset.facAnswer);
        const d = store.getState().discussions.find((x) => x.id === id);
        if (!d) return;
        openModal({
          title: isFac ? 'Post Faculty Answer' : 'Post Mentor Answer',
          subtitle: d.title,
          size: 'sm',
          bodyHtml: `<form id="role-ans-form"><textarea id="ra-txt" class="form-control mb-2" required placeholder="Write helpful guidance..."></textarea><label class="checkbox-row mb-3"><input id="ra-acc" type="checkbox"> Mark as Accepted Answer</label><button type="submit" class="btn btn-primary btn-sm w-full">Post Answer</button></form>`,
          onMount(body) {
            body.querySelector('#role-ans-form').addEventListener('submit', (e) => {
              e.preventDefault();
              const txt = body.querySelector('#ra-txt').value.trim();
              if (txt.length < 4) return;
              d.replies.push({ id: uid('rep'), author: getDisplayUser().name + ' (Demo)', badge: isFac ? 'Faculty Answer' : 'Mentor Answer', accepted: body.querySelector('#ra-acc').checked, text: txt });
              store.save();
              toast('Answer posted locally.', 'success');
              closeModal();
              rerender();
            });
          }
        });
      });
    });

    // Shared announcements creator
    const dashAnnForm = root.querySelector('#dash-ann-form');
    if (dashAnnForm) {
      dashAnnForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = root.querySelector('#da-title').value.trim();
        const body = root.querySelector('#da-body').value.trim();
        if (!title || !body) return;
        const btn = dashAnnForm.querySelector('[data-ann-author]');
        store.getState().announcements.unshift({
          id: uid('ann'), title, category: root.querySelector('#da-cat').value, date: new Date().toISOString().slice(0, 10),
          author: btn ? btn.dataset.annAuthor : 'Department (Demo)', pinned: root.querySelector('#da-pin').checked, body
        });
        store.save();
        toast('Announcement published locally.', 'success');
        rerender();
      });
    }

    // Guest / Alumni profile & opportunity forms
    const gpForm = root.querySelector('#guest-profile-form');
    if (gpForm) {
      gpForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const g = store.getState().guestProfile;
        g.name = root.querySelector('#gp-name').value.trim() || g.name;
        g.category = root.querySelector('#gp-cat').value;
        g.designation = root.querySelector('#gp-desig').value.trim();
        g.organization = root.querySelector('#gp-org').value.trim();
        g.linkedin = safeUrl(root.querySelector('#gp-li').value);
        g.website = safeUrl(root.querySelector('#gp-web').value);
        g.bio = root.querySelector('#gp-bio').value.trim();
        store.save(); toast('Guest profile saved locally.', 'success'); rerender();
      });
    }
    const apForm = root.querySelector('#alu-profile-form');
    if (apForm) {
      apForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const al = store.getState().alumniProfile;
        al.name = root.querySelector('#ap-name').value.trim() || al.name;
        al.role = root.querySelector('#ap-role').value.trim();
        al.organization = root.querySelector('#ap-org').value.trim();
        const li = root.querySelector('#ap-li').value.trim();
        if (li && !isValidLinkedInUrl(li)) return toast('Enter a valid https://linkedin.com/... URL.', 'warning');
        al.linkedin = li ? safeUrl(li) : '';
        al.journey = root.querySelector('#ap-jrn').value.trim();
        store.save(); toast('Alumni profile saved locally.', 'success'); rerender();
      });
    }
    const aoForm = root.querySelector('#alu-opp-form');
    if (aoForm) {
      aoForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = root.querySelector('#ao-title').value.trim();
        if (!title) return;
        store.getState().opportunities.unshift({
          id: uid('opp'), title, category: root.querySelector('#ao-cat').value, organizer: 'Alumni Referral (Demo)',
          eligibility: root.querySelector('#ao-elig').value.trim() || 'All CS Students', deadline: 'TBA', mode: 'Online / Hybrid', fee: 'Demo',
          officialUrl: safeUrl(root.querySelector('#ao-url').value), verification: 'Alumni Demo Submission — Verify Officially'
        });
        store.save(); toast('Opportunity added to radar locally.', 'success'); aoForm.reset();
      });
    }

    // Admin CMS actions
    root.querySelectorAll('[data-del-ws]').forEach((b) => b.addEventListener('click', () => {
      store.getState().workshops = store.getState().workshops.filter((w) => w.id !== b.dataset.delWs);
      store.save(); toast('Workshop removed locally.', 'info'); rerender();
    }));
    root.querySelectorAll('[data-del-proj]').forEach((b) => b.addEventListener('click', () => {
      store.getState().projects = store.getState().projects.filter((p) => p.id !== b.dataset.delProj);
      store.save(); toast('Project removed locally.', 'info'); rerender();
    }));
    root.querySelectorAll('[data-feat-proj]').forEach((b) => b.addEventListener('click', () => {
      const p = store.getState().projects.find((x) => x.id === b.dataset.featProj);
      if (p) { p.featured = !p.featured; store.save(); rerender(); }
    }));
    root.querySelectorAll('[data-del-ann]').forEach((b) => b.addEventListener('click', () => {
      store.getState().announcements = store.getState().announcements.filter((a) => a.id !== b.dataset.delAnn);
      store.save(); rerender();
    }));
    root.querySelectorAll('[data-del-res]').forEach((b) => b.addEventListener('click', () => {
      store.getState().learningResources = store.getState().learningResources.filter((r) => r.id !== b.dataset.delRes);
      store.save(); rerender();
    }));
    root.querySelectorAll('[data-del-qa]').forEach((b) => b.addEventListener('click', () => {
      store.getState().discussions = store.getState().discussions.filter((d) => d.id !== b.dataset.delQa);
      store.save(); rerender();
    }));
    const catForm = root.querySelector('#admin-cat-form');
    if (catForm) {
      catForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const val = root.querySelector('#ac-input').value.trim();
        if (val && !store.getState().categories.includes(val)) { store.getState().categories.push(val); store.save(); rerender(); }
      });
    }
    root.querySelectorAll('[data-rm-cat]').forEach((b) => b.addEventListener('click', () => {
      store.getState().categories = store.getState().categories.filter((c) => c !== b.dataset.rmCat);
      store.save(); rerender();
    }));
    const expBtn = root.querySelector('#btn-export-report') || root.querySelector('#admin-export-json');
    if (expBtn) expBtn.addEventListener('click', () => downloadJson('cs-workshop-hub-demo-export.json', store.getState()));

    // Faculty Demo Attendance editable counts
    root.querySelectorAll('[data-att-input]').forEach((inp) => {
      inp.addEventListener('change', (e) => {
        const wsId = inp.dataset.attInput;
        const val = Math.max(0, Number(e.target.value || 0));
        store.getState().attendanceDemo = store.getState().attendanceDemo || {};
        store.getState().attendanceDemo[wsId] = val;
        store.save();
        toast('Demo attendance updated locally.', 'info');
        rerender();
      });
    });

    // Delegate Reminder filter & create button inside Dashboard Reminder sections
    if (window.CSHub.calendar) {
      root.querySelectorAll('[data-rem-filter]').forEach((b) => {
        b.addEventListener('click', () => { window.CSHub.calendar.ui.reminderFilter = b.dataset.remFilter; rerender(); });
      });
      const nRem = root.querySelector('#btn-new-reminder') || root.querySelector('#btn-empty-new-rem');
      if (nRem) nRem.addEventListener('click', () => window.CSHub.calendar.openReminderModal(''));
    }

    if (NETWORK_SECTIONS.includes(ui.activeSection) && window.CSHub.network) {
      window.CSHub.network.bind(root, rerender, {
        onSwitchTab(next) { ui.activeSection = next; rerender(); }
      });
    }

    if (INST_SECTIONS.includes(ui.activeSection) && window.CSHub.institutional) {
      window.CSHub.institutional.bind(root, rerender, {
        onSwitchTab(next) { ui.activeSection = next; rerender(); }
      });
    }
  }

  window.CSHub.dashboards = { ui, renderLogin, renderDashboard, bind };
})();
