/* ---------- Agents, 2-Eyes / 1-Eye System & Custom Commands ---------- */
let EYE_MODE = localStorage.getItem("ao_eye_mode") || "2";

const A = [];

function mk(a) {
  const g = createHumanoid({
    name: a.name,
    role: a.role,
    skinCss: a.skinCss,
    acc: a.acc,
    glasses: a.eyes === 1
  });
  g.traverse(o => o.userData.id = a.id);
  g.position.set(a.x, 0, a.z);
  g.rotation.y = Math.PI;
  scene.add(g);
  return g;
}

function rebuildAgentMesh(a) {
  const old = a.m;
  const pos = old ? old.position.clone() : new THREE.Vector3(a.x, 0, a.z);
  const rotY = old ? old.rotation.y : Math.PI;
  const scaleY = old ? old.scale.y : 1;
  if (old) scene.remove(old);
  a.m = mk(a);
  a.m.position.copy(pos);
  a.m.rotation.y = rotY;
  a.m.scale.y = scaleY;
  a.m.visible = a.state !== "off";
}

function defaultEyesForIndex(idx) {
  if (EYE_MODE === "1") return 1;
  if (EYE_MODE === "mixed") return idx % 2 === 0 ? 2 : 1;
  return 2;
}

function setEyeMode(mode) {
  EYE_MODE = mode;
  localStorage.setItem("ao_eye_mode", mode);
  A.forEach((a, i) => {
    a.eyes = mode === "1" ? 1 : mode === "2" ? 2 : (i % 2 === 0 ? 2 : 1);
    rebuildAgentMesh(a);
  });
  saveCurrentOrg();
  if (sel) pf();
  if (cur === "prefs") rPrefs();
}

function toggleAgentEyes(id) {
  const a = A[id];
  if (!a) return;
  a.eyes = a.eyes === 2 ? 1 : 2;
  rebuildAgentMesh(a);
  saveCurrentOrg();
  if (sel && sel.id === id) pf();
}

function addAgent(o) {
  const ceo = o.mgr < 0 && !A.some(x => x.desk === "CEO Desk");
  const s = ceo ? { ax: 22, az: -14.08, code: "CEO Desk", u: 1 } : (seats.find(s => !s.u && s.d === o.dept) || seats.find(s => !s.u));
  if (!s) return null;
  s.u = 1;
  const idx = A.length;
  const eyes = o.eyes !== undefined ? Number(o.eyes) : defaultEyesForIndex(idx);
  const skinCss = typeof normalizeHumanSkin === "function" ? normalizeHumanSkin(o.skin || pk(SK), nameHash(o.name)) : (o.skin || pk(SK));
  const skinHex = typeof o.skinHex === "number" ? o.skinHex : M(skinCss).color.getHex();
  const accHex = typeof o.acc === "number" ? o.acc : pk(ACC);
  const a = {
    id: idx, name: o.name, role: o.role, dept: o.dept, mgr: o.mgr, eyes,
    skin: skinHex, acc: accHex, skinCss: skinCss.startsWith("#") ? skinCss : "#" + skinHex.toString(16).padStart(6, "0"),
    persona: o.persona || "",
    instructionsMd: o.instructionsMd || "",
    instructionsFileName: o.instructionsFileName || "",
    cmds: Array.isArray(o.cmds) ? o.cmds.map(c => ({ trigger: String(c.trigger || ""), type: c.type || "task", value: String(c.value || "") })) : [],
    desk: s.code, x: s.ax, z: s.az, hx: s.ax, hz: s.az,
    sk: o.sk, lvl: o.lvl, en: o.en, mo: o.mo, log: Array.isArray(o.log) ? o.log : undefined,
    path: [], state: "available", act: "Available for work", idle: rnd(4, 24), t: 0, done: o.done || 0, busy: false, dest: null, slot: null, lock: false
  };
  initProfile(a);
  a.m = mk(a);
  const el = document.createElement("div");
  $("lbs").appendChild(el);
  a.lb = el;
  A.push(a);
  return a;
}

const goto = (a, x, z, dest, act) => {
  const path = findPath(a.x, a.z, x, z);
  if (!path.length && Math.hypot(x - a.x, z - a.z) > 0.6) {
    releaseSlot(a);
    return;
  }
  a.path = path;
  a.dest = dest;
  a.state = "walking";
  a.act = act || "Walking";
};
const home = a => {
  releaseSlot(a);
  goto(a, a.hx, a.hz, { st: "home", f: Math.PI }, "Returning to desk");
};

function runAgentCommand(agentId, cmdIdx) {
  const a = A[agentId];
  if (!a || !a.cmds[cmdIdx]) return;
  const c = a.cmds[cmdIdx];
  if (c.type === "task") {
    const title = c.value.trim() || c.trigger;
    const det = a.persona ? `Agent persona: ${a.persona}\nTriggered via ${c.trigger}` : `Triggered via ${c.trigger}`;
    mkTask(title, "High", a.id, det);
    showToast(`${a.name} started task: ${title}`);
    if (cur === "tasks") rTasks();
  } else if (c.type === "move") {
    const target = c.value || "lounge";
    if (target === "desk") {
      home(a);
      showToast(`${a.name} returning to desk`);
    } else {
      const slot = claimSlot(a, target);
      if (!slot) { showToast(`No free space in ${target} right now`); return; }
      const rm = ROOM_SLOTS[target] || { n: target, st: "social", act: c.trigger };
      sendTo(a, slot, { st: rm.st || "meeting", act: `${c.trigger} (${rm.n})`, dur: 25, f: slot.f }, "Heading to " + rm.n);
      showToast(`${a.name} moving to ${rm.n}`);
    }
  } else {
    a.act = c.value.trim() || c.trigger;
    a.state = "working";
    a.t = 25;
    showToast(`${a.name}: ${a.act}`);
  }
  stat();
}
