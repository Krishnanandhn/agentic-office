/* ---------- Exterior Ground & Main Office + Cinema Annex Slabs ---------- */
const ground = bx(240, 0.06, 240, new THREE.MeshStandardMaterial({ map: texGrass, roughness: 0.95 }), 10, -0.14, 7, 0, false);
ground.receiveShadow = true;

// Main Office Slab (X: -33..33, Z: -21..35)
const slab = bx(66, 0.12, 56, new THREE.MeshStandardMaterial({ map: texFloor, roughness: 0.75, metalness: 0.04 }), 0, -0.06, 7, 0, false);
slab.receiveShadow = true;
bx(67.2, 0.14, 57.2, 0x9aa3b2, 0, -0.13, 7, 0, false).receiveShadow = true;

/* ---------- Perimeter Walls Around the Main Office (X: -33..33, Z: -21..35, Height: 5.8m) ---------- */
const WALL_H = 5.8, DADO_H = 1.15, TOP_H = 0.32, GLASS_H = WALL_H - DADO_H - TOP_H;

function buildPerimeterSegment(x1, z1, x2, z2) {
  const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
  if (len < 0.2) return;
  const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2, horiz = Math.abs(dx) > Math.abs(dz);
  const t = 0.34, gt = 0.09;
  const w = horiz ? len : t, d = horiz ? t : len;
  const gw = horiz ? len : gt, gd = horiz ? gt : len;
  bx(horiz ? len : t + 0.05, 0.14, horiz ? t + 0.05 : len, matSkirt, cx, 0.07, cz);
  bx(w, DADO_H - 0.14, d, matWallLower, cx, 0.14 + (DADO_H - 0.14) / 2, cz);
  bx(horiz ? len : t + 0.08, 0.07, horiz ? t + 0.08 : len, matFrame, cx, DADO_H + 0.035, cz);
  bx(gw, GLASS_H, gd, matGlass(0x8ec5ed, 0.24), cx, DADO_H + 0.04 + GLASS_H / 2, cz, 0, false);
  // Mid-height architectural mullion bar for tall glass curtain wall
  bx(horiz ? len : t + 0.04, 0.08, horiz ? t + 0.04 : len, matFrame, cx, 3.25, cz);
  bx(horiz ? len : t + 0.06, TOP_H, horiz ? t + 0.06 : len, matDark, cx, WALL_H - TOP_H / 2, cz);
  const bays = Math.max(1, Math.round(len / 3.4));
  for (let i = 0; i <= bays; i++) {
    const f = i / bays, mx = x1 + dx * f, mz = z1 + dz * f;
    bx(0.11, GLASS_H + 0.06, 0.11, matFrame, mx, DADO_H + GLASS_H / 2, mz);
  }
}

function addPillar(x, z) {
  bx(0.62, WALL_H + 0.14, 0.62, matDark, x, (WALL_H + 0.14) / 2, z);
  bx(0.74, 0.16, 0.74, matFrame, x, 0.08, z);
  bx(0.72, 0.12, 0.72, matFrame, x, WALL_H + 0.12, z);
}

// North, West, South perimeter walls
buildPerimeterSegment(-33, -21, 33, -21);
buildPerimeterSegment(-33, -21, -33, 35);
buildPerimeterSegment(-33, 35, -3.2, 35);
buildPerimeterSegment(3.2, 35, 33, 35);

// East perimeter wall with 3.0m direct portal (Z: 6.5..9.5) to the External Cinema Auditorium Annex
buildPerimeterSegment(33, -21, 33, 6.5);
buildPerimeterSegment(33, 9.5, 33, 35);
OB.push([32.82, -21.2, 33.18, 6.45]);
OB.push([32.82, 9.55, 33.18, 35.2]);

[[-33, -21], [0, -21], [33, -21], [-33, 7], [-33, 35], [33, 35], [-16.5, -21], [16.5, -21], [-16.5, 35], [16.5, 35], [33, 6.3], [33, 9.7]]
  .forEach(([x, z]) => addPillar(x, z));

// Front Glass Double-Door Entrance (South Wall z = 35, x = 0)
bx(6.4, TOP_H + 0.12, 0.45, matDark, 0, WALL_H - 0.12, 35);
bx(6.4, WALL_H - 2.95, 0.08, matGlass(0x8ec5ed, 0.24), 0, 2.85 + (WALL_H - 2.95) / 2, 35, 0, false);
bx(0.22, WALL_H, 0.42, matDark, -3.2, WALL_H / 2, 35);
bx(0.22, WALL_H, 0.42, matDark, 3.2, WALL_H / 2, 35);
bx(2.9, 2.72, 0.08, matGlass(0xa8dbfa, 0.34), -1.5, 1.42, 35, 0, false);
bx(2.9, 2.72, 0.08, matGlass(0xa8dbfa, 0.34), 1.5, 1.42, 35, 0, false);
bx(2.96, 0.08, 0.11, matFrame, -1.5, 2.78, 35); bx(2.96, 0.08, 0.11, matFrame, 1.5, 2.78, 35);
bx(2.96, 0.12, 0.11, matFrame, -1.5, 0.06, 35); bx(2.96, 0.12, 0.11, matFrame, 1.5, 0.06, 35);
bx(0.07, 2.72, 0.11, matFrame, -0.05, 1.42, 35); bx(0.07, 2.72, 0.11, matFrame, 0.05, 1.42, 35);
bx(0.05, 0.65, 0.18, matChrome, -0.28, 1.25, 35); bx(0.05, 0.65, 0.18, matChrome, 0.28, 1.25, 35);
bx(8.8, 0.24, 3.8, matDark, 0, 3.25, 36.9);
bx(9.0, 0.08, 3.9, 0x4f46e5, 0, 3.38, 36.9);
bx(0.2, 3.25, 0.2, matFrame, -4.0, 1.62, 38.5);
bx(0.2, 3.25, 0.2, matFrame, 4.0, 1.62, 38.5);

const signMesh = new THREE.Mesh(GB, new THREE.MeshStandardMaterial({ map: texSign, roughness: 0.35, metalness: 0.2 }));
signMesh.scale.set(5.8, 0.85, 0.12);
signMesh.position.set(0, 3.82, 38.75);
scene.add(signMesh);

const walk = bx(7.2, 0.08, 12, new THREE.MeshStandardMaterial({ map: texWalkway, roughness: 0.88 }), 0, -0.07, 41.2, 0, false);
walk.receiveShadow = true;
bx(5.2, 0.03, 1.8, 0x334155, 0, 0.02, 34.1, 0, false);

/* ---------- Upgraded Reception Atrium (Polished Marble Counter, Pendant Lamps & Receptionist) ---------- */
const matMarble = new THREE.MeshStandardMaterial({ map: texMarble, roughness: 0.22, metalness: 0.08, envMap: ENV_MAP, envMapIntensity: 0.35 });
bx(5.8, 0.96, 1.2, matMarble, 0, 0.48, 30.2);
bx(6.0, 0.1, 1.34, new THREE.MeshStandardMaterial({ map: texMarble, color: 0xe2e8f0, roughness: 0.12, metalness: 0.12 }), 0, 0.98, 30.2);
bx(5.2, 0.72, 0.12, 0x312e81, 0, 0.46, 30.82);
bx(4.8, 0.06, 0.14, M(0x6366f1, { emissive: 0x6366f1, emissiveIntensity: 1.1 }), 0, 0.84, 30.82, 0, false);

// Dual reception monitors, desk telephone, visitor sign-in tablet & desk orchid
[-0.85, 0.85].forEach(dx => {
  bx(0.75, 0.44, 0.05, 0x1e293b, dx, 1.28, 30.0);
  bx(0.68, 0.37, 0.03, M(0xe0f2fe, { emissive: 0x38bdf8, emissiveIntensity: 0.25 }), dx, 1.28, 29.97);
  bx(0.14, 0.14, 0.12, matFrame, dx, 1.07, 30.0);
});
// Desk telephone & visitor check-in tablet
bx(0.24, 0.08, 0.2, 0x111827, -1.85, 1.07, 30.15);
bx(0.36, 0.24, 0.04, 0x0f172a, 1.95, 1.14, 30.48);
bx(0.32, 0.2, 0.02, M(0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 0.35 }), 1.95, 1.14, 30.51);
// Small ceramic desk plant
cyl(0.12, 0.1, 0.18, 0xf8fafc, -2.35, 1.12, 30.45);
cyl(0.08, 0.14, 0.22, 0x2f855a, -2.35, 1.3, 30.45);
ob(0, 30.2, 6.0, 1.35, 0.16);

