/* ---------- Clock widget, activity feed, small shared UI helpers ---------- */
function meter(label, v, invert) {
  v = Math.round(clamp(v, 0, 100));
  const good = invert ? v < 70 : v > 55, mid = invert ? v < 95 : v > 30;
  const col = good ? "#16a34a" : mid ? "#f59e0b" : "#ef4444";
  return `<div class="mt"><span>${label}</span><div class="bar"><b style="width:${v}%;background:${col}"></b></div><i>${v}</i></div>`;
}

/* ----- clock ----- */
function buildClock() {
  $("clk_sp").innerHTML = SPEEDS.map(s => `<button class="btn sm" data-sp="${s}" title="${s ? s + " simulated min per second" : "Pause"}">${s ? s + "×" : "⏸"}</button>`).join("");
  $("clk_sp").onclick = e => {
    const b = e.target.closest("button");
    if (!b) return;
    CLK.speed = +b.dataset.sp;
    _clkSig = "";
    updateClockUI();
  };
}
let _clkSig = "";
function updateClockUI() {
  const wd = isWorkDay(), m = dayMin();
  const state = CLK.speed === 0 ? "Paused" : CLK.skipping ? "Fast-forwarding" : !wd ? "Weekend" : m < 540 ? "Before hours" : m < 1080 ? "Working hours" : "After hours";
  const sig = clockStr() + state + CLK.speed;
  if (sig === _clkSig) return;
  _clkSig = sig;
  $("clk_t").textContent = clockStr();
  $("clk_d").textContent = dateStr() + " · " + state;
  $("clk_sp").querySelectorAll("button").forEach(b => b.classList.toggle("p", +b.dataset.sp === CLK.speed));
  $("clk").classList.toggle("skip", !!CLK.skipping);
}

/* ----- activity feed ----- */
let feedFilter = "all", feedDirty = true;
const FEED_ICON = { task: "☑", meet: "◷", people: "☺", sys: "●" };
function onFeed() {
  feedDirty = true;
  const tk = $("ticker");
  if (!tk) return;
  tk.innerHTML = FEED.slice(-4).reverse().map(f => `<div><b>${esc(stampOf(f.a).slice(4))}</b> ${esc(f.t)}</div>`).join("");
}
function rFeed() {
  const v = $("v_activity");
  if (!$("fd_list")) {
    v.innerHTML = `<div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap;align-items:center"><h2 style="margin:0;flex:1">Activity</h2><div id="fd_f" style="display:flex;gap:5px"></div></div><div class="c" id="fd_list" style="padding:4px 0"></div>`;
    $("fd_f").onclick = e => { const b = e.target.closest("button"); if (b) { feedFilter = b.dataset.k; feedDirty = true; rFeed(); } };
  }
  $("fd_f").innerHTML = [["all", "All"], ["task", "Tasks"], ["meet", "Meetings"], ["people", "People"]].map(([k, l]) => `<button class="btn sm ${feedFilter === k ? "p" : ""}" data-k="${k}">${l}</button>`).join("");
  if (!feedDirty) return;
  feedDirty = false;
  const L = FEED.filter(f => feedFilter === "all" || f.k === feedFilter || (feedFilter === "task" && f.id)).slice().reverse().slice(0, 120);
  $("fd_list").innerHTML = L.length ? L.map(f => {
    const a = A[f.w];
    return `<div class="fi" ${f.id ? `onclick="openTask(${f.id})" style="cursor:pointer"` : ""}><span class="fk">${FEED_ICON[f.k] || "●"}</span><span class="ft">${esc(stampOf(f.a))}</span><span class="fx">${a ? `<i class="dot" style="background:${DC[a.dept] || "#999"}"></i>` : ""}${esc(f.t)}</span></div>`;
  }).join("") : `<div class="mu" style="padding:14px">Nothing has happened yet. Create a task or wait for the morning stand-up.</div>`;
}
