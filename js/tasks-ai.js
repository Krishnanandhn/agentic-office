/* ---------- Tasks & AI Workflows ----------
   Two execution modes share the same task record:
   - Simulation engine: handled by realism.js (clock, skills, pipeline, review/rework).
   - Live AI engines: plan -> helper subtasks -> draft -> AI review -> (one) revision. */
const T = [];
const ST = ["Queued", "Working", "Output generated", "Review", "Your review", "Completed"];
let ti = 0, openT = null;
let ENG = "sim";

const stg = t => t.done ? 5 : t.p < 8 ? 0 : t.p < 62 ? 1 : t.p < 78 ? 2 : t.p < 100 ? 3 : 4;
const teamOf = id => A.filter(a => a.mgr === id).slice(0, 3);
const hist = (t, s) => t.h.push([Date.now(), s, typeof CLK !== "undefined" ? Math.round(CLK.abs) : 0]);

function mkTask(title, pri, as, det) {
  if (as === "auto") as = bestAssignee(title, det);
  const t = { id: ++ti, title, pri, as: +as, det, p: 0, done: false, paused: false, c: Date.now(), w: 0, ls: -1, h: [] };
  hist(t, "Created by You");
  T.push(t);
  if (ENG !== "sim" && provReady(ENG)) { t.real = true; t.engine = ENG; runLive(t); }
  else prepareTask(t);
  if (!t.real) feed("New task #" + t.id + " “" + title + "” assigned to " + A[t.as].name, t.as, "task", t.id);
  saveCurrentOrg();
  return t;
}

let bm = {};
const FI = {
  svg: "ONE complete SVG image (viewBox 0 0 800 1100 unless another shape fits) with real layout, colors, shapes and all text. Under 5000 characters. Return only <svg>...</svg>, no scripts, no markdown.",
  html: "ONE complete self-contained HTML document with inline CSS, no scripts, no external resources, under 6000 characters. Return only the HTML.",
  markdown: "the finished item itself in clean markdown, max 400 words, no meta commentary.",
  code: "the finished source code only, with brief comments, in one code block.",
  text: "the finished item itself as plain text, no meta commentary."
};

