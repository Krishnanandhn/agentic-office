/* ---------- Agent Profile Panel ---------- */
function select(id) {
  sel = A[id];
  follow = false;
  pf();
}

function pf() {
  const a = sel, p = $("pf");
  if (!a) { p.hidden = true; return; }
  p.hidden = false;
  const rp = A.filter(x => x.mgr === a.id), mg = A[a.mgr];
  const html = `<div style="display:flex;justify-content:space-between"><b style="font-size:16px"><i class="av" style="background:${a.skinCss}"></i>${esc(a.name)}</b><button class="btn sm" onclick="sel=null;pf()">✕</button></div>
<div style="margin:6px 0"><i class="pill">${esc(a.role)}</i> <i class="pill"><i class="dot" style="background:${SC[a.state]}"></i>${SN[a.state]}</i></div>
<div style="display:flex;gap:5px;margin:10px 0;flex-wrap:wrap">
  <button class="btn sm" onclick="if(camMode!=='orbit')setCamMode('orbit');follow=true;cam.r=14" ${a.state === "off" ? "disabled" : ""}>Focus</button>
  <button class="btn p sm" onclick="newTask(${a.id})">+ Task</button>
  <button class="btn sm" onclick="brk(${a.id})">Break</button>
  <button class="btn sm" onclick="toggleAgentEyes(${a.id})">${a.eyes === 1 ? "Glasses: ON" : "Glasses: OFF"}</button>
  <button class="btn sm" onclick="editAgentModal(${a.id})">Edit / Cmds</button>
</div>
<div class="c" style="margin-bottom:10px"><div class="mu" style="font-size:11px">CURRENT ACTIVITY</div><b>${esc(a.act)}</b></div>
<div class="c" style="margin-bottom:10px"><div class="mu" style="font-size:11px;margin-bottom:4px">ENERGY · MORALE · WORKLOAD</div>${meter("Energy", a.en)}${meter("Morale", a.mo)}${meter("Workload", Math.min(100, load(a) / capOf(a) * 100), true)}<div class="mu" style="font-size:11px;margin-top:4px">${load(a)} open item${load(a) === 1 ? "" : "s"} · shift ${hhmm(a.sh.in)}–${hhmm(a.sh.out)} · lunch ~${hhmm(a.sh.lunch)}</div><div style="display:flex;flex-wrap:wrap;gap:3px;margin-top:6px">${Object.entries(a.sk || {}).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([k, v]) => `<i class="pill">${SKILL_LABEL[k]} ${Math.round(v * 100)}</i>`).join("")}</div></div>
${a.cmds && a.cmds.length ? `<div style="margin-bottom:10px"><div class="mu" style="font-size:11px;margin-bottom:4px">CUSTOM COMMANDS</div><div style="display:flex;flex-wrap:wrap;gap:4px">${a.cmds.map((c, i) => `<button class="btn sm" onclick="runAgentCommand(${a.id},${i})" title="${esc(c.value)}">▶ ${esc(c.trigger)}</button>`).join("")}</div></div>` : ""}
<div style="font-size:13px;line-height:1.75">
  <div><span class="mu">Department</span> · ${esc(a.dept)}</div>
  <div><span class="mu">Reports to</span> · ${mg ? esc(mg.name) : "—"}</div>
  <div><span class="mu">Workspace</span> · ${a.desk}</div>
  <div><span class="mu">Completed</span> · ${a.done} tasks</div>
  ${a.persona ? `<div><span class="mu">Persona</span> · ${esc(a.persona)}</div>` : ""}
  ${a.instructionsMd ? `<div><span class="mu">Instructions</span> · <i class="pill">${esc(a.instructionsFileName || "custom-agent.md")} (${a.instructionsMd.length} chars)</i></div>` : ""}
</div>
${(() => { const L = T.filter(t => t.as === a.id || t.owner === a.id || (t.subs || []).some(x => x.who === a.id)); return L.length ? `<div class="mu" style="font-size:11px;margin-top:8px">WORK AND OUTPUT</div>` + L.map(t => `<button class="btn sm" style="margin:2px 0;display:block;width:100%;text-align:left" onclick="openTask(${t.id})">#${t.id} ${esc(t.title)} ${t.out || (t.subs || []).some(x => x.who === a.id && x.out) ? "· view output" : ""}</button>`).join("") : ""; })()}
${rp.length ? `<div class="mu" style="font-size:11px;margin-top:8px">DIRECT REPORTS · ${rp.length}</div>` + rp.map(r => `<button class="btn sm" style="margin:2px" onclick="select(${r.id})">${esc(r.name)}</button>`).join("") : ""}`;
  if (p._h !== html) { p._h = html; p.innerHTML = html; }
}

const brk = id => {
  const a = A[id];
  if (a.state === "off") { showToast(a.name + " is off shift"); return; }
  const slot = claimSlot(a, "lounge");
  if (!slot) { showToast("Lounge is currently full"); return; }
  if (!sendTo(a, slot, { st: "break", act: "Taking a break", dur: 15, f: slot.f }, "Heading to lounge")) releaseSlot(a);
};

function stat() {
  const c = {};
  A.forEach(a => c[a.state] = (c[a.state] || 0) + 1);
  $("st").innerHTML = Object.keys(SN).map(k => `<i class="pill"><i class="dot" style="background:${SC[k]}"></i>${c[k] || 0} ${SN[k]}</i>`).join("");
  A.forEach(a => a.lb.innerHTML = lab(a));
  if (sel) pf();
}

/* ---------- Modals: Tasks, Add Agent, Edit Agent & Custom Commands ---------- */
const md = $("md");
function modal(h) { const b = $("mb"); if (b._h !== h) { b._h = h; b.innerHTML = h; } md.style.display = "flex"; }
const closeM = () => { md.style.display = "none"; openT = null; $("mb")._h = null; };
md.onclick = e => { if (e.target === md) closeM(); };
const opts = (arr, f) => arr.map(f).join("");

function newTask(pre) {
  const as = pre === undefined ? 0 : pre;
  modal(`<h3>New task</h3><div class="mu">Describe the work and choose who does it.</div><label>What needs to be done?</label><input id="nt_t" placeholder="e.g. Prepare employee engagement report"><label>Details</label><textarea id="nt_d" rows="3"></textarea><label>Priority</label><select id="nt_p"><option>Critical</option><option>High</option><option selected>Medium</option><option>Low</option></select><label>Assign to</label><select id="nt_a"><option value="auto">Best fit for the work (skills + workload)</option>${opts(A, a => `<option value="${a.id}" ${a.id === as ? "selected" : ""}>${esc(a.name)}, ${esc(a.role)}</option>`)}</select><div class="row"><button class="btn" onclick="closeM()">Cancel</button><button class="btn p" id="nt_ok">Create task</button></div>`);
  $("nt_ok").onclick = () => {
    const t = $("nt_t").value.trim();
    if (!t) { $("nt_t").focus(); return; }
    mkTask(t, $("nt_p").value, $("nt_a").value, $("nt_d").value);
    closeM();
    show("tasks");
  };
}
$("nt").onclick = () => newTask();

function openTask(id) { openT = id; rTask(); }

const stIdx = t => t.done ? 5 : t.real ? stg(t) : ({ queue: 0, plan: 0, work: 1, assemble: 2, rework: 2, review: 3, done: 4 }[t.phase] ?? stg(t));
const awaiting = t => !t.done && (t.real ? stg(t) === 4 : t.phase === "done");

function pipelineHtml(t) {
  const U = (t.cur && t.phase !== "work" ? [t.cur] : []);
  const rows = (t.phase === "work" || t.phase === "done" || (t.subs || []).length ? (t.subs || []) : []).concat(U);
  if (!rows.length) return "";
  return `<h3 style="margin-top:12px">Work pipeline</h3><div class="pipe">` + rows.map(u => {
    const w = A[u.who] || A[0], pc = Math.round(Math.min(1, u.done / (u.effort || 1)) * 100);
    const blocked = u.blk && u.blk.until > CLK.abs;
    return `<div class="pr"><i class="dot" style="background:${blocked ? "#ef4444" : u.st === "done" ? "#16a34a" : u.st === "run" ? "#4f46e5" : "#94a3b8"}"></i><span><b>${esc(w.name)}</b> <span class="mu">· ${esc(u.title)}${u.own ? " (owner)" : ""}</span>${blocked ? `<span class="warn"> ⚠ ${esc(u.blk.why)}</span>` : ""}</span><span class="mu">${(u.effort || 0).toFixed(1)}h</span><div class="bar"><b style="width:${pc}%"></b></div></div>`;
  }).join("") + `</div>`;
}

