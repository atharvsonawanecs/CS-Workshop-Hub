/* ==========================================================================
   CS WORKSHOP HUB — ACCESSIBLE PURE SVG CHARTS
   Zero CDN dependencies • Exact University Palette • Demo Data Badges
   ========================================================================== */

window.CSHub = window.CSHub || {};

(function () {
  'use strict';

  const { esc } = window.CSHub.utils;

  const PALETTE = ['#2855C5', '#14243A', '#25836A', '#6089E0', '#8AB4F8', '#667085'];

  function barChart({ title, subtitle = 'DEMO DATA', items = [], color = '#2855C5', unit = '' }) {
    const maxVal = Math.max(1, ...items.map((i) => Number(i.value) || 0));
    const W = 520;
    const H = 220;
    const padL = 38;
    const padR = 16;
    const padT = 22;
    const padB = 42;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const gap = Math.max(8, plotW / Math.max(1, items.length) * 0.28);
    const barW = Math.max(14, (plotW - gap * (items.length - 1)) / Math.max(1, items.length));

    const gridLines = [0, 0.25, 0.5, 0.75, 1]
      .map((t) => {
        const y = padT + plotH * (1 - t);
        const label = Math.round(maxVal * t);
        return `
          <line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#E5EAF1" stroke-dasharray="${t === 0 ? '' : '3 3'}"/>
          <text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="#667085" font-size="10" font-family="Inter,sans-serif">${label}</text>
        `;
      })
      .join('');

    const bars = items
      .map((item, idx) => {
        const val = Number(item.value) || 0;
        const bh = (val / maxVal) * plotH;
        const x = padL + idx * (barW + gap);
        const y = padT + plotH - bh;
        const fill = item.color || color;
        return `
          <g>
            <title>${esc(item.label)}: ${val}${esc(unit)}</title>
            <rect class="chart-bar-anim" x="${x}" y="${y}" width="${barW}" height="${Math.max(2, bh)}" rx="4" fill="${fill}" style="animation-delay:${idx * 55}ms;"/>
            <text x="${x + barW / 2}" y="${Math.max(12, y - 5)}" text-anchor="middle" fill="#202B3C" font-size="10" font-weight="600" font-family="JetBrains Mono,monospace">${val}${esc(unit)}</text>
            <text x="${x + barW / 2}" y="${H - 18}" text-anchor="middle" fill="#667085" font-size="10" font-family="Inter,sans-serif">${esc(item.label)}</text>
          </g>
        `;
      })
      .join('');

    return `
      <div class="chart-card">
        <div class="chart-title-row">
          <div>
            <h3 style="font-size:0.98rem;">${esc(title)}</h3>
            ${subtitle ? `<p class="text-xs text-muted">${esc(subtitle)}</p>` : ''}
          </div>
          <span class="badge badge-demo">Demo Data</span>
        </div>
        <div class="chart-svg-wrap">
          <svg viewBox="0 0 ${W} ${H}" width="100%" style="max-height:230px;" role="img" aria-label="${esc(title)} bar chart">
            ${gridLines}
            ${bars}
          </svg>
        </div>
      </div>
    `;
  }

  function donutChart({ title, subtitle = 'DEMO DATA', items = [], centerLabel = 'Total' }) {
    const total = Math.max(1, items.reduce((s, i) => s + (Number(i.value) || 0), 0));
    const realTotal = items.reduce((s, i) => s + (Number(i.value) || 0), 0);
    const R = 64;
    const C = 2 * Math.PI * R;
    let offset = 0;

    const slices = items
      .map((item, idx) => {
        const val = Number(item.value) || 0;
        const frac = val / total;
        const dash = frac * C;
        const fill = item.color || PALETTE[idx % PALETTE.length];
        const seg = `<circle class="chart-ring-anim" cx="90" cy="90" r="${R}" fill="none" stroke="${fill}" stroke-width="22" stroke-dasharray="${dash} ${C - dash}" stroke-dashoffset="${-offset}" style="--ring-c:${C};--ring-offset:${-offset};" transform="rotate(-90 90 90)"><title>${esc(item.label)}: ${val}</title></circle>`;
        offset += dash;
        return seg;
      })
      .join('');

    const legend = items
      .map((item, idx) => {
        const val = Number(item.value) || 0;
        const pct = Math.round((val / total) * 100);
        const fill = item.color || PALETTE[idx % PALETTE.length];
        return `
          <span class="legend-item">
            <span class="legend-dot" style="background:${fill};"></span>
            <span><strong style="color:var(--charcoal);">${esc(item.label)}:</strong> ${val} (${pct}%)</span>
          </span>
        `;
      })
      .join('');

    return `
      <div class="chart-card">
        <div class="chart-title-row">
          <div>
            <h3 style="font-size:0.98rem;">${esc(title)}</h3>
            ${subtitle ? `<p class="text-xs text-muted">${esc(subtitle)}</p>` : ''}
          </div>
          <span class="badge badge-demo">Demo Data</span>
        </div>
        <div style="display:flex;align-items:center;gap:1.25rem;flex-wrap:wrap;justify-content:center;">
          <svg viewBox="0 0 180 180" width="156" height="156" role="img" aria-label="${esc(title)} donut chart" style="flex-shrink:0;">
            <circle cx="90" cy="90" r="${R}" fill="none" stroke="#E5EAF1" stroke-width="22"/>
            ${slices}
            <text x="90" y="87" text-anchor="middle" fill="#14243A" font-size="22" font-weight="700" font-family="Space Grotesk,sans-serif">${realTotal}</text>
            <text x="90" y="105" text-anchor="middle" fill="#667085" font-size="10" font-family="Inter,sans-serif">${esc(centerLabel)}</text>
          </svg>
          <div class="chart-legend" style="flex-direction:column;gap:0.5rem;">
            ${legend}
          </div>
        </div>
      </div>
    `;
  }

  function horizontalBars({ title, subtitle = 'DEMO DATA', items = [], unit = '' }) {
    const maxVal = Math.max(1, ...items.map((i) => Number(i.value) || 0));
    const rows = items
      .map((item, idx) => {
        const val = Number(item.value) || 0;
        const pct = Math.max(2, Math.round((val / maxVal) * 100));
        const fill = item.color || PALETTE[idx % PALETTE.length];
        return `
          <div style="display:flex;flex-direction:column;gap:0.25rem;">
            <div class="flex-between text-xs">
              <span class="fw-600" style="color:var(--charcoal);">${esc(item.label)}</span>
              <span class="mono text-muted">${val}${esc(unit)}</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${pct}%;background:${fill};"></div>
            </div>
          </div>
        `;
      })
      .join('');

    return `
      <div class="chart-card">
        <div class="chart-title-row">
          <div>
            <h3 style="font-size:0.98rem;">${esc(title)}</h3>
            ${subtitle ? `<p class="text-xs text-muted">${esc(subtitle)}</p>` : ''}
          </div>
          <span class="badge badge-demo">Demo Data</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:0.75rem;">
          ${rows}
        </div>
      </div>
    `;
  }

  function progressRing({ label, value = 0, max = 100, color = '#2855C5', size = 96, subtitle = '' }) {
    const safeMax = Math.max(1, Number(max) || 1);
    const val = Math.max(0, Number(value) || 0);
    const pct = Math.min(100, Math.round((val / safeMax) * 100));
    const r = Math.round(size * 0.39);
    const c = 2 * Math.PI * r;
    const offset = c * (1 - pct / 100);
    return `
      <div class="progress-ring-card tilt-3d">
        <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${esc(label)}: ${pct}%">
          <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#E5EAF1" stroke-width="9"/>
          <circle class="chart-ring-anim" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}" style="--ring-c:${c.toFixed(1)};--ring-offset:${offset.toFixed(1)};" transform="rotate(-90 ${size / 2} ${size / 2})"/>
          <text x="${size / 2}" y="${size / 2 + 5}" text-anchor="middle" fill="#14243A" font-size="${Math.round(size * 0.2)}" font-weight="700" font-family="Space Grotesk,sans-serif">${pct}%</text>
        </svg>
        <div class="fw-700 text-xs" style="color:var(--charcoal);">${esc(label)}</div>
        ${subtitle ? `<div class="text-xs text-muted">${esc(subtitle)}</div>` : ''}
      </div>
    `;
  }

  window.CSHub.charts = { barChart, donutChart, horizontalBars, progressRing };
})();
