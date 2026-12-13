/* ---------- 3D Scene, Lighting & Procedural Textures ---------- */
const cv = $("cv");
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 340);

R.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
R.shadowMap.enabled = true;
R.shadowMap.type = THREE.PCFSoftShadowMap;
R.toneMapping = THREE.ACESFilmicToneMapping;
R.toneMappingExposure = 0.96;

// Scoped studio environment map applied ONLY to reflective surfaces (glass, chrome, marble) — zero white washout on matte walls/floors
let ENV_MAP = null;
(function initEnvMap() {
  try {
    const pmrem = new THREE.PMREMGenerator(R);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x232a3a);
    const topM = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshBasicMaterial({ color: 0xe2e8f0, side: THREE.DoubleSide }));
    topM.rotation.x = Math.PI / 2; topM.position.y = 14;
    envScene.add(topM);
    const warmM = new THREE.Mesh(new THREE.PlaneGeometry(20, 8), new THREE.MeshBasicMaterial({ color: 0xfde68a, side: THREE.DoubleSide }));
    warmM.position.set(18, 5, 0); warmM.rotation.y = -Math.PI / 2;
    envScene.add(warmM);
    const coolM = new THREE.Mesh(new THREE.PlaneGeometry(20, 8), new THREE.MeshBasicMaterial({ color: 0x93c5fd, side: THREE.DoubleSide }));
    coolM.position.set(-18, 5, 0); coolM.rotation.y = Math.PI / 2;
    envScene.add(coolM);
    ENV_MAP = pmrem.fromScene(envScene, 0.04).texture;
    pmrem.dispose();
  } catch (_) {}
})();

const hemiLight = new THREE.HemisphereLight(0xf6f9ff, 0x7c8a99, 0.82);
scene.add(hemiLight);

const dl = new THREE.DirectionalLight(0xfff9f0, 0.74);
dl.position.set(22, 38, 26);
dl.castShadow = true;
dl.shadow.mapSize.set(2048, 2048);
dl.shadow.camera.near = 5;
dl.shadow.camera.far = 135;
dl.shadow.camera.left = -48;
dl.shadow.camera.right = 48;
dl.shadow.camera.top = 48;
dl.shadow.camera.bottom = -48;
dl.shadow.bias = -0.0005;
scene.add(dl);

const fillLight = new THREE.DirectionalLight(0xc8dcff, 0.25);
fillLight.position.set(-28, 18, -22);
scene.add(fillLight);

const dark = () => {
  const t = document.documentElement.dataset.theme;
  return t ? t === "dark" : matchMedia("(prefers-color-scheme:dark)").matches;
};
function sky() {
  if (typeof applySky === "function") applySky();
  else scene.background = new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue("--sky").trim() || "#dbe8f4");
}

/* ---------- Procedural Canvas Textures ---------- */
function makeTex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy ? R.capabilities.getMaxAnisotropy() : 4);
  return t;
}

const texFloor = makeTex(256, 256, (ctx, w, h) => {
  ctx.fillStyle = "#eef1f6"; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#e7ebf2"; ctx.fillRect(0, 0, w / 2, h / 2); ctx.fillRect(w / 2, h / 2, w / 2, h / 2);
  // Subtle natural stone/terrazzo flecks
  for (let i = 0; i < 220; i++) {
    ctx.fillStyle = i % 2 ? "rgba(148,163,184,0.12)" : "rgba(255,255,255,0.28)";
    ctx.fillRect((i * 53) % w, (i * 97) % h, 3, 2);
  }
  ctx.strokeStyle = "#d1d8e4"; ctx.lineWidth = 2; ctx.strokeRect(0, 0, w, h);
  ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
}, 22, 19);

const texMarble = makeTex(256, 256, (ctx, w, h) => {
  ctx.fillStyle = "#f8fafc"; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(148,163,184,0.22)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo((i * 41) % w, 0);
    ctx.bezierCurveTo((i * 73) % w, h * 0.35, (i * 29 + 60) % w, h * 0.65, (i * 57 + 30) % w, h);
    ctx.stroke();
  }
}, 2, 1);

const texCeiling = makeTex(128, 128, (ctx, w, h) => {
  ctx.fillStyle = "#f1f5f9"; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 3; ctx.strokeRect(1, 1, w - 2, h - 2);
  ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
  ctx.fillStyle = "rgba(148,163,184,.16)";
  for (let i = 0; i < 60; i++) ctx.fillRect((i * 29) % w, (i * 47) % h, 2, 2);
}, 18, 15);