function rTask() {
  const t = T.find(x => x.id === openT);
  if (!t) return;
  const s = stIdx(t), a = A[t.as] || A[0], tm = teamOf(t.as), aw = awaiting(t);
  const f = m => Math.floor(m / 60) + "m " + Math.floor(m % 60) + "s";
  const ty = !t.real && t.type ? TYPES[t.type] : null;
  const timing = t.real ? `${Math.round(t.p)}% · ${f(t.w)} worked` : `${Math.round(t.p)}% · ${durStr(t.el || 0)} business time${t.est ? " · est. " + t.est + "h of work" : ""}${t.ontime === true ? " · within SLA" : t.ontime === false ? " · over SLA" : ""}`;
  modal(`<div style="display:flex;justify-content:space-between"><h3>#${t.id} ${esc(t.title)}</h3><div style="display:flex;gap:5px"><button class="btn sm" onclick="closeM();openTaskFolder(${t.id})">📁 View in Folder</button><button class="btn sm" onclick="closeM()">✕</button></div></div><i class="pill">${esc(phaseLabel(t))}</i> <i class="pill">${esc(t.pri)}</i> <i class="pill">Lead ${esc(a.name)}</i>${ty ? ` <i class="pill">${esc(ty.label)} · complexity ${t.cx}/5</i>` : ""}${t.deliv ? ` <i class="pill">Deliverable: ${esc(t.deliv)}</i>` : ""}${t.owner !== undefined && A[t.owner] ? ` <i class="pill">Made by ${esc(A[t.owner].name)}, ${esc(A[t.owner].role)}</i>` : ""}${t.rv !== undefined && A[t.rv] ? ` <i class="pill">Reviewer ${esc(A[t.rv].name)}</i>` : ""}
<div class="stp">${ST.map((n, i) => `<span class="${i <= s ? "on" : ""}">${n}</span>`).join("")}</div><div class="bar"><b style="width:${t.p}%"></b></div><div class="mu" style="margin:4px 0 10px">${timing}</div>
${aw ? `<div class="c" style="margin-bottom:10px"><b>The deliverable is ready for your acceptance</b><div class="mu">${esc(a.name)} reviewed and consolidated the team output${t.loops ? " after " + t.loops + " rework round" + (t.loops > 1 ? "s" : "") : ""}.</div><div class="row" style="justify-content:flex-start"><button class="btn p" onclick="acc(${t.id})">✓ Accept deliverable</button><input id="fb" placeholder="What should change?" style="flex:1;min-width:140px"><button class="btn" onclick="chg(${t.id})">Request changes</button></div></div>` : !t.done ? `<button class="btn" onclick="pau(${t.id})">${t.paused ? "▶ Resume" : "⏸ Pause"}</button> ` : ""}<button class="btn" onclick="delTask(${t.id})">🗑 Delete</button>
${t.real ? (t.subs ? `<h3 style="margin-top:12px">Subtasks</h3>` + t.subs.map(x => `<div>${x.st === "done" ? "✓" : "…"} ${esc(A[x.who].name)} <span class="mu">· ${esc(x.title)}</span>${x.out ? `<div class="c" style="white-space:pre-wrap;font-size:12px;margin:4px 0 8px">${esc(x.out)}</div>` : ""}</div>`).join("") : "") : pipelineHtml(t) || (tm.length ? `<h3 style="margin-top:12px">Team</h3>` + tm.map(m => `<div class="mu">○ ${esc(m.name)} · ${esc(m.role)}</div>`).join("") : "")}
${(t.rev || []).length ? `<h3 style="margin-top:12px">Review log</h3>` + t.rev.map(r => `<div class="c" style="margin:4px 0;font-size:12px"><b>Round ${r.round} · ${esc(r.by)}</b><ul style="margin:4px 0 0 16px;padding:0">${r.issues.map(i => `<li>${esc(i)}</li>`).join("")}</ul></div>`).join("") : ""}
${t.err ? `<div class="c" style="color:#dc2626;margin-top:10px">⚠ ${esc(t.err)} <button class="btn" onclick="retry(${t.id})">Retry</button></div>` : ""}${t.out ? `<h3 style="margin-top:12px">Deliverable</h3>${t.fmt !== "html" && svgOf(t.out) ? `<img alt="Design" style="width:100%;border-radius:10px;background:#fff" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgOf(t.out))}"><details><summary class="mu">SVG code</summary><div class="c" style="white-space:pre-wrap;font-size:11px">${esc(t.out)}</div></details>` : htmlOf(t.out) ? `<iframe sandbox style="width:100%;height:420px;border:1px solid var(--ln);border-radius:10px;background:#fff" srcdoc="${esc(htmlOf(t.out))}"></iframe>` : `<div class="c" style="white-space:pre-wrap;font-size:13px">${esc(t.out)}</div>`}` : ""}<h3 style="margin-top:12px">History</h3>${t.h.map(x => `<div class="mu">${x[2] !== undefined && x[2] ? esc(stampOf(x[2])) : new Date(x[0]).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })} · ${esc(x[1])}</div>`).join("")}
<div class="c mu" style="margin-top:12px;font-size:12px">${t.real ? "Live " + esc((PROVIDERS[t.engine] || {}).label || "AI") + " run: planning, helper subtasks, drafting and review execute against the configured engine." : "Simulation engine: work is scheduled on a simulated work-day clock using each person's skills, energy and workload. Written content is a structured draft; choose an AI engine in Settings for fully written deliverables."}</div>`);
}

