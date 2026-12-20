/* ==========================================================================
   CS WORKSHOP HUB — EVENT BUS & DYNAMIC ACTION-RESPONSE ANIMATION MANAGER
   Central Pub/Sub hub so every successful data mutation automatically updates
   connected UI widgets and triggers meaningful 3D / motion feedback.
   Frontend-only ES6+ • Zero backend dependencies • Reduced-motion compliant.
   ========================================================================== */

window.CSHub = window.CSHub || {};

(function () {
  'use strict';

  const listeners = new Map();
  const pendingEffects = [];
  let recentEvents = [];

  function reducedMotion() {
    try {
      return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  }

  function on(eventName, handler) {
    if (!eventName || typeof handler !== 'function') return () => {};
    if (!listeners.has(eventName)) listeners.set(eventName, new Set());
    listeners.get(eventName).add(handler);
    return () => off(eventName, handler);
  }

  function off(eventName, handler) {
    const set = listeners.get(eventName);
    if (set) set.delete(handler);
  }

  function emit(eventName, payload = {}) {
    const record = { name: eventName, payload, ts: Date.now() };
    recentEvents.unshift(record);
    if (recentEvents.length > 40) recentEvents.length = 40;

    const exact = listeners.get(eventName);
    if (exact) {
      exact.forEach((fn) => {
        try { fn(payload, eventName); } catch { /* isolate listener failure */ }
      });
    }
    const wild = listeners.get('*');
    if (wild) {
      wild.forEach((fn) => {
        try { fn(payload, eventName); } catch { /* isolate listener failure */ }
      });
    }
    return record;
  }

  function getRecentEvents() {
    return recentEvents.slice();
  }

  /* ------------------------------------------------------------------------
     Motion Queue — Execute animations strictly AFTER confirmed state writes
     ------------------------------------------------------------------------ */
  function queue(effect) {
    if (!effect || !effect.type) return;
    pendingEffects.push(effect);
  }

  function pulseElement(el, cls = 'anim-card-flash', ms = 900) {
    if (!el || reducedMotion()) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    window.setTimeout(() => el.classList.remove(cls), ms);
  }

  function animateExit(el, callback, ms = 220) {
    if (!el || reducedMotion()) {
      if (typeof callback === 'function') callback();
      return;
    }
    el.classList.add('anim-card-exit');
    window.setTimeout(() => {
      if (typeof callback === 'function') callback();
    }, ms);
  }

  function burstParticles(originEl, count = 14) {
    if (reducedMotion() || typeof document === 'undefined') return;
    const rect = originEl && originEl.getBoundingClientRect
      ? originEl.getBoundingClientRect()
      : { left: window.innerWidth / 2, top: window.innerHeight * 0.35, width: 0, height: 0 };
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const colors = ['#2855C5', '#39B8D5', '#25836A', '#DCEBFA', '#14243A'];
    const layer = document.createElement('div');
    layer.className = 'celebrate-layer';
    layer.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < count; i++) {
      const p = document.createElement('span');
      p.className = 'celebrate-particle';
      const angle = (Math.PI * 2 * i) / count + (Math.random() * 0.3);
      const dist = 48 + Math.random() * 68;
      p.style.left = `${cx}px`;
      p.style.top = `${cy}px`;
      p.style.background = colors[i % colors.length];
      p.style.setProperty('--dx', `${Math.round(Math.cos(angle) * dist)}px`);
      p.style.setProperty('--dy', `${Math.round(Math.sin(angle) * dist - 18)}px`);
      layer.appendChild(p);
    }
    document.body.appendChild(layer);
    window.setTimeout(() => layer.remove(), 820);
  }

  function showAchievementToast(title, desc) {
    if (typeof document === 'undefined') return;
    const old = document.querySelector('.badge-unlock-toast');
    if (old) old.remove();
    const wrap = document.createElement('div');
    wrap.className = 'badge-unlock-toast';
    wrap.setAttribute('role', 'status');
    const esc = window.CSHub.utils ? window.CSHub.utils.esc : (s) => String(s || '');
    const icon = window.CSHub.icons ? window.CSHub.icons.icon : () => '';
    wrap.innerHTML = `
      <div class="badge-unlock-emblem emblem-3d">${icon('award', 20)}</div>
      <div>
        <div class="badge-unlock-kicker">Achievement Unlocked (Demo)</div>
        <div class="badge-unlock-title">${esc(title)}</div>
        ${desc ? `<div class="badge-unlock-desc">${esc(desc)}</div>` : ''}
      </div>
    `;
    document.body.appendChild(wrap);
    if (!reducedMotion()) burstParticles(wrap, 12);
    window.setTimeout(() => {
      wrap.classList.add('is-leaving');
      window.setTimeout(() => wrap.remove(), 320);
    }, 3600);
  }

  function applyPending(root) {
    if (!root || pendingEffects.length === 0) return;
    const batch = pendingEffects.splice(0, pendingEffects.length);
    batch.forEach((fx) => {
      if (fx.type === 'cardEnter' && fx.selector) {
        pulseElement(root.querySelector(fx.selector), 'anim-card-enter', 760);
      } else if (fx.type === 'cardFlash' && fx.selector) {
        pulseElement(root.querySelector(fx.selector), 'anim-card-flash', 900);
      } else if (fx.type === 'qrSuccess') {
        const frame = root.querySelector('.qr-frame');
        if (frame) {
          pulseElement(frame, 'qr-success-ring', 1100);
          burstParticles(frame, 14);
        }
      } else if (fx.type === 'mentorPulse') {
        const target = fx.selector ? root.querySelector(fx.selector) : root.querySelector('.mentor-card-3d');
        if (target) pulseElement(target, 'mentor-connect-pulse', 950);
      } else if (fx.type === 'celebrate') {
        const anchor = fx.selector ? root.querySelector(fx.selector) : root.querySelector('.podium-card--1, .challenge-emblem-box');
        burstParticles(anchor || root, fx.count || 16);
      } else if (fx.type === 'badgeUnlock') {
        showAchievementToast(fx.title, fx.desc);
      }
    });
  }

  function syncHeaderAndHero() {
    if (typeof document === 'undefined') return;
    // Notification badge bounce
    const dot = document.getElementById('notif-badge');
    if (dot && !dot.hidden) pulseElement(dot, 'notif-bounce', 520);

    // Sync live hero stats if currently visible
    const statsHost = document.getElementById('hero-live-stats');
    const eng = window.CSHub.engine;
    const st = window.CSHub.store;
    if (statsHost && st && eng) {
      const s = st.getState();
      const map = {
        workshops: eng.getPublishedWorkshops(false).length,
        projects: s.projects.length,
        learners: s.sampleUsers.length + s.registrationsLog.filter((r) => r.status !== 'Cancelled (Demo)').length,
        challenges: (s.challenges || []).length
      };
      statsHost.querySelectorAll('[data-hero-stat]').forEach((el) => {
        const key = el.dataset.heroStat;
        if (Object.prototype.hasOwnProperty.call(map, key)) {
          const next = map[key];
          if (String(el.textContent).trim() !== String(next)) {
            el.dataset.countTo = String(next);
            el.textContent = String(next);
            pulseElement(el, 'counter-pop', 480);
          }
        }
      });
    }

    // Sync floating live activity feed in hero if visible
    const feedHost = document.getElementById('hero-live-activity');
    if (feedHost && st && window.CSHub.utils) {
      const { esc } = window.CSHub.utils;
      const items = (st.getState().activityLog || []).slice(0, 2);
      if (items.length) {
        feedHost.innerHTML = items.map((a) => `
          <div class="hero-live-item">
            <span class="hero-float-dot"></span>
            <span class="hero-live-text">${esc(a.title)}</span>
          </div>
        `).join('');
        pulseElement(feedHost, 'anim-card-flash', 700);
      }
    }
  }

  // Automatic shared listeners wiring data events -> motion responses
  on('workshop:created', (p) => {
    queue({ type: 'cardEnter', selector: p && p.id ? `[data-ws-card-id="${p.id}"]` : null });
    syncHeaderAndHero();
  });
  on('workshop:updated', (p) => {
    queue({ type: 'cardFlash', selector: p && p.id ? `[data-ws-card-id="${p.id}"]` : null });
    syncHeaderAndHero();
  });
  on('workshop:published', (p) => {
    queue({ type: 'cardEnter', selector: p && p.id ? `[data-ws-card-id="${p.id}"]` : null });
    queue({ type: 'celebrate', selector: '.workflow-stepper', count: 12 });
    syncHeaderAndHero();
  });
  on('workshop:deleted', () => syncHeaderAndHero());
  on('registration:created', (p) => {
    queue({ type: 'cardFlash', selector: p && p.workshopId ? `[data-ws-card-id="${p.workshopId}"]` : null });
    syncHeaderAndHero();
  });
  on('registration:cancelled', (p) => {
    queue({ type: 'cardFlash', selector: p && p.workshopId ? `[data-ws-card-id="${p.workshopId}"]` : null });
    syncHeaderAndHero();
  });
  on('project:approved', (p) => {
    queue({ type: 'cardEnter', selector: p && p.id ? `[data-proj-card-id="${p.id}"]` : null });
    queue({ type: 'celebrate', selector: p && p.id ? `[data-proj-card-id="${p.id}"]` : null, count: 14 });
    syncHeaderAndHero();
  });
  on('project:created', (p) => {
    queue({ type: 'cardEnter', selector: p && p.id ? `[data-proj-card-id="${p.id}"]` : null });
    syncHeaderAndHero();
  });
  on('challenge:submitted', () => {
    queue({ type: 'celebrate', count: 14 });
    syncHeaderAndHero();
  });
  on('challenge:judged', (p) => {
    if (p && p.isWinner) queue({ type: 'celebrate', count: 20 });
    syncHeaderAndHero();
  });
  on('attendance:checked-in', () => {
    queue({ type: 'qrSuccess' });
    syncHeaderAndHero();
  });
  on('mentor:requested', () => {
    queue({ type: 'mentorPulse' });
    syncHeaderAndHero();
  });
  on('score:updated', () => {
    syncHeaderAndHero();
  });
  on('achievement:unlocked', (p) => {
    if (p && p.title) queue({ type: 'badgeUnlock', title: p.title, desc: p.desc });
  });
  on('notification:created', () => syncHeaderAndHero());
  on('notification:read', () => syncHeaderAndHero());
  on('notification:deleted', () => syncHeaderAndHero());
  on('state:reset', () => {
    recentEvents = [];
    pendingEffects.length = 0;
  });

  window.CSHub.events = { on, off, emit, getRecentEvents };
  window.CSHub.motion = {
    reducedMotion,
    queue,
    applyPending,
    pulseElement,
    animateExit,
    burstParticles,
    showAchievementToast,
    syncHeaderAndHero
  };
})();
