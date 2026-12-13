/* ---------- Player Avatar & Walkable 1st/3rd Person Camera ---------- */
let camMode = "orbit"; // "orbit" | "3p" | "1p"
const player = {
  x: 0, z: 23, yaw: Math.PI, pitch: 0,
  speed: 6.2, sprint: 10.2, radius: 0.44,
  walkPhase: 0, camDist: 5.2, mesh: null
};

function buildPlayerMesh() {
  const g = createHumanoid({
    name: "Founder",
    female: false,
    skinCss: "#e3b08b",
    acc: 0x1e293b,
    pants: 0x171d29,
    hairColor: 0x1b1614,
    tieColor: 0x4f46e5,
    groundRing: true
  });
  g.position.set(player.x, 0, player.z);
  g.rotation.y = player.yaw;
  g.visible = false;
  scene.add(g);
  player.mesh = g;
}
buildPlayerMesh();

const playerLb = document.createElement("div");
playerLb.innerHTML = `<u style="background:#4f46e5;color:#fff;font-weight:700">You</u>`;
$("lbs").appendChild(playerLb);

function setCamMode(mode) {
  camMode = mode;
  follow = false;
  if (mode === "orbit" && typeof seatedIndex !== "undefined" && seatedIndex !== null) standUpFromTheater();
  if (typeof updateCinemaHud === "function") updateCinemaHud();
  ["orbit", "3p", "1p"].forEach(m => {
    const b = $("cm_" + m);
    if (b) b.classList.toggle("p", m === mode);
  });
  const walking = mode !== "orbit";
  $("whint").style.display = walking ? "block" : "none";
  $("pad_btn").style.display = walking ? "inline-block" : "none";
  $("zb").style.display = mode === "orbit" ? "flex" : "none";
  if (!walking) $("dpad").classList.remove("on");
  player.mesh.visible = (mode === "3p");
  camera.fov = mode === "1p" ? 68 : mode === "3p" ? 54 : 45;
  camera.updateProjectionMatrix();
  showToast(mode === "1p" ? "1st Person Walk View" : mode === "3p" ? "3rd Person Walk View" : "Orbit Overview");
}

function togglePad() {
  $("dpad").classList.toggle("on");
}

const keys = {};
function isTyping() {
  const el = document.activeElement;
  return el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
}

addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.key === "k") { e.preventDefault(); $("q").focus(); return; }
  if (isTyping() || md.style.display === "flex") return;
  const k = e.key.toLowerCase();
  if (k === "v") { setCamMode(camMode === "orbit" ? "3p" : camMode === "3p" ? "1p" : "orbit"); return; }
  if (k === "r") { toggleRoof(); return; }
  keys[k] = true;
});
addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; });
addEventListener("blur", () => { Object.keys(keys).forEach(k => keys[k] = false); });

$("dpad").querySelectorAll("button").forEach(btn => {
  const k = btn.dataset.k;
  const dn = e => { e.preventDefault(); keys[k] = true; };
  const up = e => { e.preventDefault(); keys[k] = false; };
  btn.addEventListener("pointerdown", dn);
  btn.addEventListener("pointerup", up);
  btn.addEventListener("pointerleave", up);
  btn.addEventListener("pointercancel", up);
});

function hitsAgent(x, z, rad) {
  const minD = rad + 0.44;
  for (let i = 0; i < A.length; i++) {
    if (Math.hypot(x - A[i].x, z - A[i].z) < minD) return true;
  }
  return false;
}

function updatePlayer(dt) {
  if (camMode === "orbit") return;
  const turnSpd = 2.1;
  if (keys["q"]) player.yaw += turnSpd * dt;
  if (keys["e"]) player.yaw -= turnSpd * dt;

  let fwd = 0, strafe = 0;
  if (keys["w"] || keys["arrowup"]) fwd += 1;
  if (keys["s"] || keys["arrowdown"]) fwd -= 1;
  if (keys["d"] || keys["arrowright"]) strafe += 1;
  if (keys["a"] || keys["arrowleft"]) strafe -= 1;

  if (fwd || strafe) {
    if (typeof seatedIndex !== "undefined" && seatedIndex !== null) standUpFromTheater();
    const len = Math.hypot(fwd, strafe);
    fwd /= len; strafe /= len;
    const spd = (keys["shift"] ? player.sprint : player.speed) * dt;
    const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw);
    const rx = -Math.cos(player.yaw), rz = Math.sin(player.yaw);
    const vx = (fx * fwd + rx * strafe) * spd;
    const vz = (fz * fwd + rz * strafe) * spd;

    const nx = player.x + vx;
    if (!hitsObstacle(nx, player.z, player.radius) && !hitsAgent(nx, player.z, player.radius)) player.x = nx;
    const nz = player.z + vz;
    if (!hitsObstacle(player.x, nz, player.radius) && !hitsAgent(player.x, nz, player.radius)) player.z = nz;
    resolveObstacles(player, player.radius);

    player.walkPhase += dt * (keys["shift"] ? 14 : 9.5);
    if (camMode === "3p") {
      const moveAngle = Math.atan2(vx, vz);
      let diff = moveAngle - player.mesh.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.mesh.rotation.y += diff * Math.min(1, dt * 12);
    }
  } else if (camMode === "3p") {
    let diff = player.yaw - player.mesh.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    player.mesh.rotation.y += diff * Math.min(1, dt * 8);
  }
  player.mesh.position.set(player.x, 0, player.z);
  if (typeof animateHumanoid === "function") {
    const tSec = performance.now() * 0.001;
    animateHumanoid(player.mesh, (fwd || strafe) ? "walk" : "idle", player.walkPhase, tSec, false);
  }
}
