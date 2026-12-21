/* ==========================================================================
   CS WORKSHOP HUB — STUDENT ANALYTICS & PROFESSIONAL NETWORKING ECOSYSTEM
   10 Frontend-Only, localStorage-Backed Modules (Zero Backend / Zero APIs):
     1. Advanced Enrollment Analytics (Live local calc, filters, CSV + Print)
     2. Student Developer Profile (Completion %, visibility, manual links, photo)
     3. Student Networking Directory (Search, filters, visibility, collab CRUD)
     4. Student Developer Leaderboard (Monthly / Semester / Dept / Category)
     5. Cross-Department Project Team Finder (Create team, join/accept/reject)
     6. Internship & Placement Tracker (CRUD demo tracker + checklist)
     7. Digital Achievement Wallet (Centralized demo certs/badges + CSV/print)
     8. Department Performance Dashboard (CS vs Mathematics vs Electronics)
     9. Student Activity Timeline (Individual filterable timeline)
    10. Career Skill Gap Analyzer (Transparent rule-based roadmap matcher)
   ========================================================================== */

window.CSHub = window.CSHub || {};

(function () {
  'use strict';

  const { esc, safeUrl, isValidLinkedInUrl, initials, uid, statusBadgeClass, toast, copyText, openModal, closeModal } = window.CSHub.utils;
  const { icon } = window.CSHub.icons;
  const store = window.CSHub.store;
  const charts = window.CSHub.charts;

  const DEPTS = ['Computer Science', 'Mathematics', 'Electronics'];
  const CLASSES = ['FY BCS', 'SY BCS', 'TY BCS', 'FY BSc', 'SY BSc', 'TY BSc', 'MSc CS', 'MSc IT', 'MSc Data Science', 'MSc Elec', 'MCA'];

  const CAREER_ROADMAPS = {
    'Data Scientist': ['Python', 'Statistics', 'Linear Algebra', 'Pandas', 'Data Visualization', 'SQL', 'Machine Learning'],
    'AI/ML Engineer': ['Python', 'Linear Algebra', 'Calculus', 'Probability', 'Machine Learning', 'Prompt Engineering', 'Git'],
    'Full Stack Developer': ['HTML5', 'CSS3', 'JavaScript', 'REST APIs', 'SQL', 'Git', 'Testing'],
    'Software Engineer': ['Algorithms', 'Python', 'Java', 'Git', 'Databases', 'Testing', 'System Design'],
    'Cybersecurity Analyst': ['Networking', 'Linux', 'OWASP Top 10', 'XSS Prevention', 'Python', 'Input Validation'],
    'Electronics Engineer': ['Digital Electronics', 'Analog Electronics', 'Circuit Theory', 'Arduino', 'Sensors', 'Embedded Systems', 'Signal Processing'],
    'Researcher': ['Literature Review', 'Academic Ethics', 'Statistics', 'Mathematical Modelling', 'Python', 'Data Visualization']
  };

  const ui = {
    hubTab: 'directory', // directory | teams | dev-leaderboard | skill-gap | wallet | tracker | dev-profile | my-timeline | enrollment-analytics | dept-performance
    eaClass: 'All',
    eaDept: 'All',
    eaWs: 'All',
    eaYear: 'All',
    eaFrom: '',
    eaTo: '',
    eaSearch: '',
    eaSort: 'enrolled-desc',
    dirSearch: '',
    dirClass: 'All',
    dirDept: 'All',
    dirSkill: '',
    lbScope: 'Semester', // Monthly | Semester | Department | Category
    lbDept: 'All',
    lbCat: 'All',
    teamSearch: '',
    teamDept: 'All',
    walletCat: 'All',
    tlType: 'All',
    tlYear: 'All',
    gapGoal: 'Full Stack Developer'
  };

  function downloadCsv(filename, rows) {
    const csv = rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(`Exported ${filename}`, 'success');
  }

  function computeProfileCompletion(dp) {
    const checks = [
      dp.fullName, dp.classYear, dp.department, dp.intro, dp.careerGoal,
      (dp.skills || []).length > 0,
      dp.githubUrl || dp.githubUsername,
      dp.linkedinUrl,
      dp.portfolioUrl || dp.leetcodeUrl || dp.hackerrankUrl || dp.codechefUrl,
      dp.resumeRef
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }

  /* ------------------------------------------------------------------------
     MODULE 1: ADVANCED ENROLLMENT ANALYTICS
     ------------------------------------------------------------------------ */
  function computeEnrollmentRows() {
    const s = store.getState();
    const regLog = s.registrationsLog || [];
    return s.workshops.map((w) => {
      const dept = w.domain === 'Interdisciplinary' ? 'Computer Science' : (w.domain || 'Computer Science');
      const liveRegs = regLog.filter((r) => r.workshopId === w.id && !/cancel/i.test(r.status || ''));
      const totalReg = Number(w.enrolledDemo || 0);
      const cap = Math.max(1, Number(w.capacity || 60));
      const remaining = Math.max(0, cap - totalReg);
      const utilPct = Math.min(100, Math.round((totalReg / cap) * 100));
      const classesList = Array.isArray(w.eligibility) && w.eligibility.length ? w.eligibility : ['All UG / PG'];
      const acYear = (w.date && w.date.startsWith('2026')) ? '2025–26' : '2026–27';
      return {
        id: w.id, title: w.title, dept: w.domain || dept,
        category: w.category, date: w.date || '', acYear,
        status: w.cancelled ? 'Cancelled' : (w.approvalStatus || 'Published'),
        enrolled: totalReg, liveLogCount: liveRegs.length, capacity: cap, remaining, utilPct,
        classes: classesList
      };
    });
  }

  function renderEnrollmentAnalytics() {
    const s = store.getState();
    const q = ui.eaSearch.trim().toLowerCase();
    let rows = computeEnrollmentRows().filter((r) => {
      if (ui.eaDept !== 'All' && r.dept !== ui.eaDept) return false;
      if (ui.eaWs !== 'All' && r.id !== ui.eaWs) return false;
      if (ui.eaYear !== 'All' && r.acYear !== ui.eaYear) return false;
      if (ui.eaClass !== 'All' && !r.classes.includes('All UG / PG') && !r.classes.includes(ui.eaClass)) return false;
      if (ui.eaFrom && (!r.date || r.date < ui.eaFrom)) return false;
      if (ui.eaTo && (!r.date || r.date > ui.eaTo)) return false;
      if (q && !`${r.title} ${r.dept} ${r.category}`.toLowerCase().includes(q)) return false;
      return true;
    });

    if (ui.eaSort === 'enrolled-desc') rows.sort((a, b) => b.enrolled - a.enrolled);
    else if (ui.eaSort === 'util-desc') rows.sort((a, b) => b.utilPct - a.utilPct);
    else if (ui.eaSort === 'rem-asc') rows.sort((a, b) => a.remaining - b.remaining);
    else rows.sort((a, b) => a.title.localeCompare(b.title));

    const totalEnrolled = rows.reduce((sum, r) => sum + r.enrolled, 0);
    const totalCap = Math.max(1, rows.reduce((sum, r) => sum + r.capacity, 0));
    const totalRem = rows.reduce((sum, r) => sum + r.remaining, 0);
    const avgUtil = Math.round((totalEnrolled / totalCap) * 100);

    const deptCounts = ['Computer Science', 'Mathematics', 'Electronics', 'Interdisciplinary'].map((d) => ({
      label: d === 'Computer Science' ? 'CS' : (d === 'Interdisciplinary' ? 'Inter' : d.slice(0, 4)),
      value: rows.filter((r) => r.dept === d).reduce((sum, r) => sum + r.enrolled, 0)
    }));

    const monthMap = new Map();
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    rows.forEach((r) => {
      const mLbl = r.date && /^\d{4}-\d{2}/.test(r.date) ? months[Number(r.date.slice(5, 7)) - 1] : 'TBA';
      monthMap.set(mLbl, (monthMap.get(mLbl) || 0) + r.enrolled);
    });
    const trendItems = Array.from(monthMap.entries()).map(([label, value]) => ({ label, value }));

    const statusBreak = [
      { label: 'Published', value: rows.filter((r) => r.status === 'Published').length, color: '#25836A' },
      { label: 'Pending / Draft', value: rows.filter((r) => !['Published', 'Cancelled'].includes(r.status)).length, color: '#D99A32' },
      { label: 'Cancelled', value: rows.filter((r) => r.status === 'Cancelled').length, color: '#D9534F' }
    ].filter((x) => x.value > 0);

    const classStats = ['FY BCS', 'SY BCS', 'TY BCS', 'FY BCA', 'MSc'].map((cls) => ({
      label: cls,
      value: rows.filter((r) => r.classes.includes('All UG / PG') || r.classes.some((c) => c.startsWith(cls))).reduce((sum, r) => sum + r.enrolled, 0)
    }));

    return `
      <div class="flex-between mb-3">
        <div>
          <h3 style="font-size:1.15rem;">Advanced Enrollment Analytics</h3>
          <p class="text-xs text-muted">Computed dynamically from current browser <code>localStorage</code> workshops & registration logs (DEMO DATA).</p>
        </div>
        <div class="flex-row no-print">
          <button type="button" class="btn btn-outline btn-xs" id="ea-export-csv">${icon('download', 13)} Export CSV</button>
          <button type="button" class="btn btn-primary btn-xs" id="ea-print-btn">${icon('printer', 13)} Print Report</button>
        </div>
      </div>

      <div class="filter-panel mb-3 no-print">
        <div class="form-grid-3" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr));">
          <input id="ea-search" class="form-control" type="search" value="${esc(ui.eaSearch)}" placeholder="Search workshop...">
          <select id="ea-dept" class="form-control">${['All', 'Computer Science', 'Mathematics', 'Electronics', 'Interdisciplinary'].map((d) => `<option value="${esc(d)}" ${ui.eaDept === d ? 'selected' : ''}>${d === 'All' ? 'All Departments' : esc(d)}</option>`).join('')}</select>
          <select id="ea-class" class="form-control">${['All', 'FY BCS', 'SY BCS', 'TY BCS', 'FY BCA', 'TY BCA', 'MSc Computer Science', 'MCA'].map((c) => `<option value="${esc(c)}" ${ui.eaClass === c ? 'selected' : ''}>${c === 'All' ? 'All Classes' : esc(c)}</option>`).join('')}</select>
          <select id="ea-year" class="form-control">${['All', '2026–27', '2025–26'].map((y) => `<option value="${y}" ${ui.eaYear === y ? 'selected' : ''}>${y === 'All' ? 'All Years' : y}</option>`).join('')}</select>
          <select id="ea-ws" class="form-control"><option value="All">All Workshops</option>${s.workshops.map((w) => `<option value="${esc(w.id)}" ${ui.eaWs === w.id ? 'selected' : ''}>${esc(w.title)}</option>`).join('')}</select>
          <select id="ea-sort" class="form-control"><option value="enrolled-desc" ${ui.eaSort === 'enrolled-desc' ? 'selected' : ''}>Sort: Most Popular</option><option value="util-desc" ${ui.eaSort === 'util-desc' ? 'selected' : ''}>Sort: Utilization %</option><option value="rem-asc" ${ui.eaSort === 'rem-asc' ? 'selected' : ''}>Sort: Fewest Seats Left</option><option value="title" ${ui.eaSort === 'title' ? 'selected' : ''}>Sort: Title A–Z</option></select>
          <input id="ea-from" type="date" class="form-control" value="${esc(ui.eaFrom)}" aria-label="From date">
          <input id="ea-to" type="date" class="form-control" value="${esc(ui.eaTo)}" aria-label="To date">
        </div>
      </div>

      <div class="kpi-grid mb-3">
        ${[['Total Registered', totalEnrolled, 'Matching demo seats', 'users'], ['Remaining Seats', totalRem, `Across ${rows.length} workshop(s)`, 'layers'], ['Capacity Utilization', `${avgUtil}%`, 'Total filled / capacity', 'trendingUp'], ['Live Reg Log Entries', (s.registrationsLog || []).filter((x) => !/cancel/i.test(x.status || '')).length, 'Submitted this session', 'checkCircle']].map(([l, v, m, ic]) => `
          <div class="kpi-card"><div class="kpi-top"><span class="kpi-label">${l}</span><span class="kpi-icon">${icon(ic, 15)}</span></div><div class="kpi-value">${esc(v)}</div><span class="kpi-meta">${esc(m)}</span></div>
        `).join('')}
      </div>

      <div class="grid-2 mb-3">
        ${charts.barChart({ title: 'Department-Wise Enrollment (Live)', items: deptCounts, color: '#2855C5' })}
        ${charts.barChart({ title: 'Monthly Registration Trend (Live)', items: trendItems.length ? trendItems : [{ label: 'None', value: 0 }], color: '#25836A' })}
        ${charts.barChart({ title: 'Class-Wise Eligible Reach (Live)', items: classStats, color: '#14243A' })}
        ${charts.donutChart({ title: 'Registration / Workshop Status', centerLabel: 'Tracks', items: statusBreak.length ? statusBreak : [{ label: 'None', value: 1, color: '#E5EAF1' }] })}
      </div>

      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Workshop</th><th>Domain</th><th>Year</th><th>Enrolled / Cap</th><th>Remaining</th><th>Utilization</th><th>Status</th></tr></thead>
          <tbody>
            ${rows.length ? rows.map((r) => `
              <tr>
                <td class="fw-600">${esc(r.title)}</td>
                <td>${window.CSHub.visuals ? window.CSHub.visuals.domainBadgeHtml(r.dept) : esc(r.dept)}</td>
                <td class="mono">${esc(r.acYear)}</td>
                <td class="mono">${r.enrolled} / ${r.capacity}</td>
                <td class="mono">${r.remaining}</td>
                <td style="min-width:110px;"><div class="progress-track"><div class="progress-fill ${r.utilPct >= 80 ? '' : 'progress-fill--green'}" style="width:${r.utilPct}%;"></div></div><span class="text-xs mono text-muted">${r.utilPct}%</span></td>
                <td><span class="badge ${statusBadgeClass(r.status)}">${esc(r.status)}</span></td>
              </tr>
            `).join('') : '<tr><td colspan="7" class="text-muted">No workshops match these filters.</td></tr>'}
          </tbody>
        </table>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     MODULE 2: STUDENT DEVELOPER PROFILE
     ------------------------------------------------------------------------ */
  function renderDevProfile() {
    const s = store.getState();
    const dp = s.devProfile;
    const pct = computeProfileCompletion(dp);
    const gh = safeUrl(dp.githubUrl);
    const li = isValidLinkedInUrl(dp.linkedinUrl) ? safeUrl(dp.linkedinUrl) : '';
    const pf = safeUrl(dp.portfolioUrl);
    const lc = safeUrl(dp.leetcodeUrl);
    const hr = safeUrl(dp.hackerrankUrl);
    const cc = safeUrl(dp.codechefUrl);
    const myProjects = s.projects.filter((p) => p.isUserCreated || (p.team || []).some((t) => t.toLowerCase().includes('demo student')));
    const certs = s.demoCertificates || [];

    return `
      <div class="notice-banner notice-banner--amber mb-3">
        ${icon('shield', 18)}
        <div><strong>Local Demo Profile Only:</strong> Links are entered manually (never scraped or externally verified). Profile photos/resumes stay inside browser <code>localStorage</code> and are not uploaded to a server.</div>
      </div>

      <div class="grid-2 mb-3" style="align-items:start;">
        <div class="card">
          <div class="flex-between mb-2">
            <h3 style="font-size:1.08rem;">Edit Developer Profile</h3>
            <span class="badge ${dp.visibility === 'public' ? 'badge-green' : 'badge-gray'}">${dp.visibility === 'public' ? 'Public (Demo)' : 'Private (Hidden)'}</span>
          </div>
          <div class="mb-3">
            <div class="flex-between text-xs mb-1"><span>Profile Completion</span><strong class="mono text-royal">${pct}%</strong></div>
            <div class="progress-track"><div class="progress-fill progress-fill--green" style="width:${pct}%;"></div></div>
          </div>
          <form id="dev-profile-form" class="form-grid" novalidate>
            <div class="form-group"><label class="form-label" for="dp-name">Full Name *</label><input id="dp-name" class="form-control" value="${esc(dp.fullName)}" required></div>
            <div class="form-group"><label class="form-label" for="dp-class">Class</label><select id="dp-class" class="form-control">${CLASSES.map((c) => `<option ${dp.classYear === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
            <div class="form-group"><label class="form-label" for="dp-dept">Department</label><select id="dp-dept" class="form-control">${DEPTS.map((d) => `<option ${dp.department === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select></div>
            <div class="form-group"><label class="form-label" for="dp-vis">Visibility (Demo)</label><select id="dp-vis" class="form-control"><option value="public" ${dp.visibility === 'public' ? 'selected' : ''}>Public in Directory</option><option value="private" ${dp.visibility === 'private' ? 'selected' : ''}>Private (Hidden)</option></select></div>
            <div class="form-group"><label class="form-label" for="dp-goal">Career Goal</label><select id="dp-goal" class="form-control">${Object.keys(CAREER_ROADMAPS).map((g) => `<option ${dp.careerGoal === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></div>
            <div class="form-group"><label class="form-label" for="dp-gh-user">GitHub Username</label><input id="dp-gh-user" class="form-control" value="${esc(dp.githubUsername || '')}" placeholder="e.g. student-dev"></div>
            <div class="form-group"><label class="form-label" for="dp-gh-url">GitHub URL</label><input id="dp-gh-url" type="url" class="form-control" value="${esc(dp.githubUrl || '')}" placeholder="https://github.com/..."></div>
            <div class="form-group"><label class="form-label" for="dp-li-url">LinkedIn URL</label><input id="dp-li-url" type="url" class="form-control" value="${esc(dp.linkedinUrl || '')}" placeholder="https://www.linkedin.com/in/..."></div>
            <div class="form-group"><label class="form-label" for="dp-pf-url">Portfolio URL</label><input id="dp-pf-url" type="url" class="form-control" value="${esc(dp.portfolioUrl || '')}" placeholder="https://..."></div>
            <div class="form-group"><label class="form-label" for="dp-lc-url">LeetCode URL</label><input id="dp-lc-url" type="url" class="form-control" value="${esc(dp.leetcodeUrl || '')}" placeholder="https://leetcode.com/u/..."></div>
            <div class="form-group"><label class="form-label" for="dp-hr-url">HackerRank URL</label><input id="dp-hr-url" type="url" class="form-control" value="${esc(dp.hackerrankUrl || '')}" placeholder="https://www.hackerrank.com/..."></div>
            <div class="form-group"><label class="form-label" for="dp-cc-url">CodeChef URL</label><input id="dp-cc-url" type="url" class="form-control" value="${esc(dp.codechefUrl || '')}" placeholder="https://www.codechef.com/users/..."></div>
            <div class="form-group form-full"><label class="form-label" for="dp-skills">Skills & Tech Stack (comma separated)</label><input id="dp-skills" class="form-control" value="${esc((dp.skills || []).join(', '))}"></div>
            <div class="form-group form-full"><label class="form-label" for="dp-resume">Resume PDF Reference (filename or https:// link)</label><input id="dp-resume" class="form-control" value="${esc(dp.resumeRef || '')}" placeholder="e.g. Resume_2026.pdf (local reference only)"></div>
            <div class="form-group form-full"><label class="form-label" for="dp-photo">Profile Photo (optional, ≤ 250KB local preview)</label><input id="dp-photo" type="file" accept="image/*" class="form-control"></div>
            <div class="form-group form-full"><label class="form-label" for="dp-intro">Short Professional Introduction</label><textarea id="dp-intro" class="form-control">${esc(dp.intro || '')}</textarea></div>
            <div class="form-full flex-row">
              <button type="submit" class="btn btn-primary btn-sm">Save Developer Profile</button>
              <button type="button" class="btn btn-outline btn-sm" id="dp-copy-link">${icon('copy', 13)} Copy Profile Link</button>
            </div>
          </form>
        </div>

        <div class="card" style="border-top:4px solid var(--deep-navy);">
          <div class="flex-row mb-2" style="gap:0.85rem;align-items:center;">
            ${dp.photoDataUrl ? `<img src="${esc(dp.photoDataUrl)}" alt="${esc(dp.fullName)}" style="width:62px;height:62px;border-radius:999px;object-fit:cover;border:2px solid var(--border-gray);">` : `<div class="avatar avatar-lg">${esc(initials(dp.fullName))}</div>`}
            <div>
              <h3 style="font-size:1.2rem;">${esc(dp.fullName)}</h3>
              <p class="text-xs text-royal fw-600">${esc(dp.classYear)} • ${esc(dp.department)}</p>
              <p class="text-xs text-muted">Goal: ${esc(dp.careerGoal)} • Unverified Manual Profile</p>
            </div>
          </div>
          <p class="text-sm text-muted mb-2">${esc(dp.intro || 'Add a short introduction.')}</p>
          <div class="tag-list mb-3">${(dp.skills || []).map((sk) => `<span class="tag">${esc(sk)}</span>`).join('')}</div>
          <div class="flex-row mb-3" style="gap:0.35rem;">
            ${gh ? `<a href="${esc(gh)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-xs">GitHub ↗</a>` : ''}
            ${li ? `<a href="${esc(li)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-xs">LinkedIn ↗</a>` : ''}
            ${pf ? `<a href="${esc(pf)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-xs">Portfolio ↗</a>` : ''}
            ${lc ? `<a href="${esc(lc)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-xs">LeetCode ↗</a>` : ''}
            ${hr ? `<a href="${esc(hr)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-xs">HackerRank ↗</a>` : ''}
            ${cc ? `<a href="${esc(cc)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-xs">CodeChef ↗</a>` : ''}
          </div>
          <div class="card card-flat" style="padding:0.75rem;font-size:0.78rem;">
            <div><strong>Linked Projects:</strong> ${myProjects.length} • <strong>Demo Certificates:</strong> ${certs.length}</div>
            <div><strong>Resume Ref:</strong> ${dp.resumeRef ? esc(dp.resumeRef) : 'Not added yet'}</div>
          </div>
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     MODULE 3: STUDENT NETWORKING DIRECTORY
     ------------------------------------------------------------------------ */
  function renderDirectory() {
    const s = store.getState();
    const dp = s.devProfile;
    const isStaff = ['principal', 'hod', 'faculty', 'admin'].includes(s.session.role);
    const selfEntry = {
      id: 'dir-self', fullName: `${dp.fullName} (You)`, classYear: dp.classYear,
      department: dp.department, skills: dp.skills || [], githubUrl: dp.githubUrl,
      linkedinUrl: dp.linkedinUrl, portfolioUrl: dp.portfolioUrl, intro: dp.intro, visibility: dp.visibility
    };
    const pool = [selfEntry, ...(s.studentDirectory || [])].filter((st) => st.visibility === 'public' || st.id === 'dir-self' || isStaff);
    const q = ui.dirSearch.trim().toLowerCase();
    const skQ = ui.dirSkill.trim().toLowerCase();
    const filtered = pool.filter((st) => {
      if (ui.dirClass !== 'All' && st.classYear !== ui.dirClass) return false;
      if (ui.dirDept !== 'All' && st.department !== ui.dirDept) return false;
      if (q && !`${st.fullName} ${st.department} ${st.intro}`.toLowerCase().includes(q)) return false;
      if (skQ && !(st.skills || []).some((sk) => sk.toLowerCase().includes(skQ))) return false;
      return true;
    });
    const reqs = s.collabRequests || [];

    return `
      <div class="filter-panel mb-3">
        <div class="form-grid-3" style="grid-template-columns:repeat(auto-fit,minmax(160px,1fr));">
          <input id="dir-search" class="form-control" type="search" value="${esc(ui.dirSearch)}" placeholder="Search student name...">
          <select id="dir-dept" class="form-control">${['All', ...DEPTS].map((d) => `<option value="${esc(d)}" ${ui.dirDept === d ? 'selected' : ''}>${d === 'All' ? 'All Departments' : esc(d)}</option>`).join('')}</select>
          <select id="dir-class" class="form-control">${['All', ...CLASSES].map((c) => `<option value="${esc(c)}" ${ui.dirClass === c ? 'selected' : ''}>${c === 'All' ? 'All Classes' : esc(c)}</option>`).join('')}</select>
          <input id="dir-skill" class="form-control" type="search" value="${esc(ui.dirSkill)}" placeholder="Filter skill (e.g. Arduino)...">
        </div>
      </div>

      <div class="grid-3 stagger-grid mb-4">
        ${filtered.length ? filtered.map((st) => `
          <article class="card tilt-3d">
            <div class="card-top">
              <div class="flex-row" style="gap:0.6rem;">
                <div class="avatar avatar-sm">${esc(initials(st.fullName))}</div>
                <div><div class="fw-700 text-sm">${esc(st.fullName)}</div><div class="text-xs text-muted">${esc(st.classYear)} • ${esc(st.department)}</div></div>
              </div>
              ${st.visibility === 'private' ? '<span class="badge badge-gray">Private</span>' : '<span class="badge badge-demo">Sample</span>'}
            </div>
            <p class="text-xs text-muted mb-2">${esc(st.intro || '')}</p>
            <div class="tag-list mb-3">${(st.skills || []).map((sk) => `<span class="tag">${esc(sk)}</span>`).join('')}</div>
            <div class="card-footer">
              <div class="flex-row" style="gap:0.25rem;">
                ${safeUrl(st.githubUrl) ? `<a href="${esc(safeUrl(st.githubUrl))}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-xs">GitHub</a>` : ''}
                ${isValidLinkedInUrl(st.linkedinUrl) ? `<a href="${esc(safeUrl(st.linkedinUrl))}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-xs">LinkedIn</a>` : ''}
              </div>
              ${st.id !== 'dir-self' ? `<button type="button" class="btn btn-primary btn-xs" data-dir-collab="${esc(st.id)}">Collaborate</button>` : '<span class="badge badge-sky">Your Profile</span>'}
            </div>
          </article>
        `).join('') : '<div class="empty-state" style="grid-column:1/-1;"><h3>No visible students match</h3></div>'}
      </div>

      <div class="card">
        <h3 style="font-size:1rem;margin-bottom:0.6rem;">Collaboration Requests & History (${reqs.length} Demo)</h3>
        ${reqs.length ? reqs.map((r) => `
          <div class="card card-flat mb-2" style="padding:0.7rem 0.85rem;flex-direction:row;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0.5rem;">
            <div><strong class="text-xs">${esc(r.toName)}</strong><div class="text-xs text-muted">${esc(r.note)} • ${esc(r.date)}</div></div>
            <div class="flex-row" style="gap:0.3rem;">
              <span class="badge ${statusBadgeClass(r.status)}">${esc(r.status)}</span>
              ${r.status === 'Pending' ? `<button type="button" class="btn btn-success btn-xs" data-cr-act="${esc(r.id)}|Accepted">Accept</button><button type="button" class="btn btn-danger-outline btn-xs" data-cr-act="${esc(r.id)}|Declined">Decline</button>` : ''}
            </div>
          </div>
        `).join('') : '<p class="text-xs text-muted">No collaboration requests yet.</p>'}
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     MODULE 4: STUDENT DEVELOPER LEADERBOARD
     ------------------------------------------------------------------------ */
  function renderDevLeaderboard() {
    const s = store.getState();
    const sum = window.CSHub.engine ? window.CSHub.engine.computePassportSummary() : { points: 0, regCount: 0, userProjectsCount: 0, challengeCount: 0, savedRes: 0, acceptedMentors: 0 };
    const mult = ui.lbScope === 'Monthly' ? 0.55 : 1;
    const rows = [
      { name: `${s.devProfile.fullName} (You • Live)`, dept: s.devProfile.department, category: 'All', score: Math.round((sum.points + sum.savedRes * 20) * mult), badge: 'Live Local Score' },
      ...(s.studentDirectory || []).filter((x) => x.visibility === 'public').map((st) => ({
        name: st.fullName,
        dept: st.department,
        category: st.projectsCount >= 2 ? 'Projects' : 'Workshops',
        score: Math.round((st.projectsCount * 120 + st.challengesCount * 150 + st.learningDone * 25 + st.achievementsCount * 60) * mult),
        badge: `${st.achievementsCount} Demo Achievements`
      }))
    ].filter((r) => (ui.lbDept === 'All' || r.dept === ui.lbDept) && (ui.lbCat === 'All' || r.category === ui.lbCat))
     .sort((a, b) => b.score - a.score);

    return `
      <div class="notice-banner notice-banner--amber mb-3">
        ${icon('award', 18)}
        <div><strong>Transparent Scoring (DEMO DATA):</strong> Projects × 120 + Challenges × 150 + Learning Resources × 25 + Achievements × 60 (Monthly view scales active period demo estimate). No live GitHub API data is fetched.</div>
      </div>
      <div class="flex-between mb-3" style="flex-wrap:wrap;gap:0.5rem;">
        <div class="segmented">${['Monthly', 'Semester', 'Department', 'Category'].map((sc) => `<button type="button" class="seg-btn ${ui.lbScope === sc ? 'is-active' : ''}" data-dlb-scope="${sc}">${sc}</button>`).join('')}</div>
        <div class="flex-row">
          <select id="dlb-dept" class="form-control filter-select">${['All', ...DEPTS].map((d) => `<option value="${esc(d)}" ${ui.lbDept === d ? 'selected' : ''}>${d === 'All' ? 'All Depts' : esc(d)}</option>`).join('')}</select>
          <select id="dlb-cat" class="form-control filter-select">${['All', 'Projects', 'Workshops'].map((c) => `<option value="${c}" ${ui.lbCat === c ? 'selected' : ''}>${c === 'All' ? 'All Categories' : c}</option>`).join('')}</select>
        </div>
      </div>
      <div class="table-wrap"><table class="data-table">
        <thead><tr><th>Rank</th><th>Student</th><th>Department</th><th>Badge</th><th>Score (${esc(ui.lbScope)})</th></tr></thead>
        <tbody>${rows.map((r, i) => `<tr><td class="mono fw-700">#${i + 1}</td><td class="fw-600">${esc(r.name)}</td><td>${esc(r.dept)}</td><td><span class="badge badge-sky">${esc(r.badge)}</span></td><td class="mono fw-700">${r.score}</td></tr>`).join('')}</tbody>
      </table></div>
    `;
  }

  /* ------------------------------------------------------------------------
     MODULE 5: CROSS-DEPARTMENT PROJECT TEAM FINDER
     ------------------------------------------------------------------------ */
  function renderTeams() {
    const s = store.getState();
    const teams = s.projectTeams || [];
    const q = ui.teamSearch.trim().toLowerCase();
    const students = (s.studentDirectory || []).filter((st) => st.visibility === 'public' && (ui.teamDept === 'All' || st.department === ui.teamDept) && (!q || `${st.fullName} ${(st.skills || []).join(' ')}`.toLowerCase().includes(q)));

    return `
      <div class="flex-between mb-3">
        <div><h3 style="font-size:1.1rem;">Cross-Department Project Teams</h3><p class="text-xs text-muted">Form interdisciplinary teams across Computer Science, Mathematics, and Electronics (DEMO DATA).</p></div>
        <button type="button" class="btn btn-primary btn-sm" id="btn-create-team">${icon('plus', 14)} Create Project Team</button>
      </div>
      <div class="grid-2 mb-4">
        ${teams.map((tm) => `
          <article class="card">
            <div class="card-top"><span class="badge badge-sky">${tm.members.length}/${tm.capacity} Members</span><span class="badge badge-demo">Progress: ${tm.progress}%</span></div>
            <h4 class="card-title">${esc(tm.name)}</h4>
            <p class="text-xs text-muted mb-2">${esc(tm.description)}</p>
            <div class="progress-track mb-2"><div class="progress-fill progress-fill--green" style="width:${tm.progress}%;"></div></div>
            <div class="tag-list mb-2">${(tm.requiredSkills || []).map((sk) => `<span class="tag">${esc(sk)}</span>`).join('')}</div>
            <div class="text-xs mb-2"><strong>Members:</strong> ${tm.members.map((m) => `${esc(m.name)} (${esc(m.dept)} — ${esc(m.role)})`).join(', ')}</div>
            ${(tm.joinRequests || []).length ? `<div class="mb-2">${tm.joinRequests.map((jr) => `<div class="flex-between text-xs mb-1"><span>Request: <strong>${esc(jr.name)}</strong> (${esc(jr.status)})</span>${jr.status === 'Pending' ? `<div class="flex-row" style="gap:0.25rem;"><button type="button" class="btn btn-success btn-xs" data-tm-req="${esc(tm.id)}|${esc(jr.id)}|Accepted">Accept</button><button type="button" class="btn btn-danger-outline btn-xs" data-tm-req="${esc(tm.id)}|${esc(jr.id)}|Rejected">Reject</button></div>` : ''}</div>`).join('')}</div>` : ''}
            <div class="card-footer">
              <button type="button" class="btn btn-outline btn-xs" data-tm-bump="${esc(tm.id)}">+10% Progress</button>
              <button type="button" class="btn btn-primary btn-xs" data-tm-join="${esc(tm.id)}" ${tm.members.length >= tm.capacity ? 'disabled' : ''}>Request to Join</button>
            </div>
          </article>
        `).join('')}
      </div>
      <div class="card">
        <h3 style="font-size:1rem;margin-bottom:0.5rem;">Find Teammates by Skill & Department</h3>
        <div class="flex-row mb-2"><input id="tm-search" class="form-control" style="max-width:260px;" value="${esc(ui.teamSearch)}" placeholder="Search skill (e.g. Arduino, SQL)"><select id="tm-dept" class="form-control filter-select">${['All', ...DEPTS].map((d) => `<option value="${esc(d)}" ${ui.teamDept === d ? 'selected' : ''}>${d === 'All' ? 'All Departments' : esc(d)}</option>`).join('')}</select></div>
        <div class="grid-3">${students.map((st) => `<div class="card card-flat" style="padding:0.75rem;"><strong class="text-xs">${esc(st.fullName)}</strong><span class="text-xs text-muted">${esc(st.department)} • ${esc(st.classYear)}</span><div class="tag-list mt-1">${(st.skills || []).map((sk) => `<span class="tag">${esc(sk)}</span>`).join('')}</div></div>`).join('')}</div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     MODULE 6: INTERNSHIP & PLACEMENT TRACKER
     ------------------------------------------------------------------------ */
  function renderTracker() {
    const s = store.getState();
    const list = s.internshipTracker || [];
    const chk = s.interviewChecklist || [];
    const readyPct = chk.length ? Math.round((chk.filter((c) => c.done).length / chk.length) * 100) : 0;
    const stages = ['Applied', 'Shortlisted', 'Interview', 'Selected', 'Rejected'];

    return `
      <div class="notice-banner notice-banner--amber mb-3">${icon('info', 17)}<div><strong>Demo Placeholder Tracker:</strong> Sample entries do not represent real company offers or deadlines. Track your own local demo applications below.</div></div>
      <div class="flex-between mb-3">
        <h3 style="font-size:1.1rem;">Internship & Placement Tracker (${list.length})</h3>
        <button type="button" class="btn btn-primary btn-sm" id="btn-add-intern">${icon('plus', 14)} Add Opportunity</button>
      </div>
      <div class="grid-2 mb-3">
        <div class="card">
          <h4 style="font-size:0.96rem;margin-bottom:0.4rem;">Interview Readiness Checklist (${readyPct}%)</h4>
          <div class="progress-track mb-2"><div class="progress-fill progress-fill--green" style="width:${readyPct}%;"></div></div>
          ${chk.map((c) => `<label class="checkbox-row mb-1"><input type="checkbox" data-int-chk="${esc(c.id)}" ${c.done ? 'checked' : ''}> <span class="text-xs">${esc(c.label)}</span></label>`).join('')}
        </div>
        <div class="card">
          <h4 style="font-size:0.96rem;margin-bottom:0.4rem;">Resume & Skill Readiness</h4>
          <p class="text-xs text-muted mb-2">Resume Ref: <strong>${esc(s.devProfile.resumeRef || 'Not added yet')}</strong></p>
          <p class="text-xs text-muted mb-2">Profile Completion: <strong>${computeProfileCompletion(s.devProfile)}%</strong></p>
          <button type="button" class="btn btn-outline btn-xs" data-net-tab="dev-profile">Update Developer Profile →</button>
        </div>
      </div>
      <div class="table-wrap"><table class="data-table">
        <thead><tr><th>Company (Demo)</th><th>Role</th><th>Skills</th><th>Deadline</th><th>Stage</th><th></th></tr></thead>
        <tbody>${list.map((it) => `<tr><td class="fw-600">${esc(it.company)}</td><td>${esc(it.role)}</td><td>${esc((it.skills || []).join(', '))}</td><td>${esc(it.deadline)}</td><td><select class="form-control" style="min-width:120px;padding:0.25rem;" data-int-stage="${esc(it.id)}">${stages.map((st) => `<option ${it.status === st ? 'selected' : ''}>${st}</option>`).join('')}</select></td><td><button type="button" class="btn btn-danger-outline btn-xs" data-int-del="${esc(it.id)}">Del</button></td></tr>`).join('')}</tbody>
      </table></div>
    `;
  }

  /* ------------------------------------------------------------------------
     MODULE 7: DIGITAL ACHIEVEMENT WALLET
     ------------------------------------------------------------------------ */
  function renderWallet() {
    const s = store.getState();
    const sum = window.CSHub.engine ? window.CSHub.engine.computePassportSummary() : { unlockedBadges: [] };
    const items = [];
    (s.demoCertificates || []).forEach((c) => items.push({ category: 'Certificates', title: c.title, meta: `${c.issuer} • ${c.id} (Demo)`, date: c.date }));
    (s.challengeSubmissions || []).forEach((c) => items.push({ category: 'Competitions', title: c.title, meta: c.isWinner ? 'Demo Winner' : 'Submitted Entry', date: c.date || 'Demo' }));
    s.projects.filter((p) => p.isUserCreated).forEach((p) => items.push({ category: 'Projects', title: p.title, meta: `${p.domain || 'CS'} • ${p.status}`, date: 'Demo Entry' }));
    (sum.unlockedBadges || []).filter((b) => b.unlocked).forEach((b) => items.push({ category: 'Badges', title: b.title, meta: b.desc, date: 'Unlocked (Demo)' }));
    (s.mentorshipRequests || []).filter((m) => m.status === 'Accepted').forEach((m) => items.push({ category: 'Mentorship', title: `Mentorship: ${m.to}`, meta: m.topic, date: m.date }));
    if ((s.savedResources || []).length) items.push({ category: 'Learning', title: `${s.savedResources.length} Saved Learning Resource(s)`, meta: 'Learning Hub milestone (demo)', date: 'Ongoing' });

    const cats = ['All', 'Certificates', 'Competitions', 'Projects', 'Badges', 'Mentorship', 'Learning'];
    const filtered = items.filter((it) => ui.walletCat === 'All' || it.category === ui.walletCat);

    return `
      <div class="notice-banner notice-banner--amber mb-3">${icon('badgeCheck', 18)}<div><strong>Demo Achievement Wallet:</strong> Illustrative summary only — not official college-authorized certificates.</div></div>
      <div class="flex-between mb-3" style="flex-wrap:wrap;gap:0.5rem;">
        <div class="pill-group">${cats.map((c) => `<button type="button" class="pill-btn ${ui.walletCat === c ? 'is-active' : ''}" data-wal-cat="${c}">${c}</button>`).join('')}</div>
        <div class="flex-row no-print"><button type="button" class="btn btn-outline btn-xs" id="wal-csv">${icon('download', 13)} Export CSV</button><button type="button" class="btn btn-primary btn-xs" id="wal-print">${icon('printer', 13)} Print Summary</button></div>
      </div>
      <div class="grid-3">${filtered.length ? filtered.map((it) => `<div class="card"><span class="badge badge-sky mb-1" style="align-self:flex-start;">${esc(it.category)}</span><div class="fw-700 text-sm">${esc(it.title)}</div><p class="text-xs text-muted mt-1">${esc(it.meta)}</p><span class="text-xs mono text-muted mt-2">${esc(it.date)}</span></div>`).join('') : '<div class="empty-state" style="grid-column:1/-1;"><p class="text-sm">No achievements in this category yet.</p></div>'}</div>
    `;
  }

  /* ------------------------------------------------------------------------
     MODULE 8: DEPARTMENT PERFORMANCE DASHBOARD
     ------------------------------------------------------------------------ */
  function renderDeptPerformance() {
    const s = store.getState();
    const metrics = DEPTS.map((dept) => {
      const ws = s.workshops.filter((w) => (w.domain || 'Computer Science') === dept);
      const enrolled = ws.reduce((sum, w) => sum + Number(w.enrolledDemo || 0), 0);
      const projs = s.projects.filter((p) => (p.domain || 'Computer Science') === dept).length;
      const chs = (s.challenges || []).filter((c) => (dept === 'Computer Science' ? !['Mathematics', 'Electronics'].includes(c.category) : c.category === dept)).length;
      const res = (s.learningResources || []).filter((r) => (r.domain || 'Computer Science') === dept).length;
      const students = (s.studentDirectory || []).filter((st) => st.department === dept).length;
      return { dept, workshops: ws.length, enrolled, projs, chs, res, students };
    });

    return `
      <div class="notice-banner mb-3">${icon('barChart', 18)}<div><strong>Honest Comparison:</strong> Derived strictly from current browser demo records. Note: mentorship records do not yet carry department tags, so mentorship activity is shown at ecosystem level (${(s.mentorshipRequests || []).length} total demo requests).</div></div>
      <div class="grid-2 mb-3">
        ${charts.barChart({ title: 'Workshop Enrollment by Dept', items: metrics.map((m) => ({ label: m.dept.slice(0, 4), value: m.enrolled })), color: '#2855C5' })}
        ${charts.barChart({ title: 'Projects & Sample Ideas by Dept', items: metrics.map((m) => ({ label: m.dept.slice(0, 4), value: m.projs })), color: '#25836A' })}
      </div>
      <div class="table-wrap"><table class="data-table">
        <thead><tr><th>Department</th><th>Workshops</th><th>Enrollment (Demo)</th><th>Projects/Ideas</th><th>Challenges</th><th>Resources</th><th>Dir. Students</th></tr></thead>
        <tbody>${metrics.map((m) => `<tr><td class="fw-600">${window.CSHub.visuals ? window.CSHub.visuals.domainBadgeHtml(m.dept) : esc(m.dept)}</td><td class="mono">${m.workshops}</td><td class="mono">${m.enrolled}</td><td class="mono">${m.projs}</td><td class="mono">${m.chs}</td><td class="mono">${m.res}</td><td class="mono">${m.students}</td></tr>`).join('')}</tbody>
      </table></div>
    `;
  }

  /* ------------------------------------------------------------------------
     MODULE 9: STUDENT ACTIVITY TIMELINE
     ------------------------------------------------------------------------ */
  function renderMyTimeline() {
    const s = store.getState();
    const events = [];
    (s.registrationsLog || []).forEach((r) => events.push({ type: 'Registration', year: '2026–27', title: r.workshopTitle, desc: `${r.status} • ${r.paymentStatus}`, date: r.date || 'Demo' }));
    (s.studentAttendanceHistory || []).forEach((a) => events.push({ type: 'Attendance', year: a.date && a.date.startsWith('2026-09') ? '2025–26' : '2026–27', title: `Checked in: ${a.title}`, desc: `${a.venue} • ${a.code}`, date: a.date || 'Demo' }));
    s.projects.filter((p) => p.isUserCreated).forEach((p) => events.push({ type: 'Project', year: '2026–27', title: p.title, desc: `${p.domain || 'CS'} • Status: ${p.status}`, date: 'Demo Entry' }));
    (s.challengeSubmissions || []).forEach((c) => events.push({ type: 'Challenge', year: '2026–27', title: c.title, desc: c.isWinner ? 'Demo Winner' : 'Submitted Entry', date: c.date || 'Demo' }));
    (s.mentorshipRequests || []).forEach((m) => events.push({ type: 'Mentorship', year: '2026–27', title: `Mentor: ${m.to}`, desc: `${m.topic} (${m.status})`, date: m.date || 'Demo' }));
    (s.demoCertificates || []).forEach((c) => events.push({ type: 'Certificate', year: '2026–27', title: c.title, desc: `${c.id} • ${c.issuer}`, date: c.date || 'Demo' }));

    const filtered = events.filter((e) => (ui.tlType === 'All' || e.type === ui.tlType) && (ui.tlYear === 'All' || e.year === ui.tlYear));
    return `
      <div class="flex-between mb-3" style="flex-wrap:wrap;gap:0.5rem;">
        <div class="pill-group">${['All', 'Registration', 'Attendance', 'Project', 'Challenge', 'Mentorship', 'Certificate'].map((t) => `<button type="button" class="pill-btn ${ui.tlType === t ? 'is-active' : ''}" data-mtl-type="${t}">${t}</button>`).join('')}</div>
        <select id="mtl-year" class="form-control filter-select">${['All', '2026–27', '2025–26'].map((y) => `<option value="${y}" ${ui.tlYear === y ? 'selected' : ''}>${y === 'All' ? 'All Years' : y}</option>`).join('')}</select>
      </div>
      <div class="activity-feed-line">
        ${filtered.length ? filtered.map((e) => `<article class="activity-feed-item"><div class="flex-between mb-1"><span class="badge badge-sky">${esc(e.type)}</span><span class="text-xs mono text-muted">${esc(e.date)}</span></div><h4 style="font-size:0.95rem;">${esc(e.title)}</h4><p class="text-xs text-muted mt-1">${esc(e.desc)}</p></article>`).join('') : '<div class="empty-state"><p class="text-sm">No personal activities recorded in this filter yet.</p></div>'}
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     MODULE 10: CAREER SKILL GAP ANALYZER (Transparent Rule-Based)
     ------------------------------------------------------------------------ */
  function renderSkillGap() {
    const s = store.getState();
    const goal = ui.gapGoal || s.devProfile.careerGoal || 'Full Stack Developer';
    const targetSkills = CAREER_ROADMAPS[goal] || CAREER_ROADMAPS['Full Stack Developer'];
    const mySkills = (s.devProfile.skills || []).map((x) => x.trim()).filter(Boolean);
    const have = targetSkills.filter((req) => mySkills.some((u) => u.toLowerCase().includes(req.toLowerCase()) || req.toLowerCase().includes(u.toLowerCase())));
    const missing = targetSkills.filter((req) => !have.includes(req));
    const pct = Math.round((have.length / Math.max(1, targetSkills.length)) * 100);

    const recWs = s.workshops.filter((w) => w.approvalStatus === 'Published' && missing.some((ms) => `${w.title} ${w.category} ${(w.skills || []).join(' ')}`.toLowerCase().includes(ms.toLowerCase()))).slice(0, 3);
    const recRes = s.learningResources.filter((r) => missing.some((ms) => `${r.title} ${r.category} ${r.desc}`.toLowerCase().includes(ms.toLowerCase()))).slice(0, 3);

    return `
      <div class="notice-banner mb-3">${icon('target', 18)}<div><strong>Transparent Rule-Based Skill Gap Analyzer:</strong> Compares your entered Developer Profile skills directly against a predefined static roadmap. No external AI API is used.</div></div>
      <div class="card mb-3">
        <div class="flex-between mb-3" style="flex-wrap:wrap;gap:0.75rem;">
          <div><label class="form-label" for="gap-goal">Target Career Goal</label><select id="gap-goal" class="form-control" style="min-width:220px;">${Object.keys(CAREER_ROADMAPS).map((g) => `<option ${goal === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></div>
          <div style="min-width:180px;">${charts.progressRing({ label: 'Roadmap Readiness', value: pct, max: 100, color: pct >= 70 ? '#25836A' : '#2855C5', size: 84 })}</div>
        </div>
        <div class="grid-2">
          <div class="card card-flat" style="padding:0.9rem;"><h4 style="font-size:0.92rem;color:var(--muted-green);" class="mb-2">Existing Skills (${have.length})</h4><div class="tag-list">${have.length ? have.map((sk) => `<span class="badge badge-green">${esc(sk)}</span>`).join('') : '<span class="text-xs text-muted">None matched yet — update your Developer Profile skills.</span>'}</div></div>
          <div class="card card-flat" style="padding:0.9rem;"><h4 style="font-size:0.92rem;color:var(--status-amber);" class="mb-2">Missing Skills (${missing.length})</h4><div class="tag-list">${missing.length ? missing.map((sk) => `<span class="badge badge-amber">${esc(sk)}</span>`).join('') : '<span class="badge badge-green">All roadmap skills covered!</span>'}</div></div>
        </div>
      </div>
      <div class="grid-2">
        <div class="card"><h4 style="font-size:0.96rem;margin-bottom:0.5rem;">Suggested Workshops (${recWs.length})</h4>${recWs.length ? recWs.map((w) => `<div class="flex-between mb-2"><span class="text-xs fw-600">${esc(w.title)}</span><button type="button" class="btn btn-outline btn-xs" data-open-workshop="${esc(w.id)}">View</button></div>`).join('') : '<p class="text-xs text-muted">No missing-skill workshop matches found.</p>'}</div>
        <div class="card"><h4 style="font-size:0.96rem;margin-bottom:0.5rem;">Recommended Resources (${recRes.length})</h4>${recRes.length ? recRes.map((r) => `<div class="flex-between mb-2"><span class="text-xs fw-600">${esc(r.title)}</span><button type="button" class="btn btn-outline btn-xs" data-open-resource="${esc(r.id)}">Open</button></div>`).join('') : '<p class="text-xs text-muted">Explore the Learning Hub for matching topics.</p>'}</div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     PUBLIC #network HUB PAGE
     ------------------------------------------------------------------------ */
  function renderNetworkHub() {
    const tabs = [
      ['directory', 'users', 'Directory'],
      ['teams', 'gitBranch', 'Project Teams'],
      ['dev-leaderboard', 'award', 'Dev Leaderboard'],
      ['skill-gap', 'target', 'Skill Gap'],
      ['wallet', 'badgeCheck', 'Achievement Wallet'],
      ['tracker', 'briefcase', 'Internships'],
      ['dev-profile', 'user', 'Developer Profile'],
      ['my-timeline', 'clock', 'My Timeline'],
      ['enrollment-analytics', 'barChart', 'Enrollment Analytics'],
      ['dept-performance', 'pieChart', 'Dept. Comparison']
    ];
    let bodyHtml = '';
    switch (ui.hubTab) {
      case 'enrollment-analytics': bodyHtml = renderEnrollmentAnalytics(); break;
      case 'dev-profile': bodyHtml = renderDevProfile(); break;
      case 'dev-leaderboard': bodyHtml = renderDevLeaderboard(); break;
      case 'teams': bodyHtml = renderTeams(); break;
      case 'tracker': bodyHtml = renderTracker(); break;
      case 'wallet': bodyHtml = renderWallet(); break;
      case 'dept-performance': bodyHtml = renderDeptPerformance(); break;
      case 'my-timeline': bodyHtml = renderMyTimeline(); break;
      case 'skill-gap': bodyHtml = renderSkillGap(); break;
      default: bodyHtml = renderDirectory();
    }
    return `
      <section class="page-hero-band">
        <div class="container page-hero-inner">
          <div>
            <span class="badge badge-sky mb-2">${icon('users', 12)} Student Analytics & Networking Ecosystem</span>
            <h1>Developer Network & Analytics Hub</h1>
            <p class="section-lead">Explore student profiles, interdisciplinary teams, career skill gaps, achievement wallet, and live local enrollment analytics across CS, Mathematics, and Electronics.</p>
          </div>
          <span class="badge badge-demo">Local Demo Data • GitHub Pages Ready</span>
        </div>
      </section>
      <section class="section-light">
        <div class="container">
          <div class="tabs-bar" role="tablist">
            ${tabs.map(([id, ic, lbl]) => `<button type="button" class="tab-btn ${ui.hubTab === id ? 'is-active' : ''}" data-net-tab="${id}">${icon(ic, 14)} ${lbl}</button>`).join('')}
          </div>
          ${bodyHtml}
        </div>
      </section>
    `;
  }

  /* ------------------------------------------------------------------------
     BINDINGS
     ------------------------------------------------------------------------ */
  function bind(root, rerender, opts) {
    root.querySelectorAll('[data-net-tab]').forEach((b) => b.addEventListener('click', () => {
      const next = b.dataset.netTab;
      if (opts && typeof opts.onSwitchTab === 'function') { opts.onSwitchTab(next); return; }
      ui.hubTab = next;
      rerender();
    }));

    // Module 1: Enrollment Analytics
    const eaSearch = root.querySelector('#ea-search');
    if (eaSearch) eaSearch.addEventListener('input', (e) => { ui.eaSearch = e.target.value; rerender(true, '#ea-search'); });
    [['#ea-dept', 'eaDept'], ['#ea-class', 'eaClass'], ['#ea-year', 'eaYear'], ['#ea-ws', 'eaWs'], ['#ea-sort', 'eaSort'], ['#ea-from', 'eaFrom'], ['#ea-to', 'eaTo']].forEach(([sel, key]) => {
      const el = root.querySelector(sel);
      if (el) el.addEventListener('change', (e) => { ui[key] = e.target.value; rerender(); });
    });
    const eaCsv = root.querySelector('#ea-export-csv');
    if (eaCsv) eaCsv.addEventListener('click', () => {
      const rows = computeEnrollmentRows();
      downloadCsv('enrollment-analytics-demo.csv', [['Title', 'Domain', 'Year', 'Enrolled', 'Capacity', 'Remaining', 'Utilization %', 'Status'], ...rows.map((r) => [r.title, r.dept, r.acYear, r.enrolled, r.capacity, r.remaining, r.utilPct, r.status])]);
    });
    const eaPrint = root.querySelector('#ea-print-btn');
    if (eaPrint) eaPrint.addEventListener('click', () => window.print());

    // Module 2: Developer Profile
    const dpForm = root.querySelector('#dev-profile-form');
    if (dpForm) {
      const photoEl = root.querySelector('#dp-photo');
      if (photoEl) {
        photoEl.addEventListener('change', (e) => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          if (file.size > 260000) return toast('Please choose an image ≤ 250KB for local demo storage.', 'warning');
          const reader = new FileReader();
          reader.onload = () => { store.getState().devProfile.photoDataUrl = String(reader.result || ''); store.save(); toast('Photo preview updated locally.', 'success'); rerender(); };
          reader.readAsDataURL(file);
        });
      }
      dpForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const s = store.getState();
        const dp = s.devProfile;
        const name = root.querySelector('#dp-name').value.trim();
        if (name.length < 2) return toast('Enter your full name.', 'warning');
        const li = root.querySelector('#dp-li-url').value.trim();
        if (li && !isValidLinkedInUrl(li)) return toast('Enter a valid https://linkedin.com/... URL.', 'warning');
        const checkUrl = (sel, lbl) => {
          const raw = root.querySelector(sel).value.trim();
          if (raw && !safeUrl(raw)) { toast(`Enter a valid https:// URL for ${lbl}.`, 'warning'); return null; }
          return raw ? safeUrl(raw) : '';
        };
        const gh = checkUrl('#dp-gh-url', 'GitHub'); if (gh === null) return;
        const pf = checkUrl('#dp-pf-url', 'Portfolio'); if (pf === null) return;
        const lc = checkUrl('#dp-lc-url', 'LeetCode'); if (lc === null) return;
        const hr = checkUrl('#dp-hr-url', 'HackerRank'); if (hr === null) return;
        const cc = checkUrl('#dp-cc-url', 'CodeChef'); if (cc === null) return;

        Object.assign(dp, {
          fullName: name, classYear: root.querySelector('#dp-class').value, department: root.querySelector('#dp-dept').value,
          visibility: root.querySelector('#dp-vis').value, careerGoal: root.querySelector('#dp-goal').value,
          githubUsername: root.querySelector('#dp-gh-user').value.trim(), githubUrl: gh, linkedinUrl: li ? safeUrl(li) : '',
          portfolioUrl: pf, leetcodeUrl: lc, hackerrankUrl: hr, codechefUrl: cc,
          skills: root.querySelector('#dp-skills').value.split(',').map((x) => x.trim()).filter(Boolean),
          resumeRef: root.querySelector('#dp-resume').value.trim(), intro: root.querySelector('#dp-intro').value.trim()
        });
        s.studentProfile.studentName = name;
        s.studentProfile.skills = dp.skills.slice();
        store.save();
        toast('Developer Profile saved locally!', 'success');
        rerender();
      });
    }
    const dpCopy = root.querySelector('#dp-copy-link');
    if (dpCopy) dpCopy.addEventListener('click', () => copyText(`${window.location.origin}${window.location.pathname}#network`, 'Profile demo link copied (local view only).'));

    // Module 3: Directory & Collaboration
    const dirSearch = root.querySelector('#dir-search');
    if (dirSearch) dirSearch.addEventListener('input', (e) => { ui.dirSearch = e.target.value; rerender(true, '#dir-search'); });
    const dirSkill = root.querySelector('#dir-skill');
    if (dirSkill) dirSkill.addEventListener('input', (e) => { ui.dirSkill = e.target.value; rerender(true, '#dir-skill'); });
    [['#dir-dept', 'dirDept'], ['#dir-class', 'dirClass']].forEach(([sel, k]) => { const el = root.querySelector(sel); if (el) el.addEventListener('change', (e) => { ui[k] = e.target.value; rerender(); }); });
    root.querySelectorAll('[data-dir-collab]').forEach((b) => b.addEventListener('click', () => {
      const s = store.getState();
      const target = s.studentDirectory.find((x) => x.id === b.dataset.dirCollab);
      if (!target) return;
      if (s.collabRequests.some((r) => r.toId === target.id && r.status === 'Pending')) return toast('Pending collaboration request already exists.', 'warning');
      s.collabRequests.unshift({ id: uid('cr'), from: s.devProfile.fullName, toId: target.id, toName: target.fullName, note: `Project collaboration inquiry (${s.devProfile.department})`, status: 'Pending', date: new Date().toLocaleDateString('en-IN') });
      store.addNotification('Collaboration Request Sent (Demo)', `Sent local collaboration request to ${target.fullName}.`, 'info');
      store.save(); toast(`Collaboration request sent to ${target.fullName}!`, 'success'); rerender();
    }));
    root.querySelectorAll('[data-cr-act]').forEach((b) => b.addEventListener('click', () => {
      const [id, status] = b.dataset.crAct.split('|');
      const r = store.getState().collabRequests.find((x) => x.id === id);
      if (r) { r.status = status; store.addNotification(`Collaboration ${status} (Demo)`, `Request for ${r.toName} updated to ${status}.`, 'info'); store.save(); toast(`Request marked ${status}.`, 'info'); rerender(); }
    }));

    // Module 4: Dev Leaderboard
    root.querySelectorAll('[data-dlb-scope]').forEach((b) => b.addEventListener('click', () => { ui.lbScope = b.dataset.dlbScope; rerender(); }));
    [['#dlb-dept', 'lbDept'], ['#dlb-cat', 'lbCat']].forEach(([sel, k]) => { const el = root.querySelector(sel); if (el) el.addEventListener('change', (e) => { ui[k] = e.target.value; rerender(); }); });

    // Module 5: Teams
    const tmSearch = root.querySelector('#tm-search');
    if (tmSearch) tmSearch.addEventListener('input', (e) => { ui.teamSearch = e.target.value; rerender(true, '#tm-search'); });
    const tmDept = root.querySelector('#tm-dept');
    if (tmDept) tmDept.addEventListener('change', (e) => { ui.teamDept = e.target.value; rerender(); });
    const addTeam = root.querySelector('#btn-create-team');
    if (addTeam) addTeam.addEventListener('click', () => {
      openModal({
        title: 'Create Interdisciplinary Project Team (Demo)', size: 'sm',
        bodyHtml: `<form id="nt-form" class="form-grid"><div class="form-group form-full"><label class="form-label" for="nt-name">Team / Project Name *</label><input id="nt-name" class="form-control" required></div><div class="form-group form-full"><label class="form-label" for="nt-desc">Description *</label><textarea id="nt-desc" class="form-control" required></textarea></div><div class="form-group"><label class="form-label" for="nt-sk">Required Skills</label><input id="nt-sk" class="form-control" placeholder="Python, Arduino, Math"></div><div class="form-group"><label class="form-label" for="nt-cap">Capacity</label><input id="nt-cap" type="number" min="2" max="8" value="4" class="form-control"></div><div class="form-full"><button type="submit" class="btn btn-primary btn-sm w-full">Create Team</button></div></form>`,
        onMount(body) {
          body.querySelector('#nt-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const s = store.getState();
            s.projectTeams.unshift({ id: uid('tm'), name: body.querySelector('#nt-name').value.trim(), description: body.querySelector('#nt-desc').value.trim(), requiredSkills: body.querySelector('#nt-sk').value.split(',').map((x) => x.trim()).filter(Boolean), capacity: Math.max(2, Number(body.querySelector('#nt-cap').value || 4)), progress: 10, members: [{ name: s.devProfile.fullName, dept: s.devProfile.department, role: 'Creator' }], joinRequests: [] });
            store.save(); toast('Project team created locally!', 'success'); closeModal(); rerender();
          });
        }
      });
    });
    root.querySelectorAll('[data-tm-join]').forEach((b) => b.addEventListener('click', () => {
      const s = store.getState();
      const tm = s.projectTeams.find((x) => x.id === b.dataset.tmJoin);
      if (!tm) return;
      if (tm.joinRequests.some((r) => r.name === s.devProfile.fullName && r.status === 'Pending')) return toast('Already requested to join.', 'warning');
      tm.joinRequests.push({ id: uid('jr'), name: s.devProfile.fullName, dept: s.devProfile.department, status: 'Pending' });
      store.save(); toast(`Join request logged for ${tm.name}.`, 'success'); rerender();
    }));
    root.querySelectorAll('[data-tm-req]').forEach((b) => b.addEventListener('click', () => {
      const [tid, jid, st] = b.dataset.tmReq.split('|');
      const tm = store.getState().projectTeams.find((x) => x.id === tid);
      const jr = tm && tm.joinRequests.find((x) => x.id === jid);
      if (!jr) return;
      jr.status = st;
      if (st === 'Accepted' && tm.members.length < tm.capacity) tm.members.push({ name: jr.name, dept: jr.dept || 'CS', role: 'Member' });
      store.save(); toast(`Join request ${st}.`, 'info'); rerender();
    }));
    root.querySelectorAll('[data-tm-bump]').forEach((b) => b.addEventListener('click', () => {
      const tm = store.getState().projectTeams.find((x) => x.id === b.dataset.tmBump);
      if (tm) { tm.progress = Math.min(100, tm.progress + 10); store.save(); rerender(); }
    }));

    // Module 6: Internship Tracker
    const addInt = root.querySelector('#btn-add-intern');
    if (addInt) addInt.addEventListener('click', () => {
      openModal({
        title: 'Add Opportunity Record (Demo)', size: 'sm',
        bodyHtml: `<form id="in-form" class="form-grid"><div class="form-group form-full"><label class="form-label" for="in-co">Company (Demo/Placeholder) *</label><input id="in-co" class="form-control" required></div><div class="form-group form-full"><label class="form-label" for="in-role">Role *</label><input id="in-role" class="form-control" required></div><div class="form-group"><label class="form-label" for="in-sk">Skills</label><input id="in-sk" class="form-control" placeholder="Python, SQL"></div><div class="form-group"><label class="form-label" for="in-dl">Deadline</label><input id="in-dl" class="form-control" value="TBA (Demo)"></div><div class="form-full"><button type="submit" class="btn btn-primary btn-sm w-full">Save Record</button></div></form>`,
        onMount(body) {
          body.querySelector('#in-form').addEventListener('submit', (e) => {
            e.preventDefault();
            store.getState().internshipTracker.unshift({ id: uid('int'), company: body.querySelector('#in-co').value.trim(), role: body.querySelector('#in-role').value.trim(), skills: body.querySelector('#in-sk').value.split(',').map((x) => x.trim()).filter(Boolean), deadline: body.querySelector('#in-dl').value.trim() || 'TBA', status: 'Applied', isDemo: true });
            store.save(); toast('Opportunity added locally (demo).', 'success'); closeModal(); rerender();
          });
        }
      });
    });
    root.querySelectorAll('[data-int-stage]').forEach((sel) => sel.addEventListener('change', (e) => {
      const it = store.getState().internshipTracker.find((x) => x.id === sel.dataset.intStage);
      if (it) { it.status = e.target.value; store.save(); toast(`Stage updated to ${it.status}.`, 'success'); }
    }));
    root.querySelectorAll('[data-int-del]').forEach((b) => b.addEventListener('click', () => {
      store.getState().internshipTracker = store.getState().internshipTracker.filter((x) => x.id !== b.dataset.intDel);
      store.save(); toast('Opportunity removed.', 'info'); rerender();
    }));
    root.querySelectorAll('[data-int-chk]').forEach((c) => c.addEventListener('change', (e) => {
      const item = store.getState().interviewChecklist.find((x) => x.id === c.dataset.intChk);
      if (item) { item.done = e.target.checked; store.save(); rerender(); }
    }));

    // Module 7: Wallet
    root.querySelectorAll('[data-wal-cat]').forEach((b) => b.addEventListener('click', () => { ui.walletCat = b.dataset.walCat; rerender(); }));
    const wCsv = root.querySelector('#wal-csv');
    if (wCsv) wCsv.addEventListener('click', () => downloadCsv('achievement-wallet-demo.csv', [['Title', 'Issuer', 'ID', 'Date'], ...(store.getState().demoCertificates || []).map((c) => [c.title, c.issuer, c.id, c.date])]));
    const wPrint = root.querySelector('#wal-print');
    if (wPrint) wPrint.addEventListener('click', () => window.print());

    // Module 9: Timeline
    root.querySelectorAll('[data-mtl-type]').forEach((b) => b.addEventListener('click', () => { ui.tlType = b.dataset.mtlType; rerender(); }));
    const mtlYear = root.querySelector('#mtl-year');
    if (mtlYear) mtlYear.addEventListener('change', (e) => { ui.tlYear = e.target.value; rerender(); });

    // Module 10: Skill Gap
    const gapGoal = root.querySelector('#gap-goal');
    if (gapGoal) gapGoal.addEventListener('change', (e) => { ui.gapGoal = e.target.value; rerender(); });
  }

  window.CSHub.network = {
    ui,
    CAREER_ROADMAPS,
    computeProfileCompletion,
    computeEnrollmentRows,
    renderNetworkHub,
    renderEnrollmentAnalytics,
    renderDevProfile,
    renderDirectory,
    renderDevLeaderboard,
    renderTeams,
    renderTracker,
    renderWallet,
    renderDeptPerformance,
    renderMyTimeline,
    renderSkillGap,
    bind
  };
})();
