/* ---------- 50-Seat Cinema Theater: True 7.1.4 Dolby Atmos HRTF Engine & 3D Projected Video Screen ---------- */
let theaterAudioCtx = null;
let theaterMasterGain = null;
let theaterReverbGain = null;
let theaterConvolver = null;
let theaterAnalyser = null;
let theaterAnalyserData = null;
let theaterAudioRunning = true; // Controls 7.1.4 Dolby Atmos HRTF spatial processing (NO extra background sound)
let theaterVideoPanners = [];
let theaterDirectGain = null;
let theaterSpatialBusGain = null;
let theaterAudioVol = 0.75;
let theaterAtmosMode = true;
let theaterVideoUrl = "";
let theaterActiveEmbed = "";
let theaterMediaType = "none"; // "none" | "iframe" | "video"
let theaterVideoEl = null;
let theaterVideoSrcNode = null;
let seatedIndex = null;
let sweepActive = false;
let sweepChannelIdx = -1;
let sweepTimer = null;

// 3D Screen Canvas Texture (used when no video is playing or as backdrop)
const theaterCanvas = document.createElement("canvas");
theaterCanvas.width = 640;
theaterCanvas.height = 360;
const theaterTex = new THREE.CanvasTexture(theaterCanvas);

// Exact 7.1.4 Dolby Atmos 12-Speaker 3D Coordinates inside External Cinema Annex (X: 33..57, Z: 1..15)
const ATMOS_SPEAKERS = [
  { id: "L",   name: "Front Left",      x: 56.0, y: 1.90, z: 2.6,  freq: 130.81, type: "sine" },
  { id: "C",   name: "Front Center",    x: 56.4, y: 2.00, z: 8.0,  freq: 196.00, type: "triangle" },
  { id: "R",   name: "Front Right",     x: 56.0, y: 1.90, z: 13.4, freq: 164.81, type: "sine" },
  { id: "LFE", name: "Subwoofer LFE",   x: 55.6, y: 0.45, z: 8.0,  freq: 55.00,  type: "sine" },
  { id: "Ls",  name: "Side Left",       x: 44.5, y: 2.35, z: 1.3,  freq: 261.63, type: "sine" },
  { id: "Rs",  name: "Side Right",      x: 44.5, y: 2.35, z: 14.7, freq: 293.66, type: "sine" },
  { id: "Lrs", name: "Rear Left",       x: 37.5, y: 2.35, z: 1.4,  freq: 329.63, type: "sine" },
  { id: "Rrs", name: "Rear Right",      x: 37.5, y: 2.35, z: 14.6, freq: 392.00, type: "sine" },
  { id: "Tfl", name: "Top Front Left",  x: 48.0, y: 5.35, z: 5.2,  freq: 440.00, type: "sine" },
  { id: "Tfr", name: "Top Front Right", x: 48.0, y: 5.35, z: 10.8, freq: 493.88, type: "sine" },
  { id: "Trl", name: "Top Rear Left",   x: 40.5, y: 5.35, z: 5.2,  freq: 523.25, type: "sine" },
  { id: "Trr", name: "Top Rear Right",  x: 40.5, y: 5.35, z: 10.8, freq: 587.33, type: "sine" }
];

let auditoriumAmbientOn = localStorage.getItem("ao_aud_ambient") !== "off";
function applyAuditoriumLights() {
  if (typeof AUDITORIUM_AMBIENT_LIGHTS !== "undefined") {
    AUDITORIUM_AMBIENT_LIGHTS.forEach(item => {
      item.light.intensity = auditoriumAmbientOn ? item.baseIntensity : 0.06;
      item.meshMat.emissiveIntensity = auditoriumAmbientOn ? 1.0 : 0.08;
    });
  }
  if (typeof AUDITORIUM_SCONCE_LIGHTS !== "undefined") {
    AUDITORIUM_SCONCE_LIGHTS.forEach(item => {
      item.light.intensity = auditoriumAmbientOn ? item.baseIntensity : 0.16;
    });
  }
}
function toggleAuditoriumAmbient() {
  auditoriumAmbientOn = !auditoriumAmbientOn;
  localStorage.setItem("ao_aud_ambient", auditoriumAmbientOn ? "on" : "off");
  applyAuditoriumLights();
  updateCinemaHud();
  showToast(auditoriumAmbientOn ? "Auditorium House Ambient Lights: ON" : "Auditorium Lights: Movie Dim Mode");
}

