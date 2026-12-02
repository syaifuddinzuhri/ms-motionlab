// Karakter 2D flat modern (SVG) dengan rig: kepala, bahu, siku, pinggul. Pose, ekspresi wajah,
// kedip otomatis, napas, dan lip-sync otomatis dari waktu kata TTS engine. Deterministik.
//
//   import { createCharacter, CAST } from "/_engine/lib/character.js";
//   const guru = createCharacter({ ...CAST.guru });   // atau opsi sendiri
//   el.appendChild(guru.el);                          // svg, tinggi ikut CSS (width:auto;height:60vh)
//   guru.frame(t, { action: "explain", expression: "happy", talk: true, local, prev: "idle" });
//
// action    : idle | talk | explain | wave | point-left | point-right | present-left | present-right |
//             think | cheer | shrug | walk | clap | hips | thumbs | write
// expression: neutral | happy | excited | surprised | sad | think | serious | wink
// hair      : short | long | bun | curly | ponytail | spiky | bald | hijab | peci | cap
// outfit    : shirt | kemeja | hoodie | coat | batik | jacket
import { clamp, lerp, ease } from "./anim.js";
import { shade } from "./modern.js";

export const SKIN = { terang: "#f3cfae", kuning: "#e9b98f", sawo: "#d19a6a", coklat: "#a86b3c", gelap: "#7a4a2a" };

export const CAST = {
  guru:     { skin: SKIN.sawo, hair: "hijab", hairColor: "#1f8a8a", outfit: "kemeja", shirt: "#4361ee", pants: "#264653", skirt: true, glasses: true },
  siswa:    { skin: SKIN.kuning, hair: "short", hairColor: "#1b1b1f", outfit: "kemeja", shirt: "#f7f9fc", pants: "#1d3557" },
  siswi:    { skin: SKIN.kuning, hair: "hijab", hairColor: "#f7f9fc", outfit: "kemeja", shirt: "#f7f9fc", pants: "#1d3557", skirt: true },
  ilmuwan:  { skin: SKIN.terang, hair: "curly", hairColor: "#3b2a20", outfit: "coat", shirt: "#4361ee", pants: "#2b2d42", glasses: true },
  bapak:    { skin: SKIN.sawo, hair: "peci", hairColor: "#1b1b1f", outfit: "batik", shirt: "#8a4b1c", accent: "#f2c14e", pants: "#2b2d42", mustache: true },
  ibu:      { skin: SKIN.kuning, hair: "bun", hairColor: "#2a1a14", outfit: "kemeja", shirt: "#e76f51", pants: "#3d405b", skirt: true },
  anak:     { skin: SKIN.sawo, hair: "cap", hairColor: "#1b1b1f", accent: "#ff4f81", outfit: "shirt", shirt: "#ffd166", pants: "#3a86ff", scale: 0.82 },
  kreator:  { skin: SKIN.terang, hair: "ponytail", hairColor: "#5a3825", outfit: "hoodie", shirt: "#7b5cff", pants: "#22223b" },
  pemuda:   { skin: SKIN.coklat, hair: "spiky", hairColor: "#141414", outfit: "jacket", shirt: "#2ec4b6", accent: "#ff9f1c", pants: "#1f2041" },
  pemudi:   { skin: SKIN.terang, hair: "long", hairColor: "#3a2418", outfit: "shirt", shirt: "#ff8fab", pants: "#4a4e69" },
};

// Tingkat buka mulut 0..1 dari waktu kata TTS (window.__engine.chunks), per suku kata (jumlah vokal).
export function lipSync(t) {
  const ch = (window.__engine && window.__engine.chunks) || [];
  for (const c of ch) {
    if (t < c.start - 0.05 || t > c.end + 0.05) continue;
    for (const w of c.words) {
      if (w.start == null || t < w.start || t > w.end) continue;
      const syl = Math.max(1, (w.text.match(/[aiueoAIUEO]+/g) || []).length);
      const ph = ((t - w.start) / Math.max(0.05, w.end - w.start)) * syl;
      return Math.abs(Math.sin(ph * Math.PI)) * (0.7 + 0.3 * Math.sin(syl * 3.1 + w.start));
    }
  }
  return 0;
}

