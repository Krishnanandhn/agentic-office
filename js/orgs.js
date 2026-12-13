/* ---------- Multi-Organisation Storage & Switching ---------- */
let ORGS = [], ACTIVE_ORG_ID = null;
const MT = [];

function activeOrg() {
  return ORGS.find(o => o.id === ACTIVE_ORG_ID) || ORGS[0];
}

function buildAgentsFromTemplate(tplId, headcount) {
  const tpl = ORG_TEMPLATES.find(t => t.id === tplId) || ORG_TEMPLATES[0];
  if (tplId === "enterprise" && headcount === 28) {
    return ROSTER.map((r, i) => ({
      name: r[0], role: r[1], dept: r[2], mgr: r[3],
      skin: SK[i % SK.length], acc: ACC[i % ACC.length], eyes: defaultEyesForIndex(i),
      persona: "",
      cmds: i === 0 ? [{ trigger: "/exec-brief", type: "task", value: "Prepare weekly executive company briefing" }] : [],
      done: 0
    }));
  }
  const dist = computeDeptDistribution(tpl, headcount);
  const out = [];
  let nameIdx = 0;
  const nextName = () => NAMEPOOL[nameIdx++ % NAMEPOOL.length] + (nameIdx > NAMEPOOL.length ? " " + Math.ceil(nameIdx / NAMEPOOL.length) : "");

  out.push({
    name: nextName(), role: "Chief Executive Officer", dept: "Executive", mgr: -1,
    skin: SK[0], acc: ACC[0], eyes: defaultEyesForIndex(0), persona: "",
    cmds: [{ trigger: "/exec-brief", type: "task", value: "Prepare weekly executive company briefing" }], done: 0
  });

  DEPTS.filter(d => d !== "Executive").forEach(dept => {
    const cnt = dist[dept] || 0;
    if (!cnt) return;
    const roles = DEPT_ROLES[dept] || ["Specialist"];
    let mgrId = 0;
    for (let k = 0; k < cnt; k++) {
      const idx = out.length;
      const role = k === 0 && cnt >= 2 ? roles[0] : roles[Math.min(roles.length - 1, k === 0 ? 1 : 1 + ((k - 1) % (roles.length - 1)))];
      const mgr = k === 0 ? 0 : mgrId;
      if (k === 0) mgrId = idx;
      out.push({
        name: nextName(), role, dept, mgr,
        skin: SK[idx % SK.length], acc: ACC[idx % ACC.length], eyes: defaultEyesForIndex(idx),
        persona: "", cmds: [], done: 0
      });
    }
  });
  return out;
}

function serializeCurrentOrg() {
  const org = activeOrg();
  if (!org) return;
  org.agents = A.map(a => ({
    name: a.name, role: a.role, dept: a.dept, mgr: a.mgr, eyes: a.eyes,
    skin: a.skinCss, acc: a.acc, persona: a.persona || "",
    instructionsMd: a.instructionsMd || "", instructionsFileName: a.instructionsFileName || "",
    cmds: a.cmds || [], done: a.done || 0,
    sk: a.sk, lvl: a.lvl, en: Math.round(a.en), mo: Math.round(a.mo), log: (a.log || []).slice(-12)
  }));
  org.tasks = T.map(t => Object.assign({}, t));
  org.meetings = MT.map(m => { const c = Object.assign({}, m); delete c.people; delete c.endAbs; if (c.st === "In progress") c.st = "Upcoming"; return c; });
  org.ti = ti;
  org.clk = { base: CLK.base, abs: Math.round(CLK.abs), speed: CLK.speed };
  org.feed = FEED.slice(-150);
  org.ut = UT.slice(-120);
}

function saveOrgsStorage() {
  try {
    localStorage.setItem("ao_orgs_v1", JSON.stringify(ORGS));
    localStorage.setItem("ao_active_org_v1", ACTIVE_ORG_ID || "");
  } catch (e) {
    if (!saveOrgsStorage._warned) { saveOrgsStorage._warned = true; showToast("Browser storage is full or blocked — progress may not be saved"); }
  }
}