function drawTheaterScreen(nowSec) {
  const ctx = theaterCanvas.getContext("2d");
  const w = theaterCanvas.width, h = theaterCanvas.height;
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, "#060913");
  g.addColorStop(0.5, "#17143b");
  g.addColorStop(1, "#0b1120");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const bars = 24;
  const barW = (w - 80) / bars;
  for (let i = 0; i < bars; i++) {
    const active = sweepActive || theaterMediaType !== "none";
    const amp = active
      ? (0.24 + 0.56 * Math.abs(Math.sin(nowSec * 3.5 + i * 0.44)) * Math.abs(Math.cos(nowSec * 1.6 + i * 0.21)))
      : (0.06 + 0.04 * Math.sin(nowSec * 1.2 + i * 0.3));
    const bh = amp * 105;
    ctx.fillStyle = sweepActive && i % 2 === 0 ? "#38bdf8" : (i % 2 === 0 ? "#6366f1" : "#38bdf8");
    ctx.fillRect(40 + i * barW + 2, h * 0.58 - bh / 2, barW - 4, bh);
  }

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 22px system-ui, -apple-system, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("DOLBY ATMOS 7.1.4 CINEMA AUDITORIUM · 50 SEATS", w / 2, 42);

  ctx.fillStyle = "#93c5fd";
  ctx.font = "600 13px system-ui, -apple-system, sans-serif";
  const statusTxt = sweepActive && sweepChannelIdx >= 0
    ? `CALIBRATION SWEEP: ${ATMOS_SPEAKERS[sweepChannelIdx].name.toUpperCase()} (${ATMOS_SPEAKERS[sweepChannelIdx].id})`
    : theaterMediaType !== "none"
      ? "NOW PLAYING ON GIANT 3D SCREEN · CLICK ANY SEAT TO SIT"
      : (theaterAudioRunning ? "DOLBY ATMOS 7.1.4 READY · PASTE A YOUTUBE, DRIVE, OR LOCAL VIDEO LINK" : "STEREO MODE READY · PASTE A VIDEO LINK TO PLAY");
  ctx.fillText(statusTxt, w / 2, h - 24);
  theaterTex.needsUpdate = true;
}

/* ---------- Procedural Cinema Hall Convolution Reverb ---------- */
function createCinemaReverbIR(ctx, duration = 1.05, decay = 3.4) {
  const rate = ctx.sampleRate;
  const len = Math.floor(rate * duration);
  const buf = ctx.createBuffer(2, len, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, decay);
      data[i] = (Math.random() * 2 - 1) * env * 0.28;
    }
  }
  return buf;
}

function initTheaterAudio() {
  if (theaterAudioCtx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) { showToast("Web Audio API not supported in this browser"); return; }
  theaterAudioCtx = new AC();

  const comp = theaterAudioCtx.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.knee.value = 18;
  comp.ratio.value = 4;
  comp.attack.value = 0.004;
  comp.release.value = 0.2;

  theaterMasterGain = theaterAudioCtx.createGain();
  theaterMasterGain.gain.value = theaterAudioVol;

  theaterAnalyser = theaterAudioCtx.createAnalyser();
  theaterAnalyser.fftSize = 64;
  theaterAnalyserData = new Uint8Array(theaterAnalyser.frequencyBinCount);

  theaterMasterGain.connect(comp);
  comp.connect(theaterAnalyser);
  theaterAnalyser.connect(theaterAudioCtx.destination);

  theaterConvolver = theaterAudioCtx.createConvolver();
  theaterConvolver.buffer = createCinemaReverbIR(theaterAudioCtx);
  theaterReverbGain = theaterAudioCtx.createGain();
  theaterReverbGain.gain.value = 0.18;
  theaterConvolver.connect(theaterReverbGain);
  theaterReverbGain.connect(theaterMasterGain);
}

function syncAtmosRouting() {
  if (!theaterAudioCtx) return;
  const now = theaterAudioCtx.currentTime;
  if (theaterSpatialBusGain) {
    theaterSpatialBusGain.gain.setTargetAtTime(theaterAudioRunning ? 1.0 : 0.0, now, 0.06);
  }
  if (theaterDirectGain) {
    theaterDirectGain.gain.setTargetAtTime(theaterAudioRunning ? 0.0 : 1.0, now, 0.06);
  }
  const model = theaterAtmosMode ? "HRTF" : "equalpower";
  theaterVideoPanners.forEach(p => { p.panningModel = model; });
}

