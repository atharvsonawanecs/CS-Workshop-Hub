/* ==========================================================================
   CS WORKSHOP HUB — SIX ADVANCED INNOVATION MODULES
   1. Innovation Challenge Arena (6 categories, demo submissions, judging)
   2. Innovation Leaderboard (3D podium, filters, rank deltas — DEMO DATA)
   3. Workshop QR Check-in Demo (deterministic SVG matrix — simulation only)
   4. Campus Activity Timeline (unified chronological feed + filters)
   5. Mentor Connect & Expert Office Hours (exact supplied faculty names only)
   6. Workshop Feedback Insights (rating distribution & satisfaction bars)
   (Student Skill Passport upgrades the existing Passport inside ui-dashboards.js)
   ========================================================================== */

window.CSHub = window.CSHub || {};

(function () {
  'use strict';

  const { esc, uid, initials, statusBadgeClass, toast, openModal, closeModal } = window.CSHub.utils;
  const { icon } = window.CSHub.icons;
  const store = window.CSHub.store;
  const charts = window.CSHub.charts;

  const ui = {
    hubTab: 'arena', // arena | leaderboard | qr | timeline
    challengeCat: 'All',
    lbCat: 'All',
    qrWorkshopId: 'ws-ai-prompt',
    tlCat: 'All',
    tlDate: 'all', // all | upcoming | past
    mentorGroup: 'All',
    mentorQuery: ''
  };

  /* ------------------------------------------------------------------------
     Deterministic Decorative QR-Style Matrix SVG (Clearly Simulated Demo!)
     ------------------------------------------------------------------------ */
  function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function renderDemoQrSvg(code, size = 156) {
    const N = 21;
    let seed = hashSeed(code);
    const nextBit = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return (seed >>> 24) & 1;
    };

    const isFinder = (r, c) => {
      const inBox = (br, bc) => r >= br && r < br + 7 && c >= bc && c < bc + 7;
      return inBox(0, 0) || inBox(0, N - 7) || inBox(N - 7, 0);
    };

    const finderCell = (r, c) => {
      const lr = r >= N - 7 ? r - (N - 7) : r;
      const lc = c >= N - 7 ? c - (N - 7) : c;
      if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return 1;
      if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return 1;
      return 0;
    };

    const cell = 6;
    const rects = [];
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const on = isFinder(r, c) ? finderCell(r, c) : nextBit();
        if (on) {
          rects.push(`<rect x="${c * cell + 6}" y="${r * cell + 6}" width="${cell}" height="${cell}" fill="#14243A"/>`);
        }
      }
    }
    const vb = N * cell + 12;
    return `<svg viewBox="0 0 ${vb} ${vb}" width="${size}" height="${size}" role="img" aria-label="Simulated demo QR pattern for ${esc(code)}"><rect width="${vb}" height="${vb}" fill="#FFFFFF"/>${rects.join('')}</svg>`;
  }

  /* ------------------------------------------------------------------------
     1. Innovation Challenge Arena
     ------------------------------------------------------------------------ */
  function renderArena() {
    const s = store.getState();
    const cats = ['All', 'AI/ML', 'Web Development', 'Cybersecurity', 'IoT', 'Data Science', 'Mathematics', 'Electronics', 'Social Innovation'];
    const list = (s.challenges || []).filter((c) => ui.challengeCat === 'All' || c.category === ui.challengeCat);
    const subs = s.challengeSubmissions || [];

    return `
      <div class="db-sync-card mb-3" aria-label="Challenge algorithm node workflow">
        <svg width="200" height="36" viewBox="0 0 200 36" style="flex-shrink:0;" role="img" aria-label="Problem to Judge node flow">
          <line x1="20" y1="18" x2="180" y2="18" stroke="#C2D0E3" stroke-width="2"/>
          <line class="db-sync-pulse" x1="20" y1="18" x2="180" y2="18"/>
          <circle cx="20" cy="18" r="7" fill="#14243A"/><circle cx="74" cy="18" r="7" fill="#2855C5"/>
          <circle cx="128" cy="18" r="7" fill="#39B8D5"/><circle cx="180" cy="18" r="7" fill="#25836A"/>
        </svg>
        <div style="min-width:0;flex:1 1 200px;">
          <div class="mono text-xs fw-700 text-royal">CHALLENGE NODE FLOW (DEMO)</div>
          <div class="text-xs text-muted">Problem → Algorithm → Prototype → Demo Judge. Saved locally in your browser.</div>
        </div>
      </div>

      <div class="flex-between mb-3">
        <div class="pill-group">
          ${cats.map((c) => `<button type="button" class="pill-btn ${ui.challengeCat === c ? 'is-active' : ''}" data-ch-cat="${esc(c)}">${esc(c)}</button>`).join('')}
        </div>
        ${['principal', 'hod', 'faculty', 'admin'].includes(s.session.role) ? `<button type="button" class="btn btn-primary btn-sm" id="btn-create-challenge">${icon('plus', 14)} Create Challenge</button>` : ''}
      </div>

      <div class="grid-2 stagger-grid">
        ${list.map((ch) => `
          <article class="card tilt-3d" style="border-top:4px solid var(--royal-blue);">
            <div class="card-top">
              <div class="flex-row" style="align-items:center;gap:0.55rem;">
                <span class="challenge-emblem-box" style="width:36px;height:36px;" aria-hidden="true">
                  <svg viewBox="0 0 40 40" width="36" height="36">
                    <circle cx="20" cy="20" r="17" fill="none" stroke="#DCEBFA" stroke-width="2" stroke-dasharray="6 4" class="challenge-ring-spin"/>
                    <circle cx="20" cy="20" r="10" fill="none" stroke="#2855C5" stroke-width="2"/>
                    <circle cx="20" cy="20" r="4" fill="#39B8D5"/>
                  </svg>
                </span>
                <span class="badge badge-sky">${esc(ch.category)}</span>
                <span class="badge ${statusBadgeClass(ch.status.includes('Open') ? 'Upcoming' : ch.status.includes('Completed') ? 'Completed' : 'Pending')}">${esc(ch.status)}</span>
              </div>
              <span class="badge badge-demo">Demo Avg: ${ch.demoScoreAvg}/100</span>
            </div>
            <h3 class="card-title">${esc(ch.title)}</h3>
            <p class="card-desc">${esc(ch.problem)}</p>
            <div class="text-xs text-muted mb-2">
              <strong>Participation:</strong> ${esc(ch.mode)} • <strong>Deadline:</strong> ${esc(ch.deadline)}<br>
              <strong>Submissions (demo):</strong> ${ch.submissionsCount + subs.filter((x) => x.challengeId === ch.id).length}
            </div>
            <div class="tag-list mb-2">
              ${ch.criteria.map((cr) => `<span class="tag">${esc(cr)}</span>`).join('')}
            </div>
            <p class="text-xs text-royal fw-600 mb-3">${esc(ch.winnerNote)}</p>
            <div class="card-footer">
              <div class="flex-row" style="gap:0.35rem;">
                <button type="button" class="btn btn-primary btn-xs" data-submit-challenge="${esc(ch.id)}">${icon('send', 13)} Submit Entry</button>
                ${['principal', 'hod', 'faculty', 'admin'].includes(s.session.role) ? `<button type="button" class="btn btn-outline btn-xs" data-edit-challenge="${esc(ch.id)}">${icon('edit', 12)} Edit</button>` : ''}
              </div>
              <button type="button" class="btn btn-outline btn-xs" data-nav="community" data-subtab="team">${icon('users', 13)} Find Team</button>
            </div>
          </article>
        `).join('')}
      </div>

      ${subs.length ? `
        <div class="card mt-4">
          <h3 style="font-size:1.05rem;margin-bottom:0.65rem;">My Local Challenge Submissions (${subs.length})</h3>
          <div style="display:flex;flex-direction:column;gap:0.5rem;">
            ${subs.map((sb) => `
              <div class="card card-flat" style="padding:0.75rem;">
                <div class="flex-between">
                  <strong class="text-sm">${esc(sb.title)}</strong>
                  <div class="flex-row">
                    ${sb.isWinner ? '<span class="badge badge-green">Demo Winner (+250 pts)</span>' : (typeof sb.judgeScore === 'number' ? `<span class="badge badge-navy">Score: ${sb.judgeScore}/100</span>` : '<span class="badge badge-sky">Submitted (Demo)</span>')}
                    ${['principal', 'hod', 'faculty', 'admin'].includes(s.session.role) ? `<button type="button" class="btn btn-outline btn-xs" data-judge-sub="${esc(sb.id)}">Judge</button>` : ''}
                  </div>
                </div>
                <span class="text-xs text-muted">${esc(sb.challengeTitle)} • ${esc(sb.mode)} • ${esc(sb.date)}${sb.judgeNote ? ` • Note: ${esc(sb.judgeNote)}` : ''}</span>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}
    `;
  }

  function openChallengeSubmitModal(challengeId) {
    const ch = (store.getState().challenges || []).find((c) => c.id === challengeId);
    if (!ch) return;
    openModal({
      title: `Submit to ${ch.title}`,
      subtitle: `${ch.category} • Frontend-only demo submission`,
      bodyHtml: `
        <form id="ch-sub-form" class="form-grid">
          <div class="form-group form-full"><label class="form-label" for="cs-title">Solution / Prototype Title *</label><input id="cs-title" class="form-control" required placeholder="e.g. AgriLens Prototype"></div>
          <div class="form-group"><label class="form-label" for="cs-mode">Participation Type</label><select id="cs-mode" class="form-control"><option>Individual</option><option>Team</option></select></div>
          <div class="form-group"><label class="form-label" for="cs-team">Team / Participant Name</label><input id="cs-team" class="form-control" value="${esc(store.getState().studentProfile.studentName)}"></div>
          <div class="form-group form-full"><label class="form-label" for="cs-desc">Approach Summary *</label><textarea id="cs-desc" class="form-control" required placeholder="Explain your idea, stack, and responsible AI use..."></textarea></div>
          <div class="form-full flex-row" style="justify-content:flex-end;">
            <button type="button" class="btn btn-outline btn-sm" data-close-modal>Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Save Demo Submission</button>
          </div>
        </form>
      `,
      onMount(body) {
        body.querySelector('#ch-sub-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const title = body.querySelector('#cs-title').value.trim();
          const desc = body.querySelector('#cs-desc').value.trim();
          if (title.length < 3 || desc.length < 8) return toast('Enter a title and brief approach summary.', 'warning');
          store.getState().challengeSubmissions.unshift({
            id: uid('csub'), challengeId: ch.id, challengeTitle: ch.title, title,
            mode: body.querySelector('#cs-mode').value, team: body.querySelector('#cs-team').value.trim(),
            desc, date: new Date().toLocaleDateString('en-IN')
          });
          store.save();
          store.addNotification('Challenge Submission Received (Demo)', `"${title}" added to ${ch.title} (+150 live demo pts!).`, 'info');
          if (window.CSHub.engine) {
            window.CSHub.engine.logActivity({ category: 'Challenge', title: `Challenge Entry: ${title}`, desc: `${ch.title} (+150 demo pts).`, route: 'innovation', subtab: 'arena' });
            window.CSHub.engine.checkAchievementsAndScore(`Entered challenge: ${ch.title}`);
          }
          if (window.CSHub.events) window.CSHub.events.emit('challenge:submitted', { challengeId: ch.id, title });
          toast('Challenge submission saved locally (+150 demo pts)!', 'success');
          closeModal();
          window.CSHub.app.rerender();
        });
      }
    });
  }

  function openChallengeEditorModal(challengeId = '') {
    const s = store.getState();
    const existing = challengeId ? s.challenges.find((c) => c.id === challengeId) : null;
    openModal({
      title: existing ? 'Edit Challenge (Demo)' : 'Create Innovation Challenge (Demo)',
      size: 'lg',
      bodyHtml: `
        <form id="ch-ed-form" class="form-grid">
          <div class="form-group form-full"><label class="form-label" for="ce-title">Challenge Title *</label><input id="ce-title" class="form-control" value="${esc(existing ? existing.title : '')}" required></div>
          <div class="form-group"><label class="form-label" for="ce-cat">Category</label><select id="ce-cat" class="form-control">${['AI/ML', 'Web Development', 'Cybersecurity', 'IoT', 'Data Science', 'Mathematics', 'Electronics', 'Social Innovation'].map((c) => `<option ${existing && existing.category === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label" for="ce-status">Status</label><select id="ce-status" class="form-control">${['Open (Demo)', 'Upcoming (Demo)', 'Judging (Demo)', 'Completed (Demo)'].map((st) => `<option ${existing && existing.status === st ? 'selected' : ''}>${st}</option>`).join('')}</select></div>
          <div class="form-group"><label class="form-label" for="ce-mode">Participation Mode</label><input id="ce-mode" class="form-control" value="${esc(existing ? existing.mode : 'Team (2–4) or Individual')}"></div>
          <div class="form-group"><label class="form-label" for="ce-dead">Deadline</label><input id="ce-dead" class="form-control" value="${esc(existing ? existing.deadline : 'TBA (Demo Cycle)')}"></div>
          <div class="form-group form-full"><label class="form-label" for="ce-prob">Problem Statement *</label><textarea id="ce-prob" class="form-control" required>${esc(existing ? existing.problem : '')}</textarea></div>
          <div class="form-group form-full"><label class="form-label" for="ce-win">Winner / Status Note</label><input id="ce-win" class="form-control" value="${esc(existing ? existing.winnerNote : 'Pending Demo Day Judging')}"></div>
          <div class="form-full flex-between">
            ${existing ? '<button type="button" class="btn btn-danger-outline btn-sm" id="ce-del">Delete</button>' : '<span></span>'}
            <button type="submit" class="btn btn-primary btn-sm">${existing ? 'Save Challenge' : 'Create Challenge'}</button>
          </div>
        </form>
      `,
      onMount(body) {
        const del = body.querySelector('#ce-del');
        if (del && existing) del.addEventListener('click', () => {
          s.challenges = s.challenges.filter((c) => c.id !== existing.id);
          store.save();
          if (window.CSHub.events) window.CSHub.events.emit('challenge:deleted', { id: existing.id });
          toast('Challenge deleted locally.', 'info'); closeModal(); window.CSHub.app.rerender();
        });
        body.querySelector('#ch-ed-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const title = body.querySelector('#ce-title').value.trim();
          const prob = body.querySelector('#ce-prob').value.trim();
          if (title.length < 4 || prob.length < 8) return toast('Enter challenge title and problem statement.', 'warning');
          if (existing) {
            Object.assign(existing, { title, category: body.querySelector('#ce-cat').value, status: body.querySelector('#ce-status').value, mode: body.querySelector('#ce-mode').value, deadline: body.querySelector('#ce-dead').value, problem: prob, winnerNote: body.querySelector('#ce-win').value });
            if (window.CSHub.events) window.CSHub.events.emit('challenge:updated', { id: existing.id });
            toast('Challenge updated locally.', 'success');
          } else {
            const newId = uid('ch');
            s.challenges.unshift({ id: newId, title, category: body.querySelector('#ce-cat').value, mode: body.querySelector('#ce-mode').value, deadline: body.querySelector('#ce-dead').value, status: body.querySelector('#ce-status').value, problem: prob, criteria: ['Usability (30)', 'Technical Execution (40)', 'Impact (30)'], demoScoreAvg: 0, submissionsCount: 0, winnerNote: body.querySelector('#ce-win').value, isUserCreated: true });
            store.addNotification('Challenge Announcement (Demo)', `"${title}" added to Innovation Challenge Arena.`, 'announcement');
            if (window.CSHub.engine) window.CSHub.engine.logActivity({ category: 'Challenge', title: `New Challenge: ${title}`, desc: prob.slice(0, 90), route: 'innovation', subtab: 'arena' });
            if (window.CSHub.events) window.CSHub.events.emit('challenge:created', { id: newId });
            toast('Challenge created locally!', 'success');
          }
          store.save(); closeModal(); window.CSHub.app.rerender();
        });
      }
    });
  }

  function openJudgeSubmissionModal(subId) {
    const sub = (store.getState().challengeSubmissions || []).find((x) => x.id === subId);
    if (!sub) return;
    openModal({
      title: `Judge Demo Submission — ${sub.title}`,
      size: 'sm',
      bodyHtml: `
        <form id="jdg-form">
          <div class="form-group mb-2"><label class="form-label" for="jg-score">Score (0–100, Demo)</label><input id="jg-score" type="number" min="0" max="100" class="form-control" value="${esc(sub.judgeScore ?? 85)}"></div>
          <div class="form-group mb-2"><label class="form-label" for="jg-note">Feedback Note</label><textarea id="jg-note" class="form-control">${esc(sub.judgeNote || '')}</textarea></div>
          <label class="checkbox-row mb-3"><input id="jg-win" type="checkbox" ${sub.isWinner ? 'checked' : ''}> Announce as Demo Winner (+250 live pts)</label>
          <button type="submit" class="btn btn-primary btn-sm w-full">Save Demo Evaluation</button>
        </form>
      `,
      onMount(body) {
        body.querySelector('#jdg-form').addEventListener('submit', (e) => {
          e.preventDefault();
          sub.judgeScore = Math.max(0, Math.min(100, Number(body.querySelector('#jg-score').value || 0)));
          sub.judgeNote = body.querySelector('#jg-note').value.trim();
          sub.isWinner = body.querySelector('#jg-win').checked;
          if (sub.isWinner) {
            const ch = (store.getState().challenges || []).find((c) => c.id === sub.challengeId);
            if (ch) ch.winnerNote = `Demo Winner Announced: ${sub.team || sub.title} (${sub.judgeScore}/100)`;
            store.addNotification('Challenge Winner Announced (Demo)', `"${sub.title}" marked Demo Winner (+250 live pts).`, 'workshop');
            if (window.CSHub.engine) window.CSHub.engine.logActivity({ category: 'Challenge', title: `Demo Winner: ${sub.title}`, desc: `Scored ${sub.judgeScore}/100.`, route: 'innovation', subtab: 'leaderboard' });
          }
          store.save();
          if (window.CSHub.engine) window.CSHub.engine.checkAchievementsAndScore(`Judged challenge submission: ${sub.title}`);
          if (window.CSHub.events) window.CSHub.events.emit('challenge:judged', { subId: sub.id, isWinner: sub.isWinner, score: sub.judgeScore });
          toast('Evaluation saved locally (demo).', 'success'); closeModal(); window.CSHub.app.rerender();
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     2. Innovation Leaderboard (3D Podium + Category Filters — DEMO DATA)
     ------------------------------------------------------------------------ */
  function renderLeaderboard() {
    const all = window.CSHub.engine ? window.CSHub.engine.computeLeaderboard() : (store.getState().leaderboard || []);
    const cats = ['All', 'Workshops', 'Projects', 'Challenges', 'Collaboration'];
    const filtered = all.filter((x) => ui.lbCat === 'All' || x.category === ui.lbCat).sort((a, b) => b.score - a.score);
    const top3 = filtered.slice(0, 3);
    const maxScore = Math.max(100, ...(filtered.map((x) => x.score)));
    const rules = window.CSHub.engine ? window.CSHub.engine.POINTS_RULES : null;

    return `
      <div class="notice-banner notice-banner--amber mb-3">
        ${icon('award', 18)}
        <div><strong>Live Dynamic Demo Leaderboard:</strong> Baseline rows are fictional <strong>DEMO DATA</strong>. Your own row updates transparently as you register (+${rules ? rules.workshopReg : 50}), QR check-in (+${rules ? rules.qrCheckin : 80}), submit projects (+${rules ? rules.projectSubmitted : 120}), enter challenges (+${rules ? rules.challengeSubmitted : 150}), get approved on the Wall (+${rules ? rules.projectWallApproved : 100}), or win (+${rules ? rules.challengeWinner : 250}).</div>
      </div>

      <div class="pill-group mb-3">
        ${cats.map((c) => `<button type="button" class="pill-btn ${ui.lbCat === c ? 'is-active' : ''}" data-lb-cat="${esc(c)}">${esc(c)}</button>`).join('')}
      </div>

      ${top3.length >= 2 ? `
        <div class="podium-grid">
          ${[top3[1], top3[0], top3[2]].filter(Boolean).map((item) => {
            const rank = filtered.indexOf(item) + 1;
            return `
              <article class="podium-card podium-card--${rank} tilt-3d">
                <div class="podium-rank">#${rank}</div>
                <div class="badge-emblem emblem-3d ${rank === 1 ? 'badge-emblem--navy' : ''}" style="${rank === 1 ? 'background:var(--cyan-accent);color:var(--deep-navy);' : ''}">${icon(rank === 1 ? 'award' : 'star', 22)}</div>
                <h3 style="font-size:1rem;">${esc(item.name)}</h3>
                <p class="text-xs">${esc(item.course)} • ${esc(item.category)}</p>
                <span class="badge ${rank === 1 ? 'badge-sky' : 'badge-demo'}">${esc(item.score)} pts (demo)</span>
                <span class="text-xs" style="color:${rank === 1 ? 'var(--soft-sky-blue)' : 'var(--muted-green)'};font-weight:600;">${esc(item.badge)}</span>
              </article>
            `;
          }).join('')}
        </div>
      ` : ''}

      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Rank</th><th>Demo Entry</th><th>Course</th><th>Category</th><th>Progress (Demo)</th><th>Score</th><th>Trend</th></tr></thead>
          <tbody>
            ${filtered.map((item, idx) => `
              <tr>
                <td class="mono fw-700">#${idx + 1}</td>
                <td class="fw-600">${esc(item.name)}</td>
                <td>${esc(item.course)}</td>
                <td><span class="badge badge-sky">${esc(item.category)}</span></td>
                <td style="min-width:120px;"><div class="progress-track"><div class="progress-fill ${idx === 0 ? 'progress-fill--green' : ''}" style="width:${Math.round((item.score / maxScore) * 100)}%;"></div></div></td>
                <td class="mono fw-700">${item.score}</td>
                <td><span class="badge ${item.delta.startsWith('+') ? 'badge-green' : 'badge-gray'}">${esc(item.delta)}</span></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     3. Workshop QR Check-in Demo
     ------------------------------------------------------------------------ */
  function renderQrDemo() {
    const s = store.getState();
    const upcoming = s.workshops.filter((w) => w.status === 'upcoming');
    const ws = upcoming.find((w) => w.id === ui.qrWorkshopId) || upcoming[0];
    if (!ws) return '<div class="empty-state"><p>No workshops available.</p></div>';
    const V = window.CSHub.venues;
    const vObj = V ? V.findVenue(s.venues, ws.venueId) : null;
    const checkedIn = (s.qrCheckins || []).includes(ws.id);
    const code = `CSHUB-DEMO-${ws.id.replace(/^ws-/, '').toUpperCase()}`;
    const hist = s.studentAttendanceHistory || [];

    return `
      <div class="notice-banner notice-banner--amber mb-3">
        ${icon('shieldCheck', 18)}
        <div><strong>Frontend Simulation Only:</strong> This demo generates a deterministic QR-style visual matrix for illustration. Real camera scanning, anti-fraud tokens, and server-verified attendance require an authorized backend.</div>
      </div>

      <div class="split-layout">
        <div class="card tilt-3d" style="align-items:center;text-align:center;">
          <div class="flex-between w-full mb-3">
            <span class="badge badge-sky">Simulated QR Check-in</span>
            <span class="badge ${checkedIn ? 'badge-green' : 'badge-demo'}">${checkedIn ? 'Checked In (Demo)' : 'Not Checked In'}</span>
          </div>
          <select id="qr-ws-select" class="form-control mb-3" aria-label="Select workshop for demo QR check-in">
            ${upcoming.map((w) => `<option value="${esc(w.id)}" ${w.id === ws.id ? 'selected' : ''}>${esc(w.title)}</option>`).join('')}
          </select>
          <div class="qr-frame qr-scan-frame mb-2">
            ${renderDemoQrSvg(code, 168)}
            ${!checkedIn ? '<div class="qr-scan-line" aria-hidden="true"></div>' : ''}
          </div>
          <div class="mono text-xs fw-700 text-royal mb-2">${esc(code)}</div>
          <h3 style="font-size:1.08rem;">${esc(ws.title)}</h3>
          <p class="text-xs text-muted mt-1 mb-3">${esc(ws.date || 'TBA')} • ${esc(ws.time)} • ${esc(vObj ? vObj.name : ws.location)}</p>
          <button type="button" class="btn ${checkedIn ? 'btn-soft' : 'btn-primary'} w-full btn-sm mb-2" id="btn-sim-checkin">
            ${icon(checkedIn ? 'checkCircle' : 'shieldCheck', 15)} ${checkedIn ? 'Checked In (Duplicate Prevented)' : 'Simulate QR Check-in (Demo)'}
          </button>
          ${checkedIn ? `<button type="button" class="btn btn-danger-outline w-full btn-xs" id="btn-sim-undo-checkin">Undo Demo Check-in</button>` : ''}
        </div>

        <div style="display:flex;flex-direction:column;gap:1rem;">
          ${charts.barChart({
            title: 'Demo Attendance Snapshot',
            items: s.workshops.filter((w) => w.status === 'upcoming').slice(0, 5).map((w) => ({
              label: w.category.slice(0, 8),
              value: (s.attendanceDemo && s.attendanceDemo[w.id]) || Math.round((w.enrolledDemo || 20) * 0.75)
            })),
            color: '#25836A'
          })}

          <div class="card">
            <h3 style="font-size:1rem;margin-bottom:0.65rem;">Student Attendance History (Demo • ${hist.length})</h3>
            ${hist.length ? `
              <div style="display:flex;flex-direction:column;gap:0.45rem;">
                ${hist.map((h) => `<div class="card card-flat" style="padding:0.65rem 0.8rem;"><div class="flex-between"><strong class="text-xs">${esc(h.title)}</strong><span class="badge badge-green">${esc(h.status)}</span></div><span class="text-xs text-muted">${esc(h.date)} • ${esc(h.venue)} • ${esc(h.code)}</span></div>`).join('')}
              </div>
            ` : '<p class="text-xs text-muted">Click "Simulate QR Check-in" to record your first demo attendance entry.</p>'}
          </div>
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     4. Campus Activity Timeline
     ------------------------------------------------------------------------ */
  function renderTimeline() {
    const s = store.getState();
    const cal = window.CSHub.calendar;
    const feed = [];

    if (cal) {
      cal.getAllEvents().forEach((e) => {
        feed.push({
          date: e.date || 'TBA',
          category: e.eventType,
          tone: e.eventType.includes('Guest') ? 'green' : (e.eventType.includes('Hack') ? 'amber' : ''),
          title: e.title,
          desc: `${e.startTime} • ${e.venueName} • ${e.organizer}`,
          isPast: e.isPast,
          actionLabel: 'Inspect Event',
          actionAttr: `data-cal-open-ev="${esc(e.id)}"`
        });
      });
    }
    (s.activityLog || []).forEach((act) => {
      feed.push({
        date: act.date,
        category: act.category,
        tone: 'cyan',
        title: `${act.title} (Live)`,
        desc: `${act.time || ''} • ${act.actor} — ${act.desc}`,
        isPast: false,
        actionLabel: 'Open Module',
        actionAttr: `data-nav="${esc(act.route || 'innovation')}"${act.subtab ? ` data-subtab="${esc(act.subtab)}"` : ''}`
      });
    });
    (s.challenges || []).forEach((ch) => {
      feed.push({
        date: '2027-01-25',
        category: 'Challenge',
        tone: 'cyan',
        title: `Challenge Arena: ${ch.title}`,
        desc: `${ch.category} • ${ch.status}`,
        isPast: ch.status.includes('Completed'),
        actionLabel: 'Open Arena',
        actionAttr: `data-nav="innovation" data-subtab="arena"`
      });
    });
    s.announcements.forEach((a) => {
      feed.push({
        date: a.date,
        category: 'Announcement',
        tone: 'navy',
        title: a.title,
        desc: a.body,
        isPast: false,
        actionLabel: 'View Notices',
        actionAttr: `data-nav="announcements"`
      });
    });

    const filtered = feed
      .filter((f) => ui.tlCat === 'All' || f.category === ui.tlCat)
      .filter((f) => ui.tlDate === 'all' || (ui.tlDate === 'upcoming' ? !f.isPast : f.isPast))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));

    return `
      <div class="filter-panel">
        <div class="filter-row">
          <div class="pill-group">
            ${['All', 'Workshop', 'Seminar', 'Guest Lecture', 'Hackathon', 'Challenge', 'College Event', 'Announcement'].map((c) => `<button type="button" class="pill-btn ${ui.tlCat === c ? 'is-active' : ''}" data-tl-cat="${esc(c)}">${esc(c)}</button>`).join('')}
          </div>
          <div class="segmented">
            ${[['all', 'All'], ['upcoming', 'Upcoming / Active'], ['past', 'Past']].map(([v, l]) => `<button type="button" class="seg-btn ${ui.tlDate === v ? 'is-active' : ''}" data-tl-date="${v}">${l}</button>`).join('')}
          </div>
        </div>
      </div>

      <div class="activity-feed-line">
        ${filtered.map((item) => `
          <article class="activity-feed-item ${item.tone ? `activity-feed-item--${item.tone}` : ''}">
            <div class="flex-between mb-1">
              <span class="badge badge-sky">${esc(item.category)}</span>
              <span class="text-xs mono text-muted">${esc(item.date)}</span>
            </div>
            <h3 style="font-size:0.98rem;">${esc(item.title)}</h3>
            <p class="text-xs text-muted mt-1 mb-2">${esc(item.desc)}</p>
            <button type="button" class="btn btn-outline btn-xs" ${item.actionAttr}>${esc(item.actionLabel)} →</button>
          </article>
        `).join('')}
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     MAIN INNOVATION HUB PAGE (#innovation)
     ------------------------------------------------------------------------ */
  function renderInnovationHub() {
    let bodyHtml = '';
    if (ui.hubTab === 'arena') bodyHtml = renderArena();
    else if (ui.hubTab === 'leaderboard') bodyHtml = renderLeaderboard();
    else if (ui.hubTab === 'qr') bodyHtml = renderQrDemo();
    else bodyHtml = renderTimeline();

    return `
      <section class="page-hero-band">
        <div class="container page-hero-inner">
          <div>
            <span class="badge badge-sky mb-2">${icon('rocket', 12)} Advanced Innovation Suite</span>
            <h1>Innovation Arena & Activity Hub</h1>
            <p class="section-lead">Compete in campus innovation challenges, preview rankings, test simulated QR check-in, and explore the centralized activity timeline.</p>
          </div>
          <div class="flex-row">
            <button type="button" class="btn btn-secondary btn-sm" data-nav="projects">${icon('code', 14)} Project Showcase</button>
            <button type="button" class="btn btn-primary btn-sm" data-nav="innovation-wall">${icon('sparkles', 14)} Innovation Wall</button>
          </div>
        </div>
      </section>
      <section class="section-light">
        <div class="container">
          <div class="tabs-bar" role="tablist">
            <button type="button" class="tab-btn ${ui.hubTab === 'arena' ? 'is-active' : ''}" data-hub-tab="arena">${icon('zap', 15)} Challenge Arena</button>
            <button type="button" class="tab-btn ${ui.hubTab === 'leaderboard' ? 'is-active' : ''}" data-hub-tab="leaderboard">${icon('award', 15)} Leaderboard (Demo)</button>
            <button type="button" class="tab-btn ${ui.hubTab === 'qr' ? 'is-active' : ''}" data-hub-tab="qr">${icon('shieldCheck', 15)} QR Check-in Demo</button>
            <button type="button" class="tab-btn ${ui.hubTab === 'timeline' ? 'is-active' : ''}" data-hub-tab="timeline">${icon('clock', 15)} Activity Timeline</button>
          </div>
          ${bodyHtml}
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     5. Mentor Connect & Expert Office Hours (Embedded in Community Hub)
     ------------------------------------------------------------------------ */
  function renderMentorConnect() {
    const s = store.getState();
    const mq = (ui.mentorQuery || '').trim().toLowerCase();
    const list = (s.officeHourSlots || []).filter((m) => (ui.mentorGroup === 'All' || m.group === ui.mentorGroup) && (!mq || `${m.mentorName} ${m.group} ${m.expertise}`.toLowerCase().includes(mq)));
    const reqs = s.mentorshipRequests || [];
    const canDecide = ['principal', 'hod', 'faculty', 'alumni', 'admin'].includes(s.session.role);

    return `
      <div class="db-sync-card mb-3" aria-label="Student to Mentor connection diagram">
        <svg width="160" height="40" viewBox="0 0 160 40" style="flex-shrink:0;" role="img" aria-label="Student connected to mentor">
          <circle cx="24" cy="20" r="11" fill="#DCEBFA" stroke="#14243A" stroke-width="1.6"/>
          <text x="24" y="23" text-anchor="middle" fill="#14243A" font-family="JetBrains Mono,monospace" font-size="8" font-weight="700">ST</text>
          <line x1="36" y1="20" x2="124" y2="20" stroke="#C2D0E3" stroke-width="2"/>
          <line class="db-sync-pulse" x1="36" y1="20" x2="124" y2="20"/>
          <circle cx="136" cy="20" r="11" fill="#14243A" stroke="#39B8D5" stroke-width="1.6"/>
          <text x="136" y="23" text-anchor="middle" fill="#FFFFFF" font-family="JetBrains Mono,monospace" font-size="8" font-weight="700">MN</text>
        </svg>
        <div style="min-width:0;flex:1 1 200px;">
          <div class="mono text-xs fw-700 text-royal">MENTOR CONNECT PIPELINE (LOCAL DEMO)</div>
          <div class="text-xs text-muted">Displays verified supplied faculty names with zero invented biographies, contact details, or photos. Alumni and Industry entries are placeholder demo slots.</div>
        </div>
      </div>

      <div class="flex-between mb-3" style="gap:0.75rem;flex-wrap:wrap;">
        <div class="pill-group">
          ${['All', 'Faculty', 'Alumni', 'Industry'].map((g) => `<button type="button" class="pill-btn ${ui.mentorGroup === g ? 'is-active' : ''}" data-mg-filter="${g}">${g}</button>`).join('')}
        </div>
        <div class="search-box" style="max-width:260px;">
          <span class="search-icon">${icon('search', 15)}</span>
          <input id="mentor-search-inp" class="search-input" type="search" value="${esc(ui.mentorQuery || '')}" placeholder="Filter by expertise or name...">
        </div>
      </div>

      <div class="grid-3 mb-4 stagger-grid">
        ${list.map((m) => `
          <article class="card tilt-3d mentor-card-3d">
            <div class="card-top">
              <div class="flex-row" style="gap:0.65rem;">
                <div class="mentor-avatar-orbit">
                  <div class="avatar ${m.group === 'Faculty' ? 'avatar-navy' : m.group === 'Alumni' ? 'avatar-green' : ''}">${esc(initials(m.mentorName))}</div>
                  <span class="mentor-orbit-dot" aria-hidden="true"></span>
                </div>
                <div style="min-width:0;">
                  <div class="fw-700 text-sm">${esc(m.mentorName)}</div>
                  <span class="badge badge-sky">${esc(m.group)}</span>
                </div>
              </div>
            </div>
            <p class="text-xs text-muted mb-2">${esc(m.expertise)}</p>
            <p class="text-xs mb-3"><strong>Availability:</strong> ${esc(m.availability)}<br><span class="text-muted">${esc(m.note)}</span></p>
            <button type="button" class="btn btn-primary btn-xs mt-auto" data-book-office-hour="${esc(m.id)}">${icon('calendar', 13)} Request Office Hour</button>
          </article>
        `).join('')}
      </div>

      <div class="card">
        <div class="flex-between mb-2">
          <h3 style="font-size:1rem;">My Mentorship & Office Hour Requests (${reqs.length} Demo)</h3>
          <span class="badge badge-demo">${canDecide ? 'Accept / Decline Enabled (Demo)' : 'Switch to Faculty/Alumni to Accept/Decline'}</span>
        </div>
        ${reqs.length ? `
          <div style="display:flex;flex-direction:column;gap:0.5rem;">
            ${reqs.map((r) => `
              <div class="card card-flat" style="padding:0.7rem 0.85rem;flex-direction:row;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;">
                <div><strong class="text-xs">${esc(r.to)}</strong><div class="text-xs text-muted">${esc(r.topic)} • ${esc(r.date)}</div></div>
                <div class="flex-row" style="gap:0.35rem;">
                  <span class="badge ${statusBadgeClass(r.status)}">${esc(r.status)}</span>
                  ${r.status === 'Pending' && canDecide ? `
                    <button type="button" class="btn btn-success btn-xs" data-mr-status="${esc(r.id)}|Accepted">Accept</button>
                    <button type="button" class="btn btn-danger-outline btn-xs" data-mr-status="${esc(r.id)}|Declined">Decline</button>
                  ` : ''}
                  ${r.status === 'Pending' ? `<button type="button" class="btn btn-outline btn-xs" data-mr-status="${esc(r.id)}|Cancelled">Cancel</button>` : ''}
                </div>
              </div>
            `).join('')}
          </div>
        ` : '<p class="text-xs text-muted">No session requests yet.</p>'}
      </div>
    `;
  }

  function openOfficeHourModal(slotId) {
    const slot = (store.getState().officeHourSlots || []).find((m) => m.id === slotId);
    if (!slot) return;
    openModal({
      title: `Request Office Hour — ${slot.mentorName}`,
      subtitle: `${slot.group} • ${slot.availability} (Local Demo Request)`,
      size: 'sm',
      bodyHtml: `
        <form id="oh-req-form">
          <div class="form-group mb-2"><label class="form-label" for="oh-topic">Topic / Question *</label><input id="oh-topic" class="form-control" placeholder="e.g. Project architecture review" required></div>
          <div class="form-group mb-3"><label class="form-label" for="oh-date">Preferred Date (Tentative)</label><input id="oh-date" type="date" class="form-control" value="2027-01-21"></div>
          <button type="submit" class="btn btn-primary btn-sm w-full">Submit Demo Request</button>
        </form>
      `,
      onMount(body) {
        body.querySelector('#oh-req-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const topic = body.querySelector('#oh-topic').value.trim();
          if (topic.length < 4) return toast('Enter a brief topic.', 'warning');
          store.getState().mentorshipRequests.unshift({
            id: uid('mr'), from: store.getState().studentProfile.studentName, to: slot.mentorName,
            topic, status: 'Pending', date: body.querySelector('#oh-date').value || 'Demo Request'
          });
          store.save();
          store.addNotification('Mentorship Request Logged (Demo)', `Pending request for ${slot.mentorName}: "${topic}".`, 'info');
          if (window.CSHub.engine) window.CSHub.engine.logActivity({ category: 'Mentorship', title: `Office Hour Requested: ${slot.mentorName}`, desc: topic, route: 'community', subtab: 'mentors' });
          if (window.CSHub.events) window.CSHub.events.emit('mentor:requested', { to: slot.mentorName, topic });
          toast('Demo office hour request submitted locally.', 'success');
          closeModal();
          window.CSHub.app.rerender();
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     6. Workshop Feedback Insights Card (Demo Analytics)
     ------------------------------------------------------------------------ */
  function renderFeedbackInsights() {
    const fbs = store.getState().feedback || [];
    const total = fbs.length;
    const avg = total ? (fbs.reduce((sum, f) => sum + Number(f.rating || 0), 0) / total).toFixed(1) : '0.0';
    const counts = [5, 4, 3, 2, 1].map((st) => ({
      label: `${st} Star`,
      value: fbs.filter((f) => Number(f.rating) === st).length
    }));
    return `
      <div class="card mb-4">
        <div class="flex-between mb-3">
          <div>
            <h3 style="font-size:1.1rem;">Workshop Feedback Insights</h3>
            <p class="text-xs text-muted">Aggregated from current local demonstration entries.</p>
          </div>
          <span class="badge badge-demo">Sample Data</span>
        </div>
        <div class="grid-2" style="align-items:center;">
          <div style="text-align:center;">
            <div style="font-family:var(--font-display);font-size:2.6rem;font-weight:700;color:var(--deep-navy);line-height:1;">${esc(avg)} / 5</div>
            <div style="color:#D97706;letter-spacing:0.12em;margin:0.3rem 0;">${'★'.repeat(Math.round(Number(avg)))}${'☆'.repeat(5 - Math.round(Number(avg)))}</div>
            <p class="text-xs text-muted">Based on ${total} demo response(s)</p>
          </div>
          <div style="display:flex;flex-direction:column;gap:0.45rem;">
            ${counts.map((c) => {
              const pct = total ? Math.round((c.value / total) * 100) : 0;
              return `<div class="skill-meter-row"><div class="flex-between text-xs"><span>${c.label}</span><span class="mono text-muted">${c.value} (${pct}%)</span></div><div class="progress-track"><div class="progress-fill" style="width:${pct}%;"></div></div></div>`;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     Bindings
     ------------------------------------------------------------------------ */
  function bind(root, rerender) {
    root.querySelectorAll('[data-hub-tab]').forEach((b) => b.addEventListener('click', () => { ui.hubTab = b.dataset.hubTab; rerender(); }));
    root.querySelectorAll('[data-ch-cat]').forEach((b) => b.addEventListener('click', () => { ui.challengeCat = b.dataset.chCat; rerender(); }));
    root.querySelectorAll('[data-lb-cat]').forEach((b) => b.addEventListener('click', () => { ui.lbCat = b.dataset.lbCat; rerender(); }));
    root.querySelectorAll('[data-tl-cat]').forEach((b) => b.addEventListener('click', () => { ui.tlCat = b.dataset.tlCat; rerender(); }));
    root.querySelectorAll('[data-tl-date]').forEach((b) => b.addEventListener('click', () => { ui.tlDate = b.dataset.tlDate; rerender(); }));
    root.querySelectorAll('[data-submit-challenge]').forEach((b) => b.addEventListener('click', () => openChallengeSubmitModal(b.dataset.submitChallenge)));
    const createCh = root.querySelector('#btn-create-challenge');
    if (createCh) createCh.addEventListener('click', () => openChallengeEditorModal(''));
    root.querySelectorAll('[data-edit-challenge]').forEach((b) => b.addEventListener('click', () => openChallengeEditorModal(b.dataset.editChallenge)));
    root.querySelectorAll('[data-judge-sub]').forEach((b) => b.addEventListener('click', () => openJudgeSubmissionModal(b.dataset.judgeSub)));

    const qrSel = root.querySelector('#qr-ws-select');
    if (qrSel) qrSel.addEventListener('change', (e) => { ui.qrWorkshopId = e.target.value; rerender(); });
    const simBtn = root.querySelector('#btn-sim-checkin');
    if (simBtn) {
      simBtn.addEventListener('click', () => {
        const s = store.getState();
        const ws = s.workshops.find((w) => w.id === ui.qrWorkshopId) || s.workshops[0];
        if (!ws) return;
        s.qrCheckins = s.qrCheckins || [];
        if (s.qrCheckins.includes(ws.id)) {
          toast(`Already checked in for "${ws.title}" (duplicate prevented).`, 'warning');
          return;
        }
        s.qrCheckins.push(ws.id);
        s.attendanceDemo = s.attendanceDemo || {};
        s.attendanceDemo[ws.id] = Number(s.attendanceDemo[ws.id] || ws.enrolledDemo || 20) + 1;
        const V = window.CSHub.venues;
        const vObj = V ? V.findVenue(s.venues, ws.venueId) : null;
        s.studentAttendanceHistory.unshift({
          workshopId: ws.id, title: ws.title, date: ws.date || 'TBA',
          venue: vObj ? vObj.name : ws.location, code: `CSHUB-DEMO-${ws.id.replace(/^ws-/, '').toUpperCase()}`, status: 'Checked In (Demo)'
        });
        store.addNotification('Demo QR Check-in Recorded', `Simulated attendance logged for "${ws.title}".`, 'registration');
        if (window.CSHub.engine) {
          window.CSHub.engine.logActivity({ category: 'Workshop', title: `QR Check-in (Demo): ${ws.title}`, desc: 'Simulated attendance recorded (+80 demo pts).', route: 'innovation', subtab: 'qr' });
          window.CSHub.engine.checkAchievementsAndScore(`QR check-in: ${ws.title}`);
        }
        if (window.CSHub.events) window.CSHub.events.emit('attendance:checked-in', { workshopId: ws.id });
        toast('Simulated QR check-in recorded locally (+80 demo pts)!', 'success');
        store.save();
        rerender();
      });
    }
    const undoBtn = root.querySelector('#btn-sim-undo-checkin');
    if (undoBtn) {
      undoBtn.addEventListener('click', () => {
        const s = store.getState();
        const ws = s.workshops.find((w) => w.id === ui.qrWorkshopId) || s.workshops[0];
        if (!ws) return;
        s.qrCheckins = (s.qrCheckins || []).filter((id) => id !== ws.id);
        s.attendanceDemo = s.attendanceDemo || {};
        s.attendanceDemo[ws.id] = Math.max(0, Number(s.attendanceDemo[ws.id] || 1) - 1);
        s.studentAttendanceHistory = s.studentAttendanceHistory.filter((h) => h.workshopId !== ws.id);
        if (window.CSHub.engine) window.CSHub.engine.checkAchievementsAndScore(`Undid QR check-in: ${ws.title}`);
        store.save();
        toast('Demo check-in undone.', 'info');
        rerender();
      });
    }
  }

  function handleCommunityMentorBind(root, rerender) {
    root.querySelectorAll('[data-mg-filter]').forEach((b) => b.addEventListener('click', () => { ui.mentorGroup = b.dataset.mgFilter; rerender(); }));
    const mSearch = root.querySelector('#mentor-search-inp');
    if (mSearch) mSearch.addEventListener('input', (e) => { ui.mentorQuery = e.target.value; rerender(true, '#mentor-search-inp'); });
    root.querySelectorAll('[data-book-office-hour]').forEach((b) => b.addEventListener('click', () => openOfficeHourModal(b.dataset.bookOfficeHour)));
    root.querySelectorAll('[data-mr-status]').forEach((b) => {
      b.addEventListener('click', () => {
        const [id, nextStatus] = b.dataset.mrStatus.split('|');
        const req = (store.getState().mentorshipRequests || []).find((r) => r.id === id);
        if (!req) return;
        req.status = nextStatus;
        store.save();
        store.addNotification(`Mentorship ${nextStatus} (Demo)`, `Request to ${req.to} marked "${nextStatus}".`, 'info');
        if (window.CSHub.engine) {
          window.CSHub.engine.logActivity({ category: 'Mentorship', title: `Mentorship ${nextStatus}: ${req.to}`, desc: req.topic, route: 'community', subtab: 'mentors' });
          window.CSHub.engine.checkAchievementsAndScore(`Mentorship ${nextStatus}: ${req.to}`);
        }
        if (window.CSHub.events) window.CSHub.events.emit('mentor:updated', { id, status: nextStatus });
        toast(`Mentorship request marked ${nextStatus} (demo).`, nextStatus === 'Accepted' ? 'success' : 'info');
        rerender();
      });
    });
  }

  window.CSHub.innovation = {
    ui,
    renderInnovationHub,
    renderMentorConnect,
    renderFeedbackInsights,
    renderDemoQrSvg,
    bind,
    handleCommunityMentorBind
  };
})();
