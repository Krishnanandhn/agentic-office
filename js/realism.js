/* ---------- Realism Engine ----------
   Simulated work-day clock, shifts, skills / energy / morale, task classification,
   delegation, dependency-aware work pipeline, review & rework, blockers, stand-ups with
   generated minutes, and an activity feed. Pure logic: no THREE dependency, reads A / T / MT.
-------------------------------------------------------------------------------------- */
const jparse = (s, d) => { try { return s ? JSON.parse(s) : d; } catch (_) { return d; } };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const REAL = Object.assign({ skipOff: true, blockers: true, rework: true, overtime: true }, jparse(localStorage.getItem("ao_realism"), {}));
function saveReal() { try { localStorage.setItem("ao_realism", JSON.stringify(REAL)); } catch (_) {} }

/* ===== Simulated clock ===== */
const SPEEDS = [0, 1, 3, 10, 30];          // simulated minutes per real second
const SKIP_SPEED = 240;                     // used automatically while the office is empty
const CLK = { base: 0, abs: 0, speed: 3, day: 0, dow: 1, skipping: false };
const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function dowFor(day) { const d = new Date(CLK.base); d.setDate(d.getDate() + day); return d.getDay(); }
function initClock(saved) {
  const b = new Date(); b.setHours(0, 0, 0, 0);
  CLK.base = saved && saved.base ? saved.base : b.getTime();
  if (saved && Number.isFinite(saved.abs)) CLK.abs = saved.abs;
  else { let d = 0; while ([0, 6].includes(dowFor(d))) d++; CLK.abs = d * 1440 + 9 * 60 + 5; }
  CLK.speed = saved && SPEEDS.includes(saved.speed) ? saved.speed : 3;
  CLK.day = Math.floor(CLK.abs / 1440); CLK.dow = dowFor(CLK.day);
}
const dayMin = () => CLK.abs % 1440;
const isWorkDay = () => CLK.dow >= 1 && CLK.dow <= 5;
const isBiz = () => isWorkDay() && dayMin() >= 540 && dayMin() < 1080;
const hhmm = m => String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(Math.floor(m % 60)).padStart(2, "0");
const clockStr = () => DOW[CLK.dow] + " " + hhmm(dayMin());
function stampOf(abs) { const day = Math.floor(abs / 1440); return DOW[dowFor(day)] + " " + hhmm(abs % 1440); }
function dateStr() { const d = new Date(CLK.base); d.setDate(d.getDate() + CLK.day); return d.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" }); }
const durStr = mins => { mins = Math.max(0, Math.round(mins)); return mins >= 60 ? Math.floor(mins / 60) + "h " + (mins % 60 ? String(mins % 60).padStart(2, "0") + "m" : "") : mins + "m"; };

function realActive() { return T.some(t => t.real && !t.done && !t.err && t.phase !== "done"); }
function isQuiet() { return A.every(a => a.state === "off") && !realActive(); }

/* returns simulated minutes elapsed this frame */
function tickClock(dt) {
  if (CLK.speed === 0) { CLK.skipping = false; return 0; }
  CLK.skipping = REAL.skipOff && isQuiet();
  const m = Math.min(12, dt * (CLK.skipping ? SKIP_SPEED : CLK.speed));
  CLK.abs += m;
  const d = Math.floor(CLK.abs / 1440);
  if (d !== CLK.day) { CLK.day = d; CLK.dow = dowFor(d); onNewDay(); }
  return m;
}
const walkMul = () => CLK.speed === 0 ? 0 : clamp(1 + (CLK.speed - 1) / 2, 1, 6);

/* ===== Activity feed ===== */
const FEED = [];
function feed(txt, who, kind, tid) {
  FEED.push({ a: Math.round(CLK.abs), w: who === undefined || who === null ? -1 : who, k: kind || "sys", t: txt, id: tid || 0 });
  if (FEED.length > 300) FEED.splice(0, FEED.length - 300);
  if (typeof onFeed === "function") onFeed();
}
const thist = (t, s) => { t.h.push([Date.now(), s, Math.round(CLK.abs)]); };

/* ===== Skills, seniority, energy, morale ===== */
const SKILLS = ["strategy", "product", "code", "devops", "design", "research", "writing", "qa", "data", "sales", "support"];
const SKILL_LABEL = { strategy: "Strategy", product: "Product", code: "Engineering", devops: "DevOps", design: "Design", research: "Research", writing: "Writing", qa: "QA", data: "Data", sales: "Sales", support: "Support" };
const ROLE_SK = [
  [/chief executive|\bceo\b/i, { strategy: .9, product: .6, sales: .5, writing: .6, research: .5 }],
  [/delivery manager|project (manager|coord)/i, { strategy: .8, product: .6, devops: .4, code: .35, qa: .5, writing: .5 }],
  [/qa manager/i, { qa: .95, strategy: .6, writing: .5, code: .3 }],
  [/customer support manager/i, { support: .9, strategy: .6, writing: .6 }],
  [/sales manager/i, { sales: .9, strategy: .7, writing: .5, research: .4 }],
  [/product manager/i, { product: .95, strategy: .8, writing: .7, research: .6, design: .35 }],
  [/devops|\bsre\b/i, { devops: .95, code: .65, qa: .4 }],
  [/ai research|scientist/i, { research: .9, data: .8, code: .7 }],
  [/data analyst/i, { data: .95, research: .7, code: .5 }],
  [/software engineer|developer|programmer/i, { code: .9, devops: .45, qa: .5, research: .4, data: .4 }],
  [/manual tester|tester/i, { qa: .8, writing: .35 }],
  [/qa engineer|automation/i, { qa: .9, code: .6 }],
  [/ux|designer/i, { design: .95, research: .6, writing: .4, product: .5 }],
  [/business analyst/i, { research: .85, data: .6, writing: .7, product: .7, strategy: .5 }],
  [/technical writer/i, { writing: .95, product: .4, research: .5, qa: .3 }],
  [/support rep|customer support/i, { support: .85, writing: .5 }],
  [/sales development|\bsdr\b/i, { sales: .8, writing: .5, research: .5 }],
  [/account executive/i, { sales: .9, writing: .55, strategy: .4 }],
  [/marketing/i, { writing: .85, design: .5, sales: .5, research: .5 }],
  [/financial/i, { data: .75, strategy: .6, research: .5 }],
  [/legal/i, { writing: .8, research: .7, strategy: .5 }],
  [/\bhr\b/i, { support: .6, writing: .6, strategy: .4 }]
];
const DEPT_SK = {
  Executive: { strategy: .8 }, Engineering: { code: .75, devops: .4 }, "Customer Support": { support: .75 },
  Sales: { sales: .75 }, "Quality Assurance": { qa: .75 }, "Product & Design": { product: .65, design: .5, writing: .5 }
};

function initProfile(a, force) {
  const h = nameHash(a.name || "x");
  if (force || !a.sk) {
    const base = (ROLE_SK.find(r => r[0].test(a.role || "")) || [0, DEPT_SK[a.dept] || { strategy: .4 }])[1];
    a.sk = {};
    SKILLS.forEach((s, i) => {
      const jit = (((h >> (i * 2)) & 7) - 3.5) * 0.02;
      a.sk[s] = +clamp((base[s] !== undefined ? base[s] + jit : 0.12 + (((h >> i) & 3) * 0.03)), 0.08, 1).toFixed(2);
    });
  }
  if (force || !a.lvl) a.lvl = /chief|manager|lead|senior|principal/i.test(a.role) ? 1.15 : /junior|intern|manual tester|development rep/i.test(a.role) ? 0.88 : 1;
  if (a.en === undefined) a.en = 70 + (h % 30);
  if (a.mo === undefined) a.mo = 68 + (h % 22);
  if (!Array.isArray(a.log)) a.log = [];
  a.sh = { in: 525 + (h % 46), out: 1050 + ((h >> 3) % 61), lunch: 750 + ((h >> 5) % 61) };
}
const isMgr = a => A.some(x => x.mgr === a.id);
const capOf = a => isMgr(a) ? 4 : 2;
const descendants = a => { const out = [], q = [a.id], seen = new Set(q); while (q.length) { const id = q.shift(); A.forEach(x => { if (x.mgr === id && !seen.has(x.id)) { seen.add(x.id); out.push(x); q.push(x.id); } }); } return out; };
const fit = (a, skill) => clamp((a.sk && a.sk[skill] !== undefined ? a.sk[skill] : 0.2) * (a.lvl || 1), 0.05, 1.2);
const load = a => { let n = 0; T.forEach(t => { if (t.real || t.done || t.phase === "done" || t.phase === "queue") return; (t.subs || []).forEach(u => { if (u.who === a.id && u.st !== "done") n++; }); if (t.cur && t.cur.who === a.id && t.cur.st !== "done") n++; }); return n; };
const activeLeadCount = a => T.filter(t => !t.real && !t.done && t.as === a.id && t.phase !== "queue" && t.phase !== "done").length;
const score = (a, skill, lead) => fit(a, skill) - 0.12 * load(a) - (a.state === "off" ? 0.03 : 0) + (lead && a.dept === lead.dept ? 0.06 : 0) + (lead && a.id === lead.id ? 0.04 : 0) + (a.en < 25 ? -0.08 : 0) - (isMgr(a) ? 0.2 : 0);
const bestBy = (list, skill, lead) => list.slice().sort((x, y) => score(y, skill, lead) - score(x, skill, lead))[0];

/* ===== Shifts ===== */
function onShift(a) {
  if (a.rt) return true;
  const m = dayMin();
  if (isWorkDay() && m >= a.sh.in && m < a.sh.out) return true;
  return !!(REAL.overtime && a.ot && m >= 480 && m < 1260);
}

/* ===== Task classification & estimation ===== */
const TYPES = {
  code: {
    re: /\b(build|implement|develop|code|api|app|website|web ?site|landing|page|script|bug|fix|feature|integration|backend|frontend|refactor|prototype|software|tool|widget|bot)\b/i, skill: "code", label: "Engineering", fmt: "markdown", hire: ["Software Engineer", "Engineering"], rev: "qa",
    steps: [{ k: "spec", skill: "product", title: "Clarify requirements & acceptance criteria", share: .12, min: 3 }, { k: "build", skill: "code", title: "Implement the solution", share: .56, own: true, afterK: ["spec"] }, { k: "test", skill: "qa", title: "Test against acceptance criteria", share: .22, afterK: ["build"], min: 2 }, { k: "docs", skill: "writing", title: "Write usage notes & handover", share: .08, afterK: ["build"], min: 4 }]
  },
  design: {
    re: /\b(logo|poster|banner|ui|ux|mockup|mock-up|wireframe|design|infographic|brand|flyer|icon|illustration|layout|brochure)\b/i, skill: "design", label: "Design", fmt: "svg", hire: ["UX Designer", "Product & Design"], rev: "product",
    steps: [{ k: "research", skill: "research", title: "Gather references & audience insights", share: .15, min: 3 }, { k: "design", skill: "design", title: "Create the design", share: .58, own: true, afterK: ["research"] }, { k: "copy", skill: "writing", title: "Write on-design copy", share: .14, min: 2 }, { k: "polish", skill: "design", title: "Polish & export assets", share: .13, afterK: ["design"], min: 4 }]
  },
  data: {
    re: /\b(analy[sz]e|analysis|dashboard|metrics?|data|forecast|kpi|statistics|trend|survey results|report on)\b/i, skill: "data", label: "Analysis", fmt: "markdown", hire: ["Data Analyst", "Engineering"], rev: "lead",
    steps: [{ k: "gather", skill: "data", title: "Collect & clean the data", share: .25 }, { k: "analyse", skill: "data", title: "Analyse and find insights", share: .5, own: true, afterK: ["gather"] }, { k: "story", skill: "writing", title: "Write the summary & recommendations", share: .25, afterK: ["analyse"], min: 2 }]
  },
  research: {
    re: /\b(research|compare|comparison|benchmark|market|competitor|competitive|study|investigate|evaluate|survey|landscape)\b/i, skill: "research", label: "Research", fmt: "markdown", hire: ["Business Analyst", "Product & Design"], rev: "lead",
    steps: [{ k: "scope", skill: "strategy", title: "Scope the questions", share: .1, min: 3 }, { k: "research", skill: "research", title: "Do the research", share: .6, own: true, afterK: ["scope"] }, { k: "synth", skill: "writing", title: "Synthesize findings", share: .3, afterK: ["research"] }]
  },
  qa: {
    re: /\b(test|testing|qa|regression|verify|verification|audit|validate|checklist|uat)\b/i, skill: "qa", label: "Quality", fmt: "markdown", hire: ["QA Engineer", "Quality Assurance"], rev: "lead",
    steps: [{ k: "tplan", skill: "qa", title: "Draft the test plan", share: .22 }, { k: "texec", skill: "qa", title: "Execute test cases", share: .58, own: true, afterK: ["tplan"] }, { k: "treport", skill: "writing", title: "Write the defect / result report", share: .2, afterK: ["texec"], min: 2 }]
  },
  sales: {
    re: /\b(pitch|lead|leads|outreach|prospect|client|quote|proposal|pricing|deal|pipeline|cold email|campaign|sales)\b/i, skill: "sales", label: "Sales", fmt: "markdown", hire: ["Account Executive", "Sales"], rev: "lead",
    steps: [{ k: "prosp", skill: "research", title: "Research the prospect / market", share: .25, min: 2 }, { k: "craft", skill: "sales", title: "Draft the pitch / outreach", share: .55, own: true, afterK: ["prosp"] }, { k: "price", skill: "strategy", title: "Sanity-check pricing & terms", share: .2, min: 3, afterK: ["craft"] }]
  },
  support: {
    re: /\b(ticket|customer|faq|helpdesk|help desk|support|onboarding|complaint|knowledge base|escalation|refund)\b/i, skill: "support", label: "Support", fmt: "markdown", hire: ["Customer Support Rep", "Customer Support"], rev: "lead",
    steps: [{ k: "triage", skill: "support", title: "Triage & reproduce the issue", share: .25 }, { k: "resolve", skill: "support", title: "Resolve & respond to the customer", share: .55, own: true, afterK: ["triage"] }, { k: "kb", skill: "writing", title: "Update the knowledge base", share: .2, min: 2, afterK: ["resolve"] }]
  },
  ops: {
    re: /\b(deploy|deployment|ci|cd|infra|infrastructure|server|pipeline|monitoring|migration|kubernetes|docker|cloud|backup|release)\b/i, skill: "devops", label: "Operations", fmt: "markdown", hire: ["DevOps Engineer", "Engineering"], rev: "qa",
    steps: [{ k: "oplan", skill: "devops", title: "Plan the change & rollback", share: .2, min: 2 }, { k: "opdo", skill: "devops", title: "Implement the change", share: .55, own: true, afterK: ["oplan"] }, { k: "opver", skill: "qa", title: "Verify in staging", share: .25, afterK: ["opdo"], min: 2 }]
  },
  doc: {
    re: /\b(report|document|summary|plan|strategy|proposal|brief|spec|policy|write|article|blog|copy|email|newsletter|memo|press release|presentation|roadmap|guide|manual)\b/i, skill: "writing", label: "Documentation", fmt: "markdown", hire: ["Technical Writer", "Product & Design"], rev: "lead",
    steps: [{ k: "outline", skill: "research", title: "Research & outline", share: .28, min: 2 }, { k: "draft", skill: "writing", title: "Write the draft", share: .55, own: true, afterK: ["outline"] }, { k: "proof", skill: "qa", title: "Proofread & fact-check", share: .17, afterK: ["draft"], min: 3 }]
  },
  general: {
    re: /./, skill: "strategy", label: "General", fmt: "markdown", hire: ["Project Coordinator", "Engineering"], rev: "lead",
    steps: [{ k: "gplan", skill: "strategy", title: "Plan the approach", share: .2, min: 3 }, { k: "gdo", skill: "writing", title: "Do the main work", share: .6, own: true, afterK: ["gplan"] }, { k: "gcheck", skill: "qa", title: "Check the result", share: .2, min: 2, afterK: ["gdo"] }]
  }
};
const TYPE_ORDER = ["design", "ops", "data", "research", "qa", "sales", "support", "code", "doc", "general"];

function classify(title, det) {
  const text = (String(title || "") + " " + String(det || "")).toLowerCase();
  let type = "general", best = 0;
  TYPE_ORDER.forEach(k => {
    if (k === "general") return;
    const m = text.match(new RegExp(TYPES[k].re.source, "gi"));
    const titleHit = TYPES[k].re.test(String(title || ""));
    const sc = (m ? m.length : 0) + (titleHit ? 1.5 : 0);
    if (sc > best) { best = sc; type = k; }
  });
  const words = text.split(/\s+/).filter(Boolean).length;
  let cx = 2 + (words > 40 ? 1 : 0) + (words > 90 ? 1 : 0);
  if (/\b(complete|end[- ]to[- ]end|full|platform|system|architecture|enterprise|multi|portal|migration|redesign|roadmap|strategy|campaign|comprehensive)\b/.test(text)) cx++;
  if (/\b(quick|small|minor|simple|typo|tweak|short|one[- ]page|draft|brief)\b/.test(text)) cx--;
  cx = clamp(Math.round(cx), 1, 5);
  const est = +([0, 1.2, 2.5, 5, 9, 16][cx] * rnd(0.9, 1.15)).toFixed(2);
  return { type, cx, est };
}

/* ===== Phase machine for simulated tasks ===== */
const PRI = { Critical: 0, High: 1, Medium: 2, Low: 3 };
const SLA_X = { Critical: 2.2, High: 3, Medium: 4, Low: 6 };
const BLOCKERS = ["waiting for stakeholder clarification", "environment / access issue", "dependency on another team", "unclear acceptance criteria", "waiting on an approval", "tooling outage"];
const REVIEW_NOTES = {
  code: ["Edge cases are not covered by the tests", "Acceptance criterion #2 is only partly met", "Error handling is missing for failure paths", "Naming and structure need cleanup before hand-over"],
  design: ["Visual hierarchy is unclear above the fold", "Colour contrast is too low for accessibility", "Spacing is inconsistent between sections", "Copy does not match the brand voice"],
  doc: ["Executive summary is missing a clear recommendation", "A few claims need sources", "Structure is hard to scan; tighten the headings", "Tone is inconsistent across sections"],
  default: ["Some requirements from the brief are not addressed", "Needs a clearer summary of the outcome", "Numbers and assumptions should be stated explicitly", "Hand-over notes are incomplete"]
};
const notesFor = ty => REVIEW_NOTES[ty === "code" || ty === "ops" ? "code" : ty === "design" ? "design" : ["doc", "research", "data", "sales"].includes(ty) ? "doc" : "default"];

let _uidSeq = 0;
const mkUnit = (t, o) => Object.assign({ uid: t.id + "." + (t.un = (t.un || 0) + 1), tid: t.id, who: 0, kind: "work", k: "", title: "", skill: "strategy", effort: .5, done: 0, after: [], st: "wait", out: "", blk: null, q: 0, own: false }, o);
const unitText = (t, u) => ({ plan: "Planning #" + t.id, assemble: "Consolidating #" + t.id, review: "Reviewing #" + t.id, rework: "Addressing review comments · #" + t.id }[u.kind] || (u.title + " · #" + t.id));

function prepareTask(t) {
  if (t.real || t.cx !== undefined) return;
  const c = classify(t.title, t.det);
  Object.assign(t, { type: c.type, cx: c.cx, est: c.est, cs: Math.round(CLK.abs), el: 0, un: 0, loops: 0, q: 0.7, subs: [], cur: null, owner: undefined });
  t.phase = t.done ? "done" : "queue";
  if (t.done) { t.rd = t.cs; t.fmt = t.fmt || TYPES[t.type].fmt; }
  else { t.p = 0; t.ls = -1; }
}

function startPlan(t) {
  const lead = A[t.as];
  t.phase = "plan";
  t.cur = mkUnit(t, { who: lead.id, kind: "plan", k: "plan", title: "Plan & delegate", skill: "strategy", effort: +(0.1 + 0.06 * t.cx).toFixed(2), st: "run" });
  thist(t, lead.name + " started planning (est. " + t.est + "h of work, " + TYPES[t.type].label + ", complexity " + t.cx + "/5)");
  feed(lead.name + " is planning #" + t.id + " “" + t.title + "”", lead.id, "task", t.id);
}

function hireFor(t, skill) {
  const ty = TYPES[t.type] || TYPES.general;
  const pool = A.filter(a => !t.real);
  if (A.length >= 49 || !pool.length) return null;
  const nm = NAMEPOOL.find(n => !A.some(a => a.name === n)) || "Hire" + A.length;
  const n = addAgent({ name: nm, role: "Contract " + ty.hire[0], dept: ty.hire[1], mgr: t.as });
  if (n) { thist(t, "Hired " + nm + " (contract " + ty.hire[0] + ") — nobody on staff had the " + SKILL_LABEL[skill] + " skill"); feed("Hired " + nm + " as a contract " + ty.hire[0] + " for #" + t.id, n.id, "people", t.id); saveCurrentOrg && saveCurrentOrg(); }
  return n;
}

function buildPipeline(t) {
  const lead = A[t.as], ty = TYPES[t.type] || TYPES.general;
  const steps = ty.steps.filter(s => (s.min || 1) <= t.cx);
  const ownStep = steps.find(s => s.own) || steps[0];
  let owner = lead;
  if (isMgr(lead)) {
    const pool = descendants(lead).filter(x => !isMgr(x));
    const cands = pool.length ? pool : descendants(lead);
    let pick = cands.length ? bestBy(cands, ownStep.skill, lead) : lead;
    if (fit(pick, ownStep.skill) < 0.4) { const best = bestBy(A.filter(x => !isMgr(x) && x.id !== lead.id), ownStep.skill, lead); if (best && fit(best, ownStep.skill) > fit(pick, ownStep.skill)) pick = best; }
    if (fit(pick, ownStep.skill) < 0.35) { const h = hireFor(t, ownStep.skill); if (h) pick = h; }
    owner = pick || lead;
  } else if (fit(lead, ownStep.skill) < 0.45) {
    let pick = bestBy(A.filter(x => !isMgr(x) || A.length < 4), ownStep.skill, lead);
    if (fit(pick, ownStep.skill) < 0.35) { const h = hireFor(t, ownStep.skill); if (h) pick = h; }
    if (pick && fit(pick, ownStep.skill) > fit(lead, ownStep.skill)) owner = pick;
  }
  if (owner.id !== lead.id) { thist(t, lead.name + " delegated the main work to " + owner.name + " (" + owner.role + ", " + SKILL_LABEL[ownStep.skill] + " fit " + fit(owner, ownStep.skill).toFixed(2) + ")"); feed(lead.name + " delegated #" + t.id + " to " + owner.name, lead.id, "task", t.id); }
  t.owner = owner.id;
  const made = {};
  t.subs = steps.map(s => {
    const others = A.filter(x => x.id !== owner.id), ics = others.filter(x => !isMgr(x));
    const who = s.own ? owner : (others.length ? (bestBy(ics.length ? ics : others, s.skill, lead) || owner) : owner);
    const u = mkUnit(t, { who: who.id, k: s.k, title: s.title, skill: s.skill, own: !!s.own, effort: Math.max(0.15, +(t.est * s.share * rnd(0.85, 1.25)).toFixed(2)), after: (s.afterK || []).map(k => made[k]).filter(Boolean) });
    made[s.k] = u.uid;
    return u;
  });
  t.phase = "work"; t.cur = null;
  thist(t, "Plan ready: " + t.subs.map(u => A[u.who].name + " → " + u.title).join("; "));
  feed(lead.name + " split #" + t.id + " into " + t.subs.length + " work item" + (t.subs.length > 1 ? "s" : ""), lead.id, "task", t.id);
}

function pickReviewer(t) {
  const ty = TYPES[t.type] || TYPES.general, owner = A[t.owner], lead = A[t.as];
  let r = null;
  if (ty.rev === "qa") r = bestBy(A.filter(x => x.id !== owner.id), "qa", lead);
  else if (ty.rev === "product") r = bestBy(A.filter(x => x.id !== owner.id), "product", lead);
  else r = lead.id !== owner.id ? lead : (A[lead.mgr] || bestBy(A.filter(x => x.id !== owner.id), "strategy", lead));
  return r || owner;
}

function startAssemble(t) {
  const o = A[t.owner];
  t.phase = "assemble";
  t.cur = mkUnit(t, { who: o.id, kind: "assemble", k: "assemble", title: "Consolidate deliverable", skill: (TYPES[t.type] || TYPES.general).skill, effort: Math.max(0.15, +(t.est * 0.08).toFixed(2)), st: "run" });
  const tot = t.subs.reduce((s, u) => s + u.effort, 0) || 1;
  t.q = t.subs.reduce((s, u) => s + (u.q || 0.7) * u.effort, 0) / tot;
  thist(t, "All work items finished — " + o.name + " is consolidating the deliverable");
}

function startReview(t, again) {
  const rv = pickReviewer(t);
  t.rv = rv.id; t.phase = "review";
  t.cur = mkUnit(t, { who: rv.id, kind: "review", k: "review", title: "Review deliverable", skill: rv.id === t.owner ? "qa" : ((TYPES[t.type] || TYPES.general).rev === "qa" ? "qa" : "strategy"), effort: Math.max(0.15, +(t.est * (again ? 0.04 : 0.07)).toFixed(2)), st: "run" });
  thist(t, rv.name + " started " + (again ? "re-review" : "review") + (rv.id === t.owner ? " (self-review: nobody else available)" : ""));
  feed(rv.name + " is reviewing #" + t.id, rv.id, "task", t.id);
}

function reviewVerdict(t) {
  const rv = A[t.rv], o = A[t.owner];
  let pr = 0.22 + 0.62 * t.q + 0.06 * (rv.mo - 60) / 40 + (rv.id === o.id ? 0.15 : 0);
  if (!REAL.rework || t.loops >= 2) pr = 1;
  if (Math.random() < clamp(pr, 0.2, 1)) {
    t.phase = "done"; t.cur = null; t.p = 100; t.rd = Math.round(CLK.abs);
    t.ontime = t.el <= (t.est * 60 * SLA_X[t.pri || "Medium"] + 90);
    thist(t, rv.name + " approved" + (t.loops ? " after " + t.loops + " rework round" + (t.loops > 1 ? "s" : "") : " on first pass") + " — ready for your acceptance");
    feed("#" + t.id + " “" + t.title + "” passed review (" + rv.name + ") and is ready for you", rv.id, "task", t.id);
    t.out = assembleOutput(t);
    o.mo = clamp(o.mo + (t.loops ? 1 : 4), 0, 100);
    return;
  }
  t.loops++;
  const issues = []; const pool = notesFor(t.type).slice();
  const n = 2 + (Math.random() < 0.3 ? 1 : 0);
  while (issues.length < n && pool.length) issues.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  t.fbk = issues; t.rev = (t.rev || []).concat([{ round: t.loops, by: rv.name, issues }]);
  t.phase = "rework";
  t.cur = mkUnit(t, { who: o.id, kind: "rework", k: "rework", title: "Address review comments", skill: (TYPES[t.type] || TYPES.general).skill, effort: Math.max(0.2, +(t.est * 0.2 * rnd(0.8, 1.2)).toFixed(2)), st: "run" });
  t.q = Math.min(1, t.q + 0.12);
  o.mo = clamp(o.mo - 3, 0, 100);
  thist(t, rv.name + " requested changes (round " + t.loops + "): " + issues.join("; "));
  feed(rv.name + " sent #" + t.id + " back to " + o.name + " with " + issues.length + " comments", rv.id, "task", t.id);
  t.out = assembleOutput(t);
}

/* user asked for changes on a simulated task */
function simRework(t, fb) {
  if (!t.owner && t.owner !== 0) t.owner = t.as;
  const o = A[t.owner];
  t.done = false; t.phase = "rework"; t.loops = Math.min(t.loops, 1); t.fbk = [fb || "Please improve it."];
  t.cur = mkUnit(t, { who: o.id, kind: "rework", k: "rework", title: "Address your feedback", skill: (TYPES[t.type] || TYPES.general).skill, effort: Math.max(0.25, +(t.est * 0.25).toFixed(2)), st: "run" });
  thist(t, "Changes requested by You: " + (fb || "Please improve it.") + " → " + o.name);
}

function advanceTask(t) {
  const c = t.cur;
  if (t.phase === "plan" && c.st === "done") buildPipeline(t);
  else if (t.phase === "assemble" && c.st === "done") { t.out = assembleOutput(t); startReview(t, false); }
  else if (t.phase === "review" && c.st === "done") reviewVerdict(t);
  else if (t.phase === "rework" && c.st === "done") { t.out = assembleOutput(t); startReview(t, true); }
}

function progressOf(t) {
  const frac = u => u ? clamp(u.done / u.effort, 0, 1) : 0;
  switch (t.phase) {
    case "queue": return 0;
    case "plan": return 2 + 5.8 * frac(t.cur);
    case "work": { const tot = t.subs.reduce((s, u) => s + u.effort, 0) || 1; return 8 + 53.9 * t.subs.reduce((s, u) => s + Math.min(u.done, u.effort), 0) / tot; }
    case "assemble": return 62 + 15.9 * frac(t.cur);
    case "rework": return 62 + 15.9 * frac(t.cur);
    case "review": return 78 + 21.9 * frac(t.cur);
    default: return 100;
  }
}

function phaseLabel(t) {
  if (t.done) return "Completed";
  if (t.real) return stg(t) === 4 ? "Waiting for you" : ST[stg(t)];
  switch (t.phase) {
    case "queue": { const l = A[t.as]; const n = l ? activeLeadCount(l) : 0; return n >= (l ? capOf(l) : 2) ? "Queued · " + l.name + " at capacity" : l && !onShift(l) ? "Queued · " + l.name + " off shift" : "Queued"; }
    case "plan": return "Planning";
    case "work": return t.paused ? "Paused" : "In progress";
    case "assemble": return "Consolidating";
    case "review": return "In review";
    case "rework": return "Rework · round " + Math.max(1, t.loops);
    case "done": return "Waiting for you";
  }
  return ST[stg(t)];
}

/* ===== Per-frame engine ===== */
const runnable = t => {
  if (t.phase === "work") {
    const ids = new Set(t.subs.filter(u => u.st === "done").map(u => u.uid));
    return t.subs.filter(u => u.st !== "done" && u.after.every(id => ids.has(id)));
  }
  return t.cur && t.cur.st !== "done" ? [t.cur] : [];
};

function completeUnit(t, u, a) {
  u.st = "done"; u.done = u.effort;
  u.q = clamp(0.2 + 0.5 * fit(a, u.skill) + 0.12 * (a.en / 100) + 0.05 * (a.mo / 100) + rnd(-0.12, 0.1), 0.2, 1);
  u.out = workNote(t, u, a);
  if (u.kind !== "plan") { a.log.push({ abs: Math.round(CLK.abs), title: u.title, tid: t.id }); if (a.log.length > 12) a.log.shift(); }
  a.cu = null;
  if (u.kind === "work") { thist(t, a.name + " finished: " + u.title); feed(a.name + " finished “" + u.title + "” on #" + t.id, a.id, "task", t.id); }
  advanceOrPoll(t);
}
function advanceOrPoll(t) {
  if (t.phase === "work") { if (t.subs.every(u => u.st === "done")) startAssemble(t); }
  else if (t.cur && t.cur.st === "done") advanceTask(t);
  t.p = progressOf(t);
}

function realismTick(simMin, dt) {
  const abs = CLK.abs;
  const cand = {};
  const crit = {};
  T.forEach(t => {
    if (t.real || t.done) return;
    prepareTask(t);
    if (t.phase === "done") return;
    if (t.paused) return;
    if (isBiz()) t.el += simMin;
    if (t.phase === "queue") {
      const l = A[t.as];
      if (l && (activeLeadCount(l) < capOf(l) || t.pri === "Critical")) startPlan(t);
    }
    // unblock
    (t.subs || []).forEach(u => { if (u.blk && u.blk.until <= abs) { thist(t, A[u.who].name + " unblocked: " + u.title); feed(A[u.who].name + " is unblocked on #" + t.id, u.who, "task", t.id); u.blk = null; } });
    runnable(t).forEach(u => {
      if (u.blk) return;
      (cand[u.who] = cand[u.who] || []).push({ u, t });
      if (t.pri === "Critical") crit[u.who] = 1;
    });
    t.p = progressOf(t);
    if (t.phase === "work") t.subs.forEach(u => { if (u.blk) (cand[u.who] = cand[u.who] || []).push({ u, t, blocked: true }); });
  });

  A.forEach(a => {
    a.ot = !!crit[a.id];
    a.rt = false;
  });
  // real-engine tasks keep their agents on duty
  T.forEach(t => {
    if (!t.real || t.done || t.err || t.phase === "done") return;
    a_rt(t);
  });

  scheduleAgents(simMin);

  A.forEach(a => {
    if (a.state === "off") return;
    const L = cand[a.id];
    const duty = onShift(a);
    const seated = a.state === "working" && !a.lock && !(a.path && a.path.length);
    if (a.sw > 0 && seated) a.sw = Math.max(0, a.sw - simMin);
    let working = false;
    if (L && duty) {
      const live = L.filter(x => !x.blocked);
      if (!live.length) { bm[a.id] = bm[a.id] || "Blocked: " + L[0].u.blk.why; }
      else {
        live.sort((x, y) => PRI[x.t.pri] - PRI[y.t.pri] || x.t.id - y.t.id);
        let pick = live[0];
        const keep = a.cu && live.find(x => x.u.uid === a.cu);
        if (keep && PRI[keep.t.pri] <= PRI[pick.t.pri]) pick = keep;
        if (a.cu !== pick.u.uid) { if (a.cu && a.cuT) a.sw = 3; a.cu = pick.u.uid; }
        const eating = abs < (a.eatUntil || 0);
        bm[a.id] = eating ? "Having lunch at desk" : unitText(pick.t, pick.u);
        if (!eating && seated && !(a.sw > 0)) {
          working = true;
          const u = pick.u, t = pick.t;
          u.st = "run"; a.cuT = 1;
          const rate = (0.55 + 0.9 * fit(a, u.skill)) * (0.65 + 0.35 * a.en / 100) * (0.92 + 0.12 * a.mo / 100) / 60;
          u.done += simMin * rate;
          if (REAL.blockers && u.kind === "work" && !u.blk && simMin > 0 && Math.random() < simMin / 60 * 0.07 * (0.6 + 0.2 * t.cx)) {
            const why = pk(BLOCKERS), mg = A[a.mgr];
            u.blk = { until: abs + rnd(25, 90), why };
            thist(t, a.name + " is blocked on “" + u.title + "”: " + why);
            feed(a.name + " is blocked on #" + t.id + " — " + why + (mg ? " (escalated to " + mg.name + ")" : ""), a.id, "task", t.id);
            a.mo = clamp(a.mo - 1.5, 0, 100);
          }
          if (u.done >= u.effort) completeUnit(t, u, a);
          else if (t.phase === "work") t.p = progressOf(t);
          else t.p = progressOf(t);
        }
      }
    } else a.cu = null;
    // energy / morale
    const st = a.state;
    if (working) a.en -= simMin * 0.11;
    else if (["break", "social", "pantry"].includes(st)) a.en += simMin * (a.lunching ? 0.9 : 1.0);
    else if (st === "walking") a.en -= simMin * 0.04;
    else a.en -= simMin * 0.03;
    a.en = clamp(a.en, 4, 100);
    const wip = L ? L.length : 0;
    a.mo += (68 - a.mo) * simMin * 0.0015 - (a.en < 25 ? simMin * 0.03 : 0) - (wip >= 3 ? simMin * 0.012 : 0) + (["social", "pantry"].includes(st) ? simMin * 0.02 : 0);
    a.mo = clamp(a.mo, 0, 100);
  });

  T.forEach(t => { if (!t.real && !t.done && t.phase !== "done" && !t.paused) t.p = progressOf(t); });
  meetingTick(simMin);
  sampleUtil();
  if (typeof updateClockUI === "function") updateClockUI();
}
function a_rt(t) {
  [t.as, t.owner].concat((t.subs || []).map(x => x.who)).forEach(id => { if (A[id]) A[id].rt = true; });
}

/* ===== Daily rhythm ===== */
function onNewDay() {
  if (isWorkDay()) {
    const open = T.filter(t => !t.done && t.phase !== "done").length, ready = T.filter(t => !t.done && t.phase === "done").length;
    feed("New working day (" + dateStr() + "): " + open + " task" + (open === 1 ? "" : "s") + " in flight, " + ready + " waiting for your acceptance", null, "sys");
  }
  A.forEach(a => { a.en = clamp(a.en + 30, 0, 100); });
  if (typeof saveCurrentOrg === "function") saveCurrentOrg();
}

const rcpSlot = a => ROOM_SLOTS.reception.slots[(a.id * 7 + 1) % ROOM_SLOTS.reception.slots.length];
function sendTo(a, slot, dest, act) {
  goto(a, slot.x, slot.z, dest, act);
  if (a.state === "walking") { a.lock = true; return true; }
  return false;
}
function arrive(a) {
  const s = rcpSlot(a);
  a.x = s.x; a.z = s.z; a.path = []; a.lock = false; a.slot = null; a.cu = null;
  a.m.visible = true; a.lb.style.display = "";
  a.m.position.set(a.x, 0, a.z);
  a.en = clamp(a.en + 12, 0, 100);
  a.state = "available"; a.act = "Just arrived";
  home(a);
  if (a.state !== "walking") { a.x = a.hx; a.z = a.hz; }
}
function finishLeave(a) {
  releaseSlot(a);
  a.state = "off"; a.act = "Off shift"; a.lock = false; a.path = []; a.dest = null; a.cu = null; a._mv = false; a._sit = false;
  a.m.visible = false; a.lb.style.display = "none";
  a.x = a.hx; a.z = a.hz;
}
function leave(a) {
  releaseSlot(a);
  const s = rcpSlot(a);
  a.lunching = false;
  const ok = sendTo(a, s, { st: "leave" }, "Heading home");
  if (!ok) finishLeave(a);
}
function applyShiftsInstant() {
  A.forEach(a => { if (!onShift(a)) finishLeave(a); else { a.m.visible = true; } });
}

function scheduleAgents(simMin) {
  const m = dayMin(), wd = isWorkDay();
  A.forEach(a => {
    const duty = onShift(a);
    if (a.state === "off") { if (duty) arrive(a); return; }
    if (a.lock && ["available", "working"].includes(a.state) && !a.dest && !(a.path && a.path.length)) a.lock = false; // watchdog
    const idle = ["working", "available"].includes(a.state) && !a.lock && !(a.path && a.path.length);
    if (!duty) {
      if (a.state !== "meeting" && !(a.state === "walking" && a.dest && a.dest.st === "leave") && !(a.state === "walking" && a.dest && a.dest.st === "meeting")) leave(a);
      return;
    }
    if (!idle) return;
    // lunch
    if (wd && m >= a.sh.lunch && m < a.sh.lunch + 150 && a.ld !== CLK.day) {
      const room = pk(["pantry", "lounge", "play"]), rm = ROOM_SLOTS[room];
      const slot = claimSlot(a, room);
      a.ld = CLK.day;
      if (slot && sendTo(a, slot, { st: rm.st === "working" ? "social" : rm.st, act: "Having lunch (" + rm.n + ")", dur: rnd(35, 55), f: slot.f }, "Heading to lunch")) { a.lunching = true; return; }
      releaseSlot(a); a.eatUntil = CLK.abs + 30; return;
    }
    // fatigue break
    if (a.en < 28 && CLK.abs >= (a.nb || 0) && !a.ot) {
      const room = pk(["pantry", "lounge"]), rm = ROOM_SLOTS[room], slot = claimSlot(a, room);
      a.nb = CLK.abs + 150;
      if (slot && sendTo(a, slot, { st: rm.st, act: "Recharging with a coffee (" + rm.n + ")", dur: rnd(12, 20), f: slot.f }, "Heading to " + rm.n)) { a.lunching = false; feed(a.name + " is taking a short break (low energy)", a.id, "people"); }
      else releaseSlot(a);
    }
  });
}

/* ===== Utilization sampling (for reports) ===== */
const UT = [];
let _utNext = 0;
function sampleUtil() {
  if (CLK.abs < _utNext) return;
  _utNext = CLK.abs + 60;
  const on = A.filter(a => a.state !== "off");
  if (!on.length || !isBiz()) return;
  UT.push({ a: Math.round(CLK.abs), u: Math.round(on.filter(a => a.state === "working").length / on.length * 100), o: T.filter(t => !t.done).length, e: Math.round(on.reduce((s, a) => s + a.en, 0) / on.length) });
  if (UT.length > 160) UT.shift();
}

/* ===== Meetings (recurring, with generated minutes) ===== */
const meetSeats = m => m.dept === "All Company" ? (typeof THEATER_SEATS !== "undefined" ? THEATER_SEATS.length : 50) : MS.length;
function standupNotes(m, people) {
  const since = CLK.abs - 1500;
  const L = ["**" + m.title + "** · " + stampOf(CLK.abs)];
  people.forEach(a => {
    const done = (a.log || []).filter(l => l.abs >= since).slice(-2).map(l => l.title + " (#" + l.tid + ")");
    const mine = [], blk = [];
    T.forEach(t => {
      if (t.real || t.done || t.phase === "done") return;
      if (t.phase === "queue" && t.as === a.id) mine.push("#" + t.id + " queued");
      (t.phase === "work" ? t.subs : (t.cur ? [t.cur] : [])).forEach(u => { if (u.who === a.id && u.st !== "done") { if (u.blk && u.blk.until > CLK.abs) blk.push("#" + t.id + " " + u.blk.why); else mine.push("#" + t.id + " " + u.title); } });
    });
    L.push("- **" + a.name + "** (" + a.role + ") — Done: " + (done.join("; ") || "nothing new") + " · Today: " + (mine.slice(0, 2).join("; ") || "no assigned work") + (blk.length ? " · ⚠ Blocked: " + blk.join("; ") : "") + (a.en < 35 ? " · energy low" : ""));
  });
  const open = T.filter(t => !t.done && t.phase !== "done" && !t.real).length;
  L.push("", "Open tasks: " + open + " · Waiting for acceptance: " + T.filter(t => !t.done && t.phase === "done").length);
  return L.join("\n");
}

function startMeeting(m, manual) {
  const isTheater = m.dept === "All Company";
  const pool = A.filter(a => (isTheater || a.dept === m.dept) && a.state !== "off" && a.state !== "meeting" && !(a.state === "walking" && a.dest && a.dest.st === "leave"));
  if (!pool.length || (!manual && pool.length < 2)) { m.last = CLK.day; return false; }
  const cap = meetSeats(m), room = isTheater ? "theater" : "meeting";
  if (isTheater && typeof THEATER_SEATS !== "undefined") THEATER_SEATS.forEach(s => { if (s.who !== null && !(A[s.who] && A[s.who].slot === s)) s.who = null; });
  const dur = m.dur || (isTheater ? 45 : 15);
  const going = [];
  pool.sort((x, y) => (isMgr(y) - isMgr(x)));
  pool.forEach(a => {
    if (going.length >= cap) return;
    const slot = claimSlot(a, room);
    if (!slot) return;
    if (sendTo(a, slot, { st: "meeting", act: (isTheater ? "In auditorium: " : "In meeting: ") + m.title, dur, f: slot.f }, isTheater ? "Heading to the auditorium" : "Heading to " + m.title)) going.push(a);
    else releaseSlot(a);
  });
  m.st = "In progress"; m.last = CLK.day; m.endAbs = CLK.abs + dur + 8; m.people = going.map(a => a.id); m.remote = Math.max(0, pool.length - going.length);
  feed(m.title + " started — " + going.length + " in the room" + (m.remote ? " (+" + m.remote + " dialled in)" : ""), null, "meet");
  return true;
}
function finishMeeting(m) {
  const people = (m.people || []).map(i => A[i]).filter(Boolean);
  const notes = standupNotes(m, people);
  m.notes = notes; m.minutes = (m.minutes || []).concat([{ a: Math.round(CLK.abs), text: notes }]).slice(-6);
  // talking it through unblocks people
  let freed = 0;
  T.forEach(t => (t.subs || []).forEach(u => { if (u.blk && people.some(p => p.id === u.who)) { u.blk.until = Math.min(u.blk.until, CLK.abs + 6); freed++; } }));
  people.forEach(a => { a.mo = clamp(a.mo + 1.5, 0, 100); });
  m.st = m.rec === "once" || !m.rec || m.rec === "manual" ? "Past" : "Upcoming";
  feed(m.title + " finished" + (freed ? " — " + freed + " blocker" + (freed > 1 ? "s" : "") + " cleared" : ""), null, "meet");
  if (typeof rMeet === "function" && cur === "meetings") rMeet();
}
function meetingTick() {
  MT.forEach(m => {
    if (m.st === "In progress") { if (CLK.abs >= (m.endAbs || 0)) finishMeeting(m); return; }
    if (!m.rec || m.rec === "manual" || m.at === undefined || m.last === CLK.day) return;
    if (m.rec === "once") { if (m.st === "Past") return; if (m.day !== undefined && m.day < CLK.day) { m.st = "Past"; return; } if (m.day !== undefined && m.day !== CLK.day) return; }
    if (m.rec === "weekly" && m.dow !== CLK.dow) return;
    if (!isWorkDay()) return;
    const now = dayMin();
    if (now >= m.at && now < m.at + 45) startMeeting(m, false);
    else if (now >= m.at + 45) m.last = CLK.day;
  });
}

function migrateMeetings(list, agents) {
  list.forEach(m => {
    if (m.rec) return;
    if (/stand-?up/i.test(m.title)) { m.rec = "daily"; m.at = 600; m.dur = 15; }
    else m.rec = "manual";
  });
}
function seedMeetings(agents) {
  const out = [];
  const byDept = {};
  agents.forEach(a => { byDept[a.dept] = (byDept[a.dept] || 0) + 1; });
  let i = 0;
  DEPTS.forEach(d => { if (d !== "Executive" && byDept[d] >= 3) { out.push({ title: d + " stand-up", dept: d, rec: "daily", at: 600 + 20 * i++, dur: 15, st: "Upcoming" }); } });
  if (agents.length >= 10) out.push({ title: "Weekly all-hands", dept: "All Company", rec: "weekly", dow: 5, at: 16 * 60 + 30, dur: 40, st: "Upcoming" });
  return out;
}

/* ===== Text generators (offline engine work products) ===== */
const NOTE_LINES = {
  product: ["Goal restated in one sentence and agreed with the requester", "Acceptance criteria drafted (3 testable statements)", "Out-of-scope items listed to avoid scope creep"],
  code: ["Approach chosen and broken into small, reviewable steps", "Core functionality implemented; unit-level checks run locally", "Known limitations written down for the reviewer"],
  design: ["Layout grid, type scale and colour palette selected", "Key screen / asset produced at final proportions", "Alternatives considered and rejected are noted"],
  research: ["Sources gathered and ranked by credibility", "Key facts and numbers extracted with references", "Open questions listed for follow-up"],
  writing: ["Structure agreed: summary first, detail after", "Draft written in plain language for the target audience", "Terminology kept consistent with existing docs"],
  qa: ["Checks mapped to each acceptance criterion", "Happy path and two failure paths exercised", "Findings recorded with reproduction steps"],
  data: ["Data sources identified and cleaned", "Main trend and one outlier identified", "Assumptions stated explicitly"],
  sales: ["Target persona and pain points identified", "Value proposition drafted in three sentences", "Follow-up cadence proposed"],
  support: ["Issue reproduced and root cause isolated", "Customer-friendly response drafted", "Prevention steps suggested"],
  devops: ["Change window and rollback plan agreed", "Change applied in a controlled order", "Monitoring checked after the change"],
  strategy: ["Options compared by impact and effort", "Recommendation and risks written down", "Owners and next steps assigned"]
};
function workNote(t, u, a) {
  const L = NOTE_LINES[u.skill] || NOTE_LINES.strategy;
  const ctx = (t.det || "").trim().slice(0, 220);
  return "### " + u.title + "\n_" + a.name + " · " + a.role + " · " + (u.effort).toFixed(1) + "h · quality " + Math.round(u.q * 100) + "%_\n" + (ctx ? "Context: " + ctx + "\n" : "") + L.map(x => "- " + x).join("\n") + "\n- Relates to: " + t.title;
}

function wireSvg(t) {
  const o = A[t.owner] || A[0] || { acc: 0x4f46e5, name: "Team" };
  const col = "#" + ((typeof o.acc === "number" ? o.acc : 0x4f46e5) & 0xffffff).toString(16).padStart(6, "0");
  const tt = String(t.title).slice(0, 48).replace(/[<>&]/g, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1100"><rect width="800" height="1100" fill="#f8fafc"/><rect width="800" height="260" fill="${col}"/><text x="48" y="150" font-family="sans-serif" font-size="44" font-weight="700" fill="#fff">${tt}</text><text x="48" y="200" font-family="sans-serif" font-size="20" fill="#ffffffcc">Designed by ${String(o.name).replace(/[<>&]/g, "")}</text><rect x="48" y="310" width="704" height="220" rx="18" fill="#fff" stroke="#e2e8f0"/><rect x="72" y="338" width="300" height="20" rx="8" fill="#cbd5e1"/><rect x="72" y="380" width="620" height="14" rx="6" fill="#e2e8f0"/><rect x="72" y="408" width="560" height="14" rx="6" fill="#e2e8f0"/><rect x="72" y="436" width="600" height="14" rx="6" fill="#e2e8f0"/><rect x="72" y="478" width="160" height="38" rx="19" fill="${col}"/><g fill="#fff" stroke="#e2e8f0"><rect x="48" y="570" width="216" height="200" rx="14"/><rect x="292" y="570" width="216" height="200" rx="14"/><rect x="536" y="570" width="216" height="200" rx="14"/></g><g fill="${col}" opacity=".18"><circle cx="156" cy="640" r="34"/><circle cx="400" cy="640" r="34"/><circle cx="644" cy="640" r="34"/></g><rect x="48" y="820" width="704" height="120" rx="14" fill="#0f172a"/><text x="400" y="1040" text-anchor="middle" font-family="sans-serif" font-size="15" fill="#64748b">Simulation wireframe — connect an AI engine in Settings for a fully rendered design</text></svg>`;
}

function assembleOutput(t) {
  const ty = TYPES[t.type] || TYPES.general, o = A[t.owner] || A[t.as];
  if (ty.fmt === "svg") { t.fmt = "svg"; return wireSvg(t); }
  t.fmt = "markdown";
  const rv = A[t.rv];
  const L = ["# " + t.title, "> Simulation draft: structure and workflow produced by the offline engine. Connect an AI engine (Settings → AI Engine) to get fully written content.", "",
    "**Type:** " + ty.label + " · **Owner:** " + o.name + " (" + o.role + ") · **Lead:** " + A[t.as].name + " · **Effort:** ~" + t.est + "h · **Priority:** " + t.pri, "",
    "## Brief", (t.det || "").trim() || "_No additional details were provided._", "", "## Work log"];
  (t.subs || []).forEach(u => { if (u.out) L.push(u.out, ""); });
  if ((t.rev || []).length) { L.push("## Review log"); t.rev.forEach(r => L.push("- Round " + r.round + " (" + r.by + "): " + r.issues.join("; "))); L.push(""); }
  L.push("## Status", t.phase === "done" ? "Approved by " + (rv ? rv.name : "reviewer") + (t.loops ? " after " + t.loops + " round(s) of rework." : " on first pass.") : "Awaiting review.");
  return L.join("\n");
}

/* ===== Smart assignment (used for “Best available person”) ===== */
function bestAssignee(title, det) {
  const c = classify(title, det), skill = TYPES[c.type].skill;
  const pool = A.filter(a => !isMgr(a) || A.length < 4);
  const list = pool.length ? pool : A;
  return (bestBy(list, skill, null) || A[0]).id;
}
