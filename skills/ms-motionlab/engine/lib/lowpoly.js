// Kit low-poly 3D untuk Three.js: stage, terrain, pohon, gunung, awan, batu, rumah, pagar,
// papan nama, karakter sederhana (gaya mainan/chibi) + pose, dan kamera keyframe.
// Pakai importmap "three" → /_engine/node_modules/three/build/three.module.js
import * as THREE from "three";
import { seeded, keyframes, ease, clamp, lerp } from "./anim.js";

export { THREE };

const flat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.9, metalness: 0, ...extra });

// ---------- stage ----------
// Suasana cahaya siap pakai: warna langit/kabut, cahaya matahari & pantulan tanah, exposure
export const LIGHT_MOODS = {
  siang: { sky: "#cfd8e3", sunColor: "#fff4e0", sunI: 2.2, hemiSky: "#ffffff", hemiGround: "#7a9a5a", hemiI: 1.1, exposure: 1.05 },
  pagi: { sky: "#f3d9b8", sunColor: "#ffd9a8", sunI: 2.0, hemiSky: "#ffe9d0", hemiGround: "#6f8a55", hemiI: 1.0, exposure: 1.05, sun: [40, 18, 30] },
  senja: { sky: "#e89a6a", sunColor: "#ff9a55", sunI: 2.4, hemiSky: "#ffb68a", hemiGround: "#4a3a5a", hemiI: 0.8, exposure: 1.0, sun: [-40, 12, -20] },
  malam: { sky: "#0e1630", sunColor: "#9db4ff", sunI: 0.9, hemiSky: "#3a4c80", hemiGround: "#0c1020", hemiI: 0.55, exposure: 1.1, sun: [-20, 40, 10] },
  horor: { sky: "#1a2224", sunColor: "#b8d0c8", sunI: 0.7, hemiSky: "#3c4a48", hemiGround: "#0e1212", hemiI: 0.5, exposure: 1.0, fogNear: 15, fogFar: 90, sun: [-25, 30, -10] },
  mendung: { sky: "#9aa3ad", sunColor: "#e6e9ee", sunI: 1.1, hemiSky: "#c9d0d8", hemiGround: "#5a6350", hemiI: 1.0, exposure: 1.0 },
};

export function createStage({ width, height, mood, sky, fog = true, fogNear, fogFar, sun, shadows = true, pixelRatio = 1 } = {}) {
  const LM = LIGHT_MOODS[mood] || LIGHT_MOODS.siang;
  sky = sky || LM.sky; fogNear = fogNear ?? LM.fogNear ?? 40; fogFar = fogFar ?? LM.fogFar ?? 160; sun = sun || LM.sun || [30, 50, 20];
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = LM.exposure;
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.style.margin = "0";
  document.body.style.overflow = "hidden";
  document.body.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(sky);
  if (fog) scene.fog = new THREE.Fog(sky, fogNear, fogFar);

  const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 500);
  camera.position.set(0, 8, 20);

  const hemi = new THREE.HemisphereLight(LM.hemiSky, LM.hemiGround, LM.hemiI);
  scene.add(hemi);
  const dir = new THREE.DirectionalLight(LM.sunColor, LM.sunI);
  dir.position.set(...sun);
  dir.castShadow = shadows;
  dir.shadow.mapSize.set(2048, 2048);
  const s = 40;
  Object.assign(dir.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 200 });
  dir.shadow.bias = -0.0005;
  scene.add(dir);

  const render = () => renderer.render(scene, camera);
  return { THREE, renderer, scene, camera, sun: dir, hemi, render };
}

function shadowAll(obj, cast = true, receive = true) {
  obj.traverse((o) => { if (o.isMesh) { o.castShadow = cast; o.receiveShadow = receive; } });
  return obj;
}

// ---------- alam ----------
export function terrain({ size = 300, segments = 90, amp = 1.2, color = "#7fb256", color2 = "#6da447", seed = 3, flatRadius = 18 } = {}) {
  const geo = new THREE.PlaneGeometry(size, size, segments, segments).toNonIndexed();
  geo.rotateX(-Math.PI / 2);
  const rng = seeded(seed);
  const pos = geo.attributes.position;
  const heights = new Map();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const k = x.toFixed(2) + "," + z.toFixed(2);
    if (!heights.has(k)) {
      const d = Math.hypot(x, z);
      const f = clamp((d - flatRadius) / 25);
      heights.set(k, (rng() - 0.5) * amp * f + Math.sin(x * 0.05) * Math.cos(z * 0.04) * amp * 2 * f);
    }
    pos.setY(i, heights.get(k));
  }
  geo.computeVertexNormals();
  const colors = [];
  const c1 = new THREE.Color(color), c2 = new THREE.Color(color2);
  for (let i = 0; i < pos.count; i += 3) {
    const c = rng() > 0.5 ? c1 : c2;
    for (let j = 0; j < 3; j++) colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }));
  mesh.receiveShadow = true;
  return mesh;
}