// Pose: sudut lengan (a = angkat ke luar, b = tekuk siku; derajat), kaki, kepala, badan.
const P0 = { la: 8, lb: 6, ra: 8, rb: 6, ll: 0, rl: 0, tilt: 0, bob: 0, lean: 0, lookX: 0, lookY: 0, sq: 0 };
export const POSES = {
  idle: (t) => ({ la: 8 + Math.sin(t * 1.4) * 2, lb: 8, ra: 8 + Math.sin(t * 1.4 + 1) * 2, rb: 8, tilt: Math.sin(t * 0.9) * 2 }),
  talk: (t) => ({ la: 12 + Math.sin(t * 1.7) * 4, lb: 20 + Math.sin(t * 2.1) * 10, ra: 30 + Math.sin(t * 2.3) * 10, rb: 62 + Math.sin(t * 3.1) * 16, tilt: Math.sin(t * 2.6) * 3 }),
  explain: (t) => ({ la: 34 + Math.sin(t * 2.2 + 1) * 10, lb: 58 + Math.sin(t * 2.9 + 1) * 14, ra: 38 + Math.sin(t * 2.4) * 12, rb: 64 + Math.sin(t * 3.2) * 16, tilt: Math.sin(t * 2) * 3.5 }),
  wave: (t) => ({ la: 8, lb: 6, ra: 150, rb: 18 + Math.sin(t * 10) * 26, tilt: -4 + Math.sin(t * 2) * 2 }),
  "point-right": (t) => ({ la: 10, lb: 8, ra: 96 + Math.sin(t * 2.2) * 3, rb: 4, tilt: -5, lookX: 1 }),
  "point-left": (t) => ({ la: 96 + Math.sin(t * 2.2) * 3, lb: 4, ra: 10, rb: 8, tilt: 5, lookX: -1 }),
  "present-right": (t) => ({ la: 12, lb: 10, ra: 52 + Math.sin(t * 1.6) * 4, rb: 46, tilt: -4, lookX: 0.6 }),
  "present-left": (t) => ({ la: 52 + Math.sin(t * 1.6) * 4, lb: 46, ra: 12, rb: 10, tilt: 4, lookX: -0.6 }),
  think: (t) => ({ la: 10, lb: 8, ra: -32, rb: -148, tilt: 7 + Math.sin(t * 0.8) * 2, lookX: 0.5, lookY: -1 }),
  cheer: (t) => ({ la: 152 + Math.sin(t * 7) * 6, lb: 14, ra: 152 + Math.sin(t * 7 + 1) * 6, rb: 14, bob: -Math.abs(Math.sin(t * 5.5)) * 10, tilt: Math.sin(t * 5.5) * 3 }),
  shrug: (t) => ({ la: 26, lb: 78 + Math.sin(t * 1.5) * 4, ra: 26, rb: 78 + Math.sin(t * 1.5) * 4, tilt: 8, bob: -3 }),
  walk: (t) => ({ la: 10 + Math.sin(t * 6) * 12, lb: 12, ra: 10 - Math.sin(t * 6) * 12, rb: 12, ll: Math.sin(t * 6) * 18, rl: -Math.sin(t * 6) * 18, bob: -Math.abs(Math.cos(t * 6)) * 5 }),
  clap: (t) => { const k = Math.abs(Math.sin(t * 7)); return { la: -12 + k * 8, lb: -112 - k * 10, ra: -12 + k * 8, rb: -112 - k * 10, bob: -k * 2 }; },
  hips: (t) => ({ la: 34, lb: -96, ra: 34, rb: -96, tilt: Math.sin(t * 1.2) * 2, lean: 2 }),
  thumbs: (t) => ({ la: 8, lb: 6, ra: 40, rb: 120 + Math.sin(t * 3) * 4, tilt: -4 }),
  write: (t) => ({ la: 10, lb: 8, ra: 30 + Math.sin(t * 9) * 3, rb: 100 + Math.sin(t * 13) * 6, tilt: -6, lookX: 0.6, lookY: 0.6 }),
};