const cleanRole = s => String(s || "").replace(/[<>&"]/g, "").trim().slice(0, 48);

function resolve(spec, mgr, t) {
  spec = String(spec || "").trim();
  const m = /^NEW\s*:?\s*([^|]+?)\s*(?:\|\s*(.+))?$/i.exec(spec);
  if (m) {
    const role = cleanRole(m[1]) || "Specialist";
    const d = DEPTS.find(x => x.toLowerCase() === (m[2] || "").trim().toLowerCase()) || A[mgr].dept;
    const nm = NAMEPOOL.find(n => !A.some(a => a.name === n)) || "Hire" + A.length;
    const n = addAgent({ name: nm, role, dept: d, mgr });
    if (n) {
      hist(t, "Hired " + nm + " as " + role + " (" + d + "), reporting to " + A[mgr].name);
      feed("Hired " + nm + " (" + role + ") for #" + t.id, n.id, "people", t.id);
      saveCurrentOrg();
      return n.id;
    }
    return mgr;
  }
  const L = spec.toLowerCase();
  const f = A.find(a => a.name.toLowerCase() === L) || A.find(a => L && L.includes(a.name.toLowerCase()));
  return f ? f.id : mgr;
}

function agentGuide(a) {
  const parts = [];
  if (a.persona) parts.push("Persona: " + a.persona);
  if (a.instructionsMd) parts.push("Custom Agent Instructions (.md):\n" + a.instructionsMd.slice(0, 1800));
  return parts.length ? "\n" + parts.join("\n") : "";
}

const topSkills = a => Object.entries(a.sk || {}).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([k]) => SKILL_LABEL[k]).join("/");

function buildPlanPrompt(a, ctx) {
  const pNote = agentGuide(a);
  const staff = A.map(x => x.name + " (" + x.role + ", " + x.dept + "; strengths: " + topSkills(x) + "; " + load(x) + " open items)").join("; ");
  return `You are ${a.name}, ${a.role} (${a.dept}) at ${activeOrg().name}.${pNote} Plan how to deliver EXACTLY what is requested.\n${ctx}\nCompany staff: ${staff}\nDepartments: ${DEPTS.join(", ")}\nRules: 1) Identify the exact deliverable and its format. 2) If making it is outside your own role, set "owner" to the staff member whose strengths fit best and who is least loaded. 3) If nobody on staff has the needed role, set owner (or a subtask assignee) to "NEW: <Role> | <Department>" to hire someone. 4) Add 0-2 helper subtasks only if useful, each to the best-fit person.\nformat is one of: svg (visual design, poster, logo, banner, infographic), html (web page or UI), markdown (document, report, plan, copy, table), code (source code), text.\nReturn only JSON: {"deliverable":"<the exact item requested>","format":"svg|html|markdown|code|text","owner":"<name or NEW: Role | Department>","subtasks":[{"assignee":"<name or NEW: Role | Department>","title":"<short subtask>"}]}`;
}

function ownerPrompt(t, o, fb) {
  const ctx = `Task #${t.id}: ${t.title}\nDetails: ${t.det || "none"}\nPriority: ${t.pri}`;
  return `You are ${o.name}, ${o.role}.${agentGuide(o)} Produce EXACTLY the requested deliverable, finished and ready to use, never a prompt or a brief about it. Deliverable: ${t.deliv}\nFormat: ${FI[t.fmt]}\n${ctx}\n${t.subs.length ? "Helper outputs:\n" + t.subs.map(x => "## " + A[x.who].name + ": " + x.title + "\n" + x.out).join("\n") : ""}${fb ? "\nRevise using this feedback: " + fb + "\nPrevious version:\n" + t.out : ""}`;
}

async function runWorkflow(t, fb, ask, engineLabel) {
  const a = A[t.as], ctx = `Task #${t.id}: ${t.title}\nDetails: ${t.det || "none"}\nPriority: ${t.pri}`;
  t.err = null; t.paused = false;
  if (!t.subs) {
    t.phase = "plan"; t.p = 6;
    const r = await ask.json(buildPlanPrompt(a, ctx));
    t.deliv = String(r.deliverable || t.title).slice(0, 160);
    t.fmt = FI[r.format] ? r.format : "markdown";
    t.owner = resolve(r.owner, a.id, t);
    t.subs = (Array.isArray(r.subtasks) ? r.subtasks : []).slice(0, 2).map(x => ({ who: resolve(x.assignee, a.id, t), title: String(x.title || "Support task").slice(0, 120), st: "run", out: "" })).filter(x => x.who !== t.owner);
    hist(t, "[" + engineLabel + "] Plan: " + A[t.owner].name + " (" + A[t.owner].role + ") produces " + t.deliv + (t.subs.length ? "; helpers: " + t.subs.map(x => A[x.who].name + ": " + x.title).join("; ") : ""));
    feed(a.name + " planned #" + t.id + ": " + A[t.owner].name + " will produce " + t.deliv, a.id, "task", t.id);
  }
  const todo = t.subs.filter(x => x.st !== "done");
  if (todo.length) {
    t.phase = "work"; t.p = Math.max(t.p, 15);
    await Promise.all(todo.map(async x => {
      x.out = await ask.text(`You are ${A[x.who].name}, ${A[x.who].role}.${agentGuide(A[x.who])} Do your part within your own role as actual work product (copy, palette, data, steps, code), not a brief or a prompt. Max 120 words.\n${ctx}\nExact deliverable: ${t.deliv}\nYour part: ${x.title}`);
      x.st = "done";
      t.p = Math.min(62, 15 + 47 * t.subs.filter(y => y.st === "done").length / t.subs.length);
      hist(t, A[x.who].name + " finished: " + x.title);
    }));
  }
  const o = A[t.owner];
  t.phase = "sum"; t.p = 70;
  t.out = await ask.text(ownerPrompt(t, o, fb));
  // AI review loop: a different person critiques the draft; one automatic revision if needed
  if (REAL.rework && !fb) {
    t.phase = "review"; t.p = 85;
    const rv = A.find(x => x.id !== o.id && x.id === o.mgr) || A.find(x => x.id !== o.id && /qa|manager/i.test(x.role)) || a;
    t.rv = rv.id;
    try {
      const v = await ask.json(`You are ${rv.name}, ${rv.role}. Review this deliverable strictly against the request. Return only JSON: {"approved":true|false,"score":0-10,"issues":["<specific fix>"]}. Approve only if it fully meets the request.\nRequest: ${t.deliv}\n${ctx}\nDeliverable:\n${String(t.out).slice(0, 6000)}`);
      const issues = (Array.isArray(v.issues) ? v.issues : []).map(x => String(x).slice(0, 200)).slice(0, 4);
      if (v.approved === false && issues.length) {
        hist(t, rv.name + " requested changes (score " + (v.score ?? "?") + "/10): " + issues.join("; "));
        feed(rv.name + " sent #" + t.id + " back for revision", rv.id, "task", t.id);
        t.loops = (t.loops || 0) + 1; t.phase = "sum"; t.p = 90;
        t.out = await ask.text(ownerPrompt(t, o, issues.join("; ")));
        hist(t, o.name + " revised the deliverable");
      } else hist(t, rv.name + " approved (score " + (v.score ?? "?") + "/10)");
    } catch (e) { hist(t, "Review step skipped: " + String((e && e.message) || e).slice(0, 80)); }
  }
  t.p = 100; t.phase = "done";
  feed("#" + t.id + " “" + t.title + "” is ready for your acceptance", t.owner, "task", t.id);
}

async function runLive(t, fb) {
  const id = t.engine || ENG;
  const ask = { text: m => askProvider(id, m, false), json: m => askProvider(id, m, true) };
  try { await runWorkflow(t, fb, ask, PROVIDERS[id].label); }
  catch (e) {
    t.err = (e && (e.message || e.code)) || "AI call failed";
    t.paused = true;
    feed("#" + t.id + " stopped: " + String(t.err).slice(0, 90), t.as, "task", t.id);
    if (e && e.code === "not_granted" && id === "claude") { SAMPLE = null; setEngine("sim"); }
  }
  saveCurrentOrg();
}
function resumeReal(t, fb) { if (provReady(t.engine || ENG)) { t.engine = t.engine || ENG; return runLive(t, fb); } t.err = "Engine not configured — open Settings"; }

/* live (real) tasks show up as busy agents; simulation tasks are handled by realismTick */
function realBusy() {
  T.forEach(t => {
    if (!t.real || t.done || t.err || t.phase === "done") return;
    bm[t.as] = { plan: "Planning and delegating", work: "Reviewing team work", sum: "Consolidating results", review: "Running review" }[t.phase] || "Working";
    (t.subs || []).forEach(x => { if (x.st === "run") bm[x.who] = "Working: " + x.title; });
    if ((t.phase === "sum") && t.owner !== undefined) bm[t.owner] = "Producing: " + t.deliv;
    if (t.phase === "review" && t.rv !== undefined) bm[t.rv] = "Reviewing: " + t.deliv;
  });
}