export function ground({ radius = 8, color = "#d9b98a", y = 0.02 } = {}) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(radius, 9), flat(color));
  m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true;
  return m;
}

export function path({ length = 30, width = 3, color = "#d2b07c", y = 0.03 } = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, length), flat(color));
  m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true;
  return m;
}

export function tree({ seed = 1, scale = 1, leaf = "#4f9a3a", trunk = "#7a4a2a" } = {}) {
  const rng = seeded(seed);
  const g = new THREE.Group();
  const h = 1.6 + rng() * 1.2;
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, h, 6), flat(trunk));
  t.position.y = h / 2; g.add(t);
  const blobs = 1 + Math.floor(rng() * 3);
  for (let i = 0; i < blobs; i++) {
    const r = 1.1 + rng() * 0.7;
    const l = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), flat(new THREE.Color(leaf).offsetHSL(0, 0, (rng() - 0.5) * 0.08)));
    l.position.set((rng() - 0.5) * 0.9, h + r * 0.6 + i * 0.55, (rng() - 0.5) * 0.9);
    l.rotation.set(rng() * 3, rng() * 3, rng() * 3);
    g.add(l);
  }
  g.scale.setScalar(scale);
  return shadowAll(g);
}

export function pine({ seed = 1, scale = 1, leaf = "#3f7d3a", trunk = "#6b4226" } = {}) {
  const rng = seeded(seed);
  const g = new THREE.Group();
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 1, 5), flat(trunk));
  t.position.y = 0.5; g.add(t);
  for (let i = 0; i < 3; i++) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(1.4 - i * 0.35, 1.6, 6), flat(leaf));
    c.position.y = 1.3 + i * 0.9; c.rotation.y = rng() * 3; g.add(c);
  }
  g.scale.setScalar(scale * (0.8 + rng() * 0.5));
  return shadowAll(g);
}

export function mountain({ height = 30, radius = 22, color = "#9aa3b5", snow = "#f2f4f8", seed = 1 } = {}) {
  const g = new THREE.Group();
  const geo = new THREE.ConeGeometry(radius, height, 5 + (seed % 3), 1);
  const m = new THREE.Mesh(geo, flat(color));
  m.position.y = height / 2; m.rotation.y = seed; g.add(m);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.28, height * 0.28, 5 + (seed % 3), 1), flat(snow));
  cap.position.y = height * 0.86; cap.rotation.y = seed; g.add(cap);
  return g;
}

export function cloud({ seed = 1, scale = 1, color = "#f4f6fa" } = {}) {
  const rng = seeded(seed);
  const g = new THREE.Group();
  const n = 3 + Math.floor(rng() * 3);
  for (let i = 0; i < n; i++) {
    const r = 1 + rng() * 1.2;
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), flat(color, { roughness: 1 }));
    b.position.set(i * 1.4 - n * 0.7, rng() * 0.6, (rng() - 0.5) * 1.2);
    g.add(b);
  }
  g.scale.setScalar(scale);
  return g;
}

export function rock({ seed = 1, scale = 1, color = "#8d8f94" } = {}) {
  const rng = seeded(seed);
  const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5 + rng() * 0.4, 0), flat(color));
  m.scale.set(1, 0.6 + rng() * 0.4, 1); m.scale.multiplyScalar(scale);
  m.rotation.set(rng(), rng() * 3, rng());
  m.position.y = 0.2 * scale;
  return shadowAll(m);
}

// Sebar objek acak di cincin (rMin..rMax) dengan seed → array
export function scatter(scene, make, { count = 40, rMin = 12, rMax = 80, seed = 7, avoid = null } = {}) {
  const rng = seeded(seed);
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2, r = rMin + rng() * (rMax - rMin);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (avoid && avoid(x, z)) continue;
    const o = make(i, rng);
    o.position.x = x; o.position.z = z; o.rotation.y = rng() * Math.PI * 2;
    scene.add(o); out.push(o);
  }
  return out;
}