// Architectural Warm Pendant Lamps hanging above Reception Atrium
[-1.9, 0, 1.9].forEach(px => {
  cyl(0.015, 0.015, 2.2, matDark, px, 4.7, 30.2, false);
  cyl(0.22, 0.34, 0.28, M(0x1e293b, { roughness: 0.3, metalness: 0.7 }), px, 3.55, 30.2, false);
  cyl(0.18, 0.28, 0.06, M(0xfef08a, { emissive: 0xfde047, emissiveIntensity: 1.4 }), px, 3.42, 30.2, false);
});
const recLight = new THREE.PointLight(0xfff1d6, 0.55, 14, 1.6);
recLight.position.set(0, 3.2, 30.8);
scene.add(recLight);

// Dedicated 3D Receptionist ("Maya · Receptionist") seated behind the Reception Counter
let RECEPTIONIST_MESH = null;
const receptionistLb = document.createElement("div");
receptionistLb.innerHTML = `<i style="display:block">Welcome to Agentic Office!</i><u>Maya · Receptionist</u>`;
$("lbs").appendChild(receptionistLb);

(function buildReceptionist() {
  // Ergonomic chair behind counter facing South (+Z) toward entrance
  cyl(0.3, 0.32, 0.06, matFrame, 0, 0.05, 29.05);
  cyl(0.05, 0.05, 0.4, matChrome, 0, 0.26, 29.05);
  bx(0.64, 0.1, 0.62, 0x1e293b, 0, 0.48, 29.05);
  bx(0.58, 0.62, 0.1, 0x1e293b, 0, 0.83, 28.76);

  const g = createHumanoid({
    name: "Maya",
    female: true,
    skinCss: "#e8b490",
    acc: 0x0f766e,
    pants: 0x1e2433,
    hairColor: 0x1b1614,
    hairStyle: 0,
    headset: true
  });
  g.traverse(o => o.userData.isReceptionist = true);
  g.position.set(0, 0, 29.12);
  g.rotation.y = 0; // Facing South (+Z) toward visitors & front entrance
  scene.add(g);
  RECEPTIONIST_MESH = g;
})();

function openReceptionModal() {
  modal(`<div style="display:flex;justify-content:space-between;align-items:center">
    <h3>👋 Welcome to ${esc(activeOrg().name)}</h3>
    <button class="btn sm" onclick="closeM()">✕</button>
  </div>
  <div class="c" style="margin-bottom:10px">
    <b>Maya · Front Desk Receptionist</b>
    <div class="mu" style="margin-top:4px">"Hello! Welcome to Agentic Office. Where would you like me to guide you today?"</div>
  </div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
    <button class="btn p" onclick="closeM();sitInTheater(24)">🎬 50-Seat Cinema Auditorium</button>
    <button class="btn" onclick="closeM();show('office');setCamMode('1p');player.x=-20;player.z=-9.5;player.yaw=Math.PI;player.pitch=0;showToast('Guided to Meeting Room')">🏢 Meeting Room</button>
    <button class="btn" onclick="closeM();show('office');setCamMode('1p');player.x=23.5;player.z=-9.5;player.yaw=Math.PI;player.pitch=0;showToast('Guided to CEO Cabin')">💼 CEO Cabin</button>
    <button class="btn" onclick="closeM();show('office');setCamMode('1p');player.x=-18;player.z=24.5;player.yaw=0;player.pitch=0;showToast('Guided to Pantry & Cafe')">☕ Pantry & Café</button>
    <button class="btn" onclick="closeM();show('office');setCamMode('1p');player.x=12;player.z=-9.5;player.yaw=Math.PI;player.pitch=0;showToast('Guided to Server & Infra Hub')">🖥 Server & Infra Hub</button>
    <button class="btn" onclick="closeM();newTask()">➕ Create New Task</button>
  </div>`);
}

// Visitor Waiting Sofas flanking Reception
[-7.2, 7.2].forEach(sx => {
  bx(2.8, 0.44, 0.95, 0x334155, sx, 0.24, 31.8);
  bx(2.8, 0.82, 0.24, 0x1e293b, sx, 0.62, 32.22);
  bx(0.24, 0.58, 0.95, 0x1e293b, sx - 1.3, 0.36, 31.8);
  bx(0.24, 0.58, 0.95, 0x1e293b, sx + 1.3, 0.36, 31.8);
  ob(sx, 31.8, 2.9, 1.1, 0.1);
});

// Outdoor Pathway Bollard Lights flanking the Front Entrance Walkway
[38.5, 42.0, 45.5].forEach(bz => {
  [-4.1, 4.1].forEach(bxPos => {
    cyl(0.08, 0.1, 0.72, matDark, bxPos, 0.36, bz);
    cyl(0.075, 0.075, 0.16, M(0xfef08a, { emissive: 0xfde047, emissiveIntensity: 1.5 }), bxPos, 0.76, bz, false);
  });
});
label(0, 32.4, "RECEPTION ATRIUM");

/* ---------- Closed / Open Architectural Roof System (Main Office + Cinema Annex) ---------- */
const roofGroup = new THREE.Group();
scene.add(roofGroup);

const ROOF_Y = WALL_H + 0.14;
// Main Office Roof Deck & Acoustic Ceiling
bx(66.4, 0.18, 56.4, M(0x475569, { roughness: 0.88, metalness: 0.1 }), 0, ROOF_Y, 7, 0, false, roofGroup);
const ceilUnderside = new THREE.Mesh(
  new THREE.PlaneGeometry(65.6, 55.6),
  new THREE.MeshStandardMaterial({ map: texCeiling, roughness: 0.9, metalness: 0.02 })
);
ceilUnderside.rotation.x = Math.PI / 2;
ceilUnderside.position.set(0, WALL_H + 0.02, 7);
roofGroup.add(ceilUnderside);

bx(66.8, 0.54, 0.42, matDark, 0, ROOF_Y + 0.28, -21.05, 0, false, roofGroup);
bx(66.8, 0.54, 0.42, matDark, 0, ROOF_Y + 0.28, 35.05, 0, false, roofGroup);
bx(0.42, 0.54, 56.4, matDark, -33.05, ROOF_Y + 0.28, 7, 0, false, roofGroup);
bx(0.42, 0.54, 56.4, matDark, 33.05, ROOF_Y + 0.28, 7, 0, false, roofGroup);

// External Cinema Auditorium Annex Roof Deck & Dark Acoustic Ceiling (X: 33..57, Z: 1..15)
bx(24.4, 0.18, 14.4, M(0x1e293b, { roughness: 0.85, metalness: 0.15 }), 45, ROOF_Y, 8, 0, false, roofGroup);
const cinemaCeil = new THREE.Mesh(
  new THREE.PlaneGeometry(23.8, 13.8),
  new THREE.MeshStandardMaterial({ color: 0x0f1320, roughness: 0.95 })
);
cinemaCeil.rotation.x = Math.PI / 2;
cinemaCeil.position.set(45, WALL_H + 0.01, 8);
roofGroup.add(cinemaCeil);
bx(24.6, 0.54, 0.42, matDark, 45, ROOF_Y + 0.28, 0.95, 0, false, roofGroup);
bx(24.6, 0.54, 0.42, matDark, 45, ROOF_Y + 0.28, 15.05, 0, false, roofGroup);
bx(0.42, 0.54, 14.4, matDark, 57.05, ROOF_Y + 0.28, 8, 0, false, roofGroup);

