/* ---------- Simulation Loop + Real-Time Anti-Overlap Physics ---------- */
function sim(dt) {
  const simMin = tickClock(dt);          // simulated minutes elapsed this frame (0 when paused)
  const wm = walkMul(), mdt = dt * wm;   // agents walk faster when the clock runs faster
  bm = {};

  // Live-AI tasks keep their own stage log; simulated tasks are driven by the realism engine
  T.forEach(t => {
    if (!t.real) return;
    if (!t.err && t.phase !== "done" && !t.done) t.w += dt;
    const s = stg(t);
    if (s !== t.ls) {
      t.ls = s;
      hist(t, ["Queued", "Started working, delegated to team", "Output generated", "Manager review", "Ready for your acceptance", "Completed"][s]);
    }
  });
  realBusy();
  realismTick(simMin, dt);

  A.forEach(a => {
    if (a.state === "off") { a._mv = false; a._sit = false; return; }
    const w = bm[a.id];
    a.busy = !!w;
    if (w && !a.lock) {
      if (a.state === "available") a.state = "working";
      else if (["break", "social", "pantry"].includes(a.state)) home(a);
      if (a.state === "working") a.act = w;
    } else if (a.state === "working" && !w) {
      if (a.t > 0) a.t -= simMin;
      if (a.t <= 0) { a.state = "available"; a.act = "Available for work"; a.idle = rnd(30, 90); }
    }

    const P = a.path;
    let mv = false;
    if (P && P.length) {
      let budget = 3.2 * mdt;
      while (P.length && budget > 1e-4) {
        const dx = P[0][0] - a.x, dz = P[0][1] - a.z, d = Math.hypot(dx, dz);
        if (d < 0.14) { P.shift(); continue; }
        const s = Math.min(d, budget);
        a.x += dx / d * s; a.z += dz / d * s; budget -= s;
        a.m.rotation.y = Math.atan2(dx, dz);
        mv = true;
      }
      if (!mv && P.length && budget > 0) mv = true;
    } else if (a.state === "walking" && a.dest) {
      const D = a.dest; a.dest = null;
      if (D.f !== undefined) a.m.rotation.y = D.f;
      if (D.st === "home") {
        a.x = a.hx; a.z = a.hz;
        a.lock = false; a.lunching = false;
        a.state = a.busy ? "working" : "available";
        a.act = a.busy ? bm[a.id] : "Available for work";
        a.idle = rnd(40, 110);
      } else if (D.st === "leave") {
        finishLeave(a);
      } else {
        a.state = D.st; a.act = D.act; a.t = D.dur || 12;
      }
    } else if (["break", "social", "pantry", "meeting"].includes(a.state)) {
      a.t -= simMin;
      if (a.t <= 0) home(a);
    } else if (a.state === "available" && !a.busy) {
      a.idle -= simMin;
      if (a.idle < 0) {
        const rKey = a.en < 60 ? pk(["pantry", "lounge"]) : pk(["pantry", "lounge", "play"]);
        const slot = claimSlot(a, rKey);
        a.idle = rnd(90, 240);
        if (slot) {
          const rm = ROOM_SLOTS[rKey];
          if (!sendTo(a, slot, { st: rm.st === "working" ? "social" : rm.st, act: rm.act, dur: rnd(8, 18), f: slot.f }, "Heading to " + rm.n)) releaseSlot(a);
        }
      }
    }
    a._mv = mv;
    a._sit = !mv && ["working", "available", "meeting"].includes(a.state);
  });

  // Real-time anti-overlap separation (pure radial push + priority yield, zero circling torque)
  const AGENT_RAD = 0.34;
  for (let i = 0; i < A.length; i++) {
    const a = A[i];
    if (a._ghost > 0) a._ghost = Math.max(0, a._ghost - dt);
    if (a._sit || a.state === "off") continue;

    for (let j = i + 1; j < A.length; j++) {
      const b = A[j];
      if (b.state === "off" || a._ghost > 0 || b._ghost > 0) continue;
      // Tighter personal space while passing each other in aisles/doorways
      const minSep = (a._mv && b._mv) ? 0.68 : 0.86;
      const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz);
      if (d < minSep) {
        const nx = d > 1e-4 ? dx / d : Math.cos(i * 1.7);
        const nz = d > 1e-4 ? dz / d : Math.sin(i * 1.7);
        const overlap = minSep - d;
        if (b._sit) {
          a.x += nx * overlap * 0.75;
          a.z += nz * overlap * 0.75;
        } else if (a._mv && b._mv) {
          // Higher-priority (lower id) holds course; lower-priority yields softly
          const push = overlap * 0.38;
          a.x += nx * push * 0.35;
          a.z += nz * push * 0.35;
          b.x -= nx * push * 0.65;
          b.z -= nz * push * 0.65;
        } else {
          const push = overlap * 0.45;
          a.x += nx * push;
          a.z += nz * push;
          b.x -= nx * push;
          b.z -= nz * push;
        }
      }
    }

    if (camMode !== "orbit" && !(a._ghost > 0)) {
      const dx = a.x - player.x, dz = a.z - player.z, d = Math.hypot(dx, dz);
      if (d < 0.95) {
        const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0;
        const push = (0.95 - d) * 0.6;
        a.x += nx * push;
        a.z += nz * push;
      }
    }

    const nearDesk = Math.hypot(a.x - a.hx, a.z - a.hz) < 0.85;
    if (!nearDesk) resolveObstacles(a, AGENT_RAD);

    // Progress-based deadlock & circling detector (tracks distance to current waypoint)
    if (a._mv && a.path && a.path.length) {
      const wp = a.path[0];
      const distWp = Math.hypot(wp[0] - a.x, wp[1] - a.z);
      if (a._bestWpDist === undefined || distWp < a._bestWpDist - 0.08) {
        a._bestWpDist = distWp;
        a._stuck = 0;
      } else {
        a._stuck = (a._stuck || 0) + mdt;
        if (a._stuck > 0.9) {
          // Temporarily phase through other agents so any crowd knot dissolves cleanly
          a._ghost = 1.4;
          a._stuck = 0;
          a._bestWpDist = undefined;
          const target = a.path[a.path.length - 1];
          if (target) {
            const newPath = findPath(a.x, a.z, target[0], target[1]);
            if (newPath.length) a.path = newPath;
          }
        }
      }
    } else {
      a._stuck = 0;
      a._bestWpDist = undefined;
    }
  }

  // Smoothly slide room doors open along their overhead track when any agent or the player approaches
  if (typeof DOORS !== "undefined") {
    DOORS.forEach(door => {
      let open = (camMode !== "orbit" && Math.hypot(player.x - door.x, player.z - door.z) < 2.7);
      if (!open) {
        for (let i = 0; i < A.length; i++) {
          if (A[i].state !== "off" && Math.hypot(A[i].x - door.x, A[i].z - door.z) < 2.5) { open = true; break; }
        }
      }
      const targetOffset = open ? door.maxSlide : 0;
      door.offset += (targetOffset - door.offset) * Math.min(1, dt * 8);
      if (door.axis === "z") door.panel.position.z = door.baseZ + door.slideDir * door.offset;
      else door.panel.position.x = door.baseX + door.slideDir * door.offset;
    });
  }

  const tSecNow = performance.now() * 0.001;
  A.forEach(a => {
    if (a.state === "off") return;
    a.m.scale.y = 1;
    if (a._mv) {
      a._walkPhase = (a._walkPhase || 0) + dt * 9.2 * Math.min(2.2, wm);
      a.m.position.set(a.x, 0, a.z);
      if (typeof animateHumanoid === "function") animateHumanoid(a.m, "walk", a._walkPhase, tSecNow, false);
    } else if (a._sit) {
      a.m.position.set(a.x, 0, a.z);
      if (typeof animateHumanoid === "function") animateHumanoid(a.m, "sit", 0, tSecNow, a.state === "working");
    } else {
      a.m.position.set(a.x, 0, a.z);
      if (typeof animateHumanoid === "function") animateHumanoid(a.m, "idle", 0, tSecNow, false);
    }
  });
}