// ---------- bangunan ----------
export function house({ w = 4, d = 3.5, h = 2.4, wall = "#efe2c8", roof = "#c8553d", door = "#7a4a2a", stilts = 0 } = {}) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), flat(wall));
  body.position.y = stilts + h / 2; g.add(body);
  const r = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, h * 0.8, 4), flat(roof));
  r.position.y = stilts + h + h * 0.4; r.rotation.y = Math.PI / 4; r.scale.set(1, 1, d / w); g.add(r);
  const dr = new THREE.Mesh(new THREE.BoxGeometry(w * 0.22, h * 0.6, 0.05), flat(door));
  dr.position.set(0, stilts + h * 0.3, d / 2 + 0.03); g.add(dr);
  for (const sx of [-1, 1]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(w * 0.16, h * 0.22, 0.05), flat("#5d7fa3"));
    win.position.set(sx * w * 0.3, stilts + h * 0.6, d / 2 + 0.03); g.add(win);
  }
  if (stilts) for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.25, stilts, 0.25), flat(door));
    p.position.set(x * (w / 2 - 0.2), stilts / 2, z * (d / 2 - 0.2)); g.add(p);
  }
  return shadowAll(g);
}

export function post({ h = 2.6, r = 0.14, color = "#8a5a32" } = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(r * 2, h, r * 2), flat(color));
  m.geometry.translate(0, h / 2, 0);
  return shadowAll(m);
}

export function fence({ length = 10, h = 0.9, color = "#a0703f" } = {}) {
  const g = new THREE.Group();
  const n = Math.max(2, Math.round(length / 1.2));
  for (let i = 0; i <= n; i++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, h, 0.12), flat(color));
    p.position.set(-length / 2 + (i / n) * length, h / 2, 0); g.add(p);
  }
  for (const y of [h * 0.35, h * 0.8]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(length, 0.08, 0.06), flat(color));
    rail.position.y = y; g.add(rail);
  }
  return shadowAll(g);
}

// Teks jadi tekstur (buat papan nama, label, poster di dunia 3D)
export function textTexture(text, { w = 1024, h = 256, bg = "#9b6a3c", color = "#f3e3b5", stroke = "#3a2412", font = "900 150px 'Arial Black', Arial, sans-serif", border = "#5b3a1e" } = {}) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const x = c.getContext("2d");
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  x.strokeStyle = border; x.lineWidth = h * 0.08; x.strokeRect(0, 0, w, h);
  x.font = font; x.textAlign = "center"; x.textBaseline = "middle";
  let size = parseInt(/(\d+)px/.exec(font)[1]);
  while (x.measureText(text).width > w * 0.88 && size > 20) { size -= 6; x.font = font.replace(/\d+px/, size + "px"); }
  x.lineWidth = size * 0.12; x.strokeStyle = stroke; x.strokeText(text, w / 2, h / 2 + 4);
  x.fillStyle = color; x.fillText(text, w / 2, h / 2 + 4);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function signboard(text, { width = 6, height = 1.5, postH = 3, roof = true, ...style } = {}) {
  const g = new THREE.Group();
  const board = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.15), [flat("#7a4f2a"), flat("#7a4f2a"), flat("#7a4f2a"), flat("#7a4f2a"),
    new THREE.MeshStandardMaterial({ map: textTexture(text, style), roughness: 0.9 }), flat("#7a4f2a")]);
  board.position.y = postH; g.add(board);
  for (const sx of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.25, postH + height / 2, 0.25), flat("#6b4226"));
    p.position.set(sx * (width / 2 + 0.1), (postH + height / 2) / 2, 0); g.add(p);
  }
  if (roof) {
    const n = Math.round(width / 0.9);
    for (let i = 0; i < n; i++) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.9, 4), flat("#4f9a3a"));
      c.position.set(-width / 2 + 0.45 + i * (width - 0.9) / Math.max(1, n - 1), postH + height / 2 + 0.45, 0); g.add(c);
    }
  }
  return shadowAll(g);
}

