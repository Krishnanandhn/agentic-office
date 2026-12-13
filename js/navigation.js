/* ---------- Navigation Grid + Inflated A* + Discrete Slot Reservation ---------- */
const NX = 180, NZ = 112;
const gx = x => Math.floor((x + 32.5) / 0.5);
const gz = z => Math.floor((z + 20.5) / 0.5);
const wx = i => -32.5 + (i + 0.5) * 0.5;
const wz = j => -20.5 + (j + 0.5) * 0.5;
const BL = new Uint8Array(NX * NZ);
const INFLATE = 0.36;

// Cell-center inflation avoids over-sealing doorways and narrow aisles
for (let i = 0; i < NX; i++) {
  const cx = wx(i);
  for (let j = 0; j < NZ; j++) {
    const cz = wz(j);
    for (let k = 0; k < OB.length; k++) {
      const o = OB[k];
      if (cx >= o[0] - INFLATE && cx <= o[2] + INFLATE && cz >= o[1] - INFLATE && cz <= o[3] + INFLATE) {
        BL[j * NX + i] = 1;
        break;
      }
    }
  }
}

const hp = [];
const hpush = n => {
  hp.push(n);
  let i = hp.length - 1;
  while (i > 0) {
    const q = (i - 1) >> 1;
    if (hp[q][0] <= hp[i][0]) break;
    [hp[q], hp[i]] = [hp[i], hp[q]];
    i = q;
  }
};
const hpop = () => {
  const t = hp[0], l = hp.pop();
  if (hp.length) {
    hp[0] = l;
    let i = 0;
    for (;;) {
      const a = 2 * i + 1, b = a + 1;
      let m = i;
      if (a < hp.length && hp[a][0] < hp[m][0]) m = a;
      if (b < hp.length && hp[b][0] < hp[m][0]) m = b;
      if (m === i) break;
      [hp[m], hp[i]] = [hp[i], hp[m]];
      i = m;
    }
  }
  return t;
};

// Check whether a straight segment crosses any raw obstacle box (prevents snapping across room walls)
function segHitsOB(x0, z0, x1, z1) {
  const steps = Math.max(2, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.12));
  for (let s = 1; s <= steps; s++) {
    const f = s / steps;
    const x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f;
    for (let i = 0; i < OB.length; i++) {
      const o = OB[i];
      if (x > o[0] && x < o[2] && z > o[1] && z < o[3]) return true;
    }
  }
  return false;
}

// Snap a world coordinate to the nearest walkable cell on the SAME side of any wall
function snapFree(x, z) {
  const ci = Math.max(0, Math.min(NX - 1, gx(x)));
  const cj = Math.max(0, Math.min(NZ - 1, gz(z)));
  if (!BL[cj * NX + ci]) return [ci, cj];
  let best = null;
  for (let r = 1; r <= 4; r++) {
    for (let di = -r; di <= r; di++) {
      for (let dj = -r; dj <= r; dj++) {
        if (Math.abs(di) !== r && Math.abs(dj) !== r) continue;
        const ni = ci + di, nj = cj + dj;
        if (ni < 0 || nj < 0 || ni >= NX || nj >= NZ || BL[nj * NX + ni]) continue;
        const tx = wx(ni), tz = wz(nj);
        if (segHitsOB(x, z, tx, tz)) continue;
        const d = Math.hypot(tx - x, tz - z);
        if (!best || d < best[0]) best = [d, ni, nj];
      }
    }
    if (best) return [best[1], best[2]];
  }
  return [ci, cj];
}

function findPath(x0, z0, x1, z1) {
  const s = snapFree(x0, z0);
  const g = snapFree(x1, z1);
  const k = (i, j) => j * NX + i;
  const ok = (i, j) => i >= 0 && j >= 0 && i < NX && j < NZ && !BL[k(i, j)];
  const cost = new Map([[k(s[0], s[1]), 0]]), from = new Map();
  hp.length = 0;
  hpush([0, s[0], s[1], 0]);
  while (hp.length) {
    const [, i, j, c0] = hpop();
    if (c0 > cost.get(k(i, j))) continue;
    if (i === g[0] && j === g[1]) {
      const p = [[x1, z1]];
      let q = k(i, j);
      while (from.has(q)) {
        const prev = from.get(q);
        p.unshift([wx(q % NX), wz(Math.floor(q / NX))]);
        q = prev;
      }
      if (p.length > 1 && Math.hypot(p[0][0] - x0, p[0][1] - z0) < 0.2) p.shift();
      return p;
    }
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const ni = i + di, nj = j + dj;
      if (!ok(ni, nj)) continue;
      if (di && dj && (!ok(i + di, j) || !ok(i, j + dj))) continue;
      const c = c0 + (di && dj ? 1.41 : 1), nk = k(ni, nj);
      if (!cost.has(nk) || c < cost.get(nk)) {
        cost.set(nk, c);
        from.set(nk, k(i, j));
        hpush([c + Math.hypot(ni - g[0], nj - g[1]), ni, nj, c]);
      }
    }
  }
  return [];
}