// Skylights & Rooftop HVAC Units
[[-12, 4], [12, 4], [0, 20]].forEach(([sx, sz]) => {
  bx(7.2, 0.32, 4.2, matDark, sx, ROOF_Y + 0.24, sz, 0, false, roofGroup);
  bx(6.6, 0.12, 3.6, matGlass(0x93c5fd, 0.42), sx, ROOF_Y + 0.38, sz, 0, false, roofGroup);
});
[[-24, -10], [24, -10], [-22, 22], [45, 8]].forEach(([hx, hz]) => {
  bx(3.2, 1.05, 2.2, M(0x94a3b8, { roughness: 0.6, metalness: 0.35 }), hx, ROOF_Y + 0.58, hz, 0, false, roofGroup);
  cyl(0.65, 0.65, 0.18, matDark, hx - 0.6, ROOF_Y + 1.16, hz, false, roofGroup);
  cyl(0.65, 0.65, 0.18, matDark, hx + 0.6, ROOF_Y + 1.16, hz, false, roofGroup);
});

const matLed = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xf8fafc, emissiveIntensity: 1.15, roughness: 0.2 });
const ceilLights = [];
for (let gx = -22; gx <= 22; gx += 11) {
  for (let gz = -13; gz <= 27; gz += 10) {
    bx(2.4, 0.05, 1.1, matLed, gx, WALL_H - 0.02, gz, 0, false, roofGroup);
  }
}
[[-18, -6], [0, -6], [18, -6], [-16, 14], [4, 14], [18, 14], [0, 27]].forEach(([lx, lz]) => {
  const pl = new THREE.PointLight(0xfffcf5, 0.58, 44, 1.4);
  pl.position.set(lx, WALL_H - 0.35, lz);
  roofGroup.add(pl);
  ceilLights.push(pl);
});

let roofClosed = localStorage.getItem("ao_roof") === "closed";
function applyRoof() {
  roofGroup.visible = roofClosed;
  hemiLight.intensity = roofClosed ? 0.96 : 0.82;
  dl.intensity = roofClosed ? 0.45 : 0.74;
  ceilLights.forEach(l => l.intensity = roofClosed ? 0.55 : 0);
  const b = $("roof_btn");
  if (b) {
    b.textContent = roofClosed ? "Roof: Closed" : "Roof: Open";
    b.classList.toggle("p", roofClosed);
  }
}
function toggleRoof() {
  roofClosed = !roofClosed;
  localStorage.setItem("ao_roof", roofClosed ? "closed" : "open");
  applyRoof();
  showToast(roofClosed ? "Roof closed (interior LED lighting active)" : "Roof opened");
}

/* ---------- Helper Props: Plants, Ergonomic Chair & Wood Slat Accent Wall ---------- */
function plant(x, z, s = 1, regOb = false) {
  cyl(0.34 * s, 0.26 * s, 0.52 * s, 0xd6cfc2, x, 0.26 * s, z);
  cyl(0.31 * s, 0.31 * s, 0.08 * s, 0x4a3728, x, 0.5 * s, z);
  const fol = M(0x2f855a, { roughness: 0.85 }), fol2 = M(0x38a169, { roughness: 0.85 });
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2, r = 0.18 * s;
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26 * s, 0), i % 2 ? fol : fol2);
    m.position.set(x + Math.cos(a) * r, 0.78 * s + (i % 2) * 0.14 * s, z + Math.sin(a) * r);
    m.castShadow = true;
    scene.add(m);
  }
  const top = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28 * s, 0), fol2);
  top.position.set(x, 1.02 * s, z);
  top.castShadow = true;
  scene.add(top);
  if (regOb) ob(x, z, 0.76 * s, 0.76 * s, 0.12);
}

function ergChair(x, z, facingZ = 1, col = 0x262c3d, highBack = false) {
  cyl(0.3, 0.32, 0.06, matFrame, x, 0.05, z);
  cyl(0.05, 0.05, 0.4, matChrome, x, 0.26, z);
  bx(0.64, 0.1, 0.62, col, x, 0.48, z);
  const bz = z + (facingZ > 0 ? -0.29 : 0.29), bh = highBack ? 0.78 : 0.52;
  bx(0.58, bh, 0.1, col, x, 0.52 + bh / 2, bz);
  bx(0.07, 0.22, 0.42, matFrame, x - 0.32, 0.6, z);
  bx(0.07, 0.22, 0.42, matFrame, x + 0.32, 0.6, z);
}

function woodSlatPanel(cx, z, w, h = 2.6) {
  bx(w, h, 0.05, 0x1e2433, cx, h / 2 + 0.1, z);
  const slats = Math.max(4, Math.floor(w / 0.24));
  for (let i = 0; i < slats; i++) {
    const sx = cx - w / 2 + 0.12 + (i / (slats - 1)) * (w - 0.24);
    bx(0.08, h - 0.06, 0.08, 0x9c6b3b, sx, h / 2 + 0.1, z + 0.03);
  }
}

/* ---------- Full-Height Framed Glass Interior Room Partitions (Height = WALL_H = 5.8m) ---------- */
function framedGlassWall(x1, z1, x2, z2, accentCol) {
  const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz);
  if (len < 0.15) return;
  const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2, horiz = Math.abs(dx) > Math.abs(dz);
  const H = WALL_H, kick = 0.42, midY = 2.48, top = 0.14;
  // Baseboard kickplate
  bx(horiz ? len : 0.14, kick, horiz ? 0.14 : len, matFrame, cx, kick / 2, cz);
  // Lower acoustic glass (0.42 .. 2.44)
  bx(horiz ? len : 0.06, midY - kick - 0.05, horiz ? 0.06 : len, matGlass(0x98ccf5, 0.26), cx, kick + (midY - kick - 0.05) / 2, cz, 0, false);
  // Architectural mid transom beam + subtle accent line
  bx(horiz ? len : 0.14, 0.1, horiz ? 0.14 : len, matDark, cx, midY, cz);
  bx(horiz ? len : 0.16, 0.04, horiz ? 0.16 : len, accentCol, cx, midY + 0.06, cz);
  // Upper full-height clerestory glass up to ceiling (2.56 .. 5.66)
  const upperH = H - top - (midY + 0.08);
  bx(horiz ? len : 0.06, upperH, horiz ? 0.06 : len, matGlass(0x98ccf5, 0.2), cx, midY + 0.08 + upperH / 2, cz, 0, false);
  // Top ceiling header beam
  bx(horiz ? len : 0.16, top, horiz ? 0.16 : len, matDark, cx, H - top / 2, cz);
  // Full-height vertical mullions
  const segs = Math.max(1, Math.round(len / 2.6));
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    bx(0.09, H, 0.09, matFrame, x1 + dx * f, H / 2, z1 + dz * f);
  }
}

const DOORS = [];

function addSlidingRoomDoor(cx, z, width, height, slideDir, outwardSign, accentCol) {
  const half = width / 2;
  // Full-height door jambs up to WALL_H (5.8m)
  bx(0.1, WALL_H, 0.16, matDark, cx - half - 0.04, WALL_H / 2, z);
  bx(0.1, WALL_H, 0.16, matDark, cx + half + 0.04, WALL_H / 2, z);
  // Transom header above door + upper glass panel reaching the roof
  bx(width + 0.18, 0.1, 0.16, matDark, cx, height + 0.06, z);
  bx(width + 0.18, 0.04, 0.18, accentCol, cx, height + 0.13, z);
  const topGlassH = WALL_H - 0.14 - (height + 0.15);
  bx(width + 0.14, topGlassH, 0.06, matGlass(0x98ccf5, 0.22), cx, height + 0.15 + topGlassH / 2, z, 0, false);
  bx(width + 0.18, 0.14, 0.16, matDark, cx, WALL_H - 0.07, z);

  // Overhead aluminum sliding track
  const trackLen = width * 2.02;
  const trackCx = cx + slideDir * (width * 0.5);
  const trackZ = z + outwardSign * 0.09;
  bx(trackLen, 0.06, 0.06, matChrome, trackCx, height + 0.06, trackZ);

  // Sliding glass door panel
  const panel = new THREE.Group();
  panel.position.set(cx, 0, trackZ);
  scene.add(panel);

  const leafW = width - 0.04;
  bx(leafW, 0.22, 0.06, matFrame, 0, 0.11, 0, 0, true, panel);
  bx(leafW - 0.14, height - 0.34, 0.035, matGlass(0xa8dbfa, 0.38), 0, 0.22 + (height - 0.34) / 2, 0, 0, false, panel);
  bx(leafW, 0.08, 0.06, matFrame, 0, height - 0.04, 0, 0, true, panel);
  bx(0.07, height, 0.06, matFrame, -leafW / 2 + 0.035, height / 2, 0, 0, true, panel);
  bx(0.07, height, 0.06, matFrame, leafW / 2 - 0.035, height / 2, 0, 0, true, panel);
  bx(0.1, 0.07, 0.08, matDark, -leafW * 0.34, height + 0.03, 0, 0, true, panel);
  bx(0.1, 0.07, 0.08, matDark, leafW * 0.34, height + 0.03, 0, 0, true, panel);
  const handleX = -slideDir * (leafW / 2 - 0.18);
  bx(0.04, 0.42, 0.13, matChrome, handleX, 1.05, 0, 0, true, panel);

  DOORS.push({ panel, x: cx, z, baseX: cx, slideDir, maxSlide: width - 0.12, offset: 0 });
}

