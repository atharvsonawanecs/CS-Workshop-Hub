/* ==========================================================================
   CS WORKSHOP HUB — GLOBAL SEARCH & COMMAND PALETTE (⌘K / Ctrl+K)
   Searches Workshops, Projects, Mentors, Events, Learning Resources,
   Opportunities, Challenges, Campus Venues & Announcements.
   Full keyboard navigation (ArrowUp/ArrowDown/Enter/Escape).
   ========================================================================== */

window.CSHub = window.CSHub || {};

(function () {
  'use strict';

  const { esc } = window.CSHub.utils;
  const { icon } = window.CSHub.icons;
  const store = window.CSHub.store;

  let isOpen = false;
  let query = '';
  let activeIdx = 0;
  let currentItems = [];

  function getQuickActions() {
    return [
      { id: 'act-ai', group: 'Quick Actions', icon: 'sparkles', title: 'Open AI Workshop Finder', sub: 'Natural-language rule-based recommender', run: () => window.CSHub.app.navigate('ai-finder') },
      { id: 'act-cal', group: 'Quick Actions', icon: 'calendar', title: 'View Workshop Calendar', sub: 'Monthly, Weekly, Upcoming & Previous views', run: () => window.CSHub.app.navigate('calendar') },
      { id: 'act-rem', group: 'Quick Actions', icon: 'bell', title: 'Open Smart Reminder Center', sub: 'Manage in-app localStorage reminders', run: () => window.CSHub.app.navigate('reminders') },
      { id: 'act-arena', group: 'Quick Actions', icon: 'zap', title: 'Innovation Challenge Arena', sub: 'Explore problem statements & submit demo ideas', run: () => window.CSHub.app.navigate('innovation', { tab: 'arena' }) },
      { id: 'act-lb', group: 'Quick Actions', icon: 'award', title: 'Innovation Leaderboard (Demo)', sub: 'Top demo innovators & category rankings', run: () => window.CSHub.app.navigate('innovation', { tab: 'leaderboard' }) },
      { id: 'act-qr', group: 'Quick Actions', icon: 'shieldCheck', title: 'Workshop QR Check-in Demo', sub: 'Simulated check-in & attendance log', run: () => window.CSHub.app.navigate('innovation', { tab: 'qr' }) },
      { id: 'act-tl', group: 'Quick Actions', icon: 'clock', title: 'Campus Activity Timeline', sub: 'Centralized department feed', run: () => window.CSHub.app.navigate('innovation', { tab: 'timeline' }) },
      { id: 'act-ment', group: 'Quick Actions', icon: 'userCheck', title: 'Find a Mentor & Office Hours', sub: 'Faculty, alumni & industry demo slots', run: () => window.CSHub.app.navigate('community', { tab: 'mentors' }) },
      { id: 'act-dir', group: 'Quick Actions', icon: 'users', title: 'Student Networking Directory', sub: 'Search profiles by class, department & skills', run: () => window.CSHub.app.navigate('network', { tab: 'directory' }) },
      { id: 'act-teams', group: 'Quick Actions', icon: 'gitBranch', title: 'Cross-Dept Project Teams', sub: 'CS, Mathematics & Electronics collaboration', run: () => window.CSHub.app.navigate('network', { tab: 'teams' }) },
      { id: 'act-ea', group: 'Quick Actions', icon: 'barChart', title: 'Enrollment Analytics Dashboard', sub: 'Live local stats, filters, CSV & print report', run: () => window.CSHub.app.navigate('network', { tab: 'enrollment-analytics' }) },
      { id: 'act-gap', group: 'Quick Actions', icon: 'target', title: 'Career Skill Gap Analyzer', sub: 'Rule-based roadmap comparison & suggestions', run: () => window.CSHub.app.navigate('network', { tab: 'skill-gap' }) },
      { id: 'act-wal', group: 'Quick Actions', icon: 'badgeCheck', title: 'Digital Achievement Wallet', sub: 'Demo certificates, badges & export summary', run: () => window.CSHub.app.navigate('network', { tab: 'wallet' }) },
      { id: 'act-map', group: 'Quick Actions', icon: 'gitBranch', title: 'Faculty–Student Mapping System', sub: 'HOD mentor assignments, conflicts & history', run: () => { store.getState().session.role = 'hod'; store.save(); window.CSHub.dashboards.ui.activeSection = 'mapping'; window.CSHub.app.navigate('dashboard'); } },
      { id: 'act-sup', group: 'Quick Actions', icon: 'rocket', title: 'Project Supervision (10-Stage)', sub: 'Track proposals, milestones, tasks & reviews', run: () => { if (!store.getState().session.role) { store.getState().session.role = 'principal'; store.save(); } window.CSHub.dashboards.ui.activeSection = 'supervision'; window.CSHub.app.navigate('dashboard'); } },
      { id: 'act-wl', group: 'Quick Actions', icon: 'users', title: 'Faculty Workload Analytics', sub: 'Configurable criteria & dept. load comparison', run: () => { store.getState().session.role = 'principal'; store.save(); window.CSHub.dashboards.ui.activeSection = 'workload'; window.CSHub.app.navigate('dashboard'); } },
      { id: 'act-apr', group: 'Quick Actions', icon: 'checkCircle', title: 'Centralized Approval Center', sub: 'Proposals, workshops, guests & changes', run: () => { store.getState().session.role = 'principal'; store.save(); window.CSHub.dashboards.ui.activeSection = 'approval-center'; window.CSHub.app.navigate('dashboard'); } },
      { id: 'act-rep', group: 'Quick Actions', icon: 'download', title: 'Institutional Reports & CSV', sub: 'Principal, HOD & Faculty printable exports', run: () => { if (!['principal', 'hod', 'faculty'].includes(store.getState().session.role)) { store.getState().session.role = 'principal'; store.save(); } window.CSHub.dashboards.ui.activeSection = 'inst-reports'; window.CSHub.app.navigate('dashboard'); } },
      { id: 'act-pass', group: 'Quick Actions', icon: 'graduationCap', title: 'Open Student Skill Passport', sub: 'Technical & soft skills, badges & export', run: () => { store.getState().session.role = 'student'; store.save(); window.CSHub.dashboards.ui.activeSection = 'passport'; window.CSHub.app.navigate('dashboard'); } },
      { id: 'act-not', group: 'Quick Actions', icon: 'bell', title: 'Open Notification Center', sub: 'Unread alerts & history', run: () => window.CSHub.modals.openNotificationsDrawer() },
      { id: 'act-log', group: 'Quick Actions', icon: 'logIn', title: 'Switch Demo Role Login', sub: 'Principal, HOD, Faculty, Student, Guest, Alumni, Admin', run: () => window.CSHub.app.navigate('login') }
    ];
  }

  function buildSearchResults(qRaw) {
    const q = String(qRaw || '').trim().toLowerCase();
    if (!q) return getQuickActions();

    const s = store.getState();
    const res = [];

    const match = (...fields) => fields.join(' ').toLowerCase().includes(q);

    getQuickActions().forEach((a) => { if (match(a.title, a.sub)) res.push(a); });

    const canSeeAllWs = ['principal', 'hod', 'faculty', 'admin'].includes(s.session.role);
    const searchableWorkshops = canSeeAllWs ? s.workshops : (window.CSHub.engine ? window.CSHub.engine.getPublishedWorkshops(true) : s.workshops.filter((w) => w.approvalStatus === 'Published'));
    searchableWorkshops.forEach((w) => {
      if (match(w.title, w.domain || '', w.category, w.location, w.mode, (w.skills || []).join(' '))) {
        res.push({ id: 'ws-' + w.id, group: 'Workshops', icon: 'layers', title: w.title, sub: `${w.domain || 'CS'} • ${w.category} • ${w.mode}`, run: () => window.CSHub.modals.openWorkshopDetail(w.id) });
      }
    });

    s.projects.forEach((p) => {
      if (match(p.title, p.domain || '', p.category, p.shortDesc, (p.stack || []).join(' '))) {
        res.push({ id: 'pr-' + p.id, group: 'Projects & Ideas', icon: 'rocket', title: p.title, sub: `${p.domain || 'CS'} • ${p.isSampleIdea ? 'Sample Idea' : p.status}`, run: () => window.CSHub.modals.openProjectDetail(p.id) });
      }
    });

    (s.officeHourSlots || []).forEach((m) => {
      if (match(m.mentorName, m.group, m.expertise)) {
        res.push({ id: 'mn-' + m.id, group: 'Mentors', icon: 'userCheck', title: m.mentorName, sub: `${m.group} • ${m.availability}`, run: () => window.CSHub.app.navigate('community', { tab: 'mentors' }) });
      }
    });

    (s.calendarEvents || []).forEach((e) => {
      if (match(e.title, e.eventType, e.organizer, e.description)) {
        res.push({ id: 'ev-' + e.id, group: 'Events', icon: 'calendar', title: e.title, sub: `${e.date} • ${e.time}`, run: () => window.CSHub.calendar && window.CSHub.calendar.openEventDetailModal(e.id) });
      }
    });

    (s.challenges || []).forEach((c) => {
      if (match(c.title, c.category, c.problem)) {
        res.push({ id: 'ch-' + c.id, group: 'Challenges', icon: 'zap', title: c.title, sub: `${c.category} • ${c.status}`, run: () => window.CSHub.app.navigate('innovation', { tab: 'arena' }) });
      }
    });

    (s.venues || []).forEach((v) => {
      if (match(v.name, v.type, v.location)) {
        res.push({ id: 'vn-' + v.id, group: 'Campus Venues', icon: 'building', title: v.name, sub: `${v.type} • ${v.availability}`, run: () => window.CSHub.app.navigate('workshops', { tab: 'venues' }) });
      }
    });

    s.learningResources.forEach((r) => {
      if (match(r.title, r.domain || '', r.type, r.category, r.desc)) {
        res.push({ id: 'lr-' + r.id, group: 'Learning Resources', icon: 'bookOpen', title: r.title, sub: `${r.domain || 'CS'} • ${r.type} • ${r.category}`, run: () => window.CSHub.modals.openResourceModal(r.id) });
      }
    });

    s.opportunities.forEach((o) => {
      if (match(o.title, o.category, o.organizer)) {
        res.push({ id: 'op-' + o.id, group: 'Opportunities', icon: 'compass', title: o.title, sub: `${o.category} • ${o.verification}`, run: () => window.CSHub.app.navigate('community', { tab: 'opportunities' }) });
      }
    });

    s.announcements.forEach((a) => {
      if (match(a.title, a.category, a.body)) {
        res.push({ id: 'an-' + a.id, group: 'Announcements', icon: 'megaphone', title: a.title, sub: `${a.category} • ${a.date}`, run: () => window.CSHub.app.navigate('announcements') });
      }
    });

    return res.slice(0, 24);
  }

  function ensureHost() {
    let host = document.getElementById('cmd-backdrop');
    if (host) return host;
    host = document.createElement('div');
    host.id = 'cmd-backdrop';
    host.className = 'cmd-backdrop';
    host.setAttribute('aria-hidden', 'true');
    host.setAttribute('role', 'dialog');
    host.setAttribute('aria-modal', 'true');
    host.setAttribute('aria-label', 'Global Search and Command Palette');
    host.innerHTML = `
      <div class="cmd-dialog">
        <div class="cmd-search-bar">
          ${icon('search', 18)}
          <input id="cmd-input" type="search" placeholder="Search workshops, projects, mentors, events, venues, or jump anywhere..." autocomplete="off" aria-label="Global search query">
          <span class="cmd-kbd">ESC</span>
        </div>
        <div id="cmd-results" class="cmd-results" role="listbox"></div>
        <div class="cmd-footer">
          <span>Use <strong>↑ ↓</strong> to navigate • <strong>Enter</strong> to open</span>
          <span>CS Workshop Hub Command Palette</span>
        </div>
      </div>
    `;
    document.body.appendChild(host);

    host.addEventListener('click', (e) => {
      if (e.target === host) close();
    });

    const input = host.querySelector('#cmd-input');
    input.addEventListener('input', (e) => {
      query = e.target.value;
      activeIdx = 0;
      renderResults();
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        activeIdx = Math.min(Math.max(0, currentItems.length - 1), activeIdx + 1);
        renderResults();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        activeIdx = Math.max(0, activeIdx - 1);
        renderResults();
      } else if (e.key === 'Enter' && currentItems[activeIdx]) {
        e.preventDefault();
        const item = currentItems[activeIdx];
        close();
        item.run();
      }
    });
    return host;
  }

  function renderResults() {
    const host = ensureHost();
    const listEl = host.querySelector('#cmd-results');
    currentItems = buildSearchResults(query);
    if (!currentItems.length) {
      listEl.innerHTML = `<div class="empty-state" style="border:none;padding:2rem 1rem;">${icon('search', 24)}<h3>No matches for "${esc(query)}"</h3><p class="text-xs">Try searching "AI", "Python", "Sai Baba Hall", "Mentor", or "Calendar".</p></div>`;
      return;
    }

    let lastGroup = '';
    const html = currentItems.map((it, i) => {
      const grpHeader = it.group !== lastGroup ? `<div class="cmd-group-label">${esc(it.group)}</div>` : '';
      lastGroup = it.group;
      return `${grpHeader}
        <button type="button" class="cmd-item ${i === activeIdx ? 'is-active' : ''}" data-cmd-idx="${i}" role="option" aria-selected="${i === activeIdx ? 'true' : 'false'}">
          <div class="cmd-item-left">
            <span style="color:var(--royal-blue);flex-shrink:0;">${icon(it.icon, 16)}</span>
            <div style="min-width:0;">
              <div class="cmd-item-title">${esc(it.title)}</div>
              <div class="cmd-item-sub">${esc(it.sub)}</div>
            </div>
          </div>
          ${icon('arrowRight', 13)}
        </button>
      `;
    }).join('');

    listEl.innerHTML = html;
    listEl.querySelectorAll('[data-cmd-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = currentItems[Number(btn.dataset.cmdIdx)];
        if (item) { close(); item.run(); }
      });
    });
  }

  let lastFocusedBeforeCmd = null;

  function open() {
    const host = ensureHost();
    lastFocusedBeforeCmd = document.activeElement;
    isOpen = true;
    query = '';
    activeIdx = 0;
    const inp = host.querySelector('#cmd-input');
    inp.value = '';
    renderResults();
    void host.offsetWidth;
    host.classList.add('is-open');
    host.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setTimeout(() => inp.focus(), 20);
  }

  function close() {
    const host = document.getElementById('cmd-backdrop');
    if (!host) return;
    isOpen = false;
    host.classList.remove('is-open');
    host.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocusedBeforeCmd && typeof lastFocusedBeforeCmd.focus === 'function') {
      try { lastFocusedBeforeCmd.focus(); } catch { /* ignore */ }
      lastFocusedBeforeCmd = null;
    }
  }

  // Global Cmd+K / Ctrl+K shortcut
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (isOpen) close();
      else open();
    } else if (e.key === 'Escape' && isOpen) {
      close();
    }
  });

  window.CSHub.command = { open, close, buildSearchResults };
})();
