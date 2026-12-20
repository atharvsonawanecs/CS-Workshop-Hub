/* ==========================================================================
   CS WORKSHOP HUB — THREE.JS WEBGL HERO, GSAP CONTEXT & RUNTIME FPS FALLBACK
   Second-pass hardened lifecycle:
   - Multi-signal capability tiering (cores, memory when exposed, saveData,
     effectiveType, fine hover pointer, software WebGL renderer detection)
   - Never penalizes Safari / Apple Silicon / Intel Macs for missing deviceMemory
   - Live runtime FPS monitor downgrades Three.js → Canvas 3D if <26 FPS sustained
   - Proper WebGL context-loss recovery (restarts Canvas 3D fallback loop!)
   - Official gsap.context() + revert() + debounced ScrollTrigger.refresh()
   - Zero duplicate rAF loops, zero stale listener leaks, zero orbital clipping
   ========================================================================== */

window.CSHub = window.CSHub || {};

(function () {
  'use strict';

  const THREE_CDN = 'https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js';
  const GSAP_CDN = 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js';
  const ST_CDN = 'https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/ScrollTrigger.min.js';

  const scriptCache = new Map();
  let activeCleanup = null;
  let activeViewToken = 0;
  let tiltBound = false;
  let motionPrefBound = false;
  let revealObs = null;
  let counterObs = null;
  let gsapCtx = null;
  let refreshTimer = null;
  let runtimeDowngraded = false;
  let currentEngine = 'canvas'; // 'three' | 'canvas' | 'static'
  let pulseBoost = 0;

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

  function isSaveDataOrSlowNet() {
    try {
      const conn = navigator && (navigator.connection || navigator.mozConnection || navigator.webkitConnection);
      if (!conn) return false;
      return Boolean(conn.saveData || conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g');
    } catch {
      return false;
    }
  }

  function getHardwareSignals() {
    const cores = (navigator && typeof navigator.hardwareConcurrency === 'number') ? navigator.hardwareConcurrency : null;
    const mem = (navigator && typeof navigator.deviceMemory === 'number') ? navigator.deviceMemory : null;
    const fineHover = hasFineHoverPointer();
    const saveData = isSaveDataOrSlowNet();
    const width = window.innerWidth || 1024;
    return { cores, mem, fineHover, saveData, width };
  }

  function getQualityTier() {
    if (prefersReducedMotion()) return 'static';
    if (runtimeDowngraded) return 'low';
    const sig = getHardwareSignals();
    // Constrained hardware / network signals (does NOT rely solely on screen width!)
    if (sig.saveData || (sig.cores !== null && sig.cores <= 2) || (sig.mem !== null && sig.mem <= 2)) {
      return 'low';
    }
    // Coarse-pointer phones use lightweight Canvas 3D
    if (!sig.fineHover && sig.width < 768) {
      return 'low';
    }
    // Mid-range tablets / 4-GB RAM laptops (note: Safari omits deviceMemory so null is NOT penalized)
    if (!sig.fineHover || (sig.mem !== null && sig.mem <= 4) || (sig.cores !== null && sig.cores <= 3)) {
      return 'medium';
    }
    return 'high';
  }

  function isLowPowerDevice() {
    const tier = getQualityTier();
    return tier === 'low' || tier === 'medium' || tier === 'static';
  }

  function canUseWebGL() {
    if (getQualityTier() !== 'high') return false;
    try {
      const test = document.createElement('canvas');
      const gl = window.WebGLRenderingContext && (test.getContext('webgl2') || test.getContext('webgl'));
      if (!gl) return false;
      // Reject known CPU software rasterizers (keep smooth Canvas 3D instead!)
      let softwareRenderer = false;
      try {
        const dbg = gl.getExtension && gl.getExtension('WEBGL_debug_renderer_info');
        if (dbg && gl.getParameter) {
          const rStr = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
          softwareRenderer = /swiftshader|llvmpipe|software|microsoft basic render/i.test(rStr);
        }
      } catch { /* ignore privacy-blocked debug info */ }
      const ext = gl.getExtension && gl.getExtension('WEBGL_lose_context');
      if (ext && ext.loseContext) ext.loseContext();
      return !softwareRenderer;
    } catch {
      return false;
    }
  }

  function loadScriptOnce(url, isReady, timeoutMs = 4500) {
    if (typeof isReady === 'function' && isReady()) return Promise.resolve(true);
    if (typeof document === 'undefined' || typeof navigator === 'undefined' || navigator.onLine === false) {
      return Promise.resolve(false);
    }
    if (scriptCache.has(url)) return scriptCache.get(url);

    const p = new Promise((resolve) => {
      let settled = false;
      const done = (ok) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (!ok) scriptCache.delete(url);
        resolve(ok);
      };
      const timer = window.setTimeout(() => done(false), timeoutMs);
      const s = document.createElement('script');
      s.src = url;
      s.async = true;
      s.crossOrigin = 'anonymous';
      s.onload = () => done(typeof isReady === 'function' ? Boolean(isReady()) : true);
      s.onerror = () => {
        try { s.remove(); } catch { /* ignore */ }
        done(false);
      };
      document.head.appendChild(s);
    });
    scriptCache.set(url, p);
    return p;
  }

  function updateEngineBadge(stage, label) {
    const el = stage ? stage.querySelector('#hero-engine-badge') : document.getElementById('hero-engine-badge');
    if (el) el.textContent = label;
  }

  /* ------------------------------------------------------------------------
     1A. Pure-JS HTML5 Canvas 3D Projection (Responsive, Zero Clipping)
     ------------------------------------------------------------------------ */
  function initHeroCanvasFallback(canvas) {
    if (!canvas) return () => {};
    const ctx = canvas.getContext && canvas.getContext('2d');
    if (!ctx) return () => {};

    const tier = getQualityTier();
    const reduced = tier === 'static';
    const lowPower = tier === 'low' || tier === 'medium';
    const NODE_COUNT = tier === 'low' ? 18 : (tier === 'medium' ? 24 : 34);
    const RING_PTS = tier === 'low' ? 36 : 48;
    const BASE_RADIUS = 196;
    const FOCAL = 460;

    const nodes = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < NODE_COUNT; i++) {
      const y = 1 - (i / Math.max(1, NODE_COUNT - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i;
      const radius = 112 + (i % 3) * 24;
      nodes.push({
        x: Math.cos(theta) * r * radius,
        y: y * radius * 0.84,
        z: Math.sin(theta) * r * radius,
        size: i % 5 === 0 ? 5.0 : (i % 3 === 0 ? 3.7 : 2.5),
        color: i % 6 === 0 ? '#39B8D5' : (i % 4 === 0 ? '#25836A' : (i % 2 === 0 ? '#DCEBFA' : '#6089E0'))
      });
    }

    const rings = [
      { radius: 162, tiltX: 0.42, tiltZ: -0.22, color: 'rgba(57, 184, 213, 0.36)', speed: 0.0022 },
      { radius: 138, tiltX: -0.78, tiltZ: 0.48, color: 'rgba(220, 235, 250, 0.25)', speed: -0.0017 },
      { radius: BASE_RADIUS, tiltX: 1.05, tiltZ: 0.14, color: 'rgba(40, 85, 197, 0.38)', speed: 0.0011 }
    ];

    const particles = [];
    const pCount = tier === 'low' ? 18 : (tier === 'medium' ? 30 : 48);
    for (let i = 0; i < pCount; i++) {
      particles.push({
        x: (Math.random() - 0.5) * 460,
        y: (Math.random() - 0.5) * 340,
        z: (Math.random() - 0.5) * 380,
        r: Math.random() * 1.4 + 0.5
      });
    }

    let width = 0, height = 0, sceneScale = 1;
    let rotY = 0.4, rotX = 0.22, targetRotX = 0.22, dragVelY = 0;
    let isDragging = false, lastX = 0, lastY = 0, scrollTilt = 0;
    let isVisible = true, rafId = null, stopped = false;

    function project(x, y, z, rx, ry) {
      const cy = Math.cos(ry), sy = Math.sin(ry);
      const x1 = x * cy - z * sy, z1 = x * sy + z * cy;
      const cx = Math.cos(rx), sx = Math.sin(rx);
      const y2 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
      const scale = (FOCAL / (FOCAL + z2 + 120)) * sceneScale;
      return { sx: width / 2 + x1 * scale, sy: height / 2 + y2 * scale, z: z2, scale };
    }

    function drawFrame() {
      if (!width || !height) return;
      ctx.clearRect(0, 0, width, height);
      const cx = width / 2, cy = height / 2;

      const glow = ctx.createRadialGradient(cx, cy, 10 * sceneScale, cx, cy, Math.min(width, height) * 0.5);
      glow.addColorStop(0, 'rgba(40, 85, 197, 0.34)');
      glow.addColorStop(0.45, 'rgba(57, 184, 213, 0.14)');
      glow.addColorStop(1, 'rgba(20, 36, 58, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = 'rgba(220, 235, 250, 0.32)';
      for (const p of particles) {
        const pr = project(p.x, p.y, p.z, rotX * 0.35 + scrollTilt, rotY * 0.3);
        ctx.beginPath();
        ctx.arc(pr.sx, pr.sy, Math.max(0.5, p.r * pr.scale), 0, Math.PI * 2);
        ctx.fill();
      }

      for (const ring of rings) {
        ctx.beginPath();
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = Math.max(0.9, 1.25 * sceneScale);
        for (let i = 0; i <= RING_PTS; i++) {
          const ang = (i / RING_PTS) * Math.PI * 2;
          const x0 = Math.cos(ang) * ring.radius, z0 = Math.sin(ang) * ring.radius;
          const y0 = Math.sin(ang) * ring.radius * Math.sin(ring.tiltX);
          const zr = z0 * Math.cos(ring.tiltX);
          const xr = x0 * Math.cos(ring.tiltZ) - y0 * Math.sin(ring.tiltZ);
          const yr = x0 * Math.sin(ring.tiltZ) + y0 * Math.cos(ring.tiltZ);
          const pr = project(xr, yr, zr, rotX + scrollTilt, rotY + ring.speed * 60);
          if (i === 0) ctx.moveTo(pr.sx, pr.sy);
          else ctx.lineTo(pr.sx, pr.sy);
        }
        ctx.stroke();
      }

      const coreR = Math.min(width, height) * (0.145 + pulseBoost * 0.022);
      const coreGrad = ctx.createRadialGradient(cx - coreR * 0.3, cy - coreR * 0.3, 3, cx, cy, coreR);
      coreGrad.addColorStop(0, '#DCEBFA');
      coreGrad.addColorStop(0.4, '#39B8D5');
      coreGrad.addColorStop(0.8, '#2855C5');
      coreGrad.addColorStop(1, '#14243A');
      ctx.beginPath();
      ctx.arc(cx, cy, coreR, 0, Math.PI * 2);
      ctx.fillStyle = coreGrad;
      ctx.globalAlpha = 0.88;
      ctx.fill();
      ctx.globalAlpha = 1;

      const projected = nodes.map((n) => ({ ...project(n.x, n.y, n.z, rotX + scrollTilt, rotY), orig: n }));
      ctx.lineWidth = Math.max(0.6, 0.9 * sceneScale);
      const threshold = (lowPower ? 74 : 92) * sceneScale;
      for (let i = 0; i < projected.length; i++) {
        for (let j = i + 1; j < projected.length; j++) {
          const a = projected[i], b = projected[j];
          const dist = Math.hypot(a.sx - b.sx, a.sy - b.sy);
          if (dist < threshold) {
            ctx.strokeStyle = `rgba(220, 235, 250, ${((1 - dist / threshold) * 0.32).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.stroke();
          }
        }
      }

      projected.sort((a, b) => b.z - a.z);
      for (const p of projected) {
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, Math.max(1.3, p.orig.size * p.scale * 1.2), 0, Math.PI * 2);
        ctx.fillStyle = p.orig.color;
        ctx.globalAlpha = Math.max(0.32, Math.min(1, 0.55 + p.scale * 0.55));
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      width = rect.width;
      height = rect.height;
      sceneScale = Math.max(0.54, Math.min(1.18, Math.min(width, height) / 360));
      const dprCap = tier === 'low' ? 1 : (tier === 'medium' ? 1.5 : 2);
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawFrame();
    }

    function tick() {
      if (stopped || !isVisible) { rafId = null; return; }
      pulseBoost *= 0.92;
      if (!isDragging) {
        rotY += 0.0042 + dragVelY + pulseBoost * 0.018;
        dragVelY *= 0.93;
        rotX += (targetRotX - rotX) * 0.05;
      }
      drawFrame();
      rafId = requestAnimationFrame(tick);
    }

    const onDown = (e) => { isDragging = true; lastX = e.clientX; lastY = e.clientY; };
    const onMove = (e) => {
      if (isDragging) {
        const dx = e.clientX - lastX, dy = e.clientY - lastY;
        rotY += dx * 0.008;
        dragVelY = dx * 0.0012;
        rotX = Math.max(-0.9, Math.min(0.9, rotX + dy * 0.005));
        targetRotX = rotX;
        lastX = e.clientX;
        lastY = e.clientY;
        if (reduced) drawFrame();
      } else if (!reduced && hasFineHoverPointer()) {
        const rect = canvas.getBoundingClientRect();
        if (rect.width && rect.height) {
          targetRotX = 0.22 + ((e.clientY - rect.top) / rect.height - 0.5) * 0.32;
        }
      }
    };
    const onUp = () => { isDragging = false; };
    const onScroll = () => { if (!reduced) scrollTilt = Math.min(0.32, (window.scrollY || 0) * 0.0005); };
    const onVis = () => {
      isVisible = !document.hidden;
      if (!isVisible && rafId) { cancelAnimationFrame(rafId); rafId = null; }
      else if (isVisible && !reduced && !stopped && !rafId) rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVis);
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });

    let obs = null;
    if ('IntersectionObserver' in window) {
      obs = new IntersectionObserver((entries) => {
        isVisible = Boolean(entries[0] && entries[0].isIntersecting) && !document.hidden;
        if (isVisible && !reduced && !stopped && !rafId) rafId = requestAnimationFrame(tick);
      }, { threshold: 0.05 });
      obs.observe(canvas);
    }

    resize();
    if (!reduced) rafId = requestAnimationFrame(tick);

    return function cleanup() {
      stopped = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (obs) obs.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }

  /* ------------------------------------------------------------------------
     1B. Real Three.js WebGL + Runtime FPS Downgrade + Context-Loss Recovery
     ------------------------------------------------------------------------ */
  function initThreeHeroUniverse(stage, fallbackCanvas, onFallbackNeeded) {
    const THREE = window.THREE;
    if (!THREE || !stage) return null;

    const webglCanvas = document.createElement('canvas');
    webglCanvas.id = 'hero-webgl-canvas';
    webglCanvas.className = 'hero-3d-canvas';
    webglCanvas.setAttribute('aria-label', 'Interactive Three.js 3D Innovation Universe');

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: webglCanvas, antialias: true, alpha: true, powerPreference: 'default' });
    } catch {
      return null;
    }

    stage.insertBefore(webglCanvas, fallbackCanvas.nextSibling);

    const rect = stage.getBoundingClientRect();
    const width = Math.max(240, rect.width || 480);
    const height = Math.max(220, rect.height || 360);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.25, 6.4);

    const ambient = new THREE.AmbientLight(0xdcebfa, 0.72);
    const keyLight = new THREE.DirectionalLight(0x39b8d5, 1.3);
    keyLight.position.set(4, 3, 5);
    const fillLight = new THREE.PointLight(0x2855c5, 1.8, 18);
    fillLight.position.set(-4, -2, 3);
    scene.add(ambient, keyLight, fillLight);

    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const coreGeo = new THREE.IcosahedronGeometry(0.92, 1);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x2855c5, emissive: 0x0f254d, metalness: 0.45, roughness: 0.28, flatShading: true
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    const wireGeo = new THREE.IcosahedronGeometry(1.16, 1);
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x39b8d5, wireframe: true, transparent: true, opacity: 0.34 });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    rootGroup.add(coreMesh, wireMesh);

    const ringDefs = [
      { r: 1.9, tube: 0.016, color: 0x39b8d5, op: 0.62, rx: 1.15, ry: 0.2 },
      { r: 2.2, tube: 0.012, color: 0xdcebfa, op: 0.38, rx: -0.78, ry: 0.65 },
      { r: 2.48, tube: 0.014, color: 0x2855c5, op: 0.56, rx: 0.42, ry: -0.45 }
    ];
    const disposables = [coreGeo, coreMat, wireGeo, wireMat];
    const ringMeshes = ringDefs.map((rd) => {
      const g = new THREE.TorusGeometry(rd.r, rd.tube, 12, 96);
      const m = new THREE.MeshBasicMaterial({ color: rd.color, transparent: true, opacity: rd.op });
      const mesh = new THREE.Mesh(g, m);
      mesh.rotation.set(rd.rx, rd.ry, 0);
      rootGroup.add(mesh);
      disposables.push(g, m);
      return mesh;
    });

    const nodeCount = 34;
    const nodeGeo = new THREE.SphereGeometry(0.068, 12, 12);
    const matCyan = new THREE.MeshBasicMaterial({ color: 0x39b8d5 });
    const matGreen = new THREE.MeshBasicMaterial({ color: 0x25836a });
    const matSky = new THREE.MeshBasicMaterial({ color: 0xdcebfa });
    const matBlue = new THREE.MeshBasicMaterial({ color: 0x6089e0 });
    disposables.push(nodeGeo, matCyan, matGreen, matSky, matBlue);

    const nodePositions = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < nodeCount; i++) {
      const y = 1 - (i / Math.max(1, nodeCount - 1)) * 2;
      const rr = Math.sqrt(Math.max(0, 1 - y * y));
      const th = golden * i;
      const rad = 1.58 + (i % 3) * 0.3;
      const pos = new THREE.Vector3(Math.cos(th) * rr * rad, y * rad * 0.84, Math.sin(th) * rr * rad);
      nodePositions.push(pos);
      const mat = i % 6 === 0 ? matCyan : (i % 4 === 0 ? matGreen : (i % 2 === 0 ? matSky : matBlue));
      const sp = new THREE.Mesh(nodeGeo, mat);
      sp.position.copy(pos);
      if (i % 5 === 0) sp.scale.setScalar(1.38);
      rootGroup.add(sp);
    }

    const lineVerts = [];
    for (let i = 0; i < nodePositions.length; i++) {
      for (let j = i + 1; j < nodePositions.length; j++) {
        if (nodePositions[i].distanceTo(nodePositions[j]) < 1.25) {
          lineVerts.push(
            nodePositions[i].x, nodePositions[i].y, nodePositions[i].z,
            nodePositions[j].x, nodePositions[j].y, nodePositions[j].z
          );
        }
      }
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(lineVerts, 3));
    const lineMat = new THREE.LineBasicMaterial({ color: 0xdcebfa, transparent: true, opacity: 0.24 });
    rootGroup.add(new THREE.LineSegments(lineGeo, lineMat));
    disposables.push(lineGeo, lineMat);

    const pCount = 130;
    const pArr = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pArr[i * 3] = (Math.random() - 0.5) * 9;
      pArr[i * 3 + 1] = (Math.random() - 0.5) * 6;
      pArr[i * 3 + 2] = (Math.random() - 0.5) * 6;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
    const pMat = new THREE.PointsMaterial({ color: 0xdcebfa, size: 0.036, transparent: true, opacity: 0.5 });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);
    disposables.push(pGeo, pMat);

    let rotY = 0.2, rotX = 0.16, targetX = 0, targetY = 0, dragVel = 0;
    let dragging = false, lastX = 0, lastY = 0, isVisible = true, stopped = false, rafId = null;
    // Runtime FPS sampler (auto-downgrades if sustained <26 FPS!)
    let lastTs = 0, slowFrames = 0, sampleFrames = 0;

    const resize = () => {
      const r = stage.getBoundingClientRect();
      if (!r.width || !r.height) return;
      camera.aspect = r.width / r.height;
      camera.updateProjectionMatrix();
      renderer.setSize(r.width, r.height, false);
    };
    const onDown = (e) => { dragging = true; lastX = e.clientX; lastY = e.clientY; };
    const onMove = (e) => {
      if (dragging) {
        const dx = e.clientX - lastX, dy = e.clientY - lastY;
        rotY += dx * 0.008;
        dragVel = dx * 0.0014;
        rotX = Math.max(-0.85, Math.min(0.85, rotX + dy * 0.006));
        lastX = e.clientX;
        lastY = e.clientY;
      } else if (hasFineHoverPointer()) {
        const r = stage.getBoundingClientRect();
        if (r.width && r.height) {
          targetX = ((e.clientX - r.left) / r.width - 0.5) * 0.7;
          targetY = -((e.clientY - r.top) / r.height - 0.5) * 0.45;
        }
      }
    };
    const onUp = () => { dragging = false; };
    const onScroll = () => { camera.position.z = 6.4 + Math.min(1.0, (window.scrollY || 0) * 0.0014); };
    const onVis = () => {
      isVisible = !document.hidden;
      lastTs = 0;
      if (!isVisible && rafId) { cancelAnimationFrame(rafId); rafId = null; }
      else if (isVisible && !stopped && !rafId) rafId = requestAnimationFrame(render);
    };

    const cleanup = () => {
      stopped = true;
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      if (obs) obs.disconnect();
      webglCanvas.removeEventListener('webglcontextlost', onContextLost);
      webglCanvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVis);
      disposables.forEach((d) => { try { d.dispose(); } catch { /* ignore */ } });
      try {
        if (renderer.forceContextLoss) renderer.forceContextLoss();
        renderer.dispose();
      } catch { /* ignore */ }
      webglCanvas.remove();
      fallbackCanvas.hidden = false;
    };

    const onContextLost = (e) => {
      e.preventDefault();
      cleanup();
      if (typeof onFallbackNeeded === 'function') onFallbackNeeded('Canvas 3D (Recovered) • Drag');
    };

    webglCanvas.addEventListener('webglcontextlost', onContextLost);
    webglCanvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVis);

    let obs = null;
    if ('IntersectionObserver' in window) {
      obs = new IntersectionObserver((entries) => {
        isVisible = Boolean(entries[0] && entries[0].isIntersecting) && !document.hidden;
        lastTs = 0;
        if (isVisible && !stopped && !rafId) rafId = requestAnimationFrame(render);
      }, { threshold: 0.05 });
      obs.observe(stage);
    }

    function render(ts) {
      if (stopped || !isVisible) { rafId = null; return; }
      if (lastTs > 0) {
        const dt = ts - lastTs;
        if (dt > 0 && dt < 250) {
          sampleFrames++;
          if (dt > 38) slowFrames++;
          if (sampleFrames >= 60) {
            if (slowFrames >= 38) {
              runtimeDowngraded = true;
              cleanup();
              if (typeof onFallbackNeeded === 'function') onFallbackNeeded('Canvas 3D (Auto-Optimized)');
              return;
            }
            sampleFrames = 0;
            slowFrames = 0;
          }
        }
      }
      lastTs = ts || 0;

      pulseBoost *= 0.92;
      if (!dragging) {
        rotY += 0.0042 + dragVel + pulseBoost * 0.018;
        dragVel *= 0.93;
      }
      rootGroup.rotation.y = rotY;
      rootGroup.rotation.x = rotX + pulseBoost * 0.1;
      coreMesh.rotation.y -= 0.005;
      wireMesh.rotation.y += 0.003;
      coreMesh.scale.setScalar(1 + pulseBoost * 0.14);
      ringMeshes[0].rotation.z += 0.0032;
      ringMeshes[1].rotation.z -= 0.0024;
      ringMeshes[2].rotation.x += 0.0014;
      particles.rotation.y += 0.0007;

      camera.position.x += (targetX - camera.position.x) * 0.05;
      camera.position.y += (0.25 + targetY - camera.position.y) * 0.05;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(render);
    }

    fallbackCanvas.hidden = true;
    currentEngine = 'three';
    updateEngineBadge(stage, 'Three.js WebGL • Drag to Rotate');
    rafId = requestAnimationFrame(render);

    return cleanup;
  }

  /* ------------------------------------------------------------------------
     2. Touch-Safe CSS 3D Card Tilt (Fine Hover Pointer Only)
     ------------------------------------------------------------------------ */
  function bindTiltCards() {
    if (tiltBound || prefersReducedMotion()) return;
    tiltBound = true;

    let activeCard = null;
    const clearTilt = () => {
      if (activeCard) {
        activeCard.style.transform = '';
        activeCard = null;
      }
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
      const rx = (0.5 - py) * 5.2;
      const ry = (px - 0.5) * 5.2;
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
     3. Cancellable Scroll-Triggered Numeric Counters
     ------------------------------------------------------------------------ */
  function animateCounter(el) {
    const raw = el.dataset.countTo;
    if (raw === undefined || raw === '') return;
    const target = Number(raw);
    const suffix = el.dataset.countSuffix || '';
    if (el._counterRaf) {
      cancelAnimationFrame(el._counterRaf);
      el._counterRaf = null;
    }
    if (!Number.isFinite(target) || prefersReducedMotion()) {
      el.textContent = `${raw}${suffix}`;
      return;
    }
    const dur = 640;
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
     4. GSAP Context + ScrollTrigger (Scoped Cleanup & Refresh)
     ------------------------------------------------------------------------ */
  function revertGsapContext() {
    if (refreshTimer) { clearTimeout(refreshTimer); refreshTimer = null; }
    if (gsapCtx) {
      try { gsapCtx.revert(); } catch { /* ignore */ }
      gsapCtx = null;
    }
    if (window.ScrollTrigger) {
      try { window.ScrollTrigger.getAll().forEach((tr) => tr.kill()); } catch { /* ignore */ }
    }
  }

  function applyGsapMotion(root, token) {
    if (prefersReducedMotion() || isLowPowerDevice()) return;
    loadScriptOnce(GSAP_CDN, () => Boolean(window.gsap))
      .then((ok) => {
        if (!ok || token !== activeViewToken) return false;
        return loadScriptOnce(ST_CDN, () => Boolean(window.ScrollTrigger));
      })
      .then((ok) => {
        if (!ok || token !== activeViewToken || !window.gsap || !window.ScrollTrigger) return;
        const gsap = window.gsap;
        const ST = window.ScrollTrigger;
        gsap.registerPlugin(ST);
        revertGsapContext();

        gsapCtx = gsap.context(() => {
          const heroRing = root.querySelector('.hero-depth-ring');
          if (heroRing) {
            gsap.to(heroRing, {
              y: 80,
              rotation: 16,
              ease: 'none',
              scrollTrigger: { trigger: root.querySelector('.hero') || root, start: 'top top', end: 'bottom top', scrub: true }
            });
          }

          const feedItems = root.querySelectorAll('.activity-feed-item');
          if (feedItems.length) {
            gsap.from(feedItems, {
              x: -14, opacity: 0, duration: 0.4, stagger: 0.055, ease: 'power2.out', clearProps: 'transform,opacity',
              scrollTrigger: { trigger: feedItems[0].parentElement, start: 'top 90%', once: true }
            });
          }

          const journeySteps = root.querySelectorAll('.journey-step');
          if (journeySteps.length) {
            gsap.from(journeySteps, {
              y: 10, opacity: 0, duration: 0.34, stagger: 0.04, ease: 'power2.out', clearProps: 'transform,opacity',
              scrollTrigger: { trigger: journeySteps[0].parentElement, start: 'top 90%', once: true }
            });
          }
        }, root);

        refreshTimer = window.setTimeout(() => {
          if (token === activeViewToken && window.ScrollTrigger) {
            try { window.ScrollTrigger.refresh(); } catch { /* ignore */ }
          }
        }, 250);
      })
      .catch(() => { /* silently remain on CSS/IO fallback */ });
  }

  /* ------------------------------------------------------------------------
     5. Live Event Pulse & OS Reduced-Motion Change Listener
     ------------------------------------------------------------------------ */
  if (window.CSHub.events) {
    window.CSHub.events.on('*', (payload, name) => {
      if (['workshop:published', 'workshop:created', 'registration:created', 'project:approved', 'challenge:submitted', 'attendance:checked-in', 'achievement:unlocked'].includes(name)) {
        pulseBoost = 1;
      }
    });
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
    } catch { /* ignore older browsers */ }
  }

  /* ------------------------------------------------------------------------
     6. Main View Enhancer
     ------------------------------------------------------------------------ */
  function enhanceView(root) {
    if (!root) return;
    activeViewToken += 1;
    const token = activeViewToken;

    if (activeCleanup) {
      activeCleanup();
      activeCleanup = null;
    }
    if (counterObs) {
      counterObs.disconnect();
      counterObs = null;
    }
    if (revealObs) {
      revealObs.disconnect();
      revealObs = null;
    }
    revertGsapContext();

    bindMotionPrefWatcher();
    bindTiltCards();

    const canvas = root.querySelector('#hero-3d-canvas');
    const stage = root.querySelector('.hero-3d-stage');
    if (canvas && stage) {
      const tier = getQualityTier();
      if (tier === 'static') {
        currentEngine = 'static';
        updateEngineBadge(stage, 'Static 3D • Reduced Motion');
        activeCleanup = initHeroCanvasFallback(canvas);
      } else {
        currentEngine = 'canvas';
        updateEngineBadge(stage, tier === 'low' ? 'Canvas 3D (Lite) • Drag' : 'Canvas 3D • Drag to Rotate');
        let fallbackStop = initHeroCanvasFallback(canvas);
        activeCleanup = () => { if (fallbackStop) fallbackStop(); };

        if (canUseWebGL()) {
          loadScriptOnce(THREE_CDN, () => Boolean(window.THREE)).then((ok) => {
            if (!ok || token !== activeViewToken || !document.body.contains(stage)) return;
            const restartCanvas = (label) => {
              if (token !== activeViewToken || !document.body.contains(stage)) return;
              currentEngine = 'canvas';
              updateEngineBadge(stage, label || 'Canvas 3D • Drag to Rotate');
              const restarted = initHeroCanvasFallback(canvas);
              fallbackStop = restarted;
              activeCleanup = () => { if (fallbackStop) fallbackStop(); };
            };
            const threeStop = initThreeHeroUniverse(stage, canvas, restartCanvas);
            if (threeStop) {
              if (fallbackStop) { fallbackStop(); fallbackStop = null; }
              activeCleanup = threeStop;
            }
          });
        }
      }
    }

    const counters = root.querySelectorAll('[data-count-to]');
    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      counters.forEach(animateCounter);
    } else {
      counterObs = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            obs.unobserve(entry.target);
          }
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
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            obs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.06, rootMargin: '0px 0px -30px 0px' });
      revealEls.forEach((el) => revealObs.observe(el));
    }

    applyGsapMotion(root, token);

    if (window.CSHub.motion) {
      window.CSHub.motion.applyPending(root);
    }
  }

  window.CSHub.experience3d = {
    enhanceView,
    initHeroUniverse: initHeroCanvasFallback,
    prefersReducedMotion,
    getHardwareSignals,
    getQualityTier,
    canUseWebGL,
    getActiveEngine: () => currentEngine
  };
})();
