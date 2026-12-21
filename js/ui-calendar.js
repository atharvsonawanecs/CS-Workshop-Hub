/* ==========================================================================
   CS WORKSHOP HUB — WORKSHOP CALENDAR & SMART REMINDER SYSTEM
   Monthly, Weekly, Upcoming List, Previous Events + Reminder Center
   + Calendar Event CRUD (Demo Role Gated) + Unified Venue Conflict Engine
   NOTE: In-app localStorage demo notifications only. No real push/email/SMS.
   ========================================================================== */

window.CSHub = window.CSHub || {};

(function () {
  'use strict';

  const { esc, uid, statusBadgeClass, toast, openModal, closeModal, confirmAction } = window.CSHub.utils;
  const { icon } = window.CSHub.icons;
  const store = window.CSHub.store;

  const EVENT_CATEGORIES = ['Workshop', 'Seminar', 'Guest Lecture', 'Hackathon', 'Bootcamp', 'College Event'];
  const REMINDER_TIMINGS = ['1 day before', '1 hour before', '15 minutes before', '12 hours before', 'Custom'];

  const ui = {
    view: 'month', // month | timeline | week | upcoming | previous | reminders
    year: 2027,
    month: 0, // 0 = Jan 2027 (where demo schedule clusters)
    weekStart: '2027-01-17', // Sunday of Jan 18 Technofest week
    selectedDate: '2027-01-18',
    filterDomain: 'All',
    filterCat: 'All',
    filterVenue: 'all',
    filterMode: 'all',
    filterStatus: 'all',
    reminderFilter: 'all' // all | Active | Completed | Cancelled
  };

  let countdownInterval = null;

  function isAuthorizedManager() {
    const role = store.getState().session.role;
    return ['principal', 'hod', 'faculty', 'admin'].includes(role);
  }

  function catClass(eventType, cancelled = false) {
    if (cancelled) return 'ev-cat-cancelled';
    const t = String(eventType || '').toLowerCase();
    if (t.includes('seminar')) return 'ev-cat-seminar';
    if (t.includes('guest')) return 'ev-cat-guest';
    if (t.includes('hackathon')) return 'ev-cat-hackathon';
    if (t.includes('bootcamp')) return 'ev-cat-bootcamp';
    if (t.includes('college')) return 'ev-cat-college';
    return 'ev-cat-workshop';
  }

  function inferWorkshopType(ws) {
    const c = String(ws.category || '').toLowerCase();
    if (c.includes('seminar')) return 'Seminar';
    if (c.includes('hackathon')) return 'Hackathon';
    if (c.includes('bootcamp')) return 'Bootcamp';
    return 'Workshop';
  }

  function parseStartEnd(timeStr) {
    if (!timeStr || typeof timeStr !== 'string') return { startTime: 'TBA', endTime: 'TBA' };
    const parts = timeStr.split(/\s*[–—-]\s*/).map((p) => p.trim()).filter(Boolean);
    if (parts.length === 2) return { startTime: parts[0], endTime: parts[1] };
    return { startTime: timeStr, endTime: '' };
  }

  function toIsoDate(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function parseIsoDate(str) {
    if (!str) return null;
    const m = String(str).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }

  function dateParts(dateStr) {
    const d = parseIsoDate(dateStr);
    if (!d) return { month: 'TBA', day: '—', year: '' };
    return {
      month: d.toLocaleDateString('en-IN', { month: 'short' }),
      day: String(d.getDate()).padStart(2, '0'),
      year: String(d.getFullYear())
    };
  }

  function eventStartDateObj(ev) {
    const d = parseIsoDate(ev.date);
    if (!d) return null;
    const V = window.CSHub.venues;
    const mins = V && ev.startTime ? V.parseTimeMinutes(ev.startTime) : null;
    if (mins !== null) d.setHours(Math.floor(mins / 60), mins % 60, 0, 0);
    else d.setHours(10, 0, 0, 0);
    return d;
  }

  function getCountdownText(ev) {
    if (!ev) return '';
    if (ev.cancelled) return 'Cancelled';
    if (ev.status === 'Completed' || ev.status === 'Past') return 'Completed';
    const target = eventStartDateObj(ev);
    if (!target) return 'Dates TBA';
    const diffMs = target.getTime() - Date.now();
    if (diffMs <= 0) return 'Live / Past (Demo)';
    const mins = Math.floor(diffMs / 60000);
    const days = Math.floor(mins / (60 * 24));
    const hrs = Math.floor((mins % (60 * 24)) / 60);
    if (days > 0) return `In ${days}d ${hrs}h`;
    if (hrs > 0) return `In ${hrs}h ${mins % 60}m`;
    return `Starts in ${Math.max(1, mins)}m`;
  }

  function formatLiveCountdownParts(ev) {
    if (!ev || ev.cancelled || ev.isPast || !ev.date) return null;
    const target = eventStartDateObj(ev);
    if (!target) return null;
    const diffMs = target.getTime() - Date.now();
    if (diffMs <= 0) return null;
    const totalSec = Math.floor(diffMs / 1000);
    const days = Math.floor(totalSec / 86400);
    const hrs = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const p2 = (n) => String(n).padStart(2, '0');
    return { days: p2(days), hours: p2(hrs), minutes: p2(mins) };
  }

  function inferEventDomain(w) {
    if (w.domain) return w.domain;
    const c = `${w.category || ''} ${w.title || ''}`.toLowerCase();
    if (/math|matrix|linear algebra|calculus|statistics|geometry|numerical/.test(c)) return 'Mathematics';
    if (/electronic|logic|arduino|iot|sensor|embedded|signal|analog/.test(c)) return 'Electronics';
    return 'Computer Science';
  }

  function getAllEvents() {
    const s = store.getState();
    const V = window.CSHub.venues;
    const out = [];

    // 1. Workshops
    (s.workshops || []).forEach((w) => {
      const se = parseStartEnd(w.time);
      const vObj = V ? V.findVenue(s.venues, w.venueId) : null;
      const isPast = w.status === 'past';
      const isCancelled = w.approvalStatus === 'Cancelled' || w.cancelled === true;
      const dom = inferEventDomain(w);
      out.push({
        id: w.id,
        source: 'workshop',
        sourceId: w.id,
        domain: dom,
        title: w.title,
        eventType: inferWorkshopType(w),
        category: w.category,
        date: w.date || '',
        startTime: se.startTime,
        endTime: se.endTime,
        time: w.time || 'TBA',
        mode: w.mode || 'Offline',
        platform: w.platform || (w.mode === 'Offline' ? 'On Campus' : 'Google Meet'),
        meetingStatus: isCancelled ? 'Cancelled' : (w.meetingStatus || (isPast ? 'Completed' : 'Scheduled')),
        venueId: w.venueId || '',
        venueName: vObj ? vObj.name : (w.mode === 'Online' ? `Online (${w.platform || 'Virtual'})` : (w.location || 'Venue TBA')),
        organizer: w.organizer || 'Department of Computer Science',
        deadline: w.deadline || 'TBA',
        description: w.shortDesc || w.fullDesc || '',
        status: isCancelled ? 'Cancelled' : (isPast ? 'Completed' : (w.approvalStatus === 'Published' ? 'Upcoming' : w.approvalStatus)),
        isPast,
        cancelled: isCancelled,
        assignedFacultyId: w.assignedFacultyId || ''
      });
    });

    // 2. Guest Lectures / Invitations
    (s.guestInvitations || []).forEach((g) => {
      const isPast = g.status === 'Completed';
      const isCancelled = g.status === 'Declined' || g.status === 'Cancelled';
      out.push({
        id: `guest-${g.id}`,
        source: 'guest',
        sourceId: g.id,
        title: `Guest Lecture: ${g.topic}`,
        eventType: 'Guest Lecture',
        category: g.category || 'Guest Lecture',
        date: g.date || '',
        startTime: '11:00 AM',
        endTime: '01:00 PM',
        time: `11:00 AM – 01:00 PM (${g.duration || '2 Hours'})`,
        mode: g.mode || 'Online',
        venueId: g.venueId || '',
        venueName: g.venueId && V && V.findVenue(s.venues, g.venueId)
          ? V.findVenue(s.venues, g.venueId).name
          : (g.mode === 'Online' ? `Online (${g.provider || 'Virtual'})` : 'Campus Venue (TBA)'),
        organizer: `${g.guestName || 'Guest Expert'} • ${g.organization || 'TBA'}`,
        deadline: 'Invitation Workflow (Demo)',
        description: g.message || 'Demo guest session invitation.',
        status: isCancelled ? 'Cancelled' : (isPast ? 'Completed' : g.status),
        isPast,
        cancelled: isCancelled
      });
    });

    // 3. Custom Calendar & College Events
    (s.calendarEvents || []).forEach((ev) => {
      const vObj = V ? V.findVenue(s.venues, ev.venueId) : null;
      const isCancelled = Boolean(ev.cancelled) || ev.status === 'Cancelled';
      const isPast = ev.status === 'Completed' || ev.status === 'Past';
      out.push({
        id: ev.id,
        source: 'custom',
        sourceId: ev.id,
        title: ev.title,
        eventType: ev.eventType || 'College Event',
        category: ev.category || ev.eventType || 'College Event',
        date: ev.date || '',
        startTime: ev.startTime || 'TBA',
        endTime: ev.endTime || '',
        time: ev.time || (ev.endTime ? `${ev.startTime} – ${ev.endTime}` : (ev.startTime || 'TBA')),
        mode: ev.mode || 'Offline',
        venueId: ev.venueId || '',
        venueName: vObj ? vObj.name : (ev.mode === 'Online' ? 'Online' : 'Campus Venue (TBA)'),
        organizer: ev.organizer || 'Department of Computer Science',
        deadline: ev.deadline || 'TBA',
        description: ev.description || '',
        status: isCancelled ? 'Cancelled' : (isPast ? 'Completed' : (ev.status || 'Upcoming')),
        isPast,
        cancelled: isCancelled
      });
    });

    return out.sort((a, b) => {
      const cmp = String(a.date || '9999').localeCompare(String(b.date || '9999'));
      if (cmp !== 0) return cmp;
      const V2 = window.CSHub.venues;
      const ta = V2 ? (V2.parseTimeMinutes(a.startTime) ?? 9999) : 9999;
      const tb = V2 ? (V2.parseTimeMinutes(b.startTime) ?? 9999) : 9999;
      return ta - tb;
    });
  }

  function findAllEventConflicts(events) {
    const V = window.CSHub.venues;
    if (!V) return [];
    const active = events.filter((e) => e.venueId && e.date && !e.isPast && !e.cancelled);
    const pairs = [];
    for (let i = 0; i < active.length; i++) {
      for (let j = i + 1; j < active.length; j++) {
        const a = active[i];
        const b = active[j];
        if (a.venueId !== b.venueId || a.date !== b.date) continue;
        const ra = V.parseTimeRange(`${a.startTime} – ${a.endTime}`);
        const rb = V.parseTimeRange(`${b.startTime} – ${b.endTime}`);
        if (!ra || !rb || V.rangesOverlap(ra, rb)) {
          pairs.push({ venueId: a.venueId, venueName: a.venueName, date: a.date, first: a, second: b });
        }
      }
    }
    return pairs;
  }

  function conflictedEventIds(conflicts) {
    const ids = new Set();
    conflicts.forEach((c) => { ids.add(c.first.id); ids.add(c.second.id); });
    return ids;
  }

  function filterEvents(events) {
    return events.filter((e) => {
      if (ui.filterDomain !== 'All' && (e.domain || 'Computer Science') !== ui.filterDomain) return false;
      if (ui.filterCat !== 'All' && e.eventType !== ui.filterCat) return false;
      if (ui.filterVenue === 'online' && e.venueId) return false;
      if (ui.filterVenue !== 'all' && ui.filterVenue !== 'online' && e.venueId !== ui.filterVenue) return false;
      if (ui.filterMode !== 'all' && e.mode !== ui.filterMode) return false;
      if (ui.filterStatus === 'Upcoming' && (e.isPast || e.cancelled)) return false;
      if (ui.filterStatus === 'Completed' && !e.isPast) return false;
      if (ui.filterStatus === 'Cancelled' && !e.cancelled) return false;
      return true;
    });
  }

  function hasActiveReminder(eventId) {
    return store.getState().reminders.some((r) => r.eventId === eventId && r.status === 'Active');
  }

  /* ------------------------------------------------------------------------
     Modals: Event Detail, Create/Edit Event, Set/Edit Reminder
     ------------------------------------------------------------------------ */
  function openEventDetailModal(eventId) {
    const all = getAllEvents();
    const ev = all.find((x) => x.id === eventId);
    if (!ev) return;
    const s = store.getState();
    const V = window.CSHub.venues;
    const vObj = V ? V.findVenue(s.venues, ev.venueId) : null;
    const conflicts = findAllEventConflicts(all).filter((c) => c.first.id === ev.id || c.second.id === ev.id);
    const remActive = hasActiveReminder(ev.id);
    const canManage = isAuthorizedManager();

    openModal({
      title: ev.title,
      subtitle: `${ev.eventType} • ${ev.mode} • ${ev.organizer}`,
      size: 'lg',
      bodyHtml: `
        <div class="flex-row mb-3">
          <span class="badge ${ev.cancelled ? 'badge-danger' : 'badge-sky'}"><span class="ev-dot ${catClass(ev.eventType, ev.cancelled)}" style="margin-right:2px;"></span>${esc(ev.eventType)}</span>
          <span class="badge ${statusBadgeClass(ev.status)}">${esc(ev.status)}</span>
          <span class="badge badge-gray">${esc(ev.mode)}</span>
          ${!ev.isPast && !ev.cancelled ? `<span class="badge badge-navy">${esc(getCountdownText(ev))}</span>` : ''}
          <span class="badge badge-demo">Demo Schedule</span>
        </div>

        <p class="text-sm text-muted mb-3">${esc(ev.description || 'Details will be updated once officially published.')}</p>

        <div class="card card-flat mb-3" style="padding:1rem;">
          <div class="grid-3" style="gap:0.75rem;font-size:0.83rem;">
            <div><strong class="text-xs text-muted" style="display:block;text-transform:uppercase;">Date</strong>${esc(ev.date || 'TBA')}</div>
            <div><strong class="text-xs text-muted" style="display:block;text-transform:uppercase;">Time</strong>${esc(ev.startTime)}${ev.endTime ? ` – ${esc(ev.endTime)}` : ''}</div>
            <div><strong class="text-xs text-muted" style="display:block;text-transform:uppercase;">Registration Deadline</strong>${esc(ev.deadline)}</div>
            <div style="grid-column:1 / -1;"><strong class="text-xs text-muted" style="display:block;text-transform:uppercase;">Organizer</strong>${esc(ev.organizer)}</div>
          </div>
        </div>

        <div class="card mb-3" style="padding:1rem;border-left:4px solid var(--deep-navy);">
          <div class="flex-between mb-1">
            <h3 style="font-size:0.94rem;">${icon('building', 15)} Venue & Availability (Demo)</h3>
            <span class="badge badge-demo">Unconfirmed Demo Data</span>
          </div>
          ${vObj ? `
            <div class="grid-2 text-xs" style="gap:0.45rem 1rem;">
              <div><strong>Venue:</strong> ${esc(vObj.name)}</div>
              <div><strong>Type:</strong> ${esc(vObj.type)}</div>
              <div><strong>Location:</strong> ${esc(vObj.location)}</div>
              <div><strong>Capacity:</strong> ${esc(V.formatCapacity(vObj.capacity))}</div>
              <div style="grid-column:1 / -1;"><strong>Availability:</strong> <span class="badge badge-amber">${esc(vObj.availability)}</span></div>
            </div>
          ` : `<p class="text-sm text-muted">${esc(ev.venueName)}</p>`}
          ${conflicts.length ? `
            <div class="notice-banner notice-banner--danger mt-2">
              ${icon('alertTriangle', 17)}
              <div><strong>Demo Venue Conflict:</strong> Overlaps with ${conflicts.map((c) => {
                const other = c.first.id === ev.id ? c.second : c.first;
                return `<strong>${esc(other.title)}</strong> (${esc(other.time)})`;
              }).join(', ')} at ${esc(ev.venueName)}.</div>
            </div>
          ` : ''}
        </div>

        <div class="flex-row" style="justify-content:space-between;">
          <div class="flex-row">
            ${!ev.isPast && !ev.cancelled ? `<button type="button" class="btn ${remActive ? 'btn-soft' : 'btn-primary'} btn-sm" id="evd-set-rem">${icon('bell', 14)} ${remActive ? 'Reminder Set — Manage' : 'Set Reminder'}</button>` : ''}
            ${ev.source === 'workshop' ? `<button type="button" class="btn btn-outline btn-sm" id="evd-open-ws">${icon('layers', 14)} Full Workshop Details</button>` : ''}
          </div>
          ${canManage ? `
            <div class="flex-row">
              ${ev.source === 'custom' ? `<button type="button" class="btn btn-outline btn-sm" id="evd-edit-custom">${icon('edit', 14)} Edit Event</button>` : ''}
              ${ev.source === 'workshop' ? `<button type="button" class="btn btn-outline btn-sm" id="evd-edit-ws">${icon('edit', 14)} Edit Venue / Slot</button>` : ''}
              ${!ev.cancelled ? `<button type="button" class="btn btn-danger-outline btn-sm" id="evd-cancel-ev">Cancel Event</button>` : ''}
            </div>
          ` : '<span class="text-xs text-muted">Login as Principal, HOD, Faculty, or Admin (Demo) to edit events.</span>'}
        </div>
      `,
      onMount(body) {
        const remBtn = body.querySelector('#evd-set-rem');
        if (remBtn) remBtn.addEventListener('click', () => openReminderModal(ev.id));
        const wsBtn = body.querySelector('#evd-open-ws');
        if (wsBtn) wsBtn.addEventListener('click', () => window.CSHub.modals.openWorkshopDetail(ev.sourceId));
        const editCust = body.querySelector('#evd-edit-custom');
        if (editCust) editCust.addEventListener('click', () => openEventEditorModal(ev.sourceId));
        const editWs = body.querySelector('#evd-edit-ws');
        if (editWs) editWs.addEventListener('click', () => window.CSHub.modals.openWorkshopScheduleModal(ev.sourceId));
        const cancelBtn = body.querySelector('#evd-cancel-ev');
        if (cancelBtn) {
          cancelBtn.addEventListener('click', () => {
            confirmAction('Cancel Event (Demo)?', `Mark "${ev.title}" as Cancelled locally?`, () => {
              if (ev.source === 'custom') {
                const rec = s.calendarEvents.find((x) => x.id === ev.sourceId);
                if (rec) { rec.cancelled = true; rec.status = 'Cancelled'; }
              } else if (ev.source === 'workshop') {
                const rec = s.workshops.find((x) => x.id === ev.sourceId);
                if (rec) { rec.cancelled = true; rec.approvalStatus = 'Cancelled'; }
              } else if (ev.source === 'guest') {
                const rec = s.guestInvitations.find((x) => x.id === ev.sourceId);
                if (rec) { rec.status = 'Cancelled'; }
              }
              store.save();
              store.addNotification('Venue or Schedule Change (Demo)', `"${ev.title}" was marked Cancelled in demo mode.`, 'schedule');
              toast('Event marked Cancelled (demo).', 'info');
              closeModal();
              window.CSHub.app.rerender();
            }, 'Cancel Event', true);
          });
        }
      }
    });
  }

  function openEventEditorModal(eventId = '') {
    if (!isAuthorizedManager()) {
      toast('Demo Permission: Sign in as Principal, HOD, Faculty, or Admin to create/edit events.', 'warning');
      return;
    }
    const s = store.getState();
    const V = window.CSHub.venues;
    const existing = eventId ? s.calendarEvents.find((e) => e.id === eventId) : null;

    openModal({
      title: existing ? 'Edit Calendar Event (Demo)' : 'Create Calendar Event (Demo)',
      subtitle: 'All dates, rooms, and schedules are stored locally in browser DEMO DATA.',
      size: 'lg',
      bodyHtml: `
        <form id="ev-editor-form" class="form-grid" novalidate>
          <div class="form-group form-full">
            <label class="form-label" for="ee-title">Event Title <span class="req">*</span></label>
            <input id="ee-title" class="form-control" value="${esc(existing ? existing.title : '')}" placeholder="e.g. Guest Seminar on Responsible AI" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="ee-cat">Event Category</label>
            <select id="ee-cat" class="form-control">
              ${EVENT_CATEGORIES.map((c) => `<option ${existing && existing.eventType === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="ee-mode">Delivery Mode</label>
            <select id="ee-mode" class="form-control">
              ${['Offline', 'Hybrid', 'Online'].map((m) => `<option ${existing && existing.mode === m ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
          </div>
          <div class="form-group form-full">
            <label class="form-label" for="ee-venue">Official Campus Venue</label>
            <select id="ee-venue" class="form-control">${V ? V.renderVenueOptionsHtml(s.venues, existing ? existing.venueId : 'venue-kb-classrooms', true) : ''}</select>
          </div>
          <div id="ee-venue-meta" class="form-full"></div>
          <div class="form-group">
            <label class="form-label" for="ee-date">Event Date <span class="req">*</span></label>
            <input id="ee-date" type="date" class="form-control" value="${esc(existing ? existing.date : '2027-01-21')}" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="ee-deadline">Registration Deadline</label>
            <input id="ee-deadline" class="form-control" value="${esc(existing ? existing.deadline : '')}" placeholder="e.g. 2027-01-19 (Demo) or TBA">
          </div>
          <div class="form-group">
            <label class="form-label" for="ee-start">Start Time <span class="req">*</span></label>
            <input id="ee-start" class="form-control" value="${esc(existing ? existing.startTime : '10:00 AM')}" placeholder="10:00 AM" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="ee-end">End Time <span class="req">*</span></label>
            <input id="ee-end" class="form-control" value="${esc(existing ? existing.endTime : '12:00 PM')}" placeholder="12:00 PM" required>
          </div>
          <div id="ee-conflict-box" class="form-full"></div>
          <div class="form-group form-full">
            <label class="form-label" for="ee-org">Organizer Details <span class="req">*</span></label>
            <input id="ee-org" class="form-control" value="${esc(existing ? existing.organizer : 'Department of Computer Science')}" required>
          </div>
          <div class="form-group form-full">
            <label class="form-label" for="ee-desc">Event Description <span class="req">*</span></label>
            <textarea id="ee-desc" class="form-control" required placeholder="Brief agenda and target students...">${esc(existing ? existing.description : '')}</textarea>
          </div>
          <div class="form-full flex-between">
            ${existing ? '<button type="button" class="btn btn-danger-outline btn-sm" id="ee-delete-btn">Delete Event</button>' : '<span></span>'}
            <div class="flex-row">
              <button type="button" class="btn btn-outline btn-sm" data-close-modal>Cancel</button>
              <button type="submit" class="btn btn-primary btn-sm">${existing ? 'Save Event Changes' : 'Create Event (Demo)'}</button>
            </div>
          </div>
        </form>
      `,
      onMount(body) {
        const modeEl = body.querySelector('#ee-mode');
        const venueEl = body.querySelector('#ee-venue');
        const dateEl = body.querySelector('#ee-date');
        const startEl = body.querySelector('#ee-start');
        const endEl = body.querySelector('#ee-end');
        const metaEl = body.querySelector('#ee-venue-meta');
        const confEl = body.querySelector('#ee-conflict-box');

        function checkLive() {
          if (modeEl.value === 'Online') venueEl.value = '';
          const v = V ? V.findVenue(s.venues, venueEl.value) : null;
          metaEl.innerHTML = v
            ? `<div class="card card-flat" style="padding:0.65rem 0.85rem;font-size:0.79rem;"><strong>${esc(v.name)}</strong> (${esc(v.type)}) • ${esc(v.location)} • Capacity: ${esc(V.formatCapacity(v.capacity))} • ${esc(v.availability)}</div>`
            : '<div class="text-xs text-muted">Online session — no campus room assigned.</div>';
          if (V && venueEl.value && dateEl.value) {
            const tempEv = {
              id: existing ? existing.id : '__draft__',
              venueId: venueEl.value,
              date: dateEl.value,
              startTime: startEl.value,
              endTime: endEl.value,
              cancelled: false,
              isPast: false
            };
            const pool = getAllEvents().filter((e) => !existing || e.sourceId !== existing.id);
            const confs = findAllEventConflicts([...pool, tempEv]).filter((c) => c.first.id === tempEv.id || c.second.id === tempEv.id);
            confEl.innerHTML = confs.length
              ? V.renderConflictBannerHtml(confs.map((c) => (c.first.id === tempEv.id ? c.second : c.first)))
              : '';
          } else {
            confEl.innerHTML = '';
          }
        }
        checkLive();
        [modeEl, venueEl, dateEl, startEl, endEl].forEach((el) => {
          el.addEventListener('change', checkLive);
          el.addEventListener('input', checkLive);
        });

        const delBtn = body.querySelector('#ee-delete-btn');
        if (delBtn && existing) {
          delBtn.addEventListener('click', () => {
            confirmAction('Delete Event?', `Permanently delete "${existing.title}" from local demo events?`, () => {
              s.calendarEvents = s.calendarEvents.filter((x) => x.id !== existing.id);
              store.save();
              toast('Event deleted locally.', 'info');
              closeModal();
              window.CSHub.app.rerender();
            }, 'Delete', true);
          });
        }

        body.querySelector('#ev-editor-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const title = body.querySelector('#ee-title').value.trim();
          const date = dateEl.value;
          const startTime = startEl.value.trim();
          const endTime = endEl.value.trim();
          const organizer = body.querySelector('#ee-org').value.trim();
          const desc = body.querySelector('#ee-desc').value.trim();
          if (title.length < 3 || !date || !startTime || !endTime || !organizer || desc.length < 6) {
            toast('Please complete all required fields (description 6+ chars).', 'warning');
            return;
          }
          if (V) {
            const ms = V.parseTimeMinutes(startTime);
            const me = V.parseTimeMinutes(endTime);
            if (ms === null || me === null) return toast('Enter valid times like "10:00 AM" and "12:00 PM".', 'warning');
            if (me <= ms) return toast('End time must be after start time.', 'warning');
          }
          const cat = body.querySelector('#ee-cat').value;
          const mode = modeEl.value;
          const venueId = mode === 'Online' ? '' : venueEl.value;
          const time = `${startTime} – ${endTime}`;
          const deadline = body.querySelector('#ee-deadline').value.trim() || 'TBA';

          if (existing) {
            Object.assign(existing, { title, eventType: cat, category: cat, mode, venueId, date, startTime, endTime, time, organizer, deadline, description: desc, cancelled: false, status: 'Upcoming' });
            store.addNotification('Venue or Schedule Change (Demo)', `Updated "${title}" (${date}, ${time}).`, 'schedule');
            toast('Event updated locally.', 'success');
          } else {
            s.calendarEvents.push({ id: uid('cev'), title, eventType: cat, category: cat, mode, venueId, date, startTime, endTime, time, organizer, deadline, description: desc, status: 'Upcoming', cancelled: false });
            const nType = cat === 'Guest Lecture' ? 'guest' : (cat === 'Workshop' ? 'workshop' : 'announcement');
            const nTitle = cat === 'Guest Lecture' ? 'New Guest Lecture Announcement (Demo)' : 'New Workshop / Event Published (Demo)';
            store.addNotification(nTitle, `"${title}" scheduled for ${date} (${time}). Demo data only.`, nType);
            toast('Event created locally (demo).', 'success');
          }
          store.save();
          closeModal();
          window.CSHub.app.rerender();
        });
      }
    });
  }

  function openReminderModal(eventId = '', reminderId = '') {
    const s = store.getState();
    const upcomingEvents = getAllEvents().filter((e) => !e.isPast && !e.cancelled);
    const existing = reminderId ? s.reminders.find((r) => r.id === reminderId) : null;
    const targetEv = existing
      ? upcomingEvents.find((e) => e.id === existing.eventId) || { id: existing.eventId, title: existing.eventTitle, date: existing.eventDate, time: existing.eventTime, venueName: existing.venueName }
      : upcomingEvents.find((e) => e.id === eventId) || upcomingEvents[0];

    if (!targetEv) return toast('No upcoming events available for reminders.', 'warning');

    openModal({
      title: existing ? 'Edit Workshop Reminder' : 'Set Smart Workshop Reminder',
      subtitle: 'In-app browser alerts saved locally — no real push, email, or SMS sent.',
      size: 'sm',
      bodyHtml: `
        <form id="rem-modal-form" class="form-grid">
          <div class="form-group form-full">
            <label class="form-label" for="rm-event">Workshop / Event</label>
            <select id="rm-event" class="form-control">
              ${upcomingEvents.map((e) => `<option value="${esc(e.id)}" ${e.id === targetEv.id ? 'selected' : ''}>${esc(e.title)} (${esc(e.date || 'TBA')})</option>`).join('')}
            </select>
          </div>
          <div class="form-group form-full">
            <label class="form-label" for="rm-timing">Reminder Timing</label>
            <select id="rm-timing" class="form-control">
              ${REMINDER_TIMINGS.map((t) => `<option ${existing && existing.timing === t ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </div>
          <div class="form-group form-full" id="rm-custom-wrap" ${existing && existing.timing === 'Custom' ? '' : 'hidden'}>
            <label class="form-label" for="rm-custom">Custom Reminder Date & Time</label>
            <input id="rm-custom" type="datetime-local" class="form-control" value="${esc(existing ? existing.customDateTime || '' : '')}">
          </div>
          <div class="form-group form-full">
            <label class="form-label" for="rm-note">Personal Note (optional)</label>
            <textarea id="rm-note" class="form-control" placeholder="Bring laptop, review prerequisites...">${esc(existing ? existing.note || '' : '')}</textarea>
          </div>
          <div class="form-full flex-row" style="justify-content:flex-end;">
            <button type="button" class="btn btn-outline btn-sm" data-close-modal>Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">${icon('bell', 14)} ${existing ? 'Update Reminder' : 'Save Reminder'}</button>
          </div>
        </form>
      `,
      onMount(body) {
        const timingEl = body.querySelector('#rm-timing');
        const customWrap = body.querySelector('#rm-custom-wrap');
        timingEl.addEventListener('change', () => {
          customWrap.hidden = timingEl.value !== 'Custom';
        });
        body.querySelector('#rem-modal-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const chosenId = body.querySelector('#rm-event').value;
          const ev = upcomingEvents.find((x) => x.id === chosenId) || targetEv;
          const timing = timingEl.value;
          const customDateTime = body.querySelector('#rm-custom').value;
          if (timing === 'Custom' && !customDateTime) {
            return toast('Select a custom date and time.', 'warning');
          }
          const note = body.querySelector('#rm-note').value.trim();

          if (existing) {
            Object.assign(existing, {
              eventId: ev.id, eventTitle: ev.title, eventDate: ev.date, eventTime: ev.time, venueName: ev.venueName,
              timing, customDateTime: timing === 'Custom' ? customDateTime : '', note, status: 'Active'
            });
            store.addNotification('Reminder Updated (Demo)', `${ev.title} — ${timing === 'Custom' ? customDateTime.replace('T', ' ') : timing}.`, 'reminder');
            toast('Reminder updated locally.', 'success');
          } else {
            s.reminders.unshift({
              id: uid('rem'),
              eventId: ev.id,
              eventTitle: ev.title,
              eventDate: ev.date,
              eventTime: ev.time,
              venueName: ev.venueName,
              timing,
              customDateTime: timing === 'Custom' ? customDateTime : '',
              note,
              status: 'Active',
              createdAt: new Date().toLocaleDateString('en-IN')
            });
            store.addNotification('Workshop Reminder Scheduled (Demo)', `"${ev.title}" — ${timing === 'Custom' ? customDateTime.replace('T', ' ') : timing}. In-app local alert only.`, 'starting');
            toast('Reminder saved locally (in-app demo alert).', 'success');
          }
          store.save();
          closeModal();
          window.CSHub.app.rerender();
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     Shared Snippets for Calendar & Dashboards
     ------------------------------------------------------------------------ */
  function renderLegendBar() {
    return `
      <div class="ev-legend-bar" aria-label="Event category legend">
        ${[
          ['Workshop', 'ev-cat-workshop'],
          ['Seminar', 'ev-cat-seminar'],
          ['Guest Lecture', 'ev-cat-guest'],
          ['Hackathon', 'ev-cat-hackathon'],
          ['Bootcamp', 'ev-cat-bootcamp'],
          ['College Event', 'ev-cat-college'],
          ['Cancelled', 'ev-cat-cancelled']
        ].map(([lbl, cls]) => `<span class="ev-legend-item"><span class="ev-dot ${cls}"></span>${lbl}</span>`).join('')}
      </div>
    `;
  }

  function eventCardHtml(ev, conflictIds = new Set()) {
    const dp = dateParts(ev.date);
    const cls = catClass(ev.eventType, ev.cancelled);
    const hasConf = conflictIds.has(ev.id);
    const remActive = hasActiveReminder(ev.id);

    return `
      <article class="wcal-event-card ${cls} ${ev.cancelled ? 'is-cancelled' : ''}">
        <div class="wcal-date-box">
          <span class="wcal-date-month">${esc(dp.month)}</span>
          <span class="wcal-date-day">${esc(dp.day)}</span>
          <span class="wcal-date-year">${esc(dp.year)}</span>
        </div>
        <div style="min-width:0;">
          <div class="flex-row mb-1" style="gap:0.35rem;">
            ${window.CSHub.visuals ? window.CSHub.visuals.domainBadgeHtml(ev.domain || 'Computer Science') : ''}
            <span class="badge badge-sky"><span class="ev-dot ${cls}"></span> ${esc(ev.eventType)}</span>
            <span class="badge ${statusBadgeClass(ev.status)}">${esc(ev.status)}</span>
            <span class="badge badge-gray">${esc(ev.mode)}</span>
            ${hasConf ? '<span class="badge badge-danger">Venue Conflict</span>' : ''}
            ${!ev.isPast && !ev.cancelled ? `<span class="badge badge-demo">${esc(getCountdownText(ev))}</span>` : ''}
          </div>
          <h3 style="font-size:1.03rem;margin-bottom:0.25rem;">${esc(ev.title)}</h3>
          <p class="text-xs text-muted">
            <strong>${icon('clock', 12)}</strong> ${esc(ev.startTime)}${ev.endTime ? ` – ${esc(ev.endTime)}` : ''} •
            <strong>${icon('mapPin', 12)}</strong> ${esc(ev.venueName)} •
            <strong>Organizer:</strong> ${esc(ev.organizer)}
          </p>
        </div>
        <div class="wcal-event-actions">
          <button type="button" class="btn btn-primary btn-xs" data-cal-open-ev="${esc(ev.id)}">Details</button>
          ${!ev.isPast && !ev.cancelled ? `<button type="button" class="btn ${remActive ? 'btn-soft' : 'btn-outline'} btn-xs" data-cal-remind="${esc(ev.id)}">${icon('bell', 12)} ${remActive ? 'Remind Set' : 'Remind Me'}</button>` : ''}
        </div>
      </article>
    `;
  }

  function renderReminderCardHtml(r) {
    return `
      <article class="reminder-card ${r.status === 'Completed' ? 'is-completed' : r.status === 'Cancelled' ? 'is-cancelled' : ''}">
        <div style="min-width:0;flex:1 1 240px;">
          <div class="flex-row mb-1">
            <span class="badge ${statusBadgeClass(r.status === 'Active' ? 'Upcoming' : r.status)}">${esc(r.status)}</span>
            <span class="badge badge-sky">${icon('bell', 11)} ${esc(r.timing === 'Custom' && r.customDateTime ? r.customDateTime.replace('T', ' ') : r.timing)}</span>
            <span class="badge badge-demo">In-App Demo</span>
          </div>
          <div class="fw-700 text-sm">${esc(r.eventTitle)}</div>
          <div class="text-xs text-muted mt-1">${esc(r.eventDate || 'TBA')} • ${esc(r.eventTime || '')} • ${esc(r.venueName || 'Venue TBA')}</div>
          ${r.note ? `<p class="text-xs text-muted mt-1"><em>Note:</em> ${esc(r.note)}</p>` : ''}
        </div>
        <div class="flex-row">
          ${r.status === 'Active' ? `
            <button type="button" class="btn btn-success btn-xs" data-rem-complete="${esc(r.id)}">${icon('check', 12)} Complete</button>
            <button type="button" class="btn btn-outline btn-xs" data-rem-edit="${esc(r.id)}">${icon('edit', 12)} Edit</button>
            <button type="button" class="btn btn-danger-outline btn-xs" data-rem-cancel="${esc(r.id)}">Cancel</button>
          ` : `<button type="button" class="btn btn-outline btn-xs" data-rem-delete="${esc(r.id)}">Delete</button>`}
        </div>
      </article>
    `;
  }

  function renderRemindersPanel(filterStatus = 'all') {
    const s = store.getState();
    const list = s.reminders.filter((r) => filterStatus === 'all' || r.status === filterStatus);
    const activeCount = s.reminders.filter((r) => r.status === 'Active').length;
    const completedCount = s.reminders.filter((r) => r.status === 'Completed').length;

    return `
        <div class="notice-banner notice-banner--amber mb-3">
        ${icon('bell', 18)}
        <div><strong>In-App Demo Reminders Only:</strong> Choose <code>1 day before</code>, <code>1 hour before</code>, <code>15 minutes before</code>, or Custom. Reminders persist in browser <code>localStorage</code> and trigger alerts only while this site is open — no background push notifications, email, or SMS are sent when the browser is closed.</div>
      </div>

      <div class="flex-between mb-3">
        <div class="segmented" role="group" aria-label="Filter reminders">
          ${[['all', `All (${s.reminders.length})`], ['Active', `Active (${activeCount})`], ['Completed', `Completed (${completedCount})`], ['Cancelled', 'Cancelled']].map(([v, l]) => `<button type="button" class="seg-btn ${ui.reminderFilter === v ? 'is-active' : ''}" data-rem-filter="${v}">${l}</button>`).join('')}
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="btn-new-reminder">${icon('plus', 14)} Add Reminder</button>
      </div>

      <div style="display:flex;flex-direction:column;gap:0.75rem;">
        ${list.length ? list.map((r) => renderReminderCardHtml(r)).join('') : `
          <div class="empty-state">
            ${icon('bell', 28)}
            <h3>No reminders in this filter</h3>
            <p class="text-sm mb-3">Set reminders for upcoming workshops, seminars, or guest lectures.</p>
            <button type="button" class="btn btn-outline btn-sm" id="btn-empty-new-rem">Set Your First Reminder</button>
          </div>
        `}
      </div>
    `;
  }

  /* Dashboard Embed Helpers */
  function renderNextEventCountdown(filterFn = null) {
    const upcoming = getAllEvents().filter((e) => !e.isPast && !e.cancelled && (!filterFn || filterFn(e)));
    const next = upcoming[0];
    if (!next) {
      return `<div class="countdown-card"><div><span class="badge badge-sky mb-1">Next Event</span><h3>No upcoming events queued</h3></div><button type="button" class="btn btn-secondary btn-sm" data-nav="calendar">Open Calendar</button></div>`;
    }
    return `
      <div class="countdown-card">
        <div style="min-width:0;">
          <span class="badge badge-sky mb-1"><span class="live-pulse-dot" style="width:6px;height:6px;margin-right:4px;" aria-hidden="true"></span>Next Upcoming Event (Demo)</span>
          <h3 style="font-size:1.15rem;">${esc(next.title)}</h3>
          <p class="text-xs mt-1" style="color:var(--navy-text-muted);">${esc(next.date)} • ${esc(next.time)} • ${esc(next.venueName)}</p>
        </div>
        <div class="flex-row">
          <span class="countdown-pill">${esc(getCountdownText(next))}</span>
          <button type="button" class="btn btn-secondary btn-xs" data-cal-open-ev="${esc(next.id)}">Details</button>
        </div>
      </div>
    `;
  }

  function renderMiniRemindersList(limit = 4) {
    const active = store.getState().reminders.filter((r) => r.status === 'Active').slice(0, limit);
    if (!active.length) {
      return `<div class="empty-state" style="padding:1.25rem;"><p class="text-xs">No active reminders yet.</p><button type="button" class="btn btn-outline btn-xs mt-2" data-cal-new-rem>Set Reminder</button></div>`;
    }
    return `<div style="display:flex;flex-direction:column;gap:0.55rem;">${active.map((r) => renderReminderCardHtml(r)).join('')}</div>`;
  }

  /* ------------------------------------------------------------------------
     MAIN DEDICATED CALENDAR & REMINDERS PAGE
     ------------------------------------------------------------------------ */
  function renderCalendarPage() {
    const s = store.getState();
    const allEvents = getAllEvents();
    const allConflicts = findAllEventConflicts(allEvents);
    const conflictIds = conflictedEventIds(allConflicts);
    const filtered = filterEvents(allEvents);
    const canManage = isAuthorizedManager();

    let bodyHtml = '';

    if (ui.view === 'month') {
      const monthStart = new Date(ui.year, ui.month, 1);
      const monthName = monthStart.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
      const firstDow = monthStart.getDay();
      const daysCount = new Date(ui.year, ui.month + 1, 0).getDate();
      const todayIso = toIsoDate(new Date());

      const cells = [];
      for (let i = 0; i < firstDow; i++) cells.push('<div class="wcal-day-cell is-empty"></div>');
      for (let day = 1; day <= daysCount; day++) {
        const key = `${ui.year}-${String(ui.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const dayEvs = filtered.filter((e) => e.date === key);
        const cls = ['wcal-day-cell'];
        if (key === todayIso) cls.push('is-today');
        if (key === ui.selectedDate) cls.push('is-selected');
        cells.push(`
          <div class="${cls.join(' ')}">
            <button type="button" class="wcal-day-num-btn" data-cal-pick-day="${key}" aria-label="${key}, ${dayEvs.length} event(s)">
              <span>${day}</span>
              ${dayEvs.length ? `<span class="text-xs mono text-muted">${dayEvs.length}</span>` : ''}
            </button>
            ${dayEvs.slice(0, 3).map((e) => `
              <button type="button" class="wcal-ev-pill ${catClass(e.eventType, e.cancelled)} ${e.cancelled ? 'is-cancelled' : ''} ${conflictIds.has(e.id) ? 'has-conflict' : ''}" data-cal-open-ev="${esc(e.id)}" title="${esc(e.title)} (${esc(e.startTime)} • ${esc(e.venueName)})">
                <span class="ev-dot"></span>
                <span class="ev-pill-title">${esc(e.title)}</span>
              </button>
            `).join('')}
            ${dayEvs.length > 3 ? `<button type="button" class="wcal-more-link" data-cal-pick-day="${key}">+${dayEvs.length - 3} more</button>` : ''}
            <div class="wcal-mobile-dots" aria-hidden="true">
              ${dayEvs.slice(0, 4).map((e) => `<span class="ev-dot ${catClass(e.eventType, e.cancelled)}"></span>`).join('')}
            </div>
          </div>
        `);
      }

      const selEvents = filtered.filter((e) => e.date === ui.selectedDate);

      bodyHtml = `
        <div class="wcal-pane-enter">
          <div class="wcal-toolbar">
            <div class="wcal-nav-group">
              <button type="button" class="btn btn-outline btn-xs" id="wcal-prev-m">${icon('arrowLeft', 14)} Prev</button>
              <div class="wcal-period-label">${esc(monthName)}</div>
              <button type="button" class="btn btn-outline btn-xs" id="wcal-next-m">Next ${icon('arrowRight', 14)}</button>
              <button type="button" class="btn btn-ghost btn-xs" id="wcal-jump-demo">Jan 2027 (Demo)</button>
              <button type="button" class="btn btn-ghost btn-xs" id="wcal-jump-today">Today</button>
            </div>
            ${renderLegendBar()}
          </div>

          <div class="wcal-month-grid" role="grid" aria-label="${esc(monthName)} workshop calendar">
            ${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => `<div class="wcal-day-head" role="columnheader">${d}</div>`).join('')}
            ${cells.join('')}
          </div>

          <div class="wcal-selected-agenda">
            <div class="flex-between mb-2">
              <h3 style="font-size:1rem;">Agenda for ${esc(ui.selectedDate)}</h3>
              <span class="badge badge-demo">${selEvents.length} event(s)</span>
            </div>
            ${selEvents.length
              ? `<div class="stagger-grid" style="display:flex;flex-direction:column;gap:0.65rem;">${selEvents.map((e) => eventCardHtml(e, conflictIds)).join('')}</div>`
              : '<p class="text-xs text-muted">No matching events on this date. Select a highlighted date or switch to Upcoming Events.</p>'}
          </div>
        </div>
      `;
    } else if (ui.view === 'timeline') {
      const list = filtered.filter((e) => !e.isPast && !e.cancelled);
      bodyHtml = `
        <div class="flex-between mb-3">
          <div>
            <h2 style="font-size:1.2rem;">Interdisciplinary Event Timeline (${list.length})</h2>
            <p class="text-xs text-muted">Upcoming Computer Science, Mathematics, and Electronics milestones connected chronologically.</p>
          </div>
          ${renderLegendBar()}
        </div>
        ${list.length ? `
          <div class="cal-timeline-track wcal-pane-enter stagger-grid">
            ${list.map((e) => {
              const dp = dateParts(e.date);
              const dom = e.domain || 'Computer Science';
              const dotTone = dom === 'Mathematics' ? 'math' : (dom === 'Electronics' ? 'elec' : (dom === 'Interdisciplinary' ? 'inter' : 'cs'));
              return `
                <article class="cal-tl-item cal-tl-item--${dotTone}">
                  <div class="cal-tl-date mono"><strong>${esc(dp.day)} ${esc(dp.month)}</strong><span>${esc(dp.year)}</span></div>
                  <div class="cal-tl-card">
                    <div class="flex-between mb-1" style="gap:0.4rem;">
                      <div class="flex-row" style="gap:0.35rem;">
                        ${window.CSHub.visuals ? window.CSHub.visuals.domainBadgeHtml(dom) : ''}
                        <span class="badge badge-sky">${esc(e.eventType)}</span>
                        <span class="badge ${statusBadgeClass(e.status)}">${esc(e.status)}</span>
                      </div>
                      <span class="text-xs mono text-muted">${esc(e.startTime)}${e.endTime ? ` – ${esc(e.endTime)}` : ''}</span>
                    </div>
                    <h3 style="font-size:1rem;margin-bottom:0.25rem;">${esc(e.title)}</h3>
                    <p class="text-xs text-muted mb-2">${icon('mapPin', 12)} ${esc(e.venueName)} • ${esc(e.mode)} • ${esc(e.organizer)}</p>
                    <div class="flex-row">
                      <button type="button" class="btn btn-primary btn-xs" data-cal-open-ev="${esc(e.id)}">View Details</button>
                      <button type="button" class="btn btn-outline btn-xs" data-cal-remind="${esc(e.id)}">${icon('bell', 12)} Remind Me</button>
                    </div>
                  </div>
                </article>
              `;
            }).join('')}
          </div>
        ` : `<div class="empty-state"><h3>No upcoming milestones match your filters</h3><p class="text-sm">Try resetting domain or category filters above.</p></div>`}
      `;
    } else if (ui.view === 'week') {
      const start = parseIsoDate(ui.weekStart) || new Date(2027, 0, 17);
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      const todayIso = toIsoDate(new Date());
      const cols = [];
      for (let i = 0; i < 7; i++) {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        const key = toIsoDate(d);
        const dayEvs = filtered.filter((e) => e.date === key);
        cols.push(`
          <div class="wcal-week-col ${key === todayIso ? 'is-today' : ''}">
            <div class="wcal-week-head">
              <div class="mono text-xs" style="opacity:0.85;">${esc(d.toLocaleDateString('en-IN', { weekday: 'short' }))}</div>
              <div class="fw-700">${esc(d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }))}</div>
            </div>
            <div class="wcal-week-body">
              ${dayEvs.length ? dayEvs.map((e) => `
                <button type="button" class="wcal-week-card ${catClass(e.eventType, e.cancelled)} ${e.cancelled ? 'is-cancelled' : ''} ${conflictIds.has(e.id) ? 'has-conflict' : ''}" data-cal-open-ev="${esc(e.id)}">
                  <span class="mono" style="font-size:0.66rem;color:var(--ev-color);font-weight:700;">${esc(e.startTime)}</span>
                  <span class="fw-700 text-xs" style="color:var(--charcoal);">${esc(e.title)}</span>
                  <span class="text-xs text-muted" style="font-size:0.67rem;">${esc(e.venueName)}</span>
                </button>
              `).join('') : '<span class="text-xs text-muted" style="text-align:center;margin:auto 0;">No events</span>'}
            </div>
          </div>
        `);
      }

      bodyHtml = `
        <div class="wcal-toolbar">
          <div class="wcal-nav-group">
            <button type="button" class="btn btn-outline btn-xs" id="wcal-prev-w">${icon('arrowLeft', 14)} Prev Week</button>
            <div class="wcal-period-label">${esc(start.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }))} – ${esc(end.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }))}</div>
            <button type="button" class="btn btn-outline btn-xs" id="wcal-next-w">Next Week ${icon('arrowRight', 14)}</button>
            <button type="button" class="btn btn-ghost btn-xs" id="wcal-jump-demo-w">Technofest Week</button>
          </div>
          ${renderLegendBar()}
        </div>
        <div class="wcal-week-grid">${cols.join('')}</div>
      `;
    } else if (ui.view === 'upcoming') {
      const list = filtered.filter((e) => !e.isPast && !e.cancelled);
      bodyHtml = `
        <div class="flex-between mb-3">
          <h2 style="font-size:1.2rem;">Upcoming Events (${list.length})</h2>
          ${renderLegendBar()}
        </div>
        <div style="display:flex;flex-direction:column;gap:0.75rem;">
          ${list.length ? list.map((e) => eventCardHtml(e, conflictIds)).join('') : '<div class="empty-state"><h3>No upcoming events match your filters</h3><p class="text-sm">Try resetting filters above.</p></div>'}
        </div>
      `;
    } else if (ui.view === 'previous') {
      const list = filtered.filter((e) => e.isPast || e.cancelled).reverse();
      bodyHtml = `
        <div class="flex-between mb-3">
          <h2 style="font-size:1.2rem;">Previous & Cancelled Events (${list.length})</h2>
          <span class="badge badge-demo">Archive History</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:0.75rem;">
          ${list.length ? list.map((e) => eventCardHtml(e, conflictIds)).join('') : '<div class="empty-state"><h3>No previous events match your filters</h3></div>'}
        </div>
      `;
    } else {
      bodyHtml = renderRemindersPanel(ui.reminderFilter);
    }

    const activeRemCount = s.reminders.filter((r) => r.status === 'Active').length;
    const upcomingAll = allEvents.filter((e) => !e.isPast && !e.cancelled);
    const nextFutureEv = upcomingAll.find((e) => formatLiveCountdownParts(e) !== null) || null;
    const nextCd = nextFutureEv ? formatLiveCountdownParts(nextFutureEv) : null;
    const csCount = upcomingAll.filter((e) => (e.domain || 'Computer Science') === 'Computer Science').length;
    const mathCount = upcomingAll.filter((e) => e.domain === 'Mathematics').length;
    const elecCount = upcomingAll.filter((e) => e.domain === 'Electronics').length;
    const interCount = upcomingAll.filter((e) => e.domain === 'Interdisciplinary').length;

    return `
      <section class="page-hero-band">
        <div class="container page-hero-inner">
          <div>
            <span class="badge badge-sky mb-2">${icon('calendar', 12)} Workshop Calendar & Smart Reminders</span>
            <h1>Academic Event Calendar</h1>
            <p class="section-lead">Explore Computer Science, Mathematics, and Electronics workshops, seminars, guest lectures, and hackathons across official campus venues. All schedules are demo data until officially confirmed.</p>
          </div>
          <div class="flex-row">
            <button type="button" class="btn btn-secondary btn-sm" id="wcal-hero-rem">${icon('bell', 15)} Reminders (${activeRemCount})</button>
            ${canManage
              ? `<button type="button" class="btn btn-primary btn-sm" id="wcal-create-ev">${icon('plus', 15)} Create Event (Demo)</button>`
              : `<button type="button" class="btn btn-primary btn-sm" data-nav="login">${icon('logIn', 15)} Manage as Staff</button>`
            }
          </div>
        </div>
      </section>

      <section class="section-light">
        <div class="container">
          <!-- Premium Calendar Summary & Live Countdown -->
          <div class="cal-summary-grid mb-3">
            <div class="cal-summary-stat">
              <span class="text-xs mono text-muted">UPCOMING EVENTS</span>
              <strong class="cal-stat-num">${upcomingAll.length}</strong>
              <span class="text-xs text-muted">CS ${csCount} • Math ${mathCount} • Elec ${elecCount} • Mix ${interCount}</span>
            </div>
            <div class="cal-summary-stat">
              <span class="text-xs mono text-muted">VIEWING MONTH</span>
              <strong class="cal-stat-num">${esc(new Date(ui.year, ui.month, 1).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }))}</strong>
              <span class="text-xs text-muted">${filtered.filter((e) => e.date && e.date.startsWith(`${ui.year}-${String(ui.month + 1).padStart(2, '0')}`)).length} event(s) in month</span>
            </div>
            ${nextFutureEv && nextCd ? `
              <div class="cal-countdown-banner" id="cal-live-countdown" data-target-iso="${esc(eventStartDateObj(nextFutureEv).toISOString())}">
                <div style="min-width:0;">
                  <span class="mono text-xs" style="color:var(--cyan-accent);font-weight:700;">NEXT ${esc((nextFutureEv.domain || 'CS').toUpperCase())} ${esc(nextFutureEv.eventType.toUpperCase())}</span>
                  <div class="fw-700 text-sm" style="color:#F8FAFC;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(nextFutureEv.title)}</div>
                </div>
                <div class="cal-cd-digits mono" id="cal-cd-digits">${nextCd.days} Days : ${nextCd.hours} Hours : ${nextCd.minutes} Minutes</div>
              </div>
            ` : `
              <div class="cal-summary-stat">
                <span class="text-xs mono text-muted">NEXT EVENT</span>
                <strong class="cal-stat-num">Dates TBA</strong>
                <span class="text-xs text-muted">Countdown activates once future dates exist</span>
              </div>
            `}
          </div>

          ${allConflicts.length ? `
            <div class="notice-banner notice-banner--danger mb-3" role="alert">
              ${icon('alertTriangle', 18)}
              <div>
                <strong>Demo Venue Conflict Alert (${allConflicts.length}):</strong>
                ${allConflicts.map((c) => `${esc(c.venueName)} on ${esc(c.date)} — "${esc(c.first.title)}" overlaps "${esc(c.second.title)}"`).join(' • ')}
              </div>
            </div>
          ` : ''}

          <div class="tabs-bar" role="tablist">
            <button type="button" class="tab-btn ${ui.view === 'month' ? 'is-active' : ''}" data-wcal-view="month">${icon('calendar', 15)} Month View</button>
            <button type="button" class="tab-btn ${ui.view === 'timeline' ? 'is-active' : ''}" data-wcal-view="timeline">${icon('gitBranch', 15)} Timeline View</button>
            <button type="button" class="tab-btn ${ui.view === 'week' ? 'is-active' : ''}" data-wcal-view="week">${icon('columns', 15)} Weekly</button>
            <button type="button" class="tab-btn ${ui.view === 'upcoming' ? 'is-active' : ''}" data-wcal-view="upcoming">${icon('clock', 15)} Upcoming List</button>
            <button type="button" class="tab-btn ${ui.view === 'previous' ? 'is-active' : ''}" data-wcal-view="previous">${icon('rotateCcw', 15)} Previous</button>
            <button type="button" class="tab-btn ${ui.view === 'reminders' ? 'is-active' : ''}" data-wcal-view="reminders">${icon('bell', 15)} Reminders (${activeRemCount})</button>
          </div>

          ${ui.view !== 'reminders' ? `
            <div class="pill-group mb-2" role="group" aria-label="Filter calendar by academic domain">
              ${['All', 'Computer Science', 'Mathematics', 'Electronics', 'Interdisciplinary'].map((dom) => `<button type="button" class="pill-btn ${ui.filterDomain === dom ? 'is-active' : ''}" data-wcal-domain="${esc(dom)}">${esc(dom === 'All' ? 'All Domains' : dom)}</button>`).join('')}
            </div>
            <div class="filter-panel">
              <div class="form-grid-3" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr));">
                <select id="wcal-f-cat" class="form-control" aria-label="Filter by event category">
                  <option value="All">All Categories</option>
                  ${EVENT_CATEGORIES.map((c) => `<option value="${esc(c)}" ${ui.filterCat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
                </select>
                <select id="wcal-f-venue" class="form-control" aria-label="Filter by campus venue">
                  <option value="all" ${ui.filterVenue === 'all' ? 'selected' : ''}>All Venues & Online</option>
                  <option value="online" ${ui.filterVenue === 'online' ? 'selected' : ''}>Online / No Campus Room</option>
                  ${(s.venues || []).map((v) => `<option value="${esc(v.id)}" ${ui.filterVenue === v.id ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}
                </select>
                <select id="wcal-f-mode" class="form-control" aria-label="Filter by mode">
                  ${[['all', 'All Modes'], ['Offline', 'Offline'], ['Online', 'Online'], ['Hybrid', 'Hybrid']].map(([v, l]) => `<option value="${v}" ${ui.filterMode === v ? 'selected' : ''}>${l}</option>`).join('')}
                </select>
                <select id="wcal-f-status" class="form-control" aria-label="Filter by event status">
                  ${[['all', 'All Statuses'], ['Upcoming', 'Upcoming'], ['Completed', 'Previous / Completed'], ['Cancelled', 'Cancelled']].map(([v, l]) => `<option value="${v}" ${ui.filterStatus === v ? 'selected' : ''}>${l}</option>`).join('')}
                </select>
              </div>
              <div class="flex-between text-xs text-muted">
                <span>Showing <strong>${filtered.length}</strong> of ${allEvents.length} demo events across campus venues and online sessions.</span>
                <button type="button" class="btn btn-ghost btn-xs" id="wcal-reset-filters">${icon('rotateCcw', 13)} Reset Filters</button>
              </div>
            </div>
          ` : ''}

          ${bodyHtml}
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     Event Bindings (both page-level & delegated dashboard controls)
     ------------------------------------------------------------------------ */
  function bind(root, rerender) {
    if (countdownInterval) { clearInterval(countdownInterval); countdownInterval = null; }
    const cdBanner = root.querySelector('#cal-live-countdown');
    const cdDigits = root.querySelector('#cal-cd-digits');
    if (cdBanner && cdDigits) {
      const targetIso = cdBanner.dataset.targetIso;
      const tick = () => {
        if (!document.body.contains(cdDigits)) { clearInterval(countdownInterval); countdownInterval = null; return; }
        const diff = new Date(targetIso).getTime() - Date.now();
        if (!Number.isFinite(diff) || diff <= 0) { cdDigits.textContent = 'Starting / Live'; return; }
        const sec = Math.floor(diff / 1000);
        const p2 = (n) => String(n).padStart(2, '0');
        cdDigits.textContent = `${p2(Math.floor(sec / 86400))} Days : ${p2(Math.floor((sec % 86400) / 3600))} Hours : ${p2(Math.floor((sec % 3600) / 60))} Minutes`;
      };
      countdownInterval = window.setInterval(tick, 30000);
    }

    root.querySelectorAll('[data-wcal-view]').forEach((b) => {
      b.addEventListener('click', () => { ui.view = b.dataset.wcalView; rerender(); });
    });
    root.querySelectorAll('[data-wcal-domain]').forEach((b) => {
      b.addEventListener('click', () => { ui.filterDomain = b.dataset.wcalDomain; rerender(); });
    });
    const heroRem = root.querySelector('#wcal-hero-rem');
    if (heroRem) heroRem.addEventListener('click', () => { ui.view = 'reminders'; rerender(); });
    const createBtn = root.querySelector('#wcal-create-ev');
    if (createBtn) createBtn.addEventListener('click', () => openEventEditorModal(''));

    // Month nav
    const prevM = root.querySelector('#wcal-prev-m');
    if (prevM) prevM.addEventListener('click', () => { ui.month--; if (ui.month < 0) { ui.month = 11; ui.year--; } rerender(); });
    const nextM = root.querySelector('#wcal-next-m');
    if (nextM) nextM.addEventListener('click', () => { ui.month++; if (ui.month > 11) { ui.month = 0; ui.year++; } rerender(); });
    const jumpDemo = root.querySelector('#wcal-jump-demo');
    if (jumpDemo) jumpDemo.addEventListener('click', () => { ui.year = 2027; ui.month = 0; ui.selectedDate = '2027-01-18'; rerender(); });
    const jumpToday = root.querySelector('#wcal-jump-today');
    if (jumpToday) jumpToday.addEventListener('click', () => { const now = new Date(); ui.year = now.getFullYear(); ui.month = now.getMonth(); ui.selectedDate = toIsoDate(now); rerender(); });

    // Week nav
    const shiftWeek = (days) => {
      const d = parseIsoDate(ui.weekStart) || new Date(2027, 0, 17);
      d.setDate(d.getDate() + days);
      ui.weekStart = toIsoDate(d);
      rerender();
    };
    const prevW = root.querySelector('#wcal-prev-w');
    if (prevW) prevW.addEventListener('click', () => shiftWeek(-7));
    const nextW = root.querySelector('#wcal-next-w');
    if (nextW) nextW.addEventListener('click', () => shiftWeek(7));
    const jumpDemoW = root.querySelector('#wcal-jump-demo-w');
    if (jumpDemoW) jumpDemoW.addEventListener('click', () => { ui.weekStart = '2027-01-17'; rerender(); });

    // Day picker
    root.querySelectorAll('[data-cal-pick-day]').forEach((b) => {
      b.addEventListener('click', () => { ui.selectedDate = b.dataset.calPickDay; rerender(); });
    });

    // Filters
    [['#wcal-f-cat', 'filterCat'], ['#wcal-f-venue', 'filterVenue'], ['#wcal-f-mode', 'filterMode'], ['#wcal-f-status', 'filterStatus']].forEach(([sel, key]) => {
      const el = root.querySelector(sel);
      if (el) el.addEventListener('change', (e) => { ui[key] = e.target.value; rerender(); });
    });
    const rst = root.querySelector('#wcal-reset-filters');
    if (rst) rst.addEventListener('click', () => { ui.filterDomain = 'All'; ui.filterCat = 'All'; ui.filterVenue = 'all'; ui.filterMode = 'all'; ui.filterStatus = 'all'; rerender(); });

    // Reminders toolbar
    root.querySelectorAll('[data-rem-filter]').forEach((b) => {
      b.addEventListener('click', () => { ui.reminderFilter = b.dataset.remFilter; rerender(); });
    });
    const newRem = root.querySelector('#btn-new-reminder') || root.querySelector('#btn-empty-new-rem');
    if (newRem) newRem.addEventListener('click', () => openReminderModal(''));
  }

  function handleGlobalClick(e, rerender) {
    const openEv = e.target.closest('[data-cal-open-ev]');
    if (openEv) { openEventDetailModal(openEv.dataset.calOpenEv); return true; }

    const remindBtn = e.target.closest('[data-cal-remind]');
    if (remindBtn) { openReminderModal(remindBtn.dataset.calRemind); return true; }

    if (e.target.closest('[data-cal-new-rem]')) { openReminderModal(''); return true; }
    if (e.target.closest('[data-cal-create-event]')) { openEventEditorModal(''); return true; }

    const remDone = e.target.closest('[data-rem-complete]');
    if (remDone) {
      const r = store.getState().reminders.find((x) => x.id === remDone.dataset.remComplete);
      if (r) {
        r.status = 'Completed';
        store.save();
        store.addNotification('Reminder Completed (Demo)', `Marked "${r.eventTitle}" reminder as completed.`, 'reminder');
        toast('Reminder marked completed!', 'success');
        rerender();
      }
      return true;
    }
    const remEdit = e.target.closest('[data-rem-edit]');
    if (remEdit) { openReminderModal('', remEdit.dataset.remEdit); return true; }

    const remCancel = e.target.closest('[data-rem-cancel]');
    if (remCancel) {
      const r = store.getState().reminders.find((x) => x.id === remCancel.dataset.remCancel);
      if (r) {
        confirmAction('Cancel Reminder?', `Cancel your reminder for "${r.eventTitle}"?`, () => {
          r.status = 'Cancelled';
          store.save();
          toast('Reminder cancelled locally.', 'info');
          rerender();
        }, 'Cancel Reminder', true);
      }
      return true;
    }
    const remDel = e.target.closest('[data-rem-delete]');
    if (remDel) {
      store.getState().reminders = store.getState().reminders.filter((x) => x.id !== remDel.dataset.remDelete);
      store.save();
      toast('Reminder removed.', 'info');
      rerender();
      return true;
    }
    return false;
  }

  window.CSHub.calendar = {
    ui,
    EVENT_CATEGORIES,
    REMINDER_TIMINGS,
    getAllEvents,
    findAllEventConflicts,
    getCountdownText,
    openEventDetailModal,
    openEventEditorModal,
    openReminderModal,
    renderCalendarPage,
    renderRemindersPanel,
    renderNextEventCountdown,
    renderMiniRemindersList,
    eventCardHtml,
    bind,
    handleGlobalClick
  };
})();
