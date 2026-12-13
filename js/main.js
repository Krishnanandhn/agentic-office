/* ---------- Top Search, /Command Bar & Application Boot ---------- */
$("th").onclick = () => {
  document.documentElement.dataset.theme = dark() ? "light" : "dark";
  sky();
};

$("q").onkeydown = e => {
  if (e.key !== "Enter") return;
  const val = $("q").value.trim();
  if (!val) return;
  if (val.startsWith("/")) {
    const low = val.toLowerCase();
    if (low === "/create-agent" || low.startsWith("/create-agent ")) {
      $("q").value = "";
      addM();
      return;
    }
    const sm = /^\/speed\s+(\d+)$/.exec(low);
    if (sm) {
      const sp = SPEEDS.reduce((b, x) => Math.abs(x - +sm[1]) < Math.abs(b - +sm[1]) ? x : b, 3);
      CLK.speed = sp; _clkSig = ""; updateClockUI(); $("q").value = ""; showToast("Clock speed " + (sp ? sp + "×" : "paused"));
      return;
    }
    const su = /^\/standup(?:\s+(.+))?$/.exec(low);
    if (su) {
      const want = (su[1] || "").trim();
      const m = MT.find(x => /stand-?up/i.test(x.title) && (!want || x.dept.toLowerCase().includes(want) || x.title.toLowerCase().includes(want)));
      $("q").value = "";
      if (m) startMeet(MT.indexOf(m)); else showToast("No stand-up found" + (want ? " for “" + want + "”" : ""));
      return;
    }
    for (const a of A) {
      const idx = (a.cmds || []).findIndex(c => c.trigger.toLowerCase() === low || c.trigger.toLowerCase().startsWith(low));
      if (idx >= 0) {
        runAgentCommand(a.id, idx);
        $("q").value = "";
        return;
      }
    }
    showToast(`No agent command matching "${val}"`);
    return;
  }
  const a = A.find(a => a.name.toLowerCase().includes(val.toLowerCase()));
  if (a) locate(a.id);
};

/* ---------- Periodic UI Sync & Boot ---------- */
const typing = () => { const e = document.activeElement; return !!(e && /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) && e.closest && e.closest("#mb")); };
setInterval(() => {
  stat();
  if (cur === "tasks") rTasks();
  if (cur === "agents" && document.activeElement.id !== "aq") rAgents();
  if (cur === "reports") rRep();
  if (cur === "activity") rFeed();
  if (cur === "meetings" && !typing() && md.style.display !== "flex") rMeet();
  if (openT && md.style.display === "flex" && !typing()) rTask();
}, 700);
setInterval(saveCurrentOrg, 8000);
addEventListener("beforeunload", saveCurrentOrg);
document.addEventListener("visibilitychange", () => { if (document.hidden) saveCurrentOrg(); });

if (window.claude && claude.use) {
  claude.use("sample").then(x => {
    if (x) { SAMPLE = x; if (!localStorage.getItem("ao_engine")) setEngine("claude", true); else eng(); }
  }).catch(() => {});
}
{
  const saved = localStorage.getItem("ao_engine");
  ENG = saved && (saved === "sim" || provReady(saved)) ? saved : (availableEngines()[0] || "sim");
}

buildClock();
eng();
initOrgs();
updateClockUI();
onFeed();
applyRoof();
if (typeof applyAuditoriumLights === "function") applyAuditoriumLights();
applySky();
setSeason(currentSeason, true);
show("office");

window.onload = function () {
  resize();
  stat();
  last = performance.now();
  requestAnimationFrame(loop);
};
