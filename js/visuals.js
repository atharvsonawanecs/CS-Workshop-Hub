/* ==========================================================================
   CS WORKSHOP HUB — INTERDISCIPLINARY VISUALS & INTERACTIVE LABS
   Cohesive, zero-dependency, offline-safe SVG/CSS technical illustrations
   and interactive laboratories for all 3 academic domains:
   1. Computer Science  (Royal Blue #2855C5)
   2. Mathematics       (Cyan #39B8D5 + Royal Blue #2855C5)
   3. Electronics       (Muted Teal #25836A + Blue #2855C5)
   Strictly adheres to official palette. Zero WebGL / zero stock mismatch.
   ========================================================================== */

window.CSHub = window.CSHub || {};

(function () {
  'use strict';

  const { esc } = window.CSHub.utils;

  /* ------------------------------------------------------------------------
     Domain Metadata & Restrained Accent Badges
     ------------------------------------------------------------------------ */
  const DOMAIN_META = {
    'Computer Science': { short: 'CS', color: '#2855C5', soft: '#EEF4FF', border: '#C7DAFA', cls: 'domain-badge--cs' },
    'Mathematics': { short: 'MATH', color: '#0E7490', soft: 'rgba(57, 184, 213, 0.14)', border: 'rgba(57, 184, 213, 0.45)', cls: 'domain-badge--math' },
    'Electronics': { short: 'ELEC', color: '#25836A', soft: 'rgba(37, 131, 106, 0.12)', border: 'rgba(37, 131, 106, 0.38)', cls: 'domain-badge--elec' },
    'Interdisciplinary': { short: 'CS+M+E', color: '#14243A', soft: '#DCEBFA', border: '#9DBCE6', cls: 'domain-badge--inter' }
  };

  function getDomainMeta(domain) {
    return DOMAIN_META[domain] || DOMAIN_META['Computer Science'];
  }

  function domainBadgeHtml(domain) {
    const label = domain || 'Computer Science';
    const meta = getDomainMeta(label);
    return `<span class="domain-badge ${meta.cls}">${esc(label)}</span>`;
  }

  /* ------------------------------------------------------------------------
     22 Unique Topic-Specific SVG Technical Illustrations (16:10 viewBox 320x200)
     Every Learning Hub resource & Domain Card gets genuinely matched artwork.
     ------------------------------------------------------------------------ */
  let svgUid = 0;

  function svgFrame(bg, accent, label, inner) {
    const pid = `cshub-grid-${++svgUid}`;
    return `
      <svg class="topic-svg" viewBox="0 0 320 200" role="img" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="${pid}" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M20 0H0V20" fill="none" stroke="rgba(220,235,250,0.06)" stroke-width="1"/>
          </pattern>
        </defs>
        <rect width="320" height="200" fill="${bg}"/>
        <rect width="320" height="200" fill="url(#${pid})"/>
        <rect x="0" y="0" width="320" height="4" fill="${accent}"/>
        ${inner}
      </svg>
    `;
  }

  function topicIllustration(key, title = '') {
    const k = String(key || '').toLowerCase();
    const safeLabel = title || k || 'Technical topic illustration';

    // --- COMPUTER SCIENCE (8 Unique Illustrations) ---
    if (k.includes('ai-ml') || k === 'ai' || k.includes('machine')) {
      return svgFrame('#101D30', '#39B8D5', safeLabel, `
        <path d="M68 50 L160 36 L252 68 M68 50 L160 98 L252 68 M68 100 L160 36 M68 100 L160 98 L252 132 M68 100 L160 160 M68 150 L160 98 M68 150 L160 160 L252 132" stroke="rgba(220,235,250,0.28)" stroke-width="1.5" fill="none"/>
        <path d="M68 100 L160 98 L252 68" stroke="#39B8D5" stroke-width="2.4" stroke-dasharray="6 8" class="svg-flow-dash"/>
        ${[50, 100, 150].map((y) => `<circle cx="68" cy="${y}" r="11" fill="#14243A" stroke="#2855C5" stroke-width="2.5"/>`).join('')}
        ${[36, 98, 160].map((y) => `<circle cx="160" cy="${y}" r="12" fill="#14243A" stroke="#39B8D5" stroke-width="2.5"/>`).join('')}
        ${[68, 132].map((y) => `<circle cx="252" cy="${y}" r="13" fill="#25836A" stroke="#DCEBFA" stroke-width="2"/>`).join('')}
        <text x="68" y="182" text-anchor="middle" fill="#B8C5D6" font-family="JetBrains Mono,monospace" font-size="9">INPUT</text>
        <text x="160" y="186" text-anchor="middle" fill="#39B8D5" font-family="JetBrains Mono,monospace" font-size="9">HIDDEN</text>
        <text x="252" y="182" text-anchor="middle" fill="#DCEBFA" font-family="JetBrains Mono,monospace" font-size="9">OUTPUT</text>
      `);
    }

    if (k.includes('python')) {
      return svgFrame('#14243A', '#2855C5', safeLabel, `
        <rect x="34" y="28" width="252" height="144" rx="10" fill="#101D30" stroke="#2A3B52" stroke-width="1.5"/>
        <rect x="34" y="28" width="252" height="24" rx="10" fill="#1B304D"/>
        <circle cx="50" cy="40" r="3.5" fill="#D9534F"/><circle cx="62" cy="40" r="3.5" fill="#D99A32"/><circle cx="74" cy="40" r="3.5" fill="#25836A"/>
        <text x="92" y="43" fill="#B8C5D6" font-family="JetBrains Mono,monospace" font-size="9">model.py</text>
        <text x="50" y="76" fill="#39B8D5" font-family="JetBrains Mono,monospace" font-size="11">def <tspan fill="#F8FAFC">analyze</tspan>(data):</text>
        <text x="64" y="98" fill="#B8C5D6" font-family="JetBrains Mono,monospace" font-size="11">clean = [x for x in data]</text>
        <text x="64" y="120" fill="#39B8D5" font-family="JetBrains Mono,monospace" font-size="11">return <tspan fill="#9EDEC8">sum</tspan>(clean) / <tspan fill="#9EDEC8">len</tspan>(clean)</text>
        <rect x="50" y="138" width="128" height="20" rx="4" fill="rgba(40,85,197,0.3)" stroke="#3867E8"/>
        <text x="58" y="152" fill="#DCEBFA" font-family="JetBrains Mono,monospace" font-size="9.5">&gt;&gt; result: 94.2 ✓</text>
      `);
    }

    if (k.includes('java')) {
      return svgFrame('#101D30', '#3867E8', safeLabel, `
        <rect x="44" y="34" width="102" height="72" rx="8" fill="#14243A" stroke="#3867E8" stroke-width="2"/>
        <text x="95" y="54" text-anchor="middle" fill="#39B8D5" font-family="JetBrains Mono,monospace" font-size="9">CLASS</text>
        <line x1="56" y1="62" x2="134" y2="62" stroke="#2A3B52"/>
        <text x="56" y="78" fill="#F8FAFC" font-family="JetBrains Mono,monospace" font-size="9.5">WorkshopApi</text>
        <text x="56" y="94" fill="#B8C5D6" font-family="JetBrains Mono,monospace" font-size="8.5">+ route()</text>
        <rect x="174" y="34" width="102" height="72" rx="8" fill="#14243A" stroke="#25836A" stroke-width="2"/>
        <text x="225" y="54" text-anchor="middle" fill="#9EDEC8" font-family="JetBrains Mono,monospace" font-size="9">SERVICE</text>
        <line x1="186" y1="62" x2="264" y2="62" stroke="#2A3B52"/>
        <text x="186" y="78" fill="#F8FAFC" font-family="JetBrains Mono,monospace" font-size="9.5">EventService</text>
        <text x="186" y="94" fill="#B8C5D6" font-family="JetBrains Mono,monospace" font-size="8.5">+ validate()</text>
        <path d="M146 70 H174" stroke="#39B8D5" stroke-width="2" marker-end="url(#arr)"/>
        <rect x="92" y="128" width="136" height="40" rx="8" fill="#1B304D" stroke="#DCEBFA" stroke-opacity="0.4"/>
        <text x="160" y="152" text-anchor="middle" fill="#DCEBFA" font-family="JetBrains Mono,monospace" font-size="10" font-weight="700">JVM • REST RUNTIME</text>
        <path d="M95 106 V128 M225 106 V128" stroke="#39B8D5" stroke-width="1.5" stroke-dasharray="4 4"/>
      `);
    }

    if (k.includes('web')) {
      return svgFrame('#14243A', '#2855C5', safeLabel, `
        <rect x="30" y="26" width="260" height="148" rx="10" fill="#101D30" stroke="#2A3B52" stroke-width="1.5"/>
        <rect x="30" y="26" width="260" height="22" rx="10" fill="#1B304D"/>
        <circle cx="44" cy="37" r="3" fill="#B8C5D6"/><circle cx="54" cy="37" r="3" fill="#B8C5D6"/>
        <rect x="74" y="33" width="160" height="8" rx="4" fill="#14243A"/>
        <rect x="44" y="60" width="90" height="100" rx="6" fill="#1B304D" stroke="#2855C5"/>
        <rect x="54" y="72" width="70" height="10" rx="3" fill="#39B8D5"/>
        <rect x="54" y="90" width="54" height="6" rx="2" fill="#B8C5D6" opacity="0.6"/>
        <rect x="54" y="102" width="62" height="6" rx="2" fill="#B8C5D6" opacity="0.4"/>
        <rect x="146" y="60" width="130" height="46" rx="6" fill="#14243A" stroke="#3867E8"/>
        <text x="162" y="88" fill="#DCEBFA" font-family="JetBrains Mono,monospace" font-size="11">&lt;HTML / CSS /&gt;</text>
        <rect x="146" y="114" width="61" height="46" rx="6" fill="rgba(57,184,213,0.18)" stroke="#39B8D5"/>
        <text x="176" y="141" text-anchor="middle" fill="#39B8D5" font-family="JetBrains Mono,monospace" font-size="11">JS</text>
        <rect x="215" y="114" width="61" height="46" rx="6" fill="rgba(37,131,106,0.22)" stroke="#25836A"/>
        <text x="245" y="141" text-anchor="middle" fill="#9EDEC8" font-family="JetBrains Mono,monospace" font-size="10">A11Y</text>
      `);
    }

    if (k.includes('cyber') || k.includes('security')) {
      return svgFrame('#101D30', '#25836A', safeLabel, `
        <path d="M160 28 L220 50 V98 C220 134 194 160 160 174 C126 160 100 134 100 98 V50 Z" fill="#14243A" stroke="#39B8D5" stroke-width="2.5"/>
        <rect x="141" y="92" width="38" height="30" rx="5" fill="#2855C5" stroke="#DCEBFA" stroke-width="1.5"/>
        <path d="M148 92 V80 A12 12 0 0 1 172 80 V92" fill="none" stroke="#DCEBFA" stroke-width="2.5"/>
        <circle cx="160" cy="107" r="4" fill="#101D30"/>
        <rect x="34" y="64" width="52" height="16" rx="3" fill="rgba(37,131,106,0.2)" stroke="#25836A"/>
        <text x="60" y="75" text-anchor="middle" fill="#9EDEC8" font-family="JetBrains Mono,monospace" font-size="7.5">SHA-256</text>
        <rect x="234" y="112" width="52" height="16" rx="3" fill="rgba(40,85,197,0.25)" stroke="#3867E8"/>
        <text x="260" y="123" text-anchor="middle" fill="#DCEBFA" font-family="JetBrains Mono,monospace" font-size="7.5">OWASP</text>
        <line x1="86" y1="72" x2="100" y2="72" stroke="#39B8D5" stroke-dasharray="3 3"/>
        <line x1="220" y1="120" x2="234" y2="120" stroke="#39B8D5" stroke-dasharray="3 3"/>
      `);
    }

    if (k.includes('data-science') || k.includes('data')) {
      return svgFrame('#14243A', '#39B8D5', safeLabel, `
        <rect x="32" y="28" width="256" height="144" rx="10" fill="#101D30" stroke="#2A3B52"/>
        <line x1="56" y1="146" x2="266" y2="146" stroke="#2A3B52" stroke-width="1.5"/>
        <line x1="56" y1="54" x2="56" y2="146" stroke="#2A3B52" stroke-width="1.5"/>
        ${[[74, 42], [102, 68], [130, 54], [158, 84], [186, 62], [214, 92], [242, 76]].map(([x, h], i) =>
          `<rect x="${x}" y="${146 - h}" width="18" height="${h}" rx="3" fill="${i % 2 === 0 ? '#2855C5' : '#39B8D5'}" opacity="0.88"/>`
        ).join('')}
        <polyline points="83,104 111,78 139,92 167,62 195,84 223,54 251,70" fill="none" stroke="#DCEBFA" stroke-width="2.2"/>
        ${[[83,104],[139,92],[167,62],[223,54],[251,70]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="#25836A" stroke="#FFF" stroke-width="1"/>`).join('')}
      `);
    }

    if (k.includes('database') || k.includes('sql')) {
      return svgFrame('#101D30', '#2855C5', safeLabel, `
        <ellipse cx="104" cy="56" rx="46" ry="15" fill="#2855C5" stroke="#DCEBFA" stroke-width="1.5"/>
        <path d="M58 56 V136 C58 144 79 151 104 151 C129 151 150 144 150 136 V56" fill="#14243A" stroke="#39B8D5" stroke-width="1.8"/>
        <path d="M58 83 C58 91 79 98 104 98 C129 98 150 91 150 83" fill="none" stroke="#39B8D5" stroke-width="1.4"/>
        <path d="M58 110 C58 118 79 125 104 125 C129 125 150 118 150 110" fill="none" stroke="#39B8D5" stroke-width="1.4"/>
        <path d="M150 88 H186 M150 118 H186" stroke="#39B8D5" stroke-width="2" stroke-dasharray="4 4" class="svg-flow-dash"/>
        <rect x="186" y="54" width="90" height="44" rx="6" fill="#1B304D" stroke="#DCEBFA" stroke-opacity="0.35"/>
        <text x="231" y="72" text-anchor="middle" fill="#39B8D5" font-family="JetBrains Mono,monospace" font-size="8.5">TABLE A</text>
        <text x="231" y="88" text-anchor="middle" fill="#B8C5D6" font-family="JetBrains Mono,monospace" font-size="8">PK • id</text>
        <rect x="186" y="108" width="90" height="44" rx="6" fill="#1B304D" stroke="#25836A"/>
        <text x="231" y="126" text-anchor="middle" fill="#9EDEC8" font-family="JetBrains Mono,monospace" font-size="8.5">TABLE B</text>
        <text x="231" y="142" text-anchor="middle" fill="#B8C5D6" font-family="JetBrains Mono,monospace" font-size="8">FK • ref</text>
      `);
    }

    if (k.includes('cloud') || k.includes('git')) {
      return svgFrame('#14243A', '#3867E8', safeLabel, `
        <path d="M108 118 H222 A24 24 0 0 0 222 70 A34 34 0 0 0 156 54 A28 28 0 0 0 104 72 A23 23 0 0 0 108 118 Z" fill="#1B304D" stroke="#39B8D5" stroke-width="2.2"/>
        <path d="M112 120 L84 156 M160 120 V156 M208 120 L236 156" stroke="#3867E8" stroke-width="2" stroke-dasharray="4 4" class="svg-flow-dash"/>
        <rect x="58" y="152" width="52" height="22" rx="4" fill="#101D30" stroke="#DCEBFA" stroke-opacity="0.5"/>
        <rect x="134" y="152" width="52" height="22" rx="4" fill="#101D30" stroke="#25836A"/>
        <rect x="210" y="152" width="52" height="22" rx="4" fill="#101D30" stroke="#39B8D5"/>
        <text x="160" y="92" text-anchor="middle" fill="#DCEBFA" font-family="JetBrains Mono,monospace" font-size="11" font-weight="700">CLOUD • CI</text>
      `);
    }

    // --- MATHEMATICS (6 Unique Illustrations) ---
    if (k.includes('linear-algebra') || k.includes('matrix')) {
      return svgFrame('#101D30', '#39B8D5', safeLabel, `
        <g transform="translate(18,22)">
          <rect x="20" y="24" width="108" height="108" rx="8" fill="#14243A" stroke="#2A3B52"/>
          <path d="M36 42 H28 V114 H36 M112 42 H120 V114 H112" fill="none" stroke="#DCEBFA" stroke-width="2.5"/>
          <text x="54" y="70" text-anchor="middle" fill="#39B8D5" font-family="JetBrains Mono,monospace" font-size="17" font-weight="700">2</text>
          <text x="92" y="70" text-anchor="middle" fill="#DCEBFA" font-family="JetBrains Mono,monospace" font-size="17" font-weight="700">1</text>
          <text x="54" y="102" text-anchor="middle" fill="#DCEBFA" font-family="JetBrains Mono,monospace" font-size="17" font-weight="700">0</text>
          <text x="92" y="102" text-anchor="middle" fill="#9EDEC8" font-family="JetBrains Mono,monospace" font-size="17" font-weight="700">1</text>
          <line x1="168" y1="126" x2="278" y2="126" stroke="#2A3B52" stroke-width="1.5"/>
          <line x1="168" y1="126" x2="168" y2="26" stroke="#2A3B52" stroke-width="1.5"/>
          <polygon points="168,126 226,126 254,68 196,68" fill="rgba(57,184,213,0.22)" stroke="#39B8D5" stroke-width="2"/>
          <line x1="168" y1="126" x2="226" y2="126" stroke="#2855C5" stroke-width="3"/>
          <line x1="168" y1="126" x2="196" y2="68" stroke="#25836A" stroke-width="3"/>
          <text x="220" y="144" fill="#B8C5D6" font-family="JetBrains Mono,monospace" font-size="9">î = [2,0]</text>
          <text x="172" y="58" fill="#9EDEC8" font-family="JetBrains Mono,monospace" font-size="9">ĵ = [1,1]</text>
        </g>
      `);
    }

    if (k.includes('calculus')) {
      return svgFrame('#14243A', '#39B8D5', safeLabel, `
        <line x1="36" y1="156" x2="288" y2="156" stroke="#2A3B52" stroke-width="1.5"/>
        <line x1="60" y1="28" x2="60" y2="170" stroke="#2A3B52" stroke-width="1.5"/>
        <path d="M120 156 L120 118 Q165 62 200 72 L200 156 Z" fill="rgba(57,184,213,0.22)"/>
        <path d="M48 150 Q105 148 145 96 T274 52" fill="none" stroke="#39B8D5" stroke-width="3"/>
        <line x1="94" y1="142" x2="222" y2="54" stroke="#DCEBFA" stroke-width="1.8" stroke-dasharray="5 4"/>
        <circle cx="158" cy="98" r="5" fill="#25836A" stroke="#FFF" stroke-width="1.5"/>
        <text x="218" y="42" fill="#DCEBFA" font-family="JetBrains Mono,monospace" font-size="11">f'(x) = df/dx</text>
        <text x="140" y="140" fill="#9EDEC8" font-family="JetBrains Mono,monospace" font-size="10">∫ f(x)dx</text>
      `);
    }

    if (k.includes('geometry')) {
      return svgFrame('#101D30', '#3867E8', safeLabel, `
        <polygon points="160,30 232,74 232,138 160,174 88,138 88,74" fill="rgba(40,85,197,0.16)" stroke="#39B8D5" stroke-width="2"/>
        <polyline points="88,74 160,112 232,74" fill="none" stroke="#DCEBFA" stroke-width="1.8"/>
        <line x1="160" y1="112" x2="160" y2="174" stroke="#DCEBFA" stroke-width="1.8"/>
        <polyline points="88,138 160,102 232,138" fill="none" stroke="rgba(220,235,250,0.35)" stroke-dasharray="4 4"/>
        <line x1="160" y1="30" x2="160" y2="102" stroke="rgba(220,235,250,0.35)" stroke-dasharray="4 4"/>
        <circle cx="160" cy="30" r="4" fill="#39B8D5"/><circle cx="232" cy="74" r="4" fill="#25836A"/><circle cx="160" cy="112" r="4.5" fill="#DCEBFA"/>
        <text x="242" y="160" fill="#B8C5D6" font-family="JetBrains Mono,monospace" font-size="9">R³ • (x,y,z)</text>
      `);
    }

    if (k.includes('statistics') || k.includes('prob')) {
      return svgFrame('#14243A', '#39B8D5', safeLabel, `
        <line x1="34" y1="158" x2="286" y2="158" stroke="#2A3B52" stroke-width="1.6"/>
        ${[[62,18],[88,36],[114,68],[140,104],[166,104],[192,68],[218,36],[244,18]].map(([x,h]) =>
          `<rect x="${x}" y="${158-h}" width="20" height="${h}" rx="2" fill="rgba(40,85,197,0.45)" stroke="#3867E8" stroke-width="1"/>`
        ).join('')}
        <path d="M40 156 C92 156, 118 42, 160 42 C202 42, 228 156, 280 156" fill="rgba(57,184,213,0.16)" stroke="#39B8D5" stroke-width="2.6"/>
        <line x1="160" y1="42" x2="160" y2="158" stroke="#DCEBFA" stroke-dasharray="4 4"/>
        <text x="160" y="176" text-anchor="middle" fill="#DCEBFA" font-family="JetBrains Mono,monospace" font-size="9.5">μ • ±1σ = 68.3%</text>
      `);
    }

    if (k.includes('numerical')) {
      return svgFrame('#101D30', '#25836A', safeLabel, `
        <line x1="34" y1="138" x2="288" y2="138" stroke="#2A3B52" stroke-width="1.5"/>
        <path d="M48 164 Q142 154 196 92 T274 36" fill="none" stroke="#2855C5" stroke-width="2.8"/>
        <line x1="252" y1="54" x2="174" y2="138" stroke="#39B8D5" stroke-width="1.6" stroke-dasharray="4 3"/>
        <line x1="212" y1="88" x2="152" y2="138" stroke="#9EDEC8" stroke-width="1.6" stroke-dasharray="4 3"/>
        <circle cx="132" cy="138" r="5" fill="#25836A" stroke="#FFF" stroke-width="1.4"/>
        <circle cx="174" cy="138" r="4" fill="#39B8D5"/>
        <circle cx="252" cy="54" r="4" fill="#DCEBFA"/>
        <text x="52" y="44" fill="#DCEBFA" font-family="JetBrains Mono,monospace" font-size="10">xₙ₊₁ = xₙ − f(xₙ)/f'(xₙ)</text>
        <text x="118" y="162" fill="#9EDEC8" font-family="JetBrains Mono,monospace" font-size="9">root*</text>
      `);
    }

    if (k.includes('discrete') || k.includes('graph')) {
      return svgFrame('#14243A', '#39B8D5', safeLabel, `
        <line x1="80" y1="56" x2="164" y2="42" stroke="#3867E8" stroke-width="2"/>
        <line x1="80" y1="56" x2="112" y2="140" stroke="#39B8D5" stroke-width="2"/>
        <line x1="164" y1="42" x2="246" y2="86" stroke="#39B8D5" stroke-width="2"/>
        <line x1="164" y1="42" x2="112" y2="140" stroke="rgba(220,235,250,0.3)" stroke-width="1.5"/>
        <line x1="112" y1="140" x2="218" y2="152" stroke="#25836A" stroke-width="2"/>
        <line x1="246" y1="86" x2="218" y2="152" stroke="#3867E8" stroke-width="2"/>
        ${[[80,56,'v₁'],[164,42,'v₂'],[246,86,'v₃'],[112,140,'v₄'],[218,152,'v₅']].map(([x,y,lbl]) =>
          `<circle cx="${x}" cy="${y}" r="15" fill="#101D30" stroke="#39B8D5" stroke-width="2"/><text x="${x}" y="${y+4}" text-anchor="middle" fill="#DCEBFA" font-family="JetBrains Mono,monospace" font-size="10">${lbl}</text>`
        ).join('')}
        <text x="278" y="34" text-anchor="end" fill="#B8C5D6" font-family="JetBrains Mono,monospace" font-size="9">G = (V, E)</text>
      `);
    }

    // --- ELECTRONICS (7 Unique Illustrations) ---
    if (k.includes('digital-electronics') || k.includes('logic')) {
      return svgFrame('#101D30', '#25836A', safeLabel, `
        <path d="M40 70 H98 M40 120 H98" stroke="#39B8D5" stroke-width="2.5"/>
        <path d="M98 52 H148 A43 43 0 0 1 148 138 H98 Z" fill="#14243A" stroke="#DCEBFA" stroke-width="2.4"/>
        <path d="M191 95 H242" stroke="#25836A" stroke-width="3"/>
        <circle cx="256" cy="95" r="14" fill="#25836A" stroke="#DCEBFA" stroke-width="2"/>
        <text x="132" y="99" text-anchor="middle" fill="#39B8D5" font-family="JetBrains Mono,monospace" font-size="12" font-weight="700">AND</text>
        <text x="32" y="73" text-anchor="end" fill="#DCEBFA" font-family="JetBrains Mono,monospace" font-size="10">A</text>
        <text x="32" y="123" text-anchor="end" fill="#DCEBFA" font-family="JetBrains Mono,monospace" font-size="10">B</text>
        <text x="256" y="99" text-anchor="middle" fill="#FFF" font-family="JetBrains Mono,monospace" font-size="10" font-weight="700">Q</text>
        <text x="160" y="172" text-anchor="middle" fill="#9EDEC8" font-family="JetBrains Mono,monospace" font-size="9.5">Q = A · B</text>
      `);
    }

    if (k.includes('analog')) {
      return svgFrame('#14243A', '#25836A', safeLabel, `
        <polyline points="38,100 76,100 84,82 96,118 108,82 120,118 132,100 176,100" fill="none" stroke="#39B8D5" stroke-width="2.4"/>
        <line x1="176" y1="100" x2="176" y2="128" stroke="#DCEBFA" stroke-width="2"/>
        <line x1="160" y1="128" x2="192" y2="128" stroke="#25836A" stroke-width="3"/>
        <line x1="160" y1="138" x2="192" y2="138" stroke="#25836A" stroke-width="3"/>
        <line x1="176" y1="138" x2="176" y2="162" stroke="#DCEBFA" stroke-width="2"/>
        <polyline points="176,100 248,100 248,162 38,162 38,100" fill="none" stroke="rgba(220,235,250,0.45)" stroke-width="2"/>
        <polygon points="248,96 248,104 256,100" fill="#39B8D5"/>
        <circle cx="38" cy="131" r="14" fill="#101D30" stroke="#39B8D5" stroke-width="2"/>
        <text x="38" y="135" text-anchor="middle" fill="#39B8D5" font-family="JetBrains Mono,monospace" font-size="11">~</text>
        <text x="104" y="68" text-anchor="middle" fill="#DCEBFA" font-family="JetBrains Mono,monospace" font-size="9.5">R</text>
        <text x="206" y="136" fill="#9EDEC8" font-family="JetBrains Mono,monospace" font-size="9.5">C</text>
      `);
    }

    if (k.includes('arduino') || k.includes('microcontroller')) {
      return svgFrame('#101D30', '#25836A', safeLabel, `
        <rect x="74" y="40" width="172" height="120" rx="10" fill="#13313B" stroke="#25836A" stroke-width="2.5"/>
        <rect x="116" y="72" width="88" height="56" rx="4" fill="#101D30" stroke="#39B8D5" stroke-width="1.5"/>
        <text x="160" y="98" text-anchor="middle" fill="#DCEBFA" font-family="JetBrains Mono,monospace" font-size="9.5" font-weight="700">MCU</text>
        <text x="160" y="112" text-anchor="middle" fill="#9EDEC8" font-family="JetBrains Mono,monospace" font-size="7.5">D0–D13 • A0–A5</text>
        ${[92,108,124,140,156,172,188,204,220].map((x) =>
          `<rect x="${x}" y="46" width="8" height="8" rx="1" fill="#D99A32"/><rect x="${x}" y="146" width="8" height="8" rx="1" fill="#39B8D5"/>`
        ).join('')}
        <rect x="64" y="82" width="18" height="36" rx="3" fill="#B8C5D6"/>
        <circle cx="228" cy="86" r="4" fill="#25836A"/><circle cx="228" cy="100" r="4" fill="#D99A32"/>
      `);
    }

    if (k.includes('iot')) {
      return svgFrame('#14243A', '#39B8D5', safeLabel, `
        <circle cx="160" cy="100" r="24" fill="#2855C5" stroke="#DCEBFA" stroke-width="2"/>
        <text x="160" y="104" text-anchor="middle" fill="#FFF" font-family="JetBrains Mono,monospace" font-size="10" font-weight="700">HUB</text>
        ${[[66,52,'TEMP'],[254,52,'HUM'],[66,148,'LED'],[254,148,'CO₂']].map(([x,y,lbl]) => `
          <line x1="${x}" y1="${y}" x2="160" y2="100" stroke="#39B8D5" stroke-width="1.8" stroke-dasharray="5 6" class="svg-flow-dash"/>
          <rect x="${x-24}" y="${y-14}" width="48" height="28" rx="6" fill="#101D30" stroke="#25836A" stroke-width="1.8"/>
          <text x="${x}" y="${y+4}" text-anchor="middle" fill="#9EDEC8" font-family="JetBrains Mono,monospace" font-size="8.5">${lbl}</text>
        `).join('')}
      `);
    }

    if (k.includes('embedded')) {
      return svgFrame('#101D30', '#3867E8', safeLabel, `
        <rect x="112" y="54" width="96" height="92" rx="8" fill="#14243A" stroke="#39B8D5" stroke-width="2.2"/>
        <text x="160" y="96" text-anchor="middle" fill="#DCEBFA" font-family="JetBrains Mono,monospace" font-size="11" font-weight="700">ARM / RISC</text>
        <text x="160" y="114" text-anchor="middle" fill="#9EDEC8" font-family="JetBrains Mono,monospace" font-size="8">RTOS • SPI • I2C</text>
        ${[70,90,110,130].map((y) =>
          `<line x1="68" y1="${y}" x2="112" y2="${y}" stroke="#25836A" stroke-width="3"/><line x1="208" y1="${y}" x2="252" y2="${y}" stroke="#3867E8" stroke-width="3"/>`
        ).join('')}
        ${[132,152,172,192].map((x) =>
          `<line x1="${x}" y1="26" x2="${x}" y2="54" stroke="#39B8D5" stroke-width="2.5"/><line x1="${x}" y1="146" x2="${x}" y2="174" stroke="#39B8D5" stroke-width="2.5"/>`
        ).join('')}
      `);
    }

    if (k.includes('signal') || k.includes('oscilloscope')) {
      return svgFrame('#101D30', '#39B8D5', safeLabel, `
        <rect x="30" y="28" width="260" height="144" rx="10" fill="#0B1626" stroke="#2A3B52" stroke-width="2"/>
        <line x1="30" y1="100" x2="290" y2="100" stroke="rgba(220,235,250,0.18)" stroke-width="1"/>
        <line x1="160" y1="28" x2="160" y2="172" stroke="rgba(220,235,250,0.18)" stroke-width="1"/>
        <path d="M38 100 Q60 44 82 100 T126 100 T170 100 T214 100 T258 100 T286 100" fill="none" stroke="#39B8D5" stroke-width="2.6"/>
        <path d="M38 128 H68 V72 H98 V128 H128 V72 H158 V128 H188 V72 H218 V128 H248 V72 H282" fill="none" stroke="#25836A" stroke-width="1.8" opacity="0.78"/>
        <text x="42" y="46" fill="#9EDEC8" font-family="JetBrains Mono,monospace" font-size="8.5">CH1: SINE • CH2: PWM</text>
      `);
    }

    if (k.includes('sensor')) {
      return svgFrame('#14243A', '#25836A', safeLabel, `
        <rect x="44" y="58" width="76" height="84" rx="10" fill="#101D30" stroke="#25836A" stroke-width="2"/>
        <circle cx="82" cy="84" r="14" fill="#13313B" stroke="#39B8D5" stroke-width="2"/>
        <circle cx="82" cy="118" r="14" fill="#13313B" stroke="#39B8D5" stroke-width="2"/>
        <path d="M132 76 A32 32 0 0 1 132 124 M148 64 A48 48 0 0 1 148 136 M164 52 A64 64 0 0 1 164 148" fill="none" stroke="#39B8D5" stroke-width="2" class="svg-flow-dash"/>
        <rect x="206" y="66" width="76" height="68" rx="8" fill="#1B304D" stroke="#DCEBFA" stroke-opacity="0.4"/>
        <text x="244" y="96" text-anchor="middle" fill="#39B8D5" font-family="JetBrains Mono,monospace" font-size="16" font-weight="700">24°</text>
        <text x="244" y="116" text-anchor="middle" fill="#9EDEC8" font-family="JetBrains Mono,monospace" font-size="8.5">TELEMETRY</text>
      `);
    }

    // --- INTERDISCIPLINARY FALLBACK ---
    return svgFrame('#14243A', '#39B8D5', safeLabel, `
      <circle cx="126" cy="82" r="40" fill="rgba(40,85,197,0.34)" stroke="#3867E8" stroke-width="2"/>
      <circle cx="194" cy="82" r="40" fill="rgba(57,184,213,0.28)" stroke="#39B8D5" stroke-width="2"/>
      <circle cx="160" cy="128" r="40" fill="rgba(37,131,106,0.3)" stroke="#25836A" stroke-width="2"/>
      <text x="112" y="78" text-anchor="middle" fill="#F8FAFC" font-family="JetBrains Mono,monospace" font-size="9" font-weight="700">CS</text>
      <text x="208" y="78" text-anchor="middle" fill="#F8FAFC" font-family="JetBrains Mono,monospace" font-size="9" font-weight="700">MATH</text>
      <text x="160" y="148" text-anchor="middle" fill="#F8FAFC" font-family="JetBrains Mono,monospace" font-size="9" font-weight="700">ELEC</text>
      <circle cx="160" cy="97" r="6" fill="#FFFFFF"/>
    `);
  }

  /* ------------------------------------------------------------------------
     Interactive Mathematics Visual Lab
     Tabs: 1) Function & Derivative Grapher  2) 2×2 Matrix Transformer  3) Normal Curve
     ------------------------------------------------------------------------ */
  function mathLabHtml() {
    return `
      <div id="math-visual-lab" class="domain-lab-card">
        <div class="flex-between mb-3" style="gap:0.75rem;flex-wrap:wrap;">
          <div class="segmented" role="tablist" aria-label="Mathematics visualizations">
            <button type="button" class="seg-btn is-active" role="tab" aria-selected="true" data-math-tab="calculus">Function & Derivative</button>
            <button type="button" class="seg-btn" role="tab" aria-selected="false" data-math-tab="matrix">2×2 Matrix Transform</button>
            <button type="button" class="seg-btn" role="tab" aria-selected="false" data-math-tab="prob">Probability Curve</button>
          </div>
          <span class="domain-badge domain-badge--math">Interactive SVG Math</span>
        </div>

        <!-- Calculus Pane -->
        <div data-math-pane="calculus">
          <div class="lab-grid">
            <div class="lab-stage">
              <svg id="math-calc-svg" viewBox="0 0 360 190" class="lab-svg" role="img" aria-label="Interactive function curve and derivative tangent line"></svg>
            </div>
            <div class="lab-controls">
              <label class="form-label" for="math-fn-select">Function</label>
              <select id="math-fn-select" class="form-control mb-2">
                <option value="sin">f(x) = sin(x)</option>
                <option value="quad">f(x) = x² / 4 − 1</option>
                <option value="damp">f(x) = e^(−0.2x) · cos(2x)</option>
              </select>
              <label class="form-label" for="math-x-slider">Point x = <span id="math-x-val" class="mono text-royal">1.0</span></label>
              <input id="math-x-slider" type="range" min="-3" max="3" step="0.1" value="1" class="lab-range mb-2">
              <div class="lab-readout mono text-xs">
                <div>f(x) = <strong id="math-fx-val">0.841</strong></div>
                <div>f'(x) slope = <strong id="math-dfx-val">0.540</strong></div>
              </div>
            </div>
          </div>
        </div>

        <!-- Matrix Pane -->
        <div data-math-pane="matrix" hidden>
          <div class="lab-grid">
            <div class="lab-stage">
              <svg id="math-mat-svg" viewBox="0 0 360 190" class="lab-svg" role="img" aria-label="Interactive 2x2 matrix linear transformation"></svg>
            </div>
            <div class="lab-controls">
              <label class="form-label" for="math-angle">Rotation θ = <span id="math-angle-val" class="mono text-royal">25°</span></label>
              <input id="math-angle" type="range" min="-180" max="180" step="5" value="25" class="lab-range mb-2">
              <label class="form-label" for="math-sx">Scale X = <span id="math-sx-val" class="mono text-royal">1.2</span></label>
              <input id="math-sx" type="range" min="0.5" max="1.8" step="0.1" value="1.2" class="lab-range mb-2">
              <label class="form-label" for="math-shear">Shear = <span id="math-shear-val" class="mono text-royal">0.2</span></label>
              <input id="math-shear" type="range" min="-1" max="1" step="0.1" value="0.2" class="lab-range mb-2">
              <div class="lab-readout mono text-xs">
                <div id="math-mat-eq">[ 1.09  -0.31 ; 0.51  0.91 ]</div>
                <div>det(A) area scale = <strong id="math-det-val">1.20</strong></div>
              </div>
            </div>
          </div>
        </div>

        <!-- Probability Pane -->
        <div data-math-pane="prob" hidden>
          <div class="lab-grid">
            <div class="lab-stage">
              <svg id="math-prob-svg" viewBox="0 0 360 190" class="lab-svg" role="img" aria-label="Interactive normal probability distribution"></svg>
            </div>
            <div class="lab-controls">
              <label class="form-label" for="math-mu">Mean μ = <span id="math-mu-val" class="mono text-royal">0.0</span></label>
              <input id="math-mu" type="range" min="-2" max="2" step="0.2" value="0" class="lab-range mb-2">
              <label class="form-label" for="math-sigma">Std Dev σ = <span id="math-sigma-val" class="mono text-royal">1.0</span></label>
              <input id="math-sigma" type="range" min="0.5" max="2.0" step="0.1" value="1" class="lab-range mb-2">
              <div class="lab-readout mono text-xs">
                <div>Peak density = <strong id="math-peak-val">0.399</strong></div>
                <div>P(μ−σ ≤ X ≤ μ+σ) = <strong>68.27%</strong></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function initMathLab(root) {
    const lab = root.querySelector('#math-visual-lab');
    if (!lab) return () => {};
    const tabs = lab.querySelectorAll('[data-math-tab]');
    const panes = lab.querySelectorAll('[data-math-pane]');

    const fnSel = lab.querySelector('#math-fn-select');
    const xSlider = lab.querySelector('#math-x-slider');
    const calcSvg = lab.querySelector('#math-calc-svg');

    const angSl = lab.querySelector('#math-angle');
    const sxSl = lab.querySelector('#math-sx');
    const shSl = lab.querySelector('#math-shear');
    const matSvg = lab.querySelector('#math-mat-svg');

    const muSl = lab.querySelector('#math-mu');
    const sgSl = lab.querySelector('#math-sigma');
    const probSvg = lab.querySelector('#math-prob-svg');

    function evalFn(name, x) {
      if (name === 'quad') return (x * x) / 4 - 1;
      if (name === 'damp') return Math.exp(-0.2 * x) * Math.cos(2 * x);
      return Math.sin(x);
    }

    function drawCalculus() {
      if (!calcSvg || !fnSel || !xSlider) return;
      const fn = fnSel.value;
      const x0 = Number(xSlider.value);
      const y0 = evalFn(fn, x0);
      const h = 0.001;
      const slope = (evalFn(fn, x0 + h) - evalFn(fn, x0 - h)) / (2 * h);
      const tx = (x) => 40 + ((x + 3.4) / 6.8) * 290;
      const ty = (y) => 95 - y * 36;
      const pts = [];
      for (let x = -3.4; x <= 3.4; x += 0.1) pts.push(`${tx(x).toFixed(1)},${ty(evalFn(fn, x)).toFixed(1)}`);
      const xL = x0 - 1.2, xR = x0 + 1.2;
      const yL = y0 + slope * (xL - x0), yR = y0 + slope * (xR - x0);
      calcSvg.innerHTML = `
        <line x1="25" y1="95" x2="340" y2="95" stroke="#2A3B52" stroke-width="1.2"/>
        <line x1="185" y1="15" x2="185" y2="175" stroke="#2A3B52" stroke-width="1.2"/>
        <polyline points="${pts.join(' ')}" fill="none" stroke="#39B8D5" stroke-width="2.5"/>
        <line x1="${tx(xL).toFixed(1)}" y1="${ty(yL).toFixed(1)}" x2="${tx(xR).toFixed(1)}" y2="${ty(yR).toFixed(1)}" stroke="#25836A" stroke-width="2.2" stroke-dasharray="5 3"/>
        <circle cx="${tx(x0).toFixed(1)}" cy="${ty(y0).toFixed(1)}" r="5" fill="#FFFFFF" stroke="#2855C5" stroke-width="2.5"/>
        <text x="28" y="24" fill="#B8C5D6" font-family="JetBrains Mono,monospace" font-size="9">Curve (cyan) • Tangent slope (teal)</text>
      `;
      lab.querySelector('#math-x-val').textContent = x0.toFixed(1);
      lab.querySelector('#math-fx-val').textContent = y0.toFixed(3);
      lab.querySelector('#math-dfx-val').textContent = slope.toFixed(3);
    }

    function drawMatrix() {
      if (!matSvg || !angSl || !sxSl || !shSl) return;
      const rad = (Number(angSl.value) * Math.PI) / 180;
      const sx = Number(sxSl.value);
      const sh = Number(shSl.value);
      const cos = Math.cos(rad), sin = Math.sin(rad);
      const a = cos * sx, b = -sin + cos * sh, c = sin * sx, d = cos + sin * sh;
      const det = a * d - b * c;
      const ox = 180, oy = 102, sc = 42;
      const p = (x, y) => [ox + (a * x + b * y) * sc, oy - (c * x + d * y) * sc];
      const o = p(0, 0), p1 = p(1, 0), p2 = p(1, 1), p3 = p(0, 1);
      matSvg.innerHTML = `
        <line x1="40" y1="${oy}" x2="320" y2="${oy}" stroke="#2A3B52" stroke-width="1"/>
        <line x1="${ox}" y1="16" x2="${ox}" y2="178" stroke="#2A3B52" stroke-width="1"/>
        <rect x="${ox}" y="${oy - sc}" width="${sc}" height="${sc}" fill="none" stroke="rgba(220,235,250,0.25)" stroke-dasharray="4 3"/>
        <polygon points="${o[0]},${o[1]} ${p1[0]},${p1[1]} ${p2[0]},${p2[1]} ${p3[0]},${p3[1]}" fill="rgba(57,184,213,0.25)" stroke="#39B8D5" stroke-width="2"/>
        <line x1="${o[0]}" y1="${o[1]}" x2="${p1[0]}" y2="${p1[1]}" stroke="#3867E8" stroke-width="3"/>
        <line x1="${o[0]}" y1="${o[1]}" x2="${p3[0]}" y2="${p3[1]}" stroke="#25836A" stroke-width="3"/>
        <circle cx="${p1[0]}" cy="${p1[1]}" r="4" fill="#3867E8"/><circle cx="${p3[0]}" cy="${p3[1]}" r="4" fill="#25836A"/>
        <text x="20" y="24" fill="#B8C5D6" font-family="JetBrains Mono,monospace" font-size="9">Transformed unit square (dashed = original)</text>
      `;
      lab.querySelector('#math-angle-val').textContent = `${angSl.value}°`;
      lab.querySelector('#math-sx-val').textContent = sx.toFixed(1);
      lab.querySelector('#math-shear-val').textContent = sh.toFixed(1);
      lab.querySelector('#math-mat-eq').textContent = `[ ${a.toFixed(2)}  ${b.toFixed(2)} ; ${c.toFixed(2)}  ${d.toFixed(2)} ]`;
      lab.querySelector('#math-det-val').textContent = det.toFixed(2);
    }

    function drawProb() {
      if (!probSvg || !muSl || !sgSl) return;
      const mu = Number(muSl.value);
      const sg = Number(sgSl.value);
      const tx = (x) => 30 + ((x + 4.5) / 9) * 300;
      const pdf = (x) => (1 / (sg * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * Math.pow((x - mu) / sg, 2));
      const ty = (p) => 160 - p * 155;
      const allPts = [];
      const bandPts = [`${tx(mu - sg).toFixed(1)},160`];
      for (let x = -4.5; x <= 4.5; x += 0.12) {
        allPts.push(`${tx(x).toFixed(1)},${ty(pdf(x)).toFixed(1)}`);
        if (x >= mu - sg && x <= mu + sg) bandPts.push(`${tx(x).toFixed(1)},${ty(pdf(x)).toFixed(1)}`);
      }
      bandPts.push(`${tx(mu + sg).toFixed(1)},160`);
      probSvg.innerHTML = `
        <line x1="25" y1="160" x2="335" y2="160" stroke="#2A3B52" stroke-width="1.4"/>
        <polygon points="${bandPts.join(' ')}" fill="rgba(57,184,213,0.28)"/>
        <polyline points="${allPts.join(' ')}" fill="none" stroke="#39B8D5" stroke-width="2.6"/>
        <line x1="${tx(mu).toFixed(1)}" y1="22" x2="${tx(mu).toFixed(1)}" y2="160" stroke="#DCEBFA" stroke-dasharray="4 3"/>
        <text x="24" y="24" fill="#B8C5D6" font-family="JetBrains Mono,monospace" font-size="9">Shaded band = μ ± 1σ</text>
      `;
      lab.querySelector('#math-mu-val').textContent = mu.toFixed(1);
      lab.querySelector('#math-sigma-val').textContent = sg.toFixed(1);
      lab.querySelector('#math-peak-val').textContent = pdf(mu).toFixed(3);
    }

    const onTab = (e) => {
      const target = e.currentTarget.dataset.mathTab;
      tabs.forEach((t) => {
        const act = t.dataset.mathTab === target;
        t.classList.toggle('is-active', act);
        t.setAttribute('aria-selected', act ? 'true' : 'false');
      });
      panes.forEach((p) => { p.hidden = p.dataset.mathPane !== target; });
    };

    tabs.forEach((t) => t.addEventListener('click', onTab));
    [fnSel, xSlider].forEach((el) => el && el.addEventListener('input', drawCalculus));
    [angSl, sxSl, shSl].forEach((el) => el && el.addEventListener('input', drawMatrix));
    [muSl, sgSl].forEach((el) => el && el.addEventListener('input', drawProb));

    drawCalculus();
    drawMatrix();
    drawProb();

    return () => {
      tabs.forEach((t) => t.removeEventListener('click', onTab));
      [fnSel, xSlider].forEach((el) => el && el.removeEventListener('input', drawCalculus));
      [angSl, sxSl, shSl].forEach((el) => el && el.removeEventListener('input', drawMatrix));
      [muSl, sgSl].forEach((el) => el && el.removeEventListener('input', drawProb));
    };
  }

  /* ------------------------------------------------------------------------
     Interactive Electronics Visual Lab
     Tabs: 1) Logic Gate Simulator  2) Oscilloscope Waveform  3) IoT Sensor Flow
     ------------------------------------------------------------------------ */
  function electronicsLabHtml() {
    return `
      <div id="elec-visual-lab" class="domain-lab-card">
        <div class="flex-between mb-3" style="gap:0.75rem;flex-wrap:wrap;">
          <div class="segmented" role="tablist" aria-label="Electronics visualizations">
            <button type="button" class="seg-btn is-active" role="tab" aria-selected="true" data-elec-tab="logic">Logic Gate Simulator</button>
            <button type="button" class="seg-btn" role="tab" aria-selected="false" data-elec-tab="scope">Oscilloscope Waveform</button>
            <button type="button" class="seg-btn" role="tab" aria-selected="false" data-elec-tab="iot">IoT Sensor Circuit</button>
          </div>
          <span class="domain-badge domain-badge--elec">Interactive SVG Circuit</span>
        </div>

        <div data-elec-pane="logic">
          <div class="lab-grid">
            <div class="lab-stage">
              <svg id="elec-gate-svg" viewBox="0 0 360 175" class="lab-svg" role="img" aria-label="Interactive digital logic gate circuit"></svg>
            </div>
            <div class="lab-controls">
              <label class="form-label" for="elec-gate-sel">Gate Type</label>
              <select id="elec-gate-sel" class="form-control mb-2">
                <option value="AND">AND (A · B)</option>
                <option value="OR">OR (A + B)</option>
                <option value="XOR">XOR (A ⊕ B)</option>
                <option value="NAND">NAND (¬(A · B))</option>
                <option value="NOT">NOT (¬A)</option>
              </select>
              <div class="flex-row mb-2">
                <button type="button" class="btn btn-outline btn-xs" id="elec-toggle-a" aria-pressed="true">Input A = 1</button>
                <button type="button" class="btn btn-outline btn-xs" id="elec-toggle-b" aria-pressed="false">Input B = 0</button>
              </div>
              <div class="lab-readout mono text-xs">
                <div>Output Q = <strong id="elec-out-q" style="color:var(--cyan-accent);">0</strong> (<span id="elec-led-state">LED OFF</span>)</div>
                <div id="elec-gate-eq">Rule: Q = A AND B</div>
              </div>
            </div>
          </div>
        </div>

        <div data-elec-pane="scope" hidden>
          <div class="lab-grid">
            <div class="lab-stage">
              <svg id="elec-scope-svg" viewBox="0 0 360 175" class="lab-svg" role="img" aria-label="Oscilloscope waveform display"></svg>
            </div>
            <div class="lab-controls">
              <label class="form-label" for="elec-wave-sel">Signal Type</label>
              <select id="elec-wave-sel" class="form-control mb-2">
                <option value="sine">Sine Wave (Analog)</option>
                <option value="square">Square Wave (Digital PWM)</option>
                <option value="triangle">Triangle Wave</option>
              </select>
              <label class="form-label" for="elec-freq">Frequency = <span id="elec-freq-val" class="mono text-royal">2 Hz</span></label>
              <input id="elec-freq" type="range" min="1" max="5" step="0.5" value="2" class="lab-range mb-2">
              <label class="form-label" for="elec-amp">Amplitude = <span id="elec-amp-val" class="mono text-royal">3.3 V</span></label>
              <input id="elec-amp" type="range" min="1" max="5" step="0.5" value="3.3" class="lab-range mb-2">
            </div>
          </div>
        </div>

        <div data-elec-pane="iot" hidden>
          <div class="lab-grid">
            <div class="lab-stage">
              <svg id="elec-iot-svg" viewBox="0 0 360 175" class="lab-svg" role="img" aria-label="IoT sensor microcontroller current flow diagram"></svg>
            </div>
            <div class="lab-controls">
              <label class="form-label" for="elec-temp">Simulated Sensor Temp = <span id="elec-temp-val" class="mono text-royal">29 °C</span></label>
              <input id="elec-temp" type="range" min="15" max="45" step="1" value="29" class="lab-range mb-2">
              <div class="lab-readout mono text-xs">
                <div>ADC Reading: <strong id="elec-adc-val">594 / 1023</strong></div>
                <div>Alert Status: <strong id="elec-iot-alert">NORMAL (GREEN LED)</strong></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function initElectronicsLab(root) {
    const lab = root.querySelector('#elec-visual-lab');
    if (!lab) return () => {};
    const tabs = lab.querySelectorAll('[data-elec-tab]');
    const panes = lab.querySelectorAll('[data-elec-pane]');

    let inA = 1, inB = 0;
    const gateSel = lab.querySelector('#elec-gate-sel');
    const btnA = lab.querySelector('#elec-toggle-a');
    const btnB = lab.querySelector('#elec-toggle-b');
    const gateSvg = lab.querySelector('#elec-gate-svg');

    const waveSel = lab.querySelector('#elec-wave-sel');
    const freqSl = lab.querySelector('#elec-freq');
    const ampSl = lab.querySelector('#elec-amp');
    const scopeSvg = lab.querySelector('#elec-scope-svg');

    const tempSl = lab.querySelector('#elec-temp');
    const iotSvg = lab.querySelector('#elec-iot-svg');

    function evalGate(g, a, b) {
      if (g === 'OR') return a | b;
      if (g === 'XOR') return a ^ b;
      if (g === 'NAND') return (a & b) ? 0 : 1;
      if (g === 'NOT') return a ? 0 : 1;
      return a & b;
    }

    function drawGate() {
      if (!gateSvg || !gateSel) return;
      const g = gateSel.value;
      const q = evalGate(g, inA, inB);
      const wireA = inA ? '#39B8D5' : '#475569';
      const wireB = inB ? '#39B8D5' : '#475569';
      const wireQ = q ? '#25836A' : '#475569';
      if (btnA) { btnA.textContent = `Input A = ${inA}`; btnA.className = `btn ${inA ? 'btn-primary' : 'btn-outline'} btn-xs`; btnA.setAttribute('aria-pressed', inA ? 'true' : 'false'); }
      if (btnB) { btnB.disabled = g === 'NOT'; btnB.textContent = g === 'NOT' ? 'Input B (n/a)' : `Input B = ${inB}`; btnB.className = `btn ${g !== 'NOT' && inB ? 'btn-primary' : 'btn-outline'} btn-xs`; btnB.setAttribute('aria-pressed', inB ? 'true' : 'false'); }
      gateSvg.innerHTML = `
        <path d="M40 ${g === 'NOT' ? '88' : '64'} H118" stroke="${wireA}" stroke-width="3.2" ${inA ? 'class="svg-flow-dash" stroke-dasharray="8 6"' : ''}/>
        ${g === 'NOT' ? '' : `<path d="M40 112 H118" stroke="${wireB}" stroke-width="3.2" ${inB ? 'class="svg-flow-dash" stroke-dasharray="8 6"' : ''}/>`}
        <rect x="118" y="46" width="110" height="84" rx="14" fill="#14243A" stroke="#DCEBFA" stroke-width="2.2"/>
        <text x="173" y="92" text-anchor="middle" fill="#39B8D5" font-family="JetBrains Mono,monospace" font-size="16" font-weight="700">${g}</text>
        <path d="M228 88 H292" stroke="${wireQ}" stroke-width="3.4" ${q ? 'class="svg-flow-dash" stroke-dasharray="8 6"' : ''}/>
        <circle cx="308" cy="88" r="16" fill="${q ? '#25836A' : '#1E293B'}" stroke="${q ? '#9EDEC8' : '#475569'}" stroke-width="2.5"/>
        <text x="308" y="92" text-anchor="middle" fill="#FFFFFF" font-family="JetBrains Mono,monospace" font-size="11" font-weight="700">${q}</text>
        <text x="26" y="${g === 'NOT' ? '92' : '68'}" fill="#DCEBFA" font-family="JetBrains Mono,monospace" font-size="11">${inA}</text>
        ${g === 'NOT' ? '' : `<text x="26" y="116" fill="#DCEBFA" font-family="JetBrains Mono,monospace" font-size="11">${inB}</text>`}
        <text x="308" y="122" text-anchor="middle" fill="#B8C5D6" font-family="JetBrains Mono,monospace" font-size="9">LED ${q ? 'ON' : 'OFF'}</text>
      `;
      lab.querySelector('#elec-out-q').textContent = String(q);
      lab.querySelector('#elec-led-state').textContent = q ? 'LED ON (HIGH)' : 'LED OFF (LOW)';
      lab.querySelector('#elec-gate-eq').textContent = g === 'NOT' ? `Rule: Q = NOT(${inA})` : `Rule: Q = ${inA} ${g} ${inB}`;
    }

    function drawScope() {
      if (!scopeSvg || !waveSel || !freqSl || !ampSl) return;
      const type = waveSel.value;
      const freq = Number(freqSl.value);
      const amp = Number(ampSl.value);
      const pxAmp = (amp / 5) * 60;
      const pts = [];
      for (let x = 0; x <= 320; x += 2) {
        const phase = (x / 320) * freq * 2 * Math.PI;
        let v = 0;
        if (type === 'square') v = Math.sin(phase) >= 0 ? 1 : -1;
        else if (type === 'triangle') v = (2 / Math.PI) * Math.asin(Math.sin(phase));
        else v = Math.sin(phase);
        pts.push(`${(20 + x).toFixed(1)},${(88 - v * pxAmp).toFixed(1)}`);
      }
      scopeSvg.innerHTML = `
        <line x1="20" y1="88" x2="340" y2="88" stroke="rgba(220,235,250,0.2)" stroke-width="1"/>
        <line x1="180" y1="16" x2="180" y2="160" stroke="rgba(220,235,250,0.2)" stroke-width="1"/>
        <polyline points="${pts.join(' ')}" fill="none" stroke="${type === 'square' ? '#25836A' : '#39B8D5'}" stroke-width="2.5"/>
        <text x="24" y="24" fill="#9EDEC8" font-family="JetBrains Mono,monospace" font-size="9">CH1 • ${type.toUpperCase()} • ${freq} Hz • ±${amp.toFixed(1)} V</text>
      `;
      lab.querySelector('#elec-freq-val').textContent = `${freq} Hz`;
      lab.querySelector('#elec-amp-val').textContent = `${amp.toFixed(1)} V`;
    }

    function drawIot() {
      if (!iotSvg || !tempSl) return;
      const temp = Number(tempSl.value);
      const adc = Math.round(((temp - 15) / 30) * 1023);
      const high = temp >= 36;
      const col = high ? '#D99A32' : '#25836A';
      iotSvg.innerHTML = `
        <rect x="24" y="58" width="76" height="58" rx="8" fill="#14243A" stroke="#39B8D5" stroke-width="2"/>
        <text x="62" y="84" text-anchor="middle" fill="#39B8D5" font-family="JetBrains Mono,monospace" font-size="13" font-weight="700">${temp}°C</text>
        <text x="62" y="102" text-anchor="middle" fill="#B8C5D6" font-family="JetBrains Mono,monospace" font-size="8">SENSOR</text>
        <line x1="100" y1="87" x2="146" y2="87" stroke="#39B8D5" stroke-width="2.5" stroke-dasharray="5 5" class="svg-flow-dash"/>
        <rect x="146" y="48" width="84" height="78" rx="8" fill="#13313B" stroke="#25836A" stroke-width="2"/>
        <text x="188" y="84" text-anchor="middle" fill="#F8FAFC" font-family="JetBrains Mono,monospace" font-size="10" font-weight="700">ARDUINO</text>
        <text x="188" y="100" text-anchor="middle" fill="#9EDEC8" font-family="JetBrains Mono,monospace" font-size="8">ADC ${adc}</text>
        <line x1="230" y1="87" x2="274" y2="87" stroke="${col}" stroke-width="2.5" stroke-dasharray="5 5" class="svg-flow-dash"/>
        <circle cx="298" cy="87" r="24" fill="${col}" fill-opacity="0.24" stroke="${col}" stroke-width="2.4"/>
        <text x="298" y="91" text-anchor="middle" fill="#F8FAFC" font-family="JetBrains Mono,monospace" font-size="9" font-weight="700">${high ? 'WARN' : 'OK'}</text>
      `;
      lab.querySelector('#elec-temp-val').textContent = `${temp} °C`;
      lab.querySelector('#elec-adc-val').textContent = `${adc} / 1023`;
      const al = lab.querySelector('#elec-iot-alert');
      al.textContent = high ? 'THRESHOLD EXCEEDED (AMBER LED)' : 'NORMAL (GREEN LED)';
      al.style.color = high ? '#D99A32' : '#9EDEC8';
    }

    const onTab = (e) => {
      const target = e.currentTarget.dataset.elecTab;
      tabs.forEach((t) => {
        const act = t.dataset.elecTab === target;
        t.classList.toggle('is-active', act);
        t.setAttribute('aria-selected', act ? 'true' : 'false');
      });
      panes.forEach((p) => { p.hidden = p.dataset.elecPane !== target; });
    };
    const onTogA = () => { inA = inA ? 0 : 1; drawGate(); };
    const onTogB = () => { inB = inB ? 0 : 1; drawGate(); };

    tabs.forEach((t) => t.addEventListener('click', onTab));
    if (gateSel) gateSel.addEventListener('change', drawGate);
    if (btnA) btnA.addEventListener('click', onTogA);
    if (btnB) btnB.addEventListener('click', onTogB);
    [waveSel, freqSl, ampSl].forEach((el) => el && el.addEventListener('input', drawScope));
    if (tempSl) tempSl.addEventListener('input', drawIot);

    drawGate();
    drawScope();
    drawIot();

    return () => {
      tabs.forEach((t) => t.removeEventListener('click', onTab));
      if (gateSel) gateSel.removeEventListener('change', drawGate);
      if (btnA) btnA.removeEventListener('click', onTogA);
      if (btnB) btnB.removeEventListener('click', onTogB);
      [waveSel, freqSl, ampSl].forEach((el) => el && el.removeEventListener('input', drawScope));
      if (tempSl) tempSl.removeEventListener('input', drawIot);
    };
  }

  window.CSHub.visuals = {
    DOMAIN_META,
    getDomainMeta,
    domainBadgeHtml,
    topicIllustration,
    mathLabHtml,
    initMathLab,
    electronicsLabHtml,
    initElectronicsLab
  };
})();