const htmlOf = s => { const m = /<!DOCTYPE[\s\S]*?<\/html>|<html[\s\S]*?<\/html>/i.exec(s || ""); return m ? m[0].replace(/<script[\s\S]*?<\/script>/gi, "") : null; };
const svgOf = s => { const m = /<svg[\s\S]*?<\/svg>/i.exec(s || ""); return m ? m[0].replace(/<script[\s\S]*?<\/script>/gi, "") : null; };
const pau = id => { const t = T.find(x => x.id === id); if (!t) return; t.paused = !t.paused; hist(t, t.paused ? "Paused" : "Resumed"); rTask(); };
const acc = id => {
  const t = T.find(x => x.id === id); if (!t) return;
  t.done = true; t.fin = Date.now();
  const who = new Set([t.as, t.owner, t.rv].concat((t.subs || []).map(x => x.who)).filter(x => x !== undefined && A[x]));
  who.forEach(i => { A[i].done++; A[i].mo = clamp(A[i].mo + 4, 0, 100); });
  hist(t, "Accepted by You");
  feed("You accepted #" + t.id + " “" + t.title + "” — thanks " + [...who].slice(0, 3).map(i => A[i].name).join(", ") + (who.size > 3 ? " and team" : ""), t.owner, "task", t.id);
  saveCurrentOrg(); rTask(); rTasks();
};
const chg = id => {
  const t = T.find(x => x.id === id); if (!t) return;
  const f = (($("fb") || {}).value || "").trim() || "Please improve it.";
  hist(t, "Changes requested by You: " + f);
  if (t.real) { t.fb = f; t.p = 80; t.phase = "sum"; resumeReal(t, f); }
  else simRework(t, f);
  feed("You asked for changes on #" + t.id + ": " + f.slice(0, 80), t.as, "task", t.id);
  rTask();
};
const retry = id => {
  const t = T.find(x => x.id === id); if (!t) return;
  t.err = null; t.paused = false;
  if (t.real) resumeReal(t, t.fb);
  rTask();
};
const delTask = id => {
  const t = T.find(x => x.id === id); if (!t) return;
  if (!confirm("Delete task #" + t.id + " “" + t.title + "”? This cannot be undone.")) return;
  T.splice(T.indexOf(t), 1);
  feed("Task #" + t.id + " “" + t.title + "” was deleted", null, "task");
  A.forEach(a => { if (a.cu && String(a.cu).startsWith(t.id + ".")) a.cu = null; });
  saveCurrentOrg(); closeM(); if (cur === "tasks") rTasks();
};