/* ---------- Camera & Pointer Input ---------- */
const cam = { th: 0.68, ph: 0.94, r: 66, t: new THREE.Vector3(0, 0, 7) };
let sel = null, follow = false;

function upCam() {
  if (camMode === "1p") {
    const eyeY = (typeof seatedIndex !== "undefined" && seatedIndex !== null && THEATER_SEATS[seatedIndex]) ? (1.18 + THEATER_SEATS[seatedIndex].riserH) : 1.52;
    const dx = Math.sin(player.yaw) * Math.cos(player.pitch);
    const dy = Math.sin(player.pitch);
    const dz = Math.cos(player.yaw) * Math.cos(player.pitch);
    camera.position.set(player.x, eyeY, player.z);
    camera.lookAt(player.x + dx, eyeY + dy, player.z + dz);
    return;
  }
  if (camMode === "3p") {
    const dist = player.camDist;
    let cx = player.x - Math.sin(player.yaw) * dist;
    let cz = player.z - Math.cos(player.yaw) * dist;
    let cy = 1.55 + Math.max(0.45, dist * 0.32) - Math.sin(player.pitch) * dist * 0.6;
    cy = Math.max(0.85, Math.min(roofClosed ? (WALL_H - 0.35) : 10.5, cy));
    if (roofClosed) {
      const inAnnex = player.x > 32.5 && player.z > 0.5 && player.z < 15.5;
      cx = Math.max(-32.2, Math.min(inAnnex ? 56.2 : 32.2, cx));
      cz = Math.max(inAnnex ? 1.5 : -20.2, Math.min(inAnnex ? 14.5 : 34.2, cz));
    }
    camera.position.lerp(new THREE.Vector3(cx, cy, cz), 0.22);
    camera.lookAt(player.x, 1.3, player.z);
    return;
  }
  const s = Math.sin(cam.ph);
  camera.position.set(cam.t.x + cam.r * s * Math.sin(cam.th), cam.r * Math.cos(cam.ph), cam.t.z + cam.r * s * Math.cos(cam.th));
  camera.lookAt(cam.t);
}