// ---------- karakter (gaya mainan/chibi, original) ----------
// opsi: skin, shirt, pants, shoes, hat: 'peci'|'cap'|'hijab'|'hair'|'none', hatColor, hair, mustache, buttons, sarong
export function character(o = {}) {
  const c = Object.assign({ skin: "#f1c9a0", shirt: "#1f1f24", pants: "#7a4f2a", shoes: "#3a2a1e", hat: "peci", hatColor: "#2a2a2a", hair: "#2b1d14", mustache: true, buttons: "#d4a72c", sarong: false, scale: 1 }, o);
  const g = new THREE.Group();
  const M = (col) => flat(col, { flatShading: false, roughness: 0.75 });

  const hips = new THREE.Group(); hips.position.y = 0.9; g.add(hips);
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.15, 0.8, 10), M(c.pants));
    leg.position.set(sx * 0.18, -0.45, 0); hips.add(leg);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.38), M(c.shoes));
    shoe.position.set(sx * 0.18, -0.85, 0.05); hips.add(shoe);
  }
  if (c.sarong) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.6, 14), M(c.pants));
    s.position.y = -0.25; hips.add(s);
  }
  const torso = new THREE.Group(); hips.add(torso);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.4, 0.95, 14), M(c.shirt));
  body.position.y = 0.45; torso.add(body);
  if (c.buttons) for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), M(c.buttons));
    b.position.set(0, 0.2 + i * 0.18, 0.41); torso.add(b);
  }
  const mkArm = (sx) => {
    const sh = new THREE.Group(); sh.position.set(sx * 0.5, 0.82, 0); torso.add(sh);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.62, 10), M(c.shirt));
    arm.position.y = -0.3; sh.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), M(c.skin));
    hand.position.y = -0.64; sh.add(hand);
    sh.rotation.z = sx * 0.12;
    return { shoulder: sh, hand };
  };
  const armL = mkArm(-1), armR = mkArm(1);
  // palu (muncul otomatis saat pose hammer)
  const tool = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.55, 8), M("#8a5a32"));
  handle.rotation.x = Math.PI / 2; handle.position.z = 0.22; tool.add(handle);
  const headT = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.28), M("#6d7278"));
  headT.rotation.y = Math.PI / 2; headT.position.z = 0.48; tool.add(headT);
  tool.position.y = -0.64; tool.visible = false; armR.shoulder.add(tool);

  const neck = new THREE.Group(); neck.position.y = 0.98; torso.add(neck);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 20), M(c.skin));
  head.position.y = 0.55; neck.add(head);
  const headG = new THREE.Group(); headG.position.y = 0.55; neck.add(headG);
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), M("#151515"));
    eye.position.set(sx * 0.19, 0.06, 0.5); headG.add(eye);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), M(c.skin));
    ear.position.set(sx * 0.55, 0, 0); ear.scale.set(0.6, 1, 0.8); headG.add(ear);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), M(new THREE.Color(c.skin).offsetHSL(0, 0.05, -0.06)));
  nose.position.set(0, -0.06, 0.55); headG.add(nose);
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), M("#8a2a2a"));
  mouth.position.set(0, -0.27, 0.48); mouth.scale.set(1.2, 0.35, 0.6); headG.add(mouth);
  if (c.mustache) {
    for (const sx of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.2, 4, 8), M("#1a1410"));
      m.rotation.z = sx * 1.2; m.position.set(sx * 0.13, -0.17, 0.53); headG.add(m);
    }
  }
  if (c.hat === "peci") {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.5, 0.32, 20), M(c.hatColor));
    p.position.y = 0.42; p.scale.z = 0.92; headG.add(p);
  } else if (c.hat === "cap") {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.56, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M(c.hatColor));
    p.position.y = 0.1; headG.add(p);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.4), M(c.hatColor));
    brim.position.set(0, 0.12, 0.6); headG.add(brim);
  } else if (c.hat === "hijab") {
    const hj = new THREE.Mesh(new THREE.SphereGeometry(0.62, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.62), M(c.hatColor));
    hj.position.y = 0.02; headG.add(hj);
    const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.62, 0.55, 18, 1, true), M(c.hatColor));
    drape.position.y = -0.5; headG.add(drape);
  } else if (c.hat === "hair") {
    const hr = new THREE.Mesh(new THREE.SphereGeometry(0.58, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.45), M(c.hair));
    hr.position.y = 0.04; headG.add(hr);
  }
  g.scale.setScalar(c.scale);
  shadowAll(g);
  return { group: g, hips, torso, neck, head: headG, mouth, armL, armR, tool };
}