function room(x, z, w, d, floorMatOrCol, name, accentCol) {
  const n = z > 0 ? -1 : 1;
  const fl = bx(w, 0.06, d, floorMatOrCol, x, 0.03, z, 0, false);
  fl.receiveShadow = true;
  const xL = x - w / 2, xR = x + w / 2, zBack = z - n * d / 2, zFront = z + n * d / 2;
  framedGlassWall(xL, zBack, xR, zBack, accentCol); ob(x, zBack, w, 0.18, 0.08);
  framedGlassWall(xL, z - d / 2, xL, z + d / 2, accentCol); ob(xL, z, 0.18, d, 0.08);
  framedGlassWall(xR, z - d / 2, xR, z + d / 2, accentCol); ob(xR, z, 0.18, d, 0.08);

  const doorW = 1.9, doorH = 2.3;
  const doorCx = x + w / 4;
  const doorL = Math.max(xL + 0.35, doorCx - doorW / 2);
  const doorR = Math.min(xR - 0.35, doorCx + doorW / 2);
  if (doorL - xL > 0.2) {
    framedGlassWall(xL, zFront, doorL, zFront, accentCol);
    OB.push([xL - 0.08, zFront - 0.13, doorL - 0.02, zFront + 0.13]);
  }
  if (xR - doorR > 0.2) {
    framedGlassWall(doorR, zFront, xR, zFront, accentCol);
    OB.push([doorR + 0.02, zFront - 0.13, xR + 0.08, zFront + 0.13]);
  }
  addSlidingRoomDoor((doorL + doorR) / 2, zFront, doorR - doorL, doorH, -1, n, accentCol);
  label(x, zBack + n * 0.85, name);
}

const matWoodFloor = new THREE.MeshStandardMaterial({ map: texWood, roughness: 0.7 });
const matCarpetFloor = new THREE.MeshStandardMaterial({ map: texCarpet, roughness: 0.92 });
const matPantryFloor = new THREE.MeshStandardMaterial({ map: texPantry, roughness: 0.65 });

/* ---------- Well-Arranged Full-Height Office Rooms ---------- */
// North Executive & Operations Wing (Z: -17.5..-10.5)
room(-22, -14, 10, 7, matCarpetFloor, "MEETING ROOM", 0x4f46e5);
room(-10.5, -14, 7, 7, matCarpetFloor, "FOCUS ROOM", 0x0ea5e9);
room(0, -14, 8, 7, matWoodFloor, "LOUNGE", 0xf59e0b);
room(11, -14, 8, 7, M(0x1e2433, { roughness: 0.8 }), "SERVER & INFRA HUB", 0x38bdf8);
room(22, -14, 8, 7, matWoodFloor, "CEO CABIN", 0x6366f1);

// South Hospitality & Recreation Wing (Z: 26..32)
room(-21, 29, 10, 6, matPantryFloor, "PANTRY & CAFE", 0xf97316);
room(21, 29, 10, 6, 0x9ad8bc, "ENGAGEMENT ROOM", 0x10b981);

/* ---------- Precision High-Design Furniture & Infrastructure Inside Rooms ---------- */
// 1) MEETING ROOM (X: -27..-17, Z: -17.5..-10.5)
bx(6.4, 0.12, 2.0, 0xf8fafc, -22, 0.82, -14);
bx(6.0, 0.08, 1.7, 0xdbe2ec, -22, 0.74, -14);
bx(0.35, 0.72, 1.0, matDark, -24.2, 0.38, -14);
bx(0.35, 0.72, 1.0, matDark, -19.8, 0.38, -14);
bx(1.6, 0.04, 0.34, matDark, -22, 0.9, -14); // recessed power/HDMI console
ob(-22, -14, 6.4, 2.0, 0.05);
woodSlatPanel(-22, -17.38, 6.2, 2.5);
bx(3.8, 1.5, 0.1, matDark, -22, 1.56, -17.26);
const mScreen = new THREE.Mesh(GB, new THREE.MeshStandardMaterial({ map: texChart, emissive: 0x1b2a4a, emissiveIntensity: 0.35, roughness: 0.25 }));
mScreen.scale.set(3.55, 1.28, 0.04);
mScreen.position.set(-22, 1.56, -17.19);
scene.add(mScreen);
// Suspended linear architectural pendant light over table
bx(4.8, 0.08, 0.18, M(0xf8fafc, { emissive: 0xfffbeb, emissiveIntensity: 0.9 }), -22, 3.6, -14, 0, false);
for (let i = 0; i < 5; i++) {
  for (const k of [0, 1]) {
    const x = -22 + (i - 2) * 1.35, z = k ? -12.35 : -15.65;
    ergChair(x, z, k ? -1 : 1, 0x2b3248, false);
    MS.push({ x, z: k ? -12.38 : -15.62, f: k ? Math.PI : 0, who: null });
  }
}

// 2) FOCUS ROOM (X: -14..-7, Z: -17.5..-10.5)
woodSlatPanel(-10.5, -17.38, 4.4, 2.5);
bx(2.6, 0.09, 1.15, 0xf8fafc, -10.5, 0.8, -15.2);
bx(0.08, 0.76, 1.0, matFrame, -11.7, 0.4, -15.2);
bx(0.08, 0.76, 1.0, matFrame, -9.3, 0.4, -15.2);
[-0.55, 0.55].forEach(dx => {
  bx(0.85, 0.5, 0.05, 0x111827, -10.5 + dx, 1.18, -15.5);
  bx(0.78, 0.42, 0.03, M(0x38bdf8, { emissive: 0x0ea5e9, emissiveIntensity: 0.28 }), -10.5 + dx, 1.18, -15.47);
  bx(0.09, 0.22, 0.07, matFrame, -10.5 + dx, 0.94, -15.5);
});
ergChair(-10.5, -13.95, -1, 0x1e293b, false);
ob(-10.5, -15.2, 2.6, 1.15, 0.1);
bx(2.4, 1.1, 0.08, 0xf8fafc, -10.5, 1.55, -17.25);

// 3) LOUNGE (X: -4..4, Z: -17.5..-10.5)
bx(5.4, 0.04, 3.8, 0x475569, 0, 0.06, -14.5, 0, false);
bx(3.4, 0.44, 1.0, 0x476a94, 0, 0.28, -16.15);
bx(3.4, 0.84, 0.28, 0x3d5d85, 0, 0.64, -16.6);
bx(0.28, 0.62, 1.0, 0x3d5d85, -1.62, 0.42, -16.15);
bx(0.28, 0.62, 1.0, 0x3d5d85, 1.62, 0.42, -16.15);
bx(0.42, 0.36, 0.18, 0xf59e0b, -1.05, 0.62, -16.35);
bx(0.42, 0.36, 0.18, 0xec4899, 1.05, 0.62, -16.35);
ob(0, -16.2, 3.6, 1.2, 0.1);
bx(1.05, 0.44, 1.0, 0x5276a3, -2.85, 0.28, -14.4);
bx(0.28, 0.8, 1.0, 0x3d5d85, -3.24, 0.6, -14.4);
ob(-2.85, -14.4, 1.2, 1.1, 0.1);
bx(1.7, 0.09, 0.88, 0x8b5a2b, 0, 0.42, -14.4);
[[-0.7, -0.32], [0.7, -0.32], [-0.7, 0.32], [0.7, 0.32]].forEach(([dx, dz]) => bx(0.08, 0.4, 0.08, matDark, dx, 0.2, -14.4 + dz));
cyl(0.07, 0.06, 0.12, 0xffffff, -0.25, 0.52, -14.35);
cyl(0.07, 0.06, 0.12, 0xf97316, 0.28, 0.52, -14.48);
ob(0, -14.4, 1.75, 0.92, 0.1);
cyl(0.22, 0.24, 0.06, matDark, 2.9, 0.05, -16.4);
cyl(0.04, 0.04, 1.65, matChrome, 2.9, 0.86, -16.4);
cyl(0.18, 0.3, 0.36, M(0xfef08a, { emissive: 0xfde047, emissiveIntensity: 0.45 }), 2.9, 1.72, -16.4);
ob(2.9, -16.4, 0.6, 0.6, 0.1);