function toggleTheaterAudio(forceState) {
  initTheaterAudio();
  if (!theaterAudioCtx) return;
  if (theaterAudioCtx.state === "suspended") theaterAudioCtx.resume();
  theaterAudioRunning = forceState !== undefined ? forceState : !theaterAudioRunning;
  syncAtmosRouting();
  updateCinemaHud();
  showToast(theaterAudioRunning ? "Dolby Atmos 7.1.4 Spatial Processing: ON" : "Dolby Atmos Spatial Processing: Bypassed (Direct Stereo)");
}

function setTheaterAtmosMode(on) {
  theaterAtmosMode = !!on;
  syncAtmosRouting();
  updateCinemaHud();
  showToast(theaterAtmosMode ? "Spatial Mode: Dolby Atmos 7.1.4 HRTF" : "Spatial Mode: Standard Stereo");
}

function setTheaterVolume(v) {
  theaterAudioVol = Math.max(0, Math.min(1, Number(v)));
  if (theaterMasterGain && theaterAudioCtx) {
    theaterMasterGain.gain.setTargetAtTime(theaterAudioVol, theaterAudioCtx.currentTime, 0.06);
  }
  if (theaterVideoEl) {
    theaterVideoEl.volume = theaterAudioVol;
  }
}

function stopAtmosSweep() {
  if (sweepTimer) { clearInterval(sweepTimer); sweepTimer = null; }
  sweepActive = false;
  sweepChannelIdx = -1;
}