// Pose deterministik: talk (mulut + gestur), wave, hammer, walk, idle. Panggil tiap frame.
export function pose(ch, t, { talk = 0, wave = 0, hammer = 0, walk = 0, point = 0, lookX = 0, lookY = 0 } = {}) {
  const breathe = Math.sin(t * 2.2) * 0.015;
  ch.torso.position.y = breathe;
  ch.neck.rotation.y = lookX + Math.sin(t * 0.9) * 0.05;
  ch.neck.rotation.x = lookY + (talk ? Math.sin(t * 7) * 0.04 * talk : 0);
  const mouthOpen = talk ? (0.35 + Math.abs(Math.sin(t * 13)) * 0.9 * Math.abs(Math.sin(t * 3.1))) : 0.35;
  ch.mouth.scale.y = lerp(0.35, mouthOpen, talk || 0);
  // lengan
  let rz = 0.12, rx = 0, lz = -0.12, lx = 0;
  if (talk) { rx = -0.5 * talk + Math.sin(t * 4) * 0.25 * talk; rz = 0.25 + Math.sin(t * 3) * 0.1 * talk; }
  if (wave) { rz = lerp(rz, 2.6 + Math.sin(t * 10) * 0.35, wave); rx = lerp(rx, 0, wave); }
  if (point) { rx = lerp(rx, -1.5, point); rz = lerp(rz, 0.15, point); }
  if (hammer) { rx = lerp(rx, -1.6 + Math.abs(Math.sin(t * 6)) * -1.0, hammer); }
  if (walk) {
    const s = Math.sin(t * 8) * 0.6 * walk;
    rx = lerp(rx, s, walk); lx = lerp(lx, -s, walk);
    ch.hips.children.forEach((leg, i) => { if (i < 4) leg.rotation.x = (i % 2 === 0 ? 1 : -1) * (i < 2 ? s : s) * 0.5; });
    ch.torso.position.y = breathe + Math.abs(Math.sin(t * 8)) * 0.05 * walk;
  }
  if (ch.tool) ch.tool.visible = hammer > 0;
  ch.armR.shoulder.rotation.set(rx, 0, rz);
  ch.armL.shoulder.rotation.set(lx, 0, lz);
}

// ---------- kamera ----------
// keys: [{t, pos:[x,y,z], look:[x,y,z], fov?, ease?}] — t dalam detik global atau lokal scene
export function cameraPath(camera, keys, t) {
  const pos = keyframes(keys.map((k) => ({ t: k.t, v: k.pos, ease: k.ease })), t);
  const look = keyframes(keys.map((k) => ({ t: k.t, v: k.look, ease: k.ease })), t);
  camera.position.set(...pos);
  camera.lookAt(...look);
  if (keys[0].fov !== undefined) { camera.fov = keyframes(keys.map((k) => ({ t: k.t, v: k.fov ?? 45, ease: k.ease })), t); camera.updateProjectionMatrix(); }
}

// Goyangan kamera handheld (panggil SETELAH cameraPath/orbit). amount 0..1
export function handheld(camera, t, amount = 0.3, seed = 1) {
  const w = (f, s) => Math.sin(t * f + s) * 0.6 + Math.sin(t * f * 2.3 + s * 1.7) * 0.4;
  camera.position.x += w(0.9, seed) * 0.06 * amount;
  camera.position.y += w(0.7, seed + 3) * 0.05 * amount;
  camera.rotation.z += w(0.5, seed + 7) * 0.01 * amount;
}

// Orbit sederhana mengelilingi target
export function orbit(camera, { target = [0, 1, 0], radius = 12, height = 5, speed = 0.2, start = 0 } = {}, t) {
  const a = start + t * speed;
  camera.position.set(target[0] + Math.cos(a) * radius, target[1] + height, target[2] + Math.sin(a) * radius);
  camera.lookAt(...target);
}

// Animasi "membangun": objek naik dari tanah + membesar (0..1)
export function buildIn(obj, p, { from = -2, overshoot = true } = {}) {
  const e = overshoot ? ease.outBack(clamp(p)) : ease.outCubic(clamp(p));
  obj.visible = p > 0;
  obj.scale.setScalar(Math.max(0.0001, e) * (obj.userData.baseScale ?? 1));
  obj.position.y = (obj.userData.baseY ?? 0) + from * (1 - clamp(p));
}
