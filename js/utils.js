/* ==========================================================================
   CS WORKSHOP HUB — SHARED UTILITIES
   Safe HTML escaping, URL validation, formatting, toasts, modals, CSV/copy
   ========================================================================== */

window.CSHub = window.CSHub || {};

(function () {
  'use strict';

  function esc(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(raw) {
    if (!raw || typeof raw !== 'string') return '';
    const trimmed = raw.trim();
    if (!trimmed) return '';
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.href;
      }
      return '';
    } catch {
      return '';
    }
  }

  function isValidLinkedInUrl(raw) {
    const clean = safeUrl(raw);
    if (!clean) return false;
    try {
      const u = new URL(clean);
      return u.hostname === 'linkedin.com' || u.hostname.endsWith('.linkedin.com');
    } catch {
      return false;
    }
  }

  function uid(prefix = 'id') {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function initials(name) {
    if (!name) return 'CS';
    const cleaned = String(name)
      .replace(/\b(Dr|Prof|Mr|Mrs|Ms)\.\s*/gi, '')
      .trim();
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'CS';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function formatINR(price) {
    const num = Number(price || 0);
    if (num <= 0) return 'FREE (₹0)';
    return `₹${num.toLocaleString('en-IN')}`;
  }

  function formatDateShort(dateStr) {
    if (!dateStr) return 'Dates TBA';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
  }

  function formatIST(dateInput = new Date()) {
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
    if (Number.isNaN(d.getTime())) return 'IST';
    return d.toLocaleString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit', hour12: true,
      timeZone: 'Asia/Kolkata'
    }) + ' IST';
  }

  function statusBadgeClass(status) {
    const s = String(status || '').toLowerCase();
    if (['approved', 'published', 'accepted', 'completed', 'live now', 'verified', 'showcase'].includes(s)) return 'badge-green';
    if (['pending', 'pending response', 'hod review', 'submitted', 'principal approval', 'needs revision', 'invited', 'upcoming', 'prototype', 'development', 'testing'].includes(s)) return 'badge-amber';
    if (['rejected', 'declined', 'closed', 'cancelled'].includes(s)) return 'badge-danger';
    if (['draft', 'idea', 'planning', 'past', 'demo template', 'archived'].includes(s)) return 'badge-gray';
    return 'badge-sky';
  }

  function getYoutubeEmbedId(rawUrl) {
    const clean = safeUrl(rawUrl);
    if (!clean) return '';
    try {
      const u = new URL(clean);
      if (u.hostname.includes('youtu.be')) {
        return u.pathname.replace('/', '').split('/')[0] || '';
      }
      if (u.hostname.includes('youtube.com')) {
        if (u.pathname.startsWith('/embed/')) return u.pathname.split('/embed/')[1]?.split('/')[0] || '';
        return u.searchParams.get('v') || '';
      }
      return '';
    } catch {
      return '';
    }
  }

  function toast(message, variant = 'info') {
    let wrap = document.getElementById('toast-container');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'toast-container';
      wrap.className = 'toast-container';
      wrap.setAttribute('aria-live', 'polite');
      document.body.appendChild(wrap);
    }
    const { icon } = window.CSHub.icons;
    const iconName = variant === 'success' ? 'checkCircle' : variant === 'warning' ? 'alertTriangle' : variant === 'danger' ? 'alertTriangle' : 'info';
    const el = document.createElement('div');
    el.className = `toast toast--${variant}`;
    el.innerHTML = `<span style="flex-shrink:0;margin-top:1px;">${icon(iconName, 16)}</span><span>${esc(message)}</span>`;
    wrap.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(6px)';
      el.style.transition = 'all 180ms ease';
      setTimeout(() => el.remove(), 200);
    }, 3600);
  }

  async function copyText(text, label = 'Link copied to clipboard') {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      toast(label, 'success');
    } catch {
      toast('Could not copy automatically. Please copy manually.', 'warning');
    }
  }

  let activeModalCloseCb = null;

  function openModal({ title, subtitle = '', bodyHtml, size = '', theme = '', onMount = null, onClose = null }) {
    const backdrop = document.getElementById('app-modal');
    if (!backdrop) return;
    const { icon } = window.CSHub.icons;
    const sizeCls = size === 'lg' ? 'modal-dialog--lg' : size === 'sm' ? 'modal-dialog--sm' : '';
    const themeCls = theme === 'navy' ? 'modal-dialog--navy' : '';
    backdrop.innerHTML = `
      <div class="modal-dialog ${sizeCls} ${themeCls}" role="document">
        <div class="modal-header">
          <div style="min-width:0;">
            <h2 id="app-modal-title" style="font-size:1.28rem;color:${theme === 'navy' ? '#fff' : 'var(--charcoal)'};">${esc(title)}</h2>
            ${subtitle ? `<p class="text-sm mt-1" style="color:${theme === 'navy' ? 'var(--navy-text-muted)' : 'var(--slate-gray)'};">${esc(subtitle)}</p>` : ''}
          </div>
          <button type="button" class="modal-close" data-close-modal aria-label="Close dialog">${icon('x', 18)}</button>
        </div>
        <div id="app-modal-body">${bodyHtml}</div>
      </div>
    `;
    activeModalCloseCb = onClose;
    void backdrop.offsetWidth; // ensure fresh reflow so dialog scale/translate transition plays every open
    backdrop.classList.add('is-open');
    backdrop.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    const closeBtn = backdrop.querySelector('[data-close-modal]');
    if (closeBtn) closeBtn.focus();
    if (typeof onMount === 'function') onMount(backdrop.querySelector('#app-modal-body'));
  }

  function closeModal() {
    const backdrop = document.getElementById('app-modal');
    if (!backdrop) return;
    backdrop.classList.remove('is-open');
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (typeof activeModalCloseCb === 'function') {
      const cb = activeModalCloseCb;
      activeModalCloseCb = null;
      cb();
    }
  }

  function confirmAction(title, message, onConfirm, confirmLabel = 'Confirm', isDanger = false) {
    openModal({
      title,
      size: 'sm',
      bodyHtml: `
        <p class="text-sm text-muted mb-3">${esc(message)}</p>
        <div class="flex-row" style="justify-content:flex-end;">
          <button type="button" class="btn btn-outline btn-sm" data-close-modal>Cancel</button>
          <button type="button" class="btn ${isDanger ? 'btn-danger-outline' : 'btn-primary'} btn-sm" id="confirm-modal-ok">${esc(confirmLabel)}</button>
        </div>
      `,
      onMount(body) {
        body.querySelector('#confirm-modal-ok').addEventListener('click', () => {
          closeModal();
          onConfirm();
        });
      }
    });
  }

  function downloadJson(filename, obj) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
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

  window.CSHub.utils = {
    esc,
    safeUrl,
    isValidLinkedInUrl,
    uid,
    initials,
    formatINR,
    formatDateShort,
    formatIST,
    statusBadgeClass,
    getYoutubeEmbedId,
    toast,
    copyText,
    openModal,
    closeModal,
    confirmAction,
    downloadJson
  };
})();
