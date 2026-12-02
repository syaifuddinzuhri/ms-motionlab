// Lapisan efek sinematik deterministik untuk scene apa pun (DOM, SVG, Canvas, Three.js).
// Memberi "rasa film": color grade, grain, vignette, kabut, partikel, kedip cahaya, petir,
// light leak, letterbox, transisi antar-scene, dan goyangan kamera.
//
//   import { createFX } from "/_engine/lib/fx.js";
//   const fx = createFX({ mood: "horor", target: document.querySelector("#world") });  // di setup()
//   const st = fx.frame(t, ctx);   // di frame(); st.shake = {x,y,r} (vmin, derajat) untuk kamera
//
// Urutan lapisan (z-index): target (scene kamu) < 20 kabut < 30 partikel < 40 tint/leak
//   < 50 TEKS kamu < 60 vignette < 70 grain < 80 letterbox < 90 transisi < caption engine.
// Semua dihitung dari t → frame mana pun bisa dirender ulang persis sama.
import { clamp, lerp, ease, seeded, wobble } from "./anim.js";

// ---------- preset suasana ----------
// grade = CSS filter untuk target; tint = warna overlay; fog/particles/flicker/dll. 0 = mati.
export const MOODS = {
  horor: {
    grade: { contrast: 1.12, saturate: 0.62, brightness: 0.95, sepia: 0.1, hue: -8 },
    tint: "rgba(30,70,60,.14)", grain: 0.09, vignette: 0.7, fog: { color: "130,150,155", amount: 0.3, speed: 0.5, low: true },
    particles: { type: "dust", count: 40 }, flicker: 0.14, lightning: 0, leak: 0, letterbox: 0.1, transition: "dip", shake: 0.35,
  },
  misteri: {
    grade: { contrast: 1.1, saturate: 0.7, brightness: 0.86, hue: 8 },
    tint: "rgba(40,40,110,.15)", grain: 0.08, vignette: 0.7, fog: { color: "170,180,220", amount: 0.45, speed: 0.4, low: false },
    particles: { type: "dust", count: 35 }, flicker: 0.05, leak: 0, letterbox: 0.1, transition: "blur", shake: 0.2,
  },
  malam: {
    grade: { contrast: 1.08, saturate: 0.8, brightness: 0.88, hue: 12 },
    tint: "rgba(20,40,120,.14)", grain: 0.06, vignette: 0.6, fog: { color: "150,170,220", amount: 0.3, speed: 0.3, low: true },
    particles: { type: "fireflies", count: 26 }, flicker: 0, leak: 0, letterbox: 0, transition: "fade", shake: 0.12,
  },
  hujan: {
    grade: { contrast: 1.1, saturate: 0.6, brightness: 0.82, hue: 5 },
    tint: "rgba(40,60,90,.18)", grain: 0.07, vignette: 0.7, fog: { color: "180,190,205", amount: 0.4, speed: 0.8, low: false },
    particles: { type: "rain", count: 160 }, flicker: 0.04, lightning: 0.6, leak: 0, letterbox: 0, transition: "dip", shake: 0.15,
  },
  epik: {
    grade: { contrast: 1.18, saturate: 1.12, brightness: 0.98 },
    tint: "rgba(255,140,50,.08)", grain: 0.05, vignette: 0.55, fog: { color: "255,215,180", amount: 0.3, speed: 0.6, low: true },
    particles: { type: "embers", count: 50 }, flicker: 0, leak: 0.25, letterbox: 0.12, transition: "zoom", shake: 0.18,
  },
  hangat: {
    grade: { contrast: 1.04, saturate: 1.08, sepia: 0.12 },
    tint: "rgba(255,170,80,.10)", grain: 0.06, vignette: 0.4, fog: 0,
    particles: { type: "bokeh", count: 16 }, flicker: 0, leak: 0.35, letterbox: 0, transition: "fade", shake: 0.1,
  },
  dokumenter: {
    grade: { contrast: 1.07, saturate: 0.9 },
    tint: "rgba(0,0,0,0)", grain: 0.05, vignette: 0.45, fog: 0,
    particles: { type: "dust", count: 22 }, flicker: 0, leak: 0.1, letterbox: 0.08, transition: "fade", shake: 0.1,
  },
  sains: {
    grade: { contrast: 1.05, saturate: 1.06 },
    tint: "rgba(40,140,255,.05)", grain: 0.04, vignette: 0.35, fog: 0,
    particles: { type: "dots", count: 40 }, flicker: 0, leak: 0, letterbox: 0, transition: "zoom", shake: 0.06,
  },
  ceria: {
    grade: { contrast: 1.04, saturate: 1.2, brightness: 1.03 },
    tint: "rgba(0,0,0,0)", grain: 0, vignette: 0.15, fog: 0,
    particles: { type: "bokeh", count: 14 }, flicker: 0, leak: 0.2, letterbox: 0, transition: "whip", shake: 0.05,
  },
  none: { grade: {}, tint: "rgba(0,0,0,0)", grain: 0, vignette: 0, fog: 0, particles: null, flicker: 0, leak: 0, letterbox: 0, transition: "cut", shake: 0 },
};