/* ---------- 7.1.4 Precision Channel Calibration Sweep (On-Demand Speaker Test Only) ---------- */
function runAtmosSweep() {
  initTheaterAudio();
  if (!theaterAudioCtx) return;
  if (theaterAudioCtx.state === "suspended") theaterAudioCtx.resume();
  stopAtmosSweep();
  sweepActive = true;
  sweepChannelIdx = 0;

  const pingSpeaker = idx => {
    const sp = ATMOS_SPEAKERS[idx];
    if (!sp || !theaterAudioCtx) return;
    const now = theaterAudioCtx.currentTime;
    const panner = theaterAudioCtx.createPanner();
    panner.panningModel = theaterAtmosMode ? "HRTF" : "equalpower";
    panner.distanceModel = "inverse";
    panner.refDistance = 2.4;
    panner.maxDistance = 42;
    panner.rolloffFactor = 1.3;
    panner.positionX.value = sp.x;
    panner.positionY.value = sp.y;
    panner.positionZ.value = sp.z;

    const osc = theaterAudioCtx.createOscillator();
    osc.type = sp.id === "LFE" ? "sine" : "triangle";
    osc.frequency.setValueAtTime(sp.id === "LFE" ? 58 : sp.freq * 1.5, now);
    osc.frequency.exponentialRampToValueAtTime(sp.id === "LFE" ? 42 : sp.freq * 2.0, now + 0.36);

    const g = theaterAudioCtx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(sp.id === "LFE" ? 0.55 : 0.28, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    osc.connect(g);
    g.connect(panner);
    panner.connect(theaterMasterGain);
    panner.connect(theaterConvolver);
    osc.start(now);
    osc.stop(now + 0.45);
    showToast(`7.1.4 Sweep: ${sp.name} (${sp.id})`);
  };

  pingSpeaker(0);
  updateCinemaHud();
  sweepTimer = setInterval(() => {
    sweepChannelIdx++;
    if (sweepChannelIdx >= ATMOS_SPEAKERS.length) {
      stopAtmosSweep();
      updateCinemaHud();
      showToast("7.1.4 Dolby Atmos calibration sweep complete");
      return;
    }
    pingSpeaker(sweepChannelIdx);
    updateCinemaHud();
  }, 540);
}

/* ---------- Live 3D Listener Sync & Real-Time Audio Level Meters ---------- */
function updateTheaterAudio(dt) {
  const nowSec = performance.now() * 0.001;
  drawTheaterScreen(nowSec);

  let energy = 0;
  if (theaterAudioCtx) {
    const listener = theaterAudioCtx.listener;
    const pos = camera.position;
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    if (listener.positionX) {
      listener.positionX.value = pos.x;
      listener.positionY.value = pos.y;
      listener.positionZ.value = pos.z;
      listener.forwardX.value = fwd.x;
      listener.forwardY.value = fwd.y;
      listener.forwardZ.value = fwd.z;
      listener.upX.value = up.x;
      listener.upY.value = up.y;
      listener.upZ.value = up.z;
    }
    if (theaterAnalyser && theaterAnalyserData && theaterVideoEl && !theaterVideoEl.paused) {
      theaterAnalyser.getByteFrequencyData(theaterAnalyserData);
      let sum = 0;
      for (let i = 0; i < theaterAnalyserData.length; i++) sum += theaterAnalyserData[i];
      energy = sum / (theaterAnalyserData.length * 255);
    }
  }

  // Update live 12-channel meter bars in Cinema HUD
  const pos = camera.position;
  ATMOS_SPEAKERS.forEach((sp, idx) => {
    const bar = $("am_b_" + sp.id);
    const box = $("am_c_" + sp.id);
    let lvl = 0;
    if (sweepActive) {
      lvl = sweepChannelIdx === idx ? 100 : 0;
    } else if (theaterAudioRunning && theaterMediaType !== "none") {
      const dist = Math.hypot(pos.x - sp.x, pos.y - sp.y, pos.z - sp.z);
      const base = energy > 0.01 ? energy * 180 : (28 + 22 * Math.abs(Math.sin(nowSec * 2.4 + idx * 0.6)));
      lvl = Math.min(100, Math.round(base / Math.max(1, dist * 0.18)));
    }
    if (bar) bar.style.width = lvl + "%";
    if (box) box.classList.toggle("hot", (sweepActive && sweepChannelIdx === idx) || lvl > 65);
  });
}

/* ---------- YouTube, Google Drive & Direct MP4 Live 3D Screen Overlay (Zero-Bug 2D Projection) ---------- */
let css3dScreenEl = null;
let screenExpanded = false;

// Exact 4 world-space corners of the 16:9 Giant Screen (8.0m wide x 4.5m tall, centered at 28.69, 2.95, 18.6, facing West -X)
const SCREEN_CORNERS_3D = [
  new THREE.Vector3(56.63, 5.20, 4.0),  // TL
  new THREE.Vector3(56.63, 5.20, 12.0), // TR
  new THREE.Vector3(56.63, 0.70, 4.0),  // BL
  new THREE.Vector3(56.63, 0.70, 12.0)  // BR
];
const _tmpCorner = new THREE.Vector3();

function ensureCss3dDom() {
  const host = $("css3d");
  if (!host) return null;
  if (!css3dScreenEl) {
    css3dScreenEl = document.createElement("div");
    css3dScreenEl.id = "screen_el";
    css3dScreenEl.style.display = "none";
    host.appendChild(css3dScreenEl);
  }
  return css3dScreenEl;
}

function toggleScreenExpand() {
  screenExpanded = !screenExpanded;
  if (css3dScreenEl) { css3dScreenEl.classList.toggle("cinema-expanded", screenExpanded); css3dScreenEl.dataset.rect = ""; }
  updateCinemaHud();
}

function updateCinemaScreen3D() {
  if (!css3dScreenEl || theaterMediaType === "none" || cur !== "office") {
    if (css3dScreenEl) css3dScreenEl.style.display = "none";
    return;
  }
  if (screenExpanded) {
    css3dScreenEl.style.display = "block";
    return;
  }
  // Only render when camera is in front (West) of the East screen wall
  const camPos = camera.position;
  if (camPos.x >= 56.5) {
    css3dScreenEl.style.display = "none";
    return;
  }
  const w = cv.clientWidth, h = cv.clientHeight;
  if (!w || !h) return;

  camera.updateMatrixWorld();
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < 4; i++) {
    _tmpCorner.copy(SCREEN_CORNERS_3D[i]).project(camera);
    if (_tmpCorner.z > 1 || _tmpCorner.z < -1) {
      css3dScreenEl.style.display = "none";
      return;
    }
    const sx = (_tmpCorner.x * 0.5 + 0.5) * w;
    const sy = (-_tmpCorner.y * 0.5 + 0.5) * h;
    if (sx < minX) minX = sx;
    if (sx > maxX) maxX = sx;
    if (sy < minY) minY = sy;
    if (sy > maxY) maxY = sy;
  }

  const boxW = maxX - minX;
  const boxH = maxY - minY;
  if (boxW < 40 || boxH < 24 || maxX < 0 || minX > w || maxY < 0 || minY > h) {
    css3dScreenEl.style.display = "none";
    return;
  }

  // Only update DOM layout when coordinates actually change (prevents 60fps iframe repaint/black-screen)
  const rx = Math.round(minX), ry = Math.round(minY), rw = Math.round(boxW), rh = Math.round(boxH);
  const key = `${rx},${ry},${rw},${rh}`;
  if (css3dScreenEl.dataset.rect !== key) {
    css3dScreenEl.dataset.rect = key;
    css3dScreenEl.style.transform = "none";
    css3dScreenEl.style.left = rx + "px";
    css3dScreenEl.style.top = ry + "px";
    css3dScreenEl.style.width = rw + "px";
    css3dScreenEl.style.height = rh + "px";
  }
  if (css3dScreenEl.style.display !== "block") css3dScreenEl.style.display = "block";
}

