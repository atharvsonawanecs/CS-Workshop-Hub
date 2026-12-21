/* ==========================================================================
   CS WORKSHOP HUB — MODALS, DRAWERS, CALENDAR & INTERACTIVE FLOWS
   ========================================================================== */

window.CSHub = window.CSHub || {};

(function () {
  'use strict';

  const { esc, safeUrl, isValidLinkedInUrl, uid, formatINR, formatDateShort, statusBadgeClass, getYoutubeEmbedId, toast, copyText, openModal, closeModal } = window.CSHub.utils;
  const { icon } = window.CSHub.icons;
  const store = window.CSHub.store;

  function renderWorkflowStepper(currentStage, stages) {
    const idx = Math.max(0, stages.indexOf(currentStage));
    const pct = currentStage === 'Rejected' ? 100 : Math.round(((idx + 1) / Math.max(1, stages.length)) * 100);
    return `
      <div class="workflow-progress-bar" aria-hidden="true">
        <div class="workflow-progress-fill" style="width:${pct}%;${currentStage === 'Rejected' ? 'background:#B91C1C;' : ''}"></div>
      </div>
      <div class="workflow-stepper" aria-label="Workflow status">
        ${stages
          .map((st, i) => {
            let cls = '';
            if (currentStage === 'Rejected' && i === stages.length - 1) cls = 'is-rejected';
            else if (i < idx) cls = 'is-done';
            else if (i === idx) cls = 'is-current';
            return `<span class="wf-step ${cls}">${i < idx ? icon('check', 11) : ''}${esc(st)}</span>${i < stages.length - 1 ? '<span class="text-muted text-xs">→</span>' : ''}`;
          })
          .join('')}
      </div>
    `;
  }

  function openWorkshopDetail(workshopId) {
    const s = store.getState();
    const ws = s.workshops.find((w) => w.id === workshopId);
    if (!ws) return;
    const isSaved = s.savedWorkshops.includes(ws.id);
    const isRegistered = s.registeredWorkshops.includes(ws.id);
    const isCompared = s.compareList.includes(ws.id);
    const related = s.workshops.filter((w) => w.id !== ws.id && w.status === 'upcoming' && (w.category === ws.category || (w.careerGoals || []).some((g) => (ws.careerGoals || []).includes(g)))).slice(0, 3);
    const meetUrl = safeUrl(ws.meetingUrl);
    const isOnlineOrHybrid = ws.mode === 'Online' || ws.mode === 'Hybrid';
    const meetStatus = ws.cancelled ? 'Cancelled' : (ws.meetingStatus || (ws.status === 'past' ? 'Completed' : 'Scheduled'));
    const canViewMeetingSecret = isRegistered || ['principal', 'hod', 'faculty', 'admin'].includes(s.session.role);
    const canJoinNow = Boolean(meetUrl) && canViewMeetingSecret && meetStatus !== 'Completed' && meetStatus !== 'Cancelled';
    const V = window.CSHub.venues;
    const venueObj = V ? V.findVenue(s.venues, ws.venueId) : null;
    const conflicts = V ? V.findConflicts({ venueId: ws.venueId, date: ws.date, time: ws.time, excludeWorkshopId: ws.id }, s.workshops) : [];
    const canEditVenue = ['principal', 'hod', 'faculty', 'admin'].includes(s.session.role);

    openModal({
      title: ws.title,
      subtitle: `${ws.category} • ${ws.mode} • ${ws.level}`,
      size: 'lg',
      bodyHtml: `
        <div class="flex-row mb-3">
          <span class="badge ${ws.paymentType === 'Free' ? 'badge-green' : 'badge-amber'}">${esc(formatINR(ws.price))}</span>
          <span class="badge badge-sky">${esc(ws.mode)}${ws.platform && ws.platform !== 'On Campus' ? ` • ${esc(ws.platform)}` : ''}</span>
          <span class="badge ${statusBadgeClass(ws.approvalStatus)}">${esc(ws.approvalStatus)}</span>
          ${ws.certificate ? '<span class="badge badge-green">Certificate Included (Demo)</span>' : '<span class="badge badge-gray">No Certificate</span>'}
          <span class="badge badge-demo">Demo Listing</span>
        </div>

        <p class="text-sm text-muted mb-3">${esc(ws.fullDesc)}</p>

        <div class="card card-flat mb-3" style="padding:1rem;">
          <div class="grid-3" style="gap:0.75rem;font-size:0.83rem;">
            <div><strong style="display:block;color:var(--slate-gray);font-size:0.71rem;text-transform:uppercase;">Schedule</strong>${esc(ws.dateDisplay || formatDateShort(ws.date))}<br><span class="text-muted">${esc(ws.time)}</span></div>
            <div><strong style="display:block;color:var(--slate-gray);font-size:0.71rem;text-transform:uppercase;">Duration & Language</strong>${esc(ws.duration)}<br><span class="text-muted">${esc(ws.language || 'English')}</span></div>
            <div><strong style="display:block;color:var(--slate-gray);font-size:0.71rem;text-transform:uppercase;">Venue / Platform</strong>${esc(venueObj ? venueObj.name : ws.location)}</div>
            <div><strong style="display:block;color:var(--slate-gray);font-size:0.71rem;text-transform:uppercase;">Speaker / Trainer</strong>${esc(ws.speaker)}</div>
            <div><strong style="display:block;color:var(--slate-gray);font-size:0.71rem;text-transform:uppercase;">Demo Seat Limit</strong>${esc(ws.enrolledDemo || 0)} / ${esc(ws.capacity)} demo seats</div>
            <div><strong style="display:block;color:var(--slate-gray);font-size:0.71rem;text-transform:uppercase;">Deadline</strong>${esc(ws.deadline || 'TBA')}</div>
          </div>
        </div>

        <div class="card mb-3" style="padding:1rem;border-left:4px solid var(--deep-navy);">
          <div class="flex-between mb-2">
            <h3 style="font-size:0.94rem;">${icon('building', 15)} Campus Venue Details</h3>
            <div class="flex-row">
              <span class="badge badge-demo">Demo Scheduling Data</span>
              ${canEditVenue ? `<button type="button" class="btn btn-outline btn-xs" id="ws-modal-edit-venue">${icon('edit', 12)} Edit Venue / Slot</button>` : ''}
            </div>
          </div>
          ${venueObj ? `
            <div class="grid-2" style="gap:0.55rem 1rem;font-size:0.83rem;">
              <div><strong>Venue Name:</strong> ${esc(venueObj.name)}</div>
              <div><strong>Venue Type:</strong> ${esc(venueObj.type)}</div>
              <div><strong>Location:</strong> ${esc(venueObj.location)}</div>
              <div><strong>Capacity:</strong> ${esc(V.formatCapacity(venueObj.capacity))}</div>
              <div style="grid-column:1 / -1;"><strong>Availability:</strong> <span class="badge badge-amber">${esc(venueObj.availability || 'Subject to Confirmation (Demo)')}</span></div>
            </div>
          ` : `
            <p class="text-sm text-muted">${ws.mode === 'Online' ? `Online session via <strong>${esc(ws.platform || 'Online Platform')}</strong> — no campus room required.` : `${esc(ws.location)} — campus venue not yet assigned.`}</p>
          `}
          ${conflicts.length ? `<div class="mt-2">${V.renderConflictBannerHtml(conflicts)}</div>` : ''}
        </div>

        <div class="grid-2 mb-3">
          <div class="card" style="padding:1rem;">
            <h3 style="font-size:0.94rem;margin-bottom:0.5rem;">Key Topics Covered</h3>
            <ul style="padding-left:1.1rem;font-size:0.84rem;color:var(--slate-gray);display:flex;flex-direction:column;gap:0.3rem;">
              ${(ws.topics || []).map((t) => `<li>${esc(t)}</li>`).join('')}
            </ul>
            ${(ws.skills || []).length ? `<div class="tag-list mt-2">${ws.skills.map((sk) => `<span class="tag">${esc(sk)}</span>`).join('')}</div>` : ''}
          </div>
          <div class="card" style="padding:1rem;">
            <h3 style="font-size:0.94rem;margin-bottom:0.5rem;">Fee Breakdown & Inclusions (Demo)</h3>
            <p class="text-sm text-muted mb-2">${esc(ws.feeBreakdown)}</p>
            <ul style="padding-left:1.1rem;font-size:0.82rem;color:var(--charcoal);display:flex;flex-direction:column;gap:0.22rem;">
              ${(ws.inclusions || []).map((inc) => `<li>${esc(inc)}</li>`).join('')}
            </ul>
            <p class="text-xs text-muted mt-2"><strong>Refund policy (demo):</strong> ${esc(ws.refundPolicy)}</p>
          </div>
        </div>

        ${isOnlineOrHybrid ? `
          <div class="card mb-3" style="padding:1rem;border-left:4px solid var(--cyan-accent);">
            <div class="flex-between mb-2">
              <h3 style="font-size:0.94rem;">${icon('video', 15)} Online Meeting Access (${esc(ws.mode)})</h3>
              <div class="flex-row">
                <span class="badge ${statusBadgeClass(meetStatus === 'Live' ? 'Live Now' : meetStatus)}">${esc(meetStatus)}</span>
                <span class="badge badge-sky">${esc(ws.platform || 'Online Platform')}</span>
                ${canEditVenue ? `<button type="button" class="btn btn-outline btn-xs" id="ws-modal-manage-meet">${icon('edit', 12)} Manage Meeting</button>` : ''}
              </div>
            </div>
            ${ws.mode === 'Hybrid' ? `<p class="text-xs text-muted mb-2"><strong>Physical Venue:</strong> ${esc(venueObj ? venueObj.name : ws.location)} &nbsp;•&nbsp; <strong>Online Platform:</strong> ${esc(ws.platform || 'Google Meet')}</p>` : ''}
            ${canViewMeetingSecret ? (
              meetStatus === 'Cancelled'
                ? '<div class="notice-banner notice-banner--danger" style="padding:0.65rem 0.85rem;"><div>This online meeting has been <strong>Cancelled</strong>.</div></div>'
                : meetStatus === 'Completed'
                  ? '<div class="notice-banner" style="padding:0.65rem 0.85rem;"><div>This meeting has ended (<strong>Completed</strong>).</div></div>'
                  : meetUrl
                    ? `
                      <div class="flex-row mb-2">
                        <a href="${esc(meetUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-xs">${icon('externalLink', 13)} Join Meeting (${esc(ws.platform || 'Link')})</a>
                        <span class="badge badge-demo">Registered / Authorized Access</span>
                      </div>
                      ${ws.meetingInstructions ? `<p class="text-xs text-muted"><strong>Instructions:</strong> ${esc(ws.meetingInstructions)}</p>` : ''}
                      ${ws.meetingAccessNote ? `<p class="text-xs mt-1"><strong>Private Access Note / Passcode (Demo):</strong> <span class="mono">${esc(ws.meetingAccessNote)}</span></p>` : ''}
                    `
                    : `<p class="text-xs text-muted">Meeting link is not yet available. Authorized faculty can add a valid link via <strong>Manage Meeting</strong>.</p>`
            ) : `
              <div class="notice-banner notice-banner--amber" style="padding:0.65rem 0.85rem;">
                ${icon('shield', 16)}
                <div class="text-xs"><strong>Privacy Protection (Demo):</strong> Meeting URL, instructions, and optional access passcode are hidden from unregistered visitors. Register in demo mode to view them inside <strong>My Registrations</strong>.</div>
              </div>
            `}
          </div>
        ` : ''}

        <div class="mb-3">
          <h3 style="font-size:0.88rem;margin-bottom:0.5rem;">Approval Workflow History (Demo)</h3>
          ${renderWorkflowStepper(ws.approvalStatus, window.CSHub.DATA.constants.approvalStages)}
          <div class="mt-2" style="display:flex;flex-direction:column;gap:0.35rem;">
            ${(ws.approvalHistory || []).map((h) => `<div class="text-xs text-muted"><strong>${esc(h.stage)}</strong> • ${esc(h.actor)} — ${esc(h.note)}</div>`).join('')}
          </div>
        </div>

        <div class="flex-row mb-3" style="padding-top:0.85rem;border-top:1px solid var(--border-gray);">
          ${ws.status === 'upcoming' && ws.approvalStatus === 'Published' ? (
            isRegistered
              ? `<button type="button" class="btn btn-danger-outline btn-sm" id="ws-modal-cancel-reg">${icon('x', 14)} Cancel Registration (Demo)</button>`
              : `<button type="button" class="btn btn-primary btn-sm" id="ws-modal-reg">${icon('checkCircle', 15)} ${(window.CSHub.engine && window.CSHub.engine.seatsRemaining(ws) <= 0) ? 'Join Waitlist (Demo)' : 'Register (Demo Mode)'}</button>`
          ) : (ws.status !== 'upcoming' ? '<span class="badge badge-gray">Completed Archive Session</span>' : `<span class="badge badge-amber">Status: ${esc(ws.approvalStatus)}</span>`)}
          ${ws.status === 'upcoming' ? `<button type="button" class="btn btn-soft btn-sm" id="ws-modal-remind">${icon('bell', 15)} Set Reminder</button>` : ''}
          <button type="button" class="btn btn-outline btn-sm" id="ws-modal-save">${icon('bookmark', 15)} ${isSaved ? 'Saved' : 'Save Workshop'}</button>
          <button type="button" class="btn btn-outline btn-sm" id="ws-modal-compare">${icon('columns', 15)} ${isCompared ? 'Remove from Compare' : 'Add to Compare'}</button>
          <button type="button" class="btn btn-ghost btn-sm" id="ws-modal-fb">${icon('star', 15)} Leave Demo Feedback</button>
          ${canEditVenue ? `<button type="button" class="btn btn-outline btn-sm" id="ws-modal-edit-full">${icon('edit', 14)} Edit Workshop</button>` : ''}
        </div>

        ${related.length ? `
          <div style="padding-top:0.85rem;border-top:1px solid var(--border-gray);">
            <h3 style="font-size:0.9rem;margin-bottom:0.65rem;">Related Workshops</h3>
            <div class="grid-3" style="gap:0.75rem;">
              ${related.map((r) => `
                <button type="button" class="card card-interactive" style="padding:0.8rem;text-align:left;cursor:pointer;" data-open-workshop="${esc(r.id)}">
                  <span class="badge badge-sky mb-1">${esc(r.category)}</span>
                  <div class="fw-700 text-sm" style="color:var(--charcoal);">${esc(r.title)}</div>
                  <div class="text-xs text-muted mt-1">${esc(formatINR(r.price))} • ${esc(r.mode)}</div>
                </button>
              `).join('')}
            </div>
          </div>
        ` : ''}
      `,
      onMount(body) {
        const regBtn = body.querySelector('#ws-modal-reg');
        if (regBtn) {
          regBtn.addEventListener('click', () => openRegistrationModal(ws.id));
        }
        const cancelRegBtn = body.querySelector('#ws-modal-cancel-reg');
        if (cancelRegBtn && window.CSHub.engine) {
          cancelRegBtn.addEventListener('click', () => {
            window.CSHub.utils.confirmAction('Cancel Demo Registration?', `Cancel your registration for "${ws.title}"? If waitlisted learners exist, the first will be auto-promoted.`, () => {
              const res = window.CSHub.engine.cancelWorkshopRegistration(ws.id);
              toast(res.promoted ? `Cancelled. Promoted ${res.promoted.studentName} from waitlist (demo).` : 'Registration cancelled locally.', 'info');
              closeModal();
              window.CSHub.app.rerender();
            }, 'Cancel Registration', true);
          });
        }
        const editFullBtn = body.querySelector('#ws-modal-edit-full');
        if (editFullBtn) {
          editFullBtn.addEventListener('click', () => openWorkshopEditorModal(ws.id));
        }
        const editVenueBtn = body.querySelector('#ws-modal-edit-venue');
        if (editVenueBtn) {
          editVenueBtn.addEventListener('click', () => openWorkshopScheduleModal(ws.id));
        }
        const manageMeetBtn = body.querySelector('#ws-modal-manage-meet');
        if (manageMeetBtn) {
          manageMeetBtn.addEventListener('click', () => openMeetingManagerModal(ws.id));
        }
        const remWsBtn = body.querySelector('#ws-modal-remind');
        if (remWsBtn && window.CSHub.calendar) {
          remWsBtn.addEventListener('click', () => window.CSHub.calendar.openReminderModal(ws.id));
        }
        body.querySelector('#ws-modal-save').addEventListener('click', (e) => {
          const added = store.toggleInArray('savedWorkshops', ws.id);
          e.currentTarget.innerHTML = `${icon('bookmark', 15)} ${added ? 'Saved' : 'Save Workshop'}`;
          toast(added ? 'Saved to your local demo bookmarks.' : 'Removed from saved workshops.', 'success');
          if (window.CSHub.app && window.CSHub.app.rerender) window.CSHub.app.rerender();
        });
        body.querySelector('#ws-modal-compare').addEventListener('click', (e) => {
          const list = store.getState().compareList;
          if (!list.includes(ws.id) && list.length >= 3) {
            toast('Compare up to 3 workshops at a time.', 'warning');
            return;
          }
          const added = store.toggleInArray('compareList', ws.id);
          e.currentTarget.innerHTML = `${icon('columns', 15)} ${added ? 'Remove from Compare' : 'Add to Compare'}`;
          toast(added ? 'Added to comparison tray.' : 'Removed from comparison tray.', 'info');
          window.CSHub.app.updateCompareDock();
        });
        body.querySelector('#ws-modal-fb').addEventListener('click', () => openWorkshopFeedbackModal(ws.title));
      }
    });
  }

  function openRegistrationModal(preselectedId = '') {
    const s = store.getState();
    const upcoming = s.workshops.filter((w) => w.status === 'upcoming');
    const selectedWs = upcoming.find((w) => w.id === preselectedId) || upcoming[0];
    if (!selectedWs) return;

    openModal({
      title: 'Workshop Registration (Demo Prototype)',
      subtitle: 'Local browser validation only — no data is sent to a server and no real payment is processed.',
      bodyHtml: `
        <div class="notice-banner notice-banner--amber mb-3">
          ${icon('info', 18)}
          <div><strong>Important:</strong> Never enter real passwords or payment card details. Official Sangamner College Google Form registration link will be attached once published.</div>
        </div>
        <form id="modal-reg-form" novalidate>
          <div class="form-grid">
            <div class="form-group form-full">
              <label class="form-label" for="mr-workshop">Selected Workshop <span class="req">*</span></label>
              <select id="mr-workshop" class="form-control">
                ${upcoming.map((w) => `<option value="${esc(w.id)}" ${w.id === selectedWs.id ? 'selected' : ''}>${esc(w.title)} — ${esc(formatINR(w.price))} (${esc(w.mode)})</option>`).join('')}
              </select>
            </div>
            <div class="form-group form-full">
              <label class="form-label" for="mr-name">Full Name <span class="req">*</span></label>
              <input id="mr-name" type="text" class="form-control" value="${esc(s.studentProfile.studentName !== 'Demo Student Explorer' ? s.studentProfile.studentName : '')}" placeholder="e.g. Aarav Kulkarni (Demo)" required>
              <span class="error-msg" id="mr-name-err"></span>
            </div>
            <div class="form-group">
              <label class="form-label" for="mr-email">Email Address <span class="req">*</span></label>
              <input id="mr-email" type="email" class="form-control" placeholder="student@example.edu" required>
              <span class="error-msg" id="mr-email-err"></span>
            </div>
            <div class="form-group">
              <label class="form-label" for="mr-phone">Mobile Number <span class="req">*</span></label>
              <input id="mr-phone" type="tel" class="form-control" placeholder="10-digit demo mobile" required>
              <span class="error-msg" id="mr-phone-err"></span>
            </div>
            <div class="form-group">
              <label class="form-label" for="mr-course">Course / Academic Year <span class="req">*</span></label>
              <select id="mr-course" class="form-control">
                ${window.CSHub.DATA.constants.courses.map((c) => `<option value="${esc(c)}" ${c === s.studentProfile.course ? 'selected' : ''}>${esc(c)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="mr-roll">Roll Number <span class="req">*</span></label>
              <input id="mr-roll" type="text" class="form-control" placeholder="e.g. DEMO-204" required>
              <span class="error-msg" id="mr-roll-err"></span>
            </div>
          </div>
          <div id="mr-fee-box" class="card card-flat mt-3" style="padding:0.85rem;"></div>
          <div class="flex-row mt-3" style="justify-content:flex-end;">
            <button type="button" class="btn btn-outline btn-sm" data-close-modal>Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">${icon('checkCircle', 15)} Validate & Save Demo Registration</button>
          </div>
        </form>
      `,
      onMount(body) {
        const select = body.querySelector('#mr-workshop');
        const feeBox = body.querySelector('#mr-fee-box');
        function updateFee() {
          const w = upcoming.find((x) => x.id === select.value);
          if (!w) return;
          feeBox.innerHTML = `
            <div class="flex-between">
              <span class="text-sm fw-600">Demo Payment Status</span>
              <span class="badge ${w.paymentType === 'Free' ? 'badge-green' : 'badge-amber'}">${w.paymentType === 'Free' ? 'FREE • ₹0' : `${esc(formatINR(w.price))} • Demo Only (Unpaid Simulation)`}</span>
            </div>
            <p class="text-xs text-muted mt-1">${esc(w.feeBreakdown)}</p>
          `;
        }
        updateFee();
        select.addEventListener('change', updateFee);

        body.querySelector('#modal-reg-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const name = body.querySelector('#mr-name').value.trim();
          const email = body.querySelector('#mr-email').value.trim();
          const phone = body.querySelector('#mr-phone').value.replace(/[\s-]/g, '');
          const course = body.querySelector('#mr-course').value;
          const roll = body.querySelector('#mr-roll').value.trim();
          const wsId = select.value;
          const ws = upcoming.find((x) => x.id === wsId);
          let ok = true;

          body.querySelector('#mr-name-err').textContent = name.length < 3 ? 'Enter at least 3 characters.' : '';
          if (name.length < 3) ok = false;
          body.querySelector('#mr-email-err').textContent = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? '' : 'Enter a valid email address.';
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) ok = false;
          body.querySelector('#mr-phone-err').textContent = /^[6-9]\d{9}$/.test(phone) ? '' : 'Enter a valid 10-digit Indian mobile number.';
          if (!/^[6-9]\d{9}$/.test(phone)) ok = false;
          body.querySelector('#mr-roll-err').textContent = roll ? '' : 'Enter a roll number.';
          if (!roll) ok = false;
          if (!ok) return;

          const eng = window.CSHub.engine;
          if (eng) {
            const res = eng.registerForWorkshop(wsId, { studentName: name, course, roll });
            if (!res.ok) {
              toast(res.reason, 'warning');
              return;
            }
            toast(res.waitlisted ? `Workshop full — added to demo waitlist (#${res.position}).` : `Registered! ${res.seatsLeft} demo seat(s) left.`, 'success');
          } else {
            const st = store.getState();
            if (!st.registeredWorkshops.includes(wsId)) st.registeredWorkshops.push(wsId);
            store.save();
            toast('Local demo registration saved.', 'success');
          }
          closeModal();
          window.CSHub.app.rerender();
        });
      }
    });
  }

  function openWorkshopFeedbackModal(defaultTopic = '') {
    let rating = 5;
    openModal({
      title: 'Submit Demo Workshop Feedback',
      subtitle: 'Saved locally in your browser as demonstration feedback.',
      size: 'sm',
      bodyHtml: `
        <form id="ws-fb-form" novalidate>
          <div class="form-group mb-2">
            <label class="form-label" for="wfb-name">Name / Class</label>
            <input id="wfb-name" class="form-control" placeholder="e.g. Demo Student — SY BCS" required>
          </div>
          <div class="form-group mb-2">
            <label class="form-label" for="wfb-topic">Workshop Topic</label>
            <input id="wfb-topic" class="form-control" value="${esc(defaultTopic)}" required>
          </div>
          <div class="form-group mb-2">
            <span class="form-label">Rating</span>
            <div class="star-rating-input" id="wfb-stars">
              ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star-btn is-selected" data-star="${n}" aria-label="${n} stars">★</button>`).join('')}
            </div>
          </div>
          <div class="form-group mb-3">
            <label class="form-label" for="wfb-comment">Comments</label>
            <textarea id="wfb-comment" class="form-control" placeholder="Share helpful feedback..." required></textarea>
          </div>
          <button type="submit" class="btn btn-primary w-full btn-sm">Add Demo Feedback</button>
        </form>
      `,
      onMount(body) {
        const btns = body.querySelectorAll('#wfb-stars .star-btn');
        btns.forEach((b) => {
          b.addEventListener('click', () => {
            rating = Number(b.dataset.star);
            btns.forEach((x) => x.classList.toggle('is-selected', Number(x.dataset.star) <= rating));
          });
        });
        body.querySelector('#ws-fb-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const name = body.querySelector('#wfb-name').value.trim();
          const topic = body.querySelector('#wfb-topic').value.trim();
          const comment = body.querySelector('#wfb-comment').value.trim();
          if (name.length < 2 || !topic || comment.length < 6) {
            toast('Please complete all fields (minimum 6 chars comment).', 'warning');
            return;
          }
          store.getState().feedback.unshift({ id: uid('fb'), name: `${name} (Demo)`, workshop: topic, rating, comment });
          store.save();
          toast('Demo feedback added to local preview.', 'success');
          closeModal();
          window.CSHub.app.rerender();
        });
      }
    });
  }

  function openCompareModal() {
    const s = store.getState();
    const list = s.compareList.map((id) => s.workshops.find((w) => w.id === id)).filter(Boolean);
    if (list.length === 0) {
      toast('Select at least 1–3 workshops to compare.', 'info');
      return;
    }
    const rows = [
      { label: 'Academic Domain', fn: (w) => w.domain || 'Computer Science' },
      { label: 'Topic / Category', fn: (w) => w.category },
      { label: 'Fee (Demo)', fn: (w) => formatINR(w.price) },
      { label: 'Mode & Platform', fn: (w) => `${w.mode}${w.platform !== 'On Campus' ? ` (${w.platform})` : ''}` },
      { label: 'Skill Level', fn: (w) => w.level },
      { label: 'Duration', fn: (w) => w.duration },
      { label: 'Certificate (Demo)', fn: (w) => (w.certificate ? 'Yes' : 'No') },
      { label: 'Language', fn: (w) => w.language || 'English' },
      { label: 'Venue', fn: (w) => w.location },
      { label: 'Skills', fn: (w) => (w.skills || []).join(', ') }
    ];

    openModal({
      title: 'Workshop Comparison',
      subtitle: `Comparing ${list.length} selected track(s) side-by-side (Demo Data).`,
      size: 'lg',
      bodyHtml: `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Attribute</th>
                ${list.map((w) => `<th>${esc(w.title)} <button type="button" class="btn btn-ghost btn-xs" data-rm-compare="${esc(w.id)}" aria-label="Remove">${icon('x', 12)}</button></th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${rows.map((r) => `<tr><td class="fw-600">${esc(r.label)}</td>${list.map((w) => `<td>${esc(r.fn(w))}</td>`).join('')}</tr>`).join('')}
            </tbody>
          </table>
        </div>
        <div class="flex-row mt-3" style="justify-content:flex-end;">
          <button type="button" class="btn btn-outline btn-sm" id="clear-compare-btn">Clear Comparison</button>
          <button type="button" class="btn btn-primary btn-sm" data-close-modal>Done</button>
        </div>
      `,
      onMount(body) {
        body.querySelectorAll('[data-rm-compare]').forEach((btn) => {
          btn.addEventListener('click', () => {
            store.toggleInArray('compareList', btn.dataset.rmCompare);
            window.CSHub.app.updateCompareDock();
            if (store.getState().compareList.length) openCompareModal();
            else closeModal();
          });
        });
        body.querySelector('#clear-compare-btn').addEventListener('click', () => {
          store.getState().compareList = [];
          store.save();
          window.CSHub.app.updateCompareDock();
          closeModal();
        });
      }
    });
  }

  function openProjectDetail(projectId) {
    const s = store.getState();
    const p = s.projects.find((x) => x.id === projectId);
    if (!p) return;
    const liked = s.appreciatedProjects.includes(p.id);
    const saved = s.savedProjects.includes(p.id);
    const gh = safeUrl(p.github);
    const live = safeUrl(p.liveDemo);

    openModal({
      title: p.title,
      subtitle: `${p.category} • ${p.course} • Demo Project Showcase`,
      size: 'lg',
      bodyHtml: `
        ${(p.visualKey && window.CSHub.visuals)
          ? `<div class="card-media card-media--svg mb-3" style="border-radius:var(--radius-md);overflow:hidden;border:1px solid var(--border-gray);">${window.CSHub.visuals.topicIllustration(p.visualKey, p.title)}</div>`
          : `<img loading="lazy" decoding="async" src="${esc(p.image || 'assets/images/project-ai-research.jpg')}" alt="${esc(p.title)}" style="width:100%;max-height:260px;object-fit:cover;border-radius:var(--radius-md);margin-bottom:1rem;border:1px solid var(--border-gray);">`}
        <div class="flex-row mb-3">
          <span class="badge ${statusBadgeClass(p.status)}">${esc(p.status)}</span>
          ${p.impactTag ? `<span class="badge badge-sky">${esc(p.impactTag)}</span>` : ''}
          <span class="badge badge-demo">Demo Project</span>
        </div>
        <div class="mb-3">
          <h3 style="font-size:0.86rem;margin-bottom:0.45rem;">Project Lifecycle</h3>
          ${renderWorkflowStepper(p.status, window.CSHub.DATA.constants.projectStatuses)}
        </div>
        <div class="grid-2 mb-3">
          <div class="card card-flat" style="padding:0.95rem;">
            <h3 style="font-size:0.9rem;margin-bottom:0.35rem;">Problem Statement</h3>
            <p class="text-sm text-muted">${esc(p.problem)}</p>
          </div>
          <div class="card card-flat" style="padding:0.95rem;">
            <h3 style="font-size:0.9rem;margin-bottom:0.35rem;">Proposed Solution</h3>
            <p class="text-sm text-muted">${esc(p.solution)}</p>
          </div>
        </div>
        <div class="grid-2 mb-3" style="font-size:0.85rem;">
          <div><strong>Team Members:</strong> ${esc((p.team || []).join(', '))}</div>
          <div><strong>Project Guide:</strong> ${esc(p.guide)}</div>
          <div class="tag-list" style="grid-column:1 / -1;">${(p.stack || []).map((st) => `<span class="tag">${esc(st)}</span>`).join('')}</div>
        </div>

        <div class="flex-row mb-3">
          <button type="button" class="btn ${liked ? 'btn-success' : 'btn-primary'} btn-sm" id="proj-like-btn">${icon('heart', 15)} Appreciate (${p.appreciations || 0})</button>
          <button type="button" class="btn btn-outline btn-sm" id="proj-save-btn">${icon('bookmark', 15)} ${saved ? 'Saved' : 'Save'}</button>
          <button type="button" class="btn btn-soft btn-sm" id="proj-req-mentor">${icon('userCheck', 15)} Request Mentor</button>
          <button type="button" class="btn btn-outline btn-sm" id="proj-req-collab">${icon('users', 15)} Request Collaboration</button>
          ${gh ? `<a href="${esc(gh)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">${icon('github', 15)} GitHub</a>` : '<span class="badge badge-gray">GitHub Link Pending</span>'}
          ${live ? `<a href="${esc(live)}" target="_blank" rel="noopener noreferrer" class="btn btn-soft btn-sm">${icon('externalLink', 15)} Live Demo</a>` : ''}
          <button type="button" class="btn btn-outline btn-sm" id="proj-share-li">${icon('linkedin', 15)} Share on LinkedIn</button>
          <button type="button" class="btn btn-outline btn-sm" id="proj-edit-btn">${icon('edit', 14)} Edit</button>
          ${['principal', 'hod', 'faculty', 'admin'].includes(s.session.role) ? `<button type="button" class="btn ${p.featured ? 'btn-success' : 'btn-navy'} btn-sm" id="proj-approve-wall">${icon('badgeCheck', 14)} ${p.featured ? 'On Innovation Wall ✓' : 'Approve for Wall'}</button>` : ''}
        </div>

        <div style="border-top:1px solid var(--border-gray);padding-top:1rem;">
          <h3 style="font-size:0.95rem;margin-bottom:0.65rem;">Mentor Reviews & Community Feedback</h3>
          <div id="proj-fb-list" style="display:flex;flex-direction:column;gap:0.55rem;margin-bottom:0.85rem;">
            ${(p.feedback || []).length ? p.feedback.map((f) => `<div class="card card-flat" style="padding:0.75rem;"><div class="flex-between"><strong class="text-xs">${esc(f.author)}</strong><span class="badge badge-sky">${esc(f.role)}</span></div><p class="text-sm text-muted mt-1">${esc(f.text)}</p></div>`).join('') : '<p class="text-xs text-muted">No mentor reviews yet. Add a demo review below.</p>'}
          </div>
          <form id="proj-fb-form" class="flex-row" style="align-items:stretch;">
            <input id="proj-fb-input" class="form-control" style="flex:1 1 220px;" placeholder="Add constructive peer or mentor feedback..." required>
            <button type="submit" class="btn btn-navy btn-sm">Post Review (Demo)</button>
          </form>
        </div>
      `,
      onMount(body) {
        body.querySelector('#proj-like-btn').addEventListener('click', (e) => {
          const added = store.toggleInArray('appreciatedProjects', p.id);
          p.appreciations = Math.max(0, (p.appreciations || 0) + (added ? 1 : -1));
          store.save();
          e.currentTarget.className = `btn ${added ? 'btn-success' : 'btn-primary'} btn-sm`;
          e.currentTarget.innerHTML = `${icon('heart', 15)} Appreciate (${p.appreciations})`;
          window.CSHub.app.rerender();
        });
        body.querySelector('#proj-save-btn').addEventListener('click', (e) => {
          const added = store.toggleInArray('savedProjects', p.id);
          e.currentTarget.innerHTML = `${icon('bookmark', 15)} ${added ? 'Saved' : 'Save'}`;
          toast(added ? 'Project saved locally.' : 'Project removed from saved.', 'info');
        });
        body.querySelector('#proj-req-mentor').addEventListener('click', () => {
          s.mentorshipRequests.unshift({
            id: uid('mr'), from: s.studentProfile.studentName, to: p.guide || 'CS Department Faculty (Demo)',
            topic: `Project mentorship for "${p.title}"`, status: 'Pending', date: new Date().toLocaleDateString('en-IN')
          });
          store.save();
          store.addNotification('Project Mentor Request (Demo)', `Requested mentorship for "${p.title}".`, 'info');
          if (window.CSHub.engine) window.CSHub.engine.logActivity({ category: 'Project', title: `Mentor requested: ${p.title}`, desc: 'Pending faculty/mentor review (demo).', route: 'projects' });
          if (window.CSHub.events) window.CSHub.events.emit('mentor:requested', { to: p.guide || 'Faculty', projectId: p.id });
          toast('Project mentorship request sent locally (demo).', 'success');
        });
        body.querySelector('#proj-req-collab').addEventListener('click', () => {
          store.addNotification('Collaboration Request Logged (Demo)', `Sent local collaboration interest for "${p.title}" (${p.domain || 'Computer Science'}).`, 'info');
          if (window.CSHub.engine) window.CSHub.engine.logActivity({ category: 'Project', title: `Collab requested: ${p.title}`, desc: `${s.studentProfile.studentName} expressed interest in collaborating (demo).`, route: 'projects' });
          toast(`Collaboration interest logged locally for "${p.title}" (demo).`, 'success');
        });
        body.querySelector('#proj-edit-btn').addEventListener('click', () => openProjectSubmitModal(p.id));
        const appWallBtn = body.querySelector('#proj-approve-wall');
        if (appWallBtn) {
          appWallBtn.addEventListener('click', () => {
            p.featured = !p.featured;
            if (p.featured) p.status = 'Showcase';
            store.save();
            store.addNotification(
              p.featured ? 'Project Approved for Innovation Wall (Demo)' : 'Project Removed from Wall (Demo)',
              `"${p.title}" ${p.featured ? 'now appears on the Innovation Wall & updates Leaderboard points.' : 'removed from Innovation Wall.'}`,
              'workshop'
            );
            if (window.CSHub.engine) {
              window.CSHub.engine.logActivity({ category: 'Project', title: p.featured ? `Wall Approved: ${p.title}` : `Wall Updated: ${p.title}`, desc: 'Innovation Wall & Leaderboard recalculated.', route: 'innovation-wall' });
              window.CSHub.engine.checkAchievementsAndScore(`Wall status updated: ${p.title}`);
            }
            if (window.CSHub.events) window.CSHub.events.emit(p.featured ? 'project:approved' : 'project:updated', { id: p.id });
            toast(p.featured ? 'Approved for Innovation Wall!' : 'Removed from Innovation Wall.', 'success');
            openProjectDetail(p.id);
            window.CSHub.app.rerender();
          });
        }
        body.querySelector('#proj-share-li').addEventListener('click', () => {
          const text = `Exploring "${p.title}" on CS Workshop Hub (Sangamner College Technofest 2026–27 demo showcase).`;
          copyText(text, 'LinkedIn share caption copied! Open LinkedIn manually to share (no auto-posting).');
        });
        body.querySelector('#proj-fb-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const txt = body.querySelector('#proj-fb-input').value.trim();
          if (txt.length < 4) return;
          const role = store.getState().session.role;
          const label = role === 'faculty' || role === 'hod' || role === 'principal' ? 'Faculty Reviewer (Demo)' : role === 'alumni' ? 'Alumni Mentor (Demo)' : 'Community Peer (Demo)';
          p.feedback = p.feedback || [];
          p.feedback.push({ author: label, role: role ? role.toUpperCase() : 'Demo', text: txt });
          store.save();
          store.addNotification('Project Feedback Added (Demo)', `${label} reviewed "${p.title}".`, 'info');
          if (window.CSHub.engine) window.CSHub.engine.logActivity({ category: 'Project', title: `Feedback added: ${p.title}`, desc: txt.slice(0, 90), route: 'projects' });
          toast('Review added locally.', 'success');
          openProjectDetail(p.id);
        });
      }
    });
  }

  function openProjectSubmitModal(editProjectId = '') {
    const existing = editProjectId ? store.getState().projects.find((x) => x.id === editProjectId) : null;
    openModal({
      title: existing ? 'Edit Student Project (Demo)' : 'Submit Student Project (Demo Mode)',
      subtitle: existing ? 'Updates project details across Showcase, Wall, Passport & Leaderboard.' : 'Adds your project to the local Project Showcase & Innovation Wall.',
      size: 'lg',
      bodyHtml: `
        <form id="proj-sub-form" class="form-grid" novalidate>
          <div class="form-group form-full">
            <label class="form-label" for="ps-title">Project Title <span class="req">*</span></label>
            <input id="ps-title" class="form-control" value="${esc(existing ? existing.title : '')}" placeholder="e.g. AgriSense Soil Note Tracker" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="ps-cat">Category</label>
            <select id="ps-cat" class="form-control">${window.CSHub.DATA.constants.projectCategories.map((c) => `<option ${existing && existing.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
          </div>
          <div class="form-group">
            <label class="form-label" for="ps-status">Lifecycle Status</label>
            <select id="ps-status" class="form-control">${window.CSHub.DATA.constants.projectStatuses.map((st) => `<option ${existing && existing.status === st ? 'selected' : ''}>${esc(st)}</option>`).join('')}</select>
          </div>
          <div class="form-group form-full">
            <label class="form-label" for="ps-short">Short Summary <span class="req">*</span></label>
            <input id="ps-short" class="form-control" value="${esc(existing ? existing.shortDesc : '')}" placeholder="1-sentence overview..." required>
          </div>
          <div class="form-group">
            <label class="form-label" for="ps-prob">Problem Statement</label>
            <textarea id="ps-prob" class="form-control" placeholder="What real issue does it address?">${esc(existing ? existing.problem : '')}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label" for="ps-sol">Proposed Solution</label>
            <textarea id="ps-sol" class="form-control" placeholder="How does your prototype solve it?">${esc(existing ? existing.solution : '')}</textarea>
          </div>
          <div class="form-group">
            <label class="form-label" for="ps-stack">Tech Stack (comma separated)</label>
            <input id="ps-stack" class="form-control" value="${esc(existing ? (existing.stack || []).join(', ') : '')}" placeholder="Python, HTML/CSS, JS">
          </div>
          <div class="form-group">
            <label class="form-label" for="ps-course">Course</label>
            <select id="ps-course" class="form-control">${window.CSHub.DATA.constants.courses.map((c) => `<option ${existing && existing.course === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
          </div>
          <div class="form-group">
            <label class="form-label" for="ps-team">Team Members</label>
            <input id="ps-team" class="form-control" value="${esc(existing ? (existing.team || []).join(', ') : '')}" placeholder="Demo Student A, Demo Student B">
          </div>
          <div class="form-group">
            <label class="form-label" for="ps-guide">Project Guide</label>
            <input id="ps-guide" class="form-control" value="${esc(existing ? existing.guide : '')}" placeholder="Faculty guide (optional)">
          </div>
          <div class="form-group">
            <label class="form-label" for="ps-gh">GitHub URL (optional https://)</label>
            <input id="ps-gh" class="form-control" value="${esc(existing ? existing.github || '' : '')}" placeholder="https://github.com/...">
          </div>
          <div class="form-group">
            <label class="form-label" for="ps-demo">Live Demo URL (optional https://)</label>
            <input id="ps-demo" class="form-control" value="${esc(existing ? existing.liveDemo || '' : '')}" placeholder="https://...">
          </div>
          <div class="form-full flex-between">
            ${existing ? '<button type="button" class="btn btn-danger-outline btn-sm" id="ps-delete-btn">Delete Project</button>' : '<span></span>'}
            <div class="flex-row">
              <button type="button" class="btn btn-outline btn-sm" data-close-modal>Cancel</button>
              <button type="submit" class="btn btn-primary btn-sm">${existing ? 'Save Changes' : 'Submit Demo Project'}</button>
            </div>
          </div>
        </form>
      `,
      onMount(body) {
        const delBtn = body.querySelector('#ps-delete-btn');
        if (delBtn && existing) {
          delBtn.addEventListener('click', () => {
            window.CSHub.utils.confirmAction('Delete Project?', `Delete "${existing.title}" from local demo storage?`, () => {
              store.getState().projects = store.getState().projects.filter((x) => x.id !== existing.id);
              store.save();
              if (window.CSHub.engine) window.CSHub.engine.checkAchievementsAndScore(`Deleted project: ${existing.title}`);
              if (window.CSHub.events) window.CSHub.events.emit('project:deleted', { id: existing.id });
              toast('Project deleted locally.', 'info');
              closeModal();
              window.CSHub.app.rerender();
            }, 'Delete', true);
          });
        }
        body.querySelector('#proj-sub-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const title = body.querySelector('#ps-title').value.trim();
          const shortDesc = body.querySelector('#ps-short').value.trim();
          if (title.length < 3 || shortDesc.length < 8) {
            toast('Please enter a project title and brief summary.', 'warning');
            return;
          }
          const payload = {
            title,
            category: body.querySelector('#ps-cat').value,
            status: body.querySelector('#ps-status').value,
            shortDesc,
            problem: body.querySelector('#ps-prob').value.trim() || 'Problem statement pending update.',
            solution: body.querySelector('#ps-sol').value.trim() || 'Solution details pending update.',
            stack: body.querySelector('#ps-stack').value.split(',').map((x) => x.trim()).filter(Boolean),
            team: body.querySelector('#ps-team').value.split(',').map((x) => x.trim()).filter(Boolean),
            guide: body.querySelector('#ps-guide').value.trim() || 'CS Department Guide (Pending)',
            course: body.querySelector('#ps-course').value,
            github: safeUrl(body.querySelector('#ps-gh').value),
            liveDemo: safeUrl(body.querySelector('#ps-demo').value)
          };
          if (existing) {
            Object.assign(existing, payload);
            store.addNotification('Project Updated (Demo)', `"${title}" updated locally.`, 'info');
            if (window.CSHub.engine) window.CSHub.engine.logActivity({ category: 'Project', title: `Updated: ${title}`, desc: `Status: ${payload.status}`, route: 'projects' });
            if (window.CSHub.events) window.CSHub.events.emit('project:updated', { id: existing.id });
            toast('Project updated locally!', 'success');
          } else {
            const createdProj = Object.assign({
              id: uid('proj'),
              featured: false,
              image: 'assets/images/project-ai-research.jpg',
              appreciations: 1,
              feedback: [],
              impactTag: 'Student Submission (Demo)',
              isUserCreated: true
            }, payload);
            store.getState().projects.unshift(createdProj);
            store.addNotification('New Demo Project Submitted', `"${title}" added to Showcase & Faculty review queue (+120 live demo pts!).`, 'info');
            if (window.CSHub.engine) {
              window.CSHub.engine.logActivity({ category: 'Project', title: `Submitted: ${title}`, desc: 'Pending Faculty approval for Innovation Wall.', route: 'projects' });
              window.CSHub.engine.checkAchievementsAndScore(`Submitted project: ${title}`);
            }
            if (window.CSHub.events) window.CSHub.events.emit('project:created', { id: createdProj.id });
            toast('Demo project submitted locally (+120 pts)!', 'success');
          }
          store.save();
          closeModal();
          window.CSHub.app.rerender();
        });
      }
    });
  }

  function openWorkshopEditorModal(wsId) {
    const s = store.getState();
    const ws = s.workshops.find((w) => w.id === wsId);
    if (!ws) return;
    openModal({
      title: 'Edit Workshop Details (Demo)',
      subtitle: 'Changes sync automatically across Marketplace, Calendar, Venue Schedules, Search & AI Finder.',
      size: 'lg',
      bodyHtml: `
        <form id="ws-edit-form" class="form-grid">
          <div class="form-group form-full"><label class="form-label" for="we-title">Workshop Name *</label><input id="we-title" class="form-control" value="${esc(ws.title)}" required></div>
          <div class="form-group"><label class="form-label" for="we-cat">Category</label><select id="we-cat" class="form-control">${s.categories.map((c) => `<option ${ws.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label" for="we-level">Skill Level</label><select id="we-level" class="form-control">${['Beginner', 'Intermediate', 'Advanced'].map((l) => `<option ${ws.level === l ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label" for="we-price">Fees (INR, 0 for Free)</label><input id="we-price" type="number" min="0" class="form-control" value="${esc(ws.price || 0)}"></div>
          <div class="form-group"><label class="form-label" for="we-cap">Demo Seat Capacity</label><input id="we-cap" type="number" min="1" class="form-control" value="${esc(ws.capacity || 60)}"></div>
          <div class="form-group"><label class="form-label" for="we-org">Organizer</label><input id="we-org" class="form-control" value="${esc(ws.organizer || '')}"></div>
          <div class="form-group"><label class="form-label" for="we-dead">Registration Deadline</label><input id="we-dead" class="form-control" value="${esc(ws.deadline || 'TBA')}"></div>
          <div class="form-group form-full"><label class="form-label" for="we-desc">Description *</label><textarea id="we-desc" class="form-control" required>${esc(ws.fullDesc || ws.shortDesc)}</textarea></div>
          <div class="form-full flex-between">
            <div class="flex-row" style="gap:0.4rem;">
              <label class="checkbox-row"><input id="we-cert" type="checkbox" ${ws.certificate ? 'checked' : ''}> Certificate (Demo)</label>
              ${ws.approvalStatus === 'Published' ? '<button type="button" class="btn btn-outline btn-xs" id="we-unpub">Unpublish to Draft</button>' : ''}
              <button type="button" class="btn btn-danger-outline btn-xs" id="we-del">Delete</button>
            </div>
            <div class="flex-row">
              <button type="button" class="btn btn-outline btn-sm" data-close-modal>Cancel</button>
              <button type="submit" class="btn btn-primary btn-sm">Save Workshop</button>
            </div>
          </div>
        </form>
      `,
      onMount(body) {
        const unpubBtn = body.querySelector('#we-unpub');
        if (unpubBtn && window.CSHub.engine) {
          unpubBtn.addEventListener('click', () => {
            window.CSHub.engine.unpublishWorkshop(ws.id, (s.session.role || 'demo').toUpperCase());
            toast('Workshop unpublished to Draft (removed from public views).', 'info');
            closeModal();
            window.CSHub.app.rerender();
          });
        }
        const delBtn = body.querySelector('#we-del');
        if (delBtn && window.CSHub.engine) {
          delBtn.addEventListener('click', () => {
            window.CSHub.utils.confirmAction('Delete Workshop?', `Permanently remove "${ws.title}" from this browser's demo data?`, () => {
              window.CSHub.engine.deleteWorkshop(ws.id, (s.session.role || 'demo').toUpperCase());
              toast('Workshop removed across all modules.', 'info');
              closeModal();
              window.CSHub.app.rerender();
            }, 'Delete', true);
          });
        }
        body.querySelector('#ws-edit-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const title = body.querySelector('#we-title').value.trim();
          const desc = body.querySelector('#we-desc').value.trim();
          if (title.length < 3 || desc.length < 8) return toast('Enter valid workshop title and description.', 'warning');
          const price = Math.max(0, Number(body.querySelector('#we-price').value || 0));
          Object.assign(ws, {
            title,
            category: body.querySelector('#we-cat').value,
            level: body.querySelector('#we-level').value,
            price,
            paymentType: price > 0 ? 'Paid' : 'Free',
            capacity: Math.max(1, Number(body.querySelector('#we-cap').value || 60)),
            organizer: body.querySelector('#we-org').value.trim() || 'Department of Computer Science',
            deadline: body.querySelector('#we-dead').value.trim() || 'TBA',
            shortDesc: desc.slice(0, 145),
            fullDesc: desc,
            certificate: body.querySelector('#we-cert').checked
          });
          store.save();
          store.addNotification('Event Updated (Demo)', `"${title}" details updated locally.`, 'schedule');
          if (window.CSHub.engine) window.CSHub.engine.logActivity({ category: 'Workshop', title: `Edited: ${title}`, desc: 'Updated workshop metadata across modules.', route: 'workshops' });
          if (window.CSHub.events) window.CSHub.events.emit('workshop:updated', { id: ws.id });
          toast('Workshop updated across all modules!', 'success');
          closeModal();
          window.CSHub.app.rerender();
        });
      }
    });
  }

  function openResourceModal(resId) {
    const s = store.getState();
    const res = s.learningResources.find((r) => r.id === resId);
    if (!res) return;
    s.recentlyViewedResources = [res.id, ...(Array.isArray(s.recentlyViewedResources) ? s.recentlyViewedResources.filter((id) => id !== res.id) : [])].slice(0, 4);
    store.save();
    const ytId = getYoutubeEmbedId(res.youtubeUrl);
    const ext = safeUrl(res.externalUrl);
    const saved = s.savedResources.includes(res.id);
    const related = s.learningResources.filter((r) => r.id !== res.id && r.category === res.category).slice(0, 2);

    openModal({
      title: res.title,
      subtitle: `${res.type} • ${res.category} • ${res.duration}`,
      size: 'lg',
      bodyHtml: `
        ${ytId
          ? `<div class="video-frame-wrap mb-3"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytId)}" title="${esc(res.title)}" allowfullscreen loading="lazy"></iframe></div>`
          : `
            <div class="notice-banner mb-3" style="align-items:center;">
              ${icon('video', 20)}
              <div>
                <strong>Demo Resource Slot — No External Video Configured</strong><br>
                <span class="text-xs">To avoid broken or invented video links, you can preview any authorized YouTube URL locally by pasting it below (stored only in your browser).</span>
              </div>
            </div>
            <div class="card-media card-media--svg mb-3" style="border-radius:var(--radius-md);overflow:hidden;border:1px solid var(--border-gray);">
              ${window.CSHub.visuals
                ? window.CSHub.visuals.topicIllustration(res.visualKey || res.category, res.title)
                : `<img loading="lazy" decoding="async" src="${esc(res.thumbnail || 'assets/images/cs-innovation-lab.jpg')}" alt="${esc(res.title)}">`}
            </div>
          `
        }
        <p class="text-sm text-muted mb-2">${esc(res.desc)}</p>
        <p class="text-xs text-muted mb-3"><strong>Speaker / Source:</strong> ${esc(res.speaker)}</p>
        <div class="flex-row mb-3">
          <button type="button" class="btn btn-outline btn-sm" id="res-save-btn">${icon('bookmark', 15)} ${saved ? 'Saved' : 'Save Resource'}</button>
          ${ext ? `<a href="${esc(ext)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">${icon('externalLink', 15)} Open Resource URL</a>` : '<span class="badge badge-demo">External file link pending</span>'}
        </div>
        <div class="card card-flat" style="padding:0.9rem;">
          <label class="form-label" for="res-yt-input">Attach YouTube URL (Optional Local Preview)</label>
          <div class="flex-row mt-1">
            <input id="res-yt-input" class="form-control" style="flex:1 1 220px;" value="${esc(res.youtubeUrl || '')}" placeholder="https://www.youtube.com/watch?v=...">
            <button type="button" class="btn btn-navy btn-sm" id="res-yt-save">Save Preview URL</button>
          </div>
        </div>
        ${related.length ? `
          <div class="mt-3">
            <h3 style="font-size:0.9rem;margin-bottom:0.5rem;">Related Learning Content</h3>
            <div class="grid-2">${related.map((r) => `<button type="button" class="card card-interactive" style="padding:0.75rem;text-align:left;cursor:pointer;" data-open-resource="${esc(r.id)}"><span class="badge badge-sky mb-1">${esc(r.type)}</span><div class="fw-600 text-sm">${esc(r.title)}</div></button>`).join('')}</div>
          </div>
        ` : ''}
      `,
      onMount(body) {
        body.querySelector('#res-save-btn').addEventListener('click', (e) => {
          const added = store.toggleInArray('savedResources', res.id);
          e.currentTarget.innerHTML = `${icon('bookmark', 15)} ${added ? 'Saved' : 'Save Resource'}`;
          toast(added ? 'Resource saved locally — progress updated.' : 'Resource removed from saved.', 'info');
          if (window.CSHub.app && window.CSHub.app.rerender) window.CSHub.app.rerender();
        });
        body.querySelector('#res-yt-save').addEventListener('click', () => {
          const raw = body.querySelector('#res-yt-input').value.trim();
          if (raw && !getYoutubeEmbedId(raw)) {
            toast('Please enter a valid YouTube URL (youtube.com or youtu.be).', 'warning');
            return;
          }
          res.youtubeUrl = raw;
          store.save();
          toast(raw ? 'YouTube embed URL saved locally.' : 'Video URL cleared.', 'success');
          openResourceModal(res.id);
        });
      }
    });
  }

  function openGuestInvitePreview(inv) {
    openModal({
      title: 'Guest Invitation Preview (No Email Sent)',
      subtitle: 'Static prototype preview — copy text to send via official institutional email when ready.',
      bodyHtml: `
        <div class="notice-banner notice-banner--amber mb-3">
          ${icon('mail', 18)}
          <div><strong>Demo Preview Only:</strong> This frontend prototype never sends real emails.</div>
        </div>
        <div class="card card-flat mb-3" style="padding:1.15rem;border-left:4px solid var(--royal-blue);">
          <div class="flex-between mb-2">
            <span class="badge badge-sky">${esc(inv.category || 'Guest Speaker')}</span>
            <span class="badge ${statusBadgeClass(inv.status)}">${esc(inv.status)}</span>
          </div>
          <h3 style="font-size:1.1rem;margin-bottom:0.35rem;">Invitation: ${esc(inv.topic)}</h3>
          <div class="text-xs text-muted mb-2">
            <strong>To:</strong> ${esc(inv.guestName)} (${esc(inv.organization || 'TBA')}) • <strong>Proposed:</strong> ${esc(inv.date)} • <strong>Duration:</strong> ${esc(inv.duration)} • <strong>Mode:</strong> ${esc(inv.mode)} (${esc(inv.provider)})
          </div>
          <p class="text-sm" style="white-space:pre-line;color:var(--charcoal);">${esc(inv.message)}</p>
        </div>
        <div class="flex-row" style="justify-content:flex-end;">
          <button type="button" class="btn btn-outline btn-sm" id="copy-inv-btn">${icon('copy', 14)} Copy Invitation Text</button>
          <button type="button" class="btn btn-primary btn-sm" data-close-modal>Close Preview</button>
        </div>
      `,
      onMount(body) {
        body.querySelector('#copy-inv-btn').addEventListener('click', () => {
          const text = `Subject: Invitation — ${inv.topic}\nTo: ${inv.guestName} (${inv.organization})\nDate: ${inv.date} | ${inv.duration} | ${inv.mode} (${inv.provider})\n\n${inv.message}`;
          copyText(text, 'Invitation text copied to clipboard.');
        });
      }
    });
  }

  function openCalendarModal(initialVenue = 'all') {
    const s = store.getState();
    const V = window.CSHub.venues;
    const events = [
      ...s.workshops.filter((w) => w.status === 'upcoming' && w.date).map((w) => {
        const vObj = V ? V.findVenue(s.venues, w.venueId) : null;
        return {
          date: w.date,
          time: w.time,
          venueId: w.venueId || '',
          venueLabel: vObj ? vObj.name : (w.mode === 'Online' ? 'Online' : w.location),
          title: w.title,
          type: 'Workshop',
          tone: '',
          action: () => openWorkshopDetail(w.id)
        };
      }),
      ...s.liveSessions.filter((l) => l.status !== 'Completed').map((l) => ({
        date: l.date,
        time: l.time,
        venueId: '',
        venueLabel: `Online (${l.provider})`,
        title: `${l.provider}: ${l.title}`,
        type: 'Live Session',
        tone: 'green',
        action: () => { closeModal(); window.CSHub.app.navigate('learning-hub', { tab: 'live' }); }
      })),
      ...s.guestInvitations.map((g) => ({
        date: g.date,
        time: g.duration,
        venueId: '',
        venueLabel: g.mode === 'Online' ? `Online (${g.provider})` : 'Campus (TBA)',
        title: `Guest: ${g.topic}`,
        type: 'Guest Session',
        tone: 'amber',
        action: () => openGuestInvitePreview(g)
      }))
    ];

    let viewYear = 2027;
    let viewMonth = 0; // Jan 2027
    let venueFilter = initialVenue;

    function renderCal(body) {
      const monthName = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
      const firstDay = new Date(viewYear, viewMonth, 1).getDay();
      const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
      const monthEvents = events.filter((ev) => {
        const d = new Date(ev.date);
        if (Number.isNaN(d.getTime()) || d.getFullYear() !== viewYear || d.getMonth() !== viewMonth) return false;
        if (venueFilter === 'online') return !ev.venueId;
        if (venueFilter !== 'all') return ev.venueId === venueFilter;
        return true;
      });
      const allConflicts = V ? V.getAllConflicts(s.workshops, s.venues).filter((c) => {
        const d = new Date(c.date);
        if (Number.isNaN(d.getTime()) || d.getFullYear() !== viewYear || d.getMonth() !== viewMonth) return false;
        if (venueFilter !== 'all' && venueFilter !== 'online') return c.venueId === venueFilter;
        return true;
      }) : [];

      const cells = [];
      for (let i = 0; i < firstDay; i++) cells.push('<div class="cal-cell cal-cell--empty"></div>');
      for (let day = 1; day <= daysInMonth; day++) {
        const key = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const dayEvs = monthEvents.filter((e) => e.date === key);
        cells.push(`
          <div class="cal-cell">
            <strong class="text-xs">${day}</strong>
            ${dayEvs.map((e, i) => `<button type="button" class="cal-event-dot ${e.tone ? `cal-event-dot--${e.tone}` : ''}" style="border:none;text-align:left;width:100%;" data-cal-ev="${key}|${i}" title="${esc(e.title)} — ${esc(e.venueLabel)}">${esc(e.title)}</button>`).join('')}
          </div>
        `);
      }

      body.innerHTML = `
        <div class="flex-between mb-3" style="gap:0.75rem;">
          <div class="flex-row">
            <button type="button" class="btn btn-outline btn-xs" id="cal-prev">${icon('arrowLeft', 14)} Prev</button>
            <strong style="font-family:var(--font-display);font-size:1.05rem;">${esc(monthName)}</strong>
            <button type="button" class="btn btn-outline btn-xs" id="cal-next">Next ${icon('arrowRight', 14)}</button>
          </div>
          <div class="flex-row">
            <select id="cal-venue-filter" class="form-control filter-select filter-select--compact" aria-label="Filter calendar by campus venue">
              <option value="all" ${venueFilter === 'all' ? 'selected' : ''}>All Venues & Online</option>
              <option value="online" ${venueFilter === 'online' ? 'selected' : ''}>Online / No Campus Venue</option>
              ${(s.venues || []).map((v) => `<option value="${esc(v.id)}" ${venueFilter === v.id ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}
            </select>
            <span class="badge badge-demo">Demo Dates</span>
          </div>
        </div>
        ${allConflicts.length ? `
          <div class="notice-banner notice-banner--danger mb-3">
            ${icon('alertTriangle', 17)}
            <div><strong>${allConflicts.length} Demo Venue Conflict(s) This Month:</strong> ${allConflicts.map((c) => `${esc(c.venueName)} on ${esc(c.date)} (${esc(c.first.title)} & ${esc(c.second.title)})`).join('; ')}</div>
          </div>
        ` : ''}
        <div class="calendar-scroll mb-3">
          <div class="calendar-grid">
            ${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => `<div class="cal-day-head">${d}</div>`).join('')}
            ${cells.join('')}
          </div>
        </div>
        <div class="flex-between text-xs text-muted">
          <div class="flex-row">
            <span class="cal-event-dot" style="cursor:default;">Workshop</span>
            <span class="cal-event-dot cal-event-dot--green" style="cursor:default;">Live Session</span>
            <span class="cal-event-dot cal-event-dot--amber" style="cursor:default;">Guest Session</span>
          </div>
          <span>Showing ${monthEvents.length} event(s)</span>
        </div>
        <p class="text-xs text-muted mt-2">All dates and venue assignments shown are tentative DEMO DATA until officially confirmed.</p>
      `;

      body.querySelector('#cal-prev').addEventListener('click', () => {
        viewMonth--;
        if (viewMonth < 0) { viewMonth = 11; viewYear--; }
        renderCal(body);
      });
      body.querySelector('#cal-next').addEventListener('click', () => {
        viewMonth++;
        if (viewMonth > 11) { viewMonth = 0; viewYear++; }
        renderCal(body);
      });
      body.querySelector('#cal-venue-filter').addEventListener('change', (e) => {
        venueFilter = e.target.value;
        renderCal(body);
      });
      body.querySelectorAll('[data-cal-ev]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const [key, idx] = btn.dataset.calEv.split('|');
          const matches = monthEvents.filter((e) => e.date === key);
          if (matches[Number(idx)]) matches[Number(idx)].action();
        });
      });
    }

    openModal({
      title: 'Event Calendar',
      subtitle: 'Filter by official campus venue • Workshops, live sessions, and guest slots (DEMO DATA).',
      size: 'lg',
      bodyHtml: '<div id="cal-host"></div>',
      onMount(body) { renderCal(body); }
    });
  }

  function openWorkshopScheduleModal(workshopId) {
    const s = store.getState();
    const V = window.CSHub.venues;
    const ws = s.workshops.find((w) => w.id === workshopId);
    if (!ws || !V) return;

    openModal({
      title: 'Edit Venue & Schedule Slot (Demo)',
      subtitle: ws.title,
      bodyHtml: `
        <form id="ws-sched-form" class="form-grid">
          <div class="form-group">
            <label class="form-label" for="wsc-mode">Delivery Mode</label>
            <select id="wsc-mode" class="form-control">
              ${['Offline', 'Hybrid', 'Online'].map((m) => `<option ${ws.mode === m ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="wsc-venue">Campus Venue</label>
            <select id="wsc-venue" class="form-control">${V.renderVenueOptionsHtml(s.venues, ws.venueId || '', true)}</select>
          </div>
          <div class="form-group">
            <label class="form-label" for="wsc-date">Proposed Date</label>
            <input id="wsc-date" type="date" class="form-control" value="${esc(ws.date || '')}">
          </div>
          <div class="form-group">
            <label class="form-label" for="wsc-time">Time Slot (e.g. 10:00 AM – 01:00 PM)</label>
            <input id="wsc-time" class="form-control" value="${esc(ws.time || '')}" placeholder="10:00 AM – 01:00 PM">
          </div>
          <div id="wsc-venue-preview" class="form-full"></div>
          <div id="wsc-conflict-box" class="form-full"></div>
          <div class="form-full flex-row" style="justify-content:flex-end;">
            <button type="button" class="btn btn-outline btn-sm" data-close-modal>Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Save Venue & Schedule (Demo)</button>
          </div>
        </form>
      `,
      onMount(body) {
        const modeEl = body.querySelector('#wsc-mode');
        const venueEl = body.querySelector('#wsc-venue');
        const dateEl = body.querySelector('#wsc-date');
        const timeEl = body.querySelector('#wsc-time');
        const prevEl = body.querySelector('#wsc-venue-preview');
        const confEl = body.querySelector('#wsc-conflict-box');

        function updatePreview() {
          const v = V.findVenue(s.venues, venueEl.value);
          prevEl.innerHTML = v
            ? `<div class="card card-flat" style="padding:0.75rem;font-size:0.8rem;"><strong>${esc(v.name)}</strong> • ${esc(v.type)}<br><span class="text-muted">${esc(v.location)} • Capacity: ${esc(V.formatCapacity(v.capacity))} • ${esc(v.availability)}</span></div>`
            : '<div class="text-xs text-muted">No campus room assigned (Online / TBA).</div>';
          const conflicts = V.findConflicts({ venueId: venueEl.value, date: dateEl.value, time: timeEl.value, excludeWorkshopId: ws.id }, s.workshops);
          confEl.innerHTML = V.renderConflictBannerHtml(conflicts);
        }

        updatePreview();
        [modeEl, venueEl, dateEl, timeEl].forEach((el) => el.addEventListener('change', updatePreview));
        timeEl.addEventListener('input', updatePreview);

        body.querySelector('#ws-sched-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const newMode = modeEl.value;
          const newVenueId = newMode === 'Online' ? '' : venueEl.value;
          const newDate = dateEl.value;
          const newTime = timeEl.value.trim() || ws.time;
          const v = V.findVenue(s.venues, newVenueId);
          const conflicts = V.findConflicts({ venueId: newVenueId, date: newDate, time: newTime, excludeWorkshopId: ws.id }, s.workshops);

          ws.mode = newMode;
          ws.venueId = newVenueId;
          ws.date = newDate;
          ws.dateDisplay = newDate ? `${newDate} (Demo)` : 'Dates TBA';
          ws.time = newTime;
          if (newMode === 'Online') {
            ws.location = `Online (${ws.platform && ws.platform !== 'On Campus' ? ws.platform : 'Google Meet'})`;
          } else if (v) {
            ws.location = newMode === 'Hybrid' ? `${v.name} + ${ws.platform && ws.platform !== 'On Campus' ? ws.platform : 'Online'}` : v.name;
          }
          store.save();
          if (conflicts.length) {
            store.addNotification('Demo Venue Conflict Detected', `"${ws.title}" overlaps with ${conflicts[0].title} at ${v ? v.name : 'selected venue'} on ${newDate}.`, 'warning');
            toast(`Saved with DEMO CONFLICT warning (${conflicts.length} overlap).`, 'warning');
          } else {
            toast('Venue and schedule updated locally (DEMO DATA).', 'success');
          }
          closeModal();
          window.CSHub.app.rerender();
        });
      }
    });
  }

  function openVenueEditorModal(venueId = '') {
    const s = store.getState();
    const existing = venueId ? s.venues.find((v) => v.id === venueId) : null;
    openModal({
      title: existing ? 'Edit Campus Venue (Demo)' : 'Add Campus Venue (Demo)',
      subtitle: 'Keep unknown details such as capacity or exact availability editable until officially confirmed.',
      bodyHtml: `
        <form id="venue-editor-form" class="form-grid">
          <div class="form-group form-full">
            <label class="form-label" for="ve-name">Venue Name <span class="req">*</span></label>
            <input id="ve-name" class="form-control" value="${esc(existing ? existing.name : '')}" placeholder="Official campus venue name" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="ve-type">Venue Type <span class="req">*</span></label>
            <input id="ve-type" class="form-control" value="${esc(existing ? existing.type : '')}" placeholder="e.g. Classrooms, Computer Labs, Hall" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="ve-cap">Capacity (Optional / Editable)</label>
            <input id="ve-cap" type="number" min="1" class="form-control" value="${esc(existing && existing.capacity ? existing.capacity : '')}" placeholder="Leave blank if unconfirmed">
          </div>
          <div class="form-group form-full">
            <label class="form-label" for="ve-loc">Campus Location <span class="req">*</span></label>
            <input id="ve-loc" class="form-control" value="${esc(existing ? existing.location : 'Sangamner College Campus (Editable)')}" required>
          </div>
          <div class="form-group form-full">
            <label class="form-label" for="ve-avail">Availability Status (Demo)</label>
            <select id="ve-avail" class="form-control">
              ${['Subject to Confirmation (Demo)', 'Available (Demo)', 'Limited / Shared (Demo)', 'Reserved (Demo)', 'Unavailable / Maintenance (Demo)'].map((st) => `<option ${existing && existing.availability === st ? 'selected' : ''}>${esc(st)}</option>`).join('')}
            </select>
          </div>
          <div class="form-group form-full">
            <label class="form-label" for="ve-notes">Notes (Optional)</label>
            <textarea id="ve-notes" class="form-control" placeholder="AV, lab setup, or confirmation notes...">${esc(existing ? existing.notes || '' : '')}</textarea>
          </div>
          <div class="form-full flex-row" style="justify-content:flex-end;">
            <button type="button" class="btn btn-outline btn-sm" data-close-modal>Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">${existing ? 'Save Venue Changes' : 'Add Venue (Demo)'}</button>
          </div>
        </form>
      `,
      onMount(body) {
        body.querySelector('#venue-editor-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const name = body.querySelector('#ve-name').value.trim();
          const type = body.querySelector('#ve-type').value.trim();
          const loc = body.querySelector('#ve-loc').value.trim();
          const rawCap = body.querySelector('#ve-cap').value.trim();
          if (name.length < 2 || !type || !loc) {
            toast('Please fill venue name, type, and location.', 'warning');
            return;
          }
          const capacity = rawCap && Number(rawCap) > 0 ? String(Math.round(Number(rawCap))) : '';
          const availability = body.querySelector('#ve-avail').value;
          const notes = body.querySelector('#ve-notes').value.trim();

          if (existing) {
            existing.name = name;
            existing.type = type;
            existing.location = loc;
            existing.capacity = capacity;
            existing.availability = availability;
            existing.notes = notes;
            if (window.CSHub.events) window.CSHub.events.emit('venue:updated', { id: existing.id, name });
            toast(`Updated "${name}" locally (DEMO DATA).`, 'success');
          } else {
            const vid = uid('venue');
            s.venues.push({ id: vid, name, type, location: loc, capacity, availability, notes });
            if (window.CSHub.events) window.CSHub.events.emit('venue:created', { id: vid, name });
            toast(`Added "${name}" locally (DEMO DATA).`, 'success');
          }
          store.save();
          closeModal();
          window.CSHub.app.rerender();
        });
      }
    });
  }

  const NOTIF_TYPE_LABELS = {
    registration: { label: 'Registration', cls: 'badge-green' },
    starting: { label: 'Starting Soon', cls: 'badge-amber' },
    deadline: { label: 'Deadline', cls: 'badge-amber' },
    schedule: { label: 'Schedule Change', cls: 'badge-danger' },
    guest: { label: 'Guest Lecture', cls: 'badge-green' },
    workshop: { label: 'New Workshop', cls: 'badge-sky' },
    reminder: { label: 'Reminder', cls: 'badge-navy' },
    approval: { label: 'Approval', cls: 'badge-amber' },
    announcement: { label: 'Announcement', cls: 'badge-sky' },
    warning: { label: 'Conflict Alert', cls: 'badge-danger' },
    info: { label: 'Info', cls: 'badge-gray' }
  };

  let activeNotifFilter = 'all';

  function openNotificationsDrawer(filter = activeNotifFilter) {
    activeNotifFilter = filter;
    const backdrop = document.getElementById('notif-backdrop');
    const drawer = document.getElementById('notif-drawer');
    const listEl = document.getElementById('notif-drawer-body');
    if (!backdrop || !drawer || !listEl) return;

    drawer.querySelectorAll('[data-notif-filter]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.notifFilter === activeNotifFilter);
    });

    const s = store.getState();
    const list = s.notifications.filter((n) => {
      if (activeNotifFilter === 'unread') return !n.read;
      if (activeNotifFilter === 'read') return Boolean(n.read);
      return true;
    });

    listEl.innerHTML = list.length
      ? list.map((n) => {
        const meta = NOTIF_TYPE_LABELS[n.type] || NOTIF_TYPE_LABELS.info;
        return `
          <div class="card" style="padding:0.85rem;border-left:3px solid ${n.read ? 'var(--border-gray)' : 'var(--royal-blue)'};">
            <div class="flex-between mb-1">
              <span class="badge ${meta.cls}">${esc(meta.label)}</span>
              <div class="flex-row" style="gap:0.25rem;">
                ${n.read ? '<span class="text-xs text-muted">Read</span>' : `<button type="button" class="btn btn-ghost btn-xs" data-mark-one-read="${esc(n.id)}">Mark read</button>`}
                <button type="button" class="btn btn-ghost btn-xs" data-del-one-notif="${esc(n.id)}" aria-label="Delete notification">${icon('trash', 12)}</button>
              </div>
            </div>
            <strong class="text-sm">${esc(n.title)}</strong>
            <p class="text-xs text-muted mt-1">${esc(n.body)}</p>
            <span class="text-xs mono text-muted mt-1">${esc(n.date)}</span>
          </div>
        `;
      }).join('')
      : `<div class="empty-state"><p class="text-sm">No ${activeNotifFilter === 'all' ? '' : activeNotifFilter + ' '}local notifications.</p></div>`;

    listEl.querySelectorAll('[data-mark-one-read]').forEach((btn) => {
      btn.addEventListener('click', () => {
        store.markNotificationRead(btn.dataset.markOneRead);
        openNotificationsDrawer(activeNotifFilter);
        if (window.CSHub.app && window.CSHub.app.rerender) window.CSHub.app.rerender();
      });
    });
    listEl.querySelectorAll('[data-del-one-notif]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (window.CSHub.engine) window.CSHub.engine.deleteNotification(btn.dataset.delOneNotif);
        openNotificationsDrawer(activeNotifFilter);
        if (window.CSHub.app && window.CSHub.app.rerender) window.CSHub.app.rerender();
      });
    });

    backdrop.classList.add('is-open');
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
  }

  function closeNotificationsDrawer() {
    const backdrop = document.getElementById('notif-backdrop');
    const drawer = document.getElementById('notif-drawer');
    if (!backdrop || !drawer) return;
    backdrop.classList.remove('is-open');
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
  }

  function openLightbox(index) {
    const items = window.CSHub.DATA.archive;
    let cur = (index + items.length) % items.length;
    function render(body) {
      const item = items[cur];
      body.innerHTML = `
        <img loading="lazy" decoding="async" src="${esc(item.image)}" alt="${esc(item.alt)}" style="width:100%;max-height:60vh;object-fit:contain;border-radius:var(--radius-md);margin-bottom:1rem;">
        <div class="flex-between">
          <div>
            <span class="badge badge-sky mb-1">${esc(item.category)} • ${esc(item.year)}</span>
            <h3 style="color:#fff;font-size:1.1rem;">${esc(item.title)}</h3>
            <p class="text-xs mt-1" style="color:var(--navy-text-muted);max-width:60ch;">${esc(item.desc)}</p>
          </div>
          <div class="flex-row">
            <button type="button" class="btn btn-secondary btn-sm" id="lb-prev">Prev</button>
            <button type="button" class="btn btn-secondary btn-sm" id="lb-next">Next</button>
          </div>
        </div>
      `;
      body.querySelector('#lb-prev').addEventListener('click', () => { cur = (cur - 1 + items.length) % items.length; render(body); });
      body.querySelector('#lb-next').addEventListener('click', () => { cur = (cur + 1) % items.length; render(body); });
    }
    openModal({
      title: 'Archive Visual Preview (Prototype)',
      size: 'lg',
      theme: 'navy',
      bodyHtml: '',
      onMount(body) { render(body); }
    });
  }

  function openMeetingManagerModal(workshopId) {
    const s = store.getState();
    if (!['principal', 'hod', 'faculty', 'admin'].includes(s.session.role)) {
      toast('Demo Permission: Sign in as Faculty, HOD, Principal, or Admin to manage meeting links.', 'warning');
      return;
    }
    const ws = s.workshops.find((w) => w.id === workshopId);
    if (!ws) return;
    const V = window.CSHub.venues;
    const se = (ws.time || '10:00 AM – 01:00 PM').split(/\s*[–—-]\s*/).map((p) => p.trim());
    const initStart = se[0] || '10:00 AM';
    const initEnd = se[1] || '01:00 PM';
    const oldUrl = ws.meetingUrl || '';
    const oldDate = ws.date || '';
    const oldTime = ws.time || '';
    const oldCancelled = Boolean(ws.cancelled);

    openModal({
      title: 'Manage Online Meeting Link (Demo)',
      subtitle: `${ws.title} • Stored locally in browser localStorage (no external API)`,
      size: 'lg',
      bodyHtml: `
        <div class="notice-banner notice-banner--amber mb-3">
          ${icon('shield', 17)}
          <div class="text-xs"><strong>Privacy & Demo Notice:</strong> Meeting URLs and optional passcodes are never exposed to unregistered students. Do not paste real confidential passwords into this demo prototype.</div>
        </div>
        <form id="meet-mgr-form" class="form-grid" novalidate>
          <div class="form-group">
            <label class="form-label" for="mm-mode">Delivery Mode</label>
            <select id="mm-mode" class="form-control">
              ${['Online', 'Hybrid', 'Offline'].map((m) => `<option ${ws.mode === m ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="mm-platform">Meeting Platform</label>
            <select id="mm-platform" class="form-control">
              ${['Google Meet', 'Zoom', 'Microsoft Teams', 'Other'].map((p) => `<option ${ws.platform === p ? 'selected' : ''}>${p}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="mm-status">Meeting Status</label>
            <select id="mm-status" class="form-control">
              ${['Scheduled', 'Live', 'Completed', 'Cancelled'].map((st) => `<option ${(ws.cancelled ? 'Cancelled' : (ws.meetingStatus || 'Scheduled')) === st ? 'selected' : ''}>${st}</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="mm-date">Meeting Date</label>
            <input id="mm-date" type="date" class="form-control" value="${esc(ws.date || '')}">
          </div>
          <div class="form-group">
            <label class="form-label" for="mm-start">Start Time</label>
            <input id="mm-start" class="form-control" value="${esc(initStart)}" placeholder="10:00 AM">
          </div>
          <div class="form-group">
            <label class="form-label" for="mm-end">End Time</label>
            <input id="mm-end" class="form-control" value="${esc(initEnd)}" placeholder="01:00 PM">
          </div>
          <div class="form-group form-full">
            <label class="form-label" for="mm-url">Meeting URL <span id="mm-url-req" class="req">*</span></label>
            <input id="mm-url" type="url" class="form-control" value="${esc(ws.meetingUrl || '')}" placeholder="https://meet.google.com/... (replace expired link here)">
            <span class="form-hint">Must start with https:// or http://. Clear field only if Offline or link not yet published.</span>
          </div>
          <div class="form-group form-full">
            <label class="form-label" for="mm-inst">Meeting Instructions</label>
            <textarea id="mm-inst" class="form-control" placeholder="e.g. Join 10 minutes early with your laptop and mute mic on entry...">${esc(ws.meetingInstructions || '')}</textarea>
          </div>
          <div class="form-group form-full">
            <label class="form-label" for="mm-pass">Optional Meeting Password / Access Instructions (Private Demo Field)</label>
            <input id="mm-pass" class="form-control" value="${esc(ws.meetingAccessNote || '')}" placeholder="Optional demo passcode or waiting-room note (hidden publicly)">
          </div>
          <div class="form-full flex-between">
            ${oldUrl ? '<button type="button" class="btn btn-danger-outline btn-xs" id="mm-clear-url">Remove Link</button>' : '<span></span>'}
            <div class="flex-row">
              <button type="button" class="btn btn-outline btn-sm" data-close-modal>Cancel</button>
              <button type="submit" class="btn btn-primary btn-sm">Save Meeting Details (Demo)</button>
            </div>
          </div>
        </form>
      `,
      onMount(body) {
        const modeEl = body.querySelector('#mm-mode');
        const reqStar = body.querySelector('#mm-url-req');
        const syncReq = () => { if (reqStar) reqStar.style.display = modeEl.value === 'Online' ? 'inline' : 'none'; };
        syncReq();
        modeEl.addEventListener('change', syncReq);

        const clearBtn = body.querySelector('#mm-clear-url');
        if (clearBtn) {
          clearBtn.addEventListener('click', () => { body.querySelector('#mm-url').value = ''; });
        }

        body.querySelector('#meet-mgr-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const newMode = modeEl.value;
          const newPlatform = newMode === 'Offline' ? 'On Campus' : body.querySelector('#mm-platform').value;
          const newStatus = body.querySelector('#mm-status').value;
          const newDate = body.querySelector('#mm-date').value;
          const startT = body.querySelector('#mm-start').value.trim();
          const endT = body.querySelector('#mm-end').value.trim();
          const rawUrl = body.querySelector('#mm-url').value.trim();
          const cleanUrl = rawUrl ? safeUrl(rawUrl) : '';

          if (rawUrl && !cleanUrl) {
            return toast('Enter a valid https:// or http:// meeting URL.', 'warning');
          }
          if (newMode === 'Online' && newStatus !== 'Cancelled' && newStatus !== 'Completed' && !cleanUrl) {
            return toast('Online workshops require a valid meeting URL.', 'warning');
          }
          if (V && startT && endT) {
            const ms = V.parseTimeMinutes(startT);
            const me = V.parseTimeMinutes(endT);
            if (ms === null || me === null) return toast('Enter valid start/end times like "10:00 AM" and "01:00 PM".', 'warning');
            if (me <= ms) return toast('End time must be after start time.', 'warning');
          }

          const newTime = (startT && endT) ? `${startT} – ${endT}` : (ws.time || 'TBA');
          const vObj = V ? V.findVenue(s.venues, ws.venueId) : null;
          ws.mode = newMode;
          ws.platform = newPlatform;
          ws.meetingStatus = newStatus;
          ws.cancelled = newStatus === 'Cancelled';
          ws.meetingUrl = newMode === 'Offline' ? '' : cleanUrl;
          ws.meetingInstructions = body.querySelector('#mm-inst').value.trim();
          ws.meetingAccessNote = body.querySelector('#mm-pass').value.trim();
          ws.date = newDate;
          ws.dateDisplay = newDate ? `${newDate} (Demo)` : 'Dates TBA';
          ws.time = newTime;
          if (newMode === 'Online') ws.location = `Online (${newPlatform})`;
          else if (newMode === 'Hybrid') ws.location = `${vObj ? vObj.name : 'Campus Venue TBA'} + ${newPlatform}`;
          else ws.location = vObj ? vObj.name : 'Campus Venue TBA';

          store.save();

          // Accurate change notifications (in-app local demo only)
          if (!oldUrl && ws.meetingUrl) {
            store.addNotification('Meeting Link Added (Demo)', `"${ws.title}" meeting link is now available to registered students inside My Registrations.`, 'schedule');
          } else if (oldUrl && ws.meetingUrl && oldUrl !== ws.meetingUrl) {
            store.addNotification('Meeting Link Updated (Demo)', `"${ws.title}" meeting link was replaced/updated (${newPlatform}).`, 'schedule');
          }
          if (oldDate !== ws.date || oldTime !== ws.time) {
            store.addNotification('Workshop Time Changed (Demo)', `"${ws.title}" rescheduled to ${ws.date || 'TBA'} • ${ws.time}.`, 'schedule');
          }
          if (!oldCancelled && ws.cancelled) {
            store.addNotification('Workshop Cancelled (Demo)', `"${ws.title}" was marked Cancelled.`, 'schedule');
          }
          if (window.CSHub.engine) {
            window.CSHub.engine.logActivity({ category: 'Workshop', title: `Meeting Updated: ${ws.title}`, desc: `${newMode} • ${newPlatform} • Status: ${newStatus}`, route: 'workshops' });
          }
          if (window.CSHub.events) window.CSHub.events.emit('workshop:updated', { id: ws.id, meetingStatus: newStatus });

          toast('Meeting details saved locally (DEMO DATA).', 'success');
          closeModal();
          window.CSHub.app.rerender();
        });
      }
    });
  }

  window.CSHub.modals = {
    renderWorkflowStepper,
    openWorkshopDetail,
    openRegistrationModal,
    openWorkshopFeedbackModal,
    openCompareModal,
    openProjectDetail,
    openProjectSubmitModal,
    openResourceModal,
    openGuestInvitePreview,
    openCalendarModal,
    openWorkshopScheduleModal,
    openMeetingManagerModal,
    openWorkshopEditorModal,
    openVenueEditorModal,
    openNotificationsDrawer,
    closeNotificationsDrawer,
    openLightbox
  };
})();