const ptr = new Map();
let mvd = 0, pdist = 0;
cv.oncontextmenu = e => e.preventDefault();

const pan = (dx, dy) => {
  const k = cam.r * 0.0022, c = Math.cos(cam.th), s = Math.sin(cam.th);
  cam.t.x += -c * dx * k + -s * dy * k;
  cam.t.z += s * dx * k + -c * dy * k;
  follow = false;
};

cv.onpointerdown = e => {
  ptr.set(e.pointerId, [e.clientX, e.clientY]);
  cv.setPointerCapture(e.pointerId);
  mvd = 0;
  if (ptr.size === 2) {
    const p = [...ptr.values()];
    pdist = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]);
  }
};

cv.onpointermove = e => {
  const o = ptr.get(e.pointerId);
  if (!o) return;
  const dx = e.clientX - o[0], dy = e.clientY - o[1];
  ptr.set(e.pointerId, [e.clientX, e.clientY]);
  mvd += Math.abs(dx) + Math.abs(dy);
  if (camMode !== "orbit") {
    player.yaw -= dx * 0.0058;
    player.pitch = Math.max(-0.65, Math.min(0.65, player.pitch - dy * 0.0048));
    return;
  }
  if (ptr.size === 2) {
    const p = [...ptr.values()], d = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]);
    if (pdist) zoom(pdist / d);
    pdist = d;
    pan(dx / 2, dy / 2);
    mvd += 9;
    return;
  }
  if (e.pointerType === "mouse" && !(e.shiftKey || e.buttons & 2)) {
    cam.th -= dx * 0.006;
    cam.ph = Math.max(0.25, Math.min(1.4, cam.ph - dy * 0.005));
  } else {
    pan(dx, dy);
  }
};