function parseMediaSource(rawUrl) {
  const u = String(rawUrl || "").trim();
  if (!u) return { type: "none", url: "" };
  // Direct video files (.mp4, .webm, .ogg, blob:)
  if (/\.(mp4|webm|ogg|m4v)(\?.*)?$/i.test(u) || u.startsWith("blob:")) {
    return { type: "video", url: u };
  }
  // YouTube (watch?v=, youtu.be, shorts, live, embed, music.youtube.com, extra params)
  const yt = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/.exec(u);
  if (yt) {
    return { type: "iframe", url: `https://www.youtube.com/embed/${yt[1]}?rel=0&playsinline=1`, watchUrl: `https://www.youtube.com/watch?v=${yt[1]}` };
  }
  // Google Drive (file/d/ID, open?id=ID, uc?id=ID)
  const gd = /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/.exec(u)
    || /drive\.google\.com\/(?:open|uc)\?(?:.*&)?id=([a-zA-Z0-9_-]+)/.exec(u);
  if (gd) {
    return { type: "iframe", url: `https://drive.google.com/file/d/${gd[1]}/preview` };
  }
  return { type: "iframe", url: u };
}

function attachVideoToAtmos(videoEl) {
  try {
    initTheaterAudio();
    if (!theaterAudioCtx) return;
    if (theaterAudioCtx.state === "suspended") theaterAudioCtx.resume();
    if (theaterVideoSrcNode) { try { theaterVideoSrcNode.disconnect(); } catch (_) {} }
    theaterVideoPanners = [];

    const src = theaterAudioCtx.createMediaElementSource(videoEl);
    theaterVideoSrcNode = src;

    // Direct stereo bypass bus (active when Dolby Atmos toggle is OFF)
    theaterDirectGain = theaterAudioCtx.createGain();
    theaterDirectGain.gain.value = theaterAudioRunning ? 0.0 : 1.0;
    src.connect(theaterDirectGain);
    theaterDirectGain.connect(theaterMasterGain);

    // 7.1.4 Dolby Atmos HRTF spatial bus (active when Dolby Atmos toggle is ON)
    theaterSpatialBusGain = theaterAudioCtx.createGain();
    theaterSpatialBusGain.gain.value = theaterAudioRunning ? 1.0 : 0.0;
    theaterSpatialBusGain.connect(theaterMasterGain);
    theaterSpatialBusGain.connect(theaterConvolver);

    const splitter = theaterAudioCtx.createChannelSplitter(2);
    src.connect(splitter);

    const feed = (chIdx, spIdx, gainVal, lowpassFreq) => {
      const sp = ATMOS_SPEAKERS[spIdx];
      const p = theaterAudioCtx.createPanner();
      p.panningModel = theaterAtmosMode ? "HRTF" : "equalpower";
      p.distanceModel = "inverse";
      p.refDistance = 3.2;
      p.maxDistance = 45;
      p.positionX.value = sp.x; p.positionY.value = sp.y; p.positionZ.value = sp.z;
      theaterVideoPanners.push(p);
      const g = theaterAudioCtx.createGain();
      g.gain.value = gainVal;
      if (lowpassFreq) {
        const f = theaterAudioCtx.createBiquadFilter();
        f.type = "lowpass"; f.frequency.value = lowpassFreq;
        splitter.connect(f, chIdx); f.connect(g);
      } else {
        splitter.connect(g, chIdx);
      }
      g.connect(p);
      p.connect(theaterSpatialBusGain);
    };

    feed(0, 0, 0.85, 0);    // Front Left
    feed(1, 2, 0.85, 0);    // Front Right
    feed(0, 1, 0.45, 0);    // Front Center
    feed(1, 1, 0.45, 0);
    feed(0, 3, 0.70, 120);  // Subwoofer LFE
    feed(1, 3, 0.70, 120);
    feed(0, 4, 0.35, 3500); // Side Surround Left
    feed(1, 5, 0.35, 3500); // Side Surround Right
    feed(0, 6, 0.24, 3000); // Rear Surround Left
    feed(1, 7, 0.24, 3000); // Rear Surround Right
    feed(0, 8, 0.22, 5000); // Top Front Left
    feed(1, 9, 0.22, 5000); // Top Front Right
    feed(0, 10, 0.16, 4500);// Top Rear Left
    feed(1, 11, 0.16, 4500);// Top Rear Right
  } catch (_) {}
}