// 4) SERVER & INFRA HUB (X: 7..15, Z: -17.5..-10.5) — High-Design Infrastructure Room
[8.4, 10.1, 11.8].forEach((rx, idx) => {
  bx(1.15, 2.35, 0.95, M(0x0f172a, { roughness: 0.4, metalness: 0.65 }), rx, 1.2, -16.45);
  bx(1.02, 2.15, 0.04, M(0x1e293b, { roughness: 0.3, metalness: 0.7 }), rx, 1.2, -15.96);
  // Glowing server status LEDs
  for (let u = 0; u < 7; u++) {
    const ledCol = (u + idx) % 3 === 0 ? 0x22c55e : 0x38bdf8;
    bx(0.75, 0.04, 0.03, M(ledCol, { emissive: ledCol, emissiveIntensity: 1.4 }), rx, 0.45 + u * 0.26, -15.93, 0, false);
  }
  ob(rx, -16.45, 1.2, 1.0, 0.1);
});
// Enterprise Multifunction Print Station & Chilled Water Dispenser
bx(1.5, 0.95, 0.9, 0xe2e8f0, 13.7, 0.48, -16.35);
bx(1.1, 0.46, 0.68, 0x334155, 13.7, 1.18, -16.35);
bx(0.88, 0.06, 0.35, 0xf8fafc, 13.7, 1.02, -15.95);
ob(13.7, -16.35, 1.6, 1.0, 0.1);
bx(0.58, 0.9, 0.58, 0xf8fafc, 8.2, 0.45, -13.2);
cyl(0.22, 0.22, 0.48, matGlass(0x38bdf8, 0.52), 8.2, 1.14, -13.2, false);
ob(8.2, -13.2, 0.7, 0.7, 0.1);

// 5) CEO CABIN (X: 18..26, Z: -17.5..-10.5)
woodSlatPanel(22, -17.38, 6.4, 2.6);
bx(4.8, 0.04, 3.8, 0x312e81, 22, 0.06, -14.4, 0, false);
bx(2.6, 0.1, 1.15, 0x6b4226, 22, 0.82, -15.4);
bx(2.4, 0.76, 0.9, 0x54321c, 22, 0.4, -15.5);
bx(1.1, 0.09, 0.7, 0x6b4226, 23.9, 0.78, -14.6);
bx(1.0, 0.72, 0.6, 0x54321c, 23.9, 0.38, -14.6);
[-0.46, 0.46].forEach(dx => {
  bx(0.8, 0.48, 0.05, 0x111827, 22 + dx, 1.18, -15.72);
  bx(0.74, 0.42, 0.03, M(0x6366f1, { emissive: 0x4f46e5, emissiveIntensity: 0.28 }), 22 + dx, 1.18, -15.69);
  bx(0.09, 0.24, 0.07, matFrame, 22 + dx, 0.96, -15.74);
});
ob(22, -15.4, 2.65, 1.2, 0.1);
ob(23.9, -14.6, 1.15, 0.75, 0.1);
ergChair(22, -14.05, -1, 0x1f2430, true);
bx(3.0, 1.45, 0.55, 0x5a3820, 20.2, 0.75, -17.0);
[0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0x8b5cf6, 0xec4899].forEach((c, i) => bx(0.14, 0.34, 0.25, c, 19.1 + i * 0.32, 1.62, -17.0));
ob(20.2, -17.0, 3.1, 0.6, 0.1);
plant(25.1, -16.7, 0.95, true);

// 6) PANTRY & CAFE (X: -26..-16, Z: 26..32)
bx(5.6, 0.92, 1.0, 0x7c5134, -21.2, 0.47, 31.35);
bx(5.7, 0.08, 1.08, 0xf1f5f9, -21.2, 0.94, 31.35);
bx(0.75, 0.05, 0.55, matChrome, -22.6, 0.99, 31.35);
bx(0.06, 0.26, 0.06, matChrome, -22.6, 1.12, 31.6);
bx(0.6, 0.5, 0.44, 0x1f2937, -20.2, 1.22, 31.35); // espresso machine
bx(0.44, 0.1, 0.34, matChrome, -20.2, 1.02, 31.22);
bx(1.1, 1.98, 0.95, 0xdbe2ec, -17.2, 1.0, 31.35); // stainless fridge
bx(0.05, 0.65, 0.06, matFrame, -17.65, 1.2, 30.85);
bx(4.8, 0.08, 0.4, 0x8a5a3a, -21.2, 1.92, 31.65);
ob(-20.4, 31.35, 7.6, 1.15, 0.1);
[[-23.6, 28.1], [-20.8, 28.1]].forEach(([tx, tz]) => {
  cyl(0.55, 0.55, 0.07, 0xf8fafc, tx, 0.85, tz);
  cyl(0.07, 0.07, 0.82, matDark, tx, 0.42, tz);
  cyl(0.3, 0.3, 0.05, matDark, tx, 0.04, tz);
  cyl(0.22, 0.22, 0.56, 0xf97316, tx - 0.78, 0.3, tz);
  cyl(0.22, 0.22, 0.56, 0xf97316, tx + 0.78, 0.3, tz);
  ob(tx, tz, 1.85, 1.1, 0.08);
});

// 7) ENGAGEMENT ROOM (X: 16..26, Z: 26..32)
bx(2.6, 0.09, 1.4, 0x1d7a46, 20.5, 0.78, 29.6);
bx(2.64, 0.04, 0.05, 0xffffff, 20.5, 0.83, 29.6);
bx(0.05, 0.22, 1.44, 0xf8fafc, 20.5, 0.92, 29.6);
[[-1.05, -0.52], [1.05, -0.52], [-1.05, 0.52], [1.05, 0.52]].forEach(([dx, dz]) => bx(0.1, 0.74, 0.1, matDark, 20.5 + dx, 0.38, 29.6 + dz));
bx(0.24, 0.04, 0.16, 0xef4444, 19.6, 0.85, 29.2);
bx(0.24, 0.04, 0.16, 0x3b82f6, 21.4, 0.85, 30.0);
ob(20.5, 29.6, 2.7, 1.5, 0.1);
[[17.2, 30.8, 0xf59e0b], [24.2, 30.8, 0xa855f7], [24.2, 28.4, 0x0ea5e9]].forEach(([x, z, c]) => {
  const b = new THREE.Mesh(GSP, M(c, { roughness: 0.9 }));
  b.scale.set(0.56, 0.35, 0.56);
  b.position.set(x, 0.22, z);
  b.castShadow = true;
  scene.add(b);
  ob(x, z, 1.15, 1.15, 0.08);
});

/* ---------- Freed SE Open Collaboration Hub (X: 14..22, Z: 15..22) + Cinema Access Corridor ---------- */
bx(9.2, 0.04, 6.8, matWoodFloor, 17.5, 0.025, 18.5, 0, false);
cyl(1.45, 1.45, 0.09, 0xf8fafc, 17.5, 0.78, 18.5);
cyl(0.22, 0.38, 0.74, matDark, 17.5, 0.38, 18.5);
ob(17.5, 18.5, 2.9, 2.9, 0.1);
[[15.4, 18.5, 1], [19.6, 18.5, -1], [17.5, 16.4, 1], [17.5, 20.6, -1]].forEach(([cx, cz, fz]) => ergChair(cx, cz, fz, 0x334155, false));
label(17.5, 14.5, "COLLABORATION HUB");