// Obstacle collision helpers (strict zero-overlap against walls, partitions, furniture)
const BOUNDS = { minX: -32.0, maxX: 56.2, minZ: -20.0, maxZ: 34.0 };

function hitsObstacle(x, z, rad) {
  if (x < BOUNDS.minX + rad || x > BOUNDS.maxX - rad || z < BOUNDS.minZ + rad || z > BOUNDS.maxZ - rad) return true;
  for (let i = 0; i < OB.length; i++) {
    const o = OB[i];
    if (x + rad > o[0] && x - rad < o[2] && z + rad > o[1] && z - rad < o[3]) return true;
  }
  return false;
}

function resolveObstacles(ent, rad) {
  ent.x = Math.max(BOUNDS.minX + rad, Math.min(BOUNDS.maxX - rad, ent.x));
  ent.z = Math.max(BOUNDS.minZ + rad, Math.min(BOUNDS.maxZ - rad, ent.z));
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < OB.length; i++) {
      const o = OB[i];
      const cx = Math.max(o[0], Math.min(ent.x, o[2]));
      const cz = Math.max(o[1], Math.min(ent.z, o[3]));
      const dx = ent.x - cx, dz = ent.z - cz, d2 = dx * dx + dz * dz;
      if (d2 < rad * rad) {
        if (d2 > 1e-6) {
          const d = Math.sqrt(d2), push = rad - d;
          ent.x += dx / d * push;
          ent.z += dz / d * push;
        } else {
          const penL = ent.x - o[0], penR = o[2] - ent.x, penT = ent.z - o[1], penB = o[3] - ent.z;
          const m = Math.min(penL, penR, penT, penB);
          if (m === penL) ent.x = o[0] - rad;
          else if (m === penR) ent.x = o[2] + rad;
          else if (m === penT) ent.z = o[1] - rad;
          else ent.z = o[3] + rad;
        }
      }
    }
  }
}

// Discrete, verified obstacle-free social & room slots
const ROOM_SLOTS = {
  pantry: { n: "pantry", st: "pantry", act: "Coffee break", slots: [{ x: -19.5, z: 29.4, f: 0 }, { x: -17.8, z: 29.4, f: 0 }, { x: -19.5, z: 27.5, f: Math.PI }, { x: -17.8, z: 27.5, f: Math.PI }, { x: -18.6, z: 24.8, f: 0 }] },
  lounge: { n: "lounge", st: "social", act: "Chatting in the lounge", slots: [{ x: -1.5, z: -12.3, f: Math.PI }, { x: 0.1, z: -12.3, f: Math.PI }, { x: 1.7, z: -12.3, f: Math.PI }, { x: 2.5, z: -14.1, f: -Math.PI / 2 }, { x: 2.5, z: -12.3, f: Math.PI }] },
  play: { n: "engagement room", st: "social", act: "Ping-pong match", slots: [{ x: 17.5, z: 28.1, f: Math.PI / 2 }, { x: 19.2, z: 27.4, f: 0 }, { x: 20.9, z: 27.4, f: 0 }, { x: 22.6, z: 28.1, f: -Math.PI / 2 }, { x: 20.0, z: 24.8, f: 0 }] },
  focus: { n: "focus room", st: "working", act: "Deep focus session", slots: [{ x: -9.5, z: -12.3, f: Math.PI }, { x: -12.4, z: -12.3, f: Math.PI }, { x: -9.5, z: -14.1, f: -Math.PI / 2 }] },
  reception: { n: "reception", st: "social", act: "Greeting visitors", slots: [{ x: -1.8, z: 27.8, f: 0 }, { x: 0.0, z: 27.8, f: 0 }, { x: 1.8, z: 27.8, f: 0 }, { x: -3.4, z: 27.8, f: 0 }] }
};
Object.values(ROOM_SLOTS).forEach(r => r.slots.forEach(s => s.who = null));

function releaseSlot(a) {
  if (a.slot) {
    a.slot.who = null;
    a.slot = null;
  }
}

function claimSlot(a, roomKey) {
  releaseSlot(a);
  if (roomKey === "theater" && typeof THEATER_SEATS !== "undefined") {
    const free = THEATER_SEATS.find(s => s.who === null || s.who === a.id);
    if (free) { free.who = a.id; a.slot = free; return free; }
    return null;
  }
  if (roomKey === "meeting") {
    const free = MS.find(s => s.who === null || s.who === a.id);
    if (free) { free.who = a.id; a.slot = free; return free; }
    return null;
  }
  const rm = ROOM_SLOTS[roomKey];
  if (!rm) return null;
  const free = rm.slots.find(s => s.who === null || s.who === a.id);
  if (free) { free.who = a.id; a.slot = free; return free; }
  return null;
}
