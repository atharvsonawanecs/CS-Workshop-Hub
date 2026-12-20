/* ==========================================================================
   CS WORKSHOP HUB — CAMPUS VENUE MANAGEMENT & CONFLICT ENGINE
   Handles venue lookup, editable capacity formatting, time-range parsing,
   overlapping-slot conflict detection, and venue-wise upcoming schedules.
   All scheduling records are clearly treated as DEMO DATA.
   ========================================================================== */

window.CSHub = window.CSHub || {};

(function () {
  'use strict';

  const { esc } = window.CSHub.utils;

  function formatCapacity(capacity) {
    if (capacity === null || capacity === undefined || String(capacity).trim() === '') {
      return 'Not specified (Editable)';
    }
    const n = Number(capacity);
    if (!Number.isFinite(n) || n <= 0) return 'Not specified (Editable)';
    return `${n} seats (Editable)`;
  }

  function findVenue(venues, venueId) {
    if (!venueId || !Array.isArray(venues)) return null;
    return venues.find((v) => v.id === venueId) || null;
  }

  function parseTimeMinutes(raw) {
    if (!raw) return null;
    const s = String(raw).trim().toUpperCase();
    const m12 = s.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
    if (m12) {
      let hh = Number(m12[1]);
      const mm = Number(m12[2]);
      if (m12[3] === 'PM' && hh < 12) hh += 12;
      if (m12[3] === 'AM' && hh === 12) hh = 0;
      return hh * 60 + mm;
    }
    const m24 = s.match(/^(\d{1,2}):(\d{2})$/);
    if (m24) {
      return Number(m24[1]) * 60 + Number(m24[2]);
    }
    return null;
  }

  function parseTimeRange(rangeStr) {
    if (!rangeStr || typeof rangeStr !== 'string') return null;
    const parts = rangeStr.split(/\s*[–—-]\s*/).map((p) => p.trim()).filter(Boolean);
    if (parts.length !== 2) return null;
    const start = parseTimeMinutes(parts[0]);
    const end = parseTimeMinutes(parts[1]);
    if (start === null || end === null || end <= start) return null;
    return { start, end };
  }

  function rangesOverlap(a, b) {
    if (!a || !b) return false;
    return a.start < b.end && b.start < a.end;
  }

  function findConflicts({ venueId, date, time, excludeWorkshopId = '' }, workshops = []) {
    if (!venueId || !date) return [];
    const targetRange = parseTimeRange(time);
    return workshops.filter((w) => {
      if (!w || w.id === excludeWorkshopId) return false;
      if (w.status === 'past' || w.approvalStatus === 'Rejected') return false;
      if (w.venueId !== venueId || w.date !== date) return false;
      const otherRange = parseTimeRange(w.time);
      // If either time slot cannot be parsed into exact hours, flag same venue + same day cautiously
      if (!targetRange || !otherRange) return true;
      return rangesOverlap(targetRange, otherRange);
    });
  }

  function getAllConflicts(workshops = [], venues = []) {
    const active = workshops.filter(
      (w) => w.venueId && w.date && w.status !== 'past' && w.approvalStatus !== 'Rejected'
    );
    const pairs = [];
    for (let i = 0; i < active.length; i++) {
      for (let j = i + 1; j < active.length; j++) {
        const a = active[i];
        const b = active[j];
        if (a.venueId !== b.venueId || a.date !== b.date) continue;
        const ra = parseTimeRange(a.time);
        const rb = parseTimeRange(b.time);
        if (!ra || !rb || rangesOverlap(ra, rb)) {
          const venue = findVenue(venues, a.venueId);
          pairs.push({
            venueId: a.venueId,
            venueName: venue ? venue.name : a.location || a.venueId,
            date: a.date,
            first: a,
            second: b
          });
        }
      }
    }
    return pairs;
  }

  function getUpcomingForVenue(venueId, workshops = []) {
    return workshops
      .filter((w) => w.venueId === venueId && w.status !== 'past' && w.approvalStatus !== 'Rejected')
      .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  }

  function renderVenueOptionsHtml(venues = [], selectedId = '', includeOnlineOption = true) {
    const online = includeOnlineOption
      ? `<option value="" ${!selectedId ? 'selected' : ''}>Online / No Campus Venue Required</option>`
      : '';
    return (
      online +
      venues
        .map(
          (v) =>
            `<option value="${esc(v.id)}" ${selectedId === v.id ? 'selected' : ''}>${esc(v.name)} (${esc(v.type)})</option>`
        )
        .join('')
    );
  }

  function renderConflictBannerHtml(conflicts = []) {
    if (!conflicts.length) return '';
    return `
      <div class="notice-banner notice-banner--danger" role="alert">
        ${window.CSHub.icons.icon('alertTriangle', 18)}
        <div>
          <strong>Demo Scheduling Conflict Warning:</strong>
          This venue already has ${conflicts.length} overlapping demo booking(s) on the selected date:
          <ul style="margin:0.35rem 0 0;padding-left:1.1rem;font-size:0.8rem;">
            ${conflicts
              .map((c) => `<li><strong>${esc(c.title)}</strong> (${esc(c.date)} • ${esc(c.time)})</li>`)
              .join('')}
          </ul>
          <span class="text-xs" style="display:block;margin-top:0.25rem;">Demo data warning only — please verify room availability with the college office before confirming.</span>
        </div>
      </div>
    `;
  }

  function migrateWorkshopVenueId(ws) {
    if (ws.venueId !== undefined) return ws;
    if (ws.mode === 'Online') {
      ws.venueId = '';
      return ws;
    }
    const loc = String(ws.location || '').toLowerCase();
    if (loc.includes('kaushalya') && loc.includes('classroom')) ws.venueId = 'venue-kb-classrooms';
    else if (loc.includes('kaushalya') || loc.includes('lab')) ws.venueId = 'venue-kb-labs';
    else if (loc.includes('b.ed')) ws.venueId = 'venue-bed-hall';
    else if (loc.includes('sai baba') || loc.includes('seminar') || loc.includes('hall')) ws.venueId = 'venue-sai-baba-hall';
    else ws.venueId = '';
    return ws;
  }

  window.CSHub.venues = {
    formatCapacity,
    findVenue,
    parseTimeMinutes,
    parseTimeRange,
    rangesOverlap,
    findConflicts,
    getAllConflicts,
    getUpcomingForVenue,
    renderVenueOptionsHtml,
    renderConflictBannerHtml,
    migrateWorkshopVenueId
  };
})();