// Gerakan kamera bawaan per suasana (dipakai bergiliran kalau scene tidak menyebut "move")
export const MOVES = {
  horor: ["push-in", "handheld", "pan-left", "push-in", "tilt-up", "pull-out"],
  misteri: ["push-in", "pan-right", "drift", "push-in", "pull-out"],
  default: ["push-in", "pan-right", "pull-out", "pan-left", "tilt-up", "drift"],
};

const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const layer = (z, css = "") => {
  const d = document.createElement("div");
  d.style.cssText = `position:fixed;inset:0;pointer-events:none;z-index:${z};${css}`;
  document.body.appendChild(d);
  return d;
};

// Goyangan kamera halus (handheld): amount 0..1 → {x,y (vmin), r (derajat)}
export function shake(t, amount = 0.3, seed = 1) {
  return { x: wobble(t, seed, 0.9) * 1.6 * amount, y: wobble(t, seed + 5, 0.7) * 1.2 * amount, r: wobble(t, seed + 9, 0.5) * 0.6 * amount };
}

// Kedip cahaya (lampu/obor): 0 = normal, 1 = padam. Deterministik dari t.
export function flickerAt(t, strength = 0.15) {
  if (!strength) return 0;
  const k = Math.floor(t * 14), base = hash(k) * 0.35;
  const dip = hash(Math.floor(t * 1.3) + 99) > 0.82 && hash(k + 7) > 0.4 ? 0.9 : 0; // sesekali hampir padam
  return clamp((base + dip) * strength * 2.2);
}

// Kamera 2.5D: gerak per scene, selalu bergerak pelan (tidak pernah diam total).
// move: push-in | pull-out | pan-left | pan-right | tilt-up | tilt-down | drift | handheld | orbit | static
export function cameraMove(move, local, dur, { zoom = 1, strength = 1 } = {}) {
  const p = ease.inOutSine(clamp(local / dur));
  const s = strength;
  const m = {
    "push-in": { z: lerp(1, 1.18 * s + (1 - s), p), x: 0, y: 0 },
    "pull-out": { z: lerp(1.2 * s + (1 - s), 1, p), x: 0, y: 0 },
    "pan-left": { z: 1.12, x: lerp(6, -6, p) * s, y: 0 },
    "pan-right": { z: 1.12, x: lerp(-6, 6, p) * s, y: 0 },
    "tilt-up": { z: 1.12, x: 0, y: lerp(5, -5, p) * s },
    "tilt-down": { z: 1.12, x: 0, y: lerp(-5, 5, p) * s },
    drift: { z: lerp(1.05, 1.12, p), x: lerp(-2.5, 2.5, p) * s, y: lerp(1, -1, p) * s },
    handheld: { z: lerp(1.08, 1.16, p), x: 0, y: 0 },
    orbit: { z: 1.1, x: Math.sin(p * Math.PI - Math.PI / 2) * 7 * s, y: 0 },
    static: { z: lerp(1, 1.03, p), x: 0, y: 0 },
  }[move] || { z: lerp(1, 1.12, p), x: 0, y: 0 };
  return { z: m.z * zoom, x: m.x, y: m.y, p };
}

