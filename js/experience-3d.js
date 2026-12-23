/* ==========================================================================
   CS WORKSHOP HUB — INNOVATOR MATCH & COMPUTER SCIENCE MOTION ENGINE
   Zero-WebGL, battery-friendly, mobile-first CS interactive visualizations:
   - INNOVATOR MATCH — CS Innovation Engine (Live IDE + Skill Nodes + Packet
     Flow + Deterministic aiEngine Rule-Based Demo Match + Run/Reset/Explore)
   - Algorithm Lab: Bubble Sort, Binary Search (L/M/R), BST In-Order, Graph BFS
   - Touch-safe desktop-only card tilt, scroll-triggered counters & reveals
   - Offscreen IntersectionObserver pause, visibilitychange pause, full cleanup
   ========================================================================== */

window.CSHub = window.CSHub || {};

(function () {
  'use strict';

  const GSAP_CDN = 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js';
  const ST_CDN = 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js';

  const scriptCache = new Map();
  let activeCleanups = [];
  let activeViewToken = 0;
  let tiltBound = false;
  let motionPrefBound = false;
  let revealObs = null;
  let counterObs = null;
  let gsapCtx = null;
  let refreshTimer = null;
  let currentEngine = 'cs-svg-css';

  function prefersReducedMotion() {
    try {
      return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch {
      return false;
    }
  }

  function hasFineHoverPointer() {
    try {
      return Boolean(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
    } catch {
      return window.innerWidth >= 1024;
    }
  }

  function getHardwareSignals() {
    const cores = (navigator && typeof navigator.hardwareConcurrency === 'number') ? navigator.hardwareConcurrency : null;
    const mem = (navigator && typeof navigator.deviceMemory === 'number') ? navigator.deviceMemory : null;
    const fineHover = hasFineHoverPointer();
    const width = window.innerWidth || 1024;
    let saveData = false;
    try {
      const conn = navigator && (navigator.connection || navigator.mozConnection || navigator.webkitConnection);
      saveData = Boolean(conn && (conn.saveData || conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g'));
    } catch { /* ignore */ }
    return { cores, mem, fineHover, saveData, width };
  }

  function getQualityTier() {
    if (prefersReducedMotion()) return 'static';
    const sig = getHardwareSignals();
    // Only downgrade genuinely constrained hardware/data-saver modes — NEVER disable 3D/motion solely because of mobile/tablet width!
    if (sig.saveData || (sig.cores !== null && sig.cores <= 2)) return 'low';
    if (sig.mem !== null && sig.mem <= 3) return 'medium';
    return 'high';
  }

  function escHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* ------------------------------------------------------------------------
     1. INNOVATOR MATCH — CS Innovation Engine (Real Deterministic Rules!)
     ------------------------------------------------------------------------ */
  const CODE_SNIPPETS = {
    python: {
      filename: 'innovate.py',
      cmd: 'python3 innovate.py --skills',
      lines: [
        '<span class="tok-kw">def</span> <span class="tok-fn">innovate</span>(skills):',
        '    score = <span class="tok-fn">match_rules</span>(skills)',
        '    <span class="tok-kw">return</span> {<span class="tok-str">"track"</span>: score.top, <span class="tok-str">"compat"</span>: score.pct}',
        '<span class="tok-fn">print</span>(<span class="tok-fn">innovate</span>(<span class="tok-str">"__SKILLS__"</span>))'
      ]
    },
    javascript: {
      filename: 'matcher.js',
      cmd: 'node matcher.js --local',
      lines: [
        '<span class="tok-kw">const</span> <span class="tok-fn">matchTrack</span> = (skills) <span class="tok-kw">=&gt;</span>',
        '  published.<span class="tok-fn">map</span>(w <span class="tok-kw">=&gt;</span> <span class="tok-fn">scoreRules</span>(w, skills))',
        '           .<span class="tok-fn">sort</span>((a, b) <span class="tok-kw">=&gt;</span> b.score - a.score)[0];',
        '<span class="tok-fn">console</span>.<span class="tok-fn">log</span>(<span class="tok-fn">matchTrack</span>([<span class="tok-str">"__SKILLS__"</span>]));'
      ]
    },
    sql: {
      filename: 'campus.sql',
      cmd: 'sql --demo campus.sql',
      lines: [
        '<span class="tok-kw">SELECT</span> title, category, mode',
        '<span class="tok-kw">FROM</span> workshops_published',
        '<span class="tok-kw">WHERE</span> skills <span class="tok-kw">LIKE</span> <span class="tok-str">\'%__SKILLS__%\'</span>',
        '<span class="tok-kw">ORDER BY</span> match_score <span class="tok-kw">DESC LIMIT</span> 1;'
      ]
    }
  };

  const DOMAIN_SKILLS = {
    'Computer Science': ['Python', 'AI/ML', 'Web Development', 'Java', 'SQL', 'Cyber Security'],
    'Mathematics': ['Linear Algebra', 'Calculus', 'Statistics', 'Probability', 'Geometry', 'Numerical Methods'],
    'Electronics': ['Digital Logic', 'Arduino', 'IoT', 'Sensors', 'Embedded Systems', 'Signal Processing'],
    'Interdisciplinary': ['Python', 'AI/ML', 'Linear Algebra', 'Statistics', 'Arduino', 'IoT', 'Sensors']
  };

  function getExecHistory() {
    const st = window.CSHub.store;
    if (!st) return [];
    const s = st.getState();
    if (!Array.isArray(s.matchHistory)) s.matchHistory = [];
    return s.matchHistory;
  }

  function saveExecHistory(list) {
    const st = window.CSHub.store;
    if (!st) return;
    st.getState().matchHistory = list.slice(0, 6);
    st.save();
  }

  function computeRealDemoMatch(inputOrSkills) {
    const st = window.CSHub.store;
    const s = st ? st.getState() : null;
    const ai = window.CSHub.aiEngine;
    const workshops = s ? s.workshops : [];
    const projects = s ? s.projects : [];
    const input = Array.isArray(inputOrSkills)
      ? { domain: 'Interdisciplinary', skills: inputOrSkills, interests: '', difficulty: 'Any', goal: '', category: '' }
      : (inputOrSkills || { domain: 'Interdisciplinary', skills: ['Python', 'AI/ML', 'Linear Algebra'] });
    if (ai && typeof ai.runInnovatorMatch === 'function') {
      return ai.runInnovatorMatch(workshops, projects, input);
    }
    return { ok: false, error: 'Local recommendation engine unavailable.' };
  }

  function initHeroCodeStudio(root) {
    const studio = root.querySelector('#hero-cs-studio');
    if (!studio) return () => {};

    const codeEl = studio.querySelector('#cs-ide-code');
    const termEl = studio.querySelector('#cs-ide-terminal');
    const runBtn = studio.querySelector('#cs-ide-run');
    const resetBtn = studio.querySelector('#im-reset-btn');
    const exploreBtn = studio.querySelector('#im-explore-btn');
    const statusDot = studio.querySelector('#im-status-dot');
    const statusTxt = studio.querySelector('#im-status-text');
    const progFill = studio.querySelector('#im-progress-fill');
    const domOut = studio.querySelector('#im-match-domain');
    const trackEl = studio.querySelector('#im-match-track');
    const scoreEl = studio.querySelector('#im-match-score');
    const activityEl = studio.querySelector('#im-match-activity');
    const projEl = studio.querySelector('#im-match-project');
    const reasonEl = studio.querySelector('#im-match-reason');
    const errEl = studio.querySelector('#im-error-msg');
    const histEl = studio.querySelector('#im-history-list');
    const domSel = studio.querySelector('#im-domain-select');
    const diffSel = studio.querySelector('#im-diff-select');
    const goalSel = studio.querySelector('#im-goal-select');
    const catSel = studio.querySelector('#im-cat-select');
    const intInput = studio.querySelector('#im-interests-input');
    const skillsBox = studio.querySelector('#im-skills-box');
    const tabs = studio.querySelectorAll('[data-ide-lang]');
    const nnWrap = studio.querySelector('#im-packet-flow');

    if (!codeEl || !termEl) return () => {};

    let activeLang = 'python';
    let selectedDomain = domSel ? domSel.value : 'Interdisciplinary';
    let selectedSkills = ['Python', 'AI/ML', 'Linear Algebra'];
    let lastMatch = null;
    let isRunning = false;
    let timerIds = [];
    let disposed = false;
    const reduced = prefersReducedMotion();

    function clearTimers() {
      timerIds.forEach((id) => clearTimeout(id));
      timerIds = [];
    }

    function later(fn, ms) {
      const id = window.setTimeout(() => {
        if (!disposed) fn();
      }, ms);
      timerIds.push(id);
      return id;
    }

    function renderSkillChips() {
      if (!skillsBox) return;
      const pool = DOMAIN_SKILLS[selectedDomain] || DOMAIN_SKILLS.Interdisciplinary;
      skillsBox.innerHTML = pool.map((sk) => {
        const act = selectedSkills.includes(sk);
        return `<button type="button" class="im-skill-chip ${act ? 'is-active' : ''}" data-im-skill="${escHtml(sk)}" aria-pressed="${act ? 'true' : 'false'}">${escHtml(sk)}</button>`;
      }).join('');
      skillsBox.querySelectorAll('[data-im-skill]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (isRunning) return;
          const sk = btn.dataset.imSkill;
          if (selectedSkills.includes(sk)) selectedSkills = selectedSkills.filter((x) => x !== sk);
          else selectedSkills = [...selectedSkills, sk].slice(-5);
          renderSkillChips();
          paintCode(activeLang, selectedSkills, []);
        });
      });
    }

    function paintCode(lang, skillsArr, activeLines) {
      const spec = CODE_SNIPPETS[lang] || CODE_SNIPPETS.python;
      const skillText = skillsArr.length ? skillsArr.join(', ') : 'Select skills';
      const formattedLines = spec.lines.map((ln) => ln.replace('__SKILLS__', escHtml(skillText)));
      codeEl.innerHTML = formattedLines.map((html, i) => {
        const execCls = activeLines.includes(i) ? ' is-exec-line' : '';
        const caret = (i === formattedLines.length - 1 && !activeLines.length) ? '<span class="cs-cursor" aria-hidden="true"></span>' : '';
        return `<div class="cs-code-line${execCls}"><span class="cs-ln">${i + 1}</span><span>${html}${caret}</span></div>`;
      }).join('');
      tabs.forEach((t) => {
        const isAct = t.dataset.ideLang === lang;
        t.classList.toggle('is-active', isAct);
        t.setAttribute('aria-selected', isAct ? 'true' : 'false');
      });
    }

    function readInputs() {
      return {
        domain: domSel ? domSel.value : selectedDomain,
        skills: selectedSkills.slice(),
        interests: intInput ? intInput.value.trim() : '',
        difficulty: diffSel ? diffSel.value : 'Any',
        goal: goalSel ? goalSel.value : '',
        category: catSel ? catSel.value : ''
      };
    }

    function setStatus(label, state) {
      if (statusTxt) statusTxt.textContent = label;
      if (statusDot) {
        statusDot.classList.toggle('is-running', state === 'running');
        statusDot.classList.toggle('is-done', state === 'done');
        statusDot.classList.toggle('is-error', state === 'error');
      }
      if (nnWrap) nnWrap.classList.toggle('is-active', state === 'running');
      if (runBtn) {
        runBtn.disabled = state === 'running';
        runBtn.textContent = state === 'running' ? 'Running…' : '▶ Run Engine';
      }
    }

    function renderTerminal(lines, cmd) {
      termEl.innerHTML =
        `<div class="cs-term-line"><span class="cs-term-prompt">$</span> <span>${escHtml(cmd)}</span></div>` +
        lines.map((ln) => `<div class="cs-term-out">${escHtml(ln)}</div>`).join('');
    }

    function renderHistory() {
      if (!histEl) return;
      const hist = getExecHistory();
      if (!hist.length) {
        histEl.innerHTML = '<span class="text-xs" style="color:#9FB2CA;">No manual runs yet — change inputs and press Run Engine.</span>';
        return;
      }
      histEl.innerHTML = hist.map((h, i) => `
        <button type="button" class="im-hist-chip" data-im-hist="${i}" title="Restore result">
          <strong>${escHtml(h.compatibilityPct)}%</strong> • ${escHtml(h.recommendedTrack)}
        </button>
      `).join('');
      histEl.querySelectorAll('[data-im-hist]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = getExecHistory()[Number(btn.dataset.imHist)];
          if (item) applyResult(item, false);
        });
      });
    }

    function applyResult(res, pushHistory = false) {
      lastMatch = res;
      if (errEl) { errEl.hidden = true; errEl.textContent = ''; }
      if (progFill) progFill.style.width = `${res.compatibilityPct}%`;
      if (domOut) domOut.textContent = res.recommendedDomain;
      if (trackEl) trackEl.textContent = res.recommendedTrack;
      if (scoreEl) scoreEl.textContent = `${res.compatibilityPct}%`;
      if (activityEl) activityEl.textContent = res.suggestedWorkshop ? res.suggestedWorkshop.title : 'Explore workshops';
      if (projEl) projEl.textContent = res.relatedProjectIdea ? `${res.relatedProjectIdea.title}${res.relatedProjectIdea.isSampleIdea ? ' (Sample Idea)' : ''}` : '—';
      if (reasonEl) reasonEl.textContent = res.explanation;
      if (exploreBtn) {
        exploreBtn.disabled = false;
        exploreBtn.dataset.openWorkshop = res.suggestedWorkshop ? res.suggestedWorkshop.id : '';
        exploreBtn.dataset.targetDomain = res.targetFilterDomain || '';
      }
      if (pushHistory) {
        const cur = getExecHistory();
        const next = [res, ...cur.filter((x) => !(x.recommendedTrack === res.recommendedTrack && x.compatibilityPct === res.compatibilityPct))].slice(0, 6);
        saveExecHistory(next);
        renderHistory();
      }
      // Subtle visual flash so the updated output is unmistakable
      const rp = studio.querySelector('.im-result-panel');
      if (rp && !reduced) {
        rp.classList.remove('is-flashed');
        void rp.offsetWidth;
        rp.classList.add('is-flashed');
      }
    }

    function executeEngine(recordHistory = true, animate = true) {
      if (isRunning) return; // duplicate-execution protection
      const inp = readInputs();
      const res = computeRealDemoMatch(inp);
      const spec = CODE_SNIPPETS[activeLang] || CODE_SNIPPETS.python;

      if (!res.ok) {
        if (errEl) { errEl.hidden = false; errEl.textContent = res.error; }
        setStatus('Input Required', 'error');
        renderTerminal([`[error] ${res.error}`], spec.cmd);
        return;
      }

      if (errEl) { errEl.hidden = true; errEl.textContent = ''; }

      if (!animate || reduced) {
        paintCode(activeLang, inp.skills, []);
        applyResult(res, recordHistory);
        setStatus('Match Complete • Local Rules', 'done');
        renderTerminal([
          `[rules] ${res.rulesCount} tracks × ${res.scannedCount} published workshop(s) (${inp.domain})`,
          `[match] ${res.recommendedTrack} (${res.compatibilityPct}%) → ${res.suggestedWorkshop ? res.suggestedWorkshop.title : 'N/A'}`
        ], spec.cmd);
        return;
      }

      // Deterministic 6-step execution sequence (works even if scrolled near top)
      isRunning = true;
      clearTimers();
      setStatus('Step 1/6: Validating inputs…', 'running');
      if (progFill) progFill.style.width = '14%';
      paintCode(activeLang, inp.skills, [0]);
      renderTerminal(['[step 1] Validating academic domain, skills & preferences…'], spec.cmd);

      later(() => {
        setStatus('Step 2/6: Executing local rules…', 'running');
        if (progFill) progFill.style.width = '36%';
        paintCode(activeLang, inp.skills, [1]);
        renderTerminal(['[step 2] Evaluating deterministic rule weights across CS, Math & Electronics…'], spec.cmd);
      }, 180);

      later(() => {
        setStatus('Step 3/6: Connecting skill nodes…', 'running');
        if (progFill) progFill.style.width = '60%';
        paintCode(activeLang, inp.skills, [2]);
        renderTerminal([`[step 3] Matched terms: ${(res.matchedSkills || []).join(', ') || inp.domain}`], spec.cmd);
      }, 360);

      later(() => {
        setStatus('Step 4/6: Scoring workshops…', 'running');
        if (progFill) progFill.style.width = '82%';
        paintCode(activeLang, inp.skills, [3]);
        renderTerminal([`[step 4] Ranking ${res.scannedCount} published workshop(s) and sample project ideas…`], spec.cmd);
      }, 540);

      later(() => {
        isRunning = false;
        paintCode(activeLang, inp.skills, []);
        applyResult(res, recordHistory);
        setStatus('Match Complete • Local Demo', 'done');
        renderTerminal([
          `[done] Domain: ${res.recommendedDomain} | Track: ${res.recommendedTrack} (${res.compatibilityPct}%)`,
          `[ws]   ${res.suggestedWorkshop ? res.suggestedWorkshop.title : 'Browse catalog'} | Project: ${res.relatedProjectIdea ? res.relatedProjectIdea.title : 'N/A'}`
        ], spec.cmd);
      }, 740);
    }

    const onTab = (e) => {
      if (isRunning) return;
      activeLang = e.currentTarget.dataset.ideLang;
      paintCode(activeLang, selectedSkills, []);
    };
    const onDomainChange = () => {
      if (isRunning) return;
      selectedDomain = domSel.value;
      const pool = DOMAIN_SKILLS[selectedDomain] || DOMAIN_SKILLS.Interdisciplinary;
      selectedSkills = pool.slice(0, 2);
      renderSkillChips();
      paintCode(activeLang, selectedSkills, []);
    };
    const onRun = () => executeEngine(true, !reduced);
    const onReset = () => {
      clearTimers();
      isRunning = false;
      activeLang = 'python';
      selectedDomain = 'Interdisciplinary';
      if (domSel) domSel.value = selectedDomain;
      if (diffSel) diffSel.value = 'Any';
      if (goalSel) goalSel.value = '';
      if (catSel) catSel.value = '';
      if (intInput) intInput.value = '';
      selectedSkills = ['Python', 'AI/ML', 'Linear Algebra'];
      renderSkillChips();
      executeEngine(false, false);
    };
    const onExplore = () => {
      if (lastMatch && lastMatch.suggestedWorkshop && lastMatch.suggestedWorkshop.id && window.CSHub.modals) {
        window.CSHub.modals.openWorkshopDetail(lastMatch.suggestedWorkshop.id);
      } else if (window.CSHub.publicViews && window.CSHub.app) {
        window.CSHub.publicViews.ui.wsDomain = (lastMatch && lastMatch.targetFilterDomain) || 'All';
        window.CSHub.app.navigate('workshops');
      }
    };

    tabs.forEach((t) => t.addEventListener('click', onTab));
    if (domSel) domSel.addEventListener('change', onDomainChange);
    if (runBtn) runBtn.addEventListener('click', onRun);
    if (resetBtn) resetBtn.addEventListener('click', onReset);
    if (exploreBtn) exploreBtn.addEventListener('click', onExplore);

    renderSkillChips();
    renderHistory();
    // Compute & show initial valid deterministic recommendation immediately, then play the live 6-step sequence once!
    executeEngine(false, false);
    if (!reduced) {
      later(() => {
        if (!disposed && !isRunning) executeEngine(false, true);
      }, 420);
    }

    return function cleanup() {
      disposed = true;
      clearTimers();
      tabs.forEach((t) => t.removeEventListener('click', onTab));
      if (domSel) domSel.removeEventListener('change', onDomainChange);
      if (runBtn) runBtn.removeEventListener('click', onRun);
      if (resetBtn) resetBtn.removeEventListener('click', onReset);
      if (exploreBtn) exploreBtn.removeEventListener('click', onExplore);
    };
  }

  /* ------------------------------------------------------------------------
     2. Interactive Algorithm Lab (Sort / Binary Search / BST / Graph BFS)
     ------------------------------------------------------------------------ */
  function initAlgoVisualizer(root) {
    const card = root.querySelector('#cs-algo-visualizer');
    if (!card) return () => {};

    const tabBtns = card.querySelectorAll('[data-algo-tab]');
    const panes = card.querySelectorAll('[data-algo-pane]');
    const barsWrap = card.querySelector('#algo-sort-bars');
    const sortStatus = card.querySelector('#algo-sort-status');
    const playBtn = card.querySelector('#algo-sort-play');
    const stepBtn = card.querySelector('#algo-sort-step');
    const shuffleBtn = card.querySelector('#algo-sort-shuffle');
    const bsWrap = card.querySelector('#algo-bsearch-cells');
    const bsOut = card.querySelector('#algo-bsearch-out');
    const bsStepBtn = card.querySelector('#algo-bsearch-step');
    const bsResetBtn = card.querySelector('#algo-bsearch-reset');
    const bstPlayBtn = card.querySelector('#algo-bst-play');
    const bstOut = card.querySelector('#algo-bst-out');
    const graphPlayBtn = card.querySelector('#algo-graph-play');
    const graphOut = card.querySelector('#algo-graph-out');

    const reduced = prefersReducedMotion();
    let arr = [58, 32, 74, 18, 46, 86, 26, 62];
    let iIdx = 0, jIdx = 0, sorting = false, sortTimer = null;
    let bstTimer = null, graphTimer = null, inView = true;

    // Binary Search state
    const bsArr = [8, 16, 24, 32, 40, 48, 56, 64];
    const bsTarget = 48;
    let bsL = 0, bsR = bsArr.length - 1, bsFound = -1;

    function stopAll() {
      sorting = false;
      if (sortTimer) { clearTimeout(sortTimer); sortTimer = null; }
      if (bstTimer) { clearTimeout(bstTimer); bstTimer = null; }
      if (graphTimer) { clearTimeout(graphTimer); graphTimer = null; }
      if (playBtn) playBtn.textContent = 'Play Sort';
    }

    function drawBars(cmpA = -1, cmpB = -1, sortedFrom = arr.length) {
      if (!barsWrap) return;
      barsWrap.innerHTML = arr.map((v, idx) => {
        const cls = idx >= sortedFrom ? 'is-sorted' : (idx === cmpA || idx === cmpB ? 'is-active' : '');
        return `<div class="sort-bar-col"><div class="sort-bar ${cls}" style="height:${v}%;"></div><span>${v}</span></div>`;
      }).join('');
    }

    function drawBinarySearch(mid = -1) {
      if (!bsWrap) return;
      bsWrap.innerHTML = bsArr.map((v, idx) => {
        const out = idx < bsL || idx > bsR;
        const isFound = idx === bsFound;
        const isMid = idx === mid && !isFound;
        const tag = isFound ? '✓' : (idx === bsL && idx === bsR ? 'L/R' : (idx === bsL ? 'L' : (idx === bsR ? 'R' : (isMid ? 'M' : ''))));
        return `<div class="bs-cell ${out ? 'is-out' : ''} ${isMid ? 'is-mid' : ''} ${isFound ? 'is-found' : ''}"><span class="bs-val">${v}</span><span class="bs-ptr">${tag || '&nbsp;'}</span></div>`;
      }).join('');
    }

    function sortOneStep() {
      const n = arr.length;
      if (iIdx >= n - 1) {
        drawBars(-1, -1, 0);
        if (sortStatus) sortStatus.textContent = `Sorted! [${arr.join(', ')}] — O(n²) demo`;
        stopAll();
        return false;
      }
      if (jIdx < n - iIdx - 1) {
        if (arr[jIdx] > arr[jIdx + 1]) {
          const tmp = arr[jIdx]; arr[jIdx] = arr[jIdx + 1]; arr[jIdx + 1] = tmp;
          if (sortStatus) sortStatus.textContent = `Swap index ${jIdx} ↔ ${jIdx + 1}`;
        } else if (sortStatus) {
          sortStatus.textContent = `Compare ${arr[jIdx]} ≤ ${arr[jIdx + 1]}`;
        }
        drawBars(jIdx, jIdx + 1, n - iIdx);
        jIdx++;
      } else {
        iIdx++; jIdx = 0; drawBars(-1, -1, n - iIdx);
      }
      return true;
    }

    function loopSort() {
      if (!sorting || !inView || document.hidden) { stopAll(); return; }
      if (sortOneStep()) sortTimer = window.setTimeout(loopSort, reduced ? 0 : 280);
    }

    const onTab = (e) => {
      stopAll();
      const target = e.currentTarget.dataset.algoTab;
      tabBtns.forEach((b) => {
        const act = b.dataset.algoTab === target;
        b.classList.toggle('is-active', act);
        b.setAttribute('aria-selected', act ? 'true' : 'false');
      });
      panes.forEach((p) => { p.hidden = p.dataset.algoPane !== target; });
    };
    const onPlay = () => {
      if (sorting) { stopAll(); return; }
      if (iIdx >= arr.length - 1) { iIdx = 0; jIdx = 0; }
      sorting = true;
      if (playBtn) playBtn.textContent = 'Pause';
      loopSort();
    };
    const onStep = () => { stopAll(); sortOneStep(); };
    const onShuffle = () => {
      stopAll();
      arr = [64, 24, 82, 16, 48, 72, 34, 56].sort(() => Math.random() - 0.5);
      iIdx = 0; jIdx = 0; drawBars();
      if (sortStatus) sortStatus.textContent = 'Shuffled — press Play or Step';
    };

    const onBsStep = () => {
      if (bsFound >= 0 || bsL > bsR) return;
      const mid = Math.floor((bsL + bsR) / 2);
      if (bsArr[mid] === bsTarget) {
        bsFound = mid;
        drawBinarySearch(mid);
        if (bsOut) bsOut.textContent = `Found ${bsTarget} at index ${mid} — O(log n)`;
      } else if (bsArr[mid] < bsTarget) {
        drawBinarySearch(mid);
        if (bsOut) bsOut.textContent = `mid=${mid} (${bsArr[mid]}) < ${bsTarget} → move L to ${mid + 1}`;
        bsL = mid + 1;
      } else {
        drawBinarySearch(mid);
        if (bsOut) bsOut.textContent = `mid=${mid} (${bsArr[mid]}) > ${bsTarget} → move R to ${mid - 1}`;
        bsR = mid - 1;
      }
    };
    const onBsReset = () => {
      bsL = 0; bsR = bsArr.length - 1; bsFound = -1;
      drawBinarySearch();
      if (bsOut) bsOut.textContent = `Target: ${bsTarget} — press Step`;
    };

    const onBstPlay = () => {
      if (bstTimer) { clearTimeout(bstTimer); bstTimer = null; }
      const order = ['4', '8', '12', '16', '20', '24', '28'];
      const nodes = card.querySelectorAll('[data-bst-node]');
      nodes.forEach((n) => n.classList.remove('is-visited', 'is-current'));
      if (bstOut) bstOut.textContent = 'In-order: ';
      let k = 0;
      const visit = () => {
        nodes.forEach((n) => n.classList.remove('is-current'));
        if (k >= order.length) return;
        const el = card.querySelector(`[data-bst-node="${order[k]}"]`);
        if (el) el.classList.add('is-visited', 'is-current');
        if (bstOut) bstOut.textContent = `In-order: ${order.slice(0, k + 1).join(' → ')}`;
        k++;
        bstTimer = window.setTimeout(visit, reduced ? 0 : 420);
      };
      visit();
    };

    const onGraphPlay = () => {
      if (graphTimer) { clearTimeout(graphTimer); graphTimer = null; }
      const steps = ['Discover', 'Learn', 'Build', 'Review', 'Innovate'];
      const gNodes = card.querySelectorAll('[data-g-node]');
      const gEdges = card.querySelectorAll('[data-g-edge]');
      gNodes.forEach((n) => n.classList.remove('is-visited', 'is-current'));
      gEdges.forEach((e) => e.classList.remove('is-active'));
      if (graphOut) graphOut.textContent = 'BFS Path: ';
      let k = 0;
      const walk = () => {
        gNodes.forEach((n) => n.classList.remove('is-current'));
        if (k >= steps.length) return;
        const nd = card.querySelector(`[data-g-node="${steps[k]}"]`);
        if (nd) nd.classList.add('is-visited', 'is-current');
        if (k > 0) {
          const ed = card.querySelector(`[data-g-edge="${steps[k - 1]}-${steps[k]}"]`);
          if (ed) ed.classList.add('is-active');
        }
        if (graphOut) graphOut.textContent = `BFS Path: ${steps.slice(0, k + 1).join(' → ')}`;
        k++;
        graphTimer = window.setTimeout(walk, reduced ? 0 : 440);
      };
      walk();
    };

    let autoDemoPlayed = false;
    let userTookControl = false;
    const origStopAll = stopAll;
    const userAct = (fn) => (e) => { userTookControl = true; fn(e); };
    const wrappedTab = userAct(onTab);
    const wrappedPlay = userAct(onPlay);
    const wrappedStep = userAct(onStep);
    const wrappedShuffle = userAct(onShuffle);

    tabBtns.forEach((b) => b.addEventListener('click', wrappedTab));
    if (playBtn) playBtn.addEventListener('click', wrappedPlay);
    if (stepBtn) stepBtn.addEventListener('click', wrappedStep);
    if (shuffleBtn) shuffleBtn.addEventListener('click', wrappedShuffle);
    if (bsStepBtn) bsStepBtn.addEventListener('click', onBsStep);
    if (bsResetBtn) bsResetBtn.addEventListener('click', onBsReset);
    if (bstPlayBtn) bstPlayBtn.addEventListener('click', onBstPlay);
    if (graphPlayBtn) graphPlayBtn.addEventListener('click', onGraphPlay);

    let obs = null;
    if ('IntersectionObserver' in window) {
      obs = new IntersectionObserver((entries) => {
        const entry = entries[0];
        const vh = window.innerHeight || 800;
        const rect = entry && entry.boundingClientRect;
        const trulyOffscreen = rect ? (rect.bottom < -20 || rect.top > vh + 20) : !entry.isIntersecting;
        inView = Boolean(entry && (entry.isIntersecting || !trulyOffscreen));
        if (!inView) {
          origStopAll();
        } else if (!reduced && !autoDemoPlayed && !userTookControl && !sorting) {
          autoDemoPlayed = true;
          sorting = true;
          if (playBtn) playBtn.textContent = 'Pause';
          loopSort();
        }
      }, { threshold: 0 });
      obs.observe(card);
    }
    const onVis = () => {
      if (document.hidden) origStopAll();
      else if (inView && !reduced && autoDemoPlayed && !userTookControl && iIdx < arr.length - 1 && !sorting) {
        sorting = true;
        if (playBtn) playBtn.textContent = 'Pause';
        loopSort();
      }
    };
    document.addEventListener('visibilitychange', onVis);

    drawBars();
    drawBinarySearch();

    // Also kick off auto-demo if card is already visible on mount
    if (!reduced && !autoDemoPlayed && card.getBoundingClientRect) {
      const r0 = card.getBoundingClientRect();
      if (r0 && r0.top < (window.innerHeight || 800) && r0.bottom > 0) {
        autoDemoPlayed = true;
        sorting = true;
        if (playBtn) playBtn.textContent = 'Pause';
        sortTimer = window.setTimeout(loopSort, 520);
      }
    }

    return function cleanup() {
      origStopAll();
      if (obs) obs.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      tabBtns.forEach((b) => b.removeEventListener('click', wrappedTab));
      if (playBtn) playBtn.removeEventListener('click', wrappedPlay);
      if (stepBtn) stepBtn.removeEventListener('click', wrappedStep);
      if (shuffleBtn) shuffleBtn.removeEventListener('click', wrappedShuffle);
      if (bsStepBtn) bsStepBtn.removeEventListener('click', onBsStep);
      if (bsResetBtn) bsResetBtn.removeEventListener('click', onBsReset);
      if (bstPlayBtn) bstPlayBtn.removeEventListener('click', onBstPlay);
      if (graphPlayBtn) graphPlayBtn.removeEventListener('click', onGraphPlay);
    };
  }

  /* ------------------------------------------------------------------------
     3. Universal Cross-Device CSS 3D Card Tilt & Depth
        Works with Mouse, Stylus & Touch (Pointer Events) while keeping
        vertical page scrolling 100% natural on mobile & tablet.
     ------------------------------------------------------------------------ */
  function getResponsive3DConfig() {
    const w = window.innerWidth || 1024;
    if (w <= 480) return { perspective: 720, maxDeg: 5.0, lift: -2 };
    if (w <= 820) return { perspective: 820, maxDeg: 5.2, lift: -2 };
    if (w <= 1280) return { perspective: 900, maxDeg: 4.5, lift: -2 };
    return { perspective: 960, maxDeg: 4.8, lift: -2.5 };
  }

  function applyCardTilt(card, clientX, clientY) {
    const rect = card.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    const cfg = getResponsive3DConfig();
    const maxDeg = card.classList.contains('hero-studio-3d') ? Math.min(1.8, cfg.maxDeg) : cfg.maxDeg;
    const rx = ((0.5 - py) * maxDeg * 2).toFixed(2);
    const ry = ((px - 0.5) * maxDeg * 2).toFixed(2);
    card.style.setProperty('--glare-x', `${Math.round(px * 100)}%`);
    card.style.setProperty('--glare-y', `${Math.round(py * 100)}%`);
    card.style.transform = `perspective(${cfg.perspective}px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(${cfg.lift}px)`;
    card.classList.add('is-tilting');
  }

  function bindTiltCards() {
    if (tiltBound || prefersReducedMotion()) return;
    tiltBound = true;
    let activeCard = null;
    let activePointerId = null;
    let releaseTimer = null;

    const clearTilt = () => {
      if (releaseTimer) { clearTimeout(releaseTimer); releaseTimer = null; }
      if (activeCard) {
        activeCard.style.transform = '';
        activeCard.classList.remove('is-tilting');
        activeCard = null;
      }
      activePointerId = null;
    };

    const scheduleRelease = (delayMs = 240) => {
      if (releaseTimer) clearTimeout(releaseTimer);
      releaseTimer = window.setTimeout(clearTilt, delayMs);
    };

    // Immediate touch / stylus / mouse press tilt (so mobile taps show real 3D depth!)
    document.addEventListener('pointerdown', (e) => {
      if (prefersReducedMotion()) return;
      const card = e.target && e.target.closest ? e.target.closest('.tilt-3d, .hero-studio-3d') : null;
      if (!card) return;
      // Ignore direct form controls & buttons inside Hero Studio so typing/clicking stays rock-solid
      if (e.target.closest('input, select, textarea, option')) return;
      if (card.classList.contains('hero-studio-3d') && e.target.closest('button')) return;
      if (activeCard && activeCard !== card) clearTilt();
      activeCard = card;
      activePointerId = e.pointerId;
      if (releaseTimer) { clearTimeout(releaseTimer); releaseTimer = null; }
      applyCardTilt(card, e.clientX, e.clientY);
    }, { passive: true });

    // Fine pointer hover OR active touch/stylus drag tilt
    document.addEventListener('pointermove', (e) => {
      if (prefersReducedMotion()) { clearTilt(); return; }
      const isMouseHover = e.pointerType === 'mouse' || (e.pointerType !== 'touch' && hasFineHoverPointer());
      const isActiveTouchDrag = e.pointerType === 'touch' && activeCard && e.pointerId === activePointerId;
      if (!isMouseHover && !isActiveTouchDrag) return;
      const card = isActiveTouchDrag ? activeCard : (e.target && e.target.closest ? e.target.closest('.tilt-3d, .hero-studio-3d') : null);
      if (activeCard && activeCard !== card) clearTilt();
      if (!card) return;
      activeCard = card;
      applyCardTilt(card, e.clientX, e.clientY);
    }, { passive: true });

    document.addEventListener('pointerup', (e) => {
      if (e.pointerType === 'touch' || e.pointerType === 'pen') scheduleRelease(420);
    }, { passive: true });
    document.addEventListener('pointercancel', clearTilt, { passive: true });
    document.addEventListener('pointerleave', () => { if (hasFineHoverPointer()) clearTilt(); }, { passive: true });
    window.addEventListener('blur', clearTilt, { passive: true });
    window.addEventListener('resize', clearTilt, { passive: true });
    window.addEventListener('orientationchange', clearTilt, { passive: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) clearTilt(); });
  }

  /* Touch/mobile scroll-linked + idle ambient 3D playback (desktop hover stays 100% untouched!) */
  function initMobileScroll3D(root) {
    if (prefersReducedMotion() || hasFineHoverPointer()) return () => {};
    const cards = Array.from(root.querySelectorAll('.tilt-3d, .hero-studio-3d'));
    if (!cards.length) return () => {};
    let scrollRaf = null;
    let ambientRaf = null;
    let disposed = false;
    let heroInView = true;

    const heroStudio = root.querySelector('.hero-studio-3d');
    cards.forEach((c) => c.classList.add('is-scroll-driven'));

    const updateScroll = () => {
      scrollRaf = null;
      if (disposed || prefersReducedMotion() || hasFineHoverPointer()) return;
      const vh = window.innerHeight || 800;
      const cfg = getResponsive3DConfig();
      cards.forEach((card) => {
        if (card.classList.contains('is-tilting')) return; // yield to active touch press
        if (card === heroStudio && heroInView) return; // ambient loop smoothly animates visible hero studio
        const rect = card.getBoundingClientRect ? card.getBoundingClientRect() : null;
        if (!rect || rect.bottom < -40 || rect.top > vh + 40) return;
        const center = (rect.top + rect.height / 2) / vh;
        const offset = Math.max(-1, Math.min(1, (0.5 - center) * 2));
        const maxDeg = card.classList.contains('hero-studio-3d') ? 1.6 : Math.min(3.8, cfg.maxDeg);
        const rx = (offset * maxDeg).toFixed(2);
        const ry = (Math.sin(center * Math.PI) * (maxDeg * 0.45)).toFixed(2);
        card.style.setProperty('--glare-x', `${Math.round(50 + offset * 28)}%`);
        card.style.setProperty('--glare-y', `${Math.round(Math.max(10, Math.min(90, center * 100)))}%`);
        card.style.transform = `perspective(${cfg.perspective}px) rotateX(${rx}deg) rotateY(${ry}deg)`;
      });
    };

    const scheduleScroll = () => {
      if (scrollRaf || disposed) return;
      scrollRaf = requestAnimationFrame(updateScroll);
    };

    // Continuous gentle 3D breathing + glare drift on the visible Hero Studio on mobile/iPhone
    // so motion visibly plays right away even without hovering or scrolling!
    const t0 = performance.now ? performance.now() : Date.now();
    const tickAmbient = (now) => {
      ambientRaf = null;
      if (disposed || document.hidden || prefersReducedMotion() || hasFineHoverPointer()) return;
      if (heroStudio && heroInView && !heroStudio.classList.contains('is-tilting')) {
        const ts = typeof now === 'number' ? now : (performance.now ? performance.now() : Date.now());
        const phase = (ts - t0) / 1400;
        const cfg = getResponsive3DConfig();
        const rx = (Math.sin(phase) * 1.4).toFixed(2);
        const ry = (Math.cos(phase * 0.85) * 1.75).toFixed(2);
        heroStudio.style.setProperty('--glare-x', `${Math.round(50 + Math.cos(phase * 0.85) * 26)}%`);
        heroStudio.style.setProperty('--glare-y', `${Math.round(50 + Math.sin(phase) * 22)}%`);
        heroStudio.style.transform = `perspective(${cfg.perspective}px) rotateX(${rx}deg) rotateY(${ry}deg)`;
      }
      if (heroInView && !disposed) {
        ambientRaf = requestAnimationFrame(tickAmbient);
      }
    };

    let heroObs = null;
    if (heroStudio && 'IntersectionObserver' in window) {
      heroObs = new IntersectionObserver((entries) => {
        heroInView = Boolean(entries[0] && entries[0].isIntersecting);
        if (heroInView && !ambientRaf && !document.hidden && !disposed) {
          ambientRaf = requestAnimationFrame(tickAmbient);
        }
      }, { threshold: 0 });
      heroObs.observe(heroStudio);
    }

    const onVis = () => {
      if (document.hidden) {
        if (ambientRaf) { cancelAnimationFrame(ambientRaf); ambientRaf = null; }
      } else if (heroStudio && heroInView && !ambientRaf && !disposed) {
        ambientRaf = requestAnimationFrame(tickAmbient);
      }
    };

    updateScroll();
    if (heroStudio) ambientRaf = requestAnimationFrame(tickAmbient);
    window.addEventListener('scroll', scheduleScroll, { passive: true });
    window.addEventListener('touchmove', scheduleScroll, { passive: true });
    window.addEventListener('touchend', scheduleScroll, { passive: true });
    window.addEventListener('resize', scheduleScroll, { passive: true });
    window.addEventListener('orientationchange', scheduleScroll, { passive: true });
    const vv = window.visualViewport;
    if (vv && vv.addEventListener) vv.addEventListener('resize', scheduleScroll, { passive: true });
    document.addEventListener('visibilitychange', onVis);

    return function cleanup() {
      disposed = true;
      if (scrollRaf) { cancelAnimationFrame(scrollRaf); scrollRaf = null; }
      if (ambientRaf) { cancelAnimationFrame(ambientRaf); ambientRaf = null; }
      if (heroObs) heroObs.disconnect();
      cards.forEach((c) => c.classList.remove('is-scroll-driven'));
      window.removeEventListener('scroll', scheduleScroll);
      window.removeEventListener('touchmove', scheduleScroll);
      window.removeEventListener('touchend', scheduleScroll);
      window.removeEventListener('resize', scheduleScroll);
      window.removeEventListener('orientationchange', scheduleScroll);
      if (vv && vv.removeEventListener) vv.removeEventListener('resize', scheduleScroll);
      document.removeEventListener('visibilitychange', onVis);
    };
  }

  function animateCounter(el) {
    const raw = el.dataset.countTo;
    if (raw === undefined || raw === '') return;
    const target = Number(raw);
    const suffix = el.dataset.countSuffix || '';
    if (el._counterRaf) { cancelAnimationFrame(el._counterRaf); el._counterRaf = null; }
    if (!Number.isFinite(target) || prefersReducedMotion()) { el.textContent = `${raw}${suffix}`; return; }
    const dur = 620, start = performance.now();
    function step(now) {
      const t = Math.max(0, Math.min(1, (now - start) / dur));
      el.textContent = `${Math.round(target * (1 - Math.pow(1 - t, 3)))}${suffix}`;
      if (t < 1) el._counterRaf = requestAnimationFrame(step);
      else el._counterRaf = null;
    }
    el._counterRaf = requestAnimationFrame(step);
  }

  function loadScriptOnce(url, isReady, timeoutMs = 4000) {
    if (isReady()) return Promise.resolve(true);
    if (typeof document === 'undefined' || typeof navigator === 'undefined' || navigator.onLine === false) return Promise.resolve(false);
    if (scriptCache.has(url)) return scriptCache.get(url);
    const p = new Promise((resolve) => {
      let doneFlag = false;
      const done = (ok) => { if (doneFlag) return; doneFlag = true; clearTimeout(t); if (!ok) scriptCache.delete(url); resolve(ok); };
      const t = window.setTimeout(() => done(false), timeoutMs);
      const s = document.createElement('script');
      s.src = url; s.async = true; s.crossOrigin = 'anonymous';
      s.onload = () => done(isReady());
      s.onerror = () => { try { s.remove(); } catch { /* ignore */ } done(false); };
      document.head.appendChild(s);
    });
    scriptCache.set(url, p);
    return p;
  }

  function revertGsapContext() {
    if (refreshTimer) { clearTimeout(refreshTimer); refreshTimer = null; }
    if (gsapCtx) { try { gsapCtx.revert(); } catch { /* ignore */ } gsapCtx = null; }
    if (window.ScrollTrigger) { try { window.ScrollTrigger.getAll().forEach((tr) => tr.kill()); } catch { /* ignore */ } }
  }

  function applyGsapMotion(root, token) {
    const tier = getQualityTier();
    if (tier !== 'high' && tier !== 'medium') return;
    loadScriptOnce(GSAP_CDN, () => Boolean(window.gsap))
      .then((ok) => (ok && token === activeViewToken) ? loadScriptOnce(ST_CDN, () => Boolean(window.ScrollTrigger)) : false)
      .then((ok) => {
        if (!ok || token !== activeViewToken || !window.gsap || !window.ScrollTrigger) return;
        const gsap = window.gsap, ST = window.ScrollTrigger;
        gsap.registerPlugin(ST);
        revertGsapContext();
        gsapCtx = gsap.context(() => {
          const steps = root.querySelectorAll('.journey-step');
          if (steps.length) gsap.from(steps, { y: 10, opacity: 0, duration: 0.34, stagger: 0.04, ease: 'power2.out', immediateRender: false, clearProps: 'transform,opacity', scrollTrigger: { trigger: steps[0].parentElement, start: 'top 98%', once: true } });
          const feed = root.querySelectorAll('.activity-feed-item');
          if (feed.length) gsap.from(feed, { x: -12, opacity: 0, duration: 0.36, stagger: 0.05, ease: 'power2.out', immediateRender: false, clearProps: 'transform,opacity', scrollTrigger: { trigger: feed[0].parentElement, start: 'top 98%', once: true } });
        }, root);
        refreshTimer = window.setTimeout(() => {
          if (token !== activeViewToken) return;
          if (window.ScrollTrigger) { try { window.ScrollTrigger.refresh(); } catch { /* ignore */ } }
          // Fail-open guard: never leave GSAP targets stuck at opacity: 0 on mobile dynamic viewports
          root.querySelectorAll('.journey-step, .activity-feed-item').forEach((el) => {
            if (el.style && el.style.opacity === '0') {
              el.style.opacity = '';
              el.style.transform = '';
            }
          });
        }, 1200);
      })
      .catch(() => {});
  }

  function bindMotionPrefWatcher() {
    if (motionPrefBound || !window.matchMedia) return;
    motionPrefBound = true;
    try {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      if (mq && mq.addEventListener) mq.addEventListener('change', () => { const root = document.getElementById('app-root'); if (root) enhanceView(root); });
    } catch { /* ignore */ }
  }

  function enhanceView(root) {
    if (!root) return;
    activeViewToken += 1;
    const token = activeViewToken;
    activeCleanups.forEach((fn) => { try { fn(); } catch { /* ignore */ } });
    activeCleanups = [];
    if (counterObs) { counterObs.disconnect(); counterObs = null; }
    if (revealObs) { revealObs.disconnect(); revealObs = null; }
    revertGsapContext();
    bindMotionPrefWatcher();
    bindTiltCards();

    // Subtle pointer-responsive 3D depth on the Hero Studio container across all devices (mouse + touch)
    const heroStudio = root.querySelector('#hero-cs-studio');
    if (heroStudio && !heroStudio.dataset.depthReady) {
      heroStudio.dataset.depthReady = '1';
      heroStudio.classList.add('hero-studio-3d');
    }

    currentEngine = prefersReducedMotion() ? 'static' : 'cs-svg-css';
    activeCleanups.push(initHeroCodeStudio(root));
    activeCleanups.push(initAlgoVisualizer(root));
    activeCleanups.push(initMobileScroll3D(root));
    if (window.CSHub.visuals) {
      activeCleanups.push(window.CSHub.visuals.initMathLab(root));
      activeCleanups.push(window.CSHub.visuals.initElectronicsLab(root));
    }

    const counters = Array.from(root.querySelectorAll('[data-count-to]'));
    const animatedCounters = new Set();
    const runCounterOnce = (el) => {
      if (animatedCounters.has(el)) return;
      animatedCounters.add(el);
      animateCounter(el);
    };
    const revealAllCounters = () => counters.forEach(runCounterOnce);
    const checkCountersInView = () => {
      const vh = window.innerHeight || 800;
      counters.forEach((el) => {
        if (animatedCounters.has(el)) return;
        const rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
        if (!rect || rect.top < vh + 80) {
          runCounterOnce(el);
          if (counterObs) { try { counterObs.unobserve(el); } catch { /* ignore */ } }
        }
      });
    };
    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      revealAllCounters();
    } else {
      try {
        counterObs = new IntersectionObserver((entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              runCounterOnce(entry.target);
              obs.unobserve(entry.target);
            }
          });
        }, { threshold: 0, rootMargin: '0px 0px 80px 0px' });
        counters.forEach((el) => {
          const rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
          if (!rect || rect.top < (window.innerHeight || 800) + 80) runCounterOnce(el);
          else counterObs.observe(el);
        });
      } catch {
        revealAllCounters();
      }
    }

    const revealEls = Array.from(root.querySelectorAll('.anim-reveal'));
    const markVisibleIfNear = () => {
      const vh = window.innerHeight || 800;
      revealEls.forEach((el) => {
        if (el.classList.contains('is-in')) return;
        const rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
        // Reveal elements entering viewport OR already scrolled past (handles anchor jumps & mobile inertia)
        if (!rect || rect.top < vh + 100) {
          el.classList.add('is-in');
          if (revealObs) { try { revealObs.unobserve(el); } catch { /* ignore */ } }
        }
      });
      checkCountersInView();
    };

    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('is-in'));
    } else {
      try {
        revealObs = new IntersectionObserver((entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-in');
              obs.unobserve(entry.target);
            }
          });
        }, { threshold: 0, rootMargin: '0px 0px 100px 0px' });
        revealEls.forEach((el) => revealObs.observe(el));
      } catch {
        revealEls.forEach((el) => el.classList.add('is-in'));
      }
      // Synchronous initial check + passive touch/scroll/viewport guards so mobile NEVER sticks at opacity: 0
      markVisibleIfNear();
      const onScrollCheck = () => markVisibleIfNear();
      window.addEventListener('scroll', onScrollCheck, { passive: true });
      window.addEventListener('touchmove', onScrollCheck, { passive: true });
      window.addEventListener('touchend', onScrollCheck, { passive: true });
      window.addEventListener('resize', onScrollCheck, { passive: true });
      window.addEventListener('orientationchange', onScrollCheck, { passive: true });
      const vv = window.visualViewport;
      if (vv && vv.addEventListener) vv.addEventListener('resize', onScrollCheck, { passive: true });

      const failOpenTimer = window.setTimeout(() => {
        if (token === activeViewToken) markVisibleIfNear();
      }, 900);
      const safetyTimer = window.setTimeout(() => {
        if (token !== activeViewToken) return;
        // Final safety sweep for constrained mobile WebViews where IO may never fire
        revealEls.forEach((el) => el.classList.add('is-in'));
        revealAllCounters();
      }, 2200);
      activeCleanups.push(() => {
        window.clearTimeout(failOpenTimer);
        window.clearTimeout(safetyTimer);
        window.removeEventListener('scroll', onScrollCheck);
        window.removeEventListener('touchmove', onScrollCheck);
        window.removeEventListener('touchend', onScrollCheck);
        window.removeEventListener('resize', onScrollCheck);
        window.removeEventListener('orientationchange', onScrollCheck);
        if (vv && vv.removeEventListener) vv.removeEventListener('resize', onScrollCheck);
      });
    }

    applyGsapMotion(root, token);
    if (window.CSHub.motion) window.CSHub.motion.applyPending(root);
  }

  window.CSHub.experience3d = {
    enhanceView,
    computeRealDemoMatch,
    prefersReducedMotion,
    getHardwareSignals,
    getQualityTier,
    canUseWebGL: () => false,
    getActiveEngine: () => currentEngine
  };
})();