const texWood = makeTex(256, 256, (ctx, w, h) => {
  ctx.fillStyle = "#b88451"; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 8; i++) {
    const y0 = i * 32;
    ctx.fillStyle = i % 2 ? "#ae7b48" : "#c48f5c";
    ctx.fillRect(0, y0, w, 31);
    // Fine oak wood grain streaks
    for (let g = 0; g < 18; g++) {
      ctx.fillStyle = g % 2 ? "rgba(74,40,14,0.10)" : "rgba(255,225,185,0.08)";
      ctx.fillRect(0, y0 + (g * 7) % 30, w, 1.5);
    }
    ctx.fillStyle = "rgba(62,32,12,0.28)";
    ctx.fillRect(0, y0 + 30.5, w, 1.5);
    ctx.fillRect((i * 83 + 29) % w, y0, 2, 32);
  }
}, 4, 3);

const texCarpet = makeTex(128, 128, (ctx, w, h) => {
  ctx.fillStyle = "#bcc5d4"; ctx.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 4) {
    for (let x = 0; x < w; x += 4) {
      ctx.fillStyle = ((x + y) % 8 === 0) ? "rgba(55,68,94,0.11)" : "rgba(255,255,255,0.08)";
      ctx.fillRect(x, y, 2, 2);
    }
  }
  ctx.strokeStyle = "rgba(80,94,120,0.12)";
  ctx.lineWidth = 1;
  ctx.strokeRect(0, 0, w, h);
}, 6, 5);

const texPantry = makeTex(128, 128, (ctx, w, h) => {
  ctx.fillStyle = "#efe5d4"; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#e3d5bf"; ctx.fillRect(0, 0, w / 2, h / 2); ctx.fillRect(w / 2, h / 2, w / 2, h / 2);
  ctx.strokeStyle = "#cbb89b"; ctx.lineWidth = 2; ctx.strokeRect(0, 0, w, h);
}, 5, 4);

const texGrass = makeTex(256, 256, (ctx, w, h) => {
  ctx.fillStyle = "#6ca368"; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 650; i++) {
    const gx0 = (i * 59 + 13) % w;
    const gy0 = (i * 97 + 7) % h;
    ctx.fillStyle = i % 3 === 0 ? "rgba(44,92,48,0.22)" : i % 3 === 1 ? "rgba(136,196,118,0.22)" : "rgba(84,140,78,0.18)";
    ctx.fillRect(gx0, gy0, 2, 6);
  }
}, 32, 32);

const texMonitorUI = makeTex(128, 64, (ctx, w, h) => {
  ctx.fillStyle = "#0f172a"; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#1e293b"; ctx.fillRect(0, 0, 26, h);
  ctx.fillStyle = "#334155"; ctx.fillRect(26, 0, w - 26, 10);
  const cols = ["#38bdf8", "#818cf8", "#34d399", "#fbbf24", "#f472b6"];
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = cols[i % cols.length];
    ctx.fillRect(34, 16 + i * 6, 24 + ((i * 19) % 52), 3);
  }
}, 1, 1);

const texWalkway = makeTex(128, 128, (ctx, w, h) => {
  ctx.fillStyle = "#cfd5de"; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#aeb6c4"; ctx.lineWidth = 3;
  for (let y = 0; y < h; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.stroke();
}, 2, 4);

const texSign = makeTex(512, 96, (ctx, w, h) => {
  ctx.fillStyle = "#1e2433"; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#4f46e5"; ctx.lineWidth = 5; ctx.strokeRect(4, 4, w - 8, h - 8);
  ctx.fillStyle = "#f8fafc"; ctx.font = "bold 40px system-ui,-apple-system,sans-serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("AGENTIC OFFICE", w / 2, h / 2 + 2);
}, 1, 1);

const texChart = makeTex(256, 128, (ctx, w, h) => {
  ctx.fillStyle = "#111827"; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#1e293b"; ctx.fillRect(10, 10, w - 20, h - 20);
  const cols = ["#4f46e5", "#0ea5e9", "#10b981", "#f59e0b", "#a855f7"];
  cols.forEach((c, i) => {
    ctx.fillStyle = c;
    const bh = 28 + ((i * 23 + 19) % 60);
    ctx.fillRect(28 + i * 42, h - 22 - bh, 26, bh);
  });
  ctx.fillStyle = "#94a3b8"; ctx.fillRect(24, 20, 110, 6); ctx.fillRect(24, 32, 70, 4);
}, 1, 1);

/* ---------- Shared Geometries & Material Helpers ---------- */
const GB = new THREE.BoxGeometry(1, 1, 1);
const GSP = new THREE.SphereGeometry(1, 12, 10);
const M = (c, extra) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.72, metalness: 0.06 }, extra || {}));
const matGlass = (c = 0x9ed0f5, op = 0.26) => new THREE.MeshPhysicalMaterial({ color: c, transparent: true, opacity: op, roughness: 0.08, metalness: 0.1, reflectivity: 0.85, clearcoat: 0.8, clearcoatRoughness: 0.08, envMap: ENV_MAP, envMapIntensity: 0.65, depthWrite: false });
const matMetal = (c = 0x2d3444) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: 0.65 });
const matDark = matMetal(0x252b38);
const matFrame = matMetal(0x3a4356);
const matChrome = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.18, metalness: 0.88, envMap: ENV_MAP, envMapIntensity: 0.85 });
const matWallLower = M(0xe6e9f0, { roughness: 0.82 });
const matSkirt = M(0x262c3a, { roughness: 0.6 });

