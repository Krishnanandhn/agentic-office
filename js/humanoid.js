/* ---------- Realistic Articulated 3D Humanoid Character Builder & Animator ---------- */
const HUMAN_SKINS = ["#f5d0b5", "#ebb994", "#dca074", "#c68652", "#9e6238", "#7a4827", "#f2c6a6"];
const HAIR_COLORS = [0x1b1614, 0x2c1e16, 0x3f2a1d, 0x5c3a21, 0x16161a, 0x4b3b30, 0x6b4423, 0x3b3e47];
const PANTS_COLORS = [0x1e2433, 0x262d3d, 0x1f2937, 0x333c4d, 0x2b2d38, 0x3b3730];
const FEMALE_NAMES = new Set([
  "ananya", "neha", "sneha", "meera", "kavya", "nisha", "tanvi", "fatima", "priya", "diya",
  "pooja", "sara", "gauri", "ishita", "anjali", "divya", "tara", "zoya", "mira", "lata",
  "reema", "elena", "maya", "zara"
]);

// Shared geometries for high performance across 30+ realistic characters (smooth on desktop & mobile)
const HG = {
  head: new THREE.SphereGeometry(0.135, 16, 14),
  neck: new THREE.CylinderGeometry(0.048, 0.056, 0.10, 10),
  ear: new THREE.SphereGeometry(0.026, 8, 8),
  nose: new THREE.ConeGeometry(0.018, 0.045, 6),
  eyeWhite: new THREE.SphereGeometry(0.019, 10, 8),
  pupil: new THREE.SphereGeometry(0.010, 8, 6),
  brow: new THREE.BoxGeometry(0.036, 0.008, 0.012),
  mouth: new THREE.BoxGeometry(0.042, 0.009, 0.012),
  torso: new THREE.CylinderGeometry(0.165, 0.140, 0.44, 14),
  chest: new THREE.SphereGeometry(0.165, 14, 10),
  pelvis: new THREE.CylinderGeometry(0.145, 0.142, 0.14, 12),
  belt: new THREE.CylinderGeometry(0.148, 0.148, 0.038, 12),
  buckle: new THREE.BoxGeometry(0.05, 0.036, 0.025),
  collar: new THREE.BoxGeometry(0.12, 0.14, 0.05),
  tie: new THREE.BoxGeometry(0.034, 0.22, 0.02),
  shoulder: new THREE.SphereGeometry(0.062, 10, 8),
  upperArm: new THREE.CylinderGeometry(0.048, 0.042, 0.26, 10),
  forearm: new THREE.CylinderGeometry(0.040, 0.033, 0.24, 10),
  hand: new THREE.SphereGeometry(0.036, 10, 8),
  thigh: new THREE.CylinderGeometry(0.068, 0.055, 0.38, 10),
  shin: new THREE.CylinderGeometry(0.052, 0.040, 0.38, 10),
  shoe: new THREE.BoxGeometry(0.095, 0.068, 0.20),
  hairCap: new THREE.SphereGeometry(0.144, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
  hairBack: new THREE.BoxGeometry(0.25, 0.20, 0.11),
  hairBun: new THREE.SphereGeometry(0.072, 12, 10),
  glassesRim: new THREE.TorusGeometry(0.032, 0.0045, 6, 16),
  glassesBridge: new THREE.BoxGeometry(0.022, 0.005, 0.006),
  badge: new THREE.BoxGeometry(0.052, 0.072, 0.012)
};

function nameHash(str) {
  let h = 2166136261;
  const s = String(str || "agent").toLowerCase();
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

// Map legacy bright-yellow minion skin tones from old localStorage to realistic human skin tones
function normalizeHumanSkin(cssOrHex, seed) {
  const s = String(cssOrHex || "").toLowerCase();
  const legacyYellow = ["#f6c744", "#f2d15c", "#e9b949", "#8fd3a8", "#b9a7f2"];
  if (!s || legacyYellow.includes(s)) {
    return HUMAN_SKINS[seed % HUMAN_SKINS.length];
  }
  return cssOrHex;
}

function createHumanoid(opts = {}) {
  const seed = nameHash(opts.name || opts.role || "staff");
  const firstName = String(opts.name || "").trim().split(/\s+/)[0].toLowerCase();
  const isFemale = opts.female !== undefined ? opts.female : FEMALE_NAMES.has(firstName);

  const skinCss = normalizeHumanSkin(opts.skinCss || opts.skin, seed);
  const matSkin = new THREE.MeshStandardMaterial({ color: skinCss, roughness: 0.62, metalness: 0.02 });
  const matOutfit = new THREE.MeshStandardMaterial({ color: opts.acc || 0x2b4f9e, roughness: 0.72, metalness: 0.06 });
  const matPants = new THREE.MeshStandardMaterial({ color: opts.pants || PANTS_COLORS[seed % PANTS_COLORS.length], roughness: 0.82, metalness: 0.03 });
  const matShirt = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 });
  const matHair = new THREE.MeshStandardMaterial({ color: opts.hairColor || HAIR_COLORS[seed % HAIR_COLORS.length], roughness: 0.78, metalness: 0.05 });
  const matShoe = new THREE.MeshStandardMaterial({ color: 0x1a1c22, roughness: 0.42, metalness: 0.15 });
  const matDarkFeat = new THREE.MeshStandardMaterial({ color: 0x1f1916, roughness: 0.6 });
  const matWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
  const matLip = new THREE.MeshStandardMaterial({ color: isFemale ? 0xb85d5d : 0x9f6454, roughness: 0.65 });

  const root = new THREE.Group();
  const body = new THREE.Group(); // shifted vertically when sitting vs standing
  root.add(body);

  const addMesh = (geo, mat, x, y, z, parent = body) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // Optional player indicator ring on ground
  if (opts.groundRing) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.36, 0.48, 28),
      new THREE.MeshBasicMaterial({ color: 0x6366f1, side: THREE.DoubleSide, transparent: true, opacity: 0.82 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    root.add(ring);
  }

  // Pelvis & Belt
  addMesh(HG.pelvis, matPants, 0, 0.84, 0, body);
  addMesh(HG.belt, matShoe, 0, 0.90, 0, body);
  addMesh(HG.buckle, matChrome, 0, 0.90, 0.145, body);

  // Upper Torso Group (allows subtle breathing & torso lean)
  const torsoGrp = new THREE.Group();
  torsoGrp.position.set(0, 0.91, 0);
  body.add(torsoGrp);

  const torsoMesh = addMesh(HG.torso, matOutfit, 0, 0.22, 0, torsoGrp);
  torsoMesh.scale.set(isFemale ? 0.94 : 1.04, 1.0, 0.72);
  const chestMesh = addMesh(HG.chest, matOutfit, 0, 0.40, 0, torsoGrp);
  chestMesh.scale.set(isFemale ? 0.95 : 1.05, 0.45, 0.72);

  // White Shirt Collar + Tie / Scarf + Office ID Badge
  addMesh(HG.collar, matShirt, 0, 0.40, 0.105, torsoGrp);
  if (opts.tieColor !== null && (!isFemale || opts.tieColor)) {
    const tieCol = opts.tieColor || (seed % 2 ? 0x1e293b : 0xb91c1c);
    addMesh(HG.tie, M(tieCol, { roughness: 0.45 }), 0, 0.28, 0.125, torsoGrp);
  }
  // Staff ID lanyard badge
  addMesh(HG.badge, matShirt, 0.085, 0.28, 0.125, torsoGrp);

  // Neck & Head Group
  const headGrp = new THREE.Group();
  headGrp.position.set(0, 0.48, 0);
  torsoGrp.add(headGrp);

  addMesh(HG.neck, matSkin, 0, 0.04, 0, headGrp);
  const headMesh = addMesh(HG.head, matSkin, 0, 0.18, 0.005, headGrp);
  headMesh.scale.set(0.92, 1.08, 0.98);

  // Ears & Nose
  addMesh(HG.ear, matSkin, -0.125, 0.18, 0.0, headGrp);
  addMesh(HG.ear, matSkin, 0.125, 0.18, 0.0, headGrp);
  const nose = addMesh(HG.nose, matSkin, 0, 0.175, 0.135, headGrp);
  nose.rotation.x = Math.PI / 2;

  // Natural Human Eyes, Eyebrows & Warm Mouth
  [-0.046, 0.046].forEach(ex => {
    addMesh(HG.eyeWhite, matWhite, ex, 0.195, 0.118, headGrp);
    addMesh(HG.pupil, matDarkFeat, ex, 0.195, 0.132, headGrp);
    addMesh(HG.brow, matHair, ex, 0.228, 0.122, headGrp);
  });
  addMesh(HG.mouth, matLip, 0, 0.125, 0.125, headGrp);

  // Optional Stylish Eyeglasses (triggered when glasses=true or legacy eyes===1)
  if (opts.glasses) {
    [-0.046, 0.046].forEach(ex => {
      addMesh(HG.glassesRim, matDark, ex, 0.195, 0.138, headGrp);
    });
    addMesh(HG.glassesBridge, matDark, 0, 0.198, 0.140, headGrp);
  }

  // Realistic Hairstyles
  const hairCap = addMesh(HG.hairCap, matHair, 0, 0.20, -0.005, headGrp);
  hairCap.scale.set(0.96, 1.06, 1.02);
  const styleIdx = opts.hairStyle !== undefined ? opts.hairStyle : (seed % 3);
  if (isFemale) {
    if (styleIdx === 0) {
      // Sleek Bun / Executive Updo
      addMesh(HG.hairBun, matHair, 0, 0.25, -0.14, headGrp);
    } else if (styleIdx === 1) {
      // Shoulder-Length Layered Bob
      const back = addMesh(HG.hairBack, matHair, 0, 0.12, -0.08, headGrp);
      back.scale.set(1.02, 1.15, 0.95);
    } else {
      // Wavy Medium Hair with Side Volume
      const back = addMesh(HG.hairBack, matHair, 0, 0.10, -0.075, headGrp);
      back.scale.set(1.08, 1.35, 1.0);
    }
  } else {
    // Neat Short Executive Side-Part / Tapered Back
    const back = addMesh(HG.hairBack, matHair, 0, 0.19, -0.085, headGrp);
    back.scale.set(0.92, 0.52, 0.65);
  }

  // Optional Receptionist Headset & Boom Mic
  if (opts.headset) {
    const band = addMesh(new THREE.TorusGeometry(0.15, 0.010, 8, 20, Math.PI), matDark, 0, 0.21, 0, headGrp);
    const cup = addMesh(new THREE.CylinderGeometry(0.036, 0.036, 0.025, 10), matDark, -0.142, 0.18, 0.0, headGrp);
    cup.rotation.z = Math.PI / 2;
    const mic = addMesh(new THREE.BoxGeometry(0.09, 0.010, 0.010), matChrome, -0.09, 0.13, 0.11, headGrp);
    mic.rotation.y = 0.45;
  }

  // Articulated Arms (Left & Right)
  function buildArm(side) {
    const shoulderGrp = new THREE.Group();
    shoulderGrp.position.set(side * (isFemale ? 0.195 : 0.215), 0.39, 0);
    torsoGrp.add(shoulderGrp);

    addMesh(HG.shoulder, matOutfit, 0, 0, 0, shoulderGrp);
    addMesh(HG.upperArm, matOutfit, 0, -0.13, 0, shoulderGrp);

    const elbowGrp = new THREE.Group();
    elbowGrp.position.set(0, -0.26, 0);
    shoulderGrp.add(elbowGrp);

    addMesh(HG.forearm, matOutfit, 0, -0.12, 0, elbowGrp);
    addMesh(HG.hand, matSkin, 0, -0.25, 0.01, elbowGrp);
    return { shoulder: shoulderGrp, elbow: elbowGrp };
  }
  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Articulated Legs (Left & Right)
  function buildLeg(side) {
    const hipGrp = new THREE.Group();
    hipGrp.position.set(side * 0.085, 0.79, 0);
    body.add(hipGrp);

    addMesh(HG.thigh, matPants, 0, -0.19, 0, hipGrp);

    const kneeGrp = new THREE.Group();
    kneeGrp.position.set(0, -0.38, 0);
    hipGrp.add(kneeGrp);

    addMesh(HG.shin, matPants, 0, -0.19, 0, kneeGrp);
    addMesh(HG.shoe, matShoe, 0, -0.375, 0.035, kneeGrp);
    return { hip: hipGrp, knee: kneeGrp };
  }
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  root.userData.rig = {
    body, torso: torsoGrp, head: headGrp,
    leftArm, rightArm, leftLeg, rightLeg,
    phaseOffset: (seed % 100) * 0.06
  };
  return root;
}

