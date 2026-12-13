/* ---------- Navigation & Section Views ---------- */
const VW = [
  ["office", "▦", "Office"],
  ["agents", "☺", "Agents"],
  ["tasks", "☑", "Tasks"],
  ["activity", "◔", "Activity"],
  ["meetings", "◷", "Meetings"],
  ["reports", "▤", "Reports"],
  ["prefs", "⚙", "Settings"]
];
let cur = "office";

VW.forEach(([k, i, l]) => $("nv").insertAdjacentHTML("beforeend", `<button data-k="${k}"><i>${i}</i>${l}</button>`));
$("nv").onclick = e => {
  const b = e.target.closest("button");
  if (b) show(b.dataset.k);
};

function show(k) {
  cur = k;
  document.querySelectorAll(".v").forEach(v => v.classList.toggle("on", v.id === "v_" + k));
  document.querySelectorAll("#nv button").forEach(b => b.classList.toggle("on", b.dataset.k === k));
  ({ office: resize, agents: rAgents, tasks: rTasks, activity: rFeed, meetings: rMeet, reports: rRep, prefs: rPrefs })[k]();
}

function locate(id) {
  show("office");
  resize();
  if (camMode !== "orbit") setCamMode("orbit");
  select(id);
  follow = true;
  cam.r = 14;
}

function rAgents() {
  const v = $("v_agents");
  if (!$("aq")) {
    v.innerHTML = `<div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap"><h2 style="margin:0;flex:1" id="ah"></h2><input id="aq" placeholder="Search employees" style="width:190px"><select id="ad" style="width:165px"><option value="">All departments</option>${opts(DEPTS, d => `<option>${esc(d)}</option>`)}</select><button class="btn p" onclick="addM()">+ Add custom agent</button></div><div class="g" id="ag"></div>`;
    $("aq").oninput = $("ad").onchange = rAgents;
  }
  const q = $("aq").value.toLowerCase(), d = $("ad").value;
  const L = A.filter(a => (!d || a.dept === d) && (a.name + a.role).toLowerCase().includes(q));
  const head = `Agents · ${A.length} staff · ${A.filter(a => a.state === "working").length} working now · ${A.filter(a => a.state === "off").length} off shift`;
  const body = L.map(a => `<div class="c">
    <i class="av" style="background:${a.skinCss}"></i><b>${esc(a.name)}</b> <i class="pill" style="float:right"><i class="dot" style="background:${SC[a.state]}"></i>${SN[a.state]}</i>
    <div class="mu" style="margin:6px 0">${esc(a.role)}</div>
    <div style="font-size:12px;background:var(--bg);padding:6px;border-radius:8px">${esc(a.act)}</div>
    <div style="margin:8px 0 2px">${meter("Energy", a.en)}${meter("Morale", a.mo)}${meter("Load", Math.min(100, load(a) / capOf(a) * 100), true)}</div>
    <div style="display:flex;flex-wrap:wrap;gap:3px;margin:6px 0">${Object.entries(a.sk || {}).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([k, v]) => `<i class="pill">${SKILL_LABEL[k]} ${Math.round(v * 100)}</i>`).join("")}</div>
    <div class="mu" style="font-size:12px;margin:6px 0"><i class="dot" style="background:${DC[a.dept] || "#999"}"></i>${esc(a.dept)} · Desk ${a.desk} · Done ${a.done}</div>
    ${a.cmds && a.cmds.length ? `<div style="display:flex;flex-wrap:wrap;gap:4px;margin:6px 0">${a.cmds.map((c, i) => `<button class="btn sm" onclick="runAgentCommand(${a.id},${i})">▶ ${esc(c.trigger)}</button>`).join("")}</div>` : ""}
    <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px">
      <button class="btn sm" onclick="locate(${a.id})" ${a.state === "off" ? "disabled" : ""}>Locate</button>
      <button class="btn sm" onclick="newTask(${a.id})">Assign</button>
      <button class="btn sm" onclick="editAgentModal(${a.id})">Edit / Cmds</button>
    </div>
  </div>`).join("");
  if ($("ah").textContent !== head) $("ah").textContent = head;
  if ($("ag")._h !== body) { $("ag")._h = body; $("ag").innerHTML = body; }   // only touch the DOM when something changed, so clicks never get lost
}