// ---------- createFX ----------
export function createFX(opts = {}) {
  const base = MOODS[opts.mood] || MOODS[opts.mood === undefined ? "dokumenter" : "none"] || MOODS.none;
  const M = { ...base, ...opts };              // opsi manual menimpa preset
  if (opts.fog === undefined) M.fog = base.fog;
  const W = innerWidth, H = innerHeight, portrait = H > W;
  const target = opts.target || null;
  const rng = seeded(opts.seed || 11);

  // kabut: 3 pita gradien besar yang bergeser dengan kecepatan berbeda
  const fogLayer = layer(20, "overflow:hidden");
  const fogBands = [];
  if (M.fog) {
    for (let i = 0; i < 3; i++) {
      const b = document.createElement("div");
      const top = M.fog.low ? 60 + i * 9 : 10 + i * 28;
      b.style.cssText = `position:absolute;left:-60%;width:220%;top:${top}%;height:${M.fog.low ? 55 : 45}%;
        background:radial-gradient(ellipse at 30% 50%,rgba(${M.fog.color},.55),rgba(${M.fog.color},0) 60%),
                   radial-gradient(ellipse at 75% 55%,rgba(${M.fog.color},.45),rgba(${M.fog.color},0) 55%);
        filter:blur(${Math.round(Math.min(W, H) * 0.02)}px)`;
      fogLayer.appendChild(b); fogBands.push(b);
    }
  }

  // partikel di canvas setengah resolusi (cukup tajam, lebih ringan)
  const pc = document.createElement("canvas");
  const PS = 0.5; pc.width = Math.round(W * PS); pc.height = Math.round(H * PS);
  pc.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:30";
  document.body.appendChild(pc);
  const pctx = pc.getContext("2d");
  const parts = [];
  if (M.particles) for (let i = 0; i < (M.particles.count || 30); i++) parts.push({ a: rng(), b: rng(), c: rng(), d: rng(), e: rng() });

  const tint = layer(40, `background:${M.tint || "transparent"};mix-blend-mode:soft-light`);
  const leak = layer(45, "mix-blend-mode:screen;opacity:0");
  const vign = layer(60, `background:radial-gradient(ellipse at 50% 48%,rgba(0,0,0,0) ${Math.round(70 - M.vignette * 30)}%,rgba(0,0,0,${0.35 + M.vignette * 0.55}) 100%)`);
  if (!M.vignette) vign.style.display = "none";

  // grain: 6 tile noise dibuat sekali, dipakai bergiliran per frame
  const gc = document.createElement("canvas");
  gc.width = Math.round(W / 2); gc.height = Math.round(H / 2);
  gc.style.cssText = `position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:70;mix-blend-mode:overlay;opacity:${M.grain};image-rendering:auto`;
  document.body.appendChild(gc);
  const gctx = gc.getContext("2d");
  const grains = [];
  if (M.grain) for (let k = 0; k < 6; k++) {
    const img = gctx.createImageData(gc.width, gc.height), r = seeded(100 + k);
    for (let i = 0; i < img.data.length; i += 4) { const v = 128 + (r() - 0.5) * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
    grains.push(img);
  } else gc.style.display = "none";

  // letterbox (default hanya landscape; portrait butuh ruang)
  const lbAmt = M.letterbox && (!portrait || opts.letterboxPortrait) ? M.letterbox : 0;
  const lbTop = layer(80, `bottom:auto;height:${lbAmt * 50}%;background:#000`);
  const lbBot = layer(80, `top:auto;height:${lbAmt * 50}%;background:#000`);
  if (!lbAmt) { lbTop.style.display = lbBot.style.display = "none"; }

  const black = layer(90, "background:#000;opacity:0");
  const white = layer(91, "background:#fff;opacity:0");

  // petir: waktu kilat seeded
  const bolts = [];
  if (M.lightning) { const r = seeded(77); let at = 1.5 + r() * 3; for (let i = 0; i < 40; i++) { bolts.push(at); at += 4 + r() * 7 / M.lightning; } }

  function drawParticles(t) {
    const w = pc.width, h = pc.height, u = Math.min(w, h);
    pctx.clearRect(0, 0, w, h);
    if (!M.particles) return;
    const type = M.particles.type;
    for (const q of parts) {
      if (type === "rain") {
        const sp = 1.6 + q.c * 1.2, y = ((q.b + t * sp) % 1.2) - 0.1, x = (q.a + y * 0.12) % 1;
        pctx.strokeStyle = `rgba(200,215,235,${0.18 + q.d * 0.3})`; pctx.lineWidth = Math.max(1, u * 0.0025);
        pctx.beginPath(); pctx.moveTo(x * w, y * h); pctx.lineTo(x * w - u * 0.012, y * h + u * (0.04 + q.e * 0.03)); pctx.stroke();
        continue;
      }
      let x, y, r, a, col;
      if (type === "embers") {
        const life = (q.b + t * (0.06 + q.c * 0.08)) % 1;
        x = q.a + Math.sin(t * (0.8 + q.d) + q.e * 6) * 0.03; y = 1.05 - life * 1.15;
        r = u * (0.002 + q.d * 0.004); a = Math.sin(life * Math.PI) * (0.5 + q.e * 0.5); col = `255,${140 + Math.round(q.c * 80)},60`;
      } else if (type === "fireflies") {
        x = q.a + Math.sin(t * 0.4 * (0.5 + q.c) + q.d * 9) * 0.06; y = 0.35 + q.b * 0.55 + Math.cos(t * 0.3 * (0.5 + q.e) + q.a * 9) * 0.04;
        r = u * (0.003 + q.c * 0.003); a = Math.max(0, Math.sin(t * (1 + q.d * 2) + q.e * 9)) * 0.9; col = "210,255,120";
      } else if (type === "bokeh") {
        x = q.a + Math.sin(t * 0.08 + q.d * 9) * 0.05; y = q.b + Math.cos(t * 0.07 + q.e * 9) * 0.04;
        r = u * (0.03 + q.c * 0.07); a = 0.06 + q.d * 0.1; col = q.e > 0.5 ? "255,210,150" : "255,255,255";
      } else if (type === "snow" || type === "ash") {
        const yy = (q.b + t * (0.04 + q.c * 0.05)) % 1.1; y = yy - 0.05; x = q.a + Math.sin(t * 0.6 + q.d * 9) * 0.03;
        r = u * (0.002 + q.d * 0.004); a = 0.35 + q.e * 0.5; col = type === "snow" ? "255,255,255" : "170,165,160";
      } else if (type === "dots") {
        x = q.a + Math.sin(t * 0.1 + q.d * 9) * 0.02; y = (q.b - t * 0.01 * (0.5 + q.c) + 10) % 1;
        r = u * (0.0015 + q.c * 0.0025); a = 0.25 + Math.sin(t + q.e * 9) * 0.2; col = "140,200,255";
      } else { // dust: debu melayang tertangkap cahaya
        x = (q.a + t * 0.006 * (q.c - 0.5) + 10) % 1; y = (q.b + Math.sin(t * 0.2 + q.d * 9) * 0.02 - t * 0.004 * q.e + 10) % 1;
        r = u * (0.0012 + q.c * 0.0025); a = (0.2 + 0.5 * Math.max(0, Math.sin(t * 0.7 + q.e * 9))) * 0.8; col = "255,245,230";
      }
      const g = pctx.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * 2.5);
      g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.4, `rgba(${col},${a * 0.5})`); g.addColorStop(1, `rgba(${col},0)`);
      pctx.fillStyle = g; pctx.beginPath(); pctx.arc(x * w, y * h, r * 2.5, 0, Math.PI * 2); pctx.fill();
    }
  }

  // Transisi: tipe dari scene.data.transition (masuk ke scene ini) atau preset suasana.
  // dip = lewat hitam, flash = kilat putih, blur = buram, cut = langsung. fade/zoom/whip dikerjakan template.
  function transition(ctx) {
    const { scene, local, timeline } = ctx, dur = scene.duration, i = scene.index;
    const tin = scene.data.transition || M.transition;
    const next = timeline[i + 1], tout = next ? next.data.transition || M.transition : "end";
    let b = 0, w = 0, blur = 0;
    if (i > 0) {
      if (tin === "dip") b = Math.max(b, 1 - ease.outCubic(clamp(local / 0.45)));
      if (tin === "flash") w = Math.max(w, 0.9 * (1 - ease.outCubic(clamp(local / 0.35))));
      if (tin === "blur") blur = Math.max(blur, 1 - ease.outCubic(clamp(local / 0.6)));
    } else b = 1 - clamp(local / 0.6);                       // buka dari hitam
    if (tout === "dip") b = Math.max(b, 1 - clamp((dur - local) / 0.3));
    if (tout === "blur") blur = Math.max(blur, 1 - clamp((dur - local) / 0.4));
    if (tout === "end") b = Math.max(b, 1 - clamp((dur - local) / 0.8)); // tutup ke hitam
    return { black: b, white: w, blur, in: tin, out: tout };
  }

  return {
    mood: M,
    shake: (t, amt = M.shake, seed) => shake(t, amt, seed),
    frame(t, ctx, extra = {}) {
      const fps = ctx.fps || 30, fi = Math.round(t * fps);
      // kabut
      fogBands.forEach((b, i) => {
        const sp = (M.fog.speed || 0.5) * (0.6 + i * 0.35);
        b.style.transform = `translateX(${Math.sin(t * 0.05 * sp + i * 2) * 18 + ((t * sp * 1.5) % 40) * (i % 2 ? -1 : 1) * 0.25}%)`;
        b.style.opacity = (M.fog.amount ?? 0.5) * (0.65 + 0.35 * Math.sin(t * 0.25 + i * 1.7)) * (extra.fog ?? 1);
      });
      drawParticles(t);
      if (grains.length) gctx.putImageData(grains[fi % grains.length], 0, 0);
      // light leak bergerak pelan
      if (M.leak) {
        const lx = 50 + Math.sin(t * 0.15) * 45, ly = 30 + Math.cos(t * 0.11) * 25;
        leak.style.background = `radial-gradient(circle at ${lx}% ${ly}%,rgba(255,150,70,.55),rgba(255,80,120,.18) 35%,rgba(0,0,0,0) 60%)`;
        leak.style.opacity = M.leak * (0.6 + 0.4 * Math.sin(t * 0.4));
      }
      const tr = transition(ctx);
      // petir
      let bolt = 0;
      for (const at of bolts) { const d = t - at; if (d >= 0 && d < 0.5) bolt = Math.max(bolt, d < 0.08 ? 1 : d > 0.16 && d < 0.24 ? 0.7 : 0); }
      if (extra.lightning) { const d = ctx.local - (extra.lightningAt ?? 0.3); if (d >= 0 && d < 0.4) bolt = Math.max(bolt, d < 0.07 ? 1 : d > 0.14 && d < 0.2 ? 0.75 : 0); }
      black.style.opacity = tr.black;
      white.style.opacity = Math.max(tr.white, bolt * 0.75);
      // color grade + kedip pada target
      if (target) {
        const g = M.grade || {}, fl = flickerAt(t, extra.flicker ?? M.flicker);
        const br = (g.brightness ?? 1) * (1 - fl * 0.55) * (1 + bolt * 0.6);
        target.style.filter = `contrast(${g.contrast ?? 1}) saturate(${g.saturate ?? 1}) brightness(${br.toFixed(3)}) sepia(${g.sepia ?? 0}) hue-rotate(${g.hue ?? 0}deg)` +
          (tr.blur > 0.01 ? ` blur(${(tr.blur * Math.min(W, H) * 0.02).toFixed(1)}px)` : "");
      }
      return { shake: shake(t, extra.shake ?? M.shake), transition: tr, bolt };
    },
  };
}