function parseAgentMarkdown(mdText) {
  const out = { name: "", role: "", dept: "", persona: "" };
  const fm = /^---\s*\n([\s\S]*?)\n---/.exec(mdText);
  if (fm) {
    fm[1].split(/\r?\n/).forEach(line => {
      const m = /^([a-zA-Z_-]+)\s*:\s*(.+)$/.exec(line.trim());
      if (!m) return;
      const k = m[1].toLowerCase(), v = m[2].trim().replace(/^["']|["']$/g, "");
      if (k === "name") out.name = v;
      else if (k === "role" || k === "title") out.role = v;
      else if (k === "department" || k === "dept") out.dept = v;
      else if (k === "persona" || k === "description") out.persona = v;
    });
  }
  if (!out.name) {
    const h1 = /^#\s+(.+)$/m.exec(mdText);
    if (h1) out.name = h1[1].trim().slice(0, 40);
  }
  return out;
}

function openAgentForm(existing) {
  const isEdit = !!existing;
  let sk = isEdit ? existing.skinCss : SK[0];
  let accHex = isEdit ? existing.acc : ACC[0];
  let cmds = isEdit ? (existing.cmds || []).map(c => Object.assign({}, c)) : [{ trigger: "/status-report", type: "task", value: "Prepare a concise progress update" }];
  let instMd = isEdit ? (existing.instructionsMd || "") : "";
  let instFile = isEdit ? (existing.instructionsFileName || "") : "";
  const defEye = isEdit ? existing.eyes : (EYE_MODE === "1" ? 1 : 2);
  const roleInPool = isEdit && ROLEPOOL.includes(existing.role);

  const renderCmdRows = () => {
    const box = $("af_cmds");
    if (!box) return;
    box.innerHTML = cmds.map((c, i) => `<div class="cmd-row">
      <input data-i="${i}" data-f="trigger" value="${esc(c.trigger)}" placeholder="/command">
      <select data-i="${i}" data-f="type">
        <option value="task" ${c.type === "task" ? "selected" : ""}>Run Task / AI</option>
        <option value="move" ${c.type === "move" ? "selected" : ""}>Move to Room</option>
        <option value="activity" ${c.type === "activity" ? "selected" : ""}>Set Activity</option>
      </select>
      ${c.type === "move"
        ? `<select data-i="${i}" data-f="value">
            <option value="desk" ${c.value === "desk" ? "selected" : ""}>Own Desk</option>
            <option value="pantry" ${c.value === "pantry" ? "selected" : ""}>Pantry</option>
            <option value="lounge" ${c.value === "lounge" ? "selected" : ""}>Lounge</option>
            <option value="play" ${c.value === "play" ? "selected" : ""}>Engagement Room</option>
            <option value="meeting" ${c.value === "meeting" ? "selected" : ""}>Meeting Room</option>
            <option value="focus" ${c.value === "focus" ? "selected" : ""}>Focus Room</option>
            <option value="reception" ${c.value === "reception" ? "selected" : ""}>Reception</option>
          </select>`
        : `<input data-i="${i}" data-f="value" value="${esc(c.value)}" placeholder="${c.type === "task" ? "Task prompt / title" : "Custom status bubble"}">`
      }
      <button type="button" class="btn sm" data-del="${i}" title="Remove">✕</button>
    </div>`).join("") || `<div class="mu" style="font-size:12px;margin-top:4px">No custom commands yet. Click "+ Add command".</div>`;

    box.querySelectorAll("input,select").forEach(el => {
      el.onchange = el.oninput = e => {
        const idx = +e.target.dataset.i, f = e.target.dataset.f;
        cmds[idx][f] = e.target.value;
        if (f === "type") { cmds[idx].value = e.target.value === "move" ? "lounge" : ""; renderCmdRows(); }
      };
    });
    box.querySelectorAll("[data-del]").forEach(btn => {
      btn.onclick = () => { cmds.splice(+btn.dataset.del, 1); renderCmdRows(); };
    });
  };

  modal(`<h3>${isEdit ? "Edit Agent & Custom Commands" : "Create Custom Agent"}</h3>
  <label>Full Name</label><input id="af_n" value="${isEdit ? esc(existing.name) : ""}" placeholder="e.g. Maya">
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
    <div><label>Role Preset</label><select id="af_rp"><option value="__custom__" ${!roleInPool && isEdit ? "selected" : ""}>Custom Role…</option>${opts(ROLEPOOL, r => `<option ${isEdit && existing.role === r ? "selected" : ""}>${esc(r)}</option>`)}</select></div>
    <div><label>Custom Role Title</label><input id="af_rc" value="${isEdit ? esc(existing.role) : ROLEPOOL[0]}" placeholder="Type any role"></div>
  </div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
    <div><label>Department</label><select id="af_d">${opts(DEPTS, d => `<option ${isEdit && existing.dept === d ? "selected" : ""}>${esc(d)}</option>`)}</select></div>
    <div><label>Reporting Manager</label><select id="af_m"><option value="-1" ${isEdit && existing.mgr < 0 ? "selected" : ""}>None (Executive)</option>${opts(A.filter(x => !isEdit || x.id !== existing.id), a => `<option value="${a.id}" ${isEdit && existing.mgr === a.id ? "selected" : ""}>${esc(a.name)}, ${esc(a.role)}</option>`)}</select></div>
  </div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
    <div><label>Eyewear</label><select id="af_e"><option value="2" ${defEye === 2 ? "selected" : ""}>No Glasses</option><option value="1" ${defEye === 1 ? "selected" : ""}>Executive Glasses</option></select></div>
    <div><label>Persona / AI Instructions (optional)</label><input id="af_p" value="${isEdit ? esc(existing.persona || "") : ""}" placeholder="e.g. Concise, data-driven"></div>
  </div>
  <label>Skin Tone</label><div id="af_sk">${opts(SK, c => `<span class="sw ${c === sk ? "on" : ""}" data-c="${c}" style="background:${c}"></span>`)}</div>
  <label>Outfit Accent Color</label><div id="af_ac">${opts(ACC, c => { const hex = "#" + c.toString(16).padStart(6, "0"); return `<span class="sw ${c === accHex ? "on" : ""}" data-h="${c}" style="background:${hex}"></span>`; })}</div>
  <label>Custom Agent Instruction File (.md)</label>
  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
    <input id="af_mdfile" type="file" accept=".md,.markdown,.txt" style="flex:1;padding:5px">
    <button type="button" class="btn sm" id="af_mdclr" style="${instMd ? "" : "display:none"}">Clear .md</button>
  </div>
  <div id="af_mdmeta" class="mu" style="font-size:11px;margin-top:4px">${instFile ? `Loaded: ${esc(instFile)} (${instMd.length} chars)` : "Upload a .md file (like Copilot custom agent instructions) or type instructions below."}</div>
  <textarea id="af_mdtxt" rows="3" placeholder="# Agent Instructions&#10;Write or upload markdown instructions for this agent..." style="margin-top:6px;font-family:ui-monospace,monospace;font-size:12px">${esc(instMd)}</textarea>
  <div style="display:flex;align-items:center;justify-content:space-between;margin-top:12px">
    <label style="margin:0">Custom Commands</label>
    <button type="button" class="btn sm" id="af_addcmd">+ Add command</button>
  </div>
  <div id="af_cmds"></div>
  <div id="af_err" class="status-box status-err" style="display:none"></div>
  <div class="row"><button class="btn" onclick="closeM()">Cancel</button><button class="btn p" id="af_ok">${isEdit ? "Save Changes" : "Add to Office"}</button></div>`);

  renderCmdRows();
  $("af_rp").onchange = e => { if (e.target.value !== "__custom__") $("af_rc").value = e.target.value; };
  $("af_sk").onclick = e => { if (!e.target.dataset.c) return; sk = e.target.dataset.c; $("af_sk").querySelectorAll(".sw").forEach(s => s.classList.toggle("on", s === e.target)); };
  $("af_ac").onclick = e => { if (!e.target.dataset.h) return; accHex = +e.target.dataset.h; $("af_ac").querySelectorAll(".sw").forEach(s => s.classList.toggle("on", s === e.target)); };
  $("af_addcmd").onclick = () => { cmds.push({ trigger: "/cmd-" + (cmds.length + 1), type: "task", value: "" }); renderCmdRows(); };
  $("af_mdtxt").oninput = e => {
    instMd = e.target.value;
    $("af_mdclr").style.display = instMd ? "inline-block" : "none";
  };
  $("af_mdclr").onclick = () => {
    instMd = ""; instFile = "";
    $("af_mdtxt").value = "";
    $("af_mdfile").value = "";
    $("af_mdmeta").textContent = "Cleared. Upload a .md file or type instructions below.";
    $("af_mdclr").style.display = "none";
  };
  $("af_mdfile").onchange = e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      instMd = String(reader.result || "");
      instFile = file.name;
      $("af_mdtxt").value = instMd;
      $("af_mdmeta").textContent = `Loaded: ${file.name} (${instMd.length} chars)`;
      $("af_mdclr").style.display = "inline-block";
      const parsed = parseAgentMarkdown(instMd);
      if (parsed.name && !$("af_n").value.trim()) $("af_n").value = parsed.name;
      if (parsed.role && (!$("af_rc").value.trim() || $("af_rc").value === ROLEPOOL[0])) $("af_rc").value = parsed.role;
      if (parsed.dept) {
        const matchDept = DEPTS.find(d => d.toLowerCase() === parsed.dept.toLowerCase());
        if (matchDept) $("af_d").value = matchDept;
      }
      if (parsed.persona && !$("af_p").value.trim()) $("af_p").value = parsed.persona;
      showToast(`Loaded instructions from ${file.name}`);
    };
    reader.readAsText(file);
  };

  $("af_ok").onclick = () => {
    const name = $("af_n").value.trim();
    const role = $("af_rc").value.trim() || $("af_rp").value;
    if (!name) { $("af_n").focus(); return; }
    const cleanCmds = cmds.filter(c => c.trigger.trim()).map(c => ({
      trigger: c.trigger.trim().startsWith("/") ? c.trigger.trim() : "/" + c.trigger.trim(),
      type: c.type, value: c.value.trim()
    }));
    const eyes = +$("af_e").value;
    const dept = $("af_d").value;
    const mgr = +$("af_m").value;
    const persona = $("af_p").value.trim();

    if (isEdit) {
      existing.name = name; existing.role = role; existing.dept = dept; existing.mgr = mgr;
      existing.eyes = eyes; existing.skinCss = sk; existing.skin = M(sk).color.getHex();
      existing.acc = accHex; existing.persona = persona;
      existing.instructionsMd = $("af_mdtxt").value.trim();
      existing.instructionsFileName = existing.instructionsMd ? (instFile || "custom-agent.md") : "";
      existing.cmds = cleanCmds;
      initProfile(existing, true);
      rebuildAgentMesh(existing);
      saveCurrentOrg();
      closeM();
      if (sel && sel.id === existing.id) pf();
      if (cur === "agents") rAgents();
      showToast(`Updated ${existing.name}`);
    } else {
      const mdVal = $("af_mdtxt").value.trim();
      const a = addAgent({ name, role, dept, mgr, skin: sk, acc: accHex, eyes, persona, instructionsMd: mdVal, instructionsFileName: mdVal ? (instFile || "custom-agent.md") : "", cmds: cleanCmds });
      if (!a) {
        const er = $("af_err");
        er.textContent = "No free desks left in the office (max 49 seats).";
        er.style.display = "block";
        return;
      }
      saveCurrentOrg();
      renderOrgSelector();
      closeM();
      if (cur === "agents") rAgents();
      showToast(`Added ${a.name} (${a.role})`);
    }
  };
}
const addM = () => openAgentForm(null);
const editAgentModal = id => openAgentForm(A[id]);