// Compact entrance carpet outside Cinema Auditorium Portal (X: 30.2..33.0, clear of QA zone ending at X: 29.9)
bx(2.8, 0.03, 3.0, M(0x312e81, { roughness: 0.9 }), 31.6, 0.02, 8.0, 0, false);
bx(2.8, 0.04, 0.08, M(0x6366f1, { emissive: 0x6366f1, emissiveIntensity: 1.0 }), 31.6, 0.03, 6.55, 0, false);
bx(2.8, 0.04, 0.08, M(0x6366f1, { emissive: 0x6366f1, emissiveIntensity: 1.0 }), 31.6, 0.03, 9.45, 0, false);

/* ---------- 8) EXTERNAL 50-SEAT CINEMA AUDITORIUM ANNEX (Outside East Wall: X: 33..57, Z: 1..15) ---------- */
const THEATER_SEATS = [];
const THEATER_SEAT_MESHES = [];
let BIG_SCREEN_MESH = null;
const AUDITORIUM_AMBIENT_LIGHTS = [];
const AUDITORIUM_SCONCE_LIGHTS = [];
const AUDITORIUM_STEP_MATS = [];

(function buildExternalCinemaAuditorium() {
  const xL = 33.0, xR = 57.0, zT = 1.0, zB = 15.0;
  const cx = (xL + xR) / 2, cz = (zT + zB) / 2, w = xR - xL, d = zB - zT; // cx=45, cz=8, w=24, d=14
  const accent = 0x6366f1;

  // Dedicated external foundation slab & dark acoustic theater carpet
  bx(w + 0.8, 0.14, d + 0.8, 0x1e293b, cx, -0.13, cz, 0, false).receiveShadow = true;
  const tFloor = bx(w, 0.12, d, M(0x141726, { roughness: 0.95 }), cx, -0.02, cz, 0, false);
  tFloor.receiveShadow = true;

  // Full-height dark acoustic exterior walls (North, South, East) with sleek indigo trim
  const matCinemaWall = M(0x131724, { roughness: 0.88, metalness: 0.1 });
  const matAcousticPanel = M(0x1e2438, { roughness: 0.95 });

  // North & South Walls
  bx(w, WALL_H, 0.34, matCinemaWall, cx, WALL_H / 2, zT); OB.push([xL, zT - 0.18, xR + 0.2, zT + 0.18]);
  bx(w, WALL_H, 0.34, matCinemaWall, cx, WALL_H / 2, zB); OB.push([xL, zB - 0.18, xR + 0.2, zB + 0.18]);
  // East Backdrop Wall behind Giant 16:9 Screen
  bx(0.34, WALL_H, d + 0.34, matCinemaWall, xR, WALL_H / 2, cz); OB.push([xR - 0.18, zT - 0.18, xR + 0.18, zB + 0.18]);

  // Acoustic ribbed wall panels along North & South interior walls
  for (let px = 36; px <= 54; px += 3.0) {
    bx(2.1, WALL_H - 0.8, 0.08, matAcousticPanel, px, WALL_H / 2, zT + 0.2);
    bx(2.1, WALL_H - 0.8, 0.08, matAcousticPanel, px, WALL_H / 2, zB - 0.2);
  }

  // Grand Double Sliding Glass Portal on West Wall (X = 33, Z: 6.5..9.5) connecting Office <-> Cinema
  const doorW = 3.0, doorH = 2.35;
  bx(0.24, 0.12, doorW + 0.24, matDark, xL, doorH + 0.06, cz);
  bx(0.26, 0.06, doorW + 0.26, M(accent, { emissive: accent, emissiveIntensity: 1.0 }), xL, doorH + 0.15, cz, 0, false);
  const portalTransomH = WALL_H - 0.32 - (doorH + 0.18);
  bx(0.08, portalTransomH, doorW, matGlass(0x818cf8, 0.26), xL, doorH + 0.18 + portalTransomH / 2, cz, 0, false);
  bx(0.34, 0.32, doorW + 0.24, matDark, xL, WALL_H - 0.16, cz);
  // Overhead track for double sliding panels
  bx(0.07, 0.07, doorW * 2.0, matChrome, xL + 0.14, doorH + 0.06, cz);

  // Crisp illuminated nameplate above the Cinema Auditorium Portal (facing West into Office)
  const cinemaMarqueeTex = makeTex(768, 128, (ctx, mw, mh) => {
    ctx.fillStyle = "#0b1020";
    ctx.fillRect(0, 0, mw, mh);
    ctx.strokeStyle = "#6366f1";
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, mw - 10, mh - 10);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 36px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("CINEMA AUDITORIUM", mw / 2, mh * 0.42);
    ctx.fillStyle = "#38bdf8";
    ctx.font = "600 20px system-ui, -apple-system, sans-serif";
    ctx.fillText("DOLBY ATMOS · 50 SEATS", mw / 2, mh * 0.76);
  }, 1, 1);
  // Dark metal sign housing box
  bx(0.1, 0.68, 3.6, matDark, xL - 0.18, 2.95, cz);
  // Front-facing crisp sign plane (rotated -PI/2 around Y so local +X runs North->South and normal faces West -X)
  const marqueeFace = new THREE.Mesh(
    new THREE.PlaneGeometry(3.48, 0.58),
    new THREE.MeshBasicMaterial({ map: cinemaMarqueeTex })
  );
  marqueeFace.rotation.y = -Math.PI / 2;
  marqueeFace.position.set(xL - 0.235, 2.95, cz);
  scene.add(marqueeFace);

  // Double sliding glass doors (Left panel slides North -Z, Right panel slides South +Z)
  [-1, 1].forEach(dir => {
    const leafW = doorW / 2 - 0.02;
    const baseZ = cz + dir * (doorW / 4);
    const panel = new THREE.Group();
    panel.position.set(xL + 0.14, 0, baseZ);
    scene.add(panel);
    bx(0.06, 0.22, leafW, matFrame, 0, 0.11, 0, 0, true, panel);
    bx(0.035, doorH - 0.34, leafW - 0.12, matGlass(0x818cf8, 0.36), 0, 0.22 + (doorH - 0.34) / 2, 0, 0, false, panel);
    bx(0.06, 0.08, leafW, matFrame, 0, doorH - 0.04, 0, 0, true, panel);
    bx(0.06, doorH, 0.06, matFrame, 0, doorH / 2, -leafW / 2 + 0.03, 0, true, panel);
    bx(0.06, doorH, 0.06, matFrame, 0, doorH / 2, leafW / 2 - 0.03, 0, true, panel);
    bx(0.12, 0.44, 0.04, matChrome, 0, 1.08, -dir * (leafW / 2 - 0.16), 0, true, panel);
    DOORS.push({ panel, x: xL, z: cz, baseZ, axis: "z", slideDir: dir, maxSlide: leafW - 0.06, offset: 0 });
  });

  // Giant 16:9 Movie-Theater Screen on East Wall (8.0m wide x 4.5m tall, centered at 56.65, 2.95, 8.0)
  bx(0.16, 4.78, 8.36, M(0x090b12, { roughness: 0.4, metalness: 0.5 }), xR - 0.26, 2.95, cz);
  const bigScreen = new THREE.Mesh(
    GB,
    new THREE.MeshStandardMaterial({ map: theaterTex, emissive: 0x312e81, emissiveIntensity: 0.32, roughness: 0.2 })
  );
  bigScreen.scale.set(0.05, 4.50, 8.00);
  bigScreen.position.set(xR - 0.35, 2.95, cz);
  bigScreen.userData.isCinemaScreen = true;
  scene.add(bigScreen);
  BIG_SCREEN_MESH = bigScreen;

  // Luxury Velvet Side Masking Curtains flanking the Giant Screen
  const matCurtain = M(0x450a0a, { roughness: 0.95 });
  [2.55, 13.45].forEach(czCurt => {
    for (let f = 0; f < 5; f++) {
      cyl(0.24, 0.26, WALL_H - 0.3, matCurtain, xR - 0.42, (WALL_H - 0.3) / 2, czCurt + (f - 2) * 0.42);
    }
  });

  // Elevated Stage Platform & Glowing Screen Cove Uplight
  bx(2.3, 0.26, 10.6, M(0x1a1f30, { roughness: 0.72 }), xR - 1.35, 0.13, cz);
  const matCove = M(0x6366f1, { emissive: 0x6366f1, emissiveIntensity: 1.2 });
  bx(0.08, 0.06, 9.4, matCove, xR - 2.52, 0.25, cz, 0, false);
  AUDITORIUM_STEP_MATS.push(matCove);
  ob(xR - 1.35, cz, 2.3, 10.6, 0.06);

  // 7.1.4 Dolby Atmos Speaker System inside the External Auditorium
  const matSpk = M(0x0f172a, { roughness: 0.5, metalness: 0.45 });
  const matLedBlue = M(0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 1.5 });
  // Front L/R Tower Speakers & Dual Subwoofers
  [[xR - 0.95, 2.6], [xR - 0.95, 13.4]].forEach(([sx, sz]) => {
    bx(0.58, 2.25, 0.58, matSpk, sx, 1.15, sz);
    bx(0.06, 0.08, 0.2, matLedBlue, sx - 0.3, 2.05, sz, 0, false);
  });
  [[xR - 1.3, 5.2], [xR - 1.3, 10.8]].forEach(([sx, sz]) => {
    bx(0.8, 0.68, 0.8, matSpk, sx, 0.6, sz);
  });
  // Side Surround Wall Speakers
  [[38.5, zT + 0.25], [44.5, zT + 0.25], [50.5, zT + 0.25], [38.5, zB - 0.25], [44.5, zB - 0.25], [50.5, zB - 0.25]].forEach(([sx, sz]) => {
    bx(0.46, 0.64, 0.24, matSpk, sx, 2.35, sz);
    bx(0.18, 0.05, 0.05, matLedBlue, sx, 2.1, sz + (sz < cz ? 0.13 : -0.13), 0, false);
  });
  // Overhead Dolby Atmos Ceiling Array Bars
  [40.5, 48.0].forEach(ax => {
    bx(0.34, 0.14, 8.6, matSpk, ax, 5.45, cz, 0, false);
    bx(0.1, 0.04, 8.2, matLedBlue, ax, 5.36, cz, 0, false);
  });

  // Movie Theater Lighting System:
  // A) Toggleable House Ambient Ceiling Lights (4 fixtures + 4 PointLights)
  const matDownlight = M(0xfef3c7, { emissive: 0xfde68a, emissiveIntensity: 1.0 });
  [[39, 4.6], [39, 11.4], [48.5, 4.6], [48.5, 11.4]].forEach(([lx, lz]) => {
    cyl(0.32, 0.32, 0.06, matDownlight, lx, WALL_H - 0.04, lz, false);
    const al = new THREE.PointLight(0xfff4e0, 0.72, 26, 1.5);
    al.position.set(lx, WALL_H - 0.45, lz);
    scene.add(al);
    AUDITORIUM_AMBIENT_LIGHTS.push({ light: al, meshMat: matDownlight, baseIntensity: 0.72 });
  });

  // B) Classic Movie Theater Warm Gold Wall Sconces (8 architectural sconces + 4 warm PointLights)
  const matSconceGlow = M(0xfbbf24, { emissive: 0xf59e0b, emissiveIntensity: 1.25 });
  [37.0, 42.5, 48.0, 53.0].forEach((sx, idx) => {
    [zT + 0.26, zB - 0.26].forEach(sz => {
      bx(0.24, 0.56, 0.14, matDark, sx, 2.85, sz);
      bx(0.18, 0.42, 0.08, matSconceGlow, sx, 2.85, sz + (sz < cz ? 0.07 : -0.07), 0, false);
      if (idx % 2 === 0) {
        const sl = new THREE.PointLight(0xffb74d, 0.42, 12, 1.8);
        sl.position.set(sx, 2.85, sz + (sz < cz ? 0.45 : -0.45));
        scene.add(sl);
        AUDITORIUM_SCONCE_LIGHTS.push({ light: sl, baseIntensity: 0.42 });
      }
    });
  });

  // C) Center Aisle Floor Guide LEDs (always softly glowing in movie mode)
  const matAisleLed = M(0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 1.1 });
  for (let gx = 36.2; gx <= 50.8; gx += 1.45) {
    bx(0.36, 0.025, 0.06, matAisleLed, gx, 0.06, cz - 0.42, 0, false);
    bx(0.36, 0.025, 0.06, matAisleLed, gx, 0.06, cz + 0.42, 0, false);
  }

  // 50 Plush Cinema Seats: 5 stepped rows x 10 seats per row (facing East +X toward giant 16:9 screen)
  const rows = 5, cols = 10;
  const matSeat = M(0x991b1b, { roughness: 0.85 });
  const matSeatBack = M(0x7f1d1d, { roughness: 0.85 });
  const matStepLed = M(0xf59e0b, { emissive: 0xf59e0b, emissiveIntensity: 1.1 });
  AUDITORIUM_STEP_MATS.push(matStepLed);

  for (let r = 0; r < rows; r++) {
    const rx = 48.8 - r * 2.6; // Row 1 closest at 48.8, Row 5 elevated back at 38.4
    const riserH = r * 0.14;
    if (riserH > 0) {
      bx(2.4, riserH, 10.6, M(0x1b1f30, { roughness: 0.9 }), rx, 0.04 + riserH / 2, cz, 0, false);
      // Warm amber movie-theater step-riser LED strip along the front edge of each row
      bx(0.05, 0.035, 10.4, matStepLed, rx + 1.21, 0.04 + riserH, cz, 0, false);
    }
    for (let c = 0; c < cols; c++) {
      const aisleOff = c >= 5 ? 0.45 : -0.45;
      const sz = 3.75 + c * 0.84 + aisleOff;
      const baseY = 0.04 + riserH;
      const seatIdx = THEATER_SEATS.length;
      const sm1 = bx(0.54, 0.12, 0.56, matSeat, rx, baseY + 0.38, sz);
      const sm2 = bx(0.12, 0.68, 0.56, matSeatBack, rx - 0.24, baseY + 0.72, sz);
      sm1.userData.seatIndex = seatIdx;
      sm2.userData.seatIndex = seatIdx;
      THEATER_SEAT_MESHES.push(sm1, sm2);
      bx(0.46, 0.36, 0.07, matDark, rx, baseY + 0.2, sz - 0.28);
      bx(0.46, 0.36, 0.07, matDark, rx, baseY + 0.2, sz + 0.28);
      THEATER_SEATS.push({ x: rx + 0.05, z: sz, riserH, f: Math.PI / 2, row: r + 1, col: c + 1, who: null });
    }
  }

  label(cx, zT + 1.1, "CINEMA AUDITORIUM (50 SEATS · DOLBY ATMOS)");
})();