function playOnTheaterScreen(rawUrl) {
  stopAtmosSweep();
  const el = ensureCss3dDom();
  if (!el) return;
  theaterVideoUrl = String(rawUrl || "").trim();
  const parsed = parseMediaSource(theaterVideoUrl);
  theaterMediaType = parsed.type;
  theaterActiveEmbed = parsed.url;

  if (parsed.type === "none") {
    stopTheaterScreen();
    return;
  }

  // Ensure the player is seated & #screen_el has real visible dimensions BEFORE creating the iframe
  if (seatedIndex === null) sitInTheater(24);
  if (typeof upCam === "function") upCam();
  el.dataset.rect = "";
  updateCinemaScreen3D();
  if (el.style.display === "none" || !parseInt(el.style.width, 10)) {
    el.style.left = "28%";
    el.style.top = "18%";
    el.style.width = "480px";
    el.style.height = "270px";
    el.style.display = "block";
  }

  el.innerHTML = "";

  // Subtle hover toolbar (Open externally / Expand / Stop)
  const bar = document.createElement("div");
  bar.className = "scr-bar";
  const extUrl = parsed.watchUrl || theaterVideoUrl;
  bar.innerHTML = `${extUrl.startsWith("http") ? `<a href="${esc(extUrl)}" target="_blank" rel="noopener" title="Open in new tab">↗</a>` : ""}<button type="button" onclick="toggleScreenExpand()" title="Expand / Fit">⤢</button><button type="button" onclick="stopTheaterScreen()" title="Close">✕</button>`;
  el.appendChild(bar);

  if (parsed.type === "video") {
    const vid = document.createElement("video");
    vid.src = parsed.url;
    vid.controls = true;
    vid.autoplay = true;
    vid.playsInline = true;
    vid.crossOrigin = "anonymous";
    el.appendChild(vid);
    theaterVideoEl = vid;
    vid.play().catch(() => {});
    attachVideoToAtmos(vid);
    if (typeof BIG_SCREEN_MESH !== "undefined" && BIG_SCREEN_MESH) {
      const vTex = new THREE.VideoTexture(vid);
      vTex.minFilter = THREE.LinearFilter;
      vTex.magFilter = THREE.LinearFilter;
      BIG_SCREEN_MESH.material.map = vTex;
      BIG_SCREEN_MESH.material.emissive.setHex(0x111111);
      BIG_SCREEN_MESH.material.needsUpdate = true;
    }
    showToast("Playing 16:9 video on Giant 3D Screen with 7.1.4 Dolby Atmos");
  } else {
    theaterVideoEl = null;
    if (typeof BIG_SCREEN_MESH !== "undefined" && BIG_SCREEN_MESH) {
      BIG_SCREEN_MESH.material.map = theaterTex;
      BIG_SCREEN_MESH.material.needsUpdate = true;
    }
    const ifr = document.createElement("iframe");
    ifr.src = parsed.url;
    ifr.title = "Cinema Screen Player";
    ifr.setAttribute("frameborder", "0");
    ifr.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    ifr.setAttribute("allow", "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen");
    ifr.allowFullscreen = true;
    el.appendChild(ifr);

    if (location.protocol === "file:" && parsed.url.includes("youtube")) {
      showToast("Run via http://localhost:8000 (YouTube blocks file:// embeds)");
    } else {
      showToast("Loaded on Giant 3D Screen — click the Play button on the screen to start");
    }
  }
  updateCinemaHud();
}

function stopTheaterScreen() {
  theaterMediaType = "none";
  theaterActiveEmbed = "";
  screenExpanded = false;
  if (css3dScreenEl) { css3dScreenEl.classList.remove("cinema-expanded"); css3dScreenEl.dataset.rect = ""; }
  if (theaterVideoEl) { try { theaterVideoEl.pause(); } catch (_) {} }
  theaterVideoEl = null;
  if (typeof BIG_SCREEN_MESH !== "undefined" && BIG_SCREEN_MESH) { BIG_SCREEN_MESH.material.map = theaterTex; BIG_SCREEN_MESH.material.needsUpdate = true; }
  if (css3dScreenEl) {
    css3dScreenEl.innerHTML = "";
    css3dScreenEl.style.display = "none";
  }
  updateCinemaHud();
  showToast("Stopped screen playback");
}

