// Motion graphic 3D (Three.js) sebagai lapisan transparan di atas background, di bawah teks.
// Objek procedural (tanpa file model): teks 3D per huruf, piala, medali, koin/logo, globe, grafik
// batang 3D, kartu foto/peta 3D, bentuk abstrak mengkilap, cincin teknologi. Deterministik.
//
//   (butuh importmap "three" + "three/addons/" di halaman)
//   import { createMG3D } from "/_engine/lib/mg3d.js";
//   const mg = await createMG3D(el, { palette: P });   await mg.preload(specs);   // di setup()
//   mg.set(spec | null);                                                      // saat scene berganti
//   mg.frame(t, local, dur);                                                  // tiap frame
//
// spec.type: text | trophy | medal | coin | globe | bars | card | shapes | rings
// umum: position (center|upper|lower|left|right), scale, color, spin (putaran/detik), at (detik muncul)
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import { TextGeometry } from "three/addons/geometries/TextGeometry.js";
import { clamp, ease, seeded } from "./anim.js";
import { palette as mkPalette, shade } from "./modern.js";

export const MG3D_TYPES = ["text", "trophy", "medal", "coin", "globe", "bars", "card", "shapes", "rings"];

export async function createMG3D(parent, { palette: pal = "edu", font = "/_engine/node_modules/three/examples/fonts/helvetiker_bold.typeface.json" } = {}) {
  const P = pal.colors ? pal : mkPalette(pal);
  const W = innerWidth, H = innerHeight, aspect = W / H, portrait = H > W;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:none";
  parent.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(35, aspect, 0.1, 100);
  camera.position.set(0, 0, 10);
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(4, 6, 8); scene.add(key);
  const rim = new THREE.DirectionalLight(new THREE.Color(P.colors[1]), 2.2); rim.position.set(-6, 2, -4); scene.add(rim);
  const rim2 = new THREE.DirectionalLight(new THREE.Color(P.colors[0]), 1.4); rim2.position.set(6, -3, -2); scene.add(rim2);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x222233, 0.6));
  const visH = 2 * 10 * Math.tan(THREE.MathUtils.degToRad(17.5)), visW = visH * aspect;
  const fontData = await new FontLoader().loadAsync(font).catch(() => null);
  const tex = {};
  const loadTex = async (src) => { if (!src || tex[src]) return; tex[src] = await new THREE.TextureLoader().loadAsync(src).catch(() => null); if (tex[src]) tex[src].colorSpace = THREE.SRGBColorSpace; };

  const C = (c, i = 0) => new THREE.Color(c ?? P.colors[i]);
  const metal = (c, r = 0.22) => new THREE.MeshStandardMaterial({ color: C(c), metalness: 0.95, roughness: r });
  const glossy = (c, r = 0.12) => new THREE.MeshPhysicalMaterial({ color: C(c), metalness: 0.05, roughness: r, clearcoat: 1, clearcoatRoughness: 0.08 });
  const GOLD = "#f4c542";
  const labelTex = (text, color = "#fff", size = 96) => {
    const c = document.createElement("canvas"), g = c.getContext("2d");
    g.font = `800 ${size}px 'Plus Jakarta Sans', Arial, sans-serif`;
    const w = Math.ceil(g.measureText(text).width) + 24; c.width = w; c.height = size * 1.35;
    g.font = `800 ${size}px 'Plus Jakarta Sans', Arial, sans-serif`; g.fillStyle = color; g.textBaseline = "middle"; g.fillText(text, 12, c.height / 2);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return { t, ratio: w / c.height };
  };
  const sprite = (text, color, h = 0.42) => { const { t, ratio } = labelTex(String(text), color); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(h * ratio, h, 1); return s; };

  // ---------- pembuat objek: kembalikan fungsi update(t, local, dur, q) ----------
  const B = {
    text(g, s) {
      if (!fontData) return () => {};
      const size = 1, chars = [...String(s.text || "3D")], letters = [];
      const res = fontData.data.resolution, glyphs = fontData.data.glyphs;
      let x = 0;
      const front = s.metal ? metal(s.color ?? GOLD, 0.18) : glossy(s.color ?? P.colors[0]);
      const side = metal(shade(s.color ?? (s.metal ? GOLD : P.colors[0]), -0.45), 0.3);
      chars.forEach((ch) => {
        const adv = ((glyphs[ch] || glyphs["?"] || { ha: 600 }).ha / res) * size;
        if (ch.trim()) {
          const geo = new TextGeometry(ch, { font: fontData, size, depth: s.depth ?? 0.4, curveSegments: 8, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.035, bevelSegments: 4 });
          geo.computeBoundingBox(); const bb = geo.boundingBox;
          geo.translate(-(bb.max.x + bb.min.x) / 2, -(bb.max.y + bb.min.y) / 2, -(s.depth ?? 0.4) / 2);
          const m = new THREE.Mesh(geo, [front, side]);
          m.position.x = x + adv / 2; g.add(m); letters.push(m);
        }
        x += adv;
      });
      letters.forEach((m) => (m.position.x -= x / 2));
      const fit = Math.min((visW * (portrait ? 0.86 : 0.7)) / x, visH * 0.32);
      g.scale.setScalar(fit * (s.scale || 1));
      return (t, local, dur) => letters.forEach((m, i) => {
        const q = clamp((local - (s.at ?? 0.15) - i * 0.07) / 0.7), k = ease.outBack(q);
        m.rotation.x = (1 - k) * -Math.PI / 2 + Math.sin(t * 1.4 + i * 0.6) * 0.06;
        m.rotation.y = Math.sin(t * 0.9 + i * 0.4) * 0.18;
        m.position.y = (1 - ease.outCubic(q)) * -1.2 + Math.sin(t * 1.6 + i * 0.5) * 0.05;
        m.scale.setScalar(Math.max(0.001, ease.outCubic(q)));
      });
    },
    trophy(g, s) {
      const gold = metal(s.color ?? GOLD, 0.16), dark = metal("#2b2b33", 0.35);
      const pts = [[0, 0], [0.55, 0], [0.55, 0.12], [0.2, 0.2], [0.14, 0.55], [0.22, 0.75], [0.62, 0.95], [0.85, 1.55], [0.92, 2.1], [0.88, 2.15], [0.0, 2.15]].map(([x, y]) => new THREE.Vector2(x, y));
      const cup = new THREE.Mesh(new THREE.LatheGeometry(pts, 64), gold); g.add(cup);
      [-1, 1].forEach((sd) => { const h = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.07, 16, 48, Math.PI * 1.15), gold); h.position.set(sd * 0.92, 1.55, 0); h.rotation.z = sd > 0 ? -Math.PI * 0.55 : Math.PI * 1.55; g.add(h); });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.45, 48), dark); base.position.y = -0.22; g.add(base);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.2, 0.02), gold); plate.position.set(0, -0.22, 0.82); g.add(plate);
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), glossy(P.colors[0])); star.position.y = 2.5; g.add(star);
      g.children.forEach((m) => (m.position.y -= 1.1));
      g.scale.setScalar((portrait ? 1.25 : 1.15) * (s.scale || 1));
      return (t) => { g.rotation.y = t * (s.spin ?? 0.35) * Math.PI * 2 * 0.5; star.rotation.y = t * 2; star.position.y = 1.4 + Math.sin(t * 2) * 0.08; };
    },
    medal(g, s) {
      const gold = metal(s.color ?? GOLD, 0.18);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.14, 72), s.image && tex[s.image] ? [gold, new THREE.MeshStandardMaterial({ map: tex[s.image], metalness: 0.3, roughness: 0.4 }), gold] : gold);
      disc.rotation.x = Math.PI / 2; g.add(disc);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.05, 16, 72), metal(shade(s.color ?? GOLD, -0.2))); ring.position.z = 0.08; g.add(ring);
      if (!s.image) { const st = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape(0.5, 0.22), { depth: 0.08, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02 }), metal(shade(s.color ?? GOLD, 0.15), 0.12)); st.position.z = 0.06; g.add(st); }
      [-1, 1].forEach((sd) => { const r = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.8, 0.03), glossy(sd < 0 ? P.colors[0] : P.colors[2] || P.colors[1], 0.4)); r.position.set(sd * 0.32, 1.65, -0.1); r.rotation.z = sd * 0.32; g.add(r); });
      g.position.y -= 0.55; g.scale.setScalar((portrait ? 1.15 : 1.0) * (s.scale || 1));
      return (t) => { g.rotation.y = Math.sin(t * 1.2) * 0.6; g.rotation.z = Math.sin(t * 0.9) * 0.05; };
    },
    coin(g, s) {
      const gold = metal(s.color ?? GOLD, 0.2), face = new THREE.MeshStandardMaterial({ map: s.image && tex[s.image] ? tex[s.image] : faceTex(s.text ?? "★"), metalness: 0.35, roughness: 0.3 });
      const c = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.18, 96), [gold, face, face]); c.rotation.x = Math.PI / 2; g.add(c);
      g.scale.setScalar(s.scale || 1);
      return (t, local) => { g.rotation.y = local * (s.spin ?? 0.5) * Math.PI * 2 + (1 - ease.outCubic(clamp(local / 1))) * Math.PI * 3; };
    },
    globe(g, s) {
      const r = 1.6, rng = seeded(4);
      g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 64, 48), new THREE.MeshStandardMaterial({ color: C(shade(P.bg[1], 0.1)), metalness: 0.3, roughness: 0.5, emissive: C(P.colors[1]), emissiveIntensity: 0.08 })));
      g.add(new THREE.Mesh(new THREE.SphereGeometry(r * 1.005, 24, 16), new THREE.MeshBasicMaterial({ color: C(P.colors[1]), wireframe: true, transparent: true, opacity: 0.28 })));
      const pts = []; for (let i = 0; i < 420; i++) { const u = rng() * 2 - 1, a = rng() * Math.PI * 2, q = Math.sqrt(1 - u * u); pts.push(r * 1.01 * q * Math.cos(a), r * 1.01 * u, r * 1.01 * q * Math.sin(a)); }
      const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
      g.add(new THREE.Points(pg, new THREE.PointsMaterial({ color: C(P.colors[0]), size: 0.045 })));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.35, 0.025, 12, 128), metal(P.colors[0], 0.2)); ring.rotation.x = Math.PI / 2.4; g.add(ring);
      const moon = new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), glossy(P.colors[2] || P.colors[0])); g.add(moon);
      g.rotation.z = 0.35; g.scale.setScalar(s.scale || 1);
      return (t) => { g.children[0].rotation.y = g.children[1].rotation.y = g.children[2].rotation.y = t * 0.25; const a = t * 0.9; moon.position.set(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35 * Math.cos(Math.PI / 2.4), Math.sin(a) * r * 1.35 * Math.sin(Math.PI / 2.4)); };
    },
    bars(g, s) {
      const items = s.items || [], n = items.length || 1, max = s.max || Math.max(...items.map((d) => d.value), 1), bw = 0.7, gap = 0.45, span = n * bw + (n - 1) * gap;
      const floor = new THREE.Mesh(new THREE.BoxGeometry(span + 1, 0.06, 2.2), new THREE.MeshStandardMaterial({ color: C(shade(P.bg[1], 0.15)), metalness: 0.2, roughness: 0.6 }));
      floor.position.y = -0.03; g.add(floor);
      const bars = items.map((d, i) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(bw, 1, bw), glossy(d.color || P.colors[i % P.colors.length], 0.18));
        m.position.x = -span / 2 + bw / 2 + i * (bw + gap); g.add(m);
        const v = sprite(`${s.prefix || ""}${d.value}${s.suffix || ""}`, "#fff", 0.38); g.add(v);
        const l = sprite(d.label ?? "", "rgba(255,255,255,.85)", 0.3); l.position.set(m.position.x, -0.35, 0.9); g.add(l);
        return { m, v, h: (d.value / max) * 3 };
      });
      g.position.y = -1.3; g.rotation.x = 0.28;
      const fit = Math.min(1, (visW * 0.86) / (span + 1)); g.scale.setScalar(fit * (s.scale || 1));
      return (t, local) => {
        g.rotation.y = -0.45 + Math.sin(t * 0.35) * 0.18;
        bars.forEach(({ m, v, h }, i) => {
          const k = ease.outBack(clamp((local - (s.at ?? 0.3) - i * 0.18) / 0.8)), hh = Math.max(0.001, h * k);
          m.scale.y = hh; m.position.y = hh / 2; v.position.set(m.position.x, hh + 0.35, 0); v.material.opacity = clamp(k * 2);
        });
      };
    },
    card(g, s) {
      const tx = tex[s.image], ar = tx && tx.image ? tx.image.width / tx.image.height : 4 / 3;
      const h = portrait ? Math.min(visW * 0.85 / ar, visH * 0.5) : visH * 0.62, w = h * ar;
      const edge = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.6 });
      const front = tx ? new THREE.MeshStandardMaterial({ map: tx, roughness: 0.55 }) : glossy(P.colors[0]);
      const card = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), [edge, edge, edge, edge, front, edge]); g.add(card);
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.1, h * 1.1), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 })); sh.position.set(0.25, -0.35, -0.4); g.add(sh);
      (s.pins || []).forEach((p, i) => { const sp = sprite(p.label || p, "#fff", 0.32); sp.position.set((p.x ?? 0) * w / 2, (p.y ?? 0) * h / 2, 0.3); sp.userData.pin = i; g.add(sp); });
      g.scale.setScalar(s.scale || 1);
      return (t, local) => {
        const q = ease.outBack(clamp((local - (s.at ?? 0.1)) / 0.9));
        g.rotation.y = (1 - q) * -1.2 + Math.sin(t * 0.6) * 0.22; g.rotation.x = -0.12 + Math.cos(t * 0.5) * 0.08; g.position.y = Math.sin(t * 0.9) * 0.06;
        g.children.forEach((c) => { if (c.userData.pin != null) { const k = ease.outBack(clamp((local - 0.8 - c.userData.pin * 0.3) / 0.4)); c.material.opacity = clamp(k); c.scale.multiplyScalar(1); } });
      };
    },
    shapes(g, s) {
      const rng = seeded(s.seed || 9), geos = [new THREE.TorusGeometry(0.5, 0.2, 24, 64), new THREE.IcosahedronGeometry(0.55, 0), new THREE.SphereGeometry(0.45, 32, 24), new THREE.TorusKnotGeometry(0.35, 0.12, 96, 16), new THREE.CapsuleGeometry(0.22, 0.6, 8, 16), new THREE.OctahedronGeometry(0.5)];
      const items = Array.from({ length: s.count || 9 }, (_, i) => {
        const m = new THREE.Mesh(geos[i % geos.length], i % 3 === 2 ? metal(P.colors[i % 4], 0.2) : glossy(P.colors[i % 4]));
        const side = rng() < 0.5 ? -1 : 1;
        // landscape: di kiri-kanan judul; portrait: di pita atas-bawah
        const a = rng(), b = rng();
        m.userData = { x: portrait ? (a - 0.5) * visW * 0.9 : side * (visW * (0.22 + a * 0.26)), y: portrait ? side * visH * (0.2 + b * 0.24) : (b - 0.5) * visH * 0.85, z: -rng() * 3, ph: rng() * 6.28, sp: 0.3 + rng() * 0.6, sc: 0.6 + rng() * 0.8 };
        g.add(m); return m;
      });
      return (t, local) => items.forEach((m, i) => {
        const u = m.userData, k = ease.outBack(clamp((local - i * 0.06) / 0.7));
        m.position.set(u.x, u.y + Math.sin(t * u.sp + u.ph) * 0.25, u.z); m.rotation.set(t * u.sp + u.ph, t * u.sp * 0.7, 0); m.scale.setScalar(Math.max(0.001, u.sc * k * (s.scale || 1)));
      });
    },
    rings(g, s) {
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.55, 48, 32), new THREE.MeshStandardMaterial({ color: C(P.colors[0]), emissive: C(P.colors[0]), emissiveIntensity: 0.9, roughness: 0.3 })); g.add(core);
      const rs = [1.0, 1.45, 1.9].map((r, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.05 + i * 0.01, 16, 128), metal(i === 1 ? P.colors[1] : "#d9dee8", 0.18)); g.add(m); return m; });
      g.scale.setScalar(s.scale || 1);
      return (t) => { rs[0].rotation.set(t * 0.9, t * 0.4, 0); rs[1].rotation.set(Math.PI / 2 + t * 0.5, 0, t * 0.6); rs[2].rotation.set(t * 0.3, Math.PI / 3 + t * 0.7, 0); core.scale.setScalar(1 + Math.sin(t * 3) * 0.05); };
    },
  };
  // muka koin: lingkaran gradien palet + teks/simbol di tengah
  function faceTex(text) {
    const n = 512, c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d");
    const gr = g.createLinearGradient(0, 0, n, n); gr.addColorStop(0, P.colors[0]); gr.addColorStop(1, P.colors[1]); g.fillStyle = gr; g.fillRect(0, 0, n, n);
    g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 14; g.beginPath(); g.arc(n / 2, n / 2, n * 0.4, 0, Math.PI * 2); g.stroke();
    const fs = Math.min(260, (n * 0.62) / Math.max(1, [...String(text)].length * 0.6));
    g.fillStyle = "#fff"; g.font = `800 ${fs}px 'Plus Jakarta Sans', Arial, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, n / 2, n / 2 + fs * 0.04);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; return t;
  }
  function starShape(R, r) { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? r : R; i ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } return sh; }

  let root = null, upd = null, cur = null;
  const POSI = { center: [0, 0], upper: [0, 0.2], lower: [0, -0.18], left: [-0.24, 0], right: [0.24, 0] };
  function dispose(o) { o.traverse((c) => { if (c.geometry) c.geometry.dispose(); }); scene.remove(o); }
  return {
    types: MG3D_TYPES,
    async preload(specs = []) { for (const s of specs) { if (s && s.image) await loadTex(s.image); } },
    set(spec) {
      if (root) { dispose(root); root = null; upd = null; }
      cur = spec;
      if (!spec || !B[spec.type]) { renderer.domElement.style.display = "none"; return; }
      root = new THREE.Group(); const fitG = new THREE.Group(), inner = new THREE.Group(); root.add(fitG); fitG.add(inner); scene.add(root);
      upd = B[spec.type](inner, spec);
      // portrait: objek kiri/kanan dipindah ke atas (teks di bawahnya)
      let pos = spec.position || "center";
      if (portrait && (pos === "left" || pos === "right")) pos = "upper";
      const [px, py] = POSI[pos] || POSI.center;
      root.position.set(px * visW, py * visH * (portrait ? 1.1 : 1), 0);
      // auto-fit: objek tunggal tidak boleh melebihi area aman layar
      if (spec.type !== "shapes" && spec.type !== "text") {
        upd(0, 99, 100); const sz = new THREE.Box3().setFromObject(inner).getSize(new THREE.Vector3());
        const side = pos === "left" || pos === "right", maxW = visW * (side ? 0.42 : 0.86), maxH = visH * (pos === "center" ? 0.72 : 0.46);
        fitG.scale.setScalar(Math.min(1, maxW / Math.max(sz.x, 1e-3), maxH / Math.max(sz.y, 1e-3)));
      }
      renderer.domElement.style.display = "block";
    },
    frame(t, local, dur) {
      if (!root) return;
      const s = cur, inQ = ease.outBack(clamp((local - (s.at ?? 0) + 0.05) / 0.7)), outQ = ease.inOutQuad(clamp((dur - local) / 0.3));
      if (s.type !== "text" && s.type !== "shapes" && s.type !== "bars") root.scale.setScalar(Math.max(0.001, inQ * outQ)); else root.scale.setScalar(Math.max(0.001, outQ));
      camera.position.set(Math.sin(t * 0.3) * 0.25, Math.cos(t * 0.25) * 0.12, 10 - local * 0.12);
      camera.lookAt(0, 0, 0);
      upd && upd(t, local, dur);
      renderer.render(scene, camera);
    },
  };
}