let taskViewMode = "list"; // "list" | "folder"
let activeFolderKey = "all";
let selectedFolderFile = null; // { taskId, fileKey }

function slugifyFile(s) {
  return String(s || "task").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 32) || "task";
}

function getTaskFiles(t) {
  const owner = A[t.owner !== undefined ? t.owner : t.as] || A[0] || { name: "Agent", role: "Staff", dept: "Executive" };
  const extMap = { svg: "svg", html: "html", markdown: "md", code: "txt", text: "txt" };
  const ext = extMap[t.fmt] || "md";
  const folderName = `#${t.id}_${slugifyFile(t.title)}`;
  const files = [];
  if (t.out) {
    files.push({
      key: "deliverable",
      name: `deliverable.${ext}`,
      icon: ext === "svg" ? "🖼" : ext === "html" ? "🌐" : ext === "md" ? "📝" : "📄",
      fmt: t.fmt || "markdown",
      author: owner.name,
      dept: owner.dept,
      path: `/${owner.dept}/${folderName}/deliverable.${ext}`,
      content: t.out
    });
  } else {
    const summaryText = `# ${t.title}\n\nStatus: ${ST[stg(t)]} (${Math.round(t.p)}%)\nPriority: ${t.pri}\nAssigned to: ${(A[t.as] || owner).name}\nDetails: ${t.det || "No additional details."}\n\nThe deliverable appears here once the work has been consolidated.`;
    files.push({
      key: "summary",
      name: `task_brief.md`,
      icon: "📋",
      fmt: "markdown",
      author: (A[t.as] || owner).name,
      dept: (A[t.as] || owner).dept,
      path: `/${(A[t.as] || owner).dept}/${folderName}/task_brief.md`,
      content: summaryText
    });
  }
  (t.subs || []).forEach((sub, idx) => {
    if (!sub.out) return;
    const sa = A[sub.who] || owner;
    files.push({
      key: "sub_" + idx,
      name: `subtask_${idx + 1}_${slugifyFile(sa.name)}.md`,
      icon: "📎",
      fmt: "markdown",
      author: sa.name,
      dept: sa.dept,
      path: `/${owner.dept}/${folderName}/subtask_${idx + 1}_${slugifyFile(sa.name)}.md`,
      content: `# Subtask: ${sub.title}\nAuthor: ${sa.name} (${sa.role})\n\n${sub.out}`
    });
  });
  if ((t.rev || []).length) {
    files.push({ key: "review", name: "review_notes.md", icon: "🔍", fmt: "markdown", author: (A[t.rv] || owner).name, dept: owner.dept, path: `/${owner.dept}/${folderName}/review_notes.md`, content: "# Review notes\n\n" + t.rev.map(r => `## Round ${r.round} — ${r.by}\n` + r.issues.map(i => "- " + i).join("\n")).join("\n\n") });
  }
  files.push({
    key: "log",
    name: "activity_log.txt",
    icon: "🧾",
    fmt: "text",
    author: "System",
    dept: owner.dept,
    path: `/${owner.dept}/${folderName}/activity_log.txt`,
    content: (t.h || []).map(x => `${x[2] ? stampOf(x[2]) : new Date(x[0]).toLocaleString()} · ${x[1]}`).join("\n")
  });
  return { folderName, dept: owner.dept, files };
}

function openTaskFolder(taskId) {
  taskViewMode = "folder";
  activeFolderKey = "all";
  const t = T.find(x => x.id === taskId);
  if (t) {
    const info = getTaskFiles(t);
    selectedFolderFile = { taskId: t.id, fileKey: info.files[0].key };
  }
  show("tasks");
}

