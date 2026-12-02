// Gaya motion graphic modern: palet warna, background bergerak, transisi grafis, dekorasi.
// Semua deterministik (dihitung dari t), responsif (vmin), dan bisa dipakai template apa pun.
//
//   import { palette, applyTheme, createBackground, createTransitions, createConfetti } from "/_engine/lib/modern.js";
//   const P = palette("neon"); applyTheme(P);                      // CSS var --bg1 --bg2 --c1..--c4 --text --ink
//   const bg = createBackground(el, { style: "mesh", palette: P }); // di setup()
//   const tr = createTransitions({ palette: P, root: wrapperEl });  // di setup()
//   bg.frame(t, cam); tr.frame(ctx);                                // di frame()
//
// Background : mesh | aurora | grid | dots | waves | shapes | network | notebook | spotlight | gradient | newsprint | lights | techgrid | stage | studio
// Transisi   : wipe | wipe-up | diagonal | circle | slices | blinds | pixel | ink | zoom | whip | push | glitch | flare | rgb | paper | fade | cut
// Dekorasi   : createConfetti, createLiquid (cairan 3D mengkilap), marker, newsprintURL
import { clamp, lerp, ease, seeded } from "./anim.js";

// ---------- palet ----------
export const PALETTES = {
  edu:    { bg: ["#0d1b3e", "#1b3a6b"], colors: ["#ffd166", "#4cc9f0", "#06d6a0", "#ff7b72"], text: "#ffffff" },
  neon:   { bg: ["#0a0420", "#1d0b45"], colors: ["#ff2e88", "#7b5cff", "#00e5ff", "#ffd23f"], text: "#ffffff" },
  ocean:  { bg: ["#03142b", "#0a3a66"], colors: ["#2ec4ff", "#00f5d4", "#4361ee", "#ffd166"], text: "#ffffff" },
  sunset: { bg: ["#24092f", "#5c1a4a"], colors: ["#ff7a59", "#ffb347", "#ff4f81", "#ffd6a5"], text: "#ffffff" },
  forest: { bg: ["#06191a", "#0e3b2e"], colors: ["#2ee6a6", "#a7f432", "#ffd166", "#4cc9f0"], text: "#ffffff" },
  royal:  { bg: ["#0d0a2b", "#2a1d70"], colors: ["#8b74ff", "#ffcc4d", "#3ddcff", "#ff6b9a"], text: "#ffffff" },
  mono:   { bg: ["#0b0b0f", "#1d1d26"], colors: ["#ffcc00", "#ffffff", "#5ee7ff", "#ff5c5c"], text: "#ffffff" },
  fire:   { bg: ["#1a0505", "#4a0f0a"], colors: ["#ff5a1f", "#ffb800", "#ff2d55", "#fff1c1"], text: "#ffffff" },
  candy:  { bg: ["#fff0f7", "#ffe1ef"], colors: ["#ff4f9a", "#7a5cff", "#16c0b0", "#ffb703"], text: "#1d1240", light: true },
  pastel: { bg: ["#f5f3ff", "#e6f4ff"], colors: ["#7c6cff", "#ff8fab", "#38c6b4", "#ffb84d"], text: "#1e1b4b", light: true },
  sport:  { bg: ["#070707", "#1b0f0f"], colors: ["#e3132c", "#ffffff", "#ff8a00", "#24b47e"], text: "#ffffff" },
  promo:  { bg: ["#0b0614", "#22103f"], colors: ["#a855f7", "#ffffff", "#f43f5e", "#22d3ee"], text: "#ffffff" },
  paper:  { bg: ["#fbf8f1", "#f3ecdc"], colors: ["#ff6b35", "#2a9d8f", "#3a86ff", "#ffbe0b"], text: "#1f1a14", light: true },
};

export function palette(p = "edu") {
  const base = typeof p === "string" ? PALETTES[p] || PALETTES.edu : { ...PALETTES.edu, ...p };
  const P = { ...base, colors: [...base.colors] };
  P.ink = P.light ? P.text : P.bg[0];                    // warna teks di atas aksen
  P.glass = P.light ? "rgba(255,255,255,.62)" : "rgba(255,255,255,.08)";
  P.glassBorder = P.light ? "rgba(30,20,60,.10)" : "rgba(255,255,255,.16)";
  P.soft = P.light ? "rgba(20,10,50,.55)" : "rgba(255,255,255,.72)";
  return P;
}

export function applyTheme(P, root = document.documentElement) {
  const set = (k, v) => root.style.setProperty("--" + k, v);
  set("bg1", P.bg[0]); set("bg2", P.bg[1]); set("text", P.text); set("ink", P.ink);
  set("glass", P.glass); set("glass-border", P.glassBorder); set("soft", P.soft);
  P.colors.forEach((c, i) => set("c" + (i + 1), c));
  set("accent", P.colors[0]);
}