cv.onpointerup = cv.onpointercancel = e => {
  if (e.type === "pointerup" && ptr.size === 1 && mvd < 8) {
    const r = cv.getBoundingClientRect(), rc = new THREE.Raycaster();
    rc.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const h = rc.intersectObjects(A.filter(a => a.state !== "off").map(a => a.m), true)[0];
    if (h) {
      select(h.object.userData.id);
    } else {
      sel = null; $("pf").hidden = true;
      const sh = typeof THEATER_SEAT_MESHES !== "undefined" ? rc.intersectObjects(THEATER_SEAT_MESHES, false)[0] : null;
      if (sh && sh.object.userData.seatIndex !== undefined) {
        sitInTheater(sh.object.userData.seatIndex);
      } else if (typeof RECEPTIONIST_MESH !== "undefined" && RECEPTIONIST_MESH && rc.intersectObject(RECEPTIONIST_MESH, true).length) {
        openReceptionModal();
      } else if (typeof BIG_SCREEN_MESH !== "undefined" && BIG_SCREEN_MESH && rc.intersectObject(BIG_SCREEN_MESH, false).length) {
        openCinemaModal();
      }
    }
  }
  ptr.delete(e.pointerId);
  pdist = 0;
};

cv.onwheel = e => {
  e.preventDefault();
  if (camMode === "3p") {
    player.camDist = Math.max(3, Math.min(11, player.camDist + (e.deltaY > 0 ? 0.55 : -0.55)));
    return;
  }
  if (camMode === "orbit") zoom(e.deltaY > 0 ? 1.1 : 0.9);
};

const zoom = f => cam.r = Math.max(7, Math.min(115, cam.r * f));
$("zi").onclick = () => zoom(0.8);
$("zo").onclick = () => zoom(1.25);
$("zl").onclick = () => cam.th -= 0.3;
$("zq").onclick = () => cam.th += 0.3;
$("zr").onclick = () => { cam.th = 0.68; cam.ph = 0.94; cam.r = 66; cam.t.set(0, 0, 7); follow = false; };

function resize() {
  const v = $("v_office"), w = v.clientWidth, h = v.clientHeight;
  if (!w) return;
  R.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);

const V3 = new THREE.Vector3();
function proj(x, y, z, el, hide) {
  V3.set(x, y, z).project(camera);
  el.style.display = V3.z > 1 || V3.z < -1 || hide ? "none" : "block";
  el.style.left = (V3.x * 0.5 + 0.5) * cv.clientWidth + "px";
  el.style.top = (-V3.y * 0.5 + 0.5) * cv.clientHeight + "px";
}

const lab = a => `<i style="display:${a.state === "available" || (camMode === "orbit" && cam.r > 45) ? "none" : "block"}">${esc(a.act)}</i><u style="${sel === a ? "background:#4f46e5;color:#fff" : ""}">${esc(a.name)}${(camMode !== "orbit" || cam.r < 34 || sel === a) ? " · " + esc(a.role) : ""}</u>`;

let last = performance.now();
function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  updatePlayer(dt);
  sim(dt);
  if (typeof updateWeather === "function") updateWeather(dt);
  if (typeof updateTheaterAudio === "function") updateTheaterAudio(dt);
  if (cur === "office") {
    if (camMode === "orbit" && follow && sel) {
      cam.t.x += (sel.x - cam.t.x) * 0.1;
      cam.t.z += (sel.z - cam.t.z) * 0.1;
    }
    upCam();
    R.render(scene, camera);
    if (typeof updateCinemaScreen3D === "function") updateCinemaScreen3D();
    if (typeof RECEPTIONIST_MESH !== "undefined" && RECEPTIONIST_MESH) {
      const tSec = now * 0.001;
      RECEPTIONIST_MESH.position.y = 0;
      if (typeof animateHumanoid === "function") animateHumanoid(RECEPTIONIST_MESH, "sit", 0, tSec, true);
      proj(0, 1.62, 29.12, receptionistLb, camMode === "orbit" && cam.r > 80);
    }
    A.forEach(a => proj(a.x, a._sit ? 1.56 : 1.88, a.z, a.lb, a.state === "off" || (camMode === "orbit" && cam.r > 95)));
    proj(player.x, 1.92, player.z, playerLb, camMode !== "3p");
    LBL.forEach(l => proj(l.x, l.y, l.z, l.el, camMode === "1p"));
  }
  requestAnimationFrame(loop);
}