/* ---------- Corner & Atrium Indoor Plants ---------- */
[[-31.2, -18.8], [31.2, -18.8], [-31.2, 32.5], [31.2, 32.5], [-4.8, 32.6], [4.8, 32.6], [-14.2, 29.2], [14.2, 29.2], [31.2, 5.2], [31.2, 10.8]]
  .forEach(([x, z]) => plant(x, z, 1.0, true));

/* ---------- Department Workstations ---------- */
const ZN = {
  "Engineering": [-27, 0, 4, 3],
  "Product & Design": [-8, 0, 3, 3],
  "Sales": [6, 0, 3, 3],
  "Quality Assurance": [20, 0, 3, 3],
  "Customer Support": [-15, 14.5, 3, 3]
};
const seats = [];

Object.entries(ZN).forEach(([d, [x0, z0, cs, rs]]) => {
  const colHex = parseInt(DC[d].slice(1), 16);
  const rowStep = d === "Customer Support" ? 4.5 : 4.6;
  const zw = cs * 3.8 + 0.8, zd = rs * rowStep + 0.4, zcx = x0 + (cs - 1) * 1.9, zcz = z0 + (rs - 1) * (rowStep / 2) + 0.4;
  bx(zw, 0.03, zd, colHex, zcx, 0.02, zcz, 0.13, false);
  bx(zw, 0.04, 0.1, colHex, zcx, 0.025, zcz - zd / 2, 0, false);
  bx(zw, 0.04, 0.1, colHex, zcx, 0.025, zcz + zd / 2, 0, false);
  bx(0.1, 0.04, zd, colHex, zcx - zw / 2, 0.025, zcz, 0, false);
  bx(0.1, 0.04, zd, colHex, zcx + zw / 2, 0.025, zcz, 0, false);
  label(zcx, z0 - 2.6, d.toUpperCase());

  for (let r = 0; r < rs; r++) {
    for (let c = 0; c < cs; c++) {
      const x = x0 + c * 3.8, z = z0 + r * rowStep;
      seats.push({ d, x, z, ax: x, az: z + 1.02, code: d[0] + "-" + String(r * cs + c + 1).padStart(2, "0"), u: 0 });
      bx(2.1, 0.09, 1.2, 0xf8fafc, x, 0.8, z - 0.15);
      bx(0.07, 0.76, 1.1, matFrame, x - 0.96, 0.38, z - 0.15);
      bx(0.07, 0.76, 1.1, matFrame, x + 0.96, 0.38, z - 0.15);
      bx(1.92, 0.06, 0.06, matFrame, x, 0.22, z - 0.64);
      ob(x, z - 0.15, 2.14, 1.22, 0.06);
      bx(2.06, 0.52, 0.07, colHex, x, 1.06, z - 0.74);
      bx(2.1, 0.04, 0.09, matFrame, x, 1.33, z - 0.74);
      ob(x, z - 0.74, 2.1, 0.12, 0.05);
      bx(0.96, 0.54, 0.045, 0x111520, x, 1.19, z - 0.46);
      bx(0.88, 0.46, 0.025, new THREE.MeshStandardMaterial({ map: texMonitorUI, emissive: colHex, emissiveIntensity: 0.18, roughness: 0.25 }), x, 1.19, z - 0.435);
      bx(0.09, 0.24, 0.07, matChrome, x, 0.94, z - 0.48);
      bx(0.30, 0.03, 0.18, matDark, x, 0.85, z - 0.48);
      bx(0.52, 0.025, 0.18, 0x1f2937, x - 0.08, 0.86, z - 0.08);
      bx(0.09, 0.025, 0.13, 0x1f2937, x + 0.32, 0.86, z - 0.08);
      // Desk coffee mug & notebook
      cyl(0.045, 0.04, 0.095, (r + c) % 2 ? 0xf8fafc : colHex, x + 0.68, 0.895, z - 0.06);
      bx(0.24, 0.02, 0.32, 0xe2e8f0, x - 0.68, 0.86, z - 0.08);
      ergChair(x, z + 1.05, -1, 0x272e40, false);
    }
  }
});