function saveCurrentOrg() {
  serializeCurrentOrg();
  saveOrgsStorage();
}

function loadOrgIntoScene(orgId, skipSave = false) {
  if (!skipSave && ACTIVE_ORG_ID) serializeCurrentOrg();
  const org = ORGS.find(o => o.id === orgId) || ORGS[0];
  if (!org) return;
  ACTIVE_ORG_ID = org.id;

  A.forEach(a => { if (a.m) scene.remove(a.m); if (a.lb) a.lb.remove(); });
  A.length = 0; T.length = 0; MT.length = 0; FEED.length = 0; UT.length = 0; _utNext = 0; sel = null; follow = false; $("pf").hidden = true;
  initClock(org.clk);
  seats.forEach(s => s.u = 0);
  MS.forEach(s => s.who = null);
  if (typeof THEATER_SEATS !== "undefined") THEATER_SEATS.forEach(s => s.who = null);
  Object.values(ROOM_SLOTS).forEach(r => r.slots.forEach(s => s.who = null));

  (org.agents || []).forEach(o => addAgent(o));
  ti = org.ti || 0;
  (org.tasks || []).forEach(t => {
    if (t.as < A.length) {
      const c = Object.assign({}, t);
      if (c.real && !c.done && !c.err && c.phase !== "done") { c.err = "Interrupted by a page reload — press Retry to continue"; c.paused = true; }
      T.push(c);
    }
    ti = Math.max(ti, t.id || 0);
  });
  T.forEach(prepareTask);
  migrateMeetings(org.meetings || []);
  if (!org.mseed) { org.mseed = 1; if (!(org.meetings || []).some(m => m.rec && m.rec !== "manual")) org.meetings = (org.meetings || []).concat(seedMeetings(A)); }
  (org.meetings || []).forEach(m => MT.push(Object.assign({}, m)));
  (org.feed || []).forEach(f => FEED.push(f));
  (org.ut || []).forEach(u => UT.push(u));
  A.forEach(a => { if (a.dept && a.sk === undefined) initProfile(a); });
  applyShiftsInstant();

  saveOrgsStorage();
  renderOrgSelector();
  stat();
  if (cur === "agents") rAgents();
  if (cur === "tasks") rTasks();
  if (cur === "meetings") rMeet();
  if (cur === "reports") rRep();
}

function initOrgs() {
  try {
    const raw = localStorage.getItem("ao_orgs_v1");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) {
        parsed.forEach(o => {
          if (Array.isArray(o.tasks)) {
            o.tasks = o.tasks.filter(t => !(t.title === "Prepare employee engagement report" && !t.done && !t.out));
          }
        });
        ORGS = parsed;
      }
    }
  } catch (_) {}
  if (!ORGS.length) {
    ORGS = [{
      id: "org_default",
      name: "Agentic Office HQ",
      desc: "Default 6-department enterprise office",
      templateId: "enterprise",
      agents: buildAgentsFromTemplate("enterprise", 28),
      tasks: [],
      meetings: seedMeetings(buildAgentsFromTemplate("enterprise", 28)),
      mseed: 1,
      ti: 0
    }];
  }
  const savedActive = localStorage.getItem("ao_active_org_v1");
  const startId = ORGS.some(o => o.id === savedActive) ? savedActive : ORGS[0].id;
  loadOrgIntoScene(startId, true);
}

function renderOrgSelector() {
  const s = $("org_sel");
  s.innerHTML = ORGS.map(o => `<option value="${esc(o.id)}" ${o.id === ACTIVE_ORG_ID ? "selected" : ""}>${esc(o.name)} (${o.agents ? o.agents.length : 0})</option>`).join("");
}

$("org_sel").onchange = e => {
  loadOrgIntoScene(e.target.value);
  showToast("Switched to " + activeOrg().name);
};