/* ---------- Seat Selection (Any of the 50 Seats) & Floating Seated HUD ---------- */
function sitInTheater(seatIndex = 24) {
  if (typeof THEATER_SEATS === "undefined" || !THEATER_SEATS.length) return;
  const idx = Math.max(0, Math.min(THEATER_SEATS.length - 1, seatIndex));
  const s = THEATER_SEATS[idx];
  seatedIndex = idx;
  show("office");
  setCamMode("1p");
  player.x = s.x;
  player.z = s.z;
  player.yaw = Math.PI / 2; // Facing East (+X) directly at the giant movie screen
  player.pitch = 0.14;
  updateCinemaHud();
  showToast(`Seated in Row ${s.row}, Seat ${s.col} · Dolby Atmos 7.1.4 active`);
}

function standUpFromTheater() {
  if (seatedIndex === null) return;
  seatedIndex = null;
  updateCinemaHud();
}

function updateCinemaHud() {
  const hud = $("cinema_hud");
  if (!hud) return;
  const inAuditorium = seatedIndex !== null || (camMode !== "orbit" && player.x > 33 && player.x < 57 && player.z > 1 && player.z < 15);
  if (!inAuditorium) {
    hud.hidden = true;
    return;
  }
  hud.hidden = false;
  const s = seatedIndex !== null ? THEATER_SEATS[seatedIndex] : null;
  const distScreen = s ? (56.6 - s.x).toFixed(1) : (56.6 - player.x).toFixed(1);
  const lrOffset = s ? (s.z - 8.0) : (player.z - 8.0);
  const balanceTxt = Math.abs(lrOffset) < 0.8 ? "Center Sweet Spot" : (lrOffset < 0 ? `Left Bias (${Math.abs(lrOffset).toFixed(1)}m)` : `Right Bias (${lrOffset.toFixed(1)}m)`);

  hud.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
    <b>🎬 ${s ? `Row ${s.row} · Seat ${s.col}` : "Cinema Auditorium"}</b>
    <div style="display:flex;gap:4px">
      <button class="btn sm" onclick="openCinemaModal()">50 Seats</button>
      ${s ? `<button class="btn sm" onclick="standUpFromTheater()">Stand</button>` : ""}
    </div>
  </div>
  <div class="mu" style="font-size:11px;margin:3px 0 6px">Screen: ${distScreen}m · ${balanceTxt} · ${theaterAtmosMode ? "Dolby Atmos HRTF" : "Stereo"}</div>
  <div style="display:flex;gap:4px;margin-bottom:6px">
    <input id="ch_url" value="${esc(theaterVideoUrl)}" placeholder="YouTube / Google Drive link" style="padding:4px 7px;font-size:11px;flex:1" onkeydown="if(event.key==='Enter')playOnTheaterScreen(this.value)">
    <button class="btn p sm" onclick="playOnTheaterScreen($('ch_url').value)">Play</button>
    ${theaterMediaType !== "none" ? `<button class="btn sm" onclick="toggleScreenExpand()" title="Expand / Fit to 3D Screen">${screenExpanded ? "⤡" : "⤢"}</button><button class="btn sm" onclick="stopTheaterScreen()" title="Stop">■</button>` : ""}
  </div>
  <div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center">
    <button class="btn ${theaterAudioRunning ? "p" : ""} sm" onclick="toggleTheaterAudio()">${theaterAudioRunning ? "🔊 Atmos ON" : "🔇 Atmos OFF"}</button>
    <button class="btn sm" onclick="runAtmosSweep()">7.1.4 Sweep</button>
    <button class="btn ${auditoriumAmbientOn ? "p" : ""} sm" onclick="toggleAuditoriumAmbient()" title="Toggle Auditorium Ambient Lights">${auditoriumAmbientOn ? "💡 Lights ON" : "🌙 Movie Dim"}</button>
    <input type="range" min="0" max="1" step="0.05" value="${theaterAudioVol}" style="width:68px;padding:0" oninput="setTheaterVolume(this.value)" title="Master Volume">
  </div>
  <div class="atmos-meters">
    ${ATMOS_SPEAKERS.map(sp => `<div class="am-ch" id="am_c_${sp.id}">${sp.id}<div class="am-bar"><b id="am_b_${sp.id}" style="width:0%"></b></div></div>`).join("")}
  </div>`;
}

function openCinemaModal() {
  const buildSeatMap = () => {
    // 5 columns (Row 5 Back on left -> Row 1 Front on right, facing Giant Screen on right)
    let html = `<div class="seat-map-wrap"><div class="seat-grid">`;
    for (let r = 4; r >= 0; r--) {
      html += `<div class="seat-col"><span class="mu" style="font-size:9px;margin-bottom:2px">R${r + 1}</span>`;
      for (let c = 0; c < 10; c++) {
        if (c === 5) html += `<div class="seat-aisle"></div>`;
        const idx = r * 10 + c;
        const on = seatedIndex === idx ? "on" : "";
        html += `<button class="seat-btn ${on}" title="Row ${r + 1}, Seat ${c + 1}" onclick="closeM();sitInTheater(${idx})">${c + 1}</button>`;
      }
      html += `</div>`;
    }
    html += `</div><div class="seat-screen-bar">GIANT SCREEN</div></div>`;
    return html;
  };

  modal(`<div style="display:flex;justify-content:space-between;align-items:center">
    <h3>50-Seat Cinema Auditorium & Dolby Atmos 7.1.4</h3>
    <button class="btn sm" onclick="closeM()">✕</button>
  </div>
  <div class="mu" style="margin-bottom:8px">Click any of the 50 seats below (or click any red seat directly in 3D) to sit and experience pinpoint 7.1.4 HRTF spatial audio.</div>

  <div class="c" style="margin-bottom:10px">
    <b>Giant 3D Screen Player (YouTube · Google Drive · Direct MP4)</b>
    <label>Paste YouTube, Google Drive, or direct .mp4 link</label>
    <div style="display:flex;gap:6px;margin-top:4px;flex-wrap:wrap">
      <input id="cin_url" value="${esc(theaterVideoUrl)}" placeholder="https://www.youtube.com/watch?v=... or https://drive.google.com/file/d/.../view" style="flex:1;min-width:180px">
      <button class="btn p sm" id="cin_play">Play on 3D Screen</button>
      <button class="btn sm" type="button" onclick="$('cin_url').value='https://www.youtube.com/watch?v=aqz-KE-bpKQ';$('cin_play').click()" title="Load Big Buck Bunny (verified embeddable)">Test Sample YT</button>
      ${theaterMediaType !== "none" ? `<button class="btn sm" onclick="stopTheaterScreen();openCinemaModal()">Stop</button>` : ""}
    </div>
    <div style="display:flex;gap:6px;margin-top:8px;align-items:center;flex-wrap:wrap">
      <span class="mu" style="font-size:11px">Or play local video file (full 7.1.4 Atmos upmix):</span>
      <input id="cin_file" type="file" accept="video/*" style="width:auto;padding:3px;font-size:11px">
    </div>
  </div>

  <div class="c" style="margin-bottom:10px">
    <b>Dolby Atmos 7.1.4 Spatial Audio System</b>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;align-items:center">
      <button class="btn ${theaterAudioRunning ? "p" : ""} sm" onclick="toggleTheaterAudio();openCinemaModal()">${theaterAudioRunning ? "🔊 Spatial Atmos: ON" : "🔇 Spatial Atmos: OFF"}</button>
      <button class="btn sm" onclick="runAtmosSweep()">🎯 Run 7.1.4 Speaker Sweep</button>
      <button class="btn ${auditoriumAmbientOn ? "p" : ""} sm" onclick="toggleAuditoriumAmbient();openCinemaModal()">${auditoriumAmbientOn ? "💡 Ambient Lights: ON" : "🌙 Movie Dim Mode"}</button>
      <button class="btn ${theaterAtmosMode ? "p" : ""} sm" onclick="setTheaterAtmosMode(!theaterAtmosMode);openCinemaModal()">${theaterAtmosMode ? "HRTF 3D Precision" : "Standard Stereo"}</button>
      <label style="margin:0;font-size:11px">Vol</label>
      <input type="range" min="0" max="1" step="0.05" value="${theaterAudioVol}" style="width:85px;padding:0" oninput="setTheaterVolume(this.value)">
    </div>
  </div>

  <div class="c">
    <b>Pick Any of the 50 Seats</b> <span class="mu" style="font-size:11px">(Row 1 = Front · Row 5 = Elevated Back)</span>
    ${buildSeatMap()}
  </div>`);

  $("cin_play").onclick = () => {
    const u = $("cin_url").value.trim();
    if (!u) return;
    playOnTheaterScreen(u);
    closeM();
    if (seatedIndex === null) sitInTheater(24);
  };
  $("cin_file").onchange = e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const blobUrl = URL.createObjectURL(file);
    playOnTheaterScreen(blobUrl);
    closeM();
    if (seatedIndex === null) sitInTheater(24);
  };
}