function bx(w, h, d, matOrCol, x, y, z, o, sh = true, parent = scene) {
  const mat = (matOrCol && matOrCol.isMaterial) ? matOrCol : (o ? matGlass(matOrCol, o) : M(matOrCol));
  const m = new THREE.Mesh(GB, mat);
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  if (sh && !mat.transparent) { m.castShadow = true; m.receiveShadow = true; }
  else if (sh) { m.receiveShadow = true; }
  parent.add(m);
  return m;
}

function cyl(rt, rb, h, matOrCol, x, y, z, sh = true, parent = scene) {
  const mat = (matOrCol && matOrCol.isMaterial) ? matOrCol : M(matOrCol);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 14), mat);
  m.position.set(x, y, z);
  if (sh) { m.castShadow = true; m.receiveShadow = true; }
  parent.add(m);
  return m;
}

const LBL = [], OB = [], MS = [];
const ob = (x, z, w, d, m = 0.12) => OB.push([x - w / 2 - m, z - d / 2 - m, x + w / 2 + m, z + d / 2 + m]);
const label = (x, z, t) => {
  const el = document.createElement("div");
  el.className = "rm";
  el.textContent = t;
  $("lbs").appendChild(el);
  LBL.push({ x, y: 0.25, z, el });
};


/* ---------- Custom 3D Sky Dome & Season / Weather System ---------- */
const SKY_PRESETS = {
  day: { name: "Clear Day", top: "#3b82f6", mid: "#93c5fd", bot: "#e0f2fe", sun: "#fef08a", stars: 0, fog: "#dbe8f4", hemi: [0xf6f9ff, 0x7c8a99, 0.85], dir: [0xfff9f0, 0.78] },
  sunset: { name: "Golden Sunset", top: "#1e1b4b", mid: "#c2410c", bot: "#fdba74", sun: "#fde047", stars: 0.2, fog: "#f5c29b", hemi: [0xffedd5, 0x4c1d95, 0.72], dir: [0xffb26b, 0.85] },
  night: { name: "Starry Night", top: "#020617", mid: "#0f172a", bot: "#1e293b", sun: "#e2e8f0", stars: 1.0, fog: "#0f172a", hemi: [0x334155, 0x0f172a, 0.45], dir: [0x93c5fd, 0.35] },
  aurora: { name: "Aurora Borealis", top: "#020617", mid: "#064e3b", bot: "#312e81", sun: "#a7f3d0", stars: 0.85, fog: "#0f1e2e", hemi: [0x34d399, 0x1e1b4b, 0.55], dir: [0x6ee7b7, 0.42] },
  monsoon: { name: "Monsoon Clouds", top: "#1e293b", mid: "#475569", bot: "#94a3b8", sun: null, stars: 0, fog: "#64748b", hemi: [0xcbd5e1, 0x334155, 0.62], dir: [0xdbeafe, 0.38] }
};

let currentSky = localStorage.getItem("ao_sky_preset") || "day";
let customSkyTop = localStorage.getItem("ao_sky_top") || "#1e3a8a";
let customSkyBot = localStorage.getItem("ao_sky_bot") || "#93c5fd";
let currentSeason = localStorage.getItem("ao_season") || "summer";

