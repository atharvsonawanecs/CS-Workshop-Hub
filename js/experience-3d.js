/* ==========================================================================
   CS WORKSHOP HUB — MOBILE-FIRST COMPUTER SCIENCE MOTION ENGINE
   Replaces generic 3D spheres & heavy WebGL with authentic, zero-dependency,
   battery-friendly Computer Science interactive visualizations:
   - Live Coding IDE & Executable Terminal (Python / JavaScript / SQL)
   - Interactive Algorithm Visualizer (Sorting Bars, BST Traversal, Graph BFS)
   - AI Neural Network Signal Flow (SVG + CSS, zero WebGL overhead)
   - Cybersecurity Shield & Packet Flow (pure CSS/SVG)
   - Selective desktop-only card tilt, scroll-triggered counters & reveals
   - Automatic IntersectionObserver pause, visibilitychange pause, full cleanup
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
    if (sig.saveData || (!sig.fineHover && sig.width < 768) || (sig.cores !== null && sig.cores <= 2)) return 'low';
    if (!sig.fineHover || (sig.mem !== null && sig.mem <= 4)) return 'medium';
    return 'high';
  }

  function escHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* ------------------------------------------------------------------------
     1. Live Coding Hero IDE & Simulated Terminal (Python / JS / SQL)
     ------------------------------------------------------------------------ */
  const CODE_SNIPPETS = {
    python: {
      filename: 'innovate.py',
      cmd: 'python3 innovate.py',
      lines: [
        '<span class="tok-kw">def</span> <span class="tok-fn">innovate</span>():',
        '    <span class="tok-kw">return</span> <span class="tok-str">"Build the Future"</span>',
        '',
        '<span class="tok-fn">print</span>(<span class="tok-fn">innovate</span>())',
        '<span class="tok-cm"># CS Workshop Hub • Sangamner College</span>'
      ],
      output(stats) {
        return [
          'Build the Future',
          `[ok] ${stats.workshops} published workshops • ${stats.projects} projects • ${stats.challenges} challenges`
        ];
      }
    },
    javascript: {
      filename: 'matcher.js',
      cmd: 'node matcher.js',
      lines: [
        '<span class="tok-kw">const</span> <span class="tok-fn">matchTrack</span> = (goal) <span class="tok-kw">=&gt;</span>',
        '  workshops.<span class="tok-fn">filter</span>(w <span class="tok-kw">=&gt;</span> w.published)',
        '           .<span class="tok-fn">sort</span>((a, b) <span class="tok-kw">=&gt;</span> b.score - a.score);',
        '',
        '<span class="tok-fn">console</span>.<span class="tok-fn">log</span>(<span class="tok-fn">matchTrack</span>(<span class="tok-str">"AI/ML"</span>));'
      ],
      output(stats) {
        return [
          `[rule-engine] Scanned ${stats.workshops} published workshop(s)`,
          '[match] Top score: 94% (transparent JS rules, no API)'
        ];
      }
    },
    sql: {
      filename: 'campus.sql',
      cmd: 'sql --demo campus.sql',
      lines: [
        '<span class="tok-kw">SELECT</span> title, venue, seats_left',
        '<span class="tok-kw">FROM</span> workshops_demo',
        '<span class="tok-kw">WHERE</span> status = <span class="tok-str">\'Published\'</span>',
        '<span class="tok-kw">ORDER BY</span> event_date <span class="tok-kw">ASC</span>;',
        '<span class="tok-cm">-- localStorage demo snapshot</span>'
      ],
      output(stats) {
        return [
          `(${stats.workshops} rows) Active tracks • 4 campus venues`,
          `[sync] ${stats.learners} demo learner record(s) loaded`
        ];
      }
    }
  };

  function getLiveStats() {
    const st = window.CSHub.store;
    const eng = window.CSHub.engine;
    if (!st) return { workshops: 13, projects: 6, challenges: 6, learners: 10 };
    const s = st.getState();
    return {
      workshops: eng ? eng.getPublishedWorkshops(false).length : s.workshops.filter((w) => w.approvalStatus === 'Published' && w.status === 'upcoming').length,
      projects: s.projects.length,
      challenges: (s.challenges || []).length,
      learners: s.sampleUsers.length + s.registrationsLog.filter((r) => r.status !== 'Cancelled (Demo)').length
    };
  }

  function initHeroCodeStudio(root) {
    const studio = root.querySelector('#hero-cs-studio');
    if (!studio) return () => {};
    const codeEl = studio.querySelector('#cs-ide-code');
    const termEl = studio.querySelector('#cs-ide-terminal');
    const runBtn = studio.querySelector('#cs-ide-run');
    const tabs = studio.querySelectorAll('[data-ide-lang]');
    if (!codeEl || !termEl) return () => {};

    let activeLang = 'python';
    let timerId = null;
    let inView = true;
    const reduced = prefersReducedMotion();

    function clearTimer() {
      if (timerId) { clearTimeout(timerId); timerId = null; }
    }

    function renderTerminal(lines, cmd) {
      termEl.innerHTML =
        `<div class="cs-term-line"><span class="cs-term-prompt">$</span> <span>${escHtml(cmd)}</span></div>` +
        lines.map((ln) => `<div class="cs-term-out">${escHtml(ln)}</div>`).join('');
    }

    function renderCode(lang, animateLines) {
      clearTimer();
      activeLang = CODE_SNIPPETS[lang] ? lang : 'python';
      const spec = CODE_SNIPPETS[activeLang];
      tabs.forEach((t) => {
        const isAct = t.dataset.ideLang === activeLang;
        t.classList.toggle('is-active', isAct);
        t.setAttribute('aria-selected', isAct ? 'true' : 'false');
      });

      const lines = spec.lines;
      if (!animateLines || reduced || !inView || document.hidden) {
        codeEl.innerHTML = lines.map((html, i) =>
          `<div class="cs-code-line"><span class="cs-ln">${i + 1}</span><span>${html || '&nbsp;'}${i === lines.length - 1 ? '<span class="cs-cursor" aria-hidden="true"></span>' : ''}</span></div>`
        ).join('');
        renderTerminal(spec.output(getLiveStats()), spec.cmd);
        return;
      }

      codeEl.innerHTML = '';
      termEl.innerHTML = `<div class="cs-term-line"><span class="cs-term-prompt">$</span> <span>waiting to run ${escHtml(spec.filename)}…</span></div>`;
      let idx = 0;

      function step() {
        if (!inView || document.hidden) {
          // Finish cleanly instead of leaving partial code
          codeEl.innerHTML = lines.map((html, i) =>
            `<div class="cs-code-line"><span class="cs-ln">${i + 1}</span><span>${html || '&nbsp;'}</span></div>`
          ).join('');
          renderTerminal(spec.output(getLiveStats()), spec.cmd);
          return;
        }
        if (idx < lines.length) {
          const prevCursor = codeEl.querySelector('.cs-cursor');
          if (prevCursor) prevCursor.remove();
          const row = document.createElement('div');
          row.className = 'cs-code-line is-typing';
          row.innerHTML = `<span class="cs-ln">${idx + 1}</span><span>${lines[idx] || '&nbsp;'}<span class="cs-cursor" aria-hidden="true"></span></span>`;
          codeEl.appendChild(row);
          idx++;
          timerId = window.setTimeout(step, 260);
        } else {
          timerId = window.setTimeout(() => {
            renderTerminal(spec.output(getLiveStats()), spec.cmd);
          }, 220);
        }
      }
      step();
    }

    const onTabClick = (e) => {
      const btn = e.currentTarget;
      renderCode(btn.dataset.ideLang, true);
    };
    const onRunClick = () => {
      const spec = CODE_SNIPPETS[activeLang];
      termEl.innerHTML = `<div class="cs-term-line"><span class="cs-term-prompt">$</span> <span>${escHtml(spec.cmd)}</span></div><div class="cs-term-out cs-term-running">Executing locally (simulated demo)…</div>`;
      clearTimer();
      timerId = window.setTimeout(() => {
        renderTerminal(spec.output(getLiveStats()), spec.cmd);
      }, reduced ? 0 : 280);
    };

    tabs.forEach((t) => t.addEventListener('click', onTabClick));
    if (runBtn) runBtn.addEventListener('click', onRunClick);

    let obs = null;
    if ('IntersectionObserver' in window) {
      obs = new IntersectionObserver((entries) => {
        inView = Boolean(entries[0] && entries[0].isIntersecting);
      }, { threshold: 0.05 });
      obs.observe(studio);
    }

    renderCode('python', !reduced);

    return function cleanup() {
      clearTimer();
      if (obs) obs.disconnect();
      tabs.forEach((t) => t.removeEventListener('click', onTabClick));
      if (runBtn) runBtn.removeEventListener('click', onRunClick);
    };
  }

  /* ------------------------------------------------------------------------
     2. Interactive Algorithm Visualizer (Sorting / Binary Tree / Graph BFS)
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
    const bstPlayBtn = card.querySelector('#algo-bst-play');
    const bstOut = card.querySelector('#algo-bst-out');
    const graphPlayBtn = card.querySelector('#algo-graph-play');
    const graphOut = card.querySelector('#algo-graph-out');

    const reduced = prefersReducedMotion();
    let arr = [58, 32, 74, 18, 46, 86, 26, 62];
    let iIdx = 0, jIdx = 0, sorting = false, sortTimer = null;
    let bstTimer = null, graphTimer = null, inView = true;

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
          const tmp = arr[jIdx];
          arr[jIdx] = arr[jIdx + 1];
          arr[jIdx + 1] = tmp;
          if (sortStatus) sortStatus.textContent = `Swap index ${jIdx} ↔ ${jIdx + 1}`;
        } else if (sortStatus) {
          sortStatus.textContent = `Compare ${arr[jIdx]} ≤ ${arr[jIdx + 1]}`;
        }
        drawBars(jIdx, jIdx + 1, n - iIdx);
        jIdx++;
      } else {
        iIdx++;
        jIdx = 0;
        drawBars(-1, -1, n - iIdx);
      }
      return true;
    }

    function loopSort() {
      if (!sorting || !inView || document.hidden) { stopAll(); return; }
      if (sortOneStep()) {
        sortTimer = window.setTimeout(loopSort, reduced ? 0 : 280);
      }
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
      iIdx = 0; jIdx = 0;
      drawBars();
      if (sortStatus) sortStatus.textContent = 'Shuffled — press Play or Step';
    };

    // Binary Search Tree In-Order Traversal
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
        const val = order[k];
        const el = card.querySelector(`[data-bst-node="${val}"]`);
        if (el) el.classList.add('is-visited', 'is-current');
        if (bstOut) bstOut.textContent = `In-order: ${order.slice(0, k + 1).join(' → ')}`;
        k++;
        bstTimer = window.setTimeout(visit, reduced ? 0 : 420);
      };
      visit();
    };

    // Graph BFS Shortest Path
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

    tabBtns.forEach((b) => b.addEventListener('click', onTab));
    if (playBtn) playBtn.addEventListener('click', onPlay);
    if (stepBtn) stepBtn.addEventListener('click', onStep);
    if (shuffleBtn) shuffleBtn.addEventListener('click', onShuffle);
    if (bstPlayBtn) bstPlayBtn.addEventListener('click', onBstPlay);
    if (graphPlayBtn) graphPlayBtn.addEventListener('click', onGraphPlay);

    let obs = null;
    if ('IntersectionObserver' in window) {
      obs = new IntersectionObserver((entries) => {
        inView = Boolean(entries[0] && entries[0].isIntersecting);
        if (!inView) stopAll();
      }, { threshold: 0.05 });
      obs.observe(card);
    }
    const onVis = () => { if (document.hidden) stopAll(); };
    document.addEventListener('visibilitychange', onVis);

    drawBars();

    return function cleanup() {
      stopAll();
      if (obs) obs.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      tabBtns.forEach((b) => b.removeEventListener('click', onTab));
      if (playBtn) playBtn.removeEventListener('click', onPlay);
      if (stepBtn) stepBtn.removeEventListener('click', onStep);
      if (shuffleBtn) shuffleBtn.removeEventListener('click', onShuffle);
      if (bstPlayBtn) bstPlayBtn.removeEventListener('click', onBstPlay);
      if (graphPlayBtn) graphPlayBtn.removeEventListener('click', onGraphPlay);
    };
  }

  /* ------------------------------------------------------------------------
     3. Touch-Safe CSS 3D Card Tilt (Fine Hover Desktop Only)
     ------------------------------------------------------------------------ */
  function bindTiltCards() {
    if (tiltBound || prefersReducedMotion()) return;
    tiltBound = true;

    let activeCard = null;
    const clearTilt = () => {
      if (activeCard) { activeCard.style.transform = ''; activeCard = null; }
    };

    document.addEventListener('pointermove', (e) => {
      if (!hasFineHoverPointer() || prefersReducedMotion()) { clearTilt(); return; }
      const card = e.target.closest('.tilt-3d');
      if (activeCard && activeCard !== card) clearTilt();
      if (!card) return;
      activeCard = card;
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rx = (0.5 - py) * 4.5;
      const ry = (px - 0.5) * 4.5;
      card.style.setProperty('--glare-x', `${Math.round(px * 100)}%`);
      card.style.setProperty('--glare-y', `${Math.round(py * 100)}%`);
      card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-2px)`;
    }, { passive: true });

    document.addEventListener('pointercancel', clearTilt, { passive: true });
    window.addEventListener('blur', clearTilt, { passive: true });
    window.addEventListener('resize', clearTilt, { passive: true });
    window.addEventListener('scroll', clearTilt, { passive: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) clearTilt(); });
  }

  /* ------------------------------------------------------------------------
     4. Cancellable Scroll-Triggered Counters
     ------------------------------------------------------------------------ */
  function animateCounter(el) {
    const raw = el.dataset.countTo;
    if (raw === undefined || raw === '') return;
    const target = Number(raw);
    const suffix = el.dataset.countSuffix || '';
    if (el._counterRaf) { cancelAnimationFrame(el._counterRaf); el._counterRaf = null; }
    if (!Number.isFinite(target) || prefersReducedMotion()) {
      el.textContent = `${raw}${suffix}`;
      return;
    }
    const dur = 620;
    const start = performance.now();
    function step(now) {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = `${Math.round(target * eased)}${suffix}`;
      if (t < 1) el._counterRaf = requestAnimationFrame(step);
      else el._counterRaf = null;
    }
    el._counterRaf = requestAnimationFrame(step);
  }

  /* ------------------------------------------------------------------------
     5. Optional Lightweight GSAP ScrollTrigger (Desktop Only, Retry-Safe)
     ------------------------------------------------------------------------ */
  function loadScriptOnce(url, isReady, timeoutMs = 4000) {
    if (typeof isReady === 'function' && isReady()) return Promise.resolve(true);
    if (typeof document === 'undefined' || typeof navigator === 'undefined' || navigator.onLine === false) {
      return Promise.resolve(false);
    }
    if (scriptCache.has(url)) return scriptCache.get(url);
    const p = new Promise((resolve) => {
      let doneFlag = false;
      const done = (ok) => {
        if (doneFlag) return;
        doneFlag = true;
        clearTimeout(t);
        if (!ok) scriptCache.delete(url);
        resolve(ok);
      };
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
    if (getQualityTier() !== 'high') return;
    loadScriptOnce(GSAP_CDN, () => Boolean(window.gsap))
      .then((ok) => (ok && token === activeViewToken) ? loadScriptOnce(ST_CDN, () => Boolean(window.ScrollTrigger)) : false)
      .then((ok) => {
        if (!ok || token !== activeViewToken || !window.gsap || !window.ScrollTrigger) return;
        const gsap = window.gsap, ST = window.ScrollTrigger;
        gsap.registerPlugin(ST);
        revertGsapContext();
        gsapCtx = gsap.context(() => {
          const steps = root.querySelectorAll('.journey-step');
          if (steps.length) {
            gsap.from(steps, { y: 10, opacity: 0, duration: 0.34, stagger: 0.04, ease: 'power2.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: steps[0].parentElement, start: 'top 92%', once: true } });
          }
          const feed = root.querySelectorAll('.activity-feed-item');
          if (feed.length) {
            gsap.from(feed, { x: -12, opacity: 0, duration: 0.36, stagger: 0.05, ease: 'power2.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: feed[0].parentElement, start: 'top 92%', once: true } });
          }
        }, root);
        refreshTimer = window.setTimeout(() => {
          if (token === activeViewToken && window.ScrollTrigger) {
            try { window.ScrollTrigger.refresh(); } catch { /* ignore */ }
          }
        }, 220);
      })
      .catch(() => {});
  }

  function bindMotionPrefWatcher() {
    if (motionPrefBound || !window.matchMedia) return;
    motionPrefBound = true;
    try {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      if (mq && mq.addEventListener) {
        mq.addEventListener('change', () => {
          const root = document.getElementById('app-root');
          if (root) enhanceView(root);
        });
      }
    } catch { /* ignore */ }
  }

  /* ------------------------------------------------------------------------
     6. Main View Enhancer (Replaces Generic 3D Spheres With CS Visuals)
     ------------------------------------------------------------------------ */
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

    currentEngine = prefersReducedMotion() ? 'static' : 'cs-svg-css';
    activeCleanups.push(initHeroCodeStudio(root));
    activeCleanups.push(initAlgoVisualizer(root));

    const counters = root.querySelectorAll('[data-count-to]');
    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      counters.forEach(animateCounter);
    } else {
      counterObs = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) { animateCounter(entry.target); obs.unobserve(entry.target); }
        });
      }, { threshold: 0.2 });
      counters.forEach((el) => {
        const rect = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
        if (rect && rect.top >= 0 && rect.top < (window.innerHeight || 800)) animateCounter(el);
        else counterObs.observe(el);
      });
    }

    const revealEls = root.querySelectorAll('.anim-reveal');
    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('is-in'));
    } else {
      revealObs = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) { entry.target.classList.add('is-in'); obs.unobserve(entry.target); }
        });
      }, { threshold: 0.06, rootMargin: '0px 0px -24px 0px' });
      revealEls.forEach((el) => revealObs.observe(el));
    }

    applyGsapMotion(root, token);

    if (window.CSHub.motion) window.CSHub.motion.applyPending(root);
  }

  window.CSHub.experience3d = {
    enhanceView,
    prefersReducedMotion,
    getHardwareSignals,
    getQualityTier,
    canUseWebGL: () => false, // intentionally replaced with lightweight CS SVG/CSS engine
    getActiveEngine: () => currentEngine
  };
})();