function animateHumanoid(mesh, mode, walkPhase, tSec, isWorking = false) {
  const rig = mesh && mesh.userData && mesh.userData.rig;
  if (!rig) return;
  const p = tSec + rig.phaseOffset;

  if (mode === "sit") {
    // Realistic seated posture on chair (hips bent 90 deg, knees down, typing hands if working)
    rig.body.position.y = -0.31;
    rig.torso.rotation.x = isWorking ? 0.08 : 0.02;
    rig.torso.rotation.z = 0;

    rig.leftLeg.hip.rotation.x = -1.48;
    rig.rightLeg.hip.rotation.x = -1.48;
    rig.leftLeg.knee.rotation.x = 1.44;
    rig.rightLeg.knee.rotation.x = 1.44;

    if (isWorking) {
      const typeL = Math.sin(p * 11.5) * 0.08;
      const typeR = Math.cos(p * 12.2) * 0.08;
      rig.leftArm.shoulder.rotation.x = -0.58 + typeL * 0.3;
      rig.rightArm.shoulder.rotation.x = -0.58 + typeR * 0.3;
      rig.leftArm.elbow.rotation.x = -0.85 + typeL;
      rig.rightArm.elbow.rotation.x = -0.85 + typeR;
      rig.head.rotation.y = Math.sin(p * 0.9) * 0.14;
      rig.head.rotation.x = 0.08 + Math.sin(p * 1.4) * 0.03;
    } else {
      rig.leftArm.shoulder.rotation.x = -0.32;
      rig.rightArm.shoulder.rotation.x = -0.32;
      rig.leftArm.elbow.rotation.x = -0.72;
      rig.rightArm.elbow.rotation.x = -0.72;
      rig.head.rotation.y = Math.sin(p * 0.65) * 0.18;
      rig.head.rotation.x = Math.sin(p * 0.5) * 0.04;
    }
    rig.leftArm.shoulder.rotation.z = 0.06;
    rig.rightArm.shoulder.rotation.z = -0.06;
    return;
  }

  if (mode === "walk") {
    const s = Math.sin(walkPhase);
    const c = Math.cos(walkPhase);
    rig.body.position.y = Math.abs(s) * 0.045;
    rig.torso.rotation.x = 0.04;
    rig.torso.rotation.z = s * 0.035;

    // Natural leg stride & knee bend
    rig.leftLeg.hip.rotation.x = s * 0.58;
    rig.rightLeg.hip.rotation.x = -s * 0.58;
    rig.leftLeg.knee.rotation.x = Math.max(0, -c * 0.55);
    rig.rightLeg.knee.rotation.x = Math.max(0, c * 0.55);

    // Counter-swinging arms
    rig.leftArm.shoulder.rotation.x = -s * 0.48;
    rig.rightArm.shoulder.rotation.x = s * 0.48;
    rig.leftArm.elbow.rotation.x = -0.22 - Math.max(0, s * 0.25);
    rig.rightArm.elbow.rotation.x = -0.22 - Math.max(0, -s * 0.25);
    rig.leftArm.shoulder.rotation.z = 0.06;
    rig.rightArm.shoulder.rotation.z = -0.06;

    rig.head.rotation.y = 0;
    rig.head.rotation.x = 0;
    return;
  }

  // Standing / Idle / Socializing
  rig.body.position.y = Math.sin(p * 1.8) * 0.008;
  rig.torso.rotation.x = 0;
  rig.torso.rotation.z = 0;
  rig.leftLeg.hip.rotation.x = 0;
  rig.rightLeg.hip.rotation.x = 0;
  rig.leftLeg.knee.rotation.x = 0;
  rig.rightLeg.knee.rotation.x = 0;
  rig.leftArm.shoulder.rotation.x = Math.sin(p * 1.1) * 0.04;
  rig.rightArm.shoulder.rotation.x = -Math.sin(p * 1.1) * 0.04;
  rig.leftArm.elbow.rotation.x = -0.14;
  rig.rightArm.elbow.rotation.x = -0.14;
  rig.leftArm.shoulder.rotation.z = 0.07;
  rig.rightArm.shoulder.rotation.z = -0.07;
  rig.head.rotation.y = Math.sin(p * 0.75) * 0.22;
  rig.head.rotation.x = Math.sin(p * 0.5) * 0.04;
}
