/* ==========================================================================
   CS WORKSHOP HUB — INSTITUTIONAL MANAGEMENT, FACULTY SUPERVISION,
   MAPPING, WORKLOAD, APPROVAL CENTER, COMMUNICATION, RESEARCH & REPORTS
   Frontend-only (localStorage • DEMO DATA • zero backend / zero APIs).
   Reuses existing design system & preserves CS / Math / Electronics equality.
   ========================================================================== */

window.CSHub = window.CSHub || {};

(function () {
  'use strict';

  const { esc, safeUrl, isValidLinkedInUrl, initials, uid, statusBadgeClass, toast, openModal, closeModal } = window.CSHub.utils;
  const { icon } = window.CSHub.icons;
  const store = window.CSHub.store;
  const charts = window.CSHub.charts;

  const DEPTS = ['Computer Science', 'Mathematics', 'Electronics'];
  const CLASSES = ['FY BCS', 'SY BCS', 'TY BCS', 'FY BSc', 'SY BSc', 'TY BSc', 'MSc CS', 'MSc Elec', 'MCA'];
  const PROJECT_STAGES = [
    'Idea', 'Proposal Submitted', 'Faculty Review', 'HOD Review', 'Approved',
    'Development', 'Testing', 'Final Submission', 'Completed', 'Showcase'
  ];
  const APPROVAL_TYPES = [
    'Project Proposal', 'Workshop Proposal', 'Guest Invitation',
    'Supervision Change', 'Dept. Announcement', 'Final Project Submission'
  ];
  const APPROVAL_STATES = ['Draft', 'Submitted', 'Under Review', 'Approved', 'Rejected', 'Changes Requested'];

  const DEPT_FOCUS_TOPICS = {
    'Computer Science': 'Programming • AI/ML • Web Dev • Data Science • Cybersecurity',
    'Mathematics': 'Modelling • Statistics • Linear Algebra • Numerical Methods • Visualization',
    'Electronics': 'IoT • Digital Electronics • Microcontrollers • Sensors • Embedded Systems'
  };

  const INST_SECTIONS = [
    'command-overview', 'dept-overview', 'mapping', 'supervision', 'workload',
    'my-students', 'dedup-analytics', 'approval-center', 'comm-center',
    'research-hub', 'my-supervisor', 'inst-reports'
  ];

  const ui = {
    yearFilter: 'All',
    deptFilter: 'All',
    mapView: 'all', // all | unassigned | faculty | class | history
    mapSearch: '',
    mapDept: 'All',
    supDept: 'All',
    supStage: 'All',
    aprStatus: 'All',
    aprType: 'All',
    daDept: 'All',
    daClass: 'All',
    daFac: 'All',
    daWs: 'All',
    daStatus: 'All',
    activeThreadId: 'thr-1'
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

  function normDept(raw) {
    const txt = String(raw || '');
    if (txt.includes('Math')) return 'Mathematics';
    if (txt.includes('Elec')) return 'Electronics';
    return 'Computer Science';
  }

  function getFacultyPool() {
    const s = store.getState();
    const cs = (s.facultyProfiles || []).map((f) => ({
      id: f.id,
      name: f.name,
      designation: f.designation || 'Faculty / Staff',
      department: 'Computer Science',
      expertise: f.expertise || '',
      isPlaceholder: false
    }));
    const extra = (s.extraFacultySlots || []).map((f) => ({
      id: f.id,
      name: f.name,
      designation: f.designation || 'Editable Demo Slot',
      department: f.department || 'Mathematics',
      expertise: f.expertise || '',
      isPlaceholder: true
    }));
    return [...cs, ...extra];
  }

  function getFacultyById(id) {
    return getFacultyPool().find((f) => f.id === id) || null;
  }

  function getStudentById(id) {
    return (store.getState().studentRoster || []).find((st) => st.id === id) || null;
  }

  function getActiveHodDept() {
    const s = store.getState();
    return DEPTS.includes(s.session.hodDepartment) ? s.session.hodDepartment : 'Computer Science';
  }

  function getScopeRole(role) {
    return role || store.getState().session.role || 'student';
  }

  function computeFacultyWorkload(facId) {
    const s = store.getState();
    const w = s.workloadWeights || { students: 2, activeProjects: 4, workshops: 3, pendingReviews: 1, mentorship: 2 };
    const roster = s.studentRoster || [];
    const assignedStudents = roster.filter((st) => st.mentorFacultyId === facId || st.supervisorFacultyId === facId);
    const activeProjects = (s.supervisionProjects || []).filter((p) => p.supervisorFacultyId === facId && !['Completed', 'Showcase'].includes(p.stage));
    const completedProjects = (s.supervisionProjects || []).filter((p) => p.supervisorFacultyId === facId && ['Completed', 'Showcase'].includes(p.stage));
    const workshopsOrganized = (s.workshops || []).filter((ws) => ws.assignedFacultyId === facId);
    const guestCoordinated = (s.guestInvitations || []).filter((g) => g.coordinatorFacultyId === facId || (!g.coordinatorFacultyId && facId === 'fac-sitaram-kawade' && false));
    const logs = (s.facultyActivityLog || []).filter((l) => l.facultyId === facId);
    const mentorshipSessions = logs.filter((l) => /mentor/i.test(l.type)).length;
    const pendingReviews = (s.supervisionProjects || []).filter((p) => p.supervisorFacultyId === facId && ['Proposal Submitted', 'Faculty Review'].includes(p.stage)).length;
    const completedReviews = logs.filter((l) => /review/i.test(l.type)).length;

    const score =
      assignedStudents.length * Number(w.students || 0) +
      activeProjects.length * Number(w.activeProjects || 0) +
      workshopsOrganized.length * Number(w.workshops || 0) +
      pendingReviews * Number(w.pendingReviews || 0) +
      mentorshipSessions * Number(w.mentorship || 0);

    const loadBand = score >= 18 ? 'High Load' : (score >= 9 ? 'Moderate' : 'Balanced');
    const loadClass = score >= 18 ? 'badge-amber' : (score >= 9 ? 'badge-sky' : 'badge-green');

    return {
      assignedStudents: assignedStudents.length,
      activeProjects: activeProjects.length,
      completedProjects: completedProjects.length,
      workshopsOrganized: workshopsOrganized.length,
      guestCoordinated: guestCoordinated.length,
      mentorshipSessions,
      pendingReviews,
      completedReviews,
      feedbackNote: (s.feedback || []).length ? `${s.feedback.length} ecosystem demo feedback entry(s)` : 'No ratings yet',
      score,
      loadBand,
      loadClass,
      logs
    };
  }

  /* Centralized Assignment Engine with Conflict Warnings + History */
  function assignStudentToFaculty({ studentId, facultyId, projectId = '', assignedBy = 'HOD (Demo)', note = '' }) {
    const s = store.getState();
    const st = getStudentById(studentId);
    const fac = getFacultyById(facultyId);
    if (!st || !fac) return { ok: false, error: 'Select both a valid student and faculty member.' };

    const warnings = [];
    if (st.department !== fac.department) {
      warnings.push(`Cross-department mapping (${st.department} student → ${fac.department} faculty).`);
    }
    if (st.supervisorFacultyId === facultyId && (!projectId || st.projectId === projectId)) {
      warnings.push('Duplicate active mapping — student is already assigned to this supervisor.');
    }

    const prevId = st.supervisorFacultyId || '';
    st.mentorFacultyId = st.mentorFacultyId || facultyId;
    st.supervisorFacultyId = facultyId;
    if (projectId) {
      st.projectId = projectId;
      const proj = (s.supervisionProjects || []).find((p) => p.id === projectId);
      if (proj && !proj.memberIds.includes(studentId)) proj.memberIds.push(studentId);
    }
    st.supervisionStatus = 'Active';
    st.progressStatus = st.progressStatus === 'Needs Mentor' ? 'On Track' : st.progressStatus;

    const record = {
      id: uid('ASN'),
      studentId,
      facultyId,
      department: st.department,
      projectId,
      assignedDate: new Date().toISOString().slice(0, 10),
      assignedBy,
      status: 'Active',
      previousSupervisorId: prevId,
      note: note || (prevId ? 'Reassigned / updated (demo)' : 'Assigned mentor & supervisor (demo)')
    };
    s.facultyAssignments = s.facultyAssignments || [];
    s.facultyAssignments.forEach((a) => {
      if (a.studentId === studentId && a.status === 'Active') a.status = 'Transferred';
    });
    s.facultyAssignments.unshift(record);
    s.facultyActivityLog = s.facultyActivityLog || [];
    s.facultyActivityLog.unshift({
      id: uid('fa'),
      facultyId,
      date: record.assignedDate,
      type: 'Supervision Mapping',
      month: record.assignedDate.slice(0, 7),
      text: `${st.fullName} (${st.id}) assigned${projectId ? ` to ${projectId}` : ''}.`
    });
    store.addNotification('New Faculty Assignment (Demo)', `${st.fullName} mapped to ${fac.name}${warnings.length ? ` (${warnings[0]})` : ''}.`, 'info');
    store.save();
    return { ok: true, record, warnings };
  }

  /* Deduplicated Unique-Student Analytics */
  function computeInstitutionalAnalytics(filters = {}) {
    const s = store.getState();
    const roster = (s.studentRoster || []).filter((st) => {
      if (filters.dept && filters.dept !== 'All' && st.department !== filters.dept) return false;
      if (filters.classYear && filters.classYear !== 'All' && st.classYear !== filters.classYear) return false;
      if (filters.acYear && filters.acYear !== 'All' && st.academicYear !== filters.acYear) return false;
      if (filters.facId && filters.facId !== 'All' && st.supervisorFacultyId !== filters.facId && st.mentorFacultyId !== filters.facId) return false;
      if (filters.wsId && filters.wsId !== 'All' && !(st.enrolledWorkshops || []).includes(filters.wsId)) return false;
      return true;
    });

    const uniqueIds = new Set(roster.map((r) => r.id));
    const classCounts = {};
    const deptCounts = {};
    DEPTS.forEach((d) => { deptCounts[d] = 0; });
    roster.forEach((r) => {
      classCounts[r.classYear] = (classCounts[r.classYear] || 0) + 1;
      deptCounts[r.department] = (deptCounts[r.department] || 0) + 1;
    });

    const totalWorkshopSeatsUsed = roster.reduce((sum, r) => sum + (r.enrolledWorkshops || []).length, 0);
    const totalAttendance = roster.reduce((sum, r) => sum + Number(r.attendanceCount || 0), 0);
    const projPool = (s.supervisionProjects || []).filter((p) => !filters.dept || filters.dept === 'All' || p.department === filters.dept);
    const wsPool = (s.workshops || []).filter((w) => !filters.dept || filters.dept === 'All' || (w.domain || 'Computer Science') === filters.dept);

    const deptComparison = DEPTS.map((dept) => {
      const dStudents = (s.studentRoster || []).filter((st) => st.department === dept);
      const dProjects = (s.supervisionProjects || []).filter((p) => p.department === dept);
      const dWorkshops = (s.workshops || []).filter((w) => (w.domain || 'Computer Science') === dept);
      const dFaculty = getFacultyPool().filter((f) => f.department === dept);
      const dAch = dStudents.reduce((sum, st) => sum + Number(st.achievementsCount || 0), 0);
      const dEnr = dStudents.reduce((sum, st) => sum + (st.enrolledWorkshops || []).length, 0);
      return {
        dept,
        focus: DEPT_FOCUS_TOPICS[dept],
        students: dStudents.length,
        workshops: dWorkshops.length,
        participations: dEnr,
        projects: dProjects.length,
        completedProjects: dProjects.filter((p) => ['Completed', 'Showcase'].includes(p.stage)).length,
        faculty: dFaculty.length,
        achievements: dAch
      };
    });

    return {
      roster,
      uniqueStudents: uniqueIds.size,
      totalWorkshopSeatsUsed,
      totalAttendance,
      classCounts,
      deptCounts,
      activeProjects: projPool.filter((p) => !['Completed', 'Showcase'].includes(p.stage)).length,
      completedProjects: projPool.filter((p) => ['Completed', 'Showcase'].includes(p.stage)).length,
      pendingReviews: projPool.filter((p) => ['Proposal Submitted', 'Faculty Review', 'HOD Review'].includes(p.stage)).length,
      workshopsCount: wsPool.length,
      deptComparison
    };
  }

  function kpi(label, value, meta, ic) {
    return `
      <div class="kpi-card tilt-3d">
        <div class="kpi-top"><span class="kpi-label">${esc(label)}</span><span class="kpi-icon">${icon(ic, 16)}</span></div>
        <div class="kpi-value">${esc(value)}</div>
        <span class="kpi-meta">${esc(meta)}</span>
      </div>
    `;
  }

  function renderHodDeptSwitcher() {
    const active = getActiveHodDept();
    return `
      <div class="flex-row" style="gap:0.4rem;flex-wrap:wrap;">
        <label class="text-xs fw-600 text-muted" for="hod-dept-scope">Demo Dept. Scope:</label>
        <select id="hod-dept-scope" class="form-control filter-select" style="min-height:34px;padding:0.25rem 0.6rem;">
          ${DEPTS.map((d) => `<option value="${esc(d)}" ${active === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}
        </select>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     1. PRINCIPAL COMMAND CENTER (Institution-Wide Overview)
     ------------------------------------------------------------------------ */
  function renderPrincipalCommandOverview() {
    const s = store.getState();
    const D = window.CSHub.DATA;
    const stats = computeInstitutionalAnalytics({ dept: ui.deptFilter, acYear: ui.yearFilter });
    const facPool = getFacultyPool();
    const pendingApr = (s.institutionalApprovals || []).filter((a) => ['Submitted', 'Under Review', 'Changes Requested'].includes(a.status)).length;
    const totalAch = (s.studentRoster || []).reduce((sum, st) => sum + Number(st.achievementsCount || 0), 0);

    return `
      <div class="profile-header-card" style="border-top:4px solid var(--deep-navy);">
        <div class="flex-row" style="gap:1rem;">
          <div class="avatar avatar-lg avatar-navy">${esc(initials(D.leadership.principal.name))}</div>
          <div>
            <span class="badge badge-sky mb-1">Principal Command Center • INSTITUTIONAL DEMO DATA</span>
            <h2 style="font-size:1.35rem;">${esc(D.leadership.principal.name)}</h2>
            <p class="text-xs text-muted">${esc(D.meta.institution)} • Frontend-only browser demo (not synced across devices)</p>
          </div>
        </div>
        <div class="flex-row no-print" style="gap:0.4rem;flex-wrap:wrap;">
          <select id="pr-dept-filter" class="form-control filter-select" aria-label="Filter department">
            ${['All', ...DEPTS].map((d) => `<option value="${esc(d)}" ${ui.deptFilter === d ? 'selected' : ''}>${d === 'All' ? 'All Departments' : esc(d)}</option>`).join('')}
          </select>
          <select id="pr-year-filter" class="form-control filter-select" aria-label="Filter academic year">
            ${['All', '2026–27', '2025–26'].map((y) => `<option value="${y}" ${ui.yearFilter === y ? 'selected' : ''}>${y === 'All' ? 'All Years' : y}</option>`).join('')}
          </select>
          <button type="button" class="btn btn-outline btn-xs" id="pr-csv-btn">${icon('download', 13)} CSV</button>
          <button type="button" class="btn btn-primary btn-xs" id="pr-print-btn">${icon('printer', 13)} Print</button>
        </div>
      </div>

      <div class="kpi-grid">
        ${kpi('Unique Students (Demo)', stats.uniqueStudents, 'Deduplicated by Student ID', 'users')}
        ${kpi('Faculty & Slots', facPool.length, '4 named CS + 2 dept. demo slots', 'userCheck')}
        ${kpi('Active Projects', stats.activeProjects, `${stats.completedProjects} Completed • ${stats.pendingReviews} Pending`, 'rocket')}
        ${kpi('Workshop Entries', stats.totalWorkshopSeatsUsed, `${stats.workshopsCount} dept. workshops`, 'layers')}
        ${kpi('Guest Lectures', (s.guestInvitations || []).length, 'Demo invitations', 'award')}
        ${kpi('Innovation Challenges', (s.challenges || []).length, 'Arena statements', 'zap')}
        ${kpi('Student Achievements', totalAch, 'Cumulative demo count', 'badgeCheck')}
        ${kpi('Pending Approvals', pendingApr, 'Centralized workflow queue', 'checkCircle')}
      </div>

      <div class="grid-2 mb-3">
        ${charts.barChart({ title: 'Department-Wise Students (Unique)', subtitle: 'Derived from studentRoster', items: stats.deptComparison.map((d) => ({ label: d.dept.slice(0, 4), value: d.students })), color: '#2855C5' })}
        ${charts.barChart({ title: 'Projects by Department', subtitle: 'Active + Completed supervision records', items: stats.deptComparison.map((d) => ({ label: d.dept.slice(0, 4), value: d.projects })), color: '#25836A' })}
      </div>

      <div class="grid-2 mb-3">
        ${charts.horizontalBars({ title: 'Class-Wise Enrollment (Unique Students)', items: Object.entries(stats.classCounts).map(([k, v]) => ({ label: k, value: v })), unit: ' student(s)' })}
        ${charts.horizontalBars({ title: 'Faculty Supervision Load (Transparent Index)', items: facPool.map((f) => ({ label: f.name.replace(' (Demo)', ''), value: computeFacultyWorkload(f.id).score })), unit: ' pts' })}
      </div>

      <div class="card mb-3">
        <div class="flex-between mb-2">
          <h3 style="font-size:1.02rem;">Interdisciplinary Department Comparison (Common Metrics)</h3>
          <span class="badge badge-demo">CS • Mathematics • Electronics</span>
        </div>
        <div class="table-wrap"><table class="data-table">
          <thead><tr><th>Department</th><th>Focus Areas</th><th>Students</th><th>Workshops</th><th>Projects (Done)</th><th>Faculty</th><th>Achievements</th></tr></thead>
          <tbody>
            ${stats.deptComparison.map((d) => `
              <tr>
                <td class="fw-600">${window.CSHub.visuals ? window.CSHub.visuals.domainBadgeHtml(d.dept) : esc(d.dept)}</td>
                <td class="text-xs text-muted">${esc(d.focus)}</td>
                <td class="mono">${d.students}</td>
                <td class="mono">${d.workshops} (${d.participations} reg)</td>
                <td class="mono">${d.projects} (${d.completedProjects})</td>
                <td class="mono">${d.faculty}</td>
                <td class="mono">${d.achievements}</td>
              </tr>
            `).join('')}
          </tbody>
        </table></div>
      </div>

      <div class="flex-row no-print" style="flex-wrap:wrap;gap:0.45rem;">
        <button type="button" class="btn btn-soft btn-xs" data-inst-tab="mapping">Open Faculty–Student Mapping →</button>
        <button type="button" class="btn btn-soft btn-xs" data-inst-tab="supervision">Review Projects →</button>
        <button type="button" class="btn btn-soft btn-xs" data-inst-tab="approval-center">Approval Center →</button>
        <button type="button" class="btn btn-outline btn-xs" data-inst-tab="inst-reports">All Reports & Exports →</button>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     2. HOD DEPARTMENT MANAGEMENT OVERVIEW (Strictly Dept-Scoped Demo)
     ------------------------------------------------------------------------ */
  function renderHodDeptOverview() {
    const s = store.getState();
    const dept = getActiveHodDept();
    const stats = computeInstitutionalAnalytics({ dept });
    const deptFac = getFacultyPool().filter((f) => f.department === dept);
    const deptApr = (s.institutionalApprovals || []).filter((a) => a.department === dept && ['Submitted', 'Under Review', 'Changes Requested'].includes(a.status));
    const unassigned = stats.roster.filter((st) => !st.supervisorFacultyId);
    const deptReports = (s.facultyReports || []).filter((r) => r.department === dept);

    return `
      <div class="notice-banner notice-banner--amber mb-3">
        ${icon('shield', 18)}
        <div><strong>Scoped Department View (${esc(dept)} — Demo Only):</strong> Unrelated departments' confidential supervision notes and drafts are hidden. Note: client-side role/department switching is for demonstration only, not secure backend access control.</div>
      </div>

      <div class="profile-header-card" style="border-top:4px solid var(--royal-blue);">
        <div>
          <span class="badge badge-sky mb-1">HOD Department Dashboard • ${esc(dept)}</span>
          <h2>${dept === 'Computer Science' ? esc(window.CSHub.DATA.leadership.hod.name) : `${esc(dept)} HOD Slot (Demo)`}</h2>
          <p class="text-xs text-muted">${esc(DEPT_FOCUS_TOPICS[dept])}</p>
        </div>
        <div class="flex-row no-print" style="flex-wrap:wrap;gap:0.4rem;">
          ${renderHodDeptSwitcher()}
          <button type="button" class="btn btn-outline btn-xs" id="hod-csv-btn">${icon('download', 13)} Dept CSV</button>
          <button type="button" class="btn btn-primary btn-xs" id="hod-print-btn">${icon('printer', 13)} Print</button>
        </div>
      </div>

      <div class="kpi-grid">
        ${kpi('Dept. Students', stats.uniqueStudents, `${unassigned.length} unassigned`, 'users')}
        ${kpi('Dept. Faculty', deptFac.length, 'Editable demo profiles', 'userCheck')}
        ${kpi('Active / Done Projects', `${stats.activeProjects} / ${stats.completedProjects}`, `${stats.pendingReviews} awaiting review`, 'rocket')}
        ${kpi('Pending Approvals', deptApr.length, `${dept} scoped queue`, 'checkCircle')}
      </div>

      <div class="grid-2 mb-3">
        ${charts.barChart({ title: `${dept} — Class-Wise Count`, items: Object.entries(stats.classCounts).map(([k, v]) => ({ label: k, value: v })), color: '#2855C5' })}
        <div class="card">
          <h3 style="font-size:1rem;margin-bottom:0.5rem;">Faculty Allocation Summary (${esc(dept)})</h3>
          ${deptFac.map((f) => {
            const wl = computeFacultyWorkload(f.id);
            return `<div class="flex-between mb-2 text-xs"><div><strong>${esc(f.name)}</strong><div class="text-muted">${wl.assignedStudents} student(s) • ${wl.activeProjects} active project(s)</div></div><span class="badge ${wl.loadClass}">${esc(wl.loadBand)}</span></div>`;
          }).join('')}
        </div>
      </div>

      <div class="card mb-3">
        <h3 style="font-size:1rem;margin-bottom:0.5rem;">Faculty-Submitted Activity Reports (${deptReports.length})</h3>
        ${deptReports.length ? deptReports.map((r) => {
          const f = getFacultyById(r.facultyId);
          return `<div class="card card-flat mb-2" style="padding:0.7rem 0.85rem;flex-direction:row;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem;"><div><strong class="text-xs">${esc(f ? f.name : r.facultyId)} — ${esc(r.period)}</strong><div class="text-xs text-muted">${esc(r.summary)}</div></div><span class="badge ${statusBadgeClass(r.status)}">${esc(r.status)}</span></div>`;
        }).join('') : '<p class="text-xs text-muted">No faculty activity reports submitted for this department yet.</p>'}
      </div>

      <div class="flex-row no-print" style="flex-wrap:wrap;gap:0.4rem;">
        <button type="button" class="btn btn-primary btn-xs" data-inst-tab="mapping">Assign Students to Faculty</button>
        <button type="button" class="btn btn-soft btn-xs" data-inst-tab="supervision">Supervise Dept. Projects</button>
        <button type="button" class="btn btn-outline btn-xs" data-inst-tab="workload">Compare Workload</button>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     3. FACULTY–STUDENT MAPPING SYSTEM (Centralized + History + Conflicts)
     ------------------------------------------------------------------------ */
  function renderFacultyMapping(roleRaw) {
    const role = getScopeRole(roleRaw);
    const s = store.getState();
    const canAssign = ['hod', 'principal', 'admin'].includes(role);
    const hodDept = role === 'hod' ? getActiveHodDept() : 'All';
    const deptFilter = role === 'hod' ? hodDept : ui.mapDept;
    const facPool = getFacultyPool();
    const q = ui.mapSearch.trim().toLowerCase();

    const students = (s.studentRoster || []).filter((st) => {
      if (deptFilter !== 'All' && st.department !== deptFilter) return false;
      if (ui.mapView === 'unassigned' && st.supervisorFacultyId) return false;
      if (q && !`${st.id} ${st.fullName} ${st.classYear} ${st.department}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const history = (s.facultyAssignments || []).filter((a) => deptFilter === 'All' || a.department === deptFilter);
    const unassignedCount = (s.studentRoster || []).filter((st) => (deptFilter === 'All' || st.department === deptFilter) && !st.supervisorFacultyId).length;

    let bodyHtml = '';
    if (ui.mapView === 'history') {
      bodyHtml = `
        <div class="table-wrap"><table class="data-table">
          <thead><tr><th>ID</th><th>Student</th><th>Faculty</th><th>Prev. Supervisor</th><th>Project</th><th>Date</th><th>Status</th></tr></thead>
          <tbody>${history.map((a) => {
            const st = getStudentById(a.studentId);
            const fac = getFacultyById(a.facultyId);
            const prev = getFacultyById(a.previousSupervisorId);
            return `<tr><td class="mono">${esc(a.id)}</td><td class="fw-600">${esc(st ? st.fullName : a.studentId)}</td><td>${esc(fac ? fac.name : a.facultyId)}</td><td class="text-xs text-muted">${esc(prev ? prev.name : '—')}</td><td class="mono text-xs">${esc(a.projectId || '—')}</td><td class="mono text-xs">${esc(a.assignedDate)}</td><td><span class="badge ${a.status === 'Active' ? 'badge-green' : 'badge-gray'}">${esc(a.status)}</span></td></tr>`;
          }).join('')}</tbody>
        </table></div>
      `;
    } else if (ui.mapView === 'faculty') {
      const relevantFac = facPool.filter((f) => deptFilter === 'All' || f.department === deptFilter);
      bodyHtml = `<div class="grid-2">${relevantFac.map((f) => {
        const list = (s.studentRoster || []).filter((st) => st.supervisorFacultyId === f.id || st.mentorFacultyId === f.id);
        return `<div class="card"><div class="flex-between mb-2"><strong class="text-sm">${esc(f.name)}</strong><span class="badge badge-sky">${list.length} assigned</span></div><p class="text-xs text-muted mb-2">${esc(f.department)}</p>${list.length ? list.map((st) => `<div class="text-xs mb-1">• <strong>${esc(st.fullName)}</strong> (${esc(st.classYear)} • ${esc(st.id)})</div>`).join('') : '<p class="text-xs text-muted">No students assigned.</p>'}</div>`;
      }).join('')}</div>`;
    } else if (ui.mapView === 'class') {
      const grouped = {};
      students.forEach((st) => { (grouped[st.classYear] = grouped[st.classYear] || []).push(st); });
      bodyHtml = `<div class="grid-2">${Object.entries(grouped).map(([cls, list]) => `<div class="card"><h4 class="mb-2" style="font-size:0.98rem;">${esc(cls)} (${list.length})</h4>${list.map((st) => {
        const fac = getFacultyById(st.supervisorFacultyId);
        return `<div class="flex-between text-xs mb-1"><span>${esc(st.fullName)}</span><span class="badge ${fac ? 'badge-green' : 'badge-amber'}">${esc(fac ? fac.name : 'Unassigned')}</span></div>`;
      }).join('')}</div>`).join('') || '<div class="empty-state"><p class="text-sm">No matching classes.</p></div>'}</div>`;
    } else {
      bodyHtml = `
        <div class="table-wrap"><table class="data-table">
          <thead><tr><th>Student ID</th><th>Name & Class</th><th>Department</th><th>Mentor</th><th>Supervisor</th><th>Project & Role</th><th>Status</th><th></th></tr></thead>
          <tbody>${students.map((st) => {
            const men = getFacultyById(st.mentorFacultyId);
            const sup = getFacultyById(st.supervisorFacultyId);
            const proj = (s.supervisionProjects || []).find((p) => p.id === st.projectId);
            const crossDept = sup && sup.department !== st.department;
            return `
              <tr>
                <td class="mono">${esc(st.id)}</td>
                <td><div class="fw-600">${esc(st.fullName)}</div><div class="text-xs text-muted">${esc(st.classYear)} • ${esc(st.academicYear)}</div></td>
                <td>${esc(st.department)}</td>
                <td class="text-xs">${esc(men ? men.name : 'Unassigned')}</td>
                <td class="text-xs">${esc(sup ? sup.name : 'Unassigned')} ${crossDept ? '<span class="badge badge-amber" title="Cross-department assignment">Cross-Dept</span>' : ''}</td>
                <td class="text-xs">${esc(proj ? proj.title : '—')}<div class="text-muted">${esc(st.projectRole)}</div></td>
                <td><span class="badge ${st.supervisionStatus === 'Active' ? 'badge-green' : 'badge-amber'}">${esc(st.supervisionStatus)}</span></td>
                <td>${canAssign ? `<button type="button" class="btn btn-outline btn-xs" data-map-open="${esc(st.id)}">Assign / Edit</button>` : ''}</td>
              </tr>
            `;
          }).join('') || '<tr><td colspan="8" class="text-muted">No matching students.</td></tr>'}</tbody>
        </table></div>
      `;
    }

    return `
      <div class="flex-between mb-3" style="flex-wrap:wrap;gap:0.5rem;">
        <div><h3 style="font-size:1.1rem;">Faculty–Student Mapping System</h3><p class="text-xs text-muted">Individual & group supervision assignments, conflict warnings & transfer history (DEMO DATA).</p></div>
        <div class="flex-row no-print" style="flex-wrap:wrap;gap:0.35rem;">
          ${role === 'hod' ? renderHodDeptSwitcher() : ''}
          <button type="button" class="btn btn-outline btn-xs" id="map-csv-btn">${icon('download', 13)} Export CSV</button>
          ${canAssign ? `<button type="button" class="btn btn-primary btn-xs" id="map-group-btn">${icon('users', 13)} Group Assign</button>` : ''}
        </div>
      </div>

      <div class="kpi-grid mb-3">
        ${kpi('Mapped Students', students.filter((x) => x.supervisorFacultyId).length, 'Active supervision', 'userCheck')}
        ${kpi('Unassigned Queue', unassignedCount, 'Needs faculty mentor', 'alertTriangle')}
        ${kpi('Assignment Records', history.length, 'Includes transfers', 'gitBranch')}
      </div>

      <div class="flex-between mb-3" style="flex-wrap:wrap;gap:0.5rem;">
        <div class="pill-group">
          ${[['all', 'All Students'], ['unassigned', `Unassigned (${unassignedCount})`], ['faculty', 'By Faculty'], ['class', 'By Class'], ['history', 'History']].map(([k, l]) => `<button type="button" class="pill-btn ${ui.mapView === k ? 'is-active' : ''}" data-map-view="${k}">${l}</button>`).join('')}
        </div>
        <div class="flex-row">
          <input id="map-search" class="form-control" style="max-width:200px;" type="search" value="${esc(ui.mapSearch)}" placeholder="Search ID or name...">
          ${role !== 'hod' ? `<select id="map-dept" class="form-control filter-select">${['All', ...DEPTS].map((d) => `<option value="${esc(d)}" ${ui.mapDept === d ? 'selected' : ''}>${d === 'All' ? 'All Depts' : esc(d)}</option>`).join('')}</select>` : ''}
        </div>
      </div>
      ${bodyHtml}
    `;
  }

  /* ------------------------------------------------------------------------
     4. PROJECT SUPERVISION & 10-STAGE TRACKING
     ------------------------------------------------------------------------ */
  function renderProjectSupervision(roleRaw) {
    const role = getScopeRole(roleRaw);
    const s = store.getState();
    const activeFacId = s.session.facultyId;
    const hodDept = role === 'hod' ? getActiveHodDept() : 'All';

    const list = (s.supervisionProjects || []).filter((p) => {
      if (role === 'hod' && p.department !== hodDept) return false;
      if (role === 'faculty' && p.supervisorFacultyId !== activeFacId) return false;
      if (role === 'student' && !p.memberIds.includes('STU-CS-001')) return false;
      if (role !== 'hod' && ui.supDept !== 'All' && p.department !== ui.supDept) return false;
      if (ui.supStage !== 'All' && p.stage !== ui.supStage) return false;
      return true;
    });

    return `
      <div class="flex-between mb-3" style="flex-wrap:wrap;gap:0.5rem;">
        <div><h3 style="font-size:1.1rem;">Project Supervision & 10-Stage Workflow</h3><p class="text-xs text-muted">Idea → Proposal → Faculty Review → HOD Review → Approved → Development → Testing → Final Submission → Completed → Showcase.</p></div>
        <div class="flex-row no-print" style="flex-wrap:wrap;gap:0.35rem;">
          ${role === 'hod' ? renderHodDeptSwitcher() : ''}
          <button type="button" class="btn btn-primary btn-xs" id="sup-new-btn">${icon('plus', 13)} New Proposal</button>
        </div>
      </div>
      <div class="flex-row mb-3" style="flex-wrap:wrap;gap:0.45rem;">
        ${role !== 'hod' && role !== 'student' ? `<select id="sup-dept" class="form-control filter-select">${['All', ...DEPTS].map((d) => `<option value="${esc(d)}" ${ui.supDept === d ? 'selected' : ''}>${d === 'All' ? 'All Departments' : esc(d)}</option>`).join('')}</select>` : ''}
        <select id="sup-stage" class="form-control filter-select">${['All', ...PROJECT_STAGES].map((st) => `<option value="${esc(st)}" ${ui.supStage === st ? 'selected' : ''}>${st === 'All' ? 'All Stages' : esc(st)}</option>`).join('')}</select>
      </div>

      <div class="grid-2">
        ${list.length ? list.map((p) => {
          const sup = getFacultyById(p.supervisorFacultyId);
          const stageIdx = Math.max(0, PROJECT_STAGES.indexOf(p.stage));
          const members = (p.memberIds || []).map((id) => (getStudentById(id) || {}).fullName || id).join(', ');
          const doneMs = (p.milestones || []).filter((m) => m.done).length;
          return `
            <article class="card">
              <div class="card-top">
                ${window.CSHub.visuals ? window.CSHub.visuals.domainBadgeHtml(p.department) : `<span class="badge badge-sky">${esc(p.department)}</span>`}
                <span class="badge ${['Completed', 'Showcase', 'Approved'].includes(p.stage) ? 'badge-green' : 'badge-sky'}">${esc(p.stage)} (${stageIdx + 1}/10)</span>
              </div>
              <h4 class="card-title">${esc(p.title)}</h4>
              <p class="text-xs text-muted mb-2">${esc(p.description)}</p>
              <div class="text-xs mb-2"><strong>Supervisor:</strong> ${esc(sup ? sup.name : 'Unassigned')} • <strong>Class:</strong> ${esc(p.classYear)}<br><strong>Members:</strong> ${esc(members || 'None')} • <strong>Target:</strong> ${esc(p.targetDate || 'TBA')}</div>
              <div class="mb-2">
                <div class="flex-between text-xs mb-1"><span>Progress (${doneMs}/${(p.milestones || []).length} milestones)</span><strong class="mono">${p.progressPct}%</strong></div>
                <div class="progress-track"><div class="progress-fill progress-fill--green" style="width:${p.progressPct}%;"></div></div>
              </div>
              ${(p.tasks || []).length ? `<div class="text-xs text-muted mb-2"><strong>Open Tasks:</strong> ${p.tasks.filter((t) => t.status !== 'Done').length} / ${p.tasks.length}</div>` : ''}
              <div class="card-footer">
                <button type="button" class="btn btn-outline btn-xs" data-sup-open="${esc(p.id)}">Manage Stages & Tasks</button>
                <span class="text-xs mono text-muted">${esc(p.hodReview || 'In Progress')}</span>
              </div>
            </article>
          `;
        }).join('') : '<div class="empty-state" style="grid-column:1/-1;"><p class="text-sm">No supervised projects match this scope/filter.</p></div>'}
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     5. FACULTY WORKLOAD & PERFORMANCE (Transparent Configurable Criteria)
     ------------------------------------------------------------------------ */
  function renderFacultyWorkload(roleRaw) {
    const role = getScopeRole(roleRaw);
    const s = store.getState();
    const w = s.workloadWeights || { students: 2, activeProjects: 4, workshops: 3, pendingReviews: 1, mentorship: 2 };
    const hodDept = role === 'hod' ? getActiveHodDept() : 'All';
    const pool = getFacultyPool().filter((f) => hodDept === 'All' || f.department === hodDept);
    const rows = pool.map((f) => ({ fac: f, wl: computeFacultyWorkload(f.id) }));

    return `
      <div class="notice-banner mb-3">
        ${icon('info', 18)}
        <div><strong>Fair Transparent Criteria (Not Raw Student Count):</strong> Load Index = Students × ${w.students} + Active Projects × ${w.activeProjects} + Workshops × ${w.workshops} + Pending Reviews × ${w.pendingReviews} + Mentorship × ${w.mentorship}. Raw student count alone is never treated as faculty performance.</div>
      </div>

      ${['hod', 'principal', 'admin'].includes(role) ? `
        <div class="card mb-3">
          <div class="flex-between mb-2"><h3 style="font-size:0.98rem;">Configurable Workload Weights (Demo)</h3>${role === 'hod' ? renderHodDeptSwitcher() : ''}</div>
          <form id="wl-weights-form" class="flex-row" style="flex-wrap:wrap;gap:0.6rem;align-items:flex-end;">
            ${[['students', 'Student'], ['activeProjects', 'Active Proj.'], ['workshops', 'Workshop'], ['pendingReviews', 'Pending Rev.'], ['mentorship', 'Mentorship']].map(([k, lbl]) => `
              <div><label class="form-label text-xs" for="ww-${k}">${lbl}</label><input id="ww-${k}" type="number" min="0" max="10" value="${Number(w[k] || 0)}" class="form-control" style="width:84px;padding:0.3rem;"></div>
            `).join('')}
            <button type="submit" class="btn btn-primary btn-xs">Apply Weights</button>
          </form>
        </div>
      ` : ''}

      <div class="grid-2 mb-3">
        ${charts.horizontalBars({ title: 'Department Workload Distribution', items: rows.map((r) => ({ label: r.fac.name.replace(' (Demo)', ''), value: r.wl.score })), unit: ' idx' })}
        ${charts.barChart({ title: 'Active vs Completed Projects', items: rows.map((r) => ({ label: r.fac.name.split(' ')[0], value: r.wl.activeProjects + r.wl.completedProjects })), color: '#25836A' })}
      </div>

      <div class="table-wrap mb-3"><table class="data-table">
        <thead><tr><th>Faculty</th><th>Students</th><th>Projects (Act/Done)</th><th>Workshops</th><th>Mentorship</th><th>Reviews (Pend/Done)</th><th>Load Index</th><th>Band</th></tr></thead>
        <tbody>${rows.map(({ fac, wl }) => `
          <tr>
            <td class="fw-600">${esc(fac.name)}<div class="text-xs text-muted">${esc(fac.department)}</div></td>
            <td class="mono">${wl.assignedStudents}</td>
            <td class="mono">${wl.activeProjects} / ${wl.completedProjects}</td>
            <td class="mono">${wl.workshopsOrganized}</td>
            <td class="mono">${wl.mentorshipSessions}</td>
            <td class="mono">${wl.pendingReviews} / ${wl.completedReviews}</td>
            <td class="mono fw-700">${wl.score}</td>
            <td><span class="badge ${wl.loadClass}">${esc(wl.loadBand)}</span></td>
          </tr>
        `).join('')}</tbody>
      </table></div>

      <div class="flex-row no-print">
        <button type="button" class="btn btn-outline btn-xs" id="wl-csv-btn">${icon('download', 13)} Export Workload CSV</button>
        <button type="button" class="btn btn-primary btn-xs" id="wl-print-btn">${icon('printer', 13)} Print Summary</button>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     6. FACULTY WORKSPACE (My Students, Activity Notes, Mentorship, Reports)
     ------------------------------------------------------------------------ */
  function renderFacultyStudentsWorkspace() {
    const s = store.getState();
    const facId = s.session.facultyId;
    const fac = getFacultyById(facId) || getFacultyPool()[0];
    const myStudents = (s.studentRoster || []).filter((st) => st.mentorFacultyId === facId || st.supervisorFacultyId === facId);
    const myLogs = (s.facultyActivityLog || []).filter((l) => l.facultyId === facId);

    return `
      <div class="notice-banner mb-3">${icon('userCheck', 18)}<div><strong>Assigned Workspace (${esc(fac.name)}):</strong> You can view and update notes strictly for students assigned to you in this demo workspace.</div></div>
      <div class="grid-2 mb-3">
        ${myStudents.length ? myStudents.map((st) => {
          const proj = (s.supervisionProjects || []).find((p) => p.id === st.projectId);
          return `
            <article class="card">
              <div class="card-top"><span class="mono text-xs">${esc(st.id)}</span><span class="badge ${st.progressStatus === 'Review Needed' ? 'badge-amber' : 'badge-green'}">${esc(st.progressStatus)}</span></div>
              <h4 class="card-title">${esc(st.fullName)}</h4>
              <p class="text-xs text-muted mb-2">${esc(st.classYear)} • ${esc(st.department)} • Role: ${esc(st.projectRole)}<br>Project: <strong>${esc(proj ? proj.title : 'Not assigned')}</strong></p>
              <div class="tag-list mb-2">${(st.skills || []).map((sk) => `<span class="tag">${esc(sk)}</span>`).join('')}</div>
              <div class="card-footer">
                <div class="flex-row" style="gap:0.25rem;">
                  ${safeUrl(st.githubUrl) ? `<a href="${esc(safeUrl(st.githubUrl))}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-xs">GitHub</a>` : ''}
                  ${isValidLinkedInUrl(st.linkedinUrl) ? `<a href="${esc(safeUrl(st.linkedinUrl))}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-xs">LinkedIn</a>` : ''}
                </div>
                <span class="text-xs text-muted">${st.pendingTasks || 0} pending task(s)</span>
              </div>
            </article>
          `;
        }).join('') : '<div class="empty-state" style="grid-column:1/-1;"><p class="text-sm">No students are currently mapped to this faculty profile.</p></div>'}
      </div>

      <div class="grid-2 mb-3">
        <div class="card">
          <h4 class="mb-2" style="font-size:0.98rem;">Log Supervision Note / Mentorship Session</h4>
          <form id="fac-note-form" class="form-grid">
            <div class="form-group form-full"><select id="fn-type" class="form-control"><option>Supervision Note</option><option>Mentorship Session</option><option>Project Review</option><option>Workshop Prep</option></select></div>
            <div class="form-group form-full"><textarea id="fn-text" class="form-control" required placeholder="Record supervision note or session summary (demo)..."></textarea></div>
            <div class="form-full"><button type="submit" class="btn btn-primary btn-xs">Save Note Locally</button></div>
          </form>
        </div>
        <div class="card">
          <h4 class="mb-2" style="font-size:0.98rem;">Submit Monthly Activity Report to HOD</h4>
          <form id="fac-rep-form" class="form-grid">
            <div class="form-group form-full"><input id="frp-period" class="form-control" value="Jan 2027 (Demo)" required></div>
            <div class="form-group form-full"><textarea id="frp-sum" class="form-control" required placeholder="Key supervision, workshop & review highlights..."></textarea></div>
            <div class="form-full"><button type="submit" class="btn btn-soft btn-xs">Submit Report (Demo)</button></div>
          </form>
        </div>
      </div>

      <div class="card">
        <h4 class="mb-2" style="font-size:0.98rem;">Faculty Activity History (${myLogs.length})</h4>
        ${myLogs.length ? myLogs.map((l) => `<div class="flex-between text-xs mb-1"><span><span class="badge badge-sky">${esc(l.type)}</span> ${esc(l.text)}</span><span class="mono text-muted">${esc(l.date)}</span></div>`).join('') : '<p class="text-xs text-muted">No logs recorded yet.</p>'}
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     7. DEDUPLICATED ENROLLMENT ANALYTICS (Class + Faculty Breakdown)
     ------------------------------------------------------------------------ */
  function renderDedupAnalytics(roleRaw) {
    const role = getScopeRole(roleRaw);
    const s = store.getState();
    const dept = role === 'hod' ? getActiveHodDept() : ui.daDept;
    const stats = computeInstitutionalAnalytics({ dept, classYear: ui.daClass, facId: ui.daFac, wsId: ui.daWs });
    const facPool = getFacultyPool().filter((f) => dept === 'All' || f.department === dept);

    return `
      <div class="notice-banner mb-3">${icon('barChart', 18)}<div><strong>Zero Double-Counting:</strong> Calculated from <code>studentRoster</code> using unique Student IDs. A student attending 3 workshops counts as <strong>1 unique student</strong> and <strong>3 workshop participations</strong>.</div></div>
      <div class="filter-panel mb-3">
        <div class="form-grid-3" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr));">
          ${role !== 'hod' ? `<select id="da-dept" class="form-control">${['All', ...DEPTS].map((d) => `<option value="${esc(d)}" ${ui.daDept === d ? 'selected' : ''}>${d === 'All' ? 'All Depts' : esc(d)}</option>`).join('')}</select>` : `<div class="form-control" style="background:var(--cool-light-gray);">${esc(dept)} (HOD Scope)</div>`}
          <select id="da-class" class="form-control">${['All', ...CLASSES].map((c) => `<option value="${esc(c)}" ${ui.daClass === c ? 'selected' : ''}>${c === 'All' ? 'All Classes' : esc(c)}</option>`).join('')}</select>
          <select id="da-fac" class="form-control"><option value="All">All Faculty</option>${facPool.map((f) => `<option value="${esc(f.id)}" ${ui.daFac === f.id ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}</select>
          <select id="da-ws" class="form-control"><option value="All">All Workshops</option>${(s.workshops || []).map((w) => `<option value="${esc(w.id)}" ${ui.daWs === w.id ? 'selected' : ''}>${esc(w.title)}</option>`).join('')}</select>
        </div>
      </div>
      <div class="kpi-grid mb-3">
        ${kpi('Unique Students', stats.uniqueStudents, 'Deduplicated IDs', 'users')}
        ${kpi('Total Participations', stats.totalWorkshopSeatsUsed, 'Across selected workshops', 'layers')}
        ${kpi('Attendance Entries', stats.totalAttendance, 'Demo checked-in', 'checkCircle')}
      </div>
      <div class="grid-2 mb-3">
        ${charts.barChart({ title: 'FY / SY / TY / PG Breakdown', items: Object.entries(stats.classCounts).map(([k, v]) => ({ label: k, value: v })), color: '#2855C5' })}
        <div class="card">
          <h4 class="mb-2" style="font-size:0.96rem;">Participating Supervised Students</h4>
          ${stats.roster.length ? stats.roster.map((st) => {
            const sup = getFacultyById(st.supervisorFacultyId);
            return `<div class="flex-between text-xs mb-1"><span><strong>${esc(st.fullName)}</strong> (${esc(st.classYear)})</span><span class="text-muted">${esc(sup ? sup.name : 'Unassigned')} • ${(st.enrolledWorkshops || []).length} ws</span></div>`;
          }).join('') : '<p class="text-xs text-muted">No matching students.</p>'}
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     8. CENTRALIZED APPROVAL & WORKFLOW CENTER
     ------------------------------------------------------------------------ */
  function renderApprovalCenter(roleRaw) {
    const role = getScopeRole(roleRaw);
    const s = store.getState();
    const canDecide = ['principal', 'hod', 'admin', 'faculty'].includes(role);
    const hodDept = role === 'hod' ? getActiveHodDept() : 'All';
    const list = (s.institutionalApprovals || []).filter((a) => {
      if (role === 'hod' && a.department !== hodDept) return false;
      if (ui.aprStatus !== 'All' && a.status !== ui.aprStatus) return false;
      if (ui.aprType !== 'All' && a.type !== ui.aprType) return false;
      return true;
    });

    return `
      <div class="flex-between mb-3" style="flex-wrap:wrap;gap:0.5rem;">
        <div><h3 style="font-size:1.1rem;">Centralized Approval & Workflow Center</h3><p class="text-xs text-muted">Draft → Submitted → Under Review → Approved / Rejected / Changes Requested (DEMO).</p></div>
        <div class="flex-row no-print">
          ${role === 'hod' ? renderHodDeptSwitcher() : ''}
          <button type="button" class="btn btn-primary btn-xs" id="apr-new-btn">${icon('plus', 13)} New Request</button>
        </div>
      </div>
      <div class="flex-row mb-3" style="flex-wrap:wrap;gap:0.4rem;">
        <select id="apr-type" class="form-control filter-select">${['All', ...APPROVAL_TYPES].map((t) => `<option value="${esc(t)}" ${ui.aprType === t ? 'selected' : ''}>${t === 'All' ? 'All Request Types' : esc(t)}</option>`).join('')}</select>
        <select id="apr-status" class="form-control filter-select">${['All', ...APPROVAL_STATES].map((st) => `<option value="${esc(st)}" ${ui.aprStatus === st ? 'selected' : ''}>${st === 'All' ? 'All Statuses' : esc(st)}</option>`).join('')}</select>
      </div>
      <div style="display:flex;flex-direction:column;gap:0.75rem;">
        ${list.length ? list.map((a) => `
          <article class="card">
            <div class="flex-between mb-1" style="flex-wrap:wrap;gap:0.35rem;">
              <div class="flex-row" style="gap:0.35rem;"><span class="badge badge-sky">${esc(a.type)}</span><span class="badge badge-demo">${esc(a.department)}</span></div>
              <span class="badge ${['Approved'].includes(a.status) ? 'badge-green' : ['Rejected'].includes(a.status) ? 'badge-danger' : 'badge-amber'}">${esc(a.status)}</span>
            </div>
            <h4 class="card-title">${esc(a.title)}</h4>
            <p class="text-xs text-muted mb-2">Owner: <strong>${esc(a.owner)}</strong> • Reviewer: ${esc(a.reviewer)} • Filed: ${esc(a.submittedDate)}<br>${esc(a.comments || '')}</p>
            ${canDecide ? `
              <div class="flex-row" style="flex-wrap:wrap;gap:0.3rem;">
                ${['Under Review', 'Approved', 'Changes Requested', 'Rejected'].map((ns) => `<button type="button" class="btn ${ns === 'Approved' ? 'btn-success' : ns === 'Rejected' ? 'btn-danger-outline' : 'btn-outline'} btn-xs" data-apr-act="${esc(a.id)}|${ns}">${ns}</button>`).join('')}
              </div>
            ` : ''}
          </article>
        `).join('') : '<div class="empty-state"><p class="text-sm">No approval requests match.</p></div>'}
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     9. DEMO COMMUNICATION CENTER (No Email / SMS / WhatsApp Claim)
     ------------------------------------------------------------------------ */
  function renderCommunicationCenter(roleRaw) {
    const role = getScopeRole(roleRaw);
    const s = store.getState();
    const threads = (s.commThreads || []).filter((t) => role === 'faculty' ? t.facultyId === s.session.facultyId : (role === 'hod' ? t.department === getActiveHodDept() : true));
    const active = threads.find((t) => t.id === ui.activeThreadId) || threads[0] || null;

    return `
      <div class="notice-banner notice-banner--amber mb-3">${icon('info', 18)}<div><strong>In-App Demo Messaging Only:</strong> Messages persist inside this browser's <code>localStorage</code>. Zero real email, SMS, or WhatsApp messages are delivered.</div></div>
      <div class="grid-2" style="align-items:start;">
        <div class="card">
          <h4 class="mb-2" style="font-size:0.98rem;">Student–Faculty Threads (${threads.length})</h4>
          ${threads.map((t) => `<button type="button" class="card card-flat mb-2 w-full" style="text-align:left;padding:0.7rem;cursor:pointer;${active && active.id === t.id ? 'border-color:var(--royal-blue);' : ''}" data-thr-open="${esc(t.id)}"><strong class="text-xs">${esc(t.subject)}</strong><span class="text-xs text-muted">${esc(t.studentName)} ↔ ${esc(t.facultyName)}</span></button>`).join('') || '<p class="text-xs text-muted">No threads in this scope.</p>'}
        </div>
        <div class="card">
          ${active ? `
            <h4 class="mb-1" style="font-size:0.98rem;">${esc(active.subject)}</h4>
            <p class="text-xs text-muted mb-2">${esc(active.studentName)} ↔ ${esc(active.facultyName)}</p>
            <div style="display:flex;flex-direction:column;gap:0.5rem;max-height:260px;overflow-y:auto;margin-bottom:0.75rem;">
              ${(active.messages || []).map((m) => `<div class="card card-flat" style="padding:0.55rem 0.7rem;"><div class="flex-between text-xs"><strong>${esc(m.name)}</strong><span class="text-muted">${esc(m.date)}</span></div><p class="text-xs mt-1">${esc(m.text)}</p></div>`).join('')}
            </div>
            <form id="comm-reply-form" class="flex-row" style="gap:0.4rem;">
              <input id="comm-reply-input" class="form-control" style="flex:1;" placeholder="Write a demo reply..." required>
              <button type="submit" class="btn btn-primary btn-xs">Send</button>
            </form>
          ` : '<p class="text-xs text-muted">Select a conversation thread.</p>'}
        </div>
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     10. RESEARCH & PUBLICATION HUB (Drafts Only — No Fabricated Citations)
     ------------------------------------------------------------------------ */
  function renderResearchHub() {
    const s = store.getState();
    const list = s.researchHub || [];
    return `
      <div class="notice-banner mb-3">${icon('bookOpen', 18)}<div><strong>Research & Publication Workspace (Demo Drafts):</strong> Track student draft write-ups, methodology notes, and faculty advisor links. No external publications or citations are fabricated.</div></div>
      <div class="flex-between mb-3">
        <h3 style="font-size:1.08rem;">Draft Submissions & Templates (${list.length})</h3>
        <button type="button" class="btn btn-primary btn-xs" id="rch-new-btn">${icon('plus', 13)} Add Draft / Note</button>
      </div>
      <div class="grid-2">${list.map((r) => {
        const adv = getFacultyById(r.advisorFacultyId);
        return `<article class="card"><div class="card-top"><span class="badge badge-sky">${esc(r.type)}</span><span class="badge badge-demo">${esc(r.status)}</span></div><h4 class="card-title">${esc(r.title)}</h4><p class="text-xs text-muted mb-2">${esc(r.department)} • Author: ${esc(r.author)}<br>Advisor: ${esc(adv ? adv.name : 'TBA')} • ${esc(r.date)}</p><p class="text-xs text-muted">${esc(r.notes || '')}</p></article>`;
      }).join('')}</div>
    `;
  }

  /* ------------------------------------------------------------------------
     11. STUDENT — MY ASSIGNED FACULTY, SUPERVISOR & PROGRESS
     ------------------------------------------------------------------------ */
  function renderStudentSupervisionCard() {
    const s = store.getState();
    const me = getStudentById('STU-CS-001') || (s.studentRoster || [])[0];
    if (!me) return '<div class="empty-state"><p>No student mapping record found.</p></div>';
    const mentor = getFacultyById(me.mentorFacultyId);
    const sup = getFacultyById(me.supervisorFacultyId);
    const proj = (s.supervisionProjects || []).find((p) => p.id === me.projectId);

    return `
      <div class="notice-banner mb-3">${icon('graduationCap', 18)}<div><strong>My Academic Supervision & Progress (Demo):</strong> Shows your assigned mentor, project supervisor, and pending tasks. No official exam marks or grades are stored here.</div></div>
      <div class="grid-2 mb-3">
        <div class="card" style="border-top:4px solid var(--royal-blue);">
          <h3 style="font-size:1.05rem;margin-bottom:0.4rem;">Assigned Faculty Mentor & Supervisor</h3>
          <p class="text-xs mb-1"><strong>Student ID:</strong> <span class="mono">${esc(me.id)}</span> • ${esc(me.classYear)} (${esc(me.department)})</p>
          <p class="text-xs mb-1"><strong>Assigned Mentor:</strong> ${esc(mentor ? mentor.name : 'Pending HOD Assignment')}</p>
          <p class="text-xs mb-2"><strong>Project Supervisor:</strong> ${esc(sup ? sup.name : 'Pending HOD Assignment')}</p>
          <button type="button" class="btn btn-outline btn-xs" data-inst-tab="comm-center">Message Faculty (Demo) →</button>
        </div>
        <div class="card" style="border-top:4px solid var(--muted-green);">
          <h3 style="font-size:1.05rem;margin-bottom:0.4rem;">Current Supervised Project</h3>
          ${proj ? `
            <div class="fw-700 text-sm mb-1">${esc(proj.title)}</div>
            <div class="flex-between text-xs mb-1"><span>Stage: <strong>${esc(proj.stage)}</strong></span><span class="mono">${proj.progressPct}%</span></div>
            <div class="progress-track mb-2"><div class="progress-fill progress-fill--green" style="width:${proj.progressPct}%;"></div></div>
            <p class="text-xs text-muted mb-2">Target: ${esc(proj.targetDate)} • Open Tasks: ${(proj.tasks || []).filter((t) => t.status !== 'Done').length}</p>
            <button type="button" class="btn btn-soft btn-xs" data-inst-tab="supervision">Open Project Milestones →</button>
          ` : '<p class="text-xs text-muted">No active project assigned yet.</p>'}
        </div>
      </div>
      <div class="kpi-grid">
        ${kpi('Workshops Joined', (me.enrolledWorkshops || []).length, `${me.attendanceCount} demo attendance`, 'layers')}
        ${kpi('Learning Progress', me.learningDone || 0, 'Resources tracked', 'bookOpen')}
        ${kpi('Achievements', me.achievementsCount || 0, 'Demo count', 'award')}
        ${kpi('Pending Tasks', me.pendingTasks || 0, 'From active project', 'clock')}
      </div>
    `;
  }

  /* ------------------------------------------------------------------------
     12. ROLE-SPECIFIC REPORTS & CSV EXPORTS HUB
     ------------------------------------------------------------------------ */
  function renderReportsHub(roleRaw) {
    const role = getScopeRole(roleRaw);
    const reportsByRole = {
      principal: [
        ['inst-overview', 'Institution-Wide Report', 'Unique students, workshops, projects & achievements'],
        ['dept-compare', 'Department Comparison', 'CS vs Mathematics vs Electronics common metrics'],
        ['fac-activity', 'Faculty Activity & Load', 'Transparent configurable criteria summary'],
        ['ws-participation', 'Workshop Participation', 'Seat utilization & remaining capacity'],
        ['innovation-overview', 'Innovation Overview', 'Supervised projects & stage progression']
      ],
      hod: [
        ['dept-report', 'Department Summary Report', 'Scoped strictly to active HOD department'],
        ['fac-workload', 'Faculty Workload Report', 'Departmental transparent load comparison'],
        ['fac-allocation', 'Faculty–Student Allocation', 'Active mentor & supervisor mappings'],
        ['stu-participation', 'Student Participation', 'Unique-student deduplicated counts'],
        ['proj-supervision', 'Project Supervision Status', 'All departmental project stages']
      ],
      faculty: [
        ['my-students', 'Assigned Students Report', 'Class, project & progress status'],
        ['stu-progress', 'Student Progress Summary', 'Workshops, attendance & tasks (no grades)'],
        ['my-projects', 'Supervised Project Status', 'Milestones & completion percentages'],
        ['my-workshops', 'Workshop Activity Report', 'Assigned workshops & demo enrollment'],
        ['pending-reviews', 'Pending Reviews Queue', 'Proposals & submissions awaiting action']
      ]
    };
    const items = reportsByRole[role] || reportsByRole.principal;

    return `
      <div class="flex-between mb-3">
        <div><h3 style="font-size:1.1rem;">Reports & CSV Exports (${esc(role.toUpperCase())})</h3><p class="text-xs text-muted">Generated live from local browser demo state — printable layouts & downloadable CSV files.</p></div>
        <button type="button" class="btn btn-primary btn-xs no-print" id="rep-print-all">${icon('printer', 13)} Print View</button>
      </div>
      <div class="grid-2">${items.map(([id, title, desc]) => `
        <article class="card">
          <h4 class="card-title">${esc(title)}</h4>
          <p class="text-xs text-muted mb-3">${esc(desc)}</p>
          <button type="button" class="btn btn-outline btn-xs" style="align-self:flex-start;" data-export-inst-csv="${esc(id)}">${icon('download', 13)} Export CSV</button>
        </article>
      `).join('')}</div>
    `;
  }

  function exportNamedCsv(id, role) {
    const s = store.getState();
    const dept = role === 'hod' ? getActiveHodDept() : 'All';
    if (['dept-compare', 'inst-overview'].includes(id)) {
      const dc = computeInstitutionalAnalytics({}).deptComparison;
      return downloadCsv(`${id}-demo.csv`, [['Department', 'Students', 'Workshops', 'Participations', 'Projects', 'Completed', 'Faculty', 'Achievements'], ...dc.map((d) => [d.dept, d.students, d.workshops, d.participations, d.projects, d.completedProjects, d.faculty, d.achievements])]);
    }
    if (['fac-activity', 'fac-workload'].includes(id)) {
      const pool = getFacultyPool().filter((f) => dept === 'All' || f.department === dept);
      return downloadCsv(`${id}-demo.csv`, [['Faculty', 'Department', 'Students', 'Active Projects', 'Completed Projects', 'Workshops', 'Load Index', 'Band'], ...pool.map((f) => { const wl = computeFacultyWorkload(f.id); return [f.name, f.department, wl.assignedStudents, wl.activeProjects, wl.completedProjects, wl.workshopsOrganized, wl.score, wl.loadBand]; })]);
    }
    if (['fac-allocation', 'my-students', 'stu-progress', 'stu-participation', 'dept-report'].includes(id)) {
      const roster = (s.studentRoster || []).filter((st) => (role === 'faculty' ? (st.supervisorFacultyId === s.session.facultyId || st.mentorFacultyId === s.session.facultyId) : (dept === 'All' || st.department === dept)));
      return downloadCsv(`${id}-demo.csv`, [['Student ID', 'Name', 'Class', 'Department', 'Supervisor', 'Project', 'Workshops Count', 'Status'], ...roster.map((st) => [st.id, st.fullName, st.classYear, st.department, (getFacultyById(st.supervisorFacultyId) || {}).name || 'Unassigned', st.projectId || '', (st.enrolledWorkshops || []).length, st.progressStatus])]);
    }
    if (['ws-participation', 'my-workshops'].includes(id)) {
      const ws = (s.workshops || []).filter((w) => (role === 'faculty' ? w.assignedFacultyId === s.session.facultyId : true));
      return downloadCsv(`${id}-demo.csv`, [['Title', 'Domain', 'Mode', 'Enrolled Demo', 'Capacity', 'Approval'], ...ws.map((w) => [w.title, w.domain || 'CS', w.mode, w.enrolledDemo || 0, w.capacity || 0, w.approvalStatus])]);
    }
    const projs = (s.supervisionProjects || []).filter((p) => (role === 'faculty' ? p.supervisorFacultyId === s.session.facultyId : (dept === 'All' || p.department === dept)) && (id !== 'pending-reviews' || ['Proposal Submitted', 'Faculty Review', 'HOD Review'].includes(p.stage)));
    return downloadCsv(`${id}-demo.csv`, [['ID', 'Title', 'Department', 'Class', 'Supervisor', 'Stage', 'Progress %'], ...projs.map((p) => [p.id, p.title, p.department, p.classYear, (getFacultyById(p.supervisorFacultyId) || {}).name || 'Unassigned', p.stage, p.progressPct])]);
  }

  /* ------------------------------------------------------------------------
     MODAL EDITORS (Assignment, Group Assign, Supervision Project, Approval)
     ------------------------------------------------------------------------ */
  function openMappingModal(studentId, rerender) {
    const st = getStudentById(studentId);
    if (!st) return;
    const s = store.getState();
    const facPool = getFacultyPool();
    openModal({
      title: `Assign Faculty — ${st.fullName}`,
      subtitle: `${st.id} • ${st.classYear} • ${st.department} (Demo Mapping)`,
      size: 'sm',
      bodyHtml: `
        <form id="map-edit-form" class="form-grid">
          <div class="form-group form-full"><label class="form-label" for="me-fac">Supervisor / Mentor *</label><select id="me-fac" class="form-control">${facPool.map((f) => `<option value="${esc(f.id)}" ${st.supervisorFacultyId === f.id ? 'selected' : ''}>${esc(f.name)} (${esc(f.department)})</option>`).join('')}</select></div>
          <div class="form-group form-full"><label class="form-label" for="me-proj">Link Project (Optional)</label><select id="me-proj" class="form-control"><option value="">None</option>${(s.supervisionProjects || []).map((p) => `<option value="${esc(p.id)}" ${st.projectId === p.id ? 'selected' : ''}>${esc(p.title)}</option>`).join('')}</select></div>
          <div class="form-group form-full"><label class="form-label" for="me-note">Assignment Note</label><input id="me-note" class="form-control" placeholder="Reason / milestone note (demo)"></div>
          <div class="form-full"><button type="submit" class="btn btn-primary btn-sm w-full">Save Assignment</button></div>
        </form>
      `,
      onMount(body) {
        body.querySelector('#map-edit-form').addEventListener('submit', (e) => {
          e.preventDefault();
          const res = assignStudentToFaculty({
            studentId,
            facultyId: body.querySelector('#me-fac').value,
            projectId: body.querySelector('#me-proj').value,
            assignedBy: store.getState().session.role === 'principal' ? 'Dr. Arun Gaikwad (Demo)' : 'HOD (Demo)',
            note: body.querySelector('#me-note').value.trim()
          });
          if (!res.ok) return toast(res.error, 'warning');
          toast(res.warnings.length ? `Saved with warning: ${res.warnings[0]}` : 'Faculty assignment saved & logged!', res.warnings.length ? 'warning' : 'success');
          closeModal();
          rerender();
        });
      }
    });
  }

  function openProjectModal(projectId, rerender) {
    const s = store.getState();
    const p = (s.supervisionProjects || []).find((x) => x.id === projectId);
    if (!p) return;
    const role = getScopeRole();
    const canEditStage = ['principal', 'hod', 'admin', 'faculty'].includes(role);
    openModal({
      title: p.title,
      subtitle: `${p.department} • ${p.classYear} • Stage: ${p.stage} (Demo)`,
      size: 'md',
      bodyHtml: `
        <div class="mb-3"><p class="text-xs text-muted">${esc(p.description)}</p></div>
        ${canEditStage ? `
          <form id="sup-stage-form" class="form-grid mb-3">
            <div class="form-group"><label class="form-label" for="ss-stage">Update Stage</label><select id="ss-stage" class="form-control">${PROJECT_STAGES.map((st) => `<option ${p.stage === st ? 'selected' : ''}>${st}</option>`).join('')}</select></div>
            <div class="form-group"><label class="form-label" for="ss-sup">Supervisor</label><select id="ss-sup" class="form-control">${getFacultyPool().map((f) => `<option value="${esc(f.id)}" ${p.supervisorFacultyId === f.id ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}</select></div>
            <div class="form-group"><label class="form-label" for="ss-prog">Progress %</label><input id="ss-prog" type="number" min="0" max="100" value="${p.progressPct}" class="form-control"></div>
            <div class="form-group"><label class="form-label" for="ss-gh">GitHub Repo URL</label><input id="ss-gh" class="form-control" value="${esc(p.githubUrl || '')}" placeholder="https://github.com/..."></div>
            <div class="form-group form-full"><label class="form-label" for="ss-cmt">Review Comment</label><input id="ss-cmt" class="form-control" placeholder="Add faculty/HOD feedback..."></div>
            <div class="form-full"><button type="submit" class="btn btn-primary btn-xs">Save Stage & Comment</button></div>
          </form>
        ` : ''}
        <div class="card card-flat mb-3" style="padding:0.75rem;">
          <h4 style="font-size:0.88rem;margin-bottom:0.4rem;">Milestones (${(p.milestones || []).filter((m) => m.done).length}/${(p.milestones || []).length})</h4>
          ${(p.milestones || []).map((m) => `<label class="checkbox-row mb-1"><input type="checkbox" data-ms-chk="${esc(m.id)}" ${m.done ? 'checked' : ''}> <span class="text-xs">${esc(m.title)} (due ${esc(m.due)})</span></label>`).join('') || '<p class="text-xs text-muted">No milestones yet.</p>'}
        </div>
        <div class="card card-flat" style="padding:0.75rem;">
          <h4 style="font-size:0.88rem;margin-bottom:0.4rem;">Comments (${(p.facultyComments || []).length})</h4>
          ${(p.facultyComments || []).map((c) => `<div class="text-xs mb-1"><strong>${esc(c.author)}</strong> (${esc(c.date)}): ${esc(c.text)}</div>`).join('') || '<p class="text-xs text-muted">No comments yet.</p>'}
        </div>
      `,
      onMount(body) {
        body.querySelectorAll('[data-ms-chk]').forEach((cb) => cb.addEventListener('change', () => {
          const ms = p.milestones.find((m) => m.id === cb.dataset.msChk);
          if (ms) {
            ms.done = cb.checked;
            p.progressPct = Math.round((p.milestones.filter((m) => m.done).length / Math.max(1, p.milestones.length)) * 100);
            store.save();
          }
        }));
        const form = body.querySelector('#sup-stage-form');
        if (form) {
          form.addEventListener('submit', (e) => {
            e.preventDefault();
            const ghRaw = body.querySelector('#ss-gh').value.trim();
            if (ghRaw && !safeUrl(ghRaw)) return toast('Enter a valid https:// GitHub URL.', 'warning');
            p.stage = body.querySelector('#ss-stage').value;
            p.supervisorFacultyId = body.querySelector('#ss-sup').value;
            p.progressPct = Math.max(0, Math.min(100, Number(body.querySelector('#ss-prog').value || 0)));
            p.githubUrl = ghRaw ? safeUrl(ghRaw) : '';
            const cmt = body.querySelector('#ss-cmt').value.trim();
            if (cmt) p.facultyComments.unshift({ id: uid('fc'), author: `${role.toUpperCase()} (Demo)`, date: new Date().toISOString().slice(0, 10), text: cmt });
            p.history.unshift({ stage: p.stage, actor: role.toUpperCase(), date: new Date().toISOString().slice(0, 10), note: cmt || `Updated stage to ${p.stage}` });
            if (role === 'hod') p.hodReview = `${p.stage} reviewed (Demo)`;
            store.addNotification('Project Supervision Updated (Demo)', `"${p.title}" moved to ${p.stage}.`, 'approval');
            store.save();
            toast('Project updated locally!', 'success');
            closeModal();
            rerender();
          });
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     BINDINGS (Called ONLY when active section is in INST_SECTIONS)
     ------------------------------------------------------------------------ */
  function bind(root, rerender, opts) {
    const role = getScopeRole();
    root.querySelectorAll('[data-inst-tab]').forEach((b) => b.addEventListener('click', () => {
      if (opts && typeof opts.onSwitchTab === 'function') opts.onSwitchTab(b.dataset.instTab);
    }));

    const hodScope = root.querySelector('#hod-dept-scope');
    if (hodScope) hodScope.addEventListener('change', (e) => { store.getState().session.hodDepartment = e.target.value; store.save(); rerender(); });

    [['#pr-dept-filter', 'deptFilter'], ['#pr-year-filter', 'yearFilter'], ['#map-dept', 'mapDept'], ['#sup-dept', 'supDept'], ['#sup-stage', 'supStage'], ['#apr-type', 'aprType'], ['#apr-status', 'aprStatus'], ['#da-dept', 'daDept'], ['#da-class', 'daClass'], ['#da-fac', 'daFac'], ['#da-ws', 'daWs']].forEach(([sel, key]) => {
      const el = root.querySelector(sel);
      if (el) el.addEventListener('change', (e) => { ui[key] = e.target.value; rerender(); });
    });

    const mapSearch = root.querySelector('#map-search');
    if (mapSearch) mapSearch.addEventListener('input', (e) => { ui.mapSearch = e.target.value; rerender(true, '#map-search'); });
    root.querySelectorAll('[data-map-view]').forEach((b) => b.addEventListener('click', () => { ui.mapView = b.dataset.mapView; rerender(); }));
    root.querySelectorAll('[data-map-open]').forEach((b) => b.addEventListener('click', () => openMappingModal(b.dataset.mapOpen, rerender)));

    const mapGroup = root.querySelector('#map-group-btn');
    if (mapGroup) mapGroup.addEventListener('click', () => {
      const s = store.getState();
      openModal({
        title: 'Group Project Assignment (Demo)', size: 'sm',
        bodyHtml: `<form id="grp-asn-form" class="form-grid"><div class="form-group form-full"><label class="form-label" for="ga-fac">Faculty Supervisor *</label><select id="ga-fac" class="form-control">${getFacultyPool().map((f) => `<option value="${esc(f.id)}">${esc(f.name)} (${esc(f.department)})</option>`).join('')}</select></div><div class="form-group form-full"><label class="form-label" for="ga-proj">Project *</label><select id="ga-proj" class="form-control">${(s.supervisionProjects || []).map((p) => `<option value="${esc(p.id)}">${esc(p.title)}</option>`).join('')}</select></div><div class="form-group form-full"><label class="form-label">Select Students</label>${(s.studentRoster || []).map((st) => `<label class="checkbox-row"><input type="checkbox" name="ga-stu" value="${esc(st.id)}"> <span class="text-xs">${esc(st.fullName)} (${esc(st.department)})</span></label>`).join('')}</div><div class="form-full"><button type="submit" class="btn btn-primary btn-xs w-full">Assign Group</button></div></form>`,
        onMount(body) {
          body.querySelector('#grp-asn-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const checked = Array.from(body.querySelectorAll('input[name="ga-stu"]:checked')).map((c) => c.value);
            if (!checked.length) return toast('Select at least one student.', 'warning');
            const facId = body.querySelector('#ga-fac').value;
            const projId = body.querySelector('#ga-proj').value;
            checked.forEach((sid) => assignStudentToFaculty({ studentId: sid, facultyId: facId, projectId: projId, assignedBy: role.toUpperCase() + ' (Demo)', note: 'Group assignment (demo)' }));
            toast(`Assigned ${checked.length} student(s) to project group.`, 'success');
            closeModal();
            rerender();
          });
        }
      });
    });

    root.querySelectorAll('[data-sup-open]').forEach((b) => b.addEventListener('click', () => openProjectModal(b.dataset.supOpen, rerender)));
    const supNew = root.querySelector('#sup-new-btn');
    if (supNew) supNew.addEventListener('click', () => {
      openModal({
        title: 'New Project Proposal (Demo)', size: 'sm',
        bodyHtml: `<form id="np-form" class="form-grid"><div class="form-group form-full"><label class="form-label" for="np-title">Title *</label><input id="np-title" class="form-control" required></div><div class="form-group"><label class="form-label" for="np-dept">Department</label><select id="np-dept" class="form-control">${DEPTS.map((d) => `<option>${d}</option>`).join('')}</select></div><div class="form-group"><label class="form-label" for="np-cls">Class</label><select id="np-cls" class="form-control">${CLASSES.map((c) => `<option>${c}</option>`).join('')}</select></div><div class="form-group form-full"><label class="form-label" for="np-desc">Description *</label><textarea id="np-desc" class="form-control" required></textarea></div><div class="form-full"><button type="submit" class="btn btn-primary btn-xs w-full">Submit Proposal</button></div></form>`,
        onMount(body) {
          body.querySelector('#np-form').addEventListener('submit', (e) => {
            e.preventDefault();
            const s = store.getState();
            const np = {
              id: uid('sup'), title: body.querySelector('#np-title').value.trim(),
              description: body.querySelector('#np-desc').value.trim(),
              department: body.querySelector('#np-dept').value, classYear: body.querySelector('#np-cls').value,
              category: 'Interdisciplinary', memberIds: ['STU-CS-001'],
              supervisorFacultyId: role === 'faculty' ? s.session.facultyId : 'fac-sitaram-kawade',
              startDate: new Date().toISOString().slice(0, 10), targetDate: '2027-03-31',
              stage: 'Proposal Submitted', progressPct: 10, milestones: [], tasks: [],
              facultyComments: [], hodReview: 'Pending Review', finalOutcome: '', isDemo: true,
              history: [{ stage: 'Proposal Submitted', actor: role.toUpperCase(), date: new Date().toISOString().slice(0, 10), note: 'Created proposal (demo)' }]
            };
            s.supervisionProjects.unshift(np);
            s.institutionalApprovals.unshift({ id: uid('APR'), type: 'Project Proposal', title: np.title, department: np.department, owner: role.toUpperCase() + ' (Demo)', reviewer: 'Faculty / HOD (Demo)', submittedDate: np.startDate, status: 'Submitted', comments: 'New proposal submitted.', history: [{ status: 'Submitted', actor: role.toUpperCase(), date: np.startDate, note: 'Filed (demo)' }] });
            store.addNotification('New Project Proposal (Demo)', `"${np.title}" entered approval queue.`, 'approval');
            store.save();
            toast('Proposal submitted to Supervision & Approval Center!', 'success');
            closeModal();
            rerender();
          });
        }
      });
    });

    const wwForm = root.querySelector('#wl-weights-form');
    if (wwForm) wwForm.addEventListener('submit', (e) => {
      e.preventDefault();
      store.getState().workloadWeights = {
        students: Number(root.querySelector('#ww-students').value || 0),
        activeProjects: Number(root.querySelector('#ww-activeProjects').value || 0),
        workshops: Number(root.querySelector('#ww-workshops').value || 0),
        pendingReviews: Number(root.querySelector('#ww-pendingReviews').value || 0),
        mentorship: Number(root.querySelector('#ww-mentorship').value || 0)
      };
      store.save(); toast('Workload criteria weights updated!', 'success'); rerender();
    });

    const facNote = root.querySelector('#fac-note-form');
    if (facNote) facNote.addEventListener('submit', (e) => {
      e.preventDefault();
      const s = store.getState();
      const dt = new Date().toISOString().slice(0, 10);
      s.facultyActivityLog.unshift({ id: uid('fa'), facultyId: s.session.facultyId, date: dt, month: dt.slice(0, 7), type: root.querySelector('#fn-type').value, text: root.querySelector('#fn-text').value.trim() });
      store.save(); toast('Supervision note saved locally.', 'success'); rerender();
    });

    const facRep = root.querySelector('#fac-rep-form');
    if (facRep) facRep.addEventListener('submit', (e) => {
      e.preventDefault();
      const s = store.getState();
      s.facultyReports.unshift({ id: uid('frp'), facultyId: s.session.facultyId, department: 'Computer Science', period: root.querySelector('#frp-period').value.trim(), summary: root.querySelector('#frp-sum').value.trim(), status: 'Submitted', submittedDate: new Date().toISOString().slice(0, 10) });
      store.addNotification('Faculty Report Submitted (Demo)', `Monthly activity report submitted for HOD review.`, 'approval');
      store.save(); toast('Activity report submitted to HOD view!', 'success'); rerender();
    });

    root.querySelectorAll('[data-apr-act]').forEach((b) => b.addEventListener('click', () => {
      const [id, status] = b.dataset.aprAct.split('|');
      const a = (store.getState().institutionalApprovals || []).find((x) => x.id === id);
      if (!a) return;
      a.status = status;
      a.history.unshift({ status, actor: role.toUpperCase() + ' (Demo)', date: new Date().toISOString().slice(0, 10), note: `Marked ${status}` });
      store.addNotification(`Approval ${status} (Demo)`, `"${a.title}" updated to ${status}.`, 'approval');
      store.save(); toast(`Request marked ${status}.`, 'success'); rerender();
    }));

    const aprNew = root.querySelector('#apr-new-btn');
    if (aprNew) aprNew.addEventListener('click', () => {
      openModal({
        title: 'Create Approval Request (Demo)', size: 'sm',
        bodyHtml: `<form id="apr-create-form" class="form-grid"><div class="form-group form-full"><label class="form-label" for="ac-title">Title *</label><input id="ac-title" class="form-control" required></div><div class="form-group"><label class="form-label" for="ac-type">Type</label><select id="ac-type" class="form-control">${APPROVAL_TYPES.map((t) => `<option>${t}</option>`).join('')}</select></div><div class="form-group"><label class="form-label" for="ac-dept">Department</label><select id="ac-dept" class="form-control">${DEPTS.map((d) => `<option>${d}</option>`).join('')}</select></div><div class="form-group form-full"><label class="form-label" for="ac-cmt">Summary</label><textarea id="ac-cmt" class="form-control"></textarea></div><div class="form-full"><button type="submit" class="btn btn-primary btn-xs w-full">Submit Request</button></div></form>`,
        onMount(body) {
          body.querySelector('#apr-create-form').addEventListener('submit', (e) => {
            e.preventDefault();
            store.getState().institutionalApprovals.unshift({ id: uid('APR'), type: body.querySelector('#ac-type').value, title: body.querySelector('#ac-title').value.trim(), department: body.querySelector('#ac-dept').value, owner: role.toUpperCase() + ' (Demo)', reviewer: 'HOD / Principal (Demo)', submittedDate: new Date().toISOString().slice(0, 10), status: 'Submitted', comments: body.querySelector('#ac-cmt').value.trim(), history: [{ status: 'Submitted', actor: role.toUpperCase(), date: new Date().toISOString().slice(0, 10), note: 'Filed (demo)' }] });
            store.save(); toast('Approval request submitted!', 'success'); closeModal(); rerender();
          });
        }
      });
    });

    root.querySelectorAll('[data-thr-open]').forEach((b) => b.addEventListener('click', () => { ui.activeThreadId = b.dataset.thrOpen; rerender(); }));
    const commReply = root.querySelector('#comm-reply-form');
    if (commReply) commReply.addEventListener('submit', (e) => {
      e.preventDefault();
      const s = store.getState();
      const thr = (s.commThreads || []).find((t) => t.id === ui.activeThreadId) || s.commThreads[0];
      if (!thr) return;
      const txt = root.querySelector('#comm-reply-input').value.trim();
      if (!txt) return;
      thr.messages.push({ sender: role === 'student' ? 'Student' : 'Faculty', name: role.toUpperCase() + ' (Demo)', date: new Date().toISOString().slice(0, 10), text: txt });
      store.addNotification('New Demo Message', `${role.toUpperCase()} replied on "${thr.subject}".`, 'info');
      store.save(); rerender();
    });

    const rchNew = root.querySelector('#rch-new-btn');
    if (rchNew) rchNew.addEventListener('click', () => {
      openModal({
        title: 'Add Research Draft / Note (Demo)', size: 'sm',
        bodyHtml: `<form id="rch-form" class="form-grid"><div class="form-group form-full"><label class="form-label" for="rc-title">Title *</label><input id="rc-title" class="form-control" required></div><div class="form-group"><label class="form-label" for="rc-dept">Department</label><select id="rc-dept" class="form-control">${DEPTS.map((d) => `<option>${d}</option>`).join('')}</select></div><div class="form-group"><label class="form-label" for="rc-type">Type</label><select id="rc-type" class="form-control"><option>Student Draft</option><option>Research Proposal</option><option>Methodology Note</option></select></div><div class="form-group form-full"><label class="form-label" for="rc-notes">Abstract / Notes</label><textarea id="rc-notes" class="form-control"></textarea></div><div class="form-full"><button type="submit" class="btn btn-primary btn-xs w-full">Save Draft</button></div></form>`,
        onMount(body) {
          body.querySelector('#rch-form').addEventListener('submit', (e) => {
            e.preventDefault();
            store.getState().researchHub.unshift({ id: uid('rch'), title: body.querySelector('#rc-title').value.trim(), department: body.querySelector('#rc-dept').value, author: role.toUpperCase() + ' (Demo)', advisorFacultyId: 'fac-sitaram-kawade', type: body.querySelector('#rc-type').value, status: 'Draft', date: new Date().toISOString().slice(0, 10), notes: body.querySelector('#rc-notes').value.trim() });
            store.save(); toast('Research draft saved locally.', 'success'); closeModal(); rerender();
          });
        }
      });
    });

    const csvMap = [['#pr-csv-btn', 'inst-overview'], ['#hod-csv-btn', 'dept-report'], ['#map-csv-btn', 'fac-allocation'], ['#wl-csv-btn', 'fac-workload']];
    csvMap.forEach(([sel, id]) => { const el = root.querySelector(sel); if (el) el.addEventListener('click', () => exportNamedCsv(id, role)); });
    root.querySelectorAll('[data-export-inst-csv]').forEach((b) => b.addEventListener('click', () => exportNamedCsv(b.dataset.exportInstCsv, role)));
    ['#pr-print-btn', '#hod-print-btn', '#wl-print-btn', '#rep-print-all'].forEach((sel) => { const el = root.querySelector(sel); if (el) el.addEventListener('click', () => window.print()); });
  }

  window.CSHub.institutional = {
    ui,
    INST_SECTIONS,
    PROJECT_STAGES,
    APPROVAL_TYPES,
    APPROVAL_STATES,
    getFacultyPool,
    computeFacultyWorkload,
    assignStudentToFaculty,
    computeInstitutionalAnalytics,
    renderPrincipalCommandOverview,
    renderHodDeptOverview,
    renderFacultyMapping,
    renderProjectSupervision,
    renderFacultyWorkload,
    renderFacultyStudentsWorkspace,
    renderDedupAnalytics,
    renderApprovalCenter,
    renderCommunicationCenter,
    renderResearchHub,
    renderStudentSupervisionCard,
    renderReportsHub,
    bind
  };
})();
