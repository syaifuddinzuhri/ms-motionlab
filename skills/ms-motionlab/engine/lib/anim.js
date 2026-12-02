// Helper animasi deterministik (tanpa requestAnimationFrame / Date.now / Math.random).
// Semua fungsi murni terhadap waktu t, jadi frame mana pun bisa dirender ulang persis sama.

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, x) => clamp((x - a) / (b - a));
export const remap = (x, a, b, c, d, ease = ease.linear) => lerp(c, d, ease(invLerp(a, b, x)));

export const ease = {
  linear: (t) => t,
  inOutSine: (t) => 0.5 - Math.cos(Math.PI * t) / 2,
  outSine: (t) => Math.sin((t * Math.PI) / 2),
  outQuart: (t) => 1 - Math.pow(1 - t, 4),
  inOutQuart: (t) => (t < 0.5 ? 8 * t ** 4 : 1 - Math.pow(-2 * t + 2, 4) / 2),
  inQuad: (t) => t * t,
  outQuad: (t) => 1 - (1 - t) * (1 - t),
  inOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  inCubic: (t) => t * t * t,
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  outExpo: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  outBack: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
  outElastic: (t) => (t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
  outBounce: (t) => {
    const n = 7.5625, d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
    return n * (t -= 2.625 / d) * t + 0.984375;
  },
};

// Keyframe angka/array: keys = [{t:0, v:0}, {t:1, v:[1,2,3], ease:'outCubic'}]
export function keyframes(keys, t) {
  if (t <= keys[0].t) return keys[0].v;
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (t <= b.t) {
      const e = (typeof b.ease === "function" ? b.ease : ease[b.ease || "inOutCubic"])(invLerp(a.t, b.t, t));
      return Array.isArray(a.v) ? a.v.map((x, j) => lerp(x, b.v[j], e)) : lerp(a.v, b.v, e);
    }
  }
  return keys[keys.length - 1].v;
}

// Random dengan seed (mulberry32): rng = seeded(42); rng() → 0..1
export function seeded(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Noise halus 1D deterministik (buat goyangan kamera/handheld)
export function wobble(t, seed = 0, freq = 1) {
  const s = (x) => Math.sin(x * 12.9898 + seed * 78.233);
  return (Math.sin(t * freq * 1.3 + seed) * 0.6 + Math.sin(t * freq * 2.7 + seed * 2.1) * 0.3 + s(Math.floor(t * freq)) * 0.1);
}

// Fase masuk/keluar elemen dalam scene: 0→1 saat masuk, 1→0 saat keluar
export function inOut(local, duration, inDur = 0.5, outDur = 0.4) {
  return Math.min(ease.outCubic(clamp(local / inDur)), ease.inOutQuad(clamp((duration - local) / outDur)));
}

// Ketik teks bertahap (typewriter)
export const typewriter = (text, local, cps = 22) => text.slice(0, Math.floor(local * cps));
