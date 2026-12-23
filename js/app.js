/* ==========================================================================
   CS WORKSHOP HUB — MAIN APPLICATION SHELL & HASH ROUTER
   ========================================================================== */

window.CSHub = window.CSHub || {};

(function () {
  'use strict';

  const store = window.CSHub.store;
  const pub = window.CSHub.publicViews;
  const dash = window.CSHub.dashboards;
  const modals = window.CSHub.modals;
  const { icon, brandMark } = window.CSHub.icons;
  const { esc, toast, closeModal, confirmAction } = window.CSHub.utils;

  const ROUTES = [
    'home', 'ai-finder', 'workshops', 'calendar', 'reminders', 'innovation',
    'arena', 'leaderboard', 'timeline', 'qr', 'mentors', 'projects',
    'innovation-wall', 'community', 'network', 'learning-hub', 'announcements', 'about',
    'contact', 'login', 'dashboard'
  ];

  let currentRoute = 'home';

  function updateHeaderActive() {
    document.querySelectorAll('[data-nav-link]').forEach((el) => {
      const active = el.dataset.navLink === currentRoute;
      el.classList.toggle('is-active', active);
      if (active) el.setAttribute('aria-current', 'page');
      else el.removeAttribute('aria-current');
    });
    const loginBtn = document.getElementById('header-login-btn');
    if (loginBtn) {
      const role = store.getState().session.role;
      if (role) {
        loginBtn.innerHTML = `${icon('user', 14)} ${esc(role.toUpperCase())} Hub`;
        loginBtn.dataset.nav = 'dashboard';
      } else {
        loginBtn.innerHTML = `${icon('logIn', 14)} Login`;
        loginBtn.dataset.nav = 'login';
      }
    }
    store.updateNotifBadge();
  }

  function updateCompareDock() {
    const dock = document.getElementById('compare-dock');
    if (!dock) return;
    const count = store.getState().compareList.length;
    if (count === 0) {
      dock.hidden = true;
      return;
    }
    dock.hidden = false;
    dock.innerHTML = `
      <span class="text-sm fw-600">${icon('columns', 15)} ${count}/3 selected to compare</span>
      <button type="button" class="btn btn-primary btn-xs" id="dock-open-compare">Compare Now</button>
      <button type="button" class="btn btn-secondary btn-xs" id="dock-clear-compare">Clear</button>
    `;
    dock.querySelector('#dock-open-compare').addEventListener('click', () => modals.openCompareModal());
    dock.querySelector('#dock-clear-compare').addEventListener('click', () => {
      store.getState().compareList = [];
      store.save();
      updateCompareDock();
      rerender();
    });
  }

  let lastFocusedBeforeDrawer = null;

  function toggleMobileDrawer(open) {
    const dr = document.getElementById('mobile-drawer');
    const tog = document.getElementById('menu-toggle');
    if (!dr || !tog) return;
    if (open) {
      lastFocusedBeforeDrawer = document.activeElement;
    }
    dr.classList.toggle('is-open', open);
    dr.setAttribute('aria-hidden', open ? 'false' : 'true');
    tog.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) {
      const closeBtn = document.getElementById('drawer-close');
      if (closeBtn) closeBtn.focus();
    } else if (lastFocusedBeforeDrawer && typeof lastFocusedBeforeDrawer.focus === 'function') {
      lastFocusedBeforeDrawer.focus();
      lastFocusedBeforeDrawer = null;
    }
  }

  function rerender(preserveFocus = false, focusSelector = null) {
    const main = document.getElementById('app-root');
    if (!main) return;

    let caretPos = null;
    if (preserveFocus && focusSelector) {
      const prev = main.querySelector(focusSelector);
      if (prev && typeof prev.selectionStart === 'number') caretPos = prev.selectionStart;
    }

    let html = '';
    switch (currentRoute) {
      case 'home': html = pub.renderHome(); break;
      case 'ai-finder': html = pub.renderAiFinder(); break;
      case 'workshops': html = pub.renderWorkshops(); break;
      case 'calendar':
      case 'reminders':
        if (window.CSHub.calendar) {
          if (currentRoute === 'reminders') window.CSHub.calendar.ui.view = 'reminders';
          html = window.CSHub.calendar.renderCalendarPage();
        } else {
          html = pub.renderWorkshops();
        }
        break;
      case 'innovation':
      case 'arena':
      case 'leaderboard':
      case 'timeline':
      case 'qr':
        if (window.CSHub.innovation) {
          if (currentRoute !== 'innovation') window.CSHub.innovation.ui.hubTab = currentRoute;
          html = window.CSHub.innovation.renderInnovationHub();
        } else {
          html = pub.renderInnovationWall();
        }
        break;
      case 'mentors':
        pub.ui.commTab = 'mentors';
        html = pub.renderCommunity();
        break;
      case 'projects': html = pub.renderProjects(); break;
      case 'innovation-wall': html = pub.renderInnovationWall(); break;
      case 'community': html = pub.renderCommunity(); break;
      case 'network':
        html = window.CSHub.network ? window.CSHub.network.renderNetworkHub() : pub.renderCommunity();
        break;
      case 'learning-hub': html = pub.renderLearningHub(); break;
      case 'announcements': html = pub.renderAnnouncements(); break;
      case 'about': html = pub.renderAbout(); break;
      case 'contact': html = pub.renderContact(); break;
      case 'login': html = dash.renderLogin(); break;
      case 'dashboard': html = dash.renderDashboard(); break;
      default: html = pub.renderHome();
    }

    main.innerHTML = html;
    main.classList.remove('route-enter');
    void main.offsetWidth;
    main.classList.add('route-enter');

    if (currentRoute === 'login' || currentRoute === 'dashboard') {
      dash.bind(main, rerender);
    } else if ((currentRoute === 'calendar' || currentRoute === 'reminders') && window.CSHub.calendar) {
      window.CSHub.calendar.bind(main, rerender);
    } else if (['innovation', 'arena', 'leaderboard', 'timeline', 'qr'].includes(currentRoute) && window.CSHub.innovation) {
      window.CSHub.innovation.bind(main, rerender);
    } else if (currentRoute === 'network' && window.CSHub.network) {
      window.CSHub.network.bind(main, rerender);
    } else {
      pub.bind(main, rerender);
    }

    if (window.CSHub.experience3d) {
      window.CSHub.experience3d.enhanceView(main);
    }

    updateHeaderActive();
    updateCompareDock();

    if (preserveFocus && focusSelector) {
      const next = main.querySelector(focusSelector);
      if (next) {
        next.focus();
        if (caretPos !== null && typeof next.setSelectionRange === 'function') {
          try { next.setSelectionRange(caretPos, caretPos); } catch { /* ignore */ }
        }
      }
    }
  }

  function navigate(route, opts = {}) {
    const clean = ROUTES.includes(route) ? route : 'home';
    if (clean === 'community' && opts.tab) pub.ui.commTab = opts.tab;
    if (clean === 'learning-hub' && opts.tab) pub.ui.learnTab = opts.tab;
    if (clean === 'workshops' && opts.tab) pub.ui.wsTab = opts.tab;
    if (clean === 'calendar' && opts.tab && window.CSHub.calendar) window.CSHub.calendar.ui.view = opts.tab;
    if (clean === 'reminders' && window.CSHub.calendar) window.CSHub.calendar.ui.view = 'reminders';
    if (clean === 'innovation' && opts.tab && window.CSHub.innovation) window.CSHub.innovation.ui.hubTab = opts.tab;
    if (clean === 'network' && opts.tab && window.CSHub.network) window.CSHub.network.ui.hubTab = opts.tab;
    currentRoute = clean;
    if (window.location.hash !== `#${clean}`) {
      window.location.hash = `#${clean}`;
    }
    toggleMobileDrawer(false);
    rerender();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function hydrateIcons() {
    document.querySelectorAll('[data-brand-mark]').forEach((el) => {
      el.innerHTML = brandMark(Number(el.dataset.brandMark || 38));
    });
    document.querySelectorAll('[data-icon]').forEach((el) => {
      el.innerHTML = icon(el.dataset.icon, Number(el.dataset.iconSize || 18));
    });
  }

  function bindGlobalEvents() {
    document.addEventListener('click', (e) => {
      const navEl = e.target.closest('[data-nav]');
      if (navEl) {
        e.preventDefault();
        navigate(navEl.dataset.nav, { tab: navEl.dataset.subtab });
        return;
      }

      if (window.CSHub.calendar && window.CSHub.calendar.handleGlobalClick(e, rerender)) {
        return;
      }

      const quickDemo = e.target.closest('[data-quick-demo]');
      if (quickDemo) {
        const r = quickDemo.dataset.quickDemo;
        store.getState().session.role = r;
        store.save();
        dash.ui.activeSection = r === 'student' ? 'passport' : 'overview';
        navigate('dashboard');
        toast(`Opened ${r.toUpperCase()} preview (DEMO MODE).`, 'info');
        return;
      }

      const openWs = e.target.closest('[data-open-workshop]');
      if (openWs) { modals.openWorkshopDetail(openWs.dataset.openWorkshop); return; }

      const saveWs = e.target.closest('[data-toggle-save-ws]');
      if (saveWs) {
        const added = store.toggleInArray('savedWorkshops', saveWs.dataset.toggleSaveWs);
        toast(added ? 'Workshop saved locally.' : 'Removed from saved workshops.', 'info');
        rerender();
        return;
      }

      const cmpWs = e.target.closest('[data-toggle-compare-ws]');
      if (cmpWs) {
        const list = store.getState().compareList;
        const id = cmpWs.dataset.toggleCompareWs;
        if (!list.includes(id) && list.length >= 3) {
          toast('You can compare up to 3 workshops side-by-side.', 'warning');
          return;
        }
        store.toggleInArray('compareList', id);
        rerender();
        return;
      }

      const openReg = e.target.closest('[data-open-register]');
      if (openReg) { modals.openRegistrationModal(openReg.dataset.openRegister || ''); return; }

      const openProj = e.target.closest('[data-open-project]');
      if (openProj) { modals.openProjectDetail(openProj.dataset.openProject); return; }

      const likeProj = e.target.closest('[data-like-proj]');
      if (likeProj) {
        const id = likeProj.dataset.likeProj;
        const p = store.getState().projects.find((x) => x.id === id);
        if (p) {
          const added = store.toggleInArray('appreciatedProjects', id);
          p.appreciations = Math.max(0, (p.appreciations || 0) + (added ? 1 : -1));
          store.save();
          rerender();
        }
        return;
      }

      const openRes = e.target.closest('[data-open-resource]');
      if (openRes) { modals.openResourceModal(openRes.dataset.openResource); return; }

      const openLb = e.target.closest('[data-open-lightbox]');
      if (openLb) { modals.openLightbox(Number(openLb.dataset.openLightbox)); return; }

      if (e.target.closest('[data-open-command]')) { if (window.CSHub.command) window.CSHub.command.open(); return; }
      if (e.target.closest('[data-open-calendar]')) { modals.openCalendarModal(); return; }
      if (e.target.closest('[data-open-notifications]')) { modals.openNotificationsDrawer(); return; }
      if (e.target.closest('[data-close-notifications]')) { modals.closeNotificationsDrawer(); return; }
      if (e.target.closest('[data-close-modal]')) { closeModal(); return; }
      if (e.target.closest('[data-reset-demo-global]')) {
        confirmAction('Reset Demo Data?', 'Restore all saved workshops, projects, approvals, and profiles back to factory demo defaults?', () => {
          store.resetDemoData();
          dash.ui.selectedLoginRole = null;
          toast('All demo data reset.', 'success');
          navigate('home');
        }, 'Reset', true);
      }
    });

    // Backdrop clicks
    document.getElementById('app-modal').addEventListener('click', (e) => {
      if (e.target.id === 'app-modal') closeModal();
    });
    document.getElementById('notif-backdrop').addEventListener('click', modals.closeNotificationsDrawer);
    document.getElementById('notif-mark-read').addEventListener('click', () => {
      store.markAllNotificationsRead();
      modals.openNotificationsDrawer();
      rerender();
    });
    const clearNotifBtn = document.getElementById('notif-clear-all');
    if (clearNotifBtn) {
      clearNotifBtn.addEventListener('click', () => {
        confirmAction('Clear All Notifications?', 'Remove all local demo notifications from your browser history?', () => {
          store.clearNotifications();
          modals.openNotificationsDrawer();
          toast('Local notifications cleared.', 'info');
          rerender();
        }, 'Clear All', true);
      });
    }
    document.querySelectorAll('[data-notif-filter]').forEach((btn) => {
      btn.addEventListener('click', () => modals.openNotificationsDrawer(btn.dataset.notifFilter));
    });

    // Mobile drawer
    document.getElementById('menu-toggle').addEventListener('click', () => toggleMobileDrawer(true));
    document.getElementById('drawer-close').addEventListener('click', () => toggleMobileDrawer(false));

    // Interactive minimal footer terminal (real live store counts)
    const fTermBtn = document.getElementById('footer-term-btn');
    const fTermOut = document.getElementById('footer-term-out');
    if (fTermBtn && fTermOut) {
      let termStep = 0;
      fTermBtn.addEventListener('click', () => {
        termStep = (termStep + 1) % 3;
        const s = store.getState();
        const pubWs = window.CSHub.engine ? window.CSHub.engine.getPublishedWorkshops(false).length : s.workshops.length;
        const lines = [
          'cshub --status &nbsp; [ok] static-frontend • local-demo • ready',
          `cshub --stats &nbsp; ${pubWs} published workshops • ${s.projects.length} projects • ${(s.challenges || []).length} challenges • ${s.venues.length} venues`,
          'cshub --help &nbsp; try Cmd/Ctrl+K search • localStorage demo only (no backend)'
        ];
        fTermOut.innerHTML = `<span style="color:#39B8D5;">$</span> ${lines[termStep]}<span class="footer-term-caret" aria-hidden="true"></span>`;
      });
    }

    // rAF-throttled scroll effects (prevents mobile scroll jank)
    const header = document.getElementById('site-header');
    const btt = document.getElementById('back-to-top');
    let scrollTicking = false;
    window.addEventListener('scroll', () => {
      if (scrollTicking) return;
      scrollTicking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        if (header) header.classList.toggle('is-scrolled', y > 20);
        if (btt) btt.classList.toggle('is-visible', y > 460);
        scrollTicking = false;
      });
    }, { passive: true });
    btt.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    // Keyboard Escape closes overlays
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeModal();
        modals.closeNotificationsDrawer();
        toggleMobileDrawer(false);
      }
    });

    // Hash routing sync
    window.addEventListener('hashchange', () => {
      const h = window.location.hash.replace('#', '');
      if (ROUTES.includes(h) && h !== currentRoute) {
        currentRoute = h;
        rerender();
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    });
  }

  function init() {
    store.load();
    hydrateIcons();
    bindGlobalEvents();
    if (window.CSHub.engine) window.CSHub.engine.checkDueReminders();
    const initial = window.location.hash.replace('#', '');
    currentRoute = ROUTES.includes(initial) ? initial : 'home';
    if (currentRoute === 'dashboard' && !store.getState().session.role) currentRoute = 'login';
    rerender();
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
        if (reg && typeof reg.update === 'function') reg.update().catch(() => {});
      }).catch(() => {});
    }
  }

  window.CSHub.app = { init, navigate, rerender, updateCompareDock };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