function openNewOrgModal() {
  let selTpl = "startup";
  let empCount = ORG_TEMPLATES[0].rec;
  const renderPreview = () => {
    const tpl = ORG_TEMPLATES.find(t => t.id === selTpl) || ORG_TEMPLATES[0];
    const dist = computeDeptDistribution(tpl, empCount);
    $("no_rec").textContent = `Recommended Team Size: ${tpl.rec} employees`;
    $("no_prev").innerHTML = DEPTS.filter(d => dist[d] > 0).map(d => `<i class="pill" style="margin:2px"><i class="dot" style="background:${DC[d]}"></i>${esc(d)}: <b>${dist[d]}</b></i>`).join("");
  };
  modal(`<h3>Create New Organisation</h3>
  <div class="mu">Start a fresh workspace from a recommended team template.</div>
  <label>Organisation Name</label><input id="no_name" placeholder="e.g. Nova AI Labs">
  <label>Description (optional)</label><input id="no_desc" placeholder="What does this organisation build?">
  <label>Default Organisation Template</label>
  <div class="tpl-grid" id="no_tpls">${ORG_TEMPLATES.map(t => `<div class="tpl-card ${t.id === selTpl ? "on" : ""}" data-id="${t.id}"><b style="font-size:12px">${esc(t.name)}</b><div style="margin:3px 0"><i class="pill">Rec: ${t.rec} staff</i></div><div class="mu" style="font-size:11px;line-height:1.3">${esc(t.desc)}</div></div>`).join("")}</div>
  <div style="display:flex;align-items:center;justify-content:space-between;margin-top:12px;gap:8px;flex-wrap:wrap">
    <span class="pill" id="no_rec" style="border-color:var(--pr);color:var(--pr);font-weight:600"></span>
    <span style="font-size:12px">Team size: <b id="no_cnt_lbl">${empCount}</b></span>
  </div>
  <input id="no_cnt" type="range" min="1" max="48" value="${empCount}" style="margin-top:6px;padding:0">
  <div id="no_prev" style="margin-top:8px;display:flex;flex-wrap:wrap;gap:3px"></div>
  <div class="row"><button class="btn" onclick="closeM()">Cancel</button><button class="btn p" id="no_ok">Create Organisation</button></div>`);
  renderPreview();
  $("no_tpls").onclick = e => {
    const card = e.target.closest(".tpl-card");
    if (!card) return;
    selTpl = card.dataset.id;
    const tpl = ORG_TEMPLATES.find(t => t.id === selTpl);
    empCount = tpl.rec;
    $("no_cnt").value = empCount;
    $("no_cnt_lbl").textContent = empCount;
    $("no_tpls").querySelectorAll(".tpl-card").forEach(c => c.classList.toggle("on", c === card));
    renderPreview();
  };
  $("no_cnt").oninput = e => {
    empCount = +e.target.value;
    $("no_cnt_lbl").textContent = empCount;
    renderPreview();
  };
  $("no_ok").onclick = () => {
    const name = $("no_name").value.trim() || (ORG_TEMPLATES.find(t => t.id === selTpl).name);
    const desc = $("no_desc").value.trim();
    const agents = buildAgentsFromTemplate(selTpl, empCount);
    const id = "org_" + Date.now();
    ORGS.push({
      id, name, desc, templateId: selTpl, agents,
      tasks: [{ id: 1, title: `Kickoff roadmap for ${name}`, pri: "High", as: 0, det: desc, p: 0, done: false, paused: false, c: Date.now(), w: 0, ls: -1, h: [[Date.now(), "Created by You"]] }],
      meetings: [{ title: "All-hands kickoff", dept: agents.length >= 10 ? "All Company" : (agents[1] ? agents[1].dept : "Executive"), rec: "manual", dur: 30, st: "Upcoming" }].concat(seedMeetings(agents)),
      mseed: 1,
      ti: 1
    });
    closeM();
    loadOrgIntoScene(id);
    showToast(`Created "${name}" (${agents.length} employees)`);
  };
}
$("norg").onclick = openNewOrgModal;