function downloadFolderFile(taskId, fileKey) {
  const t = T.find(x => x.id === taskId);
  if (!t) return;
  const f = getTaskFiles(t).files.find(x => x.key === fileKey);
  if (!f) return;
  const blob = new Blob([f.content], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = f.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
  showToast(`Downloaded ${f.name}`);
}

function copyFolderFile(taskId, fileKey) {
  const t = T.find(x => x.id === taskId);
  if (!t) return;
  const f = getTaskFiles(t).files.find(x => x.key === fileKey);
  if (!f) return;
  navigator.clipboard?.writeText(f.content).then(() => showToast("Copied file content to clipboard")).catch(() => showToast("Copy failed"));
}

function rTasks() {
  const header = `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:12px">
    <h2 style="margin:0">Tasks & Deliverables</h2>
    <div style="display:flex;gap:6px">
      <button class="btn sm ${taskViewMode === "list" ? "p" : ""}" onclick="taskViewMode='list';rTasks()">📋 Task List (${T.length})</button>
      <button class="btn sm ${taskViewMode === "folder" ? "p" : ""}" onclick="taskViewMode='folder';rTasks()">📁 Deliverables Folder</button>
      <button class="btn p sm" onclick="newTask()">+ New task</button>
    </div>
  </div>`;

  if (taskViewMode === "list") {
    $("v_tasks").innerHTML = header + (T.length
      ? `<div class="tb">` + T.slice().reverse().map(t => {
          const s = stg(t);
          return `<div class="tr" onclick="openTask(${t.id})"><b>#${t.id}</b><span>${esc(t.title)}</span><i class="pill">${esc(phaseLabel(t))}</i><span>${t.pri}</span><span>${esc((A[t.as] || A[0]).name)}</span><span>${Math.round(t.p)}%</span></div>`;
        }).join("") + `</div>`
      : `<div class="c mu">No tasks yet. Click <b>+ New task</b> to assign work to your team.</div>`);
    return;
  }

  // Folder Explorer View
  const deptFolders = DEPTS.map(d => ({
    key: "dept:" + d,
    label: d,
    icon: "📁",
    count: T.filter(t => ((A[t.owner !== undefined ? t.owner : t.as] || A[0] || {}).dept) === d).length
  }));
  const topFolders = [
    { key: "all", label: "All Task Folders", icon: "🗂", count: T.length },
    { key: "done", label: "Completed", icon: "✅", count: T.filter(t => t.done).length },
    { key: "review", label: "Ready for Review", icon: "📥", count: T.filter(t => !t.done && stg(t) === 4).length }
  ];

  const filteredTasks = T.slice().reverse().filter(t => {
    if (activeFolderKey === "done") return t.done;
    if (activeFolderKey === "review") return !t.done && stg(t) === 4;
    if (activeFolderKey.startsWith("dept:")) {
      const d = activeFolderKey.slice(5);
      return ((A[t.owner !== undefined ? t.owner : t.as] || A[0] || {}).dept) === d;
    }
    return true;
  });

  // Auto-select first available file if none selected
  let activeFileObj = null;
  if (selectedFolderFile) {
    const st = T.find(x => x.id === selectedFolderFile.taskId);
    if (st) {
      const found = getTaskFiles(st).files.find(x => x.key === selectedFolderFile.fileKey);
      if (found) activeFileObj = { task: st, file: found };
    }
  }
  if (!activeFileObj && filteredTasks.length) {
    const info = getTaskFiles(filteredTasks[0]);
    selectedFolderFile = { taskId: filteredTasks[0].id, fileKey: info.files[0].key };
    activeFileObj = { task: filteredTasks[0], file: info.files[0] };
  }

  const renderPreview = () => {
    if (!activeFileObj) return `<div class="mu" style="padding:20px;text-align:center">Select a file from any task folder to preview its result.</div>`;
    const { task, file } = activeFileObj;
    let bodyHtml = "";
    if (file.fmt !== "html" && svgOf(file.content)) {
      bodyHtml = `<img alt="SVG Deliverable" style="width:100%;border-radius:10px;background:#fff;border:1px solid var(--ln)" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgOf(file.content))}">`;
    } else if (htmlOf(file.content)) {
      bodyHtml = `<iframe sandbox style="width:100%;height:380px;border:1px solid var(--ln);border-radius:10px;background:#fff" srcdoc="${esc(htmlOf(file.content))}"></iframe>`;
    } else {
      bodyHtml = `<pre style="margin:0;white-space:pre-wrap;font-family:ui-monospace,SFMono-Regular,monospace;font-size:12px;background:var(--bg);padding:12px;border-radius:10px;border:1px solid var(--ln);line-height:1.5">${esc(file.content)}</pre>`;
    }
    return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px">
      <div><b>${file.icon} ${esc(file.name)}</b> <i class="pill">${esc(file.author)}</i> <i class="pill">${esc(phaseLabel(task))}</i></div>
      <div style="display:flex;gap:5px">
        <button class="btn sm" onclick="copyFolderFile(${task.id},'${file.key}')">Copy</button>
        <button class="btn p sm" onclick="downloadFolderFile(${task.id},'${file.key}')">⬇ Download</button>
        <button class="btn sm" onclick="openTask(${task.id})">Task Details</button>
      </div>
    </div>
    <div class="f-path">${esc(file.path)}</div>
    ${bodyHtml}`;
  };

  $("v_tasks").innerHTML = header + `<div class="folder-shell">
    <div class="folder-pane">
      <div class="mu" style="font-size:11px;font-weight:700;margin-bottom:6px">WORKSPACE FOLDERS</div>
      ${topFolders.map(f => `<div class="f-item ${activeFolderKey === f.key ? "on" : ""}" onclick="activeFolderKey='${f.key}';rTasks()"><span>${f.icon} ${esc(f.label)}</span><span class="pill">${f.count}</span></div>`).join("")}
      <div class="mu" style="font-size:11px;font-weight:700;margin:10px 0 6px">DEPARTMENTS</div>
      ${deptFolders.map(f => `<div class="f-item ${activeFolderKey === f.key ? "on" : ""}" onclick="activeFolderKey='${esc(f.key)}';rTasks()"><span>${f.icon} ${esc(f.label)}</span><span class="pill">${f.count}</span></div>`).join("")}
    </div>
    <div class="folder-pane">
      <div class="mu" style="font-size:11px;font-weight:700;margin-bottom:6px">TASK FOLDERS & FILES</div>
      ${filteredTasks.length ? filteredTasks.map(t => {
        const info = getTaskFiles(t);
        return `<div class="f-task-grp">
          <div class="f-task-hdr">📂 ${esc(info.folderName)}</div>
          ${info.files.map(f => `<div class="f-file ${selectedFolderFile && selectedFolderFile.taskId === t.id && selectedFolderFile.fileKey === f.key ? "on" : ""}" onclick="selectedFolderFile={taskId:${t.id},fileKey:'${f.key}'};rTasks()"><span>${f.icon}</span><span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(f.name)}</span></div>`).join("")}
        </div>`;
      }).join("") : `<div class="mu" style="font-size:12px;padding:10px">No task folders here yet. Create a task to see its deliverables organized automatically.</div>`}
    </div>
    <div class="folder-pane">${renderPreview()}</div>
  </div>`;
}

function recText(m) {
  if (m.rec === "daily") return "Every working day " + hhmm(m.at);
  if (m.rec === "weekly") return "Every " + DOW[m.dow] + " " + hhmm(m.at);
  return "Manual";
}

function rMeet() {
  $("v_meetings").innerHTML = `<div style="display:flex;margin-bottom:12px"><h2 style="flex:1;margin:0">Meetings</h2><button class="btn p" onclick="schM()">Schedule meeting</button></div>`
    + `<div class="mu" style="margin-bottom:10px;font-size:12px">Recurring meetings start automatically on the office clock (now ${esc(clockStr())}). Stand-up minutes are generated from what people actually finished, are working on and are blocked by; a stand-up also clears blockers.</div>`
    + (MT.map((m, i) => {
      const n = m.dept === "All Company" ? A.filter(a => a.state !== "off").length : A.filter(a => a.dept === m.dept && a.state !== "off").length;
      const last = (m.minutes || []).slice(-1)[0];
      return `<div class="c" style="margin-bottom:8px"><div style="display:flex;align-items:center;gap:10px"><div style="flex:1"><b>${esc(m.title)}</b><div class="mu">${esc(recText(m))} · ${esc(m.dept)}${m.dept === "All Company" ? " (cinema auditorium)" : ""} · ${n} on shift · ${esc(m.st)}</div>${m.agenda ? `<div class="mu" style="font-size:12px">Agenda: ${esc(m.agenda)}</div>` : ""}</div>${m.st !== "In progress" ? `<button class="btn p" onclick="startMeet(${i})">Start now</button>` : ""}<button class="btn sm" onclick="delMeet(${i})" title="Delete meeting">✕</button></div>${last ? `<details style="margin-top:6px"><summary class="mu" style="cursor:pointer">Minutes · ${esc(stampOf(last.a))}</summary><div class="c" style="white-space:pre-wrap;font-size:12px;margin-top:6px">${esc(last.text)}</div></details>` : ""}</div>`;
    }).join("") || `<div class="c mu">No meetings yet.</div>`);
}

function delMeet(i) { MT.splice(i, 1); saveCurrentOrg(); rMeet(); }

function schM() {
  modal(`<h3>Schedule meeting</h3><label>Title</label><input id="sm_t" placeholder="e.g. Company Town Hall"><label>Department / Audience</label><select id="sm_d"><option value="All Company">All Company (50-Seat Cinema Auditorium)</option>${opts(DEPTS, d => `<option>${esc(d)}</option>`)}</select>
  <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px"><div><label>Repeat</label><select id="sm_r"><option value="manual">Manual (start when I say)</option><option value="daily">Every working day</option><option value="weekly">Weekly</option></select></div><div><label>Time</label><input id="sm_h" type="time" value="11:00"></div><div><label>Day (weekly)</label><select id="sm_w">${[1, 2, 3, 4, 5].map(d => `<option value="${d}">${DOW[d]}</option>`).join("")}</select></div></div>
  <label>Agenda (optional)</label><input id="sm_a" placeholder="e.g. Review open tasks and blockers">
  <div class="row"><button class="btn" onclick="closeM()">Cancel</button><button class="btn p" id="sm_ok">Schedule</button></div>`);
  $("sm_ok").onclick = () => {
    const t = $("sm_t").value.trim();
    if (!t) { $("sm_t").focus(); return; }
    const [hh, mm] = ($("sm_h").value || "11:00").split(":").map(Number), rec = $("sm_r").value, d = $("sm_d").value;
    MT.push({ title: t, dept: d, rec, at: hh * 60 + mm, dow: +$("sm_w").value, dur: d === "All Company" ? 40 : 20, agenda: $("sm_a").value.trim(), st: "Upcoming" });
    saveCurrentOrg();
    closeM();
    rMeet();
  };
}

function startMeet(i) {
  const m = MT[i];
  if (!m) return;
  if (!startMeeting(m, true)) showToast("Nobody is on shift for this meeting right now");
  rMeet();
}

function sparkline(vals, w, h, col) {
  if (vals.length < 2) return `<div class="mu" style="font-size:12px">Collecting data… (samples are taken each working hour)</div>`;
  const mx = Math.max(100, ...vals), step = w / (vals.length - 1);
  const pts = vals.map((v, i) => (i * step).toFixed(1) + "," + (h - v / mx * h).toFixed(1)).join(" ");
  return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;height:${h}px" preserveAspectRatio="none"><polyline fill="none" stroke="${col}" stroke-width="2" points="${pts}"/></svg>`;
}

function rRep() {
  const sim = T.filter(t => !t.real && t.rd !== undefined);
  const dn = T.filter(t => t.done);
  const cyc = sim.filter(t => t.el > 0);
  const avgEl = cyc.length ? cyc.reduce((s, t) => s + t.el, 0) / cyc.length : 0;
  const ot = sim.filter(t => t.ontime !== undefined);
  const first = sim.filter(t => t.phase === "done" || t.done);
  const w = A.filter(a => a.state === "working").length, on = A.filter(a => a.state !== "off").length;
  const blocks = T.reduce((s, t) => s + t.h.filter(h => /is blocked on/.test(h[1])).length, 0);
  const rework = T.reduce((s, t) => s + (t.loops || 0), 0);
  const bd = {};
  T.forEach(t => {
    const d = (A[t.owner !== undefined ? t.owner : t.as] || A[0]).dept;
    bd[d] = bd[d] || [0, 0];
    bd[d][t.done ? 0 : 1]++;
  });
  const avg = k => on ? Math.round(A.filter(a => a.state !== "off").reduce((s, a) => s + a[k], 0) / on) : 0;
  const k = (l, v, sub) => `<div class="c"><div class="mu" style="font-size:12px">${l}</div><b style="font-size:22px">${v}</b>${sub ? `<div class="mu" style="font-size:11px">${sub}</div>` : ""}</div>`;
  const ranked = A.filter(a => !isMgr(a) || load(a)).slice().sort((x, y) => load(y) / capOf(y) - load(x) / capOf(x)).slice(0, 8);
  $("v_reports").innerHTML = `<h2>Reports · ${esc(activeOrg().name)}</h2><div class="g">
    ${k("Tasks completed", dn.length)}
    ${k("Waiting for your acceptance", T.filter(awaiting).length)}
    ${k("In flight", T.filter(t => !t.done && !awaiting(t)).length)}
    ${k("Average cycle time", cyc.length ? durStr(avgEl) : "—", "business time until ready")}
    ${k("Delivered within SLA", ot.length ? Math.round(ot.filter(t => t.ontime).length / ot.length * 100) + "%" : "—", ot.length + " task(s) measured")}
    ${k("First-pass review rate", first.length ? Math.round(first.filter(t => !t.loops).length / first.length * 100) + "%" : "—", rework + " rework round(s) total")}
    ${k("Blockers hit", blocks)}
    ${k("Utilization now", on ? Math.round(w / on * 100) + "%" : "Off shift", on + " on shift")}
    ${k("Team energy / morale", on ? avg("en") + " / " + avg("mo") : "—", "0–100")}
  </div>
  <h3 style="margin-top:18px">Utilization through the working day</h3><div class="c">${sparkline(UT.map(u => u.u), 600, 70, "#4f46e5")}</div>
  <h3 style="margin-top:18px">Workload (open items vs capacity)</h3><div class="c">${ranked.map(a => `<div style="display:grid;grid-template-columns:110px 1fr 40px;gap:8px;align-items:center;margin:4px 0;font-size:12px"><span>${esc(a.name)}</span><div class="bar"><b style="width:${Math.min(100, load(a) / capOf(a) * 100)}%;background:${load(a) > capOf(a) ? "#ef4444" : DC[a.dept]}"></b></div><span class="mu">${load(a)}/${capOf(a)}</span></div>`).join("") || `<span class="mu">No assigned work.</span>`}</div>
  <h3 style="margin-top:18px">Throughput by department</h3><div class="c">${Object.keys(bd).map(d => `<div style="margin:6px 0"><div style="font-size:12px">${esc(d)} · ${bd[d][0]} done, ${bd[d][1]} open</div><div class="bar"><b style="width:${Math.min(100, (bd[d][0] + bd[d][1]) * 25)}%;background:${DC[d]}"></b></div></div>`).join("") || `<span class="mu">No work yet.</span>`}</div>
  <h3 style="margin-top:18px">Top performers</h3><div class="c">${A.filter(a => a.done).sort((a, b) => b.done - a.done).slice(0, 5).map(a => `<div>${esc(a.name)} <span class="mu">· ${a.done} completed</span></div>`).join("") || `<span class="mu">Accept a finished task to see results.</span>`}</div>`;
}

const ptest = {};
function provCard(id) {
  const pv = PROVIDERS[id], c = PCFG[id];
  return `<div class="c" style="margin-bottom:10px"><div style="display:flex;align-items:center;gap:8px"><i class="dot" style="background:${pv.color}"></i><b>${esc(pv.label)}</b><i class="pill" style="margin-left:auto">${provReady(id) ? "Configured" : "Not configured"}</i></div><div class="mu" style="font-size:12px;margin:4px 0">${esc(pv.help)}</div>`
    + pv.fields.map(f => `<label style="display:block;margin-top:6px;font-weight:600;font-size:12px">${esc(f.label)}</label><input id="pv_${id}_${f.id}" type="${f.type || "text"}" value="${esc(c[f.id])}" placeholder="${esc(f.ph || "")}" autocomplete="off">${f.presets ? `<div style="display:flex;gap:6px;margin-top:4px;flex-wrap:wrap">${f.presets.map(p => `<button type="button" class="btn sm" onclick="$('pv_${id}_${f.id}').value='${esc(p)}'">${esc(p.replace(/^https?:\/\//, "").slice(0, 34))}</button>`).join("")}</div>` : ""}`).join("")
    + `<div class="row" style="justify-content:flex-start"><button class="btn p" onclick="provSave('${id}')">Save</button><button class="btn" id="pt_${id}" onclick="provTest('${id}')">Test</button><button class="btn" onclick="provClear('${id}')">Clear</button></div>${ptest[id] ? `<div class="status-box ${ptest[id].ok ? "status-ok" : "status-err"}">${esc(ptest[id].msg)}</div>` : ""}</div>`;
}
function provRead(id) { const o = {}; PROVIDERS[id].fields.forEach(f => { o[f.id] = ($("pv_" + id + "_" + f.id).value || "").trim() || (f.id === "apiKey" || f.id === "token" ? "" : f.def); }); return o; }
function provSave(id) {
  Object.assign(PCFG[id], provRead(id)); savePCfg(id);
  if (id === "openai") localStorage.setItem("ao_openai_on", "1");
  ptest[id] = { ok: true, msg: "Settings saved." };
  if (ENG === "sim" && provReady(id)) setEngine(id, true);
  rPrefs();
}
async function provTest(id) {
  const o = provRead(id), btn = $("pt_" + id);
  btn.disabled = true; btn.textContent = "Testing...";
  const t0 = performance.now();
  try {
    const reply = await askProvider(id, "Reply with exactly: OK", false, o);
    Object.assign(PCFG[id], o); savePCfg(id);
    if (id === "openai") localStorage.setItem("ao_openai_on", "1");
    if (ENG === "sim") setEngine(id, true);
    ptest[id] = { ok: true, msg: "Connected in " + Math.round(performance.now() - t0) + "ms: \"" + String(reply).trim().slice(0, 80) + "\"" };
  } catch (e) { ptest[id] = { ok: false, msg: "Connection failed: " + ((e && e.message) || "Network / CORS error") }; }
  rPrefs();
}
function provClear(id) {
  PROVIDERS[id].fields.forEach(f => { if (f.id === "apiKey" || f.id === "token") PCFG[id][f.id] = ""; });
  if (id === "openai") localStorage.removeItem("ao_openai_on");
  savePCfg(id); delete ptest[id];
  if (ENG === id) setEngine(availableEngines()[0] || "sim", true);
  rPrefs();
}
function setReal(k, v) { REAL[k] = v; saveReal(); rPrefs(); }

function rPrefs() {
  const chk = (k, l, d) => `<label style="display:flex;gap:8px;align-items:flex-start;margin:6px 0;font-size:13px;cursor:pointer"><input type="checkbox" style="width:auto;margin-top:3px" ${REAL[k] ? "checked" : ""} onchange="setReal('${k}',this.checked)"><span><b>${l}</b><br><span class="mu" style="font-size:12px">${d}</span></span></label>`;
  $("v_prefs").innerHTML = `<h2>Settings · Office & AI integration</h2>
<div class="c" style="max-width:560px;margin-bottom:14px">
  <h3>Custom Sky & Seasons</h3>
  <p class="mu">Switch outdoor sky atmospheres, custom horizon gradients, and live seasonal weather.</p>
  <label style="display:block;font-weight:600;font-size:12px;margin-bottom:4px">Sky Preset</label>
  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
    ${Object.entries(SKY_PRESETS).map(([k, p]) => `<button class="btn sm ${currentSky === k ? "p" : ""}" onclick="applySky('${k}');rPrefs()">${esc(p.name)}</button>`).join("")}
    <button class="btn sm ${currentSky === "custom" ? "p" : ""}" onclick="applySky('custom');rPrefs()">Custom Gradient</button>
  </div>
  <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:10px">
    <span class="mu" style="font-size:12px">Custom Sky Colors:</span>
    <label style="font-size:12px">Top <input type="color" value="${customSkyTop}" style="width:42px;height:26px;padding:1px;vertical-align:middle" oninput="customSkyTop=this.value;localStorage.setItem('ao_sky_top',this.value);applySky('custom')"></label>
    <label style="font-size:12px">Horizon <input type="color" value="${customSkyBot}" style="width:42px;height:26px;padding:1px;vertical-align:middle" oninput="customSkyBot=this.value;localStorage.setItem('ao_sky_bot',this.value);applySky('custom')"></label>
  </div>
  <label style="display:block;font-weight:600;font-size:12px;margin-bottom:4px">Season & Weather</label>
  <div style="display:flex;gap:6px;flex-wrap:wrap">
    ${[["summer", "☀ Summer"], ["monsoon", "🌧 Monsoon"], ["winter", "❄ Winter"], ["autumn", "🍂 Autumn"]].map(([k, l]) => `<button class="btn sm ${currentSeason === k ? "p" : ""}" onclick="setSeason('${k}')">${l}</button>`).join("")}
  </div>
</div>
<div class="c" style="max-width:560px;margin-bottom:14px">
  <h3>Employee Appearance & Roof</h3>
  <p class="mu">Customize employee goggle eyes globally or toggle the office roof architecture.</p>
  <div style="display:flex;gap:8px;flex-wrap:wrap">
    <button class="btn ${EYE_MODE === "2" ? "p" : ""}" onclick="setEyeMode('2')">All 2 Eyes</button>
    <button class="btn ${EYE_MODE === "1" ? "p" : ""}" onclick="setEyeMode('1')">All 1 Eye</button>
    <button class="btn ${EYE_MODE === "mixed" ? "p" : ""}" onclick="setEyeMode('mixed')">Mixed (1 & 2 Eyes)</button>
    <button class="btn ${roofClosed ? "p" : ""}" onclick="toggleRoof();rPrefs()">${roofClosed ? "Roof: Closed" : "Roof: Open"}</button>
  </div>
</div>

<div class="c" style="max-width:560px;margin-bottom:14px">
  <h3>Realism</h3>
  <p class="mu">Controls for the simulation engine (live AI engines ignore most of these).</p>
  ${chk("skipOff", "Fast-forward nights & weekends", "When everyone is off shift the clock jumps ahead automatically.")}
  ${chk("overtime", "Overtime on Critical tasks", "Owners of Critical work stay late or come in on weekends.")}
  ${chk("blockers", "Random blockers", "Work can stall on clarifications, access issues or dependencies until someone helps (or a stand-up clears it).")}
  ${chk("rework", "Review & rework loop", "Reviewers can send work back. Quality depends on skill fit, energy and morale. Also enables the AI review step on live engines.")}
</div>
<div class="c" style="max-width:560px">
  <h3>AI Engine</h3>
  <p class="mu">Pick the engine that plans delegation, runs helper subtasks, drafts deliverables and reviews them. The simulation engine needs no key.</p>
  <div style="display:flex;gap:8px;flex-wrap:wrap">
    ${["claude", "anthropic", "copilot", "gemini", "openai"].map(id => `<button class="btn ${ENG === id ? "p" : ""}" onclick="setEngine('${id}')" ${provReady(id) ? "" : "disabled"}>${esc(PROVIDERS[id].short)}</button>`).join("")}
    <button class="btn ${ENG === "sim" ? "p" : ""}" onclick="setEngine('sim')">Simulation engine</button>
  </div>
  <p class="mu" style="margin-top:10px">${SAMPLE ? "Claude host bridge detected." : "Claude host bridge not detected."} Keys are stored only in this browser (<code>localStorage</code>).</p>
  <hr style="border:0;border-top:1px solid var(--ln);margin:14px 0">
  ${["anthropic", "gemini", "copilot", "openai"].map(provCard).join("")}
  <p><button class="btn" onclick="$('th').click()">Toggle dark mode</button></p>
</div>`;
}

function setEngine(k, quiet) {
  if (k !== "sim" && !provReady(k)) return;
  ENG = k;
  try { localStorage.setItem("ao_engine", k); } catch (_) {}
  eng();
  if (!quiet && cur === "prefs") rPrefs();
}

function eng() {
  const e = $("eng");
  e.style.cursor = "pointer";
  const pv = PROVIDERS[ENG];
  e.innerHTML = `<i class="dot" style="background:${pv ? pv.color : "#16a34a"}"></i>Running · ${pv ? pv.short : "Simulation engine"}`;
}

$("eng").onclick = () => {
  const order = ["sim"].concat(availableEngines());
  setEngine(order[(order.indexOf(ENG) + 1) % order.length] || "sim");
};