// hex → rgba string
export function rgba(hex, a = 1) {
  const h = hex.replace("#", ""), n = parseInt(h.length === 3 ? h.split("").map((x) => x + x).join("") : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
// gelap/terangkan warna hex (amt -1..1)
export function shade(hex, amt) {
  const h = hex.replace("#", ""), n = parseInt(h.length === 3 ? h.split("").map((x) => x + x).join("") : h, 16);
  const f = (c) => Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt);
  return "#" + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(f).map((c) => c.toString(16).padStart(2, "0")).join("");
}

// tekstur noise statis (sekali), dipakai sebagai background-image
let NOISE_URL = null;
export function noiseURL() {
  if (NOISE_URL) return NOISE_URL;
  const c = document.createElement("canvas"); c.width = c.height = 220;
  const g = c.getContext("2d"), img = g.createImageData(220, 220), r = seeded(5);
  for (let i = 0; i < img.data.length; i += 4) { const v = r() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; }
  g.putImageData(img, 0, 0);
  return (NOISE_URL = c.toDataURL());
}

// tekstur kertas koran kusut (dibuat sekali per ukuran), untuk background/transisi gaya promo
const NEWS = {};
export function newsprintURL(w = innerWidth, h = innerHeight, { dark = true, seed = 21 } = {}) {
  const key = w + "x" + h + dark + seed;
  if (NEWS[key]) return NEWS[key];
  const S = 0.6, c = document.createElement("canvas"); c.width = Math.round(w * S); c.height = Math.round(h * S);
  const g = c.getContext("2d"), r = seeded(seed), W = c.width, H = c.height, u = Math.min(W, H);
  g.fillStyle = dark ? "#2b2b2b" : "#e9e4d6"; g.fillRect(0, 0, W, H);
  const ink = dark ? "rgba(225,225,225," : "rgba(30,30,30,";
  const cols = Math.max(3, Math.round(W / (u * 0.22))), cw = W / cols;
  for (let ci = 0; ci < cols; ci++) {
    let y = u * 0.03 + r() * u * 0.02;
    while (y < H) {
      if (r() < 0.08) { g.fillStyle = ink + "0.55)"; g.fillRect(ci * cw + cw * 0.06, y, cw * (0.5 + r() * 0.38), u * 0.026); y += u * 0.045; continue; } // judul
      if (r() < 0.04) { g.fillStyle = ink + "0.18)"; g.fillRect(ci * cw + cw * 0.06, y, cw * 0.88, u * 0.12); y += u * 0.14; continue; }   // foto
      g.fillStyle = ink + (0.22 + r() * 0.12) + ")";
      g.fillRect(ci * cw + cw * 0.06, y, cw * (r() < 0.12 ? 0.3 + r() * 0.5 : 0.86), u * 0.0055);
      y += u * 0.011;
    }
  }
  for (let i = 0; i < 26; i++) {      // kusut: bidang terang/gelap acak
    const x = r() * W, y = r() * H, rr = u * (0.15 + r() * 0.5), gr = g.createRadialGradient(x, y, 0, x, y, rr), lt = r() < 0.5;
    gr.addColorStop(0, lt ? "rgba(255,255,255,.10)" : "rgba(0,0,0,.22)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  g.lineWidth = Math.max(1, u * 0.002);
  for (let i = 0; i < 14; i++) {      // garis lipatan
    const x1 = r() * W, y1 = r() * H, a = r() * Math.PI, L = u * (0.3 + r() * 0.9);
    g.strokeStyle = "rgba(255,255,255,.08)"; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 + Math.cos(a) * L, y1 + Math.sin(a) * L); g.stroke();
    g.strokeStyle = "rgba(0,0,0,.25)"; g.beginPath(); g.moveTo(x1 + 2, y1 + 2); g.lineTo(x1 + Math.cos(a) * L + 2, y1 + Math.sin(a) * L + 2); g.stroke();
  }
  return (NEWS[key] = c.toDataURL("image/jpeg", 0.85));
}

// ---------- background ----------
export const BACKGROUNDS = ["mesh", "aurora", "grid", "dots", "waves", "shapes", "network", "notebook", "spotlight", "gradient", "newsprint", "lights", "techgrid", "stage", "studio"];

export function createBackground(parent, { style = "mesh", palette: pal = "edu", seed = 7, intensity = 1, noise = true } = {}) {
  const P = pal.colors ? pal : palette(pal);
  const W = innerWidth, H = innerHeight, u = Math.min(W, H), portrait = H > W;
  const [c1, c2, c3, c4] = P.colors, light = !!P.light;
  const rng = seeded(seed);
  Object.assign(parent.style, { position: "absolute", inset: "0", overflow: "hidden", background: `linear-gradient(160deg,${P.bg[0]},${P.bg[1]})` });
  const add = (css, tag = "div", into = parent) => { const e = document.createElement(tag); e.style.cssText = "position:absolute;" + css; into.appendChild(e); return e; };
  const canvas = (scale = 0.5) => { const c = add("inset:0;width:100%;height:100%", "canvas"); c.width = Math.round(W * scale); c.height = Math.round(H * scale); return c; };
  const blend = light ? "multiply" : "screen";
  let draw = () => {};

  if (style === "mesh" || style === "gradient") {
    const cols = [c1, c2, c3, c4, c2];
    const blobs = cols.map((c, i) => add(`width:${90 + i * 12}vmax;height:${90 + i * 12}vmax;border-radius:50%;mix-blend-mode:${blend};
      background:radial-gradient(circle at 50% 50%,${rgba(c, light ? 0.38 : 0.55 * intensity)} 0%,${rgba(c, 0)} 62%)`));
    const ph = blobs.map(() => [rng() * 6.28, rng() * 6.28, 0.12 + rng() * 0.1]);
    let cone = null;
    if (style === "gradient") cone = add(`left:50%;top:50%;width:180vmax;height:180vmax;margin:-90vmax 0 0 -90vmax;opacity:${light ? 0.25 : 0.35};mix-blend-mode:${blend};
      background:conic-gradient(from 0deg,${c1},${c2},${c3},${c4},${c1})`);
    draw = (t, cam) => {
      blobs.forEach((b, i) => {
        const [a, bb, sp] = ph[i];
        const x = 50 + Math.sin(t * sp + a) * 38 + cam.x * (0.4 + i * 0.15), y = 50 + Math.cos(t * sp * 0.8 + bb) * 32 + cam.y * 0.3;
        b.style.transform = `translate(calc(${x}vw - 50%),calc(${y}vh - 50%)) scale(${1 + Math.sin(t * 0.3 + i) * 0.12})`;
      });
      if (cone) cone.style.transform = `rotate(${t * 12}deg)`;
    };
  }

  if (style === "aurora") {
    const c = canvas(0.4), g = c.getContext("2d");
    const stars = Array.from({ length: 140 }, () => [rng(), rng() * 0.7, rng(), rng()]);
    const bands = [c1, c2, c3].map((col, i) => add(`left:-30%;width:160%;height:${portrait ? 30 : 42}%;top:${8 + i * 14}%;filter:blur(${Math.round(u * 0.05)}px);mix-blend-mode:${blend};
      background:linear-gradient(90deg,${rgba(col, 0)},${rgba(col, 0.75)} 30%,${rgba(c4, 0.35)} 55%,${rgba(col, 0.7)} 75%,${rgba(col, 0)});border-radius:50%`));
    draw = (t, cam) => {
      g.clearRect(0, 0, c.width, c.height);
      for (const [x, y, s, p] of stars) {
        const a = (0.25 + 0.75 * Math.max(0, Math.sin(t * (0.6 + s) + p * 20))) * (light ? 0.3 : 0.85);
        g.fillStyle = light ? `rgba(60,40,120,${a * 0.4})` : `rgba(255,255,255,${a})`;
        g.beginPath(); g.arc(((x + cam.x * 0.002) % 1) * c.width, y * c.height, 0.6 + s * 1.4, 0, 6.283); g.fill();
      }
      bands.forEach((b, i) => {
        b.style.transform = `translateX(${Math.sin(t * 0.13 + i * 2) * 12 + cam.x * 0.5}%) rotate(${-8 + i * 7 + Math.sin(t * 0.2 + i) * 6}deg) skewX(${Math.sin(t * 0.17 + i * 3) * 18}deg)`;
        b.style.opacity = 0.55 + 0.4 * Math.sin(t * 0.35 + i * 1.7);
      });
    };
  }

  if (style === "grid") {
    const glow = add(`left:0;right:0;top:${portrait ? 30 : 22}%;height:40%;background:radial-gradient(ellipse at 50% 100%,${rgba(c1, 0.55)},${rgba(c2, 0.18)} 40%,rgba(0,0,0,0) 70%)`);
    const sun = add(`left:50%;top:${portrait ? 44 : 38}%;width:${portrait ? 40 : 30}vmin;height:${portrait ? 40 : 30}vmin;margin-left:-${portrait ? 20 : 15}vmin;border-radius:50%;
      background:linear-gradient(180deg,${c4},${c1});opacity:.5;-webkit-mask:repeating-linear-gradient(180deg,#000 0 7%,transparent 7% 9%)`);
    const wrap = add(`left:0;right:0;bottom:0;height:${portrait ? 48 : 52}%;perspective:${Math.round(u * 0.5)}px;overflow:hidden;
      -webkit-mask:linear-gradient(180deg,transparent,#000 35%)`);
    const plane = add(`left:-100%;width:300%;top:0;height:220%;transform-origin:50% 0;transform:rotateX(76deg);
      background-image:linear-gradient(${rgba(c2, 0.9)} 2px,transparent 2px),linear-gradient(90deg,${rgba(c2, 0.9)} 2px,transparent 2px);
      background-size:${Math.round(u * 0.09)}px ${Math.round(u * 0.09)}px`, "div", wrap);
    draw = (t, cam) => {
      plane.style.backgroundPosition = `${cam.x * u * 0.01}px ${(t * u * 0.12) % (u * 0.09)}px`;
      glow.style.opacity = 0.8 + 0.2 * Math.sin(t * 0.8);
      sun.style.transform = `translateY(${Math.sin(t * 0.3) * 1.5}vmin)`;
    };
  }

  if (style === "dots") {
    const c = canvas(0.5), g = c.getContext("2d");
    const gap = Math.round(c.width / (portrait ? 18 : 30));
    draw = (t, cam) => {
      g.clearRect(0, 0, c.width, c.height);
      const cx = c.width * (0.5 + Math.sin(t * 0.25) * 0.3), cy = c.height * (0.5 + Math.cos(t * 0.2) * 0.3);
      for (let x = gap / 2; x < c.width; x += gap) for (let y = gap / 2; y < c.height; y += gap) {
        const d = Math.hypot(x - cx, y - cy) / gap, w = 0.5 + 0.5 * Math.sin(d * 0.6 - t * 2.2);
        g.fillStyle = rgba(w > 0.75 ? c1 : c2, (light ? 0.18 : 0.12) + w * (light ? 0.35 : 0.5));
        g.beginPath(); g.arc(x + cam.x * 0.3, y, gap * (0.06 + w * 0.12), 0, 6.283); g.fill();
      }
    };
  }

  if (style === "waves") {
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 1000 1000"); svg.setAttribute("preserveAspectRatio", "none");
    svg.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
    parent.appendChild(svg);
    const cols = [c2, c3, c1, c4];
    const paths = cols.map((col, i) => { const p = document.createElementNS(ns, "path"); p.setAttribute("fill", rgba(col, light ? 0.22 : 0.28 - i * 0.03)); svg.appendChild(p); return p; });
    draw = (t, cam) => paths.forEach((p, i) => {
      const base = 620 + i * 85, amp = 38 - i * 5;
      let d = `M0 1000 L0 ${base}`;
      for (let x = 0; x <= 1000; x += 40) d += ` L${x} ${(base + Math.sin(x * 0.006 + t * (0.5 + i * 0.18) + i * 1.3) * amp + Math.sin(x * 0.013 - t * 0.4 + i) * amp * 0.4).toFixed(1)}`;
      p.setAttribute("d", d + " L1000 1000 Z");
      p.style.transform = `translateX(${cam.x * (i + 1) * 0.2}px)`;
    });
  }

  if (style === "shapes") {
    const types = ["ring", "circle", "tri", "plus", "squiggle", "square", "dotgrid"];
    const n = portrait ? 12 : 16;
    const items = Array.from({ length: n }, (_, i) => {
      const type = types[i % types.length], col = P.colors[i % 4], depth = 0.4 + rng() * 0.9;
      const side = rng() < 0.5 ? rng() * 26 : 74 + rng() * 26;              // condong ke pinggir, tengah lapang buat teks
      rng(); const x = side, y = 4 + rng() * 92, s = (portrait ? 7 : 6) + rng() * 7 * depth;
      const e = add(`left:${x}%;top:${y}%;width:${s}vmin;height:${s}vmin;margin:-${s / 2}vmin 0 0 -${s / 2}vmin;opacity:${(0.35 + depth * 0.45) * (light ? 0.9 : 1)}`);
      const sv = (inner) => `<svg viewBox="0 0 100 100" width="100%" height="100%" style="overflow:visible">${inner}</svg>`;
      e.innerHTML = {
        ring: sv(`<circle cx="50" cy="50" r="38" fill="none" stroke="${col}" stroke-width="12"/>`),
        circle: sv(`<defs><linearGradient id="g${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${col}"/><stop offset="1" stop-color="${shade(col, -0.35)}"/></linearGradient></defs><circle cx="50" cy="50" r="42" fill="url(#g${i})"/>`),
        tri: sv(`<path d="M50 8 L94 88 L6 88 Z" fill="none" stroke="${col}" stroke-width="11" stroke-linejoin="round"/>`),
        plus: sv(`<path d="M50 10 V90 M10 50 H90" stroke="${col}" stroke-width="16" stroke-linecap="round"/>`),
        squiggle: sv(`<path d="M5 60 Q 20 30 35 60 T 65 60 T 95 60" fill="none" stroke="${col}" stroke-width="10" stroke-linecap="round"/>`),
        square: sv(`<rect x="14" y="14" width="72" height="72" rx="18" fill="${col}"/>`),
        dotgrid: sv([0, 1, 2].flatMap((a) => [0, 1, 2].map((b) => `<circle cx="${20 + a * 30}" cy="${20 + b * 30}" r="7" fill="${col}"/>`)).join("")),
      }[type];
      return { e, depth, ph: rng() * 6.28, rot: (rng() - 0.5) * 40 };
    });
    draw = (t, cam) => items.forEach(({ e, depth, ph, rot }) => {
      e.style.transform = `translate(${cam.x * depth * 0.6}vmin,${Math.sin(t * 0.6 + ph) * 2.2 * depth + cam.y * depth * 0.4}vmin) rotate(${t * rot * 0.4 + ph * 30}deg)`;
    });
  }

  if (style === "network") {
    const c = canvas(0.5), g = c.getContext("2d");
    const nodes = Array.from({ length: portrait ? 42 : 60 }, () => [rng(), rng(), rng() * 6.28, 0.3 + rng() * 0.7]);
    draw = (t, cam) => {
      const w = c.width, h = c.height, lim = Math.min(w, h) * 0.2;
      g.clearRect(0, 0, w, h);
      const pts = nodes.map(([x, y, p, s]) => [(x + Math.sin(t * 0.15 * s + p) * 0.05) * w + cam.x * s, (y + Math.cos(t * 0.12 * s + p) * 0.05) * h]);
      g.lineWidth = Math.max(1, w * 0.0012);
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
        if (d < lim) { g.strokeStyle = rgba(c2, (1 - d / lim) * (light ? 0.35 : 0.45)); g.beginPath(); g.moveTo(...pts[i]); g.lineTo(...pts[j]); g.stroke(); }
      }
      pts.forEach(([x, y], i) => {
        const r = w * (0.0025 + nodes[i][3] * 0.003), a = 0.6 + 0.4 * Math.sin(t * 2 + i);
        g.fillStyle = rgba(i % 5 ? c2 : c1, a); g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
      });
    };
  }

  if (style === "notebook") {
    parent.style.background = `linear-gradient(180deg,${P.bg[0]},${P.bg[1]})`;
    const lineC = light ? "rgba(60,90,160,.16)" : "rgba(255,255,255,.08)";
    add(`inset:0;background-image:linear-gradient(${lineC} 2px,transparent 2px);background-size:100% ${portrait ? 4.2 : 6}vmin`);
    add(`top:0;bottom:0;left:${portrait ? 9 : 7}%;width:3px;background:${rgba(c1, 0.45)}`);
    const ns = "http://www.w3.org/2000/svg";
    const doodles = [
      ["M10 50 L40 45 L50 15 L60 45 L90 50 L65 65 L72 95 L50 78 L28 95 L35 65 Z", c4, 9, 6, 13],        // bintang
      ["M50 50 m0 -5 a5 5 0 1 1 -1 0 m1 -10 a15 15 0 1 1 -2 0 m2 -10 a25 25 0 1 1 -3 0", c2, 88, 10, 14], // spiral
      ["M10 70 Q 30 20 50 70 T 90 70", c3, 12, 84, 15],
      ["M20 20 L80 80 M80 20 L20 80", c1, 90, 86, 9],
      ["M50 10 A40 40 0 1 1 49 10", c4, 86, 52, 10],
    ];
    const els = doodles.map(([d, col, x, y, s], i) => {
      const sv = document.createElementNS(ns, "svg"); sv.setAttribute("viewBox", "0 0 100 100");
      sv.style.cssText = `position:absolute;left:${x}%;top:${y}%;width:${s}vmin;height:${s}vmin;margin:-${s / 2}vmin;overflow:visible;opacity:.75`;
      sv.innerHTML = `<path d="${d}" fill="none" stroke="${col}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
      parent.appendChild(sv); return [sv, i];
    });
    draw = (t) => els.forEach(([e, i]) => { e.style.transform = `rotate(${Math.sin(t * 0.8 + i) * 6}deg) scale(${1 + Math.sin(t * 1.1 + i * 2) * 0.05})`; });
  }

  if (style === "spotlight") {
    const beams = [c1, c2, c3].map((col, i) => add(`left:${20 + i * 30}%;top:-20%;width:${portrait ? 70 : 55}vmax;height:140vh;margin-left:-${portrait ? 35 : 27}vmax;transform-origin:50% 0;mix-blend-mode:${blend};
      background:linear-gradient(180deg,${rgba(col, 0.55)},${rgba(col, 0)} 85%);clip-path:polygon(45% 0,55% 0,100% 100%,0 100%);filter:blur(${Math.round(u * 0.015)}px)`));
    const floor = add(`left:0;right:0;bottom:0;height:35%;background:radial-gradient(ellipse at 50% 100%,${rgba(c1, 0.35)},rgba(0,0,0,0) 70%)`);
    draw = (t, cam) => {
      beams.forEach((b, i) => { b.style.transform = `rotate(${Math.sin(t * 0.35 + i * 2.1) * 22 + cam.x * 0.3}deg)`; b.style.opacity = 0.6 + 0.35 * Math.sin(t * 0.7 + i); });
      floor.style.opacity = 0.7 + 0.3 * Math.sin(t * 0.5);
    };
  }

  if (style === "newsprint") {
    const paper = add(`inset:-6%;background:url(${newsprintURL(W, H)}) center/cover`);
    const sw = [c1, c3].map((col, i) => add(`left:-20%;width:140%;height:${portrait ? 9 : 13}vmin;top:${i ? 78 : 6}%;background:${col};border-radius:50%;opacity:.9;
      transform-origin:50% 50%;clip-path:polygon(0 40%,100% 0,100% 60%,0 100%)`));
    draw = (t, cam) => {
      paper.style.transform = `scale(${1.04 + Math.sin(t * 0.2) * 0.02}) translate(${cam.x * 0.3}vmin,${cam.y * 0.3}vmin) rotate(${Math.sin(t * 0.15) * 0.6}deg)`;
      sw.forEach((e, i) => { e.style.transform = `rotate(${(i ? 8 : -10) + Math.sin(t * 0.5 + i) * 2}deg) translateX(${Math.sin(t * 0.3 + i * 2) * 4}%)`; });
    };
  }

  if (style === "techgrid") {
    parent.style.background = `linear-gradient(180deg,${shade(P.bg[0], -0.3)},${P.bg[0]})`;
    const glow = add(`left:-10%;right:-10%;bottom:-20%;height:85%;background:radial-gradient(ellipse at 50% 100%,${rgba(c3 || c2, 0.85)},${rgba(c3 || c2, 0.25)} 40%,rgba(0,0,0,0) 72%)`);
    const gs = Math.round(u * (portrait ? 0.11 : 0.09));
    const grid = add(`inset:-10%;background-image:linear-gradient(rgba(255,255,255,.22) 1.5px,transparent 1.5px),linear-gradient(90deg,rgba(255,255,255,.22) 1.5px,transparent 1.5px);
      background-size:${gs}px ${gs}px;-webkit-mask:radial-gradient(ellipse at 50% 60%,#000 30%,transparent 80%)`);
    draw = (t, cam) => {
      glow.style.opacity = 0.8 + 0.2 * Math.sin(t * 0.9);
      grid.style.transform = `translate(${cam.x * 0.5}vmin,${(t * 0.6) % (gs / u * 100) * 0 + cam.y * 0.3}vmin) scale(${1 + Math.sin(t * 0.2) * 0.02})`;
    };
  }

  // panggung gelap: lampu gantung di atas, kerucut cahaya, genangan cahaya di lantai
  if (style === "stage") {
    parent.style.background = `radial-gradient(ellipse at 50% 45%,#1b1b1f,#050506 75%)`;
    const cw = portrait ? 78 : 46;
    const cone = add(`left:50%;top:3%;width:${cw}vw;height:${portrait ? 82 : 90}%;margin-left:-${cw / 2}vw;
      background:linear-gradient(180deg,rgba(255,255,255,.34),rgba(255,255,255,.08) 70%,rgba(255,255,255,0));clip-path:polygon(43% 0,57% 0,100% 100%,0 100%);filter:blur(${Math.round(u * 0.02)}px)`);
    const lamp = add(`left:50%;top:1.2%;width:${portrait ? 15 : 9}vmin;height:2.4vmin;margin-left:-${portrait ? 7.5 : 4.5}vmin;border-radius:0 0 3vmin 3vmin;
      background:linear-gradient(#3a3a40,#16161a);box-shadow:0 1.6vmin 4vmin 1vmin rgba(255,255,255,.55)`);
    add(`left:50%;top:0;width:.5vmin;height:1.3%;background:#333`);
    const floor = add(`left:50%;bottom:${portrait ? 14 : 4}%;width:${portrait ? 95 : 60}vw;height:${portrait ? 14 : 22}vh;margin-left:-${portrait ? 47.5 : 30}vw;border-radius:50%;
      background:radial-gradient(ellipse,rgba(255,255,255,.3),rgba(255,255,255,.08) 45%,rgba(255,255,255,0) 70%)`);
    draw = (t) => { const f = 0.93 + 0.07 * Math.sin(t * 1.3) * Math.sin(t * 0.7); cone.style.opacity = f; floor.style.opacity = f; lamp.style.opacity = 1; };
  }
  // backdrop studio foto polos (warna dari CSS var --studio, bisa diganti per scene lewat data.bgColor)
  if (style === "studio") {
    parent.style.background = `var(--studio, ${shade(c2, -0.35)})`;
    const lightPool = add(`inset:0;background:radial-gradient(ellipse at 50% 40%,rgba(255,255,255,.22),rgba(255,255,255,0) 60%)`);
    add(`inset:0;background:radial-gradient(ellipse at 50% 50%,rgba(0,0,0,0) 55%,rgba(0,0,0,.35))`);
    add(`left:0;right:0;bottom:0;height:30%;background:linear-gradient(180deg,rgba(0,0,0,0),rgba(0,0,0,.18))`);
    draw = (t, cam) => { lightPool.style.transform = `translate(${cam.x * 0.4}vmin,${cam.y * 0.3}vmin)`; };
  }

  if (style === "lights") {
    parent.style.background = `radial-gradient(ellipse at 50% 30%,${shade(P.bg[1], 0.06)},${P.bg[0]} 70%)`;
    const n = portrait ? 4 : 5;
    const haze = add(`left:0;right:0;top:20%;height:45%;background:radial-gradient(ellipse at 50% 50%,rgba(170,200,255,.14),rgba(0,0,0,0) 70%)`);
    const lamps = Array.from({ length: n }, (_, i) => {
      const x = 12 + (i / (n - 1)) * 76 + (rng() - 0.5) * 6, y = 34 + (rng() - 0.5) * 10;
      const glow = add(`left:${x}%;top:${y}%;width:16vmin;height:16vmin;margin:-8vmin;border-radius:50%;background:radial-gradient(circle,#fff 0 8%,rgba(200,225,255,.7) 18%,rgba(120,170,255,0) 70%)`);
      const streak = add(`left:${x}%;top:${y}%;width:70vmin;height:1.6vmin;margin:-0.8vmin -35vmin;border-radius:50%;background:radial-gradient(ellipse at 50% 50%,rgba(255,255,255,.9),rgba(140,190,255,.35) 35%,rgba(0,0,0,0) 70%);mix-blend-mode:screen`);
      return { glow, streak, ph: rng() * 6.28 };
    });
    draw = (t, cam) => {
      haze.style.opacity = 0.7 + 0.3 * Math.sin(t * 0.4);
      lamps.forEach(({ glow, streak, ph }, i) => {
        const f = 0.82 + 0.18 * Math.sin(t * 3 + ph) * Math.sin(t * 1.3 + ph * 2);
        glow.style.transform = `translate(${cam.x * 0.4}vmin,0) scale(${f})`; glow.style.opacity = f;
        streak.style.transform = `translate(${cam.x * 0.4}vmin,0) scaleX(${0.8 + 0.25 * f})`; streak.style.opacity = f * 0.9;
      });
    };
  }

  // vinyet + noise halus supaya tidak "flat digital"
  add(`inset:0;background:radial-gradient(ellipse at 50% 45%,rgba(0,0,0,0) 55%,${light ? "rgba(80,60,120,.12)" : "rgba(0,0,0,.45)"} 100%)`);
  if (noise) add(`inset:0;background-image:url(${noiseURL()});opacity:${light ? 0.05 : 0.07};mix-blend-mode:overlay`);

  return { palette: P, style, frame(t, cam = { x: 0, y: 0 }) { draw(t, { x: cam.x || 0, y: cam.y || 0 }); } };
}

// ---------- transisi grafis antar-scene ----------
export const TRANSITIONS = ["wipe", "wipe-up", "diagonal", "circle", "slices", "blinds", "pixel", "ink", "zoom", "whip", "push", "glitch", "flare", "rgb", "paper", "fade", "cut"];

// root = pembungkus konten scene (bukan background) untuk transisi yang menggerakkan konten (zoom/whip/push/fade/glitch).
// Tipe transisi MASUK ke scene diambil dari scene.data.transition; kosong → defaultType (string atau daftar bergiliran).
export function createTransitions({ palette: pal = "edu", root = null, defaultType = ["wipe", "circle", "slices", "ink", "diagonal", "pixel"], dur = 0.42, z = 88 } = {}) {
  const P = pal.colors ? pal : palette(pal);
  const W = innerWidth, H = innerHeight, portrait = H > W, diag = Math.hypot(W, H);
  const layer = document.createElement("div");
  layer.style.cssText = `position:fixed;inset:0;pointer-events:none;z-index:${z};overflow:hidden`;
  document.body.appendChild(layer);
  const cols = [P.colors[0], P.colors[1], P.bg[0]];
  const cache = {};
  const mk = (css, into = layer) => { const e = document.createElement("div"); e.style.cssText = "position:absolute;" + css; into.appendChild(e); return e; };
  const ns = "http://www.w3.org/2000/svg";

  function build(type) {
    if (cache[type]) return cache[type];
    const box = mk("inset:0;display:none");
    let parts = [];
    if (type === "wipe" || type === "wipe-up" || type === "diagonal") {
      parts = cols.map((c) => mk(`inset:0 ${type === "diagonal" ? "-25%" : "0"};background:${c}`, box));
    } else if (type === "circle") {
      parts = cols.slice(1).concat([P.bg[1]]).map((c, i) => mk(`inset:0;background:${i === 0 ? P.colors[0] : c}`, box));
    } else if (type === "slices" || type === "blinds") {
      const n = type === "slices" ? (portrait ? 5 : 7) : (portrait ? 9 : 6);
      parts = Array.from({ length: n }, (_, i) => mk(type === "slices"
        ? `top:0;bottom:0;left:${(i / n) * 100}%;width:${100 / n + 0.3}%;background:${i % 2 ? P.bg[0] : P.bg[1]};border-top:1.2vmin solid ${P.colors[i % 2]}`
        : `left:0;right:0;top:${(i / n) * 100}%;height:${100 / n + 0.3}%;background:${i % 2 ? P.bg[0] : P.bg[1]};border-left:1.2vmin solid ${P.colors[i % 3]}`, box));
    } else if (type === "pixel") {
      const cx = portrait ? 9 : 16, cy = portrait ? 16 : 9, r = seeded(31);
      for (let y = 0; y < cy; y++) for (let x = 0; x < cx; x++) {
        const e = mk(`left:${(x / cx) * 100}%;top:${(y / cy) * 100}%;width:${100 / cx + 0.2}%;height:${100 / cy + 0.2}%;background:${r() < 0.14 ? P.colors[Math.floor(r() * 3)] : P.bg[r() < 0.5 ? 0 : 1]}`, box);
        e.dataset.o = (r() * 0.7 + ((x + y) / (cx + cy)) * 0.3).toFixed(3);
        parts.push(e);
      }
    } else if (type === "ink") {
      const sv = document.createElementNS(ns, "svg");
      sv.setAttribute("viewBox", `0 0 ${W} ${H}`); sv.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
      box.appendChild(sv);
      parts = [P.colors[0], P.colors[1], P.bg[0]].map((c) => { const p = document.createElementNS(ns, "path"); p.setAttribute("fill", c); sv.appendChild(p); return p; });
    } else if (type === "glitch") {
      const r = seeded(9);
      parts = Array.from({ length: 10 }, (_, i) => mk(`left:0;right:0;top:${r() * 95}%;height:${1 + r() * 7}%;background:${rgba(P.colors[i % 3], 0.85)};mix-blend-mode:${P.light ? "multiply" : "screen"}`, box));
    } else if (type === "zoom") {
      parts = [mk(`inset:0;background:${P.light ? "#fff" : P.colors[0]};opacity:0`, box)];
    } else if (type === "flare") {
      parts = [mk(`left:62%;top:44%;width:10vmin;height:10vmin;margin:-5vmin;border-radius:50%;background:radial-gradient(circle,#fff 0 30%,rgba(255,240,220,.85) 45%,rgba(255,200,150,0) 70%)`, box),
        mk(`left:62%;top:44%;width:180vmax;height:3vmin;margin:-1.5vmin -90vmax;border-radius:50%;background:radial-gradient(ellipse,rgba(255,255,255,.95),rgba(150,200,255,.4) 30%,rgba(0,0,0,0) 65%);mix-blend-mode:screen`, box),
        mk(`inset:0;background:#fff;opacity:0`, box)];
    } else if (type === "paper") {
      const sheet = mk(`left:-15%;right:-15%;top:-15%;bottom:-15%;background:url(${newsprintURL(W, H, { seed: 44 })}) center/cover;box-shadow:0 0 6vmin rgba(0,0,0,.6)`, box);
      mk(`left:-10%;width:120%;top:30%;height:11vmin;background:${P.colors[0]};clip-path:polygon(0 30%,100% 0,100% 70%,0 100%);transform:rotate(-8deg)`, sheet);
      mk(`left:-10%;width:120%;top:62%;height:8vmin;background:${P.colors[2]};clip-path:polygon(0 0,100% 30%,100% 100%,0 70%);transform:rotate(6deg)`, sheet);
      parts = [sheet];
    }
    return (cache[type] = { box, parts });
  }

  const blob = (cx, cy, R, t, seed) => {
    let d = "";
    for (let i = 0; i <= 36; i++) {
      const a = (i / 36) * Math.PI * 2, rr = R * (1 + 0.08 * Math.sin(a * 3 + seed + t * 3) + 0.05 * Math.sin(a * 7 - seed));
      d += (i ? " L" : "M") + (cx + Math.cos(a) * rr).toFixed(1) + " " + (cy + Math.sin(a) * rr).toFixed(1);
    }
    return d + "Z";
  };

  const typeOf = (s) => {
    if (s.data.transition) return s.data.transition;
    return Array.isArray(defaultType) ? defaultType[(s.index - 1 + defaultType.length) % defaultType.length] : defaultType;
  };
  const resetRoot = () => { if (root) { root.style.transform = ""; root.style.filter = ""; root.style.opacity = ""; } };

  return {
    types: TRANSITIONS,
    frame(ctx) {
      const { scene, local, timeline, t } = ctx, D = scene.duration, next = timeline[scene.index + 1];
      let type = null, c = 0, mode = "";
      if (scene.index > 0 && local < dur) { type = typeOf(scene); c = 1 - local / dur; mode = "reveal"; }
      else if (next && D - local < dur) { type = typeOf(next); c = 1 - (D - local) / dur; mode = "cover"; }
      Object.values(cache).forEach((x) => (x.box.style.display = "none"));
      resetRoot();
      if (!type || type === "cut" || ["dip", "flash", "blur"].includes(type)) return { type, c, mode };
      const cover = mode === "cover";
      const stag = (k, n = 3, s = 0.28) => clamp(c * (1 + s * (n - 1)) - k * s);     // coverage tertunda per lapisan
      const pos = (cj) => (cover ? -(1 - ease.inOutCubic(cj)) : 1 - ease.inOutCubic(cj)); // -1→0 (masuk), 0→1 (keluar)

      if (type === "fade" && root) { root.style.opacity = 1 - ease.inOutQuad(c); return { type, c, mode }; }
      if (type === "push" && root) { root.style.transform = `translateY(${pos(c) * -100}%)`; return { type, c, mode }; }
      if (type === "whip" && root) {
        root.style.transform = `translateX(${pos(c) * -60}%)`;
        root.style.filter = `blur(${(ease.inQuad(c) * Math.min(W, H) * 0.03).toFixed(1)}px)`;
        root.style.opacity = 1 - ease.inQuad(c) * 0.6;
        return { type, c, mode };
      }
      const B = build(type); B.box.style.display = "block";
      if (type === "wipe" || type === "diagonal") B.parts.forEach((p, k) => { p.style.transform = `translateX(${pos(stag(k)) * (type === "diagonal" ? 135 : 101)}%)${type === "diagonal" ? " skewX(-18deg)" : ""}`; });
      if (type === "wipe-up") B.parts.forEach((p, k) => { p.style.transform = `translateY(${pos(stag(k)) * -101}%)`; });
      if (type === "circle") B.parts.forEach((p, k) => {
        const R = ease.inOutCubic(stag(k)) * diag * 0.56;
        if (cover) { p.style.clipPath = `circle(${R.toFixed(1)}px at 50% 50%)`; p.style.webkitMask = ""; }
        else { p.style.clipPath = ""; const hole = diag * 0.56 - R; p.style.webkitMask = `radial-gradient(circle at 50% 50%,transparent ${hole.toFixed(1)}px,#000 ${(hole + 1).toFixed(1)}px)`; }
      });
      if (type === "slices" || type === "blinds") {
        const n = B.parts.length;
        B.parts.forEach((p, k) => {
          const cj = ease.inOutCubic(stag(k, n, 0.12));
          p.style.transformOrigin = type === "slices" ? (cover ? "50% 0" : "50% 100%") : (cover ? "0 50%" : "100% 50%");
          p.style.transform = type === "slices" ? `scaleY(${cj.toFixed(4)})` : `scaleX(${cj.toFixed(4)})`;
        });
      }
      if (type === "pixel") B.parts.forEach((p) => { const on = c * 1.05 > +p.dataset.o; p.style.opacity = on ? 1 : 0; p.style.transform = on ? "" : "scale(.4)"; });
      if (type === "ink") B.parts.forEach((p, k) => {
        const cj = ease.inOutCubic(stag(k)), [x, y] = cover ? [W * 0.05, H * 0.95] : [W * 0.95, H * 0.05];
        p.setAttribute("d", blob(x, y, cj * diag * 1.15, t, k * 2));
      });
      if (type === "glitch") {
        const r = seeded(Math.floor(t * 30));
        B.parts.forEach((p) => { p.style.transform = `translateX(${(r() - 0.5) * 60}%)`; p.style.opacity = c > 0.15 && r() > 0.25 ? 1 : 0; });
        if (root) { root.style.transform = `translate(${(r() - 0.5) * 3 * c}vmin,0)`; root.style.filter = `hue-rotate(${Math.round(r() * 90 * c)}deg) saturate(${1 + c})`; root.style.opacity = 1 - c * 0.5; }
      }
      if (type === "flare") {
        const k = cover ? ease.inCubic(c) : ease.outCubic(c);
        B.parts[0].style.transform = `scale(${(1 + k * 60).toFixed(2)})`; B.parts[0].style.opacity = Math.min(1, k * 2);
        B.parts[1].style.transform = `scaleY(${(0.5 + k * 3).toFixed(2)})`; B.parts[1].style.opacity = Math.min(1, k * 2.5);
        B.parts[2].style.opacity = clamp(k * 1.3 - 0.25);
        if (root) root.style.filter = `brightness(${(1 + k * 1.5).toFixed(2)}) blur(${(k * Math.min(W, H) * 0.012).toFixed(1)}px)`;
      }
      if (type === "rgb") {
        const k = cover ? ease.inQuad(c) : ease.outQuad(c), r = seeded(Math.floor(t * 24)), off = (k * Math.min(W, H) * 0.025).toFixed(1);
        if (root) {
          root.style.filter = `drop-shadow(${off}px 0 0 rgba(255,0,50,.75)) drop-shadow(${-off}px 0 0 rgba(0,230,255,.75)) blur(${(k * 3).toFixed(1)}px) contrast(${1 + k * 0.4})`;
          root.style.transform = `translate(${((r() - 0.5) * 4 * k).toFixed(2)}vmin,${((r() - 0.5) * 2 * k).toFixed(2)}vmin) scale(${1 + k * 0.08})`;
        }
        B.box.style.display = "none";
      }
      if (type === "paper") {
        const k = ease.inOutCubic(c);
        B.parts[0].style.transform = cover ? `translateY(${(1 - k) * 120}%) rotate(${(1 - k) * -9}deg)` : `translateY(${(1 - k) * -120}%) rotate(${(1 - k) * 7}deg)`;
      }
      if (type === "zoom") {
        if (root) {
          root.style.transform = `scale(${cover ? 1 + ease.inQuad(c) * 0.9 : 1 - ease.inQuad(c) * 0.25})`;
          root.style.filter = `blur(${(ease.inQuad(c) * Math.min(W, H) * 0.025).toFixed(1)}px)`;
        }
        B.parts[0].style.opacity = ease.inQuad(c) * 0.92;
      }
      return { type, c, mode };
    },
  };
}

// ---------- confetti (deterministik) ----------
export function createConfetti(parent = document.body, { palette: pal = "edu", count = 90, z = 55 } = {}) {
  const P = pal.colors ? pal : palette(pal);
  const c = document.createElement("canvas"); c.width = Math.round(innerWidth * 0.5); c.height = Math.round(innerHeight * 0.5);
  c.style.cssText = `position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:${z}`;
  parent.appendChild(c);
  const g = c.getContext("2d"), r = seeded(17);
  const ps = Array.from({ length: count }, () => ({ a: r() * Math.PI * 2, v: 0.5 + r() * 0.9, s: 0.5 + r(), col: P.colors[Math.floor(r() * 4)], spin: (r() - 0.5) * 14, shape: r() < 0.5 }));
  return {
    // at = detik ledakan sejak scene mulai; x,y = titik ledakan (0..1)
    frame(local, { at = 0.2, x = 0.5, y = 0.45, active = true } = {}) {
      g.clearRect(0, 0, c.width, c.height);
      const k = local - at;
      if (!active || k < 0 || k > 3.2) return;
      const u = Math.min(c.width, c.height);
      for (const p of ps) {
        const dist = u * 0.55 * p.v * (1 - Math.exp(-k * 3.2));
        const px = x * c.width + Math.cos(p.a) * dist, py = y * c.height + Math.sin(p.a) * dist * 0.8 + u * 0.35 * k * k * 0.5;
        g.save(); g.translate(px, py); g.rotate(p.spin * k); g.globalAlpha = clamp(1.4 - k / 2.3);
        g.fillStyle = p.col; const sz = u * 0.012 * p.s;
        if (p.shape) g.fillRect(-sz, -sz * 0.45, sz * 2, sz * 0.9); else { g.beginPath(); g.arc(0, 0, sz * 0.6, 0, 6.283); g.fill(); }
        g.restore();
      }
    },
  };
}

// Marker stabilo di belakang kata (span .kw dari kinetic.textBlock): panggil tiap frame
export function marker(wordEl, p, color = "var(--c1)", { height = 0.38, skew = -6 } = {}) {
  let m = wordEl.querySelector(".mk");
  if (!m) {
    m = document.createElement("span"); m.className = "mk";
    m.style.cssText = `position:absolute;left:-.08em;right:-.08em;bottom:.06em;height:${height}em;border-radius:.12em;z-index:-1;transform-origin:0 50%`;
    wordEl.style.position = "relative"; wordEl.style.zIndex = "0"; wordEl.prepend(m);
  }
  m.style.background = color;
  m.style.transform = `scaleX(${ease.outCubic(clamp(p)).toFixed(3)}) skewX(${skew}deg)`;
}

// Cairan 3D mengkilap (blob bergradasi + kilau) di latar depan, mengambang & berubah bentuk.
// frame(t, presence 0..1). corner: "bottom" | "sides" | "top"
export function createLiquid(parent = document.body, { palette: pal = "promo", color, count = 5, seed = 12, z = 52, corner = "bottom" } = {}) {
  const P = pal.colors ? pal : palette(pal);
  const col = color || P.colors[0], ns = "http://www.w3.org/2000/svg", r = seeded(seed);
  const W = innerWidth, H = innerHeight, u = Math.min(W, H);
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.style.cssText = `position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:${z};overflow:visible`;
  svg.innerHTML = `<defs><radialGradient id="lq${seed}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="${shade(col, 0.55)}"/><stop offset=".45" stop-color="${col}"/><stop offset="1" stop-color="${shade(col, -0.55)}"/></radialGradient>
    <filter id="lqs${seed}" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="${u * 0.01}" stdDeviation="${u * 0.012}" flood-opacity=".45"/></filter></defs>`;
  parent.appendChild(svg);
  const blobs = Array.from({ length: count }, (_, i) => {
    let x, y;
    if (corner === "top") { x = r() * W; y = r() * H * 0.18; }
    else if (corner === "sides") { x = (i % 2 ? W * (0.9 + r() * 0.1) : W * r() * 0.1); y = H * (0.2 + r() * 0.7); }
    else { x = (i % 2 ? W * (0.72 + r() * 0.28) : W * r() * 0.28); y = H * (0.78 + r() * 0.2); }
    const g = document.createElementNS(ns, "g"); g.setAttribute("filter", `url(#lqs${seed})`);
    g.innerHTML = `<path fill="url(#lq${seed})"/><ellipse fill="#fff" opacity=".55"/>`;
    svg.appendChild(g);
    return { g, x, y, R: u * (0.05 + r() * 0.09), ph: r() * 6.28, sp: 0.5 + r() * 0.8 };
  });
  return {
    frame(t, presence = 1) {
      svg.style.display = presence > 0.001 ? "block" : "none";
      if (presence <= 0.001) return;
      blobs.forEach(({ g, x, y, R, ph, sp }, i) => {
        const rr = R * (0.4 + 0.6 * ease.outBack(clamp(presence * 1.2 - i * 0.05)));
        const cx = x + Math.sin(t * 0.4 * sp + ph) * u * 0.02, cy = y + Math.cos(t * 0.5 * sp + ph) * u * 0.025;
        let d = "";
        for (let k = 0; k <= 28; k++) {
          const a = (k / 28) * Math.PI * 2, q = rr * (1 + 0.14 * Math.sin(a * 2 + t * sp * 1.3 + ph) + 0.08 * Math.sin(a * 3 - t * sp + ph * 2));
          d += (k ? " L" : "M") + (cx + Math.cos(a) * q * 1.15).toFixed(1) + " " + (cy + Math.sin(a) * q * 0.9).toFixed(1);
        }
        g.firstChild.setAttribute("d", d + "Z");
        const hl = g.lastChild; hl.setAttribute("cx", cx - rr * 0.35); hl.setAttribute("cy", cy - rr * 0.38); hl.setAttribute("rx", rr * 0.28); hl.setAttribute("ry", rr * 0.14);
        hl.setAttribute("transform", `rotate(-25 ${cx - rr * 0.35} ${cy - rr * 0.38})`);
        g.style.opacity = Math.min(1, presence * 1.5);
      });
    },
  };
}