const skyCanvas = document.createElement("canvas");
skyCanvas.width = 512;
skyCanvas.height = 256;
const skyTex = new THREE.CanvasTexture(skyCanvas);
const skyDome = new THREE.Mesh(
  new THREE.SphereGeometry(155, 32, 20),
  new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, depthWrite: false })
);
scene.add(skyDome);

function drawSkyDome(topCol, midCol, botCol, sunCol, starDensity, isAurora) {
  const ctx = skyCanvas.getContext("2d");
  const w = skyCanvas.width, h = skyCanvas.height;
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, topCol);
  grad.addColorStop(0.48, midCol);
  grad.addColorStop(0.72, botCol);
  grad.addColorStop(1, botCol);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  if (starDensity > 0) {
    for (let i = 0; i < Math.floor(260 * starDensity); i++) {
      const sx = (i * 197 + 31) % w;
      const sy = (i * 89 + 17) % Math.floor(h * 0.55);
      const r = (i % 4 === 0) ? 1.5 : 0.9;
      ctx.fillStyle = `rgba(255,255,255,${0.35 + (i % 6) * 0.1})`;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (isAurora) {
    const ag = ctx.createLinearGradient(0, h * 0.12, w, h * 0.35);
    ag.addColorStop(0, "rgba(16,185,129,0)");
    ag.addColorStop(0.3, "rgba(52,211,153,0.35)");
    ag.addColorStop(0.6, "rgba(139,92,246,0.3)");
    ag.addColorStop(1, "rgba(16,185,129,0)");
    ctx.fillStyle = ag;
    ctx.fillRect(0, h * 0.1, w, h * 0.28);
  }
  if (sunCol) {
    const sg = ctx.createRadialGradient(w * 0.72, h * 0.28, 4, w * 0.72, h * 0.28, 38);
    sg.addColorStop(0, sunCol);
    sg.addColorStop(0.3, sunCol + "88");
    sg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(w * 0.72, h * 0.28, 38, 0, Math.PI * 2);
    ctx.fill();
  }
  // Soft stylized clouds
  ctx.fillStyle = starDensity > 0.5 ? "rgba(148,163,184,0.08)" : "rgba(255,255,255,0.22)";
  for (let i = 0; i < 14; i++) {
    const cx = (i * 73 + 20) % w;
    const cy = h * 0.36 + (i % 4) * 14;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 28 + (i % 3) * 14, 7 + (i % 2) * 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  skyTex.needsUpdate = true;
}

function applySky(presetKey) {
  if (presetKey) {
    currentSky = presetKey;
    localStorage.setItem("ao_sky_preset", currentSky);
  }
  if (currentSky === "custom") {
    drawSkyDome(customSkyTop, customSkyTop, customSkyBot, "#fef08a", 0, false);
    scene.background = new THREE.Color(customSkyBot);
    scene.fog = new THREE.FogExp2(customSkyBot, 0.0022);
  } else {
    const p = SKY_PRESETS[currentSky] || SKY_PRESETS.day;
    drawSkyDome(p.top, p.mid, p.bot, p.sun, p.stars, currentSky === "aurora");
    scene.background = new THREE.Color(p.fog);
    scene.fog = new THREE.FogExp2(p.fog, currentSky === "monsoon" ? 0.0065 : 0.0022);
    if (!roofClosed) {
      hemiLight.color.setHex(p.hemi[0]);
      hemiLight.groundColor.setHex(p.hemi[1]);
      hemiLight.intensity = p.hemi[2];
      dl.color.setHex(p.dir[0]);
      dl.intensity = p.dir[1];
    }
  }
}

/* ---------- Season Weather Particle System (Rain / Snow / Autumn Leaves) ---------- */
const WEATHER_COUNT = 1200;
const weatherGeo = new THREE.BufferGeometry();
const weatherPos = new Float32Array(WEATHER_COUNT * 3);
for (let i = 0; i < WEATHER_COUNT; i++) {
  weatherPos[i * 3] = (Math.random() - 0.5) * 130;
  weatherPos[i * 3 + 1] = Math.random() * 28 + 1;
  weatherPos[i * 3 + 2] = (Math.random() - 0.5) * 120 + 7;
}
weatherGeo.setAttribute("position", new THREE.BufferAttribute(weatherPos, 3));
const weatherMat = new THREE.PointsMaterial({ color: 0xcbd5e1, size: 0.25, transparent: true, opacity: 0.78 });
const weatherPoints = new THREE.Points(weatherGeo, weatherMat);
weatherPoints.visible = false;
scene.add(weatherPoints);

const SEASON_FOLIAGE = []; // populated by outdoorTree() in office-layout.js
let lightningTimer = 6;

function setSeason(seasonKey, silent = false) {
  currentSeason = seasonKey;
  localStorage.setItem("ao_season", seasonKey);

  // Update ground & tree foliage tints
  if (typeof ground !== "undefined") {
    const groundTint = { summer: 0xffffff, monsoon: 0x8fa893, winter: 0xe6eff7, autumn: 0xd9b382 }[seasonKey] || 0xffffff;
    ground.material.color.setHex(groundTint);
  }
  const treePalettes = {
    summer: [0x2f855a, 0x38a169, 0x48bb78],
    monsoon: [0x1e5631, 0x276749, 0x2f855a],
    winter: [0x94b8c8, 0xb8d4e3, 0xe2eef5],
    autumn: [0xb45309, 0xd97706, 0xef4444]
  };
  const pal = treePalettes[seasonKey] || treePalettes.summer;
  SEASON_FOLIAGE.forEach((m, idx) => m.material.color.setHex(pal[idx % pal.length]));

  if (seasonKey === "summer") {
    weatherPoints.visible = false;
    if (currentSky === "monsoon") applySky("day");
  } else if (seasonKey === "monsoon") {
    weatherPoints.visible = true;
    weatherMat.color.setHex(0x93c5fd);
    weatherMat.size = 0.24;
    weatherMat.opacity = 0.72;
    applySky("monsoon");
  } else if (seasonKey === "winter") {
    weatherPoints.visible = true;
    weatherMat.color.setHex(0xffffff);
    weatherMat.size = 0.34;
    weatherMat.opacity = 0.9;
    if (currentSky === "monsoon") applySky("day");
  } else if (seasonKey === "autumn") {
    weatherPoints.visible = true;
    weatherMat.color.setHex(0xf59e0b);
    weatherMat.size = 0.32;
    weatherMat.opacity = 0.85;
    if (currentSky === "monsoon") applySky("sunset");
  }

  const selEl = $("season_sel");
  if (selEl && selEl.value !== seasonKey) selEl.value = seasonKey;
  if (!silent) showToast("Season set to " + seasonKey.charAt(0).toUpperCase() + seasonKey.slice(1));
  if (typeof cur !== "undefined" && cur === "prefs") rPrefs();
}

function updateWeather(dt) {
  if (!weatherPoints.visible) return;
  const arr = weatherGeo.attributes.position.array;
  const isRain = currentSeason === "monsoon";
  const isSnow = currentSeason === "winter";
  const speedY = isRain ? 24 : isSnow ? 2.8 : 3.6;
  const driftX = isRain ? -2.2 : isSnow ? Math.sin(performance.now() * 0.001) * 0.9 : 1.6;
  const roofY = (typeof WALL_H !== "undefined" ? WALL_H : 5.8) + 0.35;
  for (let i = 0; i < WEATHER_COUNT; i++) {
    const ix = i * 3;
    arr[ix] += driftX * dt;
    arr[ix + 1] -= speedY * dt;
    const x = arr[ix], y = arr[ix + 1], z = arr[ix + 2];
    const inMainRoof = x >= -33.4 && x <= 33.4 && z >= -21.4 && z <= 35.4;
    const inCinemaRoof = x >= 32.8 && x <= 57.4 && z >= 0.6 && z <= 15.4;
    const hitClosedRoof = (typeof roofClosed !== "undefined" && roofClosed)
      && y < roofY && (inMainRoof || inCinemaRoof);
    if (y < 0.2 || hitClosedRoof) {
      arr[ix] = (Math.random() - 0.5) * 130;
      arr[ix + 1] = 26 + Math.random() * 4;
      arr[ix + 2] = (Math.random() - 0.5) * 120 + 7;
    }
  }
  weatherGeo.attributes.position.needsUpdate = true;

  // Occasional subtle monsoon lightning flash
  if (isRain && !roofClosed) {
    lightningTimer -= dt;
    if (lightningTimer <= 0) {
      dl.intensity = 2.1;
      setTimeout(() => { if (currentSeason === "monsoon" && !roofClosed) dl.intensity = 0.38; }, 110);
      lightningTimer = 7 + Math.random() * 11;
    }
  }
}
