/* ==========================================================================
   CS WORKSHOP HUB — RULE-BASED RECOMMENDATION ENGINE
   Transparent JavaScript matching for:
   1. AI Workshop Finder (natural-language parser + weighted multi-factor score)
   2. AI Team Finder (matching skills, missing skills & compatibility notes)
   NOTE: No external AI API or LLM is connected. Explicitly disclosed in UI.
   ========================================================================== */

window.CSHub = window.CSHub || {};

(function () {
  'use strict';

  const KEYWORD_CATEGORIES = [
    { kw: ['generative ai', 'gen ai', 'prompt', 'llm', 'artificial intelligence', ' ai ', 'ai '], cat: 'AI' },
    { kw: ['machine learning', 'ml', 'scikit', 'classification', 'regression'], cat: 'Machine Learning' },
    { kw: ['python', 'automation', 'scripting'], cat: 'Python' },
    { kw: ['java', 'spring', 'backend', 'rest'], cat: 'Java' },
    { kw: ['data science', 'pandas', 'analytics', 'visualization', 'csv'], cat: 'Data Science' },
    { kw: ['web', 'html', 'css', 'javascript', 'frontend', 'responsive'], cat: 'Web Development' },
    { kw: ['cyber', 'security', 'owasp', 'xss', 'ethical'], cat: 'Cyber Security' },
    { kw: ['cloud', 'docker', 'container', 'ci/cd', 'deployment'], cat: 'Cloud Computing' },
    { kw: ['iot', 'sensor', 'esp32', 'embedded', 'agri'], cat: 'IoT' },
    { kw: ['research', 'ieee', 'paper', 'methodology'], cat: 'Research' },
    { kw: ['career', 'resume', 'interview', 'github', 'portfolio'], cat: 'Career Development' },
    { kw: ['seminar', 'quantum', 'green computing'], cat: 'Technical Seminars' },
    { kw: ['hackathon', 'sprint', 'competition'], cat: 'Hackathons' },
    { kw: ['bootcamp'], cat: 'Bootcamps' },
    { kw: ['certificate', 'certification', 'full-stack'], cat: 'Certification Programs' }
  ];

  const COURSES_MAP = [
    { kw: ['fy bcs', 'fybcs'], val: 'FY BCS' },
    { kw: ['sy bcs', 'sybcs'], val: 'SY BCS' },
    { kw: ['ty bcs', 'tybcs'], val: 'TY BCS' },
    { kw: ['fy bca', 'fybca'], val: 'FY BCA' },
    { kw: ['sy bca', 'sybca'], val: 'SY BCA' },
    { kw: ['ty bca', 'tybca'], val: 'TY BCA' },
    { kw: ['msc data', 'data science msc'], val: 'MSc Data Science' },
    { kw: ['msc it'], val: 'MSc IT' },
    { kw: ['msc cs', 'msc computer'], val: 'MSc Computer Science' },
    { kw: ['bsc cs', 'bsc computer'], val: 'BSc Computer Science' },
    { kw: ['mca'], val: 'MCA' }
  ];

  function parseNaturalQuery(rawQuery) {
    const q = ` ${String(rawQuery || '').toLowerCase().trim()} `;
    const parsed = {
      categories: [],
      budget: 'any',
      mode: 'Any',
      level: 'Any',
      course: '',
      certificateOnly: false,
      nearSangamner: false,
      tokens: q.split(/\s+/).filter((t) => t.length > 2)
    };

    if (/\bfree\b|₹0|\bno fee\b|\bzero\b/.test(q)) parsed.budget = 'free';
    else {
      const rupeeMatch = q.match(/(?:under|below|less than|<)\s*(?:₹|rs\.?|inr)?\s*(\d{2,4})/);
      if (rupeeMatch) {
        const cap = Number(rupeeMatch[1]);
        if (cap <= 100) parsed.budget = '100';
        else if (cap <= 500) parsed.budget = '500';
        else if (cap <= 1000) parsed.budget = '1000';
        else if (cap <= 2000) parsed.budget = '2000';
      }
    }

    if (/\bonline\b|\bvirtual\b|\bzoom\b|\bmeet\b|\bteams\b/.test(q)) parsed.mode = 'Online';
    else if (/\boffline\b|\bon campus\b|\bsangamner\b|\bin person\b/.test(q)) parsed.mode = 'Offline';
    else if (/\bhybrid\b/.test(q)) parsed.mode = 'Hybrid';

    if (/\bsangamner\b|\bcampus\b|\bnear\b/.test(q)) parsed.nearSangamner = true;

    if (/\bbeginner\b|\bintro\b|\bfirst year\b|\bbasic\b|\bstart\b/.test(q)) parsed.level = 'Beginner';
    else if (/\bintermediate\b/.test(q)) parsed.level = 'Intermediate';
    else if (/\badvanced\b|\bexpert\b/.test(q)) parsed.level = 'Advanced';

    if (/\bcertificate\b|\bcertification\b/.test(q)) parsed.certificateOnly = true;

    for (const c of COURSES_MAP) {
      if (c.kw.some((k) => q.includes(k))) {
        parsed.course = c.val;
        break;
      }
    }

    for (const entry of KEYWORD_CATEGORIES) {
      if (entry.kw.some((k) => q.includes(k))) {
        if (!parsed.categories.includes(entry.cat)) parsed.categories.push(entry.cat);
      }
    }

    return parsed;
  }

  function budgetCapValue(budgetKey) {
    if (budgetKey === 'free') return 0;
    if (budgetKey === '100') return 100;
    if (budgetKey === '500') return 500;
    if (budgetKey === '1000') return 1000;
    if (budgetKey === '2000') return 2000;
    return Infinity;
  }

  function recommendWorkshops(workshops, prefs = {}) {
    const queryParsed = parseNaturalQuery(prefs.query || '');
    const budgetKey = prefs.budget && prefs.budget !== 'auto' ? prefs.budget : queryParsed.budget;
    const cap = budgetCapValue(budgetKey);
    const modePref = prefs.mode && prefs.mode !== 'Any' ? prefs.mode : queryParsed.mode;
    const levelPref = prefs.level && prefs.level !== 'Any' ? prefs.level : queryParsed.level;
    const coursePref = prefs.course || queryParsed.course || '';
    const goalPref = prefs.careerGoal || '';
    const certPref = prefs.certificate === 'yes' || queryParsed.certificateOnly;
    const maxHours = prefs.duration === 'short' ? 2.5 : prefs.duration === 'medium' ? 4 : prefs.duration === 'long' ? 24 : Infinity;
    const userSkills = String(prefs.skills || '')
      .toLowerCase()
      .split(/[,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const interests = String(prefs.interests || '')
      .toLowerCase()
      .split(/[,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const activePool = workshops.filter((w) => w.status === 'upcoming' && w.approvalStatus === 'Published' && !w.cancelled);

    const scored = activePool.map((ws) => {
      let score = 28; // baseline eligibility
      const reasons = [];
      const wsText = `${ws.title} ${ws.category} ${ws.shortDesc} ${(ws.skills || []).join(' ')} ${(ws.topics || []).join(' ')}`.toLowerCase();

      // Category / NL keyword match (up to +30)
      if (queryParsed.categories.length > 0) {
        if (queryParsed.categories.includes(ws.category)) {
          score += 30;
          reasons.push(`Matches your topic interest (${ws.category}).`);
        } else {
          score -= 10;
        }
      }

      // Free-text token bonus
      if (prefs.query && queryParsed.tokens.length) {
        const hits = queryParsed.tokens.filter((t) => wsText.includes(t) && !['find', 'show', 'suggest', 'workshops', 'workshop', 'free', 'under', 'for', 'students', 'near', 'online', 'offline'].includes(t));
        if (hits.length) {
          score += Math.min(18, hits.length * 7);
          reasons.push(`Keyword match: ${[...new Set(hits)].slice(0, 3).join(', ')}.`);
        }
      }

      // Interests match (up to +18)
      if (interests.length) {
        const matchedInt = interests.filter((it) => wsText.includes(it));
        if (matchedInt.length) {
          score += Math.min(18, matchedInt.length * 9);
          reasons.push(`Aligned with your interest in ${matchedInt.join(', ')}.`);
        }
      }

      // Career goal match (+18)
      if (goalPref && Array.isArray(ws.careerGoals) && ws.careerGoals.includes(goalPref)) {
        score += 18;
        reasons.push(`Directly supports the ${goalPref} career pathway.`);
      }

      // Course eligibility (+10 / -8)
      if (coursePref) {
        const eligible = !Array.isArray(ws.eligibility) || ws.eligibility.includes('All UG / PG') || ws.eligibility.includes(coursePref);
        if (eligible) {
          score += 10;
          reasons.push(`Open to ${coursePref} students.`);
        } else {
          score -= 18;
        }
      }

      // Budget fit (+14 / hard penalty if over cap)
      const price = Number(ws.price || 0);
      if (price <= cap) {
        score += budgetKey === 'free' ? 14 : 9;
        if (price === 0) reasons.push('Free registration (₹0).');
        else if (cap < Infinity) reasons.push(`Within your budget (₹${price} ≤ ₹${cap}).`);
      } else {
        score -= 40;
      }

      // Mode fit (+12 / -16)
      if (modePref && modePref !== 'Any') {
        if (ws.mode === modePref) {
          score += 12;
          reasons.push(`Matches preferred mode (${ws.mode}).`);
        } else if (ws.mode === 'Hybrid' && (modePref === 'Online' || modePref === 'Offline')) {
          score += 6;
          reasons.push(`Available in Hybrid mode (includes ${modePref}).`);
        } else {
          score -= 22;
        }
      }

      // Level fit (+10)
      if (levelPref && levelPref !== 'Any') {
        if (ws.level === levelPref) {
          score += 10;
          reasons.push(`Tailored for ${ws.level} level.`);
        } else {
          score -= 6;
        }
      }

      // Duration fit (+6)
      const dur = Number(ws.durationHours || 3);
      if (dur <= maxHours) {
        score += 4;
      } else {
        score -= 10;
      }

      // Certificate (+6)
      if (certPref) {
        if (ws.certificate) {
          score += 6;
          reasons.push('Includes participation certificate (demo).');
        } else {
          score -= 12;
        }
      }

      // Skill growth vs overlap (prefer complementary / building next step)
      if (userSkills.length) {
        const wsSkillsLower = (ws.skills || []).map((s) => s.toLowerCase());
        const overlap = userSkills.filter((sk) => wsSkillsLower.some((w) => w.includes(sk) || sk.includes(w)));
        const newSkills = (ws.skills || []).filter((w) => !userSkills.some((sk) => w.toLowerCase().includes(sk)));
        if (overlap.length > 0 && newSkills.length > 0) {
          score += 8;
          reasons.push(`Builds directly on ${overlap[0]} to unlock ${newSkills[0]}.`);
        } else if (newSkills.length > 0) {
          score += 5;
          reasons.push(`Expands your toolkit with ${newSkills.slice(0, 2).join(', ')}.`);
        }
      }

      // Location note
      if (queryParsed.nearSangamner && (ws.location || '').toLowerCase().includes('sangamner')) {
        score += 6;
        reasons.push('Hosted on campus in Sangamner.');
      }

      const clamped = Math.max(8, Math.min(99, Math.round(score)));
      // Suggest a logical next workshop
      const nextWs = activePool.find(
        (other) =>
          other.id !== ws.id &&
          ((goalPref && (other.careerGoals || []).includes(goalPref)) ||
            (other.category === ws.category) ||
            (other.level === 'Intermediate' && ws.level === 'Beginner'))
      );

      if (reasons.length === 0) {
        reasons.push(`Recommended ${ws.category} track open for Technofest 2026–27 exploration.`);
      }

      return {
        workshop: ws,
        score: clamped,
        reasons: reasons.slice(0, 4),
        skillsDeveloped: ws.skills || [],
        careerRelevance: (ws.careerGoals || []).slice(0, 3).join(' • ') || 'Broad CS foundation',
        nextWorkshop: nextWs ? { id: nextWs.id, title: nextWs.title, category: nextWs.category } : null
      };
    });

    // Respect strict filters when user clearly asks free/under/online/offline
    let ranked = scored.sort((a, b) => b.score - a.score);
    if (budgetKey === 'free') {
      const onlyFree = ranked.filter((r) => Number(r.workshop.price || 0) === 0);
      if (onlyFree.length) ranked = onlyFree;
    } else if (cap < Infinity) {
      const withinCap = ranked.filter((r) => Number(r.workshop.price || 0) <= cap);
      if (withinCap.length) ranked = withinCap;
    }

    return {
      parsed: queryParsed,
      effectiveFilters: { budgetKey, cap, modePref, levelPref, coursePref, goalPref, certPref },
      results: ranked.slice(0, 6)
    };
  }

  function findTeammates(students, req = {}) {
    const neededTech = String(req.technologies || '')
      .toLowerCase()
      .split(/[,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const neededRoles = String(req.roles || '')
      .toLowerCase()
      .split(/[,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const ideaTokens = String(req.idea || '')
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length > 3);
    const groupPref = req.group || 'Any';

    return students
      .map((stu) => {
        const stuSkills = (stu.skills || []).map((s) => s.toLowerCase());
        const stuInterests = (stu.interests || []).map((s) => s.toLowerCase());
        const stuRoles = (stu.roles || []).map((s) => s.toLowerCase());

        const matchingSkills = [];
        const missingSkills = [];

        neededTech.forEach((nt) => {
          if (stuSkills.some((sk) => sk.includes(nt) || nt.includes(sk))) {
            matchingSkills.push(nt);
          } else {
            missingSkills.push(nt);
          }
        });

        const matchingRoles = neededRoles.filter((nr) =>
          stuRoles.some((r) => r.includes(nr) || nr.includes(r))
        );

        const ideaHits = ideaTokens.filter(
          (tok) =>
            stuInterests.some((it) => it.includes(tok)) ||
            stuSkills.some((sk) => sk.includes(tok))
        );

        let score = 35;
        if (neededTech.length) {
          score += Math.round((matchingSkills.length / neededTech.length) * 38);
        }
        if (neededRoles.length) {
          score += Math.round((matchingRoles.length / neededRoles.length) * 18);
        }
        score += Math.min(12, ideaHits.length * 4);

        const isPG = /msc|mca/i.test(stu.course);
        if (groupPref === 'UG' && !isPG) score += 8;
        else if (groupPref === 'PG' && isPG) score += 8;
        else if (groupPref === 'Mixed UG + PG') score += 5;

        const reasons = [];
        if (matchingSkills.length) reasons.push(`Strong match on ${matchingSkills.join(', ')}.`);
        if (matchingRoles.length) reasons.push(`Covers requested role(s): ${matchingRoles.join(', ')}.`);
        if (ideaHits.length) reasons.push(`Interest overlap with your project domain (${[...new Set(ideaHits)].slice(0, 2).join(', ')}).`);
        if (!reasons.length) reasons.push(`Brings complementary strengths (${stu.skills.slice(0, 2).join(', ')}) from ${stu.course}.`);

        return {
          student: stu,
          score: Math.max(25, Math.min(98, score)),
          matchingSkills: matchingSkills.length ? matchingSkills : [],
          missingSkills,
          explanation: reasons.join(' ')
        };
      })
      .sort((a, b) => b.score - a.score);
  }

  window.CSHub.aiEngine = {
    parseNaturalQuery,
    recommendWorkshops,
    findTeammates
  };
})();
