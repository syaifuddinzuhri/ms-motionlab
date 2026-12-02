// Teks kinetik: animasi masuk/keluar per kata/huruf + penempatan aman (safe area) per orientasi.
//
//   import { textBlock, animateText, place } from "/_engine/lib/kinetic.js";
//   const el = textBlock(parent, "Jangan keluar saat maghrib", { cls: "title", by: "word" });
//   animateText(el, "rise", local, duration);        // panggil tiap frame
//   place(box, "lower-third");                       // posisi kontainer teks
//
// Preset: rise | mask | blur | punch | slide | type | glitch | fade | scale
// Posisi: top | upper | center | lower-third | left | right | bottom-left | top-left
import { clamp, ease, seeded } from "./anim.js";

// Pecah teks jadi span per kata (atau per huruf) dengan pembungkus mask
export function textBlock(parent, text, { cls = "", by = "word", tag = "div" } = {}) {
  const el = document.createElement(tag);
  el.className = cls;
  el.dataset.by = by;
  const words = String(text).split(/(\s+)/);
  for (const w of words) {
    if (/^\s+$/.test(w)) { el.appendChild(document.createTextNode(" ")); continue; }
    const outer = document.createElement("span");
    outer.className = "kw";
    outer.style.cssText = "display:inline-block;overflow:visible;vertical-align:top";
    if (by === "char") {
      for (const ch of w) { const c = document.createElement("span"); c.className = "ki"; c.textContent = ch; c.style.display = "inline-block"; outer.appendChild(c); }
    } else {
      const inner = document.createElement("span"); inner.className = "ki"; inner.textContent = w; inner.style.display = "inline-block"; outer.appendChild(inner);
    }
    el.appendChild(outer);
  }
  parent && parent.appendChild(el);
  return el;
}

const units = (el) => [...el.querySelectorAll(".ki")];

// Animasi satu blok teks. delay = detik mulai sejak scene mulai. hold = keluar sebelum akhir scene.
export function animateText(el, preset = "rise", local, dur, { delay = 0.15, stagger, speed = 1, exit = true, seed = 3 } = {}) {
  const us = units(el), n = us.length || 1;
  const st = stagger ?? (preset === "type" ? 0.035 : preset === "glitch" ? 0.03 : Math.min(0.09, 0.9 / n));
  const outP = exit ? clamp((dur - local) / 0.4) : 1;             // 1 → 0 saat keluar
  const outE = ease.inOutQuad(outP);
  const rng = seeded(seed);
  us.forEach((u, i) => {
    const raw = clamp((local - delay - i * st) / (0.55 / speed));
    let o = 1, tf = "", fl = "";
    if (preset === "rise") {
      const k = ease.outCubic(raw); o = Math.min(1, raw * 1.6);
      tf = `translateY(${(1 - k) * 0.55}em)`; fl = `blur(${((1 - k) * 0.12).toFixed(3)}em)`;
    } else if (preset === "mask") {
      u.parentElement.style.overflow = "hidden"; u.parentElement.style.paddingBottom = ".08em";
      const k = ease.outExpo(raw); tf = `translateY(${(1 - k) * 110}%)`;
    } else if (preset === "blur") {
      const k = ease.outCubic(raw); o = k; fl = `blur(${((1 - k) * 0.35).toFixed(3)}em)`; tf = `scale(${1 + (1 - k) * 0.25})`;
    } else if (preset === "punch") {
      const k = ease.outBack(raw); o = Math.min(1, raw * 3); tf = `scale(${0.4 + 0.6 * k})`;
    } else if (preset === "slide") {
      const k = ease.outExpo(raw); o = Math.min(1, raw * 2); tf = `translateX(${(1 - k) * -0.8}em)`;
    } else if (preset === "scale") {
      const k = ease.outCubic(raw); o = k; tf = `scale(${1.6 - 0.6 * k})`; fl = `blur(${((1 - k) * 0.08).toFixed(3)}em)`;
    } else if (preset === "type") {
      o = raw > 0 ? 1 : 0;
    } else if (preset === "glitch") {
      const r1 = rng(), r2 = rng();
      const jitter = (1 - ease.outCubic(raw)) + (Math.sin(local * 37 + i) > 0.97 ? 0.4 : 0); // sisa glitch sesekali
      o = raw > 0 ? (raw < 1 && Math.sin(local * 60 + i * 3) > 0.3 ? 0.35 : 1) : 0;
      tf = `translate(${((r1 - 0.5) * 0.25 * jitter).toFixed(3)}em,${((r2 - 0.5) * 0.12 * jitter).toFixed(3)}em)`;
      u.style.textShadow = jitter > 0.02 ? `${(0.05 * jitter).toFixed(3)}em 0 rgba(255,0,60,.8),${(-0.05 * jitter).toFixed(3)}em 0 rgba(0,220,255,.8)` : "";
    } else { // fade
      o = ease.outCubic(raw);
    }
    // keluar: naik sedikit + buram + pudar
    const ex = 1 - outE;
    u.style.opacity = (o * outE).toFixed(3);
    u.style.transform = `${tf} translateY(${(-ex * 0.25).toFixed(3)}em)`;
    u.style.filter = (fl ? fl + " " : "") + (ex > 0.01 ? `blur(${(ex * 0.1).toFixed(3)}em)` : "");
  });
  return clamp((local - delay) / (0.55 + n * st));               // progres masuk 0..1
}

// Posisi kontainer teks di area aman. Caption engine ada di bawah (±22% portrait / ±12% landscape).
export function place(box, position = "upper", { portrait = innerHeight > innerWidth, align } = {}) {
  const side = portrait ? 7 : 6, topSafe = portrait ? 10 : 8, capZone = portrait ? 30 : 20;
  const s = box.style;
  Object.assign(s, { position: "absolute", left: side + "%", right: side + "%", top: "auto", bottom: "auto", transform: "none",
    display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" });
  const left = () => Object.assign(s, { alignItems: "flex-start", textAlign: "left" });
  const right = () => Object.assign(s, { alignItems: "flex-end", textAlign: "right" });
  switch (position) {
    case "top": s.top = topSafe + "%"; break;
    case "center": s.top = "50%"; s.transform = `translateY(-${portrait ? 62 : 58}%)`; break;   // sedikit di atas tengah, aman dari caption
    case "lower-third": s.bottom = capZone + "%"; left(); break;
    case "left": s.top = "50%"; s.transform = "translateY(-60%)"; s.right = portrait ? side + "%" : "45%"; left(); break;
    case "right": s.top = "50%"; s.transform = "translateY(-60%)"; s.left = portrait ? side + "%" : "45%"; right(); break;
    case "bottom-left": s.bottom = capZone + "%"; s.right = "35%"; left(); break;
    case "top-left": s.top = topSafe + "%"; s.right = "35%"; left(); break;
    default: s.top = (portrait ? 14 : 11) + "%";                 // upper
  }
  if (align === "left") left(); else if (align === "right") right();
  return box;
}

// Pilihan preset bergiliran supaya tiap scene tidak sama
export const PRESETS_BY_MOOD = {
  horor: ["blur", "glitch", "mask", "fade", "blur"],
  misteri: ["blur", "mask", "type", "fade"],
  epik: ["scale", "mask", "punch", "rise"],
  sains: ["rise", "mask", "slide", "punch"],
  ceria: ["punch", "rise", "slide", "scale"],
  default: ["rise", "mask", "blur", "slide", "punch"],
};