const EXPR = {
  neutral:   { brow: [0, 0], mouth: "line", eye: 1 },
  happy:     { brow: [-2, 0], mouth: "smile", eye: 0.85 },
  excited:   { brow: [-5, 0], mouth: "grin", eye: 1.05 },
  surprised: { brow: [-8, 0], mouth: "o", eye: 1.2 },
  sad:       { brow: [0, 16], mouth: "frown", eye: 0.9 },
  think:     { brow: [-3, -6], mouth: "side", eye: 0.95, browSplit: true },
  serious:   { brow: [1, -14], mouth: "line", eye: 0.9 },
  wink:      { brow: [-2, 0], mouth: "smile", eye: 0.9, wink: true },
};

let UID = 0;
export function createCharacter(opts = {}) {
  const o = { skin: SKIN.kuning, hair: "short", hairColor: "#1b1b1f", outfit: "shirt", shirt: "#4cc9f0", pants: "#2b2d42", shoes: "#26232f", accent: "#ffd166", ...opts };
  if (SKIN[o.skin]) o.skin = SKIN[o.skin];   // boleh nama: "sawo", "terang", …
  const id = "ch" + ++UID;
  const ns = "http://www.w3.org/2000/svg";
  const skinD = shade(o.skin, -0.16), shirtD = shade(o.shirt, -0.22), hairD = shade(o.hairColor, -0.25);
  const longSleeve = ["hoodie", "coat", "batik", "jacket", "kemeja"].includes(o.outfit);
  const sleeve = o.outfit === "coat" ? "#f2f4fa" : o.outfit === "jacket" ? o.accent : o.shirt;
  const forearm = longSleeve ? sleeve : o.skin;
  const hijab = o.hair === "hijab";

  const hairTop = {
    short: `<path d="M-47 76 C-53 28 -28 12 0 12 C30 12 53 28 47 76 C45 60 40 50 33 43 C18 52 -6 50 -24 39 C-32 48 -41 60 -47 76Z" fill="${o.hairColor}"/>`,
    spiky: `<path d="M-47 74 C-50 46 -44 30 -38 24 L-40 8 L-24 18 L-18 0 L-4 14 L6 -2 L14 14 L30 4 L30 22 L46 18 C52 36 50 56 47 74 C42 56 36 48 28 44 C10 52 -14 50 -28 42 C-36 50 -42 62 -47 74Z" fill="${o.hairColor}"/>`,
    curly: Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (1.02 + i * 0.096); return `<circle cx="${(Math.cos(a) * 42).toFixed(1)}" cy="${(68 + Math.sin(a) * 42).toFixed(1)}" r="15" fill="${i % 2 ? o.hairColor : hairD}"/>`; }).join("") + `<circle cx="-8" cy="22" r="16" fill="${o.hairColor}"/><circle cx="14" cy="24" r="14" fill="${hairD}"/>`,
  };
  hairTop.long = hairTop.short + `<path d="M-48 70 C-53 100 -50 128 -40 140 L-34 100 C-37 86 -40 78 -44 70Z M48 70 C53 100 50 128 40 140 L34 100 C37 86 40 78 44 70Z" fill="${o.hairColor}"/>`;
  hairTop.bun = hairTop.short + `<circle cx="0" cy="12" r="17" fill="${o.hairColor}"/><path d="M-12 22 Q0 28 12 22" stroke="${hairD}" stroke-width="3" fill="none"/>`;
  hairTop.ponytail = hairTop.short;
  hairTop.peci = hairTop.short + `<path d="M-41 42 L-39 14 Q0 6 39 14 L41 42 Q0 35 -41 42Z" fill="#1d1d22"/><path d="M-40 36 Q0 30 40 36" stroke="#3a3a44" stroke-width="2" fill="none"/>`;
  hairTop.cap = hairTop.short + `<path d="M-47 50 C-47 8 47 8 47 50Z" fill="${o.accent}"/><path d="M14 46 Q58 40 76 52 Q52 58 14 54Z" fill="${shade(o.accent, -0.2)}"/><circle cx="0" cy="12" r="4" fill="${shade(o.accent, -0.3)}"/>`;
  hairTop.bald = "";
  const hairBack = {
    long: `<path d="M-50 60 C-58 120 -54 168 -42 178 L42 178 C54 168 58 120 50 60Z" fill="${hairD}"/>`,
    ponytail: `<path d="M38 40 C70 50 72 110 56 140 C50 110 46 80 34 60Z" fill="${hairD}"/>`,
  }[o.hair] || "";

  const torsoD = "M-46 150 Q-48 128 -26 126 L26 126 Q48 128 46 150 L42 258 Q0 266 -42 258Z";
  let outfit = "";
  if (o.outfit === "shirt") outfit = `<path d="M-15 127 Q0 142 15 127" stroke="${shirtD}" stroke-width="4" fill="none"/>`;
  if (o.outfit === "kemeja" || o.outfit === "batik") outfit = `<path d="M-2 128 L-2 258" stroke="${shirtD}" stroke-width="2.5"/>` +
    [150, 180, 210, 240].map((y) => `<circle cx="3" cy="${y}" r="2.6" fill="${shirtD}"/>`).join("") +
    `<path d="M-20 124 L0 142 L-6 124Z M20 124 L0 142 L6 124Z" fill="${shade(o.shirt, o.outfit === "batik" ? -0.3 : 0.25)}"/>`;
  if (o.outfit === "hoodie") outfit = `<path d="M-26 200 L26 200 L30 238 L-30 238Z" fill="${shirtD}" opacity=".7"/><path d="M-8 128 L-10 170 M8 128 L10 170" stroke="#f4f4f8" stroke-width="3" stroke-linecap="round"/><circle cx="-10" cy="172" r="3" fill="#f4f4f8"/><circle cx="10" cy="172" r="3" fill="#f4f4f8"/>`;
  if (o.outfit === "coat") outfit = `<path d="M-46 150 Q-48 128 -26 126 L-8 126 L-3 260 L-42 258Z M46 150 Q48 128 26 126 L8 126 L3 260 L42 258Z" fill="#f2f4fa"/><path d="M-8 126 L-18 168 L-3 182 M8 126 L18 168 L3 182" stroke="#cfd5e3" stroke-width="3" fill="none"/><rect x="18" y="200" width="16" height="4" rx="2" fill="#cfd5e3"/>`;
  if (o.outfit === "jacket") outfit = `<path d="M-46 150 Q-48 128 -26 126 L-10 126 L-6 260 L-42 258Z M46 150 Q48 128 26 126 L10 126 L6 260 L42 258Z" fill="${o.accent}"/><path d="M-6 130 L-6 258 M6 130 L6 258" stroke="${shade(o.accent, -0.25)}" stroke-width="2.5"/>`;
  const batikPat = o.outfit === "batik" ? `<pattern id="${id}b" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" fill="${o.shirt}"/>
    <ellipse cx="11" cy="5" rx="3.2" ry="5" fill="${o.accent}" opacity=".8"/><ellipse cx="11" cy="17" rx="3.2" ry="5" fill="${o.accent}" opacity=".8"/>
    <ellipse cx="5" cy="11" rx="5" ry="3.2" fill="${shirtD}"/><ellipse cx="17" cy="11" rx="5" ry="3.2" fill="${shirtD}"/><circle cx="11" cy="11" r="2" fill="${shade(o.accent, 0.4)}"/></pattern>` : "";

  const legs = (side) => {
    const x = side < 0 ? -35 : 5;
    return `<g data-p="${side < 0 ? "ll" : "rl"}"><rect x="${x}" y="236" width="30" height="${o.skirt ? 140 : 140}" rx="14" fill="${o.skirt ? o.skin : o.pants}"/>
      ${o.skirt ? `<rect x="${x}" y="330" width="30" height="34" rx="12" fill="${shade(o.pants, 0.55)}"/>` : `<rect x="${x}" y="236" width="30" height="40" fill="${shade(o.pants, -0.15)}" opacity=".35"/>`}
      <path d="M${x - 6 + (side < 0 ? 0 : 6)} 382 Q${x - 6 + (side < 0 ? 0 : 6)} 364 ${x + 15} 364 Q${x + 36 - (side < 0 ? 6 : 0)} 364 ${x + 36 - (side < 0 ? 6 : 0)} 382Z" fill="${o.shoes}"/></g>`;
  };
  const arm = (side) => `<g data-p="${side < 0 ? "la" : "ra"}"><rect x="-11" y="-8" width="22" height="72" rx="11" fill="${sleeve}"/>
      <g data-p="${side < 0 ? "lb" : "rb"}"><rect x="-10" y="-4" width="20" height="58" rx="10" fill="${forearm}"/>
      ${longSleeve ? `<rect x="-10.5" y="44" width="21" height="8" rx="4" fill="${shade(sleeve, -0.18)}"/>` : ""}
      <circle cy="60" r="11.5" fill="${o.skin}"/><path data-thumb d="M0 52 Q14 46 12 36" stroke="${o.skin}" stroke-width="8" stroke-linecap="round" fill="none" opacity="0"/></g></g>`;

  const face = hijab
    ? `<path d="M-60 70 C-64 18 -32 2 0 2 C32 2 64 18 60 70 C62 110 70 142 78 170 Q0 190 -78 170 C-70 142 -62 110 -60 70Z" fill="${o.hairColor}"/>
       <path d="M-60 70 C-62 110 -68 140 -76 168 Q-40 178 -20 176 C-40 150 -50 110 -52 70Z" fill="${hairD}" opacity=".35"/>
       <ellipse cx="0" cy="72" rx="37" ry="43" fill="${o.skin}"/>
       <path d="M-40 66 C-40 34 -20 24 0 24 C20 24 40 34 40 66 C32 44 17 38 0 38 C-17 38 -32 44 -40 66Z" fill="${hairD}"/>`
    : `<circle cx="-45" cy="76" r="9" fill="${skinD}"/><circle cx="45" cy="76" r="9" fill="${skinD}"/><circle cx="0" cy="68" r="46" fill="${o.skin}"/>
       <path d="M-46 72 A46 46 0 0 0 46 72 A46 40 0 0 1 -46 72Z" fill="${skinD}" opacity=".25"/>`;

  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "-115 -12 230 412");
  svg.style.overflow = "visible";
  svg.innerHTML = `<defs>${batikPat}<linearGradient id="${id}s" x1="0" x2="1"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient></defs>
    <ellipse data-shadow cx="0" cy="386" rx="62" ry="9" fill="#000" opacity=".22"/>
    <g data-flip><g data-body>
      ${legs(-1)}${legs(1)}
      ${o.skirt ? `<path d="M-44 246 L44 246 L58 334 Q0 346 -58 334Z" fill="${o.pants}"/><path d="M-44 246 L44 246 L46 262 L-46 262Z" fill="${shade(o.pants, -0.2)}"/>` : `<path d="M-42 236 L42 236 L42 262 Q0 270 -42 262Z" fill="${o.pants}"/>`}
      <g data-hb>${hairBack}</g>
      ${o.outfit === "hoodie" ? `<path d="M-42 134 Q0 96 42 134 Q0 156 -42 134Z" fill="${shirtD}"/>` : ""}
      <rect x="-11" y="100" width="22" height="34" rx="8" fill="${skinD}"/>
      <g data-torso><path d="${torsoD}" fill="${o.outfit === "batik" ? `url(#${id}b)` : o.shirt}"/>${outfit}<path d="${torsoD}" fill="url(#${id}s)"/>
        ${o.tie ? `<path d="M-5 132 L5 132 L8 200 L0 210 L-8 200Z" fill="${o.tie}"/>` : ""}</g>
      <g data-head>${face}
        <ellipse cx="-26" cy="88" rx="7" ry="4.5" fill="#ff6f86" opacity=".28"/><ellipse cx="26" cy="88" rx="7" ry="4.5" fill="#ff6f86" opacity=".28"/>
        <g data-eye="l"><ellipse rx="5.2" ry="6.6" fill="#1d1b29"/><circle cx="1.8" cy="-2.4" r="1.7" fill="#fff"/></g>
        <g data-eye="r"><ellipse rx="5.2" ry="6.6" fill="#1d1b29"/><circle cx="1.8" cy="-2.4" r="1.7" fill="#fff"/></g>
        <path data-wink d="M10 71 Q16 66 22 71" stroke="#1d1b29" stroke-width="3" fill="none" stroke-linecap="round" opacity="0"/>
        <path data-brow="l" d="M-8 0 L8 0" stroke="${hijab ? "#2a2020" : hairD}" stroke-width="4.2" stroke-linecap="round"/>
        <path data-brow="r" d="M-8 0 L8 0" stroke="${hijab ? "#2a2020" : hairD}" stroke-width="4.2" stroke-linecap="round"/>
        <path d="M-3 83 Q0 87 3 83" stroke="${skinD}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
        ${o.mustache ? `<path d="M-14 92 Q-7 86 0 90 Q7 86 14 92 Q7 91 0 93 Q-7 91 -14 92Z" fill="${o.hairColor}"/>` : ""}
        <g data-mouth transform="translate(0 97)"></g>
        ${hijab ? "" : hairTop[o.hair] ?? hairTop.short}
        ${o.glasses ? `<g fill="none" stroke="#24212e" stroke-width="3"><rect x="-29" y="61" width="24" height="19" rx="7"/><rect x="5" y="61" width="24" height="19" rx="7"/><path d="M-5 69 Q0 66 5 69"/></g>` : ""}
      </g>
      <g data-arm="l" transform="translate(-41 142)">${arm(-1)}</g>
      <g data-arm="r" transform="translate(41 142)">${arm(1)}</g>
    </g></g>`;
  if (o.scale) svg.style.transform = `scale(${o.scale})`, (svg.style.transformOrigin = "50% 100%");

  const q = (s) => svg.querySelector(s);
  const el = { body: q("[data-body]"), head: q("[data-head]"), hb: q("[data-hb]"), torso: q("[data-torso]"), flip: q("[data-flip]"), shadow: q("[data-shadow]"),
    la: q('[data-p="la"]'), lb: q('[data-p="lb"]'), ra: q('[data-p="ra"]'), rb: q('[data-p="rb"]'), ll: q('[data-p="ll"]'), rl: q('[data-p="rl"]'),
    eyeL: q('[data-eye="l"]'), eyeR: q('[data-eye="r"]'), browL: q('[data-brow="l"]'), browR: q('[data-brow="r"]'), mouth: q("[data-mouth]"), wink: q("[data-wink]"),
    thumbR: svg.querySelectorAll("[data-thumb]")[1] };
  const seed = UID * 1.37;

  function mouthSVG(shape, open, exprName) {
    const dark = "#3a1620", lip = shade(o.skin, -0.35);
    if (open > 0.06 && shape !== "o") {
      const w = shape === "grin" ? 13 : 10, top = shape === "smile" || shape === "grin" ? 1 : 0, bot = 4 + open * 13 + (shape === "grin" ? 4 : 0);
      return `<path d="M${-w} ${top} Q0 ${top + 2} ${w} ${top} Q0 ${bot * 1.5} ${-w} ${top}Z" fill="${dark}"/>` +
        (open > 0.35 ? `<ellipse cx="0" cy="${(bot * 0.95).toFixed(1)}" rx="${w * 0.45}" ry="${2.4 + open * 1.5}" fill="#ff7b8b"/>` : "") +
        (shape === "grin" ? `<path d="M${-w + 2} ${top + 0.5} Q0 ${top + 2.5} ${w - 2} ${top + 0.5} L${w - 3} ${top + 4} Q0 ${top + 5.5} ${-w + 3} ${top + 4}Z" fill="#fff"/>` : "");
    }
    switch (shape) {
      case "smile": return `<path d="M-11 -1 Q0 10 11 -1" stroke="${dark}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
      case "grin": return `<path d="M-13 -2 Q0 0 13 -2 Q0 20 -13 -2Z" fill="${dark}"/><path d="M-11 -1 Q0 1 11 -1 L10 3 Q0 4.5 -10 3Z" fill="#fff"/>`;
      case "o": return `<ellipse cx="0" cy="3" rx="${6 + open * 2}" ry="${7 + open * 4}" fill="${dark}"/>`;
      case "frown": return `<path d="M-9 5 Q0 -4 9 5" stroke="${dark}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
      case "side": return `<path d="M-7 2 Q3 4 10 -2" stroke="${dark}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
      default: return `<path d="M-8 1 Q0 2.5 8 1" stroke="${dark}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
    }
  }

  let lastMouth = "";
  return {
    el: svg,
    opts: o,
    // state: { action, expression, talk (true = lip-sync TTS | angka 0..1), prev (aksi scene sebelumnya), local, blend (detik), facing (1|-1), lookX, lookY }
    frame(t, s = {}) {
      const cur = { ...P0, ...(POSES[s.action] || POSES.idle)(t) };
      let p = cur;
      if (s.prev && s.prev !== s.action && s.local != null) {
        const k = ease.inOutCubic(clamp(s.local / (s.blend ?? 0.5)));
        const pv = { ...P0, ...(POSES[s.prev] || POSES.idle)(t) };
        p = Object.fromEntries(Object.keys(cur).map((key) => [key, lerp(pv[key], cur[key], k)]));
      }
      const breathe = Math.sin(t * 2.1 + seed) * 0.008;
      el.flip.setAttribute("transform", (s.facing || 1) < 0 ? "scale(-1 1)" : "");
      el.body.setAttribute("transform", `translate(0 ${p.bob.toFixed(2)}) rotate(${p.lean.toFixed(2)} 0 380)`);
      el.shadow.setAttribute("rx", (62 + p.bob * 1.2).toFixed(1));
      el.torso.setAttribute("transform", `translate(0 258) scale(1 ${1 + breathe}) translate(0 -258)`);
      const hd = `rotate(${p.tilt.toFixed(2)} 0 112)`;
      el.head.setAttribute("transform", hd); el.hb.setAttribute("transform", hd);
      el.la.setAttribute("transform", `rotate(${p.la.toFixed(2)})`); el.lb.setAttribute("transform", `translate(0 60) rotate(${p.lb.toFixed(2)})`);
      el.ra.setAttribute("transform", `rotate(${(-p.ra).toFixed(2)})`); el.rb.setAttribute("transform", `translate(0 60) rotate(${(-p.rb).toFixed(2)})`);
      el.ll.setAttribute("transform", `rotate(${p.ll.toFixed(2)} ${-20} 244)`); el.rl.setAttribute("transform", `rotate(${p.rl.toFixed(2)} 20 244)`);
      if (el.thumbR) el.thumbR.setAttribute("opacity", s.action === "thumbs" ? 1 : 0);
      // wajah
      const E = EXPR[s.expression] || EXPR.happy;
      const cyc = (t + seed * 2.3) % (3.1 + (seed % 1.2)), blink = cyc < 0.14 ? 1 - Math.abs(cyc - 0.07) / 0.07 : 0;
      const lx = (s.lookX ?? p.lookX) * 3.6, ly = (s.lookY ?? p.lookY) * 2.6, sy = Math.max(0.08, E.eye * (1 - blink * 0.92));
      el.eyeL.setAttribute("transform", `translate(${-16 + lx} ${71 + ly}) scale(1 ${sy.toFixed(3)})`);
      el.eyeR.setAttribute("transform", `translate(${16 + lx} ${71 + ly}) scale(1 ${(E.wink ? 0.001 : sy).toFixed(3)})`);
      el.wink.setAttribute("opacity", E.wink ? 1 : 0);
      const [by, ba] = E.brow, lift = Math.sin(t * 2.2) * (s.talk ? 0.8 : 0);
      el.browL.setAttribute("transform", `translate(-16 ${55 + by - lift + (E.browSplit ? -3 : 0)}) rotate(${-ba})`);
      el.browR.setAttribute("transform", `translate(16 ${55 + by - lift + (E.browSplit ? 3 : 0)}) rotate(${ba})`);
      const open = s.talk === true ? lipSync(t) : typeof s.talk === "number" ? s.talk : 0;
      const m = mouthSVG(E.mouth, open, s.expression);
      if (m !== lastMouth) { el.mouth.innerHTML = m; lastMouth = m; }
    },
  };
}
