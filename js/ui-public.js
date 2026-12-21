/* ==========================================================================
   CS WORKSHOP HUB — PUBLIC WEBSITE VIEWS
   Home (12 sections), AI Workshop Finder, Workshop Marketplace & Schedule,
   Project Showcase, Innovation Wall, Community Hub, Learning Hub & Live
   Sessions, Announcements, About (Leadership/Faculty/Archive/Feedback), Contact
   ========================================================================== */

window.CSHub = window.CSHub || {};

(function () {
  'use strict';

  const { esc, safeUrl, isValidLinkedInUrl, initials, uid, formatINR, formatDateShort, statusBadgeClass, toast, copyText, openModal, closeModal } = window.CSHub.utils;
  const { icon } = window.CSHub.icons;
  const store = window.CSHub.store;
  const ai = window.CSHub.aiEngine;
  const modals = window.CSHub.modals;

  const ui = {
    wsSearch: '',
    wsDomain: 'All',
    wsCat: 'All',
    wsPay: 'all', // all | Free | Paid
    wsMaxPrice: 'any',
    wsMode: 'all',
    wsLevel: 'all',
    wsDuration: 'all',
    wsCert: 'all',
    wsEligibility: 'all',
    wsLang: 'all',
    wsVenue: 'all',
    wsSort: 'default',
    wsStatus: 'all', // all | upcoming | past
    wsTab: 'catalog', // catalog | schedule | venues
    scheduleDay: 'day1',
    aiPrefs: {
      query: '',
      domain: 'All',
      course: '',
      skills: '',
      interests: '',
      careerGoal: '',
      budget: 'auto',
      mode: 'Any',
      level: 'Any',
      duration: 'any',
      certificate: 'any'
    },
    projSearch: '',
    projDomain: 'All',
    projCat: 'All',
    projStatus: 'All',
    projIdeaOnly: false,
    commTab: 'qa', // qa | team | opportunities | alumni | problems | guests
    qaCat: 'All',
    qaSearch: '',
    oppCat: 'All',
    oppSearch: '',
    oppSavedOnly: false,
    probCat: 'All',
    guestCat: 'All',
    teamReq: { idea: '', technologies: 'Python, JavaScript', roles: 'Frontend Developer, ML Engineer', group: 'Any', duration: '4 weeks' },
    learnTab: 'recorded', // recorded | live
    learnDomain: 'All',
    learnSearch: '',
    learnCat: 'All',
    learnSavedOnly: false,
    liveStatus: 'All',
    annCat: 'All',
    archiveEmptyPreview: false,
    fbRating: 5
  };

  /* ------------------------------------------------------------------------
     Shared Card Builders
     ------------------------------------------------------------------------ */
  function workshopCardHtml(ws, matchMeta = null) {
    const s = store.getState();
    const isSaved = s.savedWorkshops.includes(ws.id);
    const isCompared = s.compareList.includes(ws.id);
    const isUpcoming = ws.status === 'upcoming';
    const eng = window.CSHub.engine;
    const seatsLeft = eng ? eng.seatsRemaining(ws) : Math.max(0, (ws.capacity || 60) - (ws.enrolledDemo || 0));
    const isReg = s.registeredWorkshops.includes(ws.id);
    const V = window.CSHub.venues;
    const venueObj = V ? V.findVenue(s.venues, ws.venueId) : null;
    const venueLabel = venueObj ? venueObj.name : ws.location;
    const venueCapNote = venueObj ? ` • ${venueObj.type}` : '';
    const capTotal = Math.max(1, Number(ws.capacity || 60));
    const capTaken = Math.max(0, Number(ws.enrolledDemo || 0));
    const fillPct = Math.min(100, Math.round((capTaken / capTotal) * 100));
    const canManageWs = ['principal', 'hod', 'faculty', 'admin'].includes(s.session.role);
    const catIconMap = { 'AI': 'sparkles', 'Machine Learning': 'cpu', 'Python': 'code', 'Java': 'code', 'Data Science': 'barChart', 'Web Development': 'globe', 'Cyber Security': 'shield', 'Cloud Computing': 'cloud', 'IoT': 'cpu', 'Research': 'bookOpen', 'Hackathons': 'zap' };
    const catIcon = catIconMap[ws.category] || 'layers';
    return `
      <article class="card card-interactive tilt-3d" data-ws-card-id="${esc(ws.id)}">
        <div class="card-top">
          <div class="flex-row" style="gap:0.35rem;align-items:center;">
            <span class="ws-cat-icon-float" aria-hidden="true">${icon(catIcon, 14)}</span>
            ${window.CSHub.visuals ? window.CSHub.visuals.domainBadgeHtml(ws.domain || 'Computer Science') : ''}
            <span class="badge badge-sky">${esc(ws.eventType || ws.category)}</span>
            <span class="badge ${ws.paymentType === 'Free' ? 'badge-green' : 'badge-amber'}">${esc(formatINR(ws.price))}</span>
            ${ws.cancelled ? '<span class="badge badge-danger">Cancelled</span>' : (!isUpcoming ? '<span class="badge badge-gray">Past</span>' : '')}
          </div>
          ${matchMeta ? `<span class="badge-match">${matchMeta.score}% match</span>` : `<span class="badge badge-gray">${esc(ws.mode)}</span>`}
        </div>
        <h3 class="card-title">${esc(ws.title)}</h3>
        <p class="card-desc">${esc(ws.shortDesc)}</p>
        ${matchMeta ? `
          <div class="card card-flat mb-2" style="padding:0.7rem 0.85rem;">
            <div class="text-xs fw-600 text-royal mb-1">Why recommended (rule-based):</div>
            <ul style="padding-left:1rem;font-size:0.76rem;color:var(--slate-gray);display:flex;flex-direction:column;gap:0.18rem;">
              ${matchMeta.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}
            </ul>
            ${(matchMeta.skillGaps && matchMeta.skillGaps.length) ? `<div class="text-xs mt-1"><strong>Skill gaps covered:</strong> <span class="text-muted">${esc(matchMeta.skillGaps.join(', '))}</span></div>` : ''}
            ${matchMeta.careerRelevance ? `<div class="text-xs mt-1"><strong>Career relevance:</strong> <span class="text-muted">${esc(matchMeta.careerRelevance)}</span></div>` : ''}
            ${(() => {
              const resMatch = (s.learningResources || []).find((lr) => lr.category === ws.category || (lr.domain && lr.domain === ws.domain));
              return resMatch ? `<div class="text-xs mt-1"><strong>Suggested resource:</strong> <button type="button" style="background:none;border:none;color:var(--royal-blue);cursor:pointer;padding:0;font-weight:600;text-decoration:underline;" data-open-resource="${esc(resMatch.id)}">${esc(resMatch.title)}</button></div>` : '';
            })()}
            ${matchMeta.nextWorkshop ? `<div class="text-xs mt-1"><strong>Next suggested:</strong> <button type="button" style="background:none;border:none;color:var(--royal-blue);cursor:pointer;padding:0;font-weight:600;text-decoration:underline;" data-open-workshop="${esc(matchMeta.nextWorkshop.id)}">${esc(matchMeta.nextWorkshop.title)}</button></div>` : ''}
          </div>
        ` : ''}
        <div class="card-specs">
          <div class="spec-item">${icon('calendar', 13)} <span>${esc(ws.dateDisplay || formatDateShort(ws.date))}</span></div>
          <div class="spec-item">${icon('clock', 13)} <span>${esc(ws.duration)} • ${esc(ws.level)}</span></div>
          <div class="spec-item" title="${esc(venueLabel)}${esc(venueCapNote)}">${icon('mapPin', 13)} <span>${esc(venueLabel)}</span></div>
          <div class="spec-item">${icon(ws.mode === 'Offline' ? 'award' : 'video', 13)} <span>${ws.mode === 'Offline' ? (ws.certificate ? 'Certificate (Demo)' : 'No Certificate') : `${esc(ws.platform || 'Online')} • ${esc(ws.cancelled ? 'Cancelled' : (ws.meetingStatus || 'Scheduled'))}`}</span></div>
        </div>
        ${isUpcoming ? `
          <div class="mb-2">
            <div class="flex-between text-xs mb-1">
              <span class="badge ${seatsLeft <= 0 ? 'badge-danger' : seatsLeft <= 10 ? 'badge-amber' : 'badge-green'}">${seatsLeft <= 0 ? 'Full • Waitlist' : `${seatsLeft} demo seat${seatsLeft === 1 ? '' : 's'} left`}</span>
              <span class="mono text-muted">${capTaken}/${capTotal}${isReg ? ' • Joined' : ''}</span>
            </div>
            <div class="progress-track"><div class="progress-fill ${seatsLeft <= 0 ? '' : fillPct > 75 ? '' : 'progress-fill--green'}" style="width:${fillPct}%;${seatsLeft <= 0 ? 'background:#B91C1C;' : ''}"></div></div>
          </div>
        ` : ''}
        <div class="card-footer">
          <div class="flex-row" style="gap:0.3rem;">
            <button type="button" class="btn btn-outline btn-xs btn-icon" data-toggle-save-ws="${esc(ws.id)}" title="${isSaved ? 'Remove bookmark' : 'Save workshop'}" aria-label="${isSaved ? 'Remove bookmark' : 'Save workshop'}">${icon('bookmark', 14)}</button>
            <button type="button" class="btn ${isCompared ? 'btn-soft' : 'btn-outline'} btn-xs" data-toggle-compare-ws="${esc(ws.id)}">${icon('columns', 13)} ${isCompared ? 'Added' : 'Compare'}</button>
            ${canManageWs ? `<button type="button" class="btn btn-ghost btn-xs btn-icon" data-quick-del-ws="${esc(ws.id)}" title="Delete workshop (demo)" aria-label="Delete workshop">${icon('trash', 13)}</button>` : ''}
          </div>
          <button type="button" class="btn btn-primary btn-xs" data-open-workshop="${esc(ws.id)}">${isUpcoming ? 'View Details' : 'Archive Info'}</button>
        </div>
      </article>
    `;
  }

  function projectCardHtml(p, extraClass = '') {
    const s = store.getState();
    const liked = s.appreciatedProjects.includes(p.id);
    const V = window.CSHub.visuals;
    const mediaHtml = (p.visualKey && V)
      ? V.topicIllustration(p.visualKey, p.title)
      : `<img src="${esc(p.image || 'assets/images/project-ai-research.jpg')}" alt="${esc(p.title)}" loading="lazy" decoding="async">`;
    return `
      <article class="card card-interactive tilt-3d ${extraClass}" data-proj-card-id="${esc(p.id)}">
        <div class="card-media card-media--svg">
          ${mediaHtml}
          <span class="card-media-tag">${esc(p.isSampleIdea ? 'Sample Project Idea (Demo)' : (p.impactTag || p.category) + ' • DEMO')}</span>
        </div>
        <div class="card-top">
          <div class="flex-row" style="gap:0.35rem;">
            ${V ? V.domainBadgeHtml(p.domain || 'Computer Science') : ''}
            <span class="badge badge-sky">${esc(p.category)}</span>
          </div>
          <span class="badge ${p.isSampleIdea ? 'badge-demo' : statusBadgeClass(p.status)}">${esc(p.isSampleIdea ? 'Sample Idea' : p.status)}</span>
        </div>
        <h3 class="card-title">${esc(p.title)}</h3>
        <p class="card-desc">${esc(p.shortDesc)}</p>
        <div class="tag-list mb-3">
          ${(p.stack || []).slice(0, 4).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}
        </div>
        <div class="card-footer">
          <span class="text-xs text-muted">${icon('users', 13)} ${esc(p.course)}</span>
          <div class="flex-row" style="gap:0.35rem;">
            <button type="button" class="btn ${liked ? 'btn-soft' : 'btn-outline'} btn-xs" data-like-proj="${esc(p.id)}">${icon('heart', 13)} ${p.appreciations || 0}</button>
            <button type="button" class="btn btn-navy btn-xs" data-open-project="${esc(p.id)}">Inspect</button>
          </div>
        </div>
      </article>
    `;
  }

  function facultyCardHtml(f) {
    const li = isValidLinkedInUrl(f.linkedin) ? safeUrl(f.linkedin) : '';
    return `
      <article class="card card-interactive">
        <div class="flex-row mb-2" style="align-items:center;gap:0.85rem;">
          <div class="avatar">${esc(initials(f.name))}</div>
          <div style="min-width:0;">
            <h3 style="font-size:1.02rem;">${esc(f.name)}</h3>
            <p class="text-xs text-royal fw-600">${esc(f.designation)}</p>
            <p class="text-xs text-muted">${esc(f.department)}</p>
          </div>
        </div>
        <p class="text-xs text-muted mb-2">${f.teachingInterests ? `<strong>Teaching Interests:</strong> ${esc(f.teachingInterests)}` : 'Teaching interests & expertise editable in Faculty Demo Mode.'}</p>
        <div class="flex-between text-xs text-muted" style="border-top:1px solid var(--border-gray);padding-top:0.65rem;margin-top:auto;">
          <span>Demo Profile Placeholder</span>
          ${li ? `<a href="${esc(li)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-xs">${icon('linkedin', 13)} LinkedIn</a>` : '<span class="badge badge-demo">Editable</span>'}
        </div>
      </article>
    `;
  }

  function neuralNetworkSvgHtml() {
    return `
      <div class="nn-card mt-3" aria-label="Rule-based scoring pipeline diagram">
        <div class="flex-between mb-1">
          <span class="mono text-xs" style="color:var(--cyan-accent);">RULE-BASED SCORING FLOW</span>
          <span class="badge badge-demo" style="background:rgba(57,184,213,0.14);color:#DCEBFA;border-color:rgba(57,184,213,0.4);">No External LLM</span>
        </div>
        <svg class="nn-svg" viewBox="0 0 360 132" role="img" aria-label="Connected input nodes flowing through rule weights to match score">
          <!-- Static edges -->
          <path class="nn-edge" d="M52 24 C115 24, 125 36, 180 36 M52 54 C115 54, 125 36, 180 36 M52 54 C115 54, 125 68, 180 68 M52 84 C115 84, 125 68, 180 68 M52 84 C115 84, 125 100, 180 100 M52 110 C115 110, 125 100, 180 100 M180 36 C235 36, 250 68, 308 68 M180 68 L308 68 M180 100 C235 100, 250 68, 308 68"/>
          <!-- Animated signal pulses -->
          <path class="nn-edge-pulse" d="M52 24 C115 24, 125 36, 180 36 C235 36, 250 68, 308 68"/>
          <path class="nn-edge-pulse" style="animation-delay:-0.9s;" d="M52 54 C115 54, 125 68, 180 68 L308 68"/>
          <path class="nn-edge-pulse" style="animation-delay:-1.7s;" d="M52 110 C115 110, 125 100, 180 100 C235 100, 250 68, 308 68"/>
          <!-- Input layer -->
          <circle cx="52" cy="24" r="7" fill="#2855C5" stroke="#DCEBFA" stroke-width="1.5"/><text class="nn-node-lbl" x="22" y="27">Course</text>
          <circle cx="52" cy="54" r="7" fill="#2855C5" stroke="#DCEBFA" stroke-width="1.5"/><text class="nn-node-lbl" x="22" y="57">Skills</text>
          <circle cx="52" cy="84" r="7" fill="#2855C5" stroke="#DCEBFA" stroke-width="1.5"/><text class="nn-node-lbl" x="22" y="87">Budget</text>
          <circle cx="52" cy="110" r="7" fill="#2855C5" stroke="#DCEBFA" stroke-width="1.5"/><text class="nn-node-lbl" x="22" y="113">Mode</text>
          <!-- Hidden rule layer -->
          <circle cx="180" cy="36" r="9" fill="#1B304D" stroke="#39B8D5" stroke-width="2"/><text class="nn-node-lbl" x="180" y="18">Topic Wt</text>
          <circle cx="180" cy="68" r="9" fill="#1B304D" stroke="#39B8D5" stroke-width="2"/><text class="nn-node-lbl" x="180" y="88">Fit Rules</text>
          <circle cx="180" cy="100" r="9" fill="#1B304D" stroke="#39B8D5" stroke-width="2"/><text class="nn-node-lbl" x="180" y="121">Eligibility</text>
          <!-- Output score -->
          <circle cx="308" cy="68" r="14" fill="#25836A" stroke="#DCEBFA" stroke-width="2"/>
          <text x="308" y="71" text-anchor="middle" fill="#FFFFFF" font-family="JetBrains Mono,monospace" font-size="9" font-weight="700">%</text>
          <text class="nn-node-lbl" x="308" y="96">Match Score</text>
        </svg>
        <div class="flex-between text-xs mt-1" style="color:#9FB2CA;"><span>Local rule evaluation (deterministic)</span><span class="mono" style="color:#9EDEC8;">READY</span></div>
        <div class="progress-track mt-1" style="background:rgba(255,255,255,0.12);height:4px;"><div class="progress-fill" style="width:100%;background:linear-gradient(90deg,#2855C5,#39B8D5,#25836A);"></div></div>
      </div>
    `;
  }

  function algoVisualizerHtml() {
    return `
      <section class="section-light anim-reveal">
        <div class="container">
          <div class="section-header-split">
            <div>
              <span class="eyebrow">${icon('code', 12)} Computer Science Foundations</span>
              <h2 class="section-title">Interactive Algorithms & Data Structures</h2>
              <p class="section-lead">Explore sorting, binary tree traversal, and graph search right inside the hub — built with lightweight SVG & CSS (mobile-friendly, zero heavy 3D).</p>
            </div>
          </div>
          <div id="cs-algo-visualizer" class="algo-card">
            <div class="flex-between mb-3" style="gap:0.75rem;flex-wrap:wrap;">
              <div class="segmented" role="tablist" aria-label="Algorithm visualizations">
                <button type="button" class="seg-btn is-active" role="tab" aria-selected="true" data-algo-tab="sort">Bubble Sort</button>
                <button type="button" class="seg-btn" role="tab" aria-selected="false" data-algo-tab="bsearch">Binary Search</button>
                <button type="button" class="seg-btn" role="tab" aria-selected="false" data-algo-tab="bst">Binary Tree</button>
                <button type="button" class="seg-btn" role="tab" aria-selected="false" data-algo-tab="graph">Graph BFS</button>
              </div>
              <span class="badge badge-demo">Pure CSS / SVG • Zero WebGL</span>
            </div>

            <div data-algo-pane="sort">
              <div id="algo-sort-bars" class="sort-stage mb-2" aria-label="Bubble sort bar chart"></div>
              <div class="flex-between" style="gap:0.6rem;flex-wrap:wrap;">
                <span id="algo-sort-status" class="mono text-xs text-muted">Ready — press Play or Step</span>
                <div class="flex-row">
                  <button type="button" class="btn btn-primary btn-xs" id="algo-sort-play">Play Sort</button>
                  <button type="button" class="btn btn-outline btn-xs" id="algo-sort-step">Step</button>
                  <button type="button" class="btn btn-ghost btn-xs" id="algo-sort-shuffle">Shuffle</button>
                </div>
              </div>
            </div>

            <div data-algo-pane="bsearch" hidden>
              <div id="algo-bsearch-cells" class="bs-cells mb-2" aria-label="Sorted array binary search"></div>
              <div class="flex-between" style="gap:0.6rem;flex-wrap:wrap;">
                <span id="algo-bsearch-out" class="mono text-xs text-muted">Target: 48 — press Step</span>
                <div class="flex-row">
                  <button type="button" class="btn btn-primary btn-xs" id="algo-bsearch-step">Step</button>
                  <button type="button" class="btn btn-outline btn-xs" id="algo-bsearch-reset">Reset</button>
                </div>
              </div>
            </div>

            <div data-algo-pane="bst" hidden>
              <svg class="algo-svg mb-2" viewBox="0 0 420 190" role="img" aria-label="Binary Search Tree In-Order Traversal">
                <line x1="210" y1="36" x2="115" y2="95" stroke="#C2D0E3" stroke-width="2"/>
                <line x1="210" y1="36" x2="305" y2="95" stroke="#C2D0E3" stroke-width="2"/>
                <line x1="115" y1="95" x2="65" y2="152" stroke="#C2D0E3" stroke-width="2"/>
                <line x1="115" y1="95" x2="165" y2="152" stroke="#C2D0E3" stroke-width="2"/>
                <line x1="305" y1="95" x2="255" y2="152" stroke="#C2D0E3" stroke-width="2"/>
                <line x1="305" y1="95" x2="355" y2="152" stroke="#C2D0E3" stroke-width="2"/>
                <g class="algo-node" data-bst-node="16"><circle cx="210" cy="36" r="18"/><text x="210" y="36">16</text></g>
                <g class="algo-node" data-bst-node="8"><circle cx="115" cy="95" r="18"/><text x="115" y="95">8</text></g>
                <g class="algo-node" data-bst-node="24"><circle cx="305" cy="95" r="18"/><text x="305" y="95">24</text></g>
                <g class="algo-node" data-bst-node="4"><circle cx="65" cy="152" r="18"/><text x="65" y="152">4</text></g>
                <g class="algo-node" data-bst-node="12"><circle cx="165" cy="152" r="18"/><text x="165" y="152">12</text></g>
                <g class="algo-node" data-bst-node="20"><circle cx="255" cy="152" r="18"/><text x="255" y="152">20</text></g>
                <g class="algo-node" data-bst-node="28"><circle cx="355" cy="152" r="18"/><text x="355" y="152">28</text></g>
              </svg>
              <div class="flex-between" style="gap:0.6rem;flex-wrap:wrap;">
                <span id="algo-bst-out" class="mono text-xs text-muted">In-order: press Traverse</span>
                <button type="button" class="btn btn-primary btn-xs" id="algo-bst-play">Traverse In-Order</button>
              </div>
            </div>

            <div data-algo-pane="graph" hidden>
              <svg class="algo-svg mb-2" viewBox="0 0 460 175" role="img" aria-label="Graph BFS shortest path">
                <line class="graph-edge" data-g-edge="Discover-Learn" x1="56" y1="88" x2="146" y2="48"/>
                <line class="graph-edge" x1="56" y1="88" x2="146" y2="128"/>
                <line class="graph-edge" data-g-edge="Learn-Build" x1="146" y1="48" x2="246" y2="88"/>
                <line class="graph-edge" x1="146" y1="128" x2="246" y2="88"/>
                <line class="graph-edge" data-g-edge="Build-Review" x1="246" y1="88" x2="336" y2="52"/>
                <line class="graph-edge" data-g-edge="Review-Innovate" x1="336" y1="52" x2="404" y2="88"/>
                <line class="graph-edge" x1="246" y1="88" x2="404" y2="88"/>
                <g class="algo-node" data-g-node="Discover"><circle cx="56" cy="88" r="26"/><text x="56" y="88" font-size="9">Discover</text></g>
                <g class="algo-node" data-g-node="Learn"><circle cx="146" cy="48" r="23"/><text x="146" y="48" font-size="9">Learn</text></g>
                <g class="algo-node" data-g-node="Connect"><circle cx="146" cy="128" r="23"/><text x="146" y="128" font-size="9">Connect</text></g>
                <g class="algo-node" data-g-node="Build"><circle cx="246" cy="88" r="23"/><text x="246" y="88" font-size="9">Build</text></g>
                <g class="algo-node" data-g-node="Review"><circle cx="336" cy="52" r="23"/><text x="336" y="52" font-size="9">Review</text></g>
                <g class="algo-node" data-g-node="Innovate"><circle cx="404" cy="88" r="27"/><text x="404" y="88" font-size="9">Innovate</text></g>
              </svg>
              <div class="flex-between" style="gap:0.6rem;flex-wrap:wrap;">
                <span id="algo-graph-out" class="mono text-xs text-muted">BFS Path: press Run Search</span>
                <button type="button" class="btn btn-primary btn-xs" id="algo-graph-play">Run BFS Search</button>
              </div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     1. HOME — 12-Section Flagship Landing Page
     ------------------------------------------------------------------------ */
  function renderHome() {
    const s = store.getState();
    const D = window.CSHub.DATA;
    const upcomingWs = s.workshops.filter((w) => w.status === 'upcoming' && w.approvalStatus === 'Published').slice(0, 6);
    const featuredWs = s.workshops.find((w) => w.featured) || upcomingWs[0];
    const featuredProjects = s.projects.filter((p) => p.featured).slice(0, 4);
    const latestAnns = s.announcements.slice(0, 3);
    const sampleResources = s.learningResources.slice(0, 3);
    const livePreview = s.liveSessions.slice(0, 2);

    return `
      <!-- 1. Interactive 3D Innovation Universe Hero -->
      <section class="hero">
        <div class="hero-bg-grid" aria-hidden="true"></div>
        <div class="hero-depth-ring" aria-hidden="true"></div>
        <div class="container hero-grid">
          <div>
            <div class="hero-identity">
              <span class="hero-pill hero-pill--accent"><span class="live-pulse-dot" aria-hidden="true"></span> ${esc(D.meta.event)}</span>
              <span class="hero-pill">Dept. of Computer Science • ${esc(D.meta.institutionShort)}</span>
            </div>
            <h1 class="hero-headline">Where Code Meets <span>Mathematics and Electronics.</span></h1>
            <p class="hero-subtext">
              Discover workshops, visualize concepts, build projects and connect ideas across Computer Science, Mathematics and Electronics.
            </p>
            <div class="hero-cta-group">
              <button type="button" class="btn btn-primary" data-nav="workshops">${icon('layers', 16)} Explore Workshops</button>
              <button type="button" class="btn btn-secondary" data-nav="ai-finder">${icon('sparkles', 16)} Find My Workshop</button>
              <button type="button" class="btn btn-secondary" data-nav="innovation" data-subtab="arena">${icon('zap', 16)} Challenge Arena</button>
              <button type="button" class="btn btn-secondary" data-open-command>${icon('search', 16)} Search (⌘K)</button>
            </div>
            <div id="hero-live-stats" class="hero-facts">
              <div><span class="hero-fact-label">Live Workshops</span><span class="hero-stat-value" data-hero-stat="workshops" data-count-to="${upcomingWs.length}">${upcomingWs.length}</span></div>
              <div><span class="hero-fact-label">Projects</span><span class="hero-stat-value" data-hero-stat="projects" data-count-to="${s.projects.length}">${s.projects.length}</span></div>
              <div><span class="hero-fact-label">Demo Learners</span><span class="hero-stat-value" data-hero-stat="learners" data-count-to="${s.sampleUsers.length + s.registrationsLog.filter((r) => r.status !== 'Cancelled (Demo)').length}">${s.sampleUsers.length + s.registrationsLog.filter((r) => r.status !== 'Cancelled (Demo)').length}</span></div>
              <div><span class="hero-fact-label">Challenges</span><span class="hero-stat-value" data-hero-stat="challenges" data-count-to="${(s.challenges || []).length}">${(s.challenges || []).length}</span></div>
            </div>
          </div>

          <div class="hero-visual">
            <div id="hero-cs-studio" class="cs-ide-shell" aria-label="Interdisciplinary Innovator Match Engine">
              <div class="im-header-bar">
                <span class="im-brand">INTERDISCIPLINARY INNOVATOR MATCH</span>
                <span class="im-status"><span id="im-status-dot" class="im-status-dot"></span><span id="im-status-text">Engine Ready • Local Demo</span></span>
              </div>
              <div class="cs-ide-chrome">
                <div class="cs-ide-dots" aria-hidden="true">
                  <span class="cs-ide-dot cs-ide-dot--r"></span>
                  <span class="cs-ide-dot cs-ide-dot--y"></span>
                  <span class="cs-ide-dot cs-ide-dot--g"></span>
                </div>
                <div class="cs-ide-tabs" role="tablist" aria-label="Code language tabs">
                  <button type="button" class="cs-ide-tab is-active" role="tab" aria-selected="true" data-ide-lang="python">innovate.py</button>
                  <button type="button" class="cs-ide-tab" role="tab" aria-selected="false" data-ide-lang="javascript">matcher.js</button>
                  <button type="button" class="cs-ide-tab" role="tab" aria-selected="false" data-ide-lang="sql">campus.sql</button>
                </div>
                <button type="button" class="cs-ide-run" id="cs-ide-run" aria-label="Run Interdisciplinary Innovator Match Engine">▶ Run Engine</button>
              </div>
              <div id="cs-ide-code" class="cs-ide-body" aria-live="polite"></div>

              <div class="im-controls-grid">
                <div>
                  <label class="im-ctrl-lbl" for="im-domain-select">Academic Domain</label>
                  <select id="im-domain-select" class="im-ctrl-input">
                    <option value="Interdisciplinary" selected>Interdisciplinary</option>
                    <option value="Computer Science">Computer Science</option>
                    <option value="Mathematics">Mathematics</option>
                    <option value="Electronics">Electronics</option>
                  </select>
                </div>
                <div>
                  <label class="im-ctrl-lbl" for="im-diff-select">Difficulty</label>
                  <select id="im-diff-select" class="im-ctrl-input">
                    <option value="Any">Any Level</option>
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label class="im-ctrl-lbl" for="im-goal-select">Learning Goal</label>
                  <select id="im-goal-select" class="im-ctrl-input">
                    <option value="">Any Goal</option>
                    ${D.constants.careerGoals.map((g) => `<option value="${esc(g)}">${esc(g)}</option>`).join('')}
                  </select>
                </div>
                <div>
                  <label class="im-ctrl-lbl" for="im-cat-select">Preferred Category</label>
                  <select id="im-cat-select" class="im-ctrl-input">
                    <option value="">Auto Match</option>
                    ${['AI', 'Machine Learning', 'Web Development', 'Cyber Security', 'Data Science', 'Linear Algebra', 'Mathematical Modelling', 'Applied Statistics', 'Numerical Methods', 'Digital Electronics', 'Arduino & IoT', 'Embedded Systems', 'Signal Processing', 'Interdisciplinary'].map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
                  </select>
                </div>
                <div style="grid-column:1 / -1;">
                  <label class="im-ctrl-lbl" for="im-interests-input">Interests (comma separated)</label>
                  <input id="im-interests-input" class="im-ctrl-input" placeholder="e.g. matrix, prediction, sensors, neural networks">
                </div>
              </div>

              <div class="im-skills-row" role="group" aria-label="Toggle skill nodes for deterministic matching">
                <span class="mono text-xs" style="color:var(--muted-dark-text);">Skills:</span>
                <div id="im-skills-box" class="flex-row" style="gap:0.3rem;"></div>
              </div>
              <svg id="im-packet-flow" class="im-packet-svg" viewBox="0 0 360 30" aria-hidden="true">
                <line x1="20" y1="15" x2="340" y2="15" stroke="rgba(220,235,250,0.22)" stroke-width="1.5"/>
                <line class="im-packet" x1="20" y1="15" x2="340" y2="15"/>
                <circle cx="24" cy="15" r="4" fill="#2855C5" stroke="#DCEBFA" stroke-width="1"/>
                <circle cx="128" cy="15" r="4" fill="#14243A" stroke="#39B8D5" stroke-width="1.5"/>
                <circle cx="232" cy="15" r="4" fill="#14243A" stroke="#39B8D5" stroke-width="1.5"/>
                <circle cx="336" cy="15" r="4.5" fill="#25836A" stroke="#DCEBFA" stroke-width="1"/>
              </svg>
              <div id="im-error-msg" class="im-error-banner" hidden role="alert"></div>
              <div class="im-result-panel">
                <div class="flex-between">
                  <span class="mono text-xs" style="color:#39B8D5;font-weight:700;">LOCAL RULE MATCH • NO EXTERNAL AI API</span>
                  <button type="button" class="btn btn-ghost btn-xs" id="im-reset-btn" style="color:var(--muted-dark-text);padding:0.15rem 0.45rem;">Reset</button>
                </div>
                <div class="progress-track" style="background:rgba(255,255,255,0.12);height:6px;"><div id="im-progress-fill" class="progress-fill" style="width:0%;background:linear-gradient(90deg,#2855C5,#39B8D5,#25836A);transition:width 360ms ease;"></div></div>
                <div class="im-match-grid">
                  <div class="im-match-cell"><span class="im-match-lbl">Domain</span><span id="im-match-domain" class="im-match-val">—</span></div>
                  <div class="im-match-cell"><span class="im-match-lbl">Track</span><span id="im-match-track" class="im-match-val">—</span></div>
                  <div class="im-match-cell"><span class="im-match-lbl">Compatibility</span><span id="im-match-score" class="im-match-val" style="color:#39B8D5;">—</span></div>
                  <div class="im-match-cell" style="grid-column:span 2;"><span class="im-match-lbl">Suggested Workshop</span><span id="im-match-activity" class="im-match-val">—</span></div>
                  <div class="im-match-cell"><span class="im-match-lbl">Project Idea</span><span id="im-match-project" class="im-match-val">—</span></div>
                </div>
                <div class="im-actions">
                  <span id="im-match-reason" class="text-xs" style="color:var(--muted-dark-text);flex:1 1 160px;">Select inputs and click Run Engine.</span>
                  <button type="button" class="btn btn-primary btn-xs" id="im-explore-btn">Explore Match →</button>
                </div>
                <div class="im-history-wrap">
                  <span class="mono" style="font-size:0.58rem;color:var(--muted-dark-text);text-transform:uppercase;">Execution History:</span>
                  <div id="im-history-list" class="flex-row" style="gap:0.3rem;"></div>
                </div>
              </div>
              <div id="cs-ide-terminal" class="cs-terminal" aria-live="polite"></div>
            </div>
            ${featuredWs ? `
              <aside class="featured-spotlight tilt-3d" aria-label="Featured workshop spotlight">
                <div class="spotlight-top">
                  <span class="spotlight-tag">Featured Track • ${esc(featuredWs.category)}</span>
                  <span class="badge badge-green">Dates TBA</span>
                </div>
                <h2 class="spotlight-title">${esc(featuredWs.title)}</h2>
                <div class="spotlight-meta">
                  <span><strong>Venue:</strong> ${esc(featuredWs.location)}</span>
                  <span><strong>Fee:</strong> ${esc(formatINR(featuredWs.price))}</span>
                </div>
                <div class="flex-row">
                  <button type="button" class="btn btn-outline btn-xs" data-open-workshop="${esc(featuredWs.id)}">Inspect Details</button>
                  <button type="button" class="btn btn-soft btn-xs" data-nav="innovation" data-subtab="qr">${icon('shieldCheck', 13)} QR Demo</button>
                  <button type="button" class="btn btn-primary btn-xs" data-nav="login">${icon('logIn', 13)} Role Demo</button>
                </div>
              </aside>
            ` : ''}
          </div>
        </div>
      </section>

      <!-- 1b. Three Academic Domains & Interdisciplinary Pipeline -->
      <section class="section-white anim-reveal">
        <div class="container">
          <div class="section-header-split">
            <div>
              <span class="eyebrow">${icon('layers', 12)} Interdisciplinary Ecosystem</span>
              <h2 class="section-title">Three Pillars of Modern Technical Innovation</h2>
              <p class="section-lead">Serving Computer Science, Mathematics, and Electronics equally inside one cohesive Sangamner College academic platform.</p>
            </div>
          </div>

          <div class="grid-3 mb-4 stagger-grid">
            ${[
              { domain: 'Computer Science', visual: 'ai-ml', desc: 'Build intelligent software, secure systems, databases, cloud architectures, and responsive web applications.', topics: ['AI/ML', 'Python', 'Java', 'Web Dev', 'Cybersecurity', 'Cloud'] },
              { domain: 'Mathematics', visual: 'linear-algebra', desc: 'Explore matrix transformations, calculus, differential equations, probability, and computational modelling.', topics: ['Linear Algebra', 'Calculus', 'Statistics', 'Geometry', 'Numerical Methods'] },
              { domain: 'Electronics', visual: 'arduino', desc: 'Design digital logic circuits, analyze waveforms, interface sensors, and build Arduino & IoT prototypes.', topics: ['Logic Gates', 'Analog Circuits', 'Arduino', 'IoT', 'Embedded Systems'] }
            ].map((dm) => `
              <article class="card card-interactive tilt-3d domain-discovery-card domain-discovery-card--${dm.domain === 'Mathematics' ? 'math' : dm.domain === 'Electronics' ? 'elec' : 'cs'}">
                <div class="card-media card-media--svg">
                  ${window.CSHub.visuals ? window.CSHub.visuals.topicIllustration(dm.visual, dm.domain) : ''}
                </div>
                <div class="card-top">
                  ${window.CSHub.visuals ? window.CSHub.visuals.domainBadgeHtml(dm.domain) : ''}
                  <span class="text-xs mono text-muted">${s.workshops.filter((w) => (w.domain || 'Computer Science') === dm.domain && w.approvalStatus === 'Published').length} tracks</span>
                </div>
                <h3 class="card-title">${esc(dm.domain)}</h3>
                <p class="card-desc">${esc(dm.desc)}</p>
                <div class="tag-list mb-3">${dm.topics.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>
                <button type="button" class="btn btn-primary btn-xs mt-auto" data-explore-domain="${esc(dm.domain)}">Explore ${esc(dm.domain)} →</button>
              </article>
            `).join('')}
          </div>

          <div class="interdisc-flow" aria-label="Interdisciplinary connection pipeline">
            ${[
              ['Mathematics', 'Domain 01', '#39B8D5'],
              ['Algorithms', 'Logic Bridge', '#2855C5'],
              ['Computer Science', 'Domain 02', '#3867E8'],
              ['Electronics', 'Domain 03', '#25836A'],
              ['Real-world Innovation', 'Impact', '#DCEBFA']
            ].map(([label, sub, col], i, arr) => `
              <div class="interdisc-node" style="--node-col:${col};">
                <span class="interdisc-dot"></span>
                <div>
                  <span class="interdisc-sub">${sub}</span>
                  <strong class="interdisc-lbl">${label}</strong>
                </div>
              </div>
              ${i < arr.length - 1 ? '<span class="interdisc-connector" aria-hidden="true"><span class="interdisc-pulse"></span></span>' : ''}
            `).join('')}
          </div>
        </div>
      </section>

      <!-- 2. Department Introduction & Ecosystem Journey -->
      <section class="section-white anim-reveal">
        <div class="container">
          <div class="split-layout">
            <div>
              <span class="eyebrow">${icon('building', 12)} Digital Innovation Ecosystem</span>
              <h2 class="section-title">One Unified Platform for the Entire Computer Science Community</h2>
              <p class="section-lead mb-3">
                CS Workshop Hub brings together Principal <strong>Dr. Arun Gaikwad</strong>, HOD <strong>Prof. Shivaji Pansare</strong>, faculty, FY-to-PG students, guest speakers, industry mentors, and alumni of <strong>${esc(D.meta.institution)}</strong> into one connected academic environment.
              </p>
              <div class="notice-banner notice-banner--amber mb-3">
                ${icon('shield', 18)}
                <div><strong>Responsible Prototype Notice:</strong> This Technofest 2026–27 static frontend uses transparent local <strong>DEMO DATA</strong> and a <strong>DEMO LOGIN</strong> gateway. No real passwords, payments, emails, or external AI APIs are connected.</div>
              </div>
              <div class="cyber-card" aria-label="Cybersecurity and prototype hygiene">
                <div class="cyber-shield-wrap" aria-hidden="true">
                  ${icon('shieldCheck', 28)}
                  <div class="cyber-scan-beam"></div>
                </div>
                <div style="min-width:0;flex:1 1 200px;">
                  <div class="mono text-xs" style="color:var(--cyan-accent);font-weight:600;">SECURITY & PRIVACY HYGIENE</div>
                  <div class="text-xs" style="color:#DCEBFA;margin-top:0.15rem;">Frontend sanitization & honest local-storage boundaries enforced.</div>
                  <div class="cyber-blocks">
                    <span class="cyber-block">XSS Escaped</span>
                    <span class="cyber-block">HTTPS Links</span>
                    <span class="cyber-block">0 Stored Passwords</span>
                    <span class="cyber-block">0 API Keys</span>
                  </div>
                </div>
              </div>
            </div>
            <div class="card card-flat" style="padding:1rem;">
              <img loading="lazy" decoding="async" src="assets/images/cs-innovation-lab.jpg" alt="Editorial illustration of the Computer Science innovation lab and collaborative workshop space" style="border-radius:var(--radius-sm);width:100%;margin-bottom:0.9rem;border:1px solid var(--border-gray);">
              <div class="flex-between text-xs text-muted">
                <span><strong>${esc(D.meta.institutionShort)}</strong></span>
                <span class="badge badge-demo">Prototype Artwork</span>
              </div>
            </div>
          </div>
          <div class="journey-bar mt-4" aria-label="CS Workshop Hub journey">
            ${['DISCOVER', 'LEARN', 'PARTICIPATE', 'COLLABORATE', 'BUILD', 'SHOWCASE', 'CONNECT', 'GROW']
              .map((step, i, arr) => `<span class="journey-step">${step}</span>${i < arr.length - 1 ? '<span class="journey-arrow" aria-hidden="true">→</span>' : ''}`)
              .join('')}
          </div>
        </div>
      </section>

      <!-- 2b. Interactive Algorithms & Data Structures Visualizer -->
      ${algoVisualizerHtml()}

      <!-- 2c. Interactive Mathematics & Electronics Visual Labs -->
      <section class="section-white anim-reveal">
        <div class="container">
          <div class="section-header-split">
            <div>
              <span class="eyebrow">${icon('sparkles', 12)} Hands-On Concept Visualizers</span>
              <h2 class="section-title">Mathematics & Electronics Interactive Labs</h2>
              <p class="section-lead">Test derivatives, 2×2 matrix transforms, probability bands, digital logic gates, oscilloscope waveforms, and IoT sensor telemetry — pure SVG & JavaScript.</p>
            </div>
          </div>
          <div class="grid-2" style="gap:1.25rem;align-items:start;">
            ${window.CSHub.visuals ? window.CSHub.visuals.mathLabHtml() : ''}
            ${window.CSHub.visuals ? window.CSHub.visuals.electronicsLabHtml() : ''}
          </div>
        </div>
      </section>

      <!-- 3. AI Workshop Finder Preview -->
      <section class="section-sky anim-reveal">
        <div class="container">
          <div class="split-layout-alt" style="align-items:center;">
            <div>
              <span class="eyebrow">${icon('sparkles', 12)} Signature Feature</span>
              <h2 class="section-title">AI Workshop Finder</h2>
              <p class="section-lead mb-2">Find the Right Workshop. Build the Right Skills. Search in natural language by course, budget, mode, or career goal.</p>
              <p class="text-xs text-muted mb-3"><strong>Transparent Engine:</strong> Powered by a deterministic JavaScript rule-based scoring engine (no external AI API connected).</p>
              <button type="button" class="btn btn-navy btn-sm" data-nav="ai-finder">Open Full AI Workshop Finder ${icon('arrowRight', 15)}</button>
              ${neuralNetworkSvgHtml()}
            </div>
            <div class="ai-prompt-box">
              <form id="home-ai-form" class="ai-input-bar">
                <label for="home-ai-input" class="sr-only">Search workshops naturally</label>
                <input id="home-ai-input" type="text" placeholder='e.g. "Find free AI workshops for TY BCS students"'>
                <button type="submit" class="btn btn-primary">${icon('sparkles', 16)} Find Matches</button>
              </form>
              <div class="flex-row mt-2">
                <button type="button" class="sample-prompt-chip" data-home-ai-chip="Find free AI workshops for TY BCS students">Free AI for TY BCS</button>
                <button type="button" class="sample-prompt-chip" data-home-ai-chip="Show online Python workshops under ₹500">Online Python under ₹500</button>
                <button type="button" class="sample-prompt-chip" data-home-ai-chip="Suggest beginner Data Science workshops">Beginner Data Science</button>
                <button type="button" class="sample-prompt-chip" data-home-ai-chip="Find offline workshops near Sangamner">Offline in Sangamner</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 4. Upcoming Workshops -->
      <section class="section-light anim-reveal">
        <div class="container">
          <div class="section-header-split">
            <div>
              <span class="eyebrow">${icon('layers', 12)} Workshop Marketplace</span>
              <h2 class="section-title">Upcoming Hands-On Workshops</h2>
              <p class="section-lead">Free and paid demo workshops across AI, ML, Python, Java, Data Science, Web Development, Cyber Security, Cloud, and IoT.</p>
            </div>
            <div class="flex-row">
              <button type="button" class="btn btn-outline btn-sm" data-open-calendar>${icon('calendar', 15)} Event Calendar</button>
              <button type="button" class="btn btn-primary btn-sm" data-nav="workshops">View All ${s.workshops.length} Workshops</button>
            </div>
          </div>
          <div class="grid-3 stagger-grid">
            ${upcomingWs.map((w) => workshopCardHtml(w)).join('')}
          </div>
        </div>
      </section>

      <!-- 5. Featured Projects & 6. Innovation Wall -->
      <section class="section-white anim-reveal">
        <div class="container">
          <div class="section-header-split">
            <div>
              <span class="eyebrow">${icon('rocket', 12)} Student Builders</span>
              <h2 class="section-title">Featured Projects & Innovation Wall</h2>
              <p class="section-lead">Explore demonstration student prototypes tackling agriculture, campus management, sustainability, security, and healthcare.</p>
            </div>
            <div class="flex-row">
              <button type="button" class="btn btn-outline btn-sm" data-nav="projects">Project Showcase</button>
              <button type="button" class="btn btn-navy btn-sm" data-nav="innovation-wall">Open Innovation Wall</button>
            </div>
          </div>
          <div class="innovation-grid">
            ${featuredProjects.map((p, idx) => projectCardHtml(p, idx === 0 ? 'innovation-card-lg' : idx === 1 ? 'innovation-card-sm' : 'innovation-card-half')).join('')}
          </div>
        </div>
      </section>

      <!-- 6b. Official Campus Venues Highlight -->
      <section class="section-white anim-reveal">
        <div class="container">
          <div class="section-header-split">
            <div>
              <span class="eyebrow">${icon('building', 12)} Campus Venues (Demo Data)</span>
              <h2 class="section-title">Official Workshop & Event Venues</h2>
              <p class="section-lead">Explore campus spaces used for offline and hybrid sessions. Unknown capacities and availability remain editable until officially confirmed.</p>
            </div>
            <div class="flex-row">
              <button type="button" class="btn btn-outline btn-sm" data-open-calendar>${icon('calendar', 14)} Event Calendar</button>
              <button type="button" class="btn btn-primary btn-sm" data-nav="workshops" data-subtab="venues">View Venue Schedules</button>
            </div>
          </div>
          <div class="grid-4">
            ${(s.venues || []).map((v) => {
              const V = window.CSHub.venues;
              const cnt = V ? V.getUpcomingForVenue(v.id, s.workshops).length : 0;
              return `
                <article class="card card-interactive tilt-3d" style="border-top:3px solid var(--royal-blue);">
                  <div class="card-top">
                    <span class="badge badge-sky">${esc(v.type)}</span>
                    <span class="badge badge-demo">${cnt} demo slot${cnt === 1 ? '' : 's'}</span>
                  </div>
                  <h3 style="font-size:1rem;margin-bottom:0.4rem;">${esc(v.name)}</h3>
                  <p class="text-xs text-muted mb-2"><strong>Capacity:</strong> ${esc(V ? V.formatCapacity(v.capacity) : 'Not specified (Editable)')}</p>
                  <p class="text-xs text-muted mb-3">${esc(v.availability || 'Subject to Confirmation (Demo)')}</p>
                  <button type="button" class="btn btn-outline btn-xs mt-auto" data-nav="workshops" data-subtab="venues">Inspect Schedule →</button>
                </article>
              `;
            }).join('')}
          </div>
        </div>
      </section>

      <!-- 7. Faculty & Expert Section -->
      <section class="section-light anim-reveal">
        <div class="container">
          <div class="section-header-split">
            <div>
              <span class="eyebrow">${icon('users', 12)} Academic Leadership & Staff</span>
              <h2 class="section-title">Department Leadership, Faculty & Guest Experts</h2>
              <p class="section-lead">Official leadership and faculty names displayed without invented biographies, qualifications, contact info, or photographs.</p>
            </div>
            <button type="button" class="btn btn-outline btn-sm" data-nav="about">View Full Directory & Archive</button>
          </div>
          <div class="grid-2 mb-3">
            <div class="card card-navy" style="padding:1.4rem;">
              <div class="flex-row" style="gap:0.9rem;align-items:center;">
                <div class="avatar avatar-lg" style="background:var(--soft-sky-blue);color:var(--deep-navy);">${esc(initials(D.leadership.principal.name))}</div>
                <div>
                  <span class="badge badge-sky mb-1">Principal</span>
                  <h3 style="font-size:1.22rem;">${esc(D.leadership.principal.name)}</h3>
                  <p class="text-xs">${esc(D.meta.institutionShort)}</p>
                </div>
              </div>
              <p class="text-xs mt-2">Dedicated Principal Command Center demo module available via Role Login Gateway.</p>
            </div>
            <div class="card" style="padding:1.4rem;border-top:4px solid var(--royal-blue);">
              <div class="flex-row" style="gap:0.9rem;align-items:center;">
                <div class="avatar avatar-lg avatar-navy">${esc(initials(D.leadership.hod.name))}</div>
                <div>
                  <span class="badge badge-sky mb-1">Head of Department (CS)</span>
                  <h3 style="font-size:1.22rem;">${esc(D.leadership.hod.name)}</h3>
                  <p class="text-xs text-muted">Department of Computer Science</p>
                </div>
              </div>
              <p class="text-xs text-muted mt-2">Dedicated HOD Dashboard with workshop approval workflow & guest speaker coordination.</p>
            </div>
          </div>
          <div class="grid-4">
            ${s.facultyProfiles.map((f) => facultyCardHtml(f)).join('')}
          </div>
        </div>
      </section>

      <!-- 8. Student Achievements & Innovation Passport -->
      <section class="section-navy anim-reveal">
        <div class="container">
          <div class="split-layout" style="align-items:center;">
            <div>
              <span class="eyebrow">${icon('award', 12)} Innovation Passport (Demo)</span>
              <h2 class="section-title">Celebrate Skills, Certificates & Student Achievements</h2>
              <p class="section-lead mb-3">Every student profile from FY BCS to MCA tracks workshops attended, projects built, hackathon entries, mentorship, digital badges, and career milestones inside a shareable Innovation Passport preview.</p>
              <div class="flex-row">
                <button type="button" class="btn btn-primary" data-quick-demo="student">Preview Student Passport</button>
                <button type="button" class="btn btn-secondary" data-nav="community" data-subtab="team">Open AI Team Finder</button>
              </div>
            </div>
            <div class="grid-2" style="gap:0.9rem;">
              <div class="card tilt-3d" style="background:var(--deep-navy-elevated);border-color:var(--navy-border-strong);color:#fff;padding:1.1rem;">
                <span class="badge badge-demo mb-2">Demo Stat</span>
                <div data-count-to="${s.workshops.filter((w) => w.status === 'upcoming').length}" style="font-family:var(--font-display);font-size:1.95rem;font-weight:700;color:var(--soft-sky-blue);">${s.workshops.filter((w) => w.status === 'upcoming').length}</div>
                <div class="text-xs" style="color:var(--navy-text-muted);">Proposed Workshop Tracks</div>
              </div>
              <div class="card tilt-3d" style="background:var(--deep-navy-elevated);border-color:var(--navy-border-strong);color:#fff;padding:1.1rem;">
                <span class="badge badge-demo mb-2">Demo Stat</span>
                <div data-count-to="${s.projects.length}" style="font-family:var(--font-display);font-size:1.95rem;font-weight:700;color:var(--soft-sky-blue);">${s.projects.length}</div>
                <div class="text-xs" style="color:var(--navy-text-muted);">Showcase Demo Projects</div>
              </div>
              <div class="card tilt-3d" style="background:var(--deep-navy-elevated);border-color:var(--navy-border-strong);color:#fff;padding:1.1rem;">
                <span class="badge badge-demo mb-2">Demo Stat</span>
                <div data-count-to="${(s.challenges || []).length}" style="font-family:var(--font-display);font-size:1.95rem;font-weight:700;color:var(--cyan-accent);">${(s.challenges || []).length}</div>
                <div class="text-xs" style="color:var(--navy-text-muted);">Innovation Challenges</div>
              </div>
              <div class="card tilt-3d" style="background:var(--deep-navy-elevated);border-color:var(--navy-border-strong);color:#fff;padding:1.1rem;">
                <span class="badge badge-demo mb-2">Demo Stat</span>
                <div data-count-to="${s.opportunities.length}" style="font-family:var(--font-display);font-size:1.95rem;font-weight:700;color:var(--soft-sky-blue);">${s.opportunities.length}</div>
                <div class="text-xs" style="color:var(--navy-text-muted);">Opportunity Radar Slots</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 9. Live & Recorded Learning -->
      <section class="section-white anim-reveal">
        <div class="container">
          <div class="section-header-split">
            <div>
              <span class="eyebrow">${icon('bookOpen', 12)} Learning Hub</span>
              <h2 class="section-title">Live Sessions & Recorded Library</h2>
              <p class="section-lead">Google Meet, Zoom, and Microsoft Teams session links alongside PDF notes, PPT decks, and recorded workshops.</p>
            </div>
            <button type="button" class="btn btn-primary btn-sm" data-nav="learning-hub">Explore Learning Hub</button>
          </div>
          <div class="grid-3 mb-3">
            ${sampleResources.map((r) => `
              <article class="card card-interactive">
                <div class="card-top">
                  <span class="badge badge-sky">${esc(r.type)}</span>
                  <span class="text-xs text-muted">${esc(r.duration)}</span>
                </div>
                <h3 class="card-title">${esc(r.title)}</h3>
                <p class="card-desc">${esc(r.desc)}</p>
                <div class="card-footer">
                  <span class="badge badge-demo">${esc(r.category)}</span>
                  <button type="button" class="btn btn-outline btn-xs" data-open-resource="${esc(r.id)}">Open Slot</button>
                </div>
              </article>
            `).join('')}
          </div>
          <div class="grid-2">
            ${livePreview.map((lv) => `
              <div class="card card-flat" style="padding:1rem;flex-direction:row;align-items:center;justify-content:space-between;gap:1rem;flex-wrap:wrap;">
                <div>
                  <div class="flex-row mb-1"><span class="badge ${statusBadgeClass(lv.status)}">${esc(lv.status)}</span><span class="badge badge-gray">${esc(lv.provider)}</span></div>
                  <div class="fw-700 text-sm">${esc(lv.title)}</div>
                  <div class="text-xs text-muted">${esc(lv.date)} • ${esc(lv.time)}</div>
                </div>
                <button type="button" class="btn btn-outline btn-xs" data-nav="learning-hub" data-subtab="live">Live Sessions →</button>
              </div>
            `).join('')}
          </div>
        </div>
      </section>

      <!-- 10. Latest Announcements & 11. Alumni / Industry Connections -->
      <section class="section-light anim-reveal">
        <div class="container grid-2">
          <div>
            <div class="flex-between mb-3">
              <div>
                <span class="eyebrow">${icon('megaphone', 12)} Announcements</span>
                <h2 style="font-size:1.55rem;">Latest Updates</h2>
              </div>
              <button type="button" class="btn btn-outline btn-xs" data-nav="announcements">View All</button>
            </div>
            <div style="display:flex;flex-direction:column;gap:0.8rem;">
              ${latestAnns.map((a) => `
                <article class="card" style="padding:1rem;">
                  <div class="flex-between mb-1">
                    <span class="badge badge-sky">${esc(a.category)}</span>
                    <span class="text-xs mono text-muted">${esc(formatDateShort(a.date))}</span>
                  </div>
                  <h3 style="font-size:0.98rem;margin-bottom:0.25rem;">${esc(a.title)}</h3>
                  <p class="text-xs text-muted">${esc(a.body)}</p>
                </article>
              `).join('')}
            </div>
          </div>

          <div>
            <div class="flex-between mb-3">
              <div>
                <span class="eyebrow">${icon('briefcase', 12)} Alumni & Industry</span>
                <h2 style="font-size:1.55rem;">Connect Beyond the Classroom</h2>
              </div>
              <button type="button" class="btn btn-outline btn-xs" data-nav="community" data-subtab="alumni">Network</button>
            </div>
            <div class="card card-navy" style="padding:1.4rem;">
              <h3 style="font-size:1.18rem;margin-bottom:0.5rem;">Mentorship, Guest Talks & Local Innovation</h3>
              <p class="text-sm mb-3">Explore our Alumni Network, Guest Speaker Showcase, Opportunity Radar, and Campus Problem Bank built for Sangamner learners.</p>
              <div class="grid-2" style="gap:0.65rem;">
                <button type="button" class="btn btn-secondary btn-sm" data-nav="community" data-subtab="guests">${icon('award', 14)} Guest Showcase</button>
                <button type="button" class="btn btn-secondary btn-sm" data-nav="community" data-subtab="opportunities">${icon('compass', 14)} Opportunity Radar</button>
                <button type="button" class="btn btn-secondary btn-sm" data-nav="community" data-subtab="problems">${icon('lightbulb', 14)} Problem Bank</button>
                <button type="button" class="btn btn-primary btn-sm" data-nav="login">${icon('logIn', 14)} 7 Role Portals</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 12. Quick Contact Callout -->
      <section class="section-white section-compact">
        <div class="container">
          <div class="card card-flat" style="padding:1.75rem;flex-direction:row;align-items:center;justify-content:space-between;gap:1.5rem;flex-wrap:wrap;">
            <div>
              <h2 style="font-size:1.4rem;margin-bottom:0.35rem;">Ready to Explore the Department Digital Ecosystem?</h2>
              <p class="text-sm text-muted">Test any role dashboard in Demo Mode or reach the Department of Computer Science office (${esc(D.meta.phone)}).</p>
            </div>
            <div class="flex-row">
              <button type="button" class="btn btn-outline btn-sm" data-nav="contact">Contact Department</button>
              <button type="button" class="btn btn-primary btn-sm" data-nav="login">${icon('logIn', 15)} Open Demo Login Gateway</button>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     2. AI WORKSHOP FINDER
     ------------------------------------------------------------------------ */
  function renderAiFinder() {
    const D = window.CSHub.DATA;
    const s = store.getState();
    const pubPool = window.CSHub.engine ? window.CSHub.engine.getPublishedWorkshops(false) : s.workshops.filter((w) => w.approvalStatus === 'Published');
    const res = ai.recommendWorkshops(pubPool, ui.aiPrefs);
    const parsedTags = [];
    if (res.parsed.categories.length) parsedTags.push(`Topics: ${res.parsed.categories.join(', ')}`);
    if (res.parsed.budget !== 'any') parsedTags.push(`Budget: ${res.parsed.budget === 'free' ? 'Free' : 'Under ₹' + res.parsed.budget}`);
    if (res.parsed.mode !== 'Any') parsedTags.push(`Mode: ${res.parsed.mode}`);
    if (res.parsed.level !== 'Any') parsedTags.push(`Level: ${res.parsed.level}`);
    if (res.parsed.course) parsedTags.push(`Course: ${res.parsed.course}`);

    return `
      <section class="page-hero-band">
        <div class="container page-hero-inner">
          <div>
            <span class="badge badge-sky mb-2">${icon('sparkles', 12)} Rule-Based Recommendation Engine</span>
            <h1>AI Workshop Finder</h1>
            <p class="section-lead">Find the Right Workshop. Build the Right Skills. Enter natural language or refine your profile preferences below.</p>
          </div>
          <span class="badge badge-demo" style="background:var(--deep-navy-elevated);color:var(--soft-sky-blue);border-color:var(--navy-border-strong);">Transparent JS Rules • No External AI API</span>
        </div>
      </section>

      <section class="section-light">
        <div class="container">
          <div class="mb-3">${neuralNetworkSvgHtml()}</div>
          <div class="ai-prompt-box mb-4">
            <form id="ai-finder-form">
              <div class="ai-input-bar mb-2">
                <label for="ai-query-input" class="sr-only">Describe the workshop you need</label>
                <input id="ai-query-input" type="text" value="${esc(ui.aiPrefs.query)}" placeholder='Ask e.g. "Find free AI workshops for TY BCS students" or "Show online Python workshops under ₹500"'>
                <button type="submit" class="btn btn-primary">${icon('sparkles', 16)} Find My Workshop</button>
                <button type="button" class="btn btn-outline" id="ai-reset-btn">Reset</button>
              </div>
              <div class="flex-row mb-3">
                <span class="text-xs text-muted fw-600">Try:</span>
                ${[
                  'Find free AI workshops for TY BCS students.',
                  'Show online Python workshops under ₹500.',
                  'Suggest beginner Data Science workshops.',
                  'Find offline workshops near Sangamner.'
                ].map((q) => `<button type="button" class="sample-prompt-chip" data-ai-preset="${esc(q)}">${esc(q)}</button>`).join('')}
              </div>

              <div class="form-grid-3" style="padding-top:1rem;border-top:1px solid var(--border-gray);">
                <div class="form-group">
                  <label class="form-label" for="ai-domain">Academic Domain</label>
                  <select id="ai-domain" class="form-control">
                    ${['All', 'Computer Science', 'Mathematics', 'Electronics', 'Interdisciplinary'].map((dm) => `<option value="${esc(dm)}" ${ui.aiPrefs.domain === dm ? 'selected' : ''}>${dm === 'All' ? 'All Domains' : esc(dm)}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label" for="ai-course">Course / Academic Year</label>
                  <select id="ai-course" class="form-control">
                    <option value="">Any Course</option>
                    ${D.constants.courses.map((c) => `<option value="${esc(c)}" ${ui.aiPrefs.course === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label" for="ai-goal">Career Goal</label>
                  <select id="ai-goal" class="form-control">
                    <option value="">Any Career Goal</option>
                    ${D.constants.careerGoals.map((g) => `<option value="${esc(g)}" ${ui.aiPrefs.careerGoal === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label" for="ai-budget">Budget (INR Demo)</label>
                  <select id="ai-budget" class="form-control">
                    <option value="auto" ${ui.aiPrefs.budget === 'auto' ? 'selected' : ''}>Auto (from search query)</option>
                    <option value="free" ${ui.aiPrefs.budget === 'free' ? 'selected' : ''}>Free Only (₹0)</option>
                    <option value="100" ${ui.aiPrefs.budget === '100' ? 'selected' : ''}>Under ₹100</option>
                    <option value="500" ${ui.aiPrefs.budget === '500' ? 'selected' : ''}>Under ₹500</option>
                    <option value="1000" ${ui.aiPrefs.budget === '1000' ? 'selected' : ''}>Under ₹1,000</option>
                    <option value="2000" ${ui.aiPrefs.budget === '2000' ? 'selected' : ''}>Under ₹2,000</option>
                    <option value="any" ${ui.aiPrefs.budget === 'any' ? 'selected' : ''}>Any Budget</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label" for="ai-mode">Preferred Mode</label>
                  <select id="ai-mode" class="form-control">
                    ${['Any', 'Online', 'Offline', 'Hybrid'].map((m) => `<option value="${m}" ${ui.aiPrefs.mode === m ? 'selected' : ''}>${m}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label" for="ai-level">Learning Level</label>
                  <select id="ai-level" class="form-control">
                    ${['Any', 'Beginner', 'Intermediate', 'Advanced'].map((l) => `<option value="${l}" ${ui.aiPrefs.level === l ? 'selected' : ''}>${l}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label" for="ai-duration">Preferred Duration</label>
                  <select id="ai-duration" class="form-control">
                    <option value="any" ${ui.aiPrefs.duration === 'any' ? 'selected' : ''}>Any Duration</option>
                    <option value="short" ${ui.aiPrefs.duration === 'short' ? 'selected' : ''}>Short (≤ 2.5 hrs)</option>
                    <option value="medium" ${ui.aiPrefs.duration === 'medium' ? 'selected' : ''}>Half Day (≤ 4 hrs)</option>
                    <option value="long" ${ui.aiPrefs.duration === 'long' ? 'selected' : ''}>Bootcamp / Multi-day</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label" for="ai-skills">Current Skills (comma separated)</label>
                  <input id="ai-skills" class="form-control" value="${esc(ui.aiPrefs.skills)}" placeholder="e.g. HTML, Python, SQL">
                </div>
                <div class="form-group">
                  <label class="form-label" for="ai-interests">Technology Interests</label>
                  <input id="ai-interests" class="form-control" value="${esc(ui.aiPrefs.interests)}" placeholder="e.g. AI, Cyber Security, Cloud">
                </div>
                <div class="form-group">
                  <label class="form-label" for="ai-cert">Certificate Preference</label>
                  <select id="ai-cert" class="form-control">
                    <option value="any" ${ui.aiPrefs.certificate === 'any' ? 'selected' : ''}>Either</option>
                    <option value="yes" ${ui.aiPrefs.certificate === 'yes' ? 'selected' : ''}>Certificate Required (Demo)</option>
                  </select>
                </div>
              </div>
            </form>
          </div>

          <div class="flex-between mb-3">
            <div class="flex-row">
              <strong style="font-family:var(--font-display);font-size:1.15rem;">Top ${res.results.length} Recommended Workshops</strong>
              ${parsedTags.map((t) => `<span class="badge badge-sky">${esc(t)}</span>`).join('')}
            </div>
            <span class="text-xs text-muted">Scored deterministically on topic, budget, mode, course, level & career goal.</span>
          </div>

          <div class="grid-3 stagger-grid">
            ${res.results.map((r) => workshopCardHtml(r.workshop, r)).join('')}
          </div>

          <div class="notice-banner mt-4">
            ${icon('info', 18)}
            <div><strong>How this recommendation works (Honest Disclosure):</strong> This competition prototype uses a transparent local JavaScript keyword parser and additive scoring algorithm. No external LLM or AI API is connected. Match scores represent rule alignment against demonstration workshop metadata.</div>
          </div>
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     3. WORKSHOPS MARKETPLACE + 2-DAY SCHEDULE
     ------------------------------------------------------------------------ */
  function renderWorkshops() {
    const s = store.getState();
    const D = window.CSHub.DATA;
    const q = ui.wsSearch.trim().toLowerCase();

    const filtered = s.workshops.filter((ws) => {
      if (ws.approvalStatus !== 'Published') return false;
      if (ui.wsDomain !== 'All' && (ws.domain || 'Computer Science') !== ui.wsDomain) return false;
      if (ui.wsCat !== 'All' && ws.category !== ui.wsCat) return false;
      if (ui.wsPay !== 'all' && ws.paymentType !== ui.wsPay) return false;
      if (ui.wsMaxPrice !== 'any' && Number(ws.price || 0) > Number(ui.wsMaxPrice)) return false;
      if (ui.wsMode !== 'all' && ws.mode !== ui.wsMode) return false;
      if (ui.wsLevel !== 'all' && ws.level !== ui.wsLevel) return false;
      if (ui.wsCert === 'yes' && !ws.certificate) return false;
      if (ui.wsStatus !== 'all' && ws.status !== ui.wsStatus) return false;
      if (ui.wsDuration === 'short' && (ws.durationHours || 3) > 2.5) return false;
      if (ui.wsDuration === 'medium' && ((ws.durationHours || 3) <= 2.5 || (ws.durationHours || 3) > 4)) return false;
      if (ui.wsDuration === 'long' && (ws.durationHours || 3) <= 4) return false;
      if (ui.wsEligibility !== 'all' && !(ws.eligibility || []).includes('All UG / PG') && !(ws.eligibility || []).includes(ui.wsEligibility)) return false;
      if (ui.wsLang !== 'all' && !(ws.language || '').toLowerCase().includes(ui.wsLang.toLowerCase())) return false;
      if (ui.wsVenue === 'online' && ws.venueId) return false;
      if (ui.wsVenue !== 'all' && ui.wsVenue !== 'online' && ws.venueId !== ui.wsVenue) return false;
      if (q && !`${ws.title} ${ws.category} ${ws.shortDesc} ${ws.location} ${ws.organizer} ${(ws.skills || []).join(' ')}`.toLowerCase().includes(q)) return false;
      return true;
    });

    if (ui.wsSort === 'date') filtered.sort((a, b) => String(a.date || '9999').localeCompare(String(b.date || '9999')));
    else if (ui.wsSort === 'fee-asc') filtered.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    else if (ui.wsSort === 'fee-desc') filtered.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    else if (ui.wsSort === 'title') filtered.sort((a, b) => String(a.title).localeCompare(String(b.title)));
    else if (ui.wsSort === 'seats') filtered.sort((a, b) => (window.CSHub.engine ? window.CSHub.engine.seatsRemaining(b) - window.CSHub.engine.seatsRemaining(a) : 0));

    const schedItems = D.schedule[ui.scheduleDay] || [];

    return `
      <section class="page-hero-band">
        <div class="container page-hero-inner">
          <div>
            <span class="badge badge-sky mb-2">${icon('layers', 12)} Free & Paid Demo Marketplace</span>
            <h1>Workshops & Schedule</h1>
            <p class="section-lead">Browse 15 technical tracks, compare up to 3 workshops side-by-side, preview INR fee breakdowns, and inspect the proposed 2-day timetable.</p>
          </div>
          <div class="flex-row">
            <button type="button" class="btn btn-secondary btn-sm" data-open-calendar>${icon('calendar', 15)} Event Calendar</button>
            <button type="button" class="btn btn-primary btn-sm" data-open-register>${icon('checkCircle', 15)} Register (Demo)</button>
          </div>
        </div>
      </section>

      <section class="section-light">
        <div class="container">
          <div class="tabs-bar" role="tablist">
            <button type="button" class="tab-btn ${ui.wsTab === 'catalog' ? 'is-active' : ''}" data-ws-tab="catalog">${icon('grid', 15)} Marketplace (${s.workshops.length})</button>
            <button type="button" class="tab-btn ${ui.wsTab === 'venues' ? 'is-active' : ''}" data-ws-tab="venues">${icon('building', 15)} Campus Venues (${(s.venues || []).length})</button>
            <button type="button" class="tab-btn ${ui.wsTab === 'schedule' ? 'is-active' : ''}" data-ws-tab="schedule">${icon('calendar', 15)} Proposed 2-Day Schedule</button>
          </div>

          ${ui.wsTab === 'catalog' ? `
            ${(() => {
              const feat = s.workshops.find((w) => w.featured && w.approvalStatus === 'Published' && w.status === 'upcoming') || s.workshops.find((w) => w.approvalStatus === 'Published' && w.status === 'upcoming');
              if (!feat) return '';
              const cd = window.CSHub.calendar ? window.CSHub.calendar.getCountdownText({ date: feat.date, startTime: (feat.time || '').split('–')[0].trim(), status: feat.status === 'past' ? 'Completed' : 'Upcoming', cancelled: feat.cancelled }) : '';
              const vKey = (feat.domain === 'Mathematics') ? 'linear-algebra' : (feat.domain === 'Electronics') ? 'arduino' : 'ai-ml';
              return `
                <div class="featured-ws-banner mb-3">
                  <div class="featured-ws-media">
                    ${window.CSHub.visuals ? window.CSHub.visuals.topicIllustration(vKey, feat.title) : ''}
                  </div>
                  <div class="featured-ws-body">
                    <div class="flex-row mb-1">
                      <span class="badge badge-sky">Featured Workshop</span>
                      ${window.CSHub.visuals ? window.CSHub.visuals.domainBadgeHtml(feat.domain || 'Computer Science') : ''}
                      ${cd && cd !== 'Dates TBA' && cd !== 'Completed' && cd !== 'Cancelled' ? `<span class="badge badge-navy">${esc(cd)}</span>` : '<span class="badge badge-demo">Dates TBA (Demo)</span>'}
                    </div>
                    <h2 style="font-size:1.35rem;color:#F8FAFC;">${esc(feat.title)}</h2>
                    <p class="text-sm mt-1 mb-2" style="color:var(--muted-dark-text);">${esc(feat.shortDesc)}</p>
                    <div class="flex-row">
                      <button type="button" class="btn btn-primary btn-sm" data-open-register="${esc(feat.id)}">Register (Demo)</button>
                      <button type="button" class="btn btn-secondary btn-sm" data-open-workshop="${esc(feat.id)}">Inspect Details →</button>
                    </div>
                  </div>
                </div>
              `;
            })()}
            <div class="pill-group mb-3" role="group" aria-label="Filter workshops by academic domain">
              ${['All', 'Computer Science', 'Mathematics', 'Electronics', 'Interdisciplinary'].map((dom) => {
                const cnt = dom === 'All' ? s.workshops.filter((w) => w.approvalStatus === 'Published').length : s.workshops.filter((w) => w.approvalStatus === 'Published' && (w.domain || 'Computer Science') === dom).length;
                return `<button type="button" class="pill-btn ${ui.wsDomain === dom ? 'is-active' : ''}" data-ws-domain="${esc(dom)}">${esc(dom === 'All' ? 'All Domains' : dom)} (${cnt})</button>`;
              }).join('')}
            </div>
            <div class="filter-panel">
              <div class="filter-row">
                <div class="search-box">
                  <span class="search-icon">${icon('search', 16)}</span>
                  <input id="ws-search" class="search-input" type="search" value="${esc(ui.wsSearch)}" placeholder="Search title, skill, venue, organizer...">
                </div>
                <div class="segmented" role="group" aria-label="Payment filter">
                  ${[['all', 'All'], ['Free', 'Free (₹0)'], ['Paid', 'Paid (Demo)']].map(([val, lbl]) => `<button type="button" class="seg-btn ${ui.wsPay === val ? 'is-active' : ''}" data-ws-pay="${val}">${lbl}</button>`).join('')}
                </div>
                <div class="segmented" role="group" aria-label="Mode filter">
                  ${[['all', 'All Modes'], ['Online', 'Online'], ['Offline', 'Offline'], ['Hybrid', 'Hybrid']].map(([val, lbl]) => `<button type="button" class="seg-btn ${ui.wsMode === val ? 'is-active' : ''}" data-ws-mode="${val}">${lbl}</button>`).join('')}
                </div>
              </div>
              <div class="form-grid-3" style="grid-template-columns:repeat(auto-fit,minmax(145px,1fr));">
                <select id="ws-cat" class="form-control" aria-label="Category filter">
                  <option value="All">All Categories (15)</option>
                  ${s.categories.map((c) => `<option value="${esc(c)}" ${ui.wsCat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
                </select>
                <select id="ws-price" class="form-control" aria-label="Price range">
                  <option value="any" ${ui.wsMaxPrice === 'any' ? 'selected' : ''}>Any Price</option>
                  <option value="0" ${ui.wsMaxPrice === '0' ? 'selected' : ''}>₹0 Only</option>
                  <option value="250" ${ui.wsMaxPrice === '250' ? 'selected' : ''}>Up to ₹250</option>
                  <option value="500" ${ui.wsMaxPrice === '500' ? 'selected' : ''}>Up to ₹500</option>
                  <option value="1000" ${ui.wsMaxPrice === '1000' ? 'selected' : ''}>Up to ₹1,000</option>
                  <option value="1500" ${ui.wsMaxPrice === '1500' ? 'selected' : ''}>Up to ₹1,500</option>
                </select>
                <select id="ws-level" class="form-control" aria-label="Skill level">
                  ${[['all', 'All Levels'], ['Beginner', 'Beginner'], ['Intermediate', 'Intermediate'], ['Advanced', 'Advanced']].map(([v, l]) => `<option value="${v}" ${ui.wsLevel === v ? 'selected' : ''}>${l}</option>`).join('')}
                </select>
                <select id="ws-dur" class="form-control" aria-label="Duration">
                  ${[['all', 'Any Duration'], ['short', '≤ 2.5 hrs'], ['medium', '3–4 hrs'], ['long', '5+ hrs / Bootcamp']].map(([v, l]) => `<option value="${v}" ${ui.wsDuration === v ? 'selected' : ''}>${l}</option>`).join('')}
                </select>
                <select id="ws-elig" class="form-control" aria-label="Eligibility">
                  <option value="all">All Courses</option>
                  ${D.constants.courses.map((c) => `<option value="${esc(c)}" ${ui.wsEligibility === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
                </select>
                <select id="ws-lang" class="form-control" aria-label="Language">
                  ${[['all', 'All Languages'], ['English', 'English'], ['Marathi', 'English / Marathi']].map(([v, l]) => `<option value="${v}" ${ui.wsLang === v ? 'selected' : ''}>${l}</option>`).join('')}
                </select>
                <select id="ws-cert" class="form-control" aria-label="Certificate filter">
                  <option value="all" ${ui.wsCert === 'all' ? 'selected' : ''}>Certificate: Any</option>
                  <option value="yes" ${ui.wsCert === 'yes' ? 'selected' : ''}>Certificate Included</option>
                </select>
                <select id="ws-venue" class="form-control" aria-label="Campus venue filter">
                  <option value="all" ${ui.wsVenue === 'all' ? 'selected' : ''}>All Venues & Online</option>
                  <option value="online" ${ui.wsVenue === 'online' ? 'selected' : ''}>Online / No Campus Room</option>
                  ${(s.venues || []).map((v) => `<option value="${esc(v.id)}" ${ui.wsVenue === v.id ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}
                </select>
                <select id="ws-status" class="form-control" aria-label="Status">
                  <option value="all" ${ui.wsStatus === 'all' ? 'selected' : ''}>Upcoming & Past</option>
                  <option value="upcoming" ${ui.wsStatus === 'upcoming' ? 'selected' : ''}>Upcoming Only</option>
                  <option value="past" ${ui.wsStatus === 'past' ? 'selected' : ''}>Past Archive</option>
                </select>
                <select id="ws-sort" class="form-control" aria-label="Sort workshops">
                  ${[['default', 'Sort: Default'], ['date', 'Date (Soonest)'], ['fee-asc', 'Fee: Low → High'], ['fee-desc', 'Fee: High → Low'], ['seats', 'Most Seats Left'], ['title', 'Title A–Z']].map(([v, l]) => `<option value="${v}" ${ui.wsSort === v ? 'selected' : ''}>${l}</option>`).join('')}
                </select>
              </div>
              <div class="flex-between text-xs text-muted">
                <span>Showing <strong>${filtered.length}</strong> of ${s.workshops.length} workshops (no real payments processed).</span>
                <button type="button" class="btn btn-ghost btn-xs" id="ws-clear-filters">${icon('rotateCcw', 13)} Reset Filters</button>
              </div>
            </div>

            ${filtered.length ? `<div class="grid-3 stagger-grid">${filtered.map((w) => workshopCardHtml(w)).join('')}</div>` : `
              <div class="empty-state">
                ${icon('search', 28)}
                <h3>No matching workshops</h3>
                <p class="text-sm mb-3">Try broadening your price range, mode, or category filter.</p>
                <button type="button" class="btn btn-outline btn-sm" id="ws-empty-reset">Reset All Filters</button>
              </div>
            `}
          ` : ui.wsTab === 'venues' ? `
            <div class="db-sync-card mb-3" aria-label="Local Database and Schedule Sync Diagram">
              <svg width="164" height="48" viewBox="0 0 164 48" style="flex-shrink:0;" role="img" aria-label="Client to Local Store sync diagram">
                <ellipse cx="26" cy="14" rx="18" ry="6" fill="#DCEBFA" stroke="#14243A" stroke-width="1.6"/>
                <path d="M8 14v18c0 3.3 8 6 18 6s18-2.7 18-6V14" fill="#EEF4FF" stroke="#14243A" stroke-width="1.6"/>
                <path d="M8 23c0 3.3 8 6 18 6s18-2.7 18-6" fill="none" stroke="#2855C5" stroke-width="1.2"/>
                <line x1="48" y1="24" x2="112" y2="24" stroke="#C2D0E3" stroke-width="2"/>
                <line class="db-sync-pulse" x1="48" y1="24" x2="112" y2="24"/>
                <rect x="116" y="10" width="40" height="28" rx="6" fill="#14243A" stroke="#39B8D5" stroke-width="1.5"/>
                <text x="136" y="27" text-anchor="middle" fill="#DCEBFA" font-family="JetBrains Mono,monospace" font-size="8">SYNC</text>
              </svg>
              <div style="min-width:0;flex:1 1 200px;">
                <div class="mono text-xs fw-700 text-royal">LOCAL SCHEDULE SYNC (DEMO SCHEMA)</div>
                <div class="text-xs text-muted">Venues, conflicts, and capacities sync across Marketplace & Calendar inside browser <code>localStorage</code> (no external DB).</div>
              </div>
            </div>
            <div class="notice-banner notice-banner--amber mb-3">
              ${icon('info', 18)}
              <div><strong>Demo Venue Scheduling Data:</strong> Official campus venue names are shown below. Unknown details such as capacity and availability remain editable by authorized demo roles (Principal, HOD, Admin) until officially confirmed.</div>
            </div>
            <div class="grid-2">
              ${(s.venues || []).map((v) => {
                const V = window.CSHub.venues;
                const upcomingList = V ? V.getUpcomingForVenue(v.id, s.workshops) : [];
                const venueConflicts = V ? V.getAllConflicts(s.workshops, s.venues).filter((c) => c.venueId === v.id) : [];
                return `
                  <article class="card" style="border-top:4px solid var(--deep-navy);">
                    <div class="card-top">
                      <span class="badge badge-sky">${esc(v.type)}</span>
                      <div class="flex-row">
                        ${venueConflicts.length ? `<span class="badge badge-danger">${venueConflicts.length} Conflict(s)</span>` : '<span class="badge badge-green">No Demo Conflicts</span>'}
                        <span class="badge badge-demo">Demo Data</span>
                      </div>
                    </div>
                    <h3 class="card-title">${esc(v.name)}</h3>
                    <div class="text-xs text-muted mb-3">
                      <strong>Location:</strong> ${esc(v.location)}<br>
                      <strong>Capacity:</strong> ${esc(V ? V.formatCapacity(v.capacity) : 'Not specified (Editable)')}<br>
                      <strong>Availability:</strong> ${esc(v.availability || 'Subject to Confirmation (Demo)')}
                    </div>
                    <h4 style="font-size:0.84rem;margin-bottom:0.45rem;">Upcoming Scheduled Workshops (${upcomingList.length})</h4>
                    ${upcomingList.length ? `
                      <div style="display:flex;flex-direction:column;gap:0.45rem;">
                        ${upcomingList.map((w) => `
                          <button type="button" class="card card-flat card-interactive" style="padding:0.65rem 0.8rem;text-align:left;cursor:pointer;" data-open-workshop="${esc(w.id)}">
                            <div class="flex-between">
                              <strong class="text-xs">${esc(w.title)}</strong>
                              <span class="badge ${statusBadgeClass(w.approvalStatus)}">${esc(w.mode)}</span>
                            </div>
                            <span class="text-xs text-muted">${esc(w.date || 'TBA')} • ${esc(w.time)}</span>
                          </button>
                        `).join('')}
                      </div>
                    ` : '<p class="text-xs text-muted">No upcoming demo workshops assigned to this venue yet.</p>'}
                    <div class="card-footer mt-3">
                      <button type="button" class="btn btn-outline btn-xs" data-filter-by-venue="${esc(v.id)}">Filter in Marketplace</button>
                      <button type="button" class="btn btn-soft btn-xs" data-cal-for-venue="${esc(v.id)}">${icon('calendar', 13)} View on Calendar</button>
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
          ` : `
            <div class="segmented mb-3">
              <button type="button" class="seg-btn ${ui.scheduleDay === 'day1' ? 'is-active' : ''}" data-sched-day="day1">Day 01 — AI, Data & ML</button>
              <button type="button" class="seg-btn ${ui.scheduleDay === 'day2' ? 'is-active' : ''}" data-sched-day="day2">Day 02 — Python, Web & Security</button>
            </div>
            <div class="timeline">
              ${schedItems.map((it) => `
                <article class="timeline-item">
                  <div class="timeline-time">
                    <span class="time-slot">${esc(it.time)}</span>
                    <span class="time-duration">${esc(it.duration)}</span>
                  </div>
                  <div>
                    <span class="badge badge-sky mb-1">${esc(it.track)}</span>
                    <h3 class="card-title">${esc(it.title)}</h3>
                    <p class="text-sm text-muted mb-2">${esc(it.desc)}</p>
                    <div class="flex-row text-xs">
                      <span><strong>Speaker:</strong> ${esc(it.speaker)}</span>
                      <span><strong>Venue:</strong> ${esc(it.venue)}</span>
                    </div>
                  </div>
                </article>
              `).join('')}
            </div>
          `}
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     4. PROJECTS SHOWCASE & 5. INNOVATION WALL
     ------------------------------------------------------------------------ */
  function renderProjects() {
    const s = store.getState();
    const D = window.CSHub.DATA;
    const q = ui.projSearch.trim().toLowerCase();
    const filtered = s.projects.filter((p) => {
      if (ui.projDomain !== 'All' && (p.domain || 'Computer Science') !== ui.projDomain) return false;
      if (ui.projIdeaOnly && !p.isSampleIdea) return false;
      if (ui.projCat !== 'All' && p.category !== ui.projCat) return false;
      if (ui.projStatus !== 'All' && p.status !== ui.projStatus) return false;
      if (q && !`${p.title} ${p.shortDesc} ${p.category} ${(p.stack || []).join(' ')} ${p.course}`.toLowerCase().includes(q)) return false;
      return true;
    });

    return `
      <section class="page-hero-band">
        <div class="container page-hero-inner">
          <div>
            <span class="badge badge-sky mb-2">${icon('code', 12)} Student Project Discovery</span>
            <h1>Project Showcase</h1>
            <p class="section-lead">Follow projects from Idea → Planning → Prototype → Development → Testing → Completed → Showcase.</p>
          </div>
          <div class="flex-row">
            <button type="button" class="btn btn-secondary btn-sm" data-nav="innovation-wall">${icon('sparkles', 15)} Innovation Wall</button>
            <button type="button" class="btn btn-primary btn-sm" id="btn-submit-project">${icon('plus', 15)} Submit Project (Demo)</button>
          </div>
        </div>
      </section>

      <section class="section-light">
        <div class="container">
          <div class="git-card mb-3">
            <div class="flex-between mb-2" style="gap:0.75rem;flex-wrap:wrap;">
              <div>
                <span class="mono text-xs fw-700 text-royal">DEVELOPER ACTIVITY (DEMO CONTRIBUTION PATTERN)</span>
                <div class="text-xs text-muted">Tracking ${s.projects.length} showcase projects • ${s.projects.filter((p) => p.featured).length} featured on Wall • Git branch → review → showcase</div>
              </div>
              <svg width="118" height="28" viewBox="0 0 118 28" aria-hidden="true">
                <line x1="10" y1="14" x2="108" y2="14" stroke="#2855C5" stroke-width="2"/>
                <path d="M36 14 C48 14, 52 5, 68 5 C84 5, 86 14, 96 14" fill="none" stroke="#39B8D5" stroke-width="2"/>
                <circle cx="14" cy="14" r="4" fill="#14243A"/>
                <circle cx="36" cy="14" r="4" fill="#2855C5"/>
                <circle cx="68" cy="5" r="4" fill="#39B8D5"/>
                <circle cx="96" cy="14" r="4.5" fill="#25836A"/>
              </svg>
            </div>
            <div class="git-grid" aria-label="Sample Git commit activity grid">
              ${Array.from({ length: 42 }, (_, idx) => {
                const lvl = ((idx * 7 + s.projects.length * 3) % 5);
                return `<span class="git-cell ${lvl > 0 ? `git-cell--${lvl}` : ''}"></span>`;
              }).join('')}
            </div>
          </div>
          <div class="pill-group mb-3" role="group" aria-label="Filter projects by academic domain">
            ${['All', 'Computer Science', 'Mathematics', 'Electronics', 'Interdisciplinary'].map((dom) => {
              const cnt = dom === 'All' ? s.projects.length : s.projects.filter((p) => (p.domain || 'Computer Science') === dom).length;
              return `<button type="button" class="pill-btn ${ui.projDomain === dom ? 'is-active' : ''}" data-proj-domain="${esc(dom)}">${esc(dom === 'All' ? 'All Domains' : dom)} (${cnt})</button>`;
            }).join('')}
            <label class="checkbox-row" style="margin-left:auto;"><input id="proj-idea-only" type="checkbox" ${ui.projIdeaOnly ? 'checked' : ''}> Sample Ideas Only</label>
          </div>
          <div class="filter-panel">
            <div class="filter-row">
              <div class="search-box">
                <span class="search-icon">${icon('search', 16)}</span>
                <input id="proj-search" class="search-input" value="${esc(ui.projSearch)}" placeholder="Search project title, stack, or course...">
              </div>
              <select id="proj-cat" class="form-control filter-select" aria-label="Filter projects by category">
                <option value="All">All Categories (12)</option>
                ${D.constants.projectCategories.map((c) => `<option value="${esc(c)}" ${ui.projCat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
              </select>
              <select id="proj-status" class="form-control filter-select" aria-label="Filter projects by status">
                <option value="All">All Statuses</option>
                ${D.constants.projectStatuses.map((st) => `<option value="${esc(st)}" ${ui.projStatus === st ? 'selected' : ''}>${esc(st)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="grid-3 stagger-grid">
            ${filtered.map((p) => projectCardHtml(p)).join('')}
          </div>
        </div>
      </section>
    `;
  }

  function renderInnovationWall() {
    const s = store.getState();
    const featured = s.projects.filter((p) => p.featured);
    const list = featured.length ? featured : s.projects;

    return `
      <section class="page-hero-band">
        <div class="container page-hero-inner">
          <div>
            <span class="badge badge-sky mb-2">${icon('rocket', 12)} Curated Department Gallery</span>
            <h1>Innovation Wall</h1>
            <p class="section-lead">Highlighting standout demonstration student prototypes solving campus, agriculture, healthcare, environment, and civic challenges.</p>
          </div>
          <div class="flex-row">
            <button type="button" class="btn btn-secondary btn-sm" data-nav="community" data-subtab="problems">${icon('lightbulb', 15)} Campus Problem Bank</button>
            <button type="button" class="btn btn-primary btn-sm" id="wall-submit-proj">${icon('plus', 15)} Pitch Your Project</button>
          </div>
        </div>
      </section>

      <section class="section-white">
        <div class="container">
          <div class="wall-flow-bar mb-3" aria-label="Connected innovation pipeline">
            ${['Idea', 'Team', 'Prototype', 'Mentor Review', 'Showcase'].map((st, idx, arr) => `<span class="wall-flow-step">${st}</span>${idx < arr.length - 1 ? '<span style="color:#39B8D5;font-family:var(--font-mono);font-size:0.75rem;">→</span>' : ''}`).join('')}
          </div>
          <div class="notice-banner mb-4">
            ${icon('info', 18)}
            <div><strong>Demonstration Showcase:</strong> All project cards below are sample student entries demonstrating how verified Technofest 2026–27 innovations will be curated.</div>
          </div>
          <div class="innovation-grid">
            ${list.map((p, i) => projectCardHtml(p, i === 0 ? 'innovation-card-lg' : i === 1 ? 'innovation-card-sm' : i < 4 ? 'innovation-card-half' : 'innovation-card-third')).join('')}
          </div>
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     6. COMMUNITY HUB (Q&A, AI Team Finder, Opportunities, Alumni, Problem Bank, Guests)
     ------------------------------------------------------------------------ */
  function renderCommunity() {
    const s = store.getState();
    const D = window.CSHub.DATA;
    let bodyHtml = '';

    if (ui.commTab === 'qa') {
      const q = ui.qaSearch.trim().toLowerCase();
      const threads = s.discussions.filter((d) => (ui.qaCat === 'All' || d.category === ui.qaCat) && (!q || `${d.title} ${d.body} ${d.category}`.toLowerCase().includes(q)));
      bodyHtml = `
        <div class="filter-panel">
          <div class="filter-row">
            <div class="search-box">
              <span class="search-icon">${icon('search', 16)}</span>
              <input id="qa-search" class="search-input" value="${esc(ui.qaSearch)}" placeholder="Search discussions...">
            </div>
            <select id="qa-cat" class="form-control filter-select" aria-label="Filter discussions by category">
              <option value="All">All Categories (7)</option>
              ${D.constants.qaCategories.map((c) => `<option value="${esc(c)}" ${ui.qaCat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
            </select>
            <button type="button" class="btn btn-primary btn-sm" id="qa-ask-btn">${icon('plus', 15)} Ask Question</button>
          </div>
        </div>
        <div class="stagger-grid" style="display:flex;flex-direction:column;gap:0.95rem;">
          ${threads.map((t) => {
            const upvoted = s.upvotedDiscussions.includes(t.id);
            const saved = s.savedDiscussions.includes(t.id);
            return `
              <article class="card">
                <div class="card-top">
                  <div class="flex-row">
                    <span class="badge badge-sky">${esc(t.category)}</span>
                    ${t.linkedRef ? `<span class="badge badge-gray">${icon('link', 11)} ${esc(t.linkedRef)}</span>` : ''}
                  </div>
                  <span class="text-xs text-muted">${esc(t.author)} • ${esc(t.date)}</span>
                </div>
                <h3 class="card-title">${esc(t.title)}</h3>
                <p class="card-desc">${esc(t.body)}</p>
                <div class="flex-row mb-3">
                  <button type="button" class="btn ${upvoted ? 'btn-soft' : 'btn-outline'} btn-xs" data-upvote-qa="${esc(t.id)}">${icon('thumbsUp', 13)} Upvote (${t.upvotes})</button>
                  <button type="button" class="btn btn-outline btn-xs" data-save-qa="${esc(t.id)}">${icon('bookmark', 13)} ${saved ? 'Saved' : 'Save'}</button>
                  <button type="button" class="btn btn-outline btn-xs" data-reply-qa="${esc(t.id)}">${icon('messageSquare', 13)} Reply (${(t.replies || []).length})</button>
                  ${(t.isUserCreated || ['admin', 'hod', 'principal', 'faculty'].includes(s.session.role)) ? `
                    <button type="button" class="btn btn-ghost btn-xs" data-edit-qa="${esc(t.id)}">${icon('edit', 13)} Edit</button>
                    <button type="button" class="btn btn-danger-outline btn-xs" data-del-qa-pub="${esc(t.id)}">${icon('trash', 13)} Delete</button>
                  ` : ''}
                </div>
                ${(t.replies || []).length ? `
                  <div style="display:flex;flex-direction:column;gap:0.5rem;border-top:1px solid var(--border-gray);padding-top:0.8rem;">
                    ${t.replies.map((r) => `
                      <div class="card card-flat" style="padding:0.75rem;border-left:3px solid ${r.accepted ? 'var(--muted-green)' : 'var(--royal-blue)'};">
                        <div class="flex-between mb-1">
                          <strong class="text-xs">${esc(r.author)}</strong>
                          <div class="flex-row">
                            ${r.badge ? `<span class="badge ${r.badge === 'Faculty Answer' ? 'badge-navy' : 'badge-sky'}">${esc(r.badge)}</span>` : ''}
                            ${r.accepted ? '<span class="badge badge-green">Accepted Answer</span>' : ''}
                          </div>
                        </div>
                        <p class="text-sm text-muted">${esc(r.text)}</p>
                      </div>
                    `).join('')}
                  </div>
                ` : ''}
              </article>
            `;
          }).join('')}
        </div>
      `;
    } else if (ui.commTab === 'team') {
      const matches = ai.findTeammates(D.sampleStudents, ui.teamReq);
      bodyHtml = `
        <div class="notice-banner mb-3">
          ${icon('sparkles', 18)}
          <div><strong>AI Team Finder (Transparent Rule-Based Matching):</strong> Matches sample student profiles by overlapping skills, roles, interests, and academic group. All profiles shown are fictional demonstration entries.</div>
        </div>
        <div class="card mb-3">
          <form id="team-finder-form" class="form-grid">
            <div class="form-group form-full">
              <label class="form-label" for="tf-idea">Project Idea</label>
              <input id="tf-idea" class="form-control" value="${esc(ui.teamReq.idea)}" placeholder="e.g. Offline smart farming advisory web app with AI disease tips">
            </div>
            <div class="form-group">
              <label class="form-label" for="tf-tech">Required Technologies (comma separated)</label>
              <input id="tf-tech" class="form-control" value="${esc(ui.teamReq.technologies)}">
            </div>
            <div class="form-group">
              <label class="form-label" for="tf-roles">Required Team Roles</label>
              <input id="tf-roles" class="form-control" value="${esc(ui.teamReq.roles)}">
            </div>
            <div class="form-group">
              <label class="form-label" for="tf-group">Preferred Academic Group</label>
              <select id="tf-group" class="form-control">
                ${['Any', 'UG', 'PG', 'Mixed UG + PG'].map((g) => `<option value="${g}" ${ui.teamReq.group === g ? 'selected' : ''}>${g}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="tf-dur">Project Duration</label>
              <input id="tf-dur" class="form-control" value="${esc(ui.teamReq.duration)}" placeholder="e.g. 4 weeks">
            </div>
            <div class="form-full">
              <button type="submit" class="btn btn-primary btn-sm">${icon('users', 15)} Find Compatible Teammates</button>
            </div>
          </form>
        </div>
        <div class="grid-3">
          ${matches.slice(0, 6).map((m) => `
            <article class="card">
              <div class="card-top">
                <div class="flex-row" style="gap:0.65rem;">
                  <div class="avatar avatar-sm">${esc(initials(m.student.name))}</div>
                  <div>
                    <div class="fw-700 text-sm">${esc(m.student.name)}</div>
                    <div class="text-xs text-muted">${esc(m.student.course)} • ${esc(m.student.year)}</div>
                  </div>
                </div>
                <span class="badge-match">${m.score}%</span>
              </div>
              <p class="text-xs text-muted mb-2">${esc(m.explanation)}</p>
              <div class="text-xs mb-1"><strong>Matching skills:</strong> ${m.matchingSkills.length ? esc(m.matchingSkills.join(', ')) : 'Complementary profile'}</div>
              ${m.missingSkills.length ? `<div class="text-xs text-muted mb-2"><strong>Missing / Other needs:</strong> ${esc(m.missingSkills.join(', '))}</div>` : ''}
              <div class="tag-list mb-3">${m.student.skills.map((sk) => `<span class="tag">${esc(sk)}</span>`).join('')}</div>
              <button type="button" class="btn btn-outline btn-xs mt-auto" data-invite-mate="${esc(m.student.name)}">${icon('send', 13)} Send Demo Team Invite</button>
            </article>
          `).join('')}
        </div>
      `;
    } else if (ui.commTab === 'opportunities') {
      const oq = (ui.oppSearch || '').trim().toLowerCase();
      const opps = s.opportunities.filter((o) => {
        if (ui.oppCat !== 'All' && o.category !== ui.oppCat) return false;
        if (ui.oppSavedOnly && !s.savedOpportunities.includes(o.id)) return false;
        if (oq && !`${o.title} ${o.category} ${o.organizer} ${o.eligibility} ${o.mode}`.toLowerCase().includes(oq)) return false;
        return true;
      });
      bodyHtml = `
        <div class="notice-banner notice-banner--amber mb-3">
          ${icon('alertTriangle', 18)}
          <div><strong>Honesty Check:</strong> No external application URLs or live deadlines are invented. Official portals will be linked only once verified by the Department of Computer Science.</div>
        </div>
        <div class="filter-panel">
          <div class="filter-row">
            <div class="search-box">
              <span class="search-icon">${icon('search', 16)}</span>
              <input id="opp-search" class="search-input" type="search" value="${esc(ui.oppSearch || '')}" placeholder="Search internships, hackathons, scholarships...">
            </div>
            <label class="checkbox-row"><input id="opp-saved-chk" type="checkbox" ${ui.oppSavedOnly ? 'checked' : ''}> Saved Only (${s.savedOpportunities.length})</label>
          </div>
        </div>
        <div class="pill-group mb-3">
          <button type="button" class="pill-btn ${ui.oppCat === 'All' ? 'is-active' : ''}" data-opp-cat="All">All (${s.opportunities.length})</button>
          ${D.constants.opportunityCategories.map((c) => `<button type="button" class="pill-btn ${ui.oppCat === c ? 'is-active' : ''}" data-opp-cat="${esc(c)}">${esc(c)}</button>`).join('')}
        </div>
        <div class="grid-3">
          ${opps.length ? opps.map((o) => {
            const url = safeUrl(o.officialUrl);
            const saved = s.savedOpportunities.includes(o.id);
            return `
              <article class="card">
                <div class="card-top">
                  <span class="badge badge-sky">${esc(o.category)}</span>
                  <span class="badge badge-demo">${esc(o.fee)}</span>
                </div>
                <h3 class="card-title">${esc(o.title)}</h3>
                <p class="text-xs text-muted mb-2"><strong>Organizer:</strong> ${esc(o.organizer)}<br><strong>Eligibility:</strong> ${esc(o.eligibility)}<br><strong>Deadline:</strong> ${esc(o.deadline)}<br><strong>Mode:</strong> ${esc(o.mode)}</p>
                <div class="mb-3"><span class="badge badge-amber">${esc(o.verification)}</span></div>
                <div class="card-footer">
                  <div class="flex-row" style="gap:0.3rem;">
                    <button type="button" class="btn btn-outline btn-xs" data-save-opp="${esc(o.id)}">${icon('bookmark', 13)} ${saved ? 'Saved' : 'Save'}</button>
                    <button type="button" class="btn btn-soft btn-xs" data-opp-detail="${esc(o.id)}">Details</button>
                  </div>
                  ${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-xs">Official Link ${icon('externalLink', 12)}</a>` : '<span class="text-xs text-muted">URL Pending</span>'}
                </div>
              </article>
            `;
          }).join('') : '<div class="empty-state" style="grid-column:1/-1;"><h3>No opportunities match your search</h3><p class="text-sm">Clear your search query or switch categories.</p></div>'}
        </div>
      `;
    } else if (ui.commTab === 'alumni') {
      bodyHtml = `
        <div class="notice-banner mb-3">
          ${icon('linkedin', 18)}
          <div><strong>Responsible LinkedIn Integration:</strong> Alumni profiles support manual LinkedIn URL entry only. CS Workshop Hub never scrapes LinkedIn or asks for LinkedIn credentials.</div>
        </div>
        <div class="grid-3">
          ${s.alumniList.map((a) => {
            const li = isValidLinkedInUrl(a.linkedin) ? safeUrl(a.linkedin) : '';
            return `
              <article class="card">
                <div class="card-top">
                  <div class="flex-row" style="gap:0.65rem;">
                    <div class="avatar avatar-green">${esc(initials(a.name))}</div>
                    <div>
                      <div class="fw-700">${esc(a.name)}</div>
                      <div class="text-xs text-muted">${esc(a.course)} • ${esc(a.batch)}</div>
                    </div>
                  </div>
                  ${a.openToMentor ? '<span class="badge badge-green">Mentoring (Demo)</span>' : ''}
                </div>
                <div class="text-sm fw-600 mb-1">${esc(a.role)}</div>
                <div class="text-xs text-muted mb-2">${esc(a.organization)}</div>
                <p class="card-desc">${esc(a.journey)}</p>
                <div class="tag-list mb-3">${(a.mentorshipAreas || []).map((m) => `<span class="tag">${esc(m)}</span>`).join('')}</div>
                <div class="card-footer">
                  <button type="button" class="btn btn-outline btn-xs" data-req-mentor="${esc(a.name)}">Request Mentorship</button>
                  ${li ? `<a href="${esc(li)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-xs">${icon('linkedin', 13)} View Profile</a>` : `<button type="button" class="btn btn-soft btn-xs" data-set-li="${esc(a.id)}">Add LinkedIn URL</button>`}
                </div>
              </article>
            `;
          }).join('')}
        </div>
      `;
    } else if (ui.commTab === 'problems') {
      const probs = s.problemBank.filter((p) => ui.probCat === 'All' || p.category === ui.probCat);
      bodyHtml = `
        <div class="flex-between mb-3">
          <div class="pill-group">
            <button type="button" class="pill-btn ${ui.probCat === 'All' ? 'is-active' : ''}" data-prob-cat="All">All (${s.problemBank.length})</button>
            ${D.constants.problemCategories.map((c) => `<button type="button" class="pill-btn ${ui.probCat === c ? 'is-active' : ''}" data-prob-cat="${esc(c)}">${esc(c)}</button>`).join('')}
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btn-add-problem">${icon('plus', 15)} Submit Problem Idea</button>
        </div>
        <div class="grid-2">
          ${probs.map((pr) => `
            <article class="card">
              <div class="card-top">
                <span class="badge badge-sky">${esc(pr.category)}</span>
                <span class="badge ${statusBadgeClass(pr.stage)}">${esc(pr.stage)}</span>
              </div>
              <h3 class="card-title">${esc(pr.title)}</h3>
              <p class="card-desc">${esc(pr.summary)}</p>
              <div class="mb-2">${modals.renderWorkflowStepper(pr.stage, D.constants.problemStages)}</div>
              <div class="tag-list mb-3">${(pr.neededSkills || []).map((sk) => `<span class="tag">${esc(sk)}</span>`).join('')}</div>
              <div class="card-footer">
                <span class="text-xs text-muted">${esc(pr.proposer)} • ${pr.ideasCount || 0} idea(s)</span>
                <button type="button" class="btn btn-navy btn-xs" data-propose-sol="${esc(pr.id)}">Propose Solution</button>
              </div>
            </article>
          `).join('')}
        </div>
      `;
    } else if (ui.commTab === 'mentors') {
      bodyHtml = window.CSHub.innovation ? window.CSHub.innovation.renderMentorConnect() : '';
    } else {
      const guests = D.guests.filter((g) => ui.guestCat === 'All' || g.category === ui.guestCat);
      bodyHtml = `
        <div class="notice-banner mb-3">
          ${icon('award', 18)}
          <div><strong>Guest Speaker Showcase:</strong> Only confirmed speakers or clearly labelled placeholder demo slots are shown here.</div>
        </div>
        <div class="pill-group mb-3">
          <button type="button" class="pill-btn ${ui.guestCat === 'All' ? 'is-active' : ''}" data-guest-cat="All">All Categories</button>
          ${D.constants.guestCategories.map((c) => `<button type="button" class="pill-btn ${ui.guestCat === c ? 'is-active' : ''}" data-guest-cat="${esc(c)}">${esc(c)}</button>`).join('')}
        </div>
        <div class="grid-3">
          ${guests.map((g) => `
            <article class="card">
              <div class="card-top">
                <span class="badge badge-sky">${esc(g.category)}</span>
                <span class="badge badge-amber">${esc(g.status)}</span>
              </div>
              <div class="flex-row mb-2">
                <div class="avatar">${icon('user', 20)}</div>
                <div>
                  <h3 style="font-size:1rem;">${esc(g.name)}</h3>
                  <div class="text-xs text-muted">${esc(g.designation)}</div>
                  <div class="text-xs text-muted">${esc(g.organization)}</div>
                </div>
              </div>
              <p class="card-desc">${esc(g.bio)}</p>
              <div class="tag-list mb-2">${g.expertise.map((e) => `<span class="tag">${esc(e)}</span>`).join('')}</div>
              <div class="text-xs text-royal fw-600 mt-auto">Topics: ${esc(g.topics.join(', '))}</div>
            </article>
          `).join('')}
        </div>
      `;
    }

    return `
      <section class="page-hero-band">
        <div class="container page-hero-inner">
          <div>
            <span class="badge badge-sky mb-2">${icon('users', 12)} Collaborative CS Ecosystem</span>
            <h1>Community Hub</h1>
            <p class="section-lead">Ask questions, find teammates with rule-based matching, explore opportunities, connect with alumni, solve campus problems, and browse guest experts.</p>
          </div>
        </div>
      </section>
      <section class="section-light">
        <div class="container">
          <div class="tabs-bar" role="tablist">
            ${[
              ['qa', 'messageSquare', 'Q&A Forum'],
              ['team', 'users', 'AI Team Finder'],
              ['mentors', 'userCheck', 'Mentor Connect'],
              ['opportunities', 'compass', 'Opportunity Radar'],
              ['alumni', 'briefcase', 'Alumni Network'],
              ['problems', 'lightbulb', 'Campus Problem Bank'],
              ['guests', 'award', 'Guest Speakers']
            ].map(([id, ic, lbl]) => `<button type="button" class="tab-btn ${ui.commTab === id ? 'is-active' : ''}" data-comm-tab="${id}">${icon(ic, 15)} ${lbl}</button>`).join('')}
          </div>
          ${bodyHtml}
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     7. LEARNING HUB & LIVE SESSIONS
     ------------------------------------------------------------------------ */
  function renderLearningHub() {
    const s = store.getState();
    const q = ui.learnSearch.trim().toLowerCase();
    const resList = s.learningResources.filter((r) => {
      if (ui.learnDomain !== 'All' && (r.domain || 'Computer Science') !== ui.learnDomain) return false;
      if (ui.learnSavedOnly && !s.savedResources.includes(r.id)) return false;
      if (ui.learnCat !== 'All' && r.category !== ui.learnCat && r.type !== ui.learnCat) return false;
      if (q && !`${r.title} ${r.desc} ${r.category} ${r.type}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const liveList = s.liveSessions.filter((l) => ui.liveStatus === 'All' || l.status === ui.liveStatus);

    return `
      <section class="page-hero-band">
        <div class="container page-hero-inner">
          <div>
            <span class="badge badge-sky mb-2">${icon('bookOpen', 12)} Knowledge Library</span>
            <h1>Learning Hub & Live Sessions</h1>
            <p class="section-lead">Recorded workshops, PDF notes, PPT decks, project demos, and external Google Meet / Zoom / Teams session links.</p>
          </div>
        </div>
      </section>
      <section class="section-light">
        <div class="container">
          ${(() => {
            const savedCnt = (s.savedResources || []).length;
            const totalRes = Math.max(1, (s.learningResources || []).length);
            const pct = Math.min(100, Math.round((savedCnt / totalRes) * 100));
            return `
              <div class="card card-flat mb-3" style="padding:0.85rem 1rem;">
                <div class="flex-between text-xs mb-1"><span class="fw-600">My Learning Progress (Saved Library • Demo)</span><span class="mono text-royal">${savedCnt}/${s.learningResources.length} (${pct}%)</span></div>
                <div class="progress-track"><div class="progress-fill progress-fill--green" style="width:${pct}%;"></div></div>
              </div>
            `;
          })()}
          <div class="tabs-bar">
            <button type="button" class="tab-btn ${ui.learnTab === 'recorded' ? 'is-active' : ''}" data-learn-tab="recorded">${icon('play', 15)} Recorded Library (${s.learningResources.length})</button>
            <button type="button" class="tab-btn ${ui.learnTab === 'live' ? 'is-active' : ''}" data-learn-tab="live">${icon('radio', 15)} Live Sessions (${s.liveSessions.length})</button>
          </div>

          ${ui.learnTab === 'recorded' ? `
            ${(() => {
              const recent = (s.recentlyViewedResources || []).map((id) => s.learningResources.find((r) => r.id === id)).filter(Boolean);
              if (!recent.length) return '';
              return `
                <div class="card card-flat mb-3" style="padding:0.75rem 1rem;">
                  <div class="flex-between mb-1"><span class="mono text-xs fw-700 text-royal">RECENTLY VIEWED (${recent.length})</span></div>
                  <div class="flex-row" style="gap:0.4rem;">
                    ${recent.map((rc) => `<button type="button" class="pill-btn" data-open-resource="${esc(rc.id)}">${icon('clock', 12)} ${esc(rc.title)}</button>`).join('')}
                  </div>
                </div>
              `;
            })()}
            <div class="pill-group mb-3" role="group" aria-label="Filter learning resources by domain">
              ${['All', 'Computer Science', 'Mathematics', 'Electronics'].map((dom) => {
                const cnt = dom === 'All' ? s.learningResources.length : s.learningResources.filter((r) => (r.domain || 'Computer Science') === dom).length;
                return `<button type="button" class="pill-btn ${ui.learnDomain === dom ? 'is-active' : ''}" data-learn-domain="${esc(dom)}">${esc(dom === 'All' ? 'All Domains' : dom)} (${cnt})</button>`;
              }).join('')}
            </div>
            <div class="filter-panel">
              <div class="filter-row">
                <div class="search-box">
                  <span class="search-icon">${icon('search', 16)}</span>
                  <input id="learn-search" class="search-input" value="${esc(ui.learnSearch)}" placeholder="Search notes, decks, tutorials...">
                </div>
                <select id="learn-cat" class="form-control filter-select" aria-label="Filter learning resources">
                  <option value="All">All Topics & Types</option>
                  ${['Recorded Workshop', 'PDF Notes', 'PPT Presentation', 'Tutorial', 'Project Demo', 'Career Guidance', 'AI', 'Web Development', 'Machine Learning', 'Cyber Security'].map((c) => `<option value="${esc(c)}" ${ui.learnCat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
                </select>
                <label class="checkbox-row"><input id="learn-saved-chk" type="checkbox" ${ui.learnSavedOnly ? 'checked' : ''}> Saved Only</label>
              </div>
            </div>
            <div class="grid-3 stagger-grid">
              ${resList.map((r) => `
                <article class="card card-interactive tilt-3d">
                  <div class="card-media card-media--svg">
                    ${window.CSHub.visuals
                      ? window.CSHub.visuals.topicIllustration(r.visualKey || r.category, r.title)
                      : `<img src="${esc(r.thumbnail || 'assets/images/cs-innovation-lab.jpg')}" alt="${esc(r.title)}" loading="lazy" decoding="async">`}
                    <span class="card-media-tag">${esc(r.type)}</span>
                  </div>
                  <div class="card-top">
                    <div class="flex-row" style="gap:0.35rem;">
                      ${window.CSHub.visuals ? window.CSHub.visuals.domainBadgeHtml(r.domain || 'Computer Science') : ''}
                      <span class="badge badge-sky">${esc(r.category)}</span>
                    </div>
                    <span class="text-xs text-muted">${esc(r.duration)}</span>
                  </div>
                  <h3 class="card-title">${esc(r.title)}</h3>
                  <p class="card-desc">${esc(r.desc)}</p>
                  <div class="card-footer">
                    <div class="flex-row" style="gap:0.35rem;">
                      <button type="button" class="btn ${s.savedResources.includes(r.id) ? 'btn-soft' : 'btn-outline'} btn-xs" data-toggle-save-res="${esc(r.id)}">${icon('bookmark', 12)} ${s.savedResources.includes(r.id) ? 'Saved' : 'Save'}</button>
                      <span class="badge badge-demo">${r.youtubeUrl ? 'YouTube Ready' : 'Slot Ready'}</span>
                    </div>
                    <button type="button" class="btn btn-primary btn-xs" data-open-resource="${esc(r.id)}">${icon('play', 12)} Open</button>
                  </div>
                </article>
              `).join('')}
            </div>
          ` : `
            <div class="notice-banner mb-3">
              ${icon('video', 18)}
              <div><strong>Live Session Links Policy:</strong> Only authorized configured meeting URLs are launched. No fake Google Meet, Zoom, or Microsoft Teams URLs are invented. Faculty/Admin can attach real URLs locally in Demo Mode.</div>
            </div>
            <div class="segmented mb-3">
              ${['All', 'Live Now', 'Upcoming', 'Completed'].map((st) => `<button type="button" class="seg-btn ${ui.liveStatus === st ? 'is-active' : ''}" data-live-status="${st}">${st}</button>`).join('')}
            </div>
            <div class="grid-2">
              ${liveList.map((lv) => {
                const url = safeUrl(lv.meetingUrl);
                return `
                  <article class="card">
                    <div class="card-top">
                      <span class="badge ${statusBadgeClass(lv.status)}">${esc(lv.status)}</span>
                      <span class="badge badge-sky">${esc(lv.provider)}</span>
                    </div>
                    <h3 class="card-title">${esc(lv.title)}</h3>
                    <div class="text-xs text-muted mb-3">
                      <strong>Speaker:</strong> ${esc(lv.speaker)}<br>
                      <strong>Schedule:</strong> ${esc(lv.date)} • ${esc(lv.time)} (${esc(lv.duration)})<br>
                      <strong>Meeting URL:</strong> ${url ? `<span class="text-green">Configured locally</span>` : '<em>Not configured yet</em>'}
                    </div>
                    <div class="card-footer">
                      <button type="button" class="btn btn-outline btn-xs" data-copy-live="${esc(lv.id)}">${icon('copy', 13)} Copy Link</button>
                      ${url
                        ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-xs">${icon('externalLink', 13)} Join Session</a>`
                        : `<button type="button" class="btn btn-soft btn-xs" data-cfg-live="${esc(lv.id)}">Configure Link (Demo)</button>`
                      }
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
          `}
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     8. ANNOUNCEMENTS
     ------------------------------------------------------------------------ */
  function renderAnnouncements() {
    const s = store.getState();
    const list = s.announcements.filter((a) => ui.annCat === 'All' || a.category === ui.annCat);
    return `
      <section class="page-hero-band">
        <div class="container page-hero-inner">
          <div>
            <span class="badge badge-sky mb-2">${icon('megaphone', 12)} Circulars & Updates</span>
            <h1>Announcements</h1>
            <p class="section-lead">Institutional and department notices, workshop updates, and Technofest 2026–27 reminders (demo mode).</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-open-calendar>${icon('calendar', 15)} Open Event Calendar</button>
        </div>
      </section>
      <section class="section-light">
        <div class="container">
          <div class="pill-group mb-3">
            ${['All', 'Institutional', 'Department', 'Workshop', 'Guest Session', 'Opportunity'].map((c) => `<button type="button" class="pill-btn ${ui.annCat === c ? 'is-active' : ''}" data-ann-cat="${c}">${c}</button>`).join('')}
          </div>
          <div style="display:flex;flex-direction:column;gap:0.9rem;">
            ${list.map((a) => `
              <article class="card" style="border-left:4px solid ${a.pinned ? 'var(--royal-blue)' : 'var(--border-gray)'};">
                <div class="card-top">
                  <div class="flex-row">
                    <span class="badge badge-sky">${esc(a.category)}</span>
                    ${a.pinned ? '<span class="badge badge-navy">Pinned</span>' : ''}
                  </div>
                  <span class="text-xs mono text-muted">${esc(formatDateShort(a.date))}</span>
                </div>
                <h3 class="card-title">${esc(a.title)}</h3>
                <p class="text-sm text-muted mb-2">${esc(a.body)}</p>
                <span class="text-xs text-muted"><strong>Issued by:</strong> ${esc(a.author)}</span>
              </article>
            `).join('')}
          </div>
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     9. ABOUT (Institution, Leadership, Faculty, Archive + Feedback)
     ------------------------------------------------------------------------ */
  function renderAbout() {
    const s = store.getState();
    const D = window.CSHub.DATA;
    return `
      <section class="page-hero-band">
        <div class="container page-hero-inner">
          <div>
            <span class="badge badge-sky mb-2">${icon('building', 12)} About CS Workshop Hub</span>
            <h1>Department & Institutional Identity</h1>
            <p class="section-lead">${esc(D.meta.institution)} — ${esc(D.meta.location)}. ${esc(D.meta.accreditation)}.</p>
          </div>
        </div>
      </section>

      <section class="section-white">
        <div class="container">
          <span class="eyebrow">Leadership & Faculty</span>
          <h2 class="section-title mb-3">Institutional & Department Team</h2>
          <div class="grid-2 mb-3">
            <div class="card card-navy" style="padding:1.4rem;">
              <span class="badge badge-sky mb-2">Principal</span>
              <h3>${esc(D.leadership.principal.name)}</h3>
              <p class="text-xs mt-1">${esc(D.leadership.principal.note)}</p>
            </div>
            <div class="card" style="padding:1.4rem;border-top:4px solid var(--royal-blue);">
              <span class="badge badge-sky mb-2">Head of Department — Computer Science</span>
              <h3>${esc(D.leadership.hod.name)}</h3>
              <p class="text-xs text-muted mt-1">${esc(D.leadership.hod.note)}</p>
            </div>
          </div>
          <div class="grid-4">${s.facultyProfiles.map((f) => facultyCardHtml(f)).join('')}</div>
        </div>
      </section>

      <!-- Workshop Archive (Preserved with Lightbox + Empty State Toggle) -->
      <section class="section-light">
        <div class="container">
          <div class="section-header-split">
            <div>
              <span class="eyebrow">Departmental History</span>
              <h2 class="section-title">Workshop Archive</h2>
              <p class="section-lead">Prototype editorial illustrations clearly labelled until authentic college photographs are added.</p>
            </div>
            <button type="button" class="btn btn-outline btn-sm" id="toggle-archive-empty">${ui.archiveEmptyPreview ? 'Show Prototype Gallery' : 'Preview Official Empty State'}</button>
          </div>
          ${ui.archiveEmptyPreview ? `
            <div class="empty-state">
              <h3>Official Archive Photographs Coming Soon</h3>
              <p class="text-sm mt-1">Verified photographs and reports from the Department of Computer Science, Sangamner College will appear here once released.</p>
            </div>
          ` : `
            <div class="grid-3">
              ${D.archive.map((item, idx) => `
                <article class="card card-interactive">
                  <button type="button" class="card-media card-media-btn" data-open-lightbox="${idx}" aria-label="Enlarge ${esc(item.title)}">
                    <img loading="lazy" decoding="async" src="${esc(item.image)}" alt="${esc(item.alt)}">
                    <span class="card-media-tag">Prototype Visual</span>
                  </button>
                  <span class="badge badge-sky mb-1" style="align-self:flex-start;">${esc(item.category)} • ${esc(item.year)}</span>
                  <h3 class="card-title">${esc(item.title)}</h3>
                  <p class="text-xs text-muted">${esc(item.desc)}</p>
                </article>
              `).join('')}
            </div>
          `}
        </div>
      </section>

      <!-- Participant Feedback & Insights (Preserved 5-Star Rating Form) -->
      <section class="section-white">
        <div class="container">
          ${window.CSHub.innovation ? window.CSHub.innovation.renderFeedbackInsights() : ''}
          <div class="split-layout">
          <div>
            <span class="eyebrow">Demonstration Content</span>
            <h2 class="section-title mb-3">Participant Feedback</h2>
            <div style="display:flex;flex-direction:column;gap:0.85rem;">
              ${s.feedback.map((fb) => `
                <article class="card">
                  <div style="color:#D97706;letter-spacing:0.1em;margin-bottom:0.35rem;" aria-label="${fb.rating} of 5 stars">${'★'.repeat(fb.rating)}${'☆'.repeat(5 - fb.rating)}</div>
                  <p class="text-sm mb-2">"${esc(fb.comment)}"</p>
                  <div class="text-xs text-muted"><strong>${esc(fb.name)}</strong> — ${esc(fb.workshop)}</div>
                </article>
              `).join('')}
            </div>
          </div>
          <div class="card">
            <h3 class="card-title">Share Prototype Feedback</h3>
            <p class="text-xs text-muted mb-3">Saved locally in your browser as demo content.</p>
            <form id="about-fb-form" novalidate>
              <div class="form-group mb-2">
                <label class="form-label" for="afb-name">Your Name / Class</label>
                <input id="afb-name" class="form-control" placeholder="e.g. Demo Student — SY BCS" required>
              </div>
              <div class="form-group mb-2">
                <label class="form-label" for="afb-ws">Workshop Topic</label>
                <input id="afb-ws" class="form-control" placeholder="e.g. Generative AI Lab" required>
              </div>
              <div class="form-group mb-2">
                <span class="form-label">Rating</span>
                <div class="star-rating-input" id="afb-stars">
                  ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star-btn ${n <= ui.fbRating ? 'is-selected' : ''}" data-afb-star="${n}" aria-label="${n} stars">★</button>`).join('')}
                </div>
              </div>
              <div class="form-group mb-3">
                <label class="form-label" for="afb-comment">Comments</label>
                <textarea id="afb-comment" class="form-control" placeholder="Your feedback..." required></textarea>
              </div>
              <button type="submit" class="btn btn-primary w-full btn-sm">Submit Demo Feedback</button>
            </form>
          </div>
          </div>
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     10. CONTACT
     ------------------------------------------------------------------------ */
  function renderContact() {
    const D = window.CSHub.DATA;
    return `
      <section class="page-hero-band">
        <div class="container page-hero-inner">
          <div>
            <span class="badge badge-sky mb-2">${icon('mail', 12)} Reach the Department</span>
            <h1>Contact CS Workshop Hub</h1>
            <p class="section-lead">Verified institutional details for Sangamner College plus a frontend-only inquiry preview form.</p>
          </div>
        </div>
      </section>
      <section class="section-light">
        <div class="container split-layout">
          <div class="card">
            <h2 style="font-size:1.25rem;margin-bottom:0.85rem;">Verified College Information</h2>
            <p class="text-sm mb-3"><strong>Department of Computer Science</strong><br>${esc(D.meta.institution)}<br>${esc(D.meta.location)}</p>
            <div style="display:flex;flex-direction:column;gap:0.65rem;font-size:0.88rem;">
              <div class="flex-row">${icon('shieldCheck', 16)} <span>${esc(D.meta.accreditation)}</span></div>
              <div class="flex-row">${icon('phone', 16)} <span>Office: ${esc(D.meta.phone)}</span></div>
              <div class="flex-row">${icon('globe', 16)} <a href="${esc(D.meta.officialWebsite)}" target="_blank" rel="noopener noreferrer" class="text-royal fw-600">sangamnercollege.edu.in ${icon('externalLink', 13)}</a></div>
            </div>
            <div class="notice-banner notice-banner--amber mt-3">
              ${icon('info', 18)}
              <div>Official department email aliases and Technofest coordinator phone numbers are intentionally omitted until officially published.</div>
            </div>
          </div>

          <div class="card">
            <h2 style="font-size:1.25rem;margin-bottom:0.35rem;">Send a Prototype Inquiry</h2>
            <p class="text-xs text-muted mb-3">Validates locally only — does not transmit emails or personal messages.</p>
            <form id="contact-form" class="form-grid" novalidate>
              <div class="form-group">
                <label class="form-label" for="ct-name">Name <span class="req">*</span></label>
                <input id="ct-name" class="form-control" required>
              </div>
              <div class="form-group">
                <label class="form-label" for="ct-email">Email <span class="req">*</span></label>
                <input id="ct-email" type="email" class="form-control" required>
              </div>
              <div class="form-group form-full">
                <label class="form-label" for="ct-topic">Inquiry Topic</label>
                <select id="ct-topic" class="form-control">
                  <option>Workshop Query</option>
                  <option>Guest Speaking / Industry Collaboration</option>
                  <option>Student Project Showcase</option>
                  <option>Alumni Mentorship</option>
                  <option>General Feedback</option>
                </select>
              </div>
              <div class="form-group form-full">
                <label class="form-label" for="ct-msg">Message <span class="req">*</span></label>
                <textarea id="ct-msg" class="form-control" required placeholder="How can we help?"></textarea>
              </div>
              <div class="form-full">
                <button type="submit" class="btn btn-primary btn-sm">${icon('send', 15)} Validate Demo Inquiry</button>
              </div>
            </form>
          </div>
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     Event Binding for Current Public View
     ------------------------------------------------------------------------ */
  function bind(root, rerender) {
    // Home AI preview
    const homeAiForm = root.querySelector('#home-ai-form');
    if (homeAiForm) {
      homeAiForm.addEventListener('submit', (e) => {
        e.preventDefault();
        ui.aiPrefs.query = root.querySelector('#home-ai-input').value.trim();
        window.CSHub.app.navigate('ai-finder');
      });
    }
    root.querySelectorAll('[data-home-ai-chip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.aiPrefs.query = btn.dataset.homeAiChip;
        window.CSHub.app.navigate('ai-finder');
      });
    });

    // AI Finder full page
    const aiForm = root.querySelector('#ai-finder-form');
    if (aiForm) {
      const syncAndRun = () => {
        ui.aiPrefs.query = root.querySelector('#ai-query-input').value;
        ui.aiPrefs.domain = root.querySelector('#ai-domain') ? root.querySelector('#ai-domain').value : 'All';
        ui.aiPrefs.course = root.querySelector('#ai-course').value;
        ui.aiPrefs.careerGoal = root.querySelector('#ai-goal').value;
        ui.aiPrefs.budget = root.querySelector('#ai-budget').value;
        ui.aiPrefs.mode = root.querySelector('#ai-mode').value;
        ui.aiPrefs.level = root.querySelector('#ai-level').value;
        ui.aiPrefs.duration = root.querySelector('#ai-duration').value;
        ui.aiPrefs.skills = root.querySelector('#ai-skills').value;
        ui.aiPrefs.interests = root.querySelector('#ai-interests').value;
        ui.aiPrefs.certificate = root.querySelector('#ai-cert').value;
        rerender();
      };
      aiForm.addEventListener('submit', (e) => { e.preventDefault(); syncAndRun(); });
      aiForm.querySelectorAll('select').forEach((sel) => sel.addEventListener('change', syncAndRun));
      root.querySelector('#ai-reset-btn').addEventListener('click', () => {
        ui.aiPrefs = { query: '', domain: 'All', course: '', skills: '', interests: '', careerGoal: '', budget: 'auto', mode: 'Any', level: 'Any', duration: 'any', certificate: 'any' };
        rerender();
      });
    }
    root.querySelectorAll('[data-ai-preset]').forEach((b) => {
      b.addEventListener('click', () => {
        ui.aiPrefs.query = b.dataset.aiPreset;
        ui.aiPrefs.budget = 'auto';
        ui.aiPrefs.mode = 'Any';
        ui.aiPrefs.level = 'Any';
        rerender();
      });
    });

    // Home Domain Discovery CTAs
    root.querySelectorAll('[data-explore-domain]').forEach((b) => {
      b.addEventListener('click', () => {
        ui.wsDomain = b.dataset.exploreDomain;
        ui.wsTab = 'catalog';
        window.CSHub.app.navigate('workshops');
      });
    });

    // Workshops controls
    root.querySelectorAll('[data-ws-tab]').forEach((b) => b.addEventListener('click', () => { ui.wsTab = b.dataset.wsTab; rerender(); }));
    root.querySelectorAll('[data-ws-domain]').forEach((b) => b.addEventListener('click', () => { ui.wsDomain = b.dataset.wsDomain; rerender(); }));
    root.querySelectorAll('[data-sched-day]').forEach((b) => b.addEventListener('click', () => { ui.scheduleDay = b.dataset.schedDay; rerender(); }));
    root.querySelectorAll('[data-ws-pay]').forEach((b) => b.addEventListener('click', () => { ui.wsPay = b.dataset.wsPay; rerender(); }));
    root.querySelectorAll('[data-ws-mode]').forEach((b) => b.addEventListener('click', () => { ui.wsMode = b.dataset.wsMode; rerender(); }));
    const wsSearch = root.querySelector('#ws-search');
    if (wsSearch) wsSearch.addEventListener('input', (e) => { ui.wsSearch = e.target.value; rerender(true, '#ws-search'); });
    [['#ws-cat', 'wsCat'], ['#ws-price', 'wsMaxPrice'], ['#ws-level', 'wsLevel'], ['#ws-dur', 'wsDuration'], ['#ws-elig', 'wsEligibility'], ['#ws-lang', 'wsLang'], ['#ws-cert', 'wsCert'], ['#ws-venue', 'wsVenue'], ['#ws-status', 'wsStatus'], ['#ws-sort', 'wsSort']].forEach(([sel, key]) => {
      const el = root.querySelector(sel);
      if (el) el.addEventListener('change', (e) => { ui[key] = e.target.value; rerender(); });
    });
    const resetWs = () => {
      ui.wsSearch = ''; ui.wsDomain = 'All'; ui.wsCat = 'All'; ui.wsPay = 'all'; ui.wsMaxPrice = 'any'; ui.wsMode = 'all'; ui.wsLevel = 'all'; ui.wsDuration = 'all'; ui.wsCert = 'all'; ui.wsEligibility = 'all'; ui.wsLang = 'all'; ui.wsVenue = 'all'; ui.wsStatus = 'all'; ui.wsSort = 'default';
      rerender();
    };
    root.querySelectorAll('[data-filter-by-venue]').forEach((b) => {
      b.addEventListener('click', () => {
        ui.wsVenue = b.dataset.filterByVenue;
        ui.wsTab = 'catalog';
        rerender();
      });
    });
    root.querySelectorAll('[data-cal-for-venue]').forEach((b) => {
      b.addEventListener('click', () => modals.openCalendarModal(b.dataset.calForVenue));
    });
    const clr = root.querySelector('#ws-clear-filters');
    if (clr) clr.addEventListener('click', resetWs);
    const eClr = root.querySelector('#ws-empty-reset');
    if (eClr) eClr.addEventListener('click', resetWs);

    // Projects & Innovation Wall
    const pSearch = root.querySelector('#proj-search');
    if (pSearch) pSearch.addEventListener('input', (e) => { ui.projSearch = e.target.value; rerender(true, '#proj-search'); });
    const pCat = root.querySelector('#proj-cat');
    if (pCat) pCat.addEventListener('change', (e) => { ui.projCat = e.target.value; rerender(); });
    const pSt = root.querySelector('#proj-status');
    if (pSt) pSt.addEventListener('change', (e) => { ui.projStatus = e.target.value; rerender(); });
    root.querySelectorAll('[data-proj-domain]').forEach((b) => b.addEventListener('click', () => { ui.projDomain = b.dataset.projDomain; rerender(); }));
    const pIdeaOnly = root.querySelector('#proj-idea-only');
    if (pIdeaOnly) pIdeaOnly.addEventListener('change', (e) => { ui.projIdeaOnly = e.target.checked; rerender(); });
    const subProj = root.querySelector('#btn-submit-project') || root.querySelector('#wall-submit-proj');
    if (subProj) subProj.addEventListener('click', () => modals.openProjectSubmitModal());

    // Community tabs
    root.querySelectorAll('[data-comm-tab]').forEach((b) => b.addEventListener('click', () => { ui.commTab = b.dataset.commTab; rerender(); }));
    if (window.CSHub.innovation) window.CSHub.innovation.handleCommunityMentorBind(root, rerender);
    const qaSearch = root.querySelector('#qa-search');
    if (qaSearch) qaSearch.addEventListener('input', (e) => { ui.qaSearch = e.target.value; rerender(true, '#qa-search'); });
    const qaCat = root.querySelector('#qa-cat');
    if (qaCat) qaCat.addEventListener('change', (e) => { ui.qaCat = e.target.value; rerender(); });
    const askBtn = root.querySelector('#qa-ask-btn');
    if (askBtn) {
      askBtn.addEventListener('click', () => {
        openModal({
          title: 'Ask a Community Question (Demo)',
          bodyHtml: `
            <form id="qa-new-form" class="form-grid">
              <div class="form-group form-full"><label class="form-label" for="qn-title">Question Title</label><input id="qn-title" class="form-control" required></div>
              <div class="form-group"><label class="form-label" for="qn-cat">Category</label><select id="qn-cat" class="form-control">${window.CSHub.DATA.constants.qaCategories.map((c) => `<option>${esc(c)}</option>`).join('')}</select></div>
              <div class="form-group"><label class="form-label" for="qn-link">Link to Workshop/Project (optional)</label><input id="qn-link" class="form-control" placeholder="e.g. Python Automation"></div>
              <div class="form-group form-full"><label class="form-label" for="qn-body">Details</label><textarea id="qn-body" class="form-control" required></textarea></div>
              <div class="form-full flex-row" style="justify-content:flex-end;"><button type="submit" class="btn btn-primary btn-sm">Post Question (Local Demo)</button></div>
            </form>
          `,
          onMount(body) {
            body.querySelector('#qa-new-form').addEventListener('submit', (e) => {
              e.preventDefault();
              const title = body.querySelector('#qn-title').value.trim();
              const text = body.querySelector('#qn-body').value.trim();
              if (title.length < 5 || text.length < 6) return toast('Enter a clear question and details.', 'warning');
              const r = store.getState().session.role;
              store.getState().discussions.unshift({
                id: uid('qa'),
                title,
                body: text,
                category: body.querySelector('#qn-cat').value,
                author: r ? `${r.toUpperCase()} User (Demo)` : 'Guest Student (Demo)',
                date: 'Just now (Demo)',
                linkedRef: body.querySelector('#qn-link').value.trim(),
                upvotes: 1,
                replies: [],
                isUserCreated: true
              });
              store.save();
              if (window.CSHub.engine) {
                window.CSHub.engine.logActivity({ category: 'Announcement', title: `Q&A Posted: ${title}`, desc: '+25 live demo pts earned on Leaderboard.', route: 'community', subtab: 'qa' });
                window.CSHub.engine.checkAchievementsAndScore(`Posted Q&A: ${title}`);
              }
              toast('Question posted locally (+25 demo pts)!', 'success');
              closeModal();
              rerender();
            });
          }
        });
      });
    }
    root.querySelectorAll('[data-upvote-qa]').forEach((b) => {
      b.addEventListener('click', () => {
        const d = store.getState().discussions.find((x) => x.id === b.dataset.upvoteQa);
        if (!d) return;
        const added = store.toggleInArray('upvotedDiscussions', d.id);
        d.upvotes = Math.max(0, d.upvotes + (added ? 1 : -1));
        store.save();
        rerender();
      });
    });
    root.querySelectorAll('[data-save-qa]').forEach((b) => {
      b.addEventListener('click', () => {
        const added = store.toggleInArray('savedDiscussions', b.dataset.saveQa);
        toast(added ? 'Discussion saved locally.' : 'Removed from saved discussions.', 'info');
        rerender();
      });
    });
    root.querySelectorAll('[data-edit-qa]').forEach((b) => {
      b.addEventListener('click', () => {
        const d = store.getState().discussions.find((x) => x.id === b.dataset.editQa);
        if (!d) return;
        openModal({
          title: 'Edit Community Post (Demo)',
          size: 'sm',
          bodyHtml: `
            <form id="qa-edit-form" class="form-grid">
              <div class="form-group form-full"><label class="form-label" for="qe-title">Title</label><input id="qe-title" class="form-control" value="${esc(d.title)}" required></div>
              <div class="form-group form-full"><label class="form-label" for="qe-cat">Category</label><select id="qe-cat" class="form-control">${window.CSHub.DATA.constants.qaCategories.map((c) => `<option ${d.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
              <div class="form-group form-full"><label class="form-label" for="qe-body">Details</label><textarea id="qe-body" class="form-control" required>${esc(d.body)}</textarea></div>
              <div class="form-full flex-row" style="justify-content:flex-end;">
                <button type="button" class="btn btn-outline btn-sm" data-close-modal>Cancel</button>
                <button type="submit" class="btn btn-primary btn-sm">Save Post</button>
              </div>
            </form>
          `,
          onMount(body) {
            body.querySelector('#qa-edit-form').addEventListener('submit', (e) => {
              e.preventDefault();
              const title = body.querySelector('#qe-title').value.trim();
              const text = body.querySelector('#qe-body').value.trim();
              if (title.length < 5 || text.length < 6) return toast('Enter a valid title and details.', 'warning');
              d.title = title;
              d.body = text;
              d.category = body.querySelector('#qe-cat').value;
              store.save();
              toast('Post updated locally.', 'success');
              closeModal();
              rerender();
            });
          }
        });
      });
    });
    root.querySelectorAll('[data-del-qa-pub]').forEach((b) => {
      b.addEventListener('click', () => {
        const s = store.getState();
        const d = s.discussions.find((x) => x.id === b.dataset.delQaPub);
        if (!d) return;
        window.CSHub.utils.confirmAction('Delete Community Post?', `Remove "${d.title}" from this browser's demo forum?`, () => {
          s.discussions = s.discussions.filter((x) => x.id !== d.id);
          s.savedDiscussions = s.savedDiscussions.filter((id) => id !== d.id);
          s.upvotedDiscussions = s.upvotedDiscussions.filter((id) => id !== d.id);
          store.save();
          if (window.CSHub.engine) window.CSHub.engine.checkAchievementsAndScore('Removed discussion post');
          toast('Post deleted locally.', 'info');
          rerender();
        }, 'Delete Post', true);
      });
    });
    root.querySelectorAll('[data-reply-qa]').forEach((b) => {
      b.addEventListener('click', () => {
        const d = store.getState().discussions.find((x) => x.id === b.dataset.replyQa);
        if (!d) return;
        const role = store.getState().session.role;
        const badgeDefault = role === 'faculty' || role === 'hod' || role === 'principal' ? 'Faculty Answer' : role === 'alumni' || role === 'guest' ? 'Mentor Answer' : '';
        openModal({
          title: 'Reply to Discussion',
          subtitle: d.title,
          size: 'sm',
          bodyHtml: `
            <form id="qa-reply-form">
              <div class="form-group mb-2"><label class="form-label" for="qr-text">Your Answer</label><textarea id="qr-text" class="form-control" required></textarea></div>
              ${badgeDefault ? `<div class="mb-3"><span class="badge badge-sky">Posting with label: ${esc(badgeDefault)}</span></div>` : ''}
              <button type="submit" class="btn btn-primary btn-sm w-full">Post Reply (Local Demo)</button>
            </form>
          `,
          onMount(body) {
            body.querySelector('#qa-reply-form').addEventListener('submit', (e) => {
              e.preventDefault();
              const txt = body.querySelector('#qr-text').value.trim();
              if (txt.length < 4) return;
              d.replies.push({
                id: uid('rep'),
                author: role ? `${role.toUpperCase()} Member (Demo)` : 'Community Peer (Demo)',
                badge: badgeDefault,
                accepted: false,
                text: txt
              });
              store.save();
              toast('Reply added locally.', 'success');
              closeModal();
              rerender();
            });
          }
        });
      });
    });

    // Team Finder
    const tfForm = root.querySelector('#team-finder-form');
    if (tfForm) {
      tfForm.addEventListener('submit', (e) => {
        e.preventDefault();
        ui.teamReq = {
          idea: root.querySelector('#tf-idea').value,
          technologies: root.querySelector('#tf-tech').value,
          roles: root.querySelector('#tf-roles').value,
          group: root.querySelector('#tf-group').value,
          duration: root.querySelector('#tf-dur').value
        };
        rerender();
      });
    }
    root.querySelectorAll('[data-invite-mate]').forEach((b) => {
      b.addEventListener('click', () => {
        store.addNotification('Team Invite Sent (Demo)', `Local demo team invite logged for ${b.dataset.inviteMate}.`, 'info');
        toast(`Demo team invite logged for ${b.dataset.inviteMate}.`, 'success');
      });
    });

    // Opportunities, Alumni, Problem Bank, Guests
    root.querySelectorAll('[data-opp-cat]').forEach((b) => b.addEventListener('click', () => { ui.oppCat = b.dataset.oppCat; rerender(); }));
    const oppSearch = root.querySelector('#opp-search');
    if (oppSearch) oppSearch.addEventListener('input', (e) => { ui.oppSearch = e.target.value; rerender(true, '#opp-search'); });
    const oppSavedChk = root.querySelector('#opp-saved-chk');
    if (oppSavedChk) oppSavedChk.addEventListener('change', (e) => { ui.oppSavedOnly = e.target.checked; rerender(); });
    root.querySelectorAll('[data-opp-detail]').forEach((b) => b.addEventListener('click', () => {
      const o = store.getState().opportunities.find((x) => x.id === b.dataset.oppDetail);
      if (!o) return;
      const url = safeUrl(o.officialUrl);
      openModal({
        title: o.title,
        subtitle: `${o.category} • ${o.mode} • ${o.fee}`,
        size: 'sm',
        bodyHtml: `
          <p class="text-sm mb-2"><strong>Organizer:</strong> ${esc(o.organizer)}<br><strong>Eligibility:</strong> ${esc(o.eligibility)}<br><strong>Deadline:</strong> ${esc(o.deadline)}</p>
          <div class="notice-banner notice-banner--amber mb-3">${icon('alertTriangle', 16)}<div><strong>Verification Status:</strong> ${esc(o.verification)}. External URLs and dates are not invented inside this demo prototype.</div></div>
          <div class="flex-row" style="justify-content:flex-end;">
            ${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">Open Official Link</a>` : ''}
            <button type="button" class="btn btn-outline btn-sm" data-close-modal>Close</button>
          </div>
        `
      });
    }));
    root.querySelectorAll('[data-save-opp]').forEach((b) => b.addEventListener('click', () => {
      const added = store.toggleInArray('savedOpportunities', b.dataset.saveOpp);
      toast(added ? 'Opportunity saved locally.' : 'Removed from saved opportunities.', 'info');
      rerender();
    }));
    root.querySelectorAll('[data-prob-cat]').forEach((b) => b.addEventListener('click', () => { ui.probCat = b.dataset.probCat; rerender(); }));
    root.querySelectorAll('[data-guest-cat]').forEach((b) => b.addEventListener('click', () => { ui.guestCat = b.dataset.guestCat; rerender(); }));
    root.querySelectorAll('[data-req-mentor]').forEach((b) => b.addEventListener('click', () => {
      store.getState().mentorshipRequests.unshift({
        id: uid('mr'), from: store.getState().studentProfile.studentName, to: b.dataset.reqMentor, topic: 'Career & project guidance (demo)', status: 'Pending', date: 'Just now (Demo)'
      });
      store.save();
      if (window.CSHub.engine) window.CSHub.engine.logActivity({ category: 'Mentorship', title: `Mentor Request: ${b.dataset.reqMentor}`, desc: 'Pending mentorship inquiry (demo).', route: 'community', subtab: 'mentors' });
      if (window.CSHub.events) window.CSHub.events.emit('mentor:requested', { to: b.dataset.reqMentor });
      toast(`Mentorship request logged locally for ${b.dataset.reqMentor}.`, 'success');
    }));
    root.querySelectorAll('[data-quick-del-ws]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const wsId = b.dataset.quickDelWs;
      const ws = store.getState().workshops.find((w) => w.id === wsId);
      if (!ws) return;
      window.CSHub.utils.confirmAction('Delete Workshop (Demo)?', `Remove "${ws.title}" across Marketplace, Calendar, AI Finder, and Venue schedules?`, () => {
        const card = root.querySelector(`[data-ws-card-id="${wsId}"]`);
        const runDelete = () => {
          if (window.CSHub.engine) window.CSHub.engine.deleteWorkshop(wsId, (store.getState().session.role || 'demo').toUpperCase());
          toast('Workshop deleted across connected modules.', 'info');
          rerender();
        };
        if (window.CSHub.motion && card) window.CSHub.motion.animateExit(card, runDelete);
        else runDelete();
      }, 'Delete Workshop', true);
    }));
    root.querySelectorAll('[data-set-li]').forEach((b) => b.addEventListener('click', () => {
      const al = store.getState().alumniList.find((x) => x.id === b.dataset.setLi);
      if (!al) return;
      openModal({
        title: 'Add LinkedIn Profile URL (Manual Entry)',
        subtitle: `For ${al.name} — no scraping or credentials collected.`,
        size: 'sm',
        bodyHtml: `
          <form id="set-li-form">
            <div class="form-group mb-3"><label class="form-label" for="li-url">LinkedIn URL</label><input id="li-url" class="form-control" value="${esc(al.linkedin || '')}" placeholder="https://www.linkedin.com/in/..." required></div>
            <button type="submit" class="btn btn-primary btn-sm w-full">Save URL Locally</button>
          </form>
        `,
        onMount(body) {
          body.querySelector('#set-li-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const val = body.querySelector('#li-url').value.trim();
            if (!isValidLinkedInUrl(val)) return toast('Enter a valid https://linkedin.com/... URL.', 'warning');
            al.linkedin = safeUrl(val);
            store.save();
            toast('LinkedIn URL saved locally.', 'success');
            closeModal();
            rerender();
          });
        }
      });
    }));

    const addProb = root.querySelector('#btn-add-problem');
    if (addProb) {
      addProb.addEventListener('click', () => {
        openModal({
          title: 'Submit Campus Problem Statement (Demo)',
          size: 'sm',
          bodyHtml: `
            <form id="prob-form" class="form-grid">
              <div class="form-group form-full"><label class="form-label" for="pb-title">Problem Title</label><input id="pb-title" class="form-control" required></div>
              <div class="form-group form-full"><label class="form-label" for="pb-cat">Category</label><select id="pb-cat" class="form-control">${window.CSHub.DATA.constants.problemCategories.map((c) => `<option>${esc(c)}</option>`).join('')}</select></div>
              <div class="form-group form-full"><label class="form-label" for="pb-sum">Brief Summary</label><textarea id="pb-sum" class="form-control" required></textarea></div>
              <div class="form-group form-full"><label class="form-label" for="pb-sk">Needed Skills (comma separated)</label><input id="pb-sk" class="form-control" placeholder="Python, Web Dev"></div>
              <div class="form-full"><button type="submit" class="btn btn-primary btn-sm w-full">Add to Problem Bank (Demo)</button></div>
            </form>
          `,
          onMount(body) {
            body.querySelector('#prob-form').addEventListener('submit', (e) => {
              e.preventDefault();
              const title = body.querySelector('#pb-title').value.trim();
              const summary = body.querySelector('#pb-sum').value.trim();
              if (title.length < 4 || summary.length < 8) return toast('Enter title and summary.', 'warning');
              store.getState().problemBank.unshift({
                id: uid('prob'), title, category: body.querySelector('#pb-cat').value, stage: 'Problem', summary,
                proposer: 'Community Submission (Demo)', neededSkills: body.querySelector('#pb-sk').value.split(',').map((x) => x.trim()).filter(Boolean), ideasCount: 0
              });
              store.save();
              toast('Problem added locally.', 'success');
              closeModal();
              rerender();
            });
          }
        });
      });
    }
    root.querySelectorAll('[data-propose-sol]').forEach((b) => b.addEventListener('click', () => {
      const pr = store.getState().problemBank.find((x) => x.id === b.dataset.proposeSol);
      if (!pr) return;
      pr.ideasCount = (pr.ideasCount || 0) + 1;
      if (pr.stage === 'Problem') pr.stage = 'Idea';
      store.save();
      toast(`Solution idea logged for "${pr.title}". Stage updated.`, 'success');
      rerender();
    }));

    // Learning Hub & Live Sessions
    root.querySelectorAll('[data-learn-tab]').forEach((b) => b.addEventListener('click', () => { ui.learnTab = b.dataset.learnTab; rerender(); }));
    root.querySelectorAll('[data-learn-domain]').forEach((b) => b.addEventListener('click', () => { ui.learnDomain = b.dataset.learnDomain; rerender(); }));
    const lSearch = root.querySelector('#learn-search');
    if (lSearch) lSearch.addEventListener('input', (e) => { ui.learnSearch = e.target.value; rerender(true, '#learn-search'); });
    const lCat = root.querySelector('#learn-cat');
    if (lCat) lCat.addEventListener('change', (e) => { ui.learnCat = e.target.value; rerender(); });
    const lSaved = root.querySelector('#learn-saved-chk');
    if (lSaved) lSaved.addEventListener('change', (e) => { ui.learnSavedOnly = e.target.checked; rerender(); });
    root.querySelectorAll('[data-toggle-save-res]').forEach((b) => {
      b.addEventListener('click', () => {
        const added = store.toggleInArray('savedResources', b.dataset.toggleSaveRes);
        toast(added ? 'Resource saved — Learning Progress updated!' : 'Removed from saved resources.', 'info');
        rerender();
      });
    });
    root.querySelectorAll('[data-live-status]').forEach((b) => b.addEventListener('click', () => { ui.liveStatus = b.dataset.liveStatus; rerender(); }));
    root.querySelectorAll('[data-copy-live]').forEach((b) => b.addEventListener('click', () => {
      const lv = store.getState().liveSessions.find((x) => x.id === b.dataset.copyLive);
      if (!lv) return;
      const url = safeUrl(lv.meetingUrl);
      if (!url) return toast('No meeting link configured yet. Configure an authorized link first.', 'warning');
      copyText(url, 'Meeting link copied!');
    }));
    root.querySelectorAll('[data-cfg-live]').forEach((b) => b.addEventListener('click', () => {
      const lv = store.getState().liveSessions.find((x) => x.id === b.dataset.cfgLive);
      if (!lv) return;
      openModal({
        title: 'Configure Live Meeting Link (Demo)',
        subtitle: `${lv.title} (${lv.provider})`,
        size: 'sm',
        bodyHtml: `
          <form id="cfg-live-form">
            <div class="form-group mb-3"><label class="form-label" for="cl-url">Authorized Meeting URL (https://)</label><input id="cl-url" class="form-control" value="${esc(lv.meetingUrl || '')}" placeholder="https://meet.google.com/..."></div>
            <button type="submit" class="btn btn-primary btn-sm w-full">Save Locally</button>
          </form>
        `,
        onMount(body) {
          body.querySelector('#cfg-live-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const raw = body.querySelector('#cl-url').value.trim();
            if (raw && !safeUrl(raw)) return toast('Enter a valid https:// URL.', 'warning');
            lv.meetingUrl = raw ? safeUrl(raw) : '';
            store.save();
            toast('Meeting link updated in local browser storage.', 'success');
            closeModal();
            rerender();
          });
        }
      });
    }));

    // Announcements
    root.querySelectorAll('[data-ann-cat]').forEach((b) => b.addEventListener('click', () => { ui.annCat = b.dataset.annCat; rerender(); }));

    // About archive toggle & feedback
    const tArch = root.querySelector('#toggle-archive-empty');
    if (tArch) tArch.addEventListener('click', () => { ui.archiveEmptyPreview = !ui.archiveEmptyPreview; rerender(); });
    root.querySelectorAll('[data-afb-star]').forEach((b) => b.addEventListener('click', () => { ui.fbRating = Number(b.dataset.afbStar); rerender(); }));
    const afbForm = root.querySelector('#about-fb-form');
    if (afbForm) {
      afbForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = root.querySelector('#afb-name').value.trim();
        const ws = root.querySelector('#afb-ws').value.trim();
        const comment = root.querySelector('#afb-comment').value.trim();
        if (name.length < 2 || !ws || comment.length < 6) return toast('Please fill in all feedback fields.', 'warning');
        store.getState().feedback.unshift({ id: uid('fb'), name: `${name} (Demo)`, workshop: ws, rating: ui.fbRating, comment });
        store.save();
        toast('Demo feedback saved locally.', 'success');
        rerender();
      });
    }

    // Contact form
    const ctForm = root.querySelector('#contact-form');
    if (ctForm) {
      ctForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = root.querySelector('#ct-name').value.trim();
        const email = root.querySelector('#ct-email').value.trim();
        const msg = root.querySelector('#ct-msg').value.trim();
        if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || msg.length < 8) {
          return toast('Please enter a valid name, email, and message (8+ chars).', 'warning');
        }
        toast('Demo inquiry validated locally (no email sent).', 'success');
        ctForm.reset();
      });
    }
  }

  window.CSHub.publicViews = {
    ui,
    renderHome,
    renderAiFinder,
    renderWorkshops,
    renderProjects,
    renderInnovationWall,
    renderCommunity,
    renderLearningHub,
    renderAnnouncements,
    renderAbout,
    renderContact,
    bind
  };
})();