/* ---------- Outdoor Trees & Landscaped Hedges (Clear of Main Office AND Cinema Annex) ---------- */
const TREE_BARK_MAT = M(0x5a3e28, { roughness: 0.94 });
const TREE_LEAF_GEO = new THREE.DodecahedronGeometry(1, 1);

function outdoorTree(x, z, s = 1) {
  // Tapered bark trunk + subtle root flare
  cyl(0.18 * s, 0.32 * s, 2.6 * s, TREE_BARK_MAT, x, 1.3 * s, z);
  const c1 = M(0x2d6a3e, { roughness: 0.9 }), c2 = M(0x3a824c, { roughness: 0.88 }), c3 = M(0x4c9a5e, { roughness: 0.88 });
  const isPine = (Math.abs(Math.round(x + z)) % 3 === 0);
  if (isPine) {
    const t1 = new THREE.Mesh(new THREE.ConeGeometry(1.75 * s, 2.4 * s, 9), c1); t1.position.set(x, 2.6 * s, z); t1.castShadow = true; scene.add(t1);
    const t2 = new THREE.Mesh(new THREE.ConeGeometry(1.35 * s, 2.1 * s, 9), c2); t2.position.set(x, 3.8 * s, z); t2.castShadow = true; scene.add(t2);
    const t3 = new THREE.Mesh(new THREE.ConeGeometry(0.88 * s, 1.6 * s, 9), c3); t3.position.set(x, 4.8 * s, z); t3.castShadow = true; scene.add(t3);
    SEASON_FOLIAGE.push(t1, t2, t3);
  } else {
    // Realistic organic deciduous canopy made of clustered foliage volumes
    const offsets = [
      [0, 3.65, 0, 1.45, 1.25, 1.45, c2],
      [-0.85, 3.1, 0.45, 1.05, 0.95, 1.05, c1],
      [0.85, 3.15, -0.35, 1.08, 0.95, 1.08, c1],
      [0.25, 3.25, 0.85, 0.98, 0.88, 0.98, c3],
      [-0.35, 4.35, -0.25, 0.95, 0.85, 0.95, c3]
    ];
    offsets.forEach(([ox, oy, oz, sx, sy, sz, mat]) => {
      const m = new THREE.Mesh(TREE_LEAF_GEO, mat);
      m.scale.set(sx * s, sy * s, sz * s);
      m.position.set(x + ox * s, oy * s, z + oz * s);
      m.castShadow = true;
      m.receiveShadow = true;
      scene.add(m);
      SEASON_FOLIAGE.push(m);
    });
  }
}

// Distant Scenic Horizon Hills & Campus Driveway Curb for Realistic World Depth
(function buildCampusHorizon() {
  // Paved driveway road running east-west in front of the entrance walkway
  const road = bx(160, 0.05, 8.5, M(0x2b313e, { roughness: 0.92 }), 10, -0.09, 51.5, 0, false);
  road.receiveShadow = true;
  // White dashed lane markings & stone curbs
  bx(160, 0.14, 0.28, 0x94a3b8, 10, -0.04, 47.2, 0, false);
  bx(160, 0.14, 0.28, 0x94a3b8, 10, -0.04, 55.8, 0, false);
  for (let rx = -62; rx <= 82; rx += 8) {
    bx(3.6, 0.02, 0.16, 0xe2e8f0, rx, -0.055, 51.5, 0, false);
  }
  // Distant rolling green hills around the outer horizon
  const matHill = M(0x4b7856, { roughness: 0.96 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const h = new THREE.Mesh(GSP, matHill);
    h.scale.set(28 + (i % 3) * 10, 7 + (i % 4) * 3.5, 22 + (i % 2) * 8);
    h.position.set(10 + Math.cos(a) * 118, -1.5, 7 + Math.sin(a) * 118);
    scene.add(h);
  }
})();

const treeSpots = [];
for (let x = -44; x <= 68; x += 8.5) {
  treeSpots.push([x, -29.5], [x, 43.5]);
}
for (let z = -22; z <= 36; z += 8.5) {
  treeSpots.push([-41.5, z], [64.5, z]);
}
for (let i = 0; i < 36; i++) {
  const a = (i / 36) * Math.PI * 2;
  const rx = 64 + (i % 3) * 6;
  const rz = 50 + ((i + 1) % 3) * 5;
  treeSpots.push([Math.cos(a) * rx + 10, Math.sin(a) * rz + 7]);
}

const placedTrees = [];
treeSpots.forEach(([x, z], idx) => {
  const insideMainBuffer = x > -38.5 && x < 38.5 && z > -26.5 && z < 40.5;
  const insideCinemaBuffer = x > 31.0 && x < 62.5 && z > -4.5 && z < 20.5;
  if (insideMainBuffer || insideCinemaBuffer) return;
  if (Math.abs(x) < 7.8 && z > 33 && z < 54) return;
  if (placedTrees.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 5.2)) return;
  placedTrees.push([x, z]);
  outdoorTree(x, z, 0.85 + (idx % 4) * 0.16);
});

[[-20, 36.4, 22], [20, 36.4, 22], [-20, -22.4, 24], [20, -22.4, 24]].forEach(([x, z, w]) => bx(w, 0.75, 1.1, 0x3b8c52, x, 0.36, z));
bx(1.1, 0.75, 48, 0x3b8c52, -34.4, 0.36, 7);
// Landscaped hedges around Cinema Annex exterior
bx(22, 0.75, 1.1, 0x3b8c52, 45, 0.36, -0.3);
bx(22, 0.75, 1.1, 0x3b8c52, 45, 0.36, 16.3);
plant(-4.6, 37.8, 1.25, false);
plant(4.6, 37.8, 1.25, false);
