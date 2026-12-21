/* ==========================================================================
   CS WORKSHOP HUB — LOCAL STORAGE STATE STORE
   Stores ONLY demo preferences, saved items, demo submissions, role session,
   and local notifications. NEVER stores real passwords or payment details.
   ========================================================================== */

window.CSHub = window.CSHub || {};

(function () {
  'use strict';

  const STORAGE_KEY = 'cs_workshop_hub_demo_state_v1';

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function createInitialState() {
    const D = window.CSHub.DATA;
    return {
      version: 1,
      session: {
        role: null, // null | principal | hod | faculty | student | guest | alumni | admin
        facultyId: 'fac-sitaram-kawade',
        hodDepartment: 'Computer Science', // Demo scoping switcher (frontend-only, not secure auth)
        displayName: '',
        rememberedRole: null // role id only, never password!
      },
      savedWorkshops: ['ws-ai-prompt'],
      savedProjects: ['proj-agri-leaf'],
      savedResources: ['res-1'],
      recentlyViewedResources: [],
      savedDiscussions: [],
      savedOpportunities: [],
      compareList: [],
      registeredWorkshops: ['ws-ai-prompt'],
      registrationsLog: [],
      upvotedDiscussions: [],
      appreciatedProjects: [],
      mentorshipRequests: [
        {
          id: 'mr-1',
          from: 'Demo Student (TY BCS)',
          to: 'CS Department Faculty / Alumni Mentor',
          topic: 'Final-year project architecture review',
          status: 'Pending',
          date: 'Demo Request'
        }
      ],
      studentProfile: clone(D.demoPassport),
      guestProfile: clone(D.guests[1]),
      alumniProfile: clone(D.alumni[0]),
      facultyProfiles: clone(D.faculty),
      venues: clone(D.venues),
      workshops: clone(D.workshops),
      calendarEvents: clone(D.calendarEvents || []),
      reminders: clone(D.reminders || []),
      challenges: clone(D.challenges || []),
      challengeSubmissions: [],
      leaderboard: clone(D.leaderboard || []),
      officeHourSlots: clone(D.officeHourSlots || []),
      qrCheckins: ['ws-emerging-edge'],
      waitlist: {},
      activityLog: [],
      lastUnlockedBadges: ['bdg-exp', 'bdg-reg', 'bdg-qr'],
      scoreHistory: [],
      matchHistory: [],
      devProfile: {
        fullName: 'Demo Student Explorer',
        department: 'Computer Science',
        classYear: 'TY BCS',
        academicYear: '2026–27',
        photoDataUrl: '',
        githubUsername: '',
        githubUrl: '',
        linkedinUrl: '',
        portfolioUrl: '',
        leetcodeUrl: '',
        hackerrankUrl: '',
        codechefUrl: '',
        skills: ['HTML5', 'CSS3', 'JavaScript', 'Python', 'Prompt Engineering'],
        resumeRef: '',
        careerGoal: 'Full Stack Developer',
        intro: 'Undergraduate learner exploring Computer Science, Mathematics, and Electronics (demo profile).',
        visibility: 'public'
      },
      studentDirectory: [
        { id: 'dir-1', fullName: 'Demo Learner — Aarav (Sample)', classYear: 'TY BCS', department: 'Computer Science', skills: ['Python', 'AI/ML', 'JavaScript', 'SQL'], githubUrl: '', linkedinUrl: '', portfolioUrl: '', intro: 'Interested in applied ML and accessible web interfaces (demo entry).', visibility: 'public', projectsCount: 2, challengesCount: 1, learningDone: 4, achievementsCount: 3 },
        { id: 'dir-2', fullName: 'Demo Learner — Meera (Sample)', classYear: 'SY BSc', department: 'Mathematics', skills: ['Linear Algebra', 'Statistics', 'Calculus', 'Python'], githubUrl: '', linkedinUrl: '', portfolioUrl: '', intro: 'Visualizing matrices, probability curves, and ODE models (demo entry).', visibility: 'public', projectsCount: 1, challengesCount: 2, learningDone: 5, achievementsCount: 2 },
        { id: 'dir-3', fullName: 'Demo Learner — Rohan (Sample)', classYear: 'TY BSc', department: 'Electronics', skills: ['Arduino', 'IoT', 'Sensors', 'Digital Electronics', 'C'], githubUrl: '', linkedinUrl: '', portfolioUrl: '', intro: 'Prototyping low-power sensor boards and logic circuits (demo entry).', visibility: 'public', projectsCount: 2, challengesCount: 1, learningDone: 3, achievementsCount: 2 },
        { id: 'dir-4', fullName: 'Demo Learner — Sneha (Sample)', classYear: 'MSc CS', department: 'Computer Science', skills: ['Java', 'Cybersecurity', 'Cloud', 'REST APIs'], githubUrl: '', linkedinUrl: '', portfolioUrl: '', intro: 'Focused on defensive app security and backend design (demo entry).', visibility: 'public', projectsCount: 3, challengesCount: 2, learningDone: 6, achievementsCount: 4 },
        { id: 'dir-5', fullName: 'Demo Learner — Kabir (Sample)', classYear: 'FY BSc', department: 'Mathematics', skills: ['Discrete Math', 'Probability', 'Geometry'], githubUrl: '', linkedinUrl: '', portfolioUrl: '', intro: 'Private demo profile demonstrating directory visibility control.', visibility: 'private', projectsCount: 0, challengesCount: 0, learningDone: 1, achievementsCount: 0 },
        { id: 'dir-6', fullName: 'Demo Learner — Diya (Sample)', classYear: 'MSc Elec', department: 'Electronics', skills: ['Embedded Systems', 'Signal Processing', 'Arduino', 'Python'], githubUrl: '', linkedinUrl: '', portfolioUrl: '', intro: 'Bridging analog waveforms with Python analytics (demo entry).', visibility: 'public', projectsCount: 2, challengesCount: 2, learningDone: 4, achievementsCount: 3 }
      ],
      collabRequests: [
        { id: 'cr-demo-1', from: 'Demo Student Explorer', toId: 'dir-2', toName: 'Demo Learner — Meera (Sample)', note: 'Interdisciplinary AI + Math project collaboration (demo)', status: 'Pending', date: 'Demo Entry' }
      ],
      projectTeams: [
        {
          id: 'tm-energy',
          name: 'Smart Campus Energy Monitoring (Demo Team)',
          description: 'Interdisciplinary concept monitoring idle lab power using sensors and statistical trend charts.',
          requiredSkills: ['Arduino', 'Sensors', 'Python', 'Statistics'],
          capacity: 4,
          progress: 35,
          members: [{ name: 'Demo Learner — Rohan (Sample)', dept: 'Electronics', role: 'Sensor Lead' }, { name: 'Demo Learner — Meera (Sample)', dept: 'Mathematics', role: 'Analytics Lead' }],
          joinRequests: [],
          isDemo: true
        },
        {
          id: 'tm-graph-ai',
          name: 'AI Mathematical Graph Analyzer (Demo Team)',
          description: 'Interactive graph explorer combining discrete mathematics, adjacency matrices, and visualization.',
          requiredSkills: ['Linear Algebra', 'JavaScript', 'Python', 'Discrete Math'],
          capacity: 4,
          progress: 50,
          members: [{ name: 'Demo Learner — Aarav (Sample)', dept: 'Computer Science', role: 'Frontend & Algo' }],
          joinRequests: [],
          isDemo: true
        }
      ],
      internshipTracker: [
        { id: 'int-1', company: 'Sample Software Company (Demo Placeholder)', role: 'Frontend Intern (Sample)', skills: ['HTML5', 'CSS3', 'JavaScript', 'Git'], deadline: 'TBA (Demo)', status: 'Applied', isDemo: true },
        { id: 'int-2', company: 'Sample Analytics Lab (Demo Placeholder)', role: 'Data & Math Intern (Sample)', skills: ['Python', 'Statistics', 'Linear Algebra'], deadline: 'TBA (Demo)', status: 'Shortlisted', isDemo: true }
      ],
      interviewChecklist: [
        { id: 'chk-1', label: 'Review core DSA & problem solving basics', done: true },
        { id: 'chk-2', label: 'Prepare README & architecture summary for 2 projects', done: false },
        { id: 'chk-3', label: 'Update resume PDF reference & GitHub/LinkedIn links', done: false },
        { id: 'chk-4', label: 'Practice explaining interdisciplinary project impact', done: false }
      ],
      extraFacultySlots: [
        { id: 'fac-math-demo-a', name: 'Math Dept. Faculty Slot A (Demo)', designation: 'Editable Demo Slot', department: 'Mathematics', expertise: 'Linear Algebra, Statistics, Modelling', isPlaceholder: true },
        { id: 'fac-elec-demo-a', name: 'Electronics Dept. Faculty Slot A (Demo)', designation: 'Editable Demo Slot', department: 'Electronics', expertise: 'Digital Electronics, IoT, Embedded Systems', isPlaceholder: true }
      ],
      studentRoster: [
        {
          id: 'STU-CS-001', fullName: 'Demo Student Explorer', classYear: 'TY BCS', department: 'Computer Science',
          academicYear: '2026–27', mentorFacultyId: 'fac-sitaram-kawade', supervisorFacultyId: 'fac-sitaram-kawade',
          projectId: 'sup-krishi', projectRole: 'Team Lead', supervisionStatus: 'Active', joiningDate: '2026-07-10',
          progressStatus: 'On Track', enrolledWorkshops: ['ws-ai-prompt', 'ws-web-dev'], attendanceCount: 2,
          learningDone: 4, achievementsCount: 3, githubUrl: '', linkedinUrl: '', portfolioUrl: '',
          skills: ['HTML5', 'CSS3', 'JavaScript', 'Python', 'Prompt Engineering'], pendingTasks: 1, isSelf: true, isDemo: true
        },
        {
          id: 'STU-CS-002', fullName: 'Demo Learner — Aarav (Sample)', classYear: 'TY BCS', department: 'Computer Science',
          academicYear: '2026–27', mentorFacultyId: 'fac-dipa-gite', supervisorFacultyId: 'fac-dipa-gite',
          projectId: 'sup-krishi', projectRole: 'ML Developer', supervisionStatus: 'Active', joiningDate: '2026-07-12',
          progressStatus: 'On Track', enrolledWorkshops: ['ws-ai-prompt', 'ws-ml-foundations', 'ws-data-science'], attendanceCount: 3,
          learningDone: 5, achievementsCount: 3, githubUrl: '', linkedinUrl: '', portfolioUrl: '',
          skills: ['Python', 'AI/ML', 'JavaScript', 'SQL'], pendingTasks: 0, isDemo: true
        },
        {
          id: 'STU-CS-003', fullName: 'Demo Learner — Sneha (Sample)', classYear: 'MSc CS', department: 'Computer Science',
          academicYear: '2026–27', mentorFacultyId: 'fac-vinita-deshmukh', supervisorFacultyId: 'fac-vinita-deshmukh',
          projectId: 'sup-sec-audit', projectRole: 'Security Lead', supervisionStatus: 'Active', joiningDate: '2026-07-15',
          progressStatus: 'Review Needed', enrolledWorkshops: ['ws-cyber-sec', 'ws-cloud-edge'], attendanceCount: 2,
          learningDone: 6, achievementsCount: 4, githubUrl: '', linkedinUrl: '', portfolioUrl: '',
          skills: ['Java', 'Cybersecurity', 'Cloud', 'REST APIs'], pendingTasks: 2, isDemo: true
        },
        {
          id: 'STU-CS-004', fullName: 'Demo Learner — Pranav (Sample)', classYear: 'FY BCS', department: 'Computer Science',
          academicYear: '2026–27', mentorFacultyId: '', supervisorFacultyId: '',
          projectId: '', projectRole: 'Unassigned', supervisionStatus: 'Unassigned', joiningDate: '2026-08-01',
          progressStatus: 'Needs Mentor', enrolledWorkshops: ['ws-ai-prompt'], attendanceCount: 1,
          learningDone: 1, achievementsCount: 0, githubUrl: '', linkedinUrl: '', portfolioUrl: '',
          skills: ['C', 'HTML5'], pendingTasks: 0, isDemo: true
        },
        {
          id: 'STU-MA-001', fullName: 'Demo Learner — Meera (Sample)', classYear: 'SY BSc', department: 'Mathematics',
          academicYear: '2026–27', mentorFacultyId: 'fac-math-demo-a', supervisorFacultyId: 'fac-math-demo-a',
          projectId: 'sup-graph-math', projectRole: 'Modelling Lead', supervisionStatus: 'Active', joiningDate: '2026-07-18',
          progressStatus: 'On Track', enrolledWorkshops: ['ws-data-science', 'ws-math-la'], attendanceCount: 2,
          learningDone: 5, achievementsCount: 2, githubUrl: '', linkedinUrl: '', portfolioUrl: '',
          skills: ['Linear Algebra', 'Statistics', 'Calculus', 'Python'], pendingTasks: 1, isDemo: true
        },
        {
          id: 'STU-MA-002', fullName: 'Demo Learner — Kabir (Sample)', classYear: 'FY BSc', department: 'Mathematics',
          academicYear: '2026–27', mentorFacultyId: '', supervisorFacultyId: '',
          projectId: '', projectRole: 'Unassigned', supervisionStatus: 'Unassigned', joiningDate: '2026-08-04',
          progressStatus: 'Needs Mentor', enrolledWorkshops: ['ws-math-la'], attendanceCount: 1,
          learningDone: 1, achievementsCount: 0, githubUrl: '', linkedinUrl: '', portfolioUrl: '',
          skills: ['Discrete Math', 'Probability'], pendingTasks: 0, isDemo: true
        },
        {
          id: 'STU-EL-001', fullName: 'Demo Learner — Rohan (Sample)', classYear: 'TY BSc', department: 'Electronics',
          academicYear: '2026–27', mentorFacultyId: 'fac-elec-demo-a', supervisorFacultyId: 'fac-elec-demo-a',
          projectId: 'sup-energy-iot', projectRole: 'Hardware Lead', supervisionStatus: 'Active', joiningDate: '2026-07-14',
          progressStatus: 'On Track', enrolledWorkshops: ['ws-iot-smart-campus'], attendanceCount: 2,
          learningDone: 3, achievementsCount: 2, githubUrl: '', linkedinUrl: '', portfolioUrl: '',
          skills: ['Arduino', 'IoT', 'Sensors', 'Digital Electronics', 'C'], pendingTasks: 1, isDemo: true
        },
        {
          id: 'STU-EL-002', fullName: 'Demo Learner — Diya (Sample)', classYear: 'MSc Elec', department: 'Electronics',
          academicYear: '2026–27', mentorFacultyId: 'fac-elec-demo-a', supervisorFacultyId: 'fac-harshal-pawase',
          projectId: 'sup-energy-iot', projectRole: 'Analytics Bridge', supervisionStatus: 'Active', joiningDate: '2026-07-20',
          progressStatus: 'Completed Stage', enrolledWorkshops: ['ws-iot-smart-campus', 'ws-data-science'], attendanceCount: 2,
          learningDone: 4, achievementsCount: 3, githubUrl: '', linkedinUrl: '', portfolioUrl: '',
          skills: ['Embedded Systems', 'Signal Processing', 'Arduino', 'Python'], pendingTasks: 0, isDemo: true
        }
      ],
      facultyAssignments: [
        { id: 'ASN-001', studentId: 'STU-CS-001', facultyId: 'fac-sitaram-kawade', department: 'Computer Science', projectId: 'sup-krishi', assignedDate: '2026-07-10', assignedBy: 'Prof. Shivaji Pansare (Demo)', status: 'Active', previousSupervisorId: '', note: 'Initial FY–TY mentor mapping (demo)' },
        { id: 'ASN-002', studentId: 'STU-CS-002', facultyId: 'fac-dipa-gite', department: 'Computer Science', projectId: 'sup-krishi', assignedDate: '2026-07-12', assignedBy: 'Prof. Shivaji Pansare (Demo)', status: 'Active', previousSupervisorId: '', note: 'Assigned to AI/ML supervision (demo)' },
        { id: 'ASN-003', studentId: 'STU-CS-003', facultyId: 'fac-vinita-deshmukh', department: 'Computer Science', projectId: 'sup-sec-audit', assignedDate: '2026-07-15', assignedBy: 'Prof. Shivaji Pansare (Demo)', status: 'Active', previousSupervisorId: '', note: 'PG security track supervision (demo)' },
        { id: 'ASN-004', studentId: 'STU-MA-001', facultyId: 'fac-math-demo-a', department: 'Mathematics', projectId: 'sup-graph-math', assignedDate: '2026-07-18', assignedBy: 'Math HOD Slot (Demo)', status: 'Active', previousSupervisorId: '', note: 'Mathematical modelling supervision (demo)' },
        { id: 'ASN-005', studentId: 'STU-EL-001', facultyId: 'fac-elec-demo-a', department: 'Electronics', projectId: 'sup-energy-iot', assignedDate: '2026-07-14', assignedBy: 'Elec HOD Slot (Demo)', status: 'Active', previousSupervisorId: '', note: 'IoT sensor prototyping (demo)' },
        { id: 'ASN-006', studentId: 'STU-EL-002', facultyId: 'fac-harshal-pawase', department: 'Electronics', projectId: 'sup-energy-iot', assignedDate: '2026-07-20', assignedBy: 'Prof. Shivaji Pansare (Demo)', status: 'Active', previousSupervisorId: 'fac-elec-demo-a', note: 'Interdisciplinary CS co-supervision (demo)' }
      ],
      supervisionProjects: [
        {
          id: 'sup-krishi', title: 'KrishiLens — Crop Disease Triage (Demo Workflow)',
          description: 'Frontend prototype for guided crop-leaf triage with dataset notes and responsible-AI checklist.',
          department: 'Computer Science', classYear: 'TY BCS', category: 'AI/ML',
          memberIds: ['STU-CS-001', 'STU-CS-002'], supervisorFacultyId: 'fac-sitaram-kawade',
          startDate: '2026-07-20', targetDate: '2027-02-28', stage: 'Development', progressPct: 60,
          milestones: [
            { id: 'ms-k1', title: 'Problem statement & ethics note', due: '2026-08-15', done: true },
            { id: 'ms-k2', title: 'Baseline dataset curation', due: '2026-10-05', done: true },
            { id: 'ms-k3', title: 'UI prototype & evaluation report', due: '2027-01-20', done: false }
          ],
          tasks: [
            { id: 'tk-k1', title: 'Document false-positive limitations in README', assigneeId: 'STU-CS-001', due: '2027-01-12', status: 'In Progress' },
            { id: 'tk-k2', title: 'Prepare benchmark confusion matrix chart', assigneeId: 'STU-CS-002', due: '2027-01-18', status: 'Done' }
          ],
          submissionUrl: '', githubUrl: '', demoUrl: '',
          facultyComments: [{ id: 'fc-1', author: 'Prof. Sitaram Kawade (Demo)', date: '2026-11-10', text: 'Include clear offline/demo disclaimers before Testing stage.' }],
          hodReview: 'Approved for Development stage (Demo)', finalOutcome: '', isDemo: true,
          history: [{ stage: 'Proposal Submitted', actor: 'STU-CS-001', date: '2026-07-20', note: 'Submitted initial concept (demo)' }, { stage: 'Approved', actor: 'Prof. Shivaji Pansare (Demo)', date: '2026-08-10', note: 'Moved to Development (demo)' }]
        },
        {
          id: 'sup-sec-audit', title: 'Campus Web App Security Checklist Tool (Demo)',
          description: 'OWASP-aligned static checklist helping student teams verify client-side escaping and URL validation.',
          department: 'Computer Science', classYear: 'MSc CS', category: 'Cybersecurity',
          memberIds: ['STU-CS-003'], supervisorFacultyId: 'fac-vinita-deshmukh',
          startDate: '2026-08-02', targetDate: '2027-01-30', stage: 'Faculty Review', progressPct: 30,
          milestones: [
            { id: 'ms-s1', title: 'Threat model draft', due: '2026-09-10', done: true },
            { id: 'ms-s2', title: 'Interactive rule validator', due: '2027-01-05', done: false }
          ],
          tasks: [
            { id: 'tk-s1', title: 'Map top 10 XSS test cases', assigneeId: 'STU-CS-003', due: '2026-12-30', status: 'Pending' }
          ],
          submissionUrl: '', githubUrl: '', demoUrl: '',
          facultyComments: [{ id: 'fc-2', author: 'Vinita Deshmukh (Demo)', date: '2026-12-01', text: 'Please clarify safe-link rules before HOD Review.' }],
          hodReview: 'Pending Faculty Review', finalOutcome: '', isDemo: true,
          history: [{ stage: 'Faculty Review', actor: 'STU-CS-003', date: '2026-11-28', note: 'Submitted revised threat model (demo)' }]
        },
        {
          id: 'sup-graph-math', title: 'Matrix & Graph Theory Visualizer (Demo)',
          description: 'Interactive 2D transformation canvas linking eigenvalues, adjacency matrices, and shortest paths.',
          department: 'Mathematics', classYear: 'SY BSc', category: 'Mathematical Modelling',
          memberIds: ['STU-MA-001'], supervisorFacultyId: 'fac-math-demo-a',
          startDate: '2026-08-15', targetDate: '2027-03-10', stage: 'Testing', progressPct: 80,
          milestones: [
            { id: 'ms-m1', title: 'Coordinate matrix engine', due: '2026-10-12', done: true },
            { id: 'ms-m2', title: 'Eigenvalue step demo', due: '2026-12-08', done: true },
            { id: 'ms-m3', title: 'Peer verification worksheet', due: '2027-02-01', done: false }
          ],
          tasks: [
            { id: 'tk-m1', title: 'Verify singular matrix edge case', assigneeId: 'STU-MA-001', due: '2027-01-10', status: 'In Progress' }
          ],
          submissionUrl: '', githubUrl: '', demoUrl: '',
          facultyComments: [{ id: 'fc-3', author: 'Math Dept. Faculty Slot A (Demo)', date: '2026-12-09', text: 'Strong visual explanation of determinants.' }],
          hodReview: 'In Progress', finalOutcome: '', isDemo: true,
          history: [{ stage: 'Testing', actor: 'Math Dept. Faculty Slot A (Demo)', date: '2026-12-09', note: 'Advanced to Testing (demo)' }]
        },
        {
          id: 'sup-energy-iot', title: 'Smart Lab Energy Monitor Concept (Demo)',
          description: 'Simulated sensor telemetry dashboard combining Arduino readings with idle-load statistics.',
          department: 'Electronics', classYear: 'TY BSc', category: 'IoT',
          memberIds: ['STU-EL-001', 'STU-EL-002'], supervisorFacultyId: 'fac-elec-demo-a',
          startDate: '2026-07-28', targetDate: '2027-02-15', stage: 'Completed', progressPct: 100,
          milestones: [
            { id: 'ms-e1', title: 'Sensor block schematic', due: '2026-09-01', done: true },
            { id: 'ms-e2', title: 'Demo dataset & chart pipeline', due: '2026-11-15', done: true },
            { id: 'ms-e3', title: 'Final demo report', due: '2026-12-15', done: true }
          ],
          tasks: [],
          submissionUrl: '', githubUrl: '', demoUrl: '',
          facultyComments: [{ id: 'fc-4', author: 'Electronics Dept. Faculty Slot A (Demo)', date: '2026-12-16', text: 'Ready for Showcase nomination.' }],
          hodReview: 'Completed (Demo)', finalOutcome: 'Recommended for Technofest Showcase (Demo)', isDemo: true,
          history: [{ stage: 'Completed', actor: 'Electronics Dept. Faculty Slot A (Demo)', date: '2026-12-16', note: 'All milestones completed (demo)' }]
        }
      ],
      institutionalApprovals: [
        { id: 'APR-101', type: 'Project Proposal', title: 'Campus Web App Security Checklist Tool', department: 'Computer Science', owner: 'Demo Learner — Sneha (Sample)', reviewer: 'Vinita Deshmukh / HOD CS', submittedDate: '2026-11-28', status: 'Under Review', comments: 'Awaiting XSS test mapping.', history: [{ status: 'Submitted', actor: 'STU-CS-003', date: '2026-11-28', note: 'Proposal filed (demo)' }] },
        { id: 'APR-102', type: 'Supervision Change', title: 'Co-supervision link for STU-EL-002', department: 'Electronics', owner: 'Prof. Shivaji Pansare (Demo)', reviewer: 'Principal (Demo)', submittedDate: '2026-12-04', status: 'Approved', comments: 'Cross-department analytics bridge approved (demo).', history: [{ status: 'Approved', actor: 'Dr. Arun Gaikwad (Demo)', date: '2026-12-06', note: 'Approved (demo)' }] },
        { id: 'APR-103', type: 'Final Project Submission', title: 'Smart Lab Energy Monitor Concept', department: 'Electronics', owner: 'Demo Learner — Rohan (Sample)', reviewer: 'Elec HOD Slot (Demo)', submittedDate: '2026-12-16', status: 'Submitted', comments: 'Nominated for Technofest Showcase (demo).', history: [{ status: 'Submitted', actor: 'STU-EL-001', date: '2026-12-16', note: 'Final report submitted (demo)' }] },
        { id: 'APR-104', type: 'Dept. Announcement', title: 'Technofest 2026–27 Review Schedule Draft', department: 'Computer Science', owner: 'Prof. Sitaram Kawade (Demo)', reviewer: 'Prof. Shivaji Pansare (Demo)', submittedDate: '2026-12-18', status: 'Draft', comments: 'Pending final room confirmation.', history: [{ status: 'Draft', actor: 'Prof. Sitaram Kawade (Demo)', date: '2026-12-18', note: 'Saved draft (demo)' }] }
      ],
      facultyActivityLog: [
        { id: 'fa-1', facultyId: 'fac-sitaram-kawade', date: '2026-12-10', type: 'Supervision Note', text: 'Reviewed KrishiLens ethics note and dataset split (demo).', month: '2026-12' },
        { id: 'fa-2', facultyId: 'fac-dipa-gite', date: '2026-12-12', type: 'Mentorship Session', text: 'Conducted scikit-learn baseline walkthrough (demo).', month: '2026-12' },
        { id: 'fa-3', facultyId: 'fac-vinita-deshmukh', date: '2026-12-01', type: 'Project Review', text: 'Requested safe-URL test cases for STU-CS-003 (demo).', month: '2026-12' },
        { id: 'fa-4', facultyId: 'fac-harshal-pawase', date: '2026-12-05', type: 'Workshop Prep', text: 'Checked lab checklist for upcoming session (demo).', month: '2026-12' }
      ],
      facultyReports: [
        { id: 'frp-1', facultyId: 'fac-sitaram-kawade', department: 'Computer Science', period: 'Dec 2026 (Demo)', summary: 'Supervised KrishiLens team & coordinated AI Prompt workshop prep.', status: 'Submitted', submittedDate: '2026-12-18' }
      ],
      commThreads: [
        {
          id: 'thr-1', studentId: 'STU-CS-001', studentName: 'Demo Student Explorer', facultyId: 'fac-sitaram-kawade',
          facultyName: 'Prof. Sitaram Kawade', department: 'Computer Science', subject: 'KrishiLens Milestone Check-in (Demo)',
          messages: [
            { sender: 'Student', name: 'Demo Student Explorer', date: '2026-12-15', text: 'Sir, we drafted the offline disclaimer notes for the UI prototype.' },
            { sender: 'Faculty', name: 'Prof. Sitaram Kawade (Demo)', date: '2026-12-16', text: 'Great — share the README outline before our next review slot.' }
          ]
        }
      ],
      researchHub: [
        { id: 'rch-1', title: 'Lightweight Client-Side Visualization of Sorting Algorithms (Demo Draft)', department: 'Computer Science', author: 'Demo Student Explorer', advisorFacultyId: 'fac-sitaram-kawade', type: 'Student Draft', status: 'Under Review', date: '2026-12-12', notes: 'Exploratory write-up using synthetic demo benchmarks — no external publication claimed.' },
        { id: 'rch-2', title: 'Interactive Eigenvalue Intuition Guide for SY BSc (Demo Template)', department: 'Mathematics', author: 'Demo Learner — Meera (Sample)', advisorFacultyId: 'fac-math-demo-a', type: 'Methodology Note', status: 'Draft', date: '2026-12-14', notes: 'Template structure for undergraduate math modelling notes.' },
        { id: 'rch-3', title: 'Low-Power Lab Energy Telemetry Schema (Demo Proposal)', department: 'Electronics', author: 'Demo Learner — Rohan (Sample)', advisorFacultyId: 'fac-elec-demo-a', type: 'Research Proposal', status: 'Draft', date: '2026-12-15', notes: 'Conceptual schema pending real lab hardware measurements.' }
      ],
      workloadWeights: { students: 2, activeProjects: 4, workshops: 3, pendingReviews: 1, mentorship: 2 },
      subscribedTopics: ['AI', 'Python', 'Web Development'],
      notifPrefs: {
        workshop: true,
        guest: true,
        registration: true,
        schedule: true,
        approval: true,
        reminder: true,
        announcement: true,
        info: true
      },
      facultyWorkloadDemo: {
        'fac-sitaram-kawade': { weeklyHours: '', note: 'Editable demo workload (subject to confirmation)' },
        'fac-dipa-gite': { weeklyHours: '', note: 'Editable demo workload (subject to confirmation)' },
        'fac-vinita-deshmukh': { weeklyHours: '', note: 'Editable demo workload (subject to confirmation)' },
        'fac-harshal-pawase': { weeklyHours: '', note: 'Editable demo workload (subject to confirmation)' }
      },
      demoCertificates: clone(D.demoPassport.certificates || []),
      studentAttendanceHistory: [
        { workshopId: 'ws-emerging-edge', title: 'Cloud & Edge Computing Fundamentals', date: '2026-09-14', venue: 'Sai Baba Hall', code: 'CSHUB-DEMO-CLD', status: 'Checked In (Demo)' }
      ],
      attendanceDemo: {
        'ws-ai-prompt': 41,
        'ws-ml-foundations': 48,
        'ws-data-science': 69,
        'ws-web-dev': 44
      },
      projects: clone(D.projects),
      guestInvitations: clone(D.guestInvitations),
      learningResources: clone(D.learningResources),
      liveSessions: clone(D.liveSessions),
      discussions: clone(D.discussions),
      opportunities: clone(D.opportunities),
      alumniList: clone(D.alumni),
      problemBank: clone(D.problemBank),
      announcements: clone(D.announcements),
      feedback: clone(D.feedback),
      notifications: clone(D.notifications),
      categories: clone(D.constants.workshopCategories),
      sampleUsers: [
        { id: 'u-1', name: 'Dr. Arun Gaikwad', role: 'Principal', status: 'Active (Demo)' },
        { id: 'u-2', name: 'Prof. Shivaji Pansare', role: 'HOD (CS)', status: 'Active (Demo)' },
        { id: 'u-3', name: 'Prof. Sitaram Kawade', role: 'Faculty / Staff', status: 'Active (Demo)' },
        { id: 'u-4', name: 'Dipa Gite', role: 'Faculty / Staff', status: 'Active (Demo)' },
        { id: 'u-5', name: 'Vinita Deshmukh', role: 'Faculty / Staff', status: 'Active (Demo)' },
        { id: 'u-6', name: 'Harshal Pawase', role: 'Faculty / Staff', status: 'Active (Demo)' },
        { id: 'u-7', name: 'Demo Student Explorer', role: 'Student (TY BCS)', status: 'Active (Demo)' },
        { id: 'u-8', name: 'Demo Guest Expert', role: 'Guest Speaker', status: 'Demo Slot' },
        { id: 'u-9', name: 'Demo Alumni Mentor', role: 'Alumni', status: 'Active (Demo)' }
      ]
    };
  }

  let state = null;

  function normalizeWorkshopsAndCollections(target) {
    if (Array.isArray(target.workshops)) {
      target.workshops.forEach((w) => {
        if (!w.domain) {
          if (['ws-data-science', 'ws-seminar-quantum'].includes(w.id)) w.domain = 'Interdisciplinary';
          else if (w.id === 'ws-iot-smart-campus') w.domain = 'Electronics';
          else w.domain = 'Computer Science';
        }
        if (!w.meetingStatus) {
          w.meetingStatus = w.cancelled ? 'Cancelled' : (w.status === 'past' ? 'Completed' : 'Scheduled');
        }
        if (typeof w.meetingInstructions !== 'string') w.meetingInstructions = '';
        if (typeof w.meetingAccessNote !== 'string') w.meetingAccessNote = '';
        if (!w.platform) w.platform = w.mode === 'Offline' ? 'On Campus' : 'Google Meet';
      });
    }
  }

  function load() {
    const defaults = createInitialState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        normalizeWorkshopsAndCollections(defaults);
        state = defaults;
        return state;
      }
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== 1) {
        state = defaults;
        return state;
      }
      // Shallow merge ensuring new keys exist safely
      state = Object.assign(defaults, parsed);
      state.session = Object.assign(defaults.session, parsed.session || {});
      state.studentProfile = Object.assign(defaults.studentProfile, parsed.studentProfile || {});
      // Backfill Campus Venues cleanly for older localStorage snapshots
      if (!Array.isArray(state.venues) || state.venues.length === 0) {
        state.venues = clone(window.CSHub.DATA.venues);
      }
      if (Array.isArray(state.workshops) && window.CSHub.venues) {
        state.workshops.forEach((w) => window.CSHub.venues.migrateWorkshopVenueId(w));
      }
      // Additive interdisciplinary upgrade backfill (never overwrites user-edited records)
      const D = window.CSHub.DATA;
      if (Array.isArray(state.workshops) && D && Array.isArray(D.workshops)) {
        state.workshops.forEach((w) => {
          if (!w.domain) {
            if (['ws-data-science', 'ws-seminar-quantum'].includes(w.id)) w.domain = 'Interdisciplinary';
            else if (w.id === 'ws-iot-smart-campus') w.domain = 'Electronics';
            else w.domain = 'Computer Science';
          }
          if (!w.meetingStatus) {
            w.meetingStatus = w.cancelled ? 'Cancelled' : (w.status === 'past' ? 'Completed' : 'Scheduled');
          }
          if (typeof w.meetingInstructions !== 'string') w.meetingInstructions = '';
          if (typeof w.meetingAccessNote !== 'string') w.meetingAccessNote = '';
          if (!w.platform) w.platform = w.mode === 'Offline' ? 'On Campus' : 'Google Meet';
        });
        D.workshops.forEach((dw) => {
          if (!state.workshops.some((w) => w.id === dw.id)) {
            state.workshops.push(clone(dw));
          }
        });
      }
      if (Array.isArray(state.learningResources) && D && Array.isArray(D.learningResources)) {
        const resVisualMap = {
          'res-1': { domain: 'Computer Science', visualKey: 'ai-ml' },
          'res-2': { domain: 'Computer Science', visualKey: 'web-dev' },
          'res-3': { domain: 'Computer Science', visualKey: 'ai-ml' },
          'res-4': { domain: 'Computer Science', visualKey: 'cybersecurity' },
          'res-5': { domain: 'Computer Science', visualKey: 'cloud' }
        };
        state.learningResources.forEach((r) => {
          if (resVisualMap[r.id]) {
            if (!r.domain) r.domain = resVisualMap[r.id].domain;
            if (!r.visualKey) r.visualKey = resVisualMap[r.id].visualKey;
          } else if (!r.domain) {
            r.domain = 'Computer Science';
          }
        });
        D.learningResources.forEach((dr) => {
          if (!state.learningResources.some((r) => r.id === dr.id)) {
            state.learningResources.push(clone(dr));
          }
        });
      }
      if (Array.isArray(state.projects) && D && Array.isArray(D.projects)) {
        state.projects.forEach((p) => {
          if (!p.domain) {
            if (p.id === 'proj-water-iot') p.domain = 'Electronics';
            else if (p.id === 'proj-placement-ds') p.domain = 'Interdisciplinary';
            else p.domain = 'Computer Science';
          }
        });
        D.projects.forEach((dp) => {
          if (!state.projects.some((p) => p.id === dp.id)) {
            state.projects.push(clone(dp));
          }
        });
      }
      if (Array.isArray(state.categories) && D && D.constants && Array.isArray(D.constants.workshopCategories)) {
        D.constants.workshopCategories.forEach((c) => {
          if (!state.categories.includes(c)) state.categories.push(c);
        });
      }
      // Backfill Calendar Events, Reminders & Attendance for older localStorage snapshots
      if (!Array.isArray(state.calendarEvents)) {
        state.calendarEvents = clone(window.CSHub.DATA.calendarEvents || []);
      }
      if (!Array.isArray(state.reminders)) {
        state.reminders = clone(window.CSHub.DATA.reminders || []);
      }
      if (!state.attendanceDemo || typeof state.attendanceDemo !== 'object') {
        state.attendanceDemo = clone(defaults.attendanceDemo);
      }
      if (!Array.isArray(state.challenges)) state.challenges = clone(window.CSHub.DATA.challenges || []);
      else if (D && Array.isArray(D.challenges)) {
        D.challenges.forEach((dc) => {
          if (!state.challenges.some((c) => c.id === dc.id)) state.challenges.push(clone(dc));
        });
      }
      if (!Array.isArray(state.recentlyViewedResources)) state.recentlyViewedResources = [];
      if (!state.devProfile || typeof state.devProfile !== 'object') state.devProfile = clone(defaults.devProfile);
      if (!Array.isArray(state.studentDirectory)) state.studentDirectory = clone(defaults.studentDirectory);
      if (!Array.isArray(state.collabRequests)) state.collabRequests = clone(defaults.collabRequests);
      if (!Array.isArray(state.projectTeams)) state.projectTeams = clone(defaults.projectTeams);
      if (!Array.isArray(state.internshipTracker)) state.internshipTracker = clone(defaults.internshipTracker);
      if (!Array.isArray(state.interviewChecklist)) state.interviewChecklist = clone(defaults.interviewChecklist);
      if (!Array.isArray(state.extraFacultySlots)) state.extraFacultySlots = clone(defaults.extraFacultySlots);
      if (!Array.isArray(state.studentRoster)) state.studentRoster = clone(defaults.studentRoster);
      if (!Array.isArray(state.facultyAssignments)) state.facultyAssignments = clone(defaults.facultyAssignments);
      if (!Array.isArray(state.supervisionProjects)) state.supervisionProjects = clone(defaults.supervisionProjects);
      if (!Array.isArray(state.institutionalApprovals)) state.institutionalApprovals = clone(defaults.institutionalApprovals);
      if (!Array.isArray(state.facultyActivityLog)) state.facultyActivityLog = clone(defaults.facultyActivityLog);
      if (!Array.isArray(state.facultyReports)) state.facultyReports = clone(defaults.facultyReports);
      if (!Array.isArray(state.commThreads)) state.commThreads = clone(defaults.commThreads);
      if (!Array.isArray(state.researchHub)) state.researchHub = clone(defaults.researchHub);
      if (!state.workloadWeights || typeof state.workloadWeights !== 'object') state.workloadWeights = clone(defaults.workloadWeights);
      if (!state.session.hodDepartment) state.session.hodDepartment = 'Computer Science';
      if (!Array.isArray(state.challengeSubmissions)) state.challengeSubmissions = [];
      if (!Array.isArray(state.leaderboard)) state.leaderboard = clone(window.CSHub.DATA.leaderboard || []);
      if (!Array.isArray(state.officeHourSlots)) state.officeHourSlots = clone(window.CSHub.DATA.officeHourSlots || []);
      if (!Array.isArray(state.qrCheckins)) state.qrCheckins = ['ws-emerging-edge'];
      if (!state.waitlist || typeof state.waitlist !== 'object') state.waitlist = {};
      if (!Array.isArray(state.activityLog)) state.activityLog = [];
      if (!Array.isArray(state.lastUnlockedBadges)) state.lastUnlockedBadges = ['bdg-exp'];
      if (!Array.isArray(state.scoreHistory)) state.scoreHistory = [];
      if (!Array.isArray(state.matchHistory)) state.matchHistory = [];
      if (!Array.isArray(state.subscribedTopics)) state.subscribedTopics = ['AI', 'Python', 'Web Development'];
      if (!state.notifPrefs || typeof state.notifPrefs !== 'object') state.notifPrefs = clone(defaults.notifPrefs);
      if (!state.facultyWorkloadDemo || typeof state.facultyWorkloadDemo !== 'object') state.facultyWorkloadDemo = clone(defaults.facultyWorkloadDemo);
      if (!Array.isArray(state.demoCertificates)) state.demoCertificates = clone(defaults.demoCertificates);
      if (!Array.isArray(state.studentAttendanceHistory)) state.studentAttendanceHistory = clone(defaults.studentAttendanceHistory);
      return state;
    } catch {
      state = defaults;
      return state;
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota / privacy mode errors gracefully
    }
  }

  function getState() {
    if (!state) load();
    return state;
  }

  function resetDemoData() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    state = createInitialState();
    save();
    if (window.CSHub.events) window.CSHub.events.emit('state:reset', {});
    return state;
  }

  function addNotification(title, body, type = 'info') {
    const s = getState();
    const prefs = s.notifPrefs || {};
    const criticalTypes = ['registration', 'schedule', 'approval', 'warning'];
    if (!criticalTypes.includes(type) && prefs[type] === false) {
      return; // Respect student category preference (in-app demo only)
    }
    const note = {
      id: window.CSHub.utils.uid('nt'),
      title,
      body,
      type,
      date: window.CSHub.utils.formatIST ? window.CSHub.utils.formatIST() : 'Just now (Local Demo)',
      read: false
    };
    s.notifications.unshift(note);
    if (s.notifications.length > 30) s.notifications.length = 30;
    save();
    updateNotifBadge();
    if (window.CSHub.events) window.CSHub.events.emit('notification:created', note);
  }

  function markNotificationRead(id) {
    const s = getState();
    const n = s.notifications.find((x) => x.id === id);
    if (n && !n.read) {
      n.read = true;
      save();
      updateNotifBadge();
      if (window.CSHub.events) window.CSHub.events.emit('notification:read', { id });
    }
  }

  function markAllNotificationsRead() {
    const s = getState();
    s.notifications.forEach((n) => { n.read = true; });
    save();
    updateNotifBadge();
    if (window.CSHub.events) window.CSHub.events.emit('notification:read', { all: true });
  }

  function clearNotifications() {
    const s = getState();
    s.notifications = [];
    save();
    updateNotifBadge();
    if (window.CSHub.events) window.CSHub.events.emit('notification:deleted', { all: true });
  }

  function unreadCount() {
    return getState().notifications.filter((n) => !n.read).length;
  }

  function updateNotifBadge() {
    const dot = document.getElementById('notif-badge');
    if (!dot) return;
    const count = unreadCount();
    dot.textContent = count > 9 ? '9+' : String(count);
    dot.hidden = count === 0;
  }

  function toggleInArray(arrName, itemId) {
    const s = getState();
    if (!Array.isArray(s[arrName])) s[arrName] = [];
    const idx = s[arrName].indexOf(itemId);
    if (idx >= 0) {
      s[arrName].splice(idx, 1);
      save();
      return false;
    }
    s[arrName].push(itemId);
    save();
    return true;
  }

  window.CSHub.store = {
    load,
    save,
    getState,
    resetDemoData,
    addNotification,
    markNotificationRead,
    markAllNotificationsRead,
    clearNotifications,
    unreadCount,
    updateNotifBadge,
    toggleInArray
  };
})();
