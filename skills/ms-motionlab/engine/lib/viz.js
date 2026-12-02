// Visualisasi data animatif (SVG/HTML), deterministik, ikut palet modern.js.
// Setiap builder → { el, frame(local, dur) }. Taruh el di halaman, panggil frame() tiap frame.
//
//   import { createViz } from "/_engine/lib/viz.js";
//   const v = createViz({ type: "bar", items: [{ label: "2020", value: 40 }, ...], suffix: "%" }, palette);
//   box.appendChild(v.el); ... v.frame(local, dur);
//
// type: bar | hbar | line | donut | ring | pictogram | timeline | steps | checklist | compare | counter
import { clamp, ease, lerp } from "./anim.js";
import { palette as mkPalette, rgba, shade } from "./modern.js";

const NS = "http://www.w3.org/2000/svg";
const fmt = (v, dec = 0) => Number(v).toLocaleString("id-ID", { minimumFractionDigits: dec, maximumFractionDigits: dec });
const div = (cls, html = "", css = "") => { const e = document.createElement("div"); e.className = cls; if (css) e.style.cssText = css; e.innerHTML = html; return e; };
const svgEl = (vb, css = "") => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", vb); s.style.cssText = "width:100%;height:auto;overflow:visible;" + css; return s; };
const prog = (local, at, len = 0.7) => clamp((local - at) / len);
const exitK = (local, dur) => ease.inOutQuad(clamp((dur - local) / 0.35));

let STYLE_DONE = false;
function injectStyle() {
  if (STYLE_DONE) return; STYLE_DONE = true;
  const st = document.createElement("style");
  st.textContent = `
  .vz{width:100%;font-family:inherit;color:var(--text,#fff)}
  .vz text{font-family:inherit}
  .vz-legend{display:flex;flex-direction:column;gap:1.6vmin;justify-content:center}
  .vz-leg{display:flex;align-items:center;gap:1.4vmin;font-weight:700;font-size:3.4vmin}
  .vz-leg i{width:2.6vmin;height:2.6vmin;border-radius:.8vmin;flex:none}
  .vz-leg b{margin-left:auto;padding-left:2vmin;font-weight:800}
  .vz-picto{display:grid;gap:1.4vmin;justify-content:center}
  .vz-tl{position:relative;display:flex;justify-content:space-between;align-items:center}
  .vz-tl .ln{position:absolute;left:0;right:0;top:50%;height:.7vmin;border-radius:1vmin;background:var(--soft);opacity:.35;transform-origin:0 50%}
  .vz-tl .ln.on{background:linear-gradient(90deg,var(--c1),var(--c2));opacity:1}
  .vz-node{position:relative;display:flex;flex-direction:column;align-items:center;flex:1}
  .vz-node .dot{width:3.4vmin;height:3.4vmin;border-radius:50%;background:var(--c1);box-shadow:0 0 0 1vmin ${"rgba(255,255,255,.12)"},0 0 3vmin var(--c1);z-index:2}
  .vz-node .lbl{position:absolute;width:24vmin;text-align:center;display:flex;flex-direction:column;gap:.6vmin}
  .vz-node .lbl.up{bottom:calc(50% + 3.4vmin)} .vz-node .lbl.dn{top:calc(50% + 3.4vmin)}
  .vz-node .yr{font-weight:900;font-size:4.4vmin;color:var(--c1)} .vz-node .tx{font-weight:600;font-size:2.9vmin;opacity:.9;line-height:1.2}
  .vz-steps{display:flex;align-items:flex-start;justify-content:center;gap:0}
  .vz-step{display:flex;flex-direction:column;align-items:center;gap:1.6vmin;flex:1;position:relative}
  .vz-step .num{width:10vmin;height:10vmin;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:5vmin;color:var(--ink);z-index:2}
  .vz-step .tx{font-weight:700;font-size:3.3vmin;text-align:center;max-width:24vmin;line-height:1.2}
  .vz-step .bar{position:absolute;top:5vmin;left:50%;width:100%;height:.7vmin;background:var(--soft);opacity:.5;transform-origin:0 50%}
  .vz-check{display:flex;flex-direction:column;gap:2.2vmin}
  .vz-ck{display:flex;align-items:center;gap:2.4vmin;font-weight:700;font-size:4.4vmin;background:var(--glass);border:1px solid var(--glass-border);padding:1.8vmin 3vmin;border-radius:2vmin;backdrop-filter:blur(8px)}
  .vz-ck svg{width:5.4vmin;height:5.4vmin;flex:none}
  .vz-cmp{display:flex;gap:3vmin;align-items:stretch;justify-content:center;position:relative}
  .vz-card{flex:1;max-width:40vmin;border-radius:3vmin;padding:3.4vmin;background:var(--glass);border:1px solid var(--glass-border);display:flex;flex-direction:column;gap:1.6vmin;backdrop-filter:blur(10px)}
  .vz-card h3{margin:0;font-size:4.6vmin;font-weight:800} .vz-card .big{font-weight:900;font-size:9vmin;line-height:1}
  .vz-card li{font-weight:600;font-size:3.2vmin;margin:.6vmin 0;list-style:none} .vz-card ul{padding:0;margin:0}
  .vz-vs{position:absolute;left:50%;top:50%;width:11vmin;height:11vmin;margin:-5.5vmin;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:4.4vmin;color:var(--ink);background:linear-gradient(135deg,var(--c1),var(--c3));box-shadow:0 1vmin 4vmin rgba(0,0,0,.35);z-index:3}
  @media (orientation:portrait){ .vz-tl{flex-direction:column;align-items:stretch;gap:5vmin;padding-left:8vmin}
    .vz-tl .ln{left:9.6vmin;right:auto;top:0;bottom:0;width:.7vmin;height:auto;transform-origin:50% 0}
    .vz-node{flex-direction:row;align-items:center;gap:3vmin} .vz-node .lbl{position:static;text-align:left;width:auto}
    .vz-steps{flex-direction:column;align-items:stretch;gap:3vmin} .vz-step{flex-direction:row} .vz-step .tx{text-align:left;max-width:none;font-size:4vmin}
    .vz-step .bar{display:none} .vz-cmp{flex-direction:column;align-items:center} .vz-card{max-width:none;width:100%} }`;
  document.head.appendChild(st);
}

export function createViz(spec, pal = "edu") {
  injectStyle();
  const P = pal.colors ? pal : mkPalette(pal);
  const C = (i, it) => (it && it.color) || P.colors[i % P.colors.length];
  const at = spec.delay ?? 0.35;
  const type = spec.type || "bar";
  const items = spec.items || [];
  const suffix = spec.suffix || "", prefix = spec.prefix || "", dec = spec.decimals || 0;
  const root = div("vz vzt-" + type);
  let frame = () => {};

  if (type === "bar") {
    const max = spec.max || Math.max(...items.map((d) => d.value)) * 1.12;
    const n = items.length, W = 1000, Hh = 560, base = 470, gap = 0.34, bw = (W / n) * (1 - gap);
    const s = svgEl(`0 0 ${W} ${Hh}`);
    s.innerHTML = `<defs>${items.map((d, i) => `<linearGradient id="vb${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(C(i, d), 0.15)}"/><stop offset="1" stop-color="${shade(C(i, d), -0.25)}"/></linearGradient>`).join("")}</defs>` +
      [0.33, 0.66, 1].map((g) => `<line class="g" x1="0" x2="${W}" y1="${base - (base - 40) * g}" y2="${base - (base - 40) * g}" stroke="currentColor" stroke-opacity=".12" stroke-width="2" stroke-dasharray="8 10"/>`).join("") +
      `<line x1="0" x2="${W}" y1="${base}" y2="${base}" stroke="currentColor" stroke-opacity=".35" stroke-width="3"/>` +
      items.map((d, i) => { const x = (W / n) * i + ((W / n) * gap) / 2; return `<rect class="b" x="${x}" width="${bw}" rx="${Math.min(22, bw * 0.18)}" fill="url(#vb${i})"/>
        <text class="v" x="${x + bw / 2}" text-anchor="middle" font-size="44" font-weight="900" fill="currentColor"></text>
        <text x="${x + bw / 2}" y="${base + 58}" text-anchor="middle" font-size="36" font-weight="700" fill="currentColor" opacity=".85">${d.label ?? ""}</text>`; }).join("");
    root.appendChild(s);
    const bars = s.querySelectorAll(".b"), vals = s.querySelectorAll(".v"), grid = s.querySelectorAll(".g");
    frame = (local, dur) => {
      const ex = exitK(local, dur);
      grid.forEach((g, i) => g.setAttribute("opacity", prog(local, at + i * 0.1, 0.4) * ex));
      items.forEach((d, i) => {
        const k = ease.outBack(prog(local, at + 0.2 + i * 0.22, 0.8)) * ex, h = ((base - 40) * d.value / max) * k;
        bars[i].setAttribute("y", base - Math.max(0, h)); bars[i].setAttribute("height", Math.max(0, h));
        vals[i].setAttribute("y", base - Math.max(0, h) - 18); vals[i].setAttribute("opacity", clamp(k * 2));
        vals[i].textContent = prefix + fmt(d.value * clamp(ease.outCubic(prog(local, at + 0.2 + i * 0.22, 1))), dec) + suffix;
      });
    };
  }

  if (type === "hbar") {
    const max = spec.max || Math.max(...items.map((d) => d.value)) * 1.05;
    const n = items.length, W = 1000, rowH = 110, Hh = n * rowH, lw = Math.min(420, 60 + Math.max(...items.map((d) => String(d.label ?? "").length)) * 21);
    const s = svgEl(`0 0 ${W} ${Hh}`);
    s.innerHTML = items.map((d, i) => `<text x="0" y="${i * rowH + 66}" font-size="38" font-weight="800" fill="currentColor">${d.label ?? ""}</text>
      <rect x="${lw}" y="${i * rowH + 22}" width="${W - lw - 140}" height="62" rx="31" fill="currentColor" opacity=".08"/>
      <rect class="b" x="${lw}" y="${i * rowH + 22}" height="62" rx="31" fill="${C(i, d)}"/>
      <text class="v" y="${i * rowH + 67}" font-size="38" font-weight="900" fill="currentColor"></text>`).join("");
    root.appendChild(s);
    const bars = s.querySelectorAll(".b"), vals = s.querySelectorAll(".v");
    frame = (local, dur) => {
      const ex = exitK(local, dur);
      items.forEach((d, i) => {
        const k = ease.outCubic(prog(local, at + i * 0.2, 0.9)) * ex, w = Math.max(62, (W - lw - 140) * (d.value / max) * k);
        bars[i].setAttribute("width", w); bars[i].setAttribute("opacity", clamp(k * 3));
        vals[i].setAttribute("x", lw + w + 18); vals[i].setAttribute("opacity", clamp(k * 2));
        vals[i].textContent = prefix + fmt(d.value * k, dec) + suffix;
      });
    };
  }

  if (type === "line") {
    const vals = items.map((d) => d.value), W = 1000, Hh = 560, base = 470, top = 60, padX = 40;
    const mn = spec.min ?? Math.min(0, ...vals), mx = spec.max ?? Math.max(...vals) * 1.1;
    const pts = vals.map((v, i) => [padX + (i / Math.max(1, vals.length - 1)) * (W - padX * 2), base - ((v - mn) / (mx - mn)) * (base - top)]);
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) {          // kurva halus (catmull-rom → bezier)
      const p0 = pts[i - 2] || pts[i - 1], p1 = pts[i - 1], p2 = pts[i], p3 = pts[i + 1] || p2;
      d += ` C${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]} ${p2[1]}`;
    }
    const col = spec.color || P.colors[1];
    const s = svgEl(`0 0 ${W} ${Hh}`);
    s.innerHTML = `<defs><linearGradient id="vla" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".45"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient>
      <clipPath id="vlc"><rect class="clip" x="0" y="0" height="${Hh}" width="0"/></clipPath></defs>
      ${[0.33, 0.66, 1].map((g) => `<line x1="0" x2="${W}" y1="${base - (base - top) * g}" y2="${base - (base - top) * g}" stroke="currentColor" stroke-opacity=".12" stroke-width="2" stroke-dasharray="8 10"/>`).join("")}
      <line x1="0" x2="${W}" y1="${base}" y2="${base}" stroke="currentColor" stroke-opacity=".35" stroke-width="3"/>
      <path clip-path="url(#vlc)" d="${d} L${pts.at(-1)[0]} ${base} L${pts[0][0]} ${base}Z" fill="url(#vla)"/>
      <path class="ln" d="${d}" fill="none" stroke="${col}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
      ${pts.map((p, i) => `<circle class="pt" cx="${p[0]}" cy="${p[1]}" r="11" fill="${P.bg[0]}" stroke="${col}" stroke-width="6"/>
        <text x="${p[0]}" y="${base + 54}" text-anchor="middle" font-size="34" font-weight="700" fill="currentColor" opacity=".85">${items[i].label ?? ""}</text>`).join("")}
      <g class="hd"><circle r="18" fill="${col}"/><circle r="34" fill="${col}" opacity=".25"/>
        <g class="tag"><rect x="-80" y="-108" width="160" height="62" rx="31" fill="${col}"/><text class="tv" y="-66" text-anchor="middle" font-size="36" font-weight="900" fill="${P.ink}"></text></g></g>`;
    root.appendChild(s);
    const ln = s.querySelector(".ln"), clip = s.querySelector(".clip"), hd = s.querySelector(".hd"), tv = s.querySelector(".tv"), ptEls = s.querySelectorAll(".pt");
    let L = 0;
    frame = (local, dur) => {
      if (!L) L = ln.getTotalLength();
      const k = ease.inOutCubic(prog(local, at, Math.max(1.2, Math.min(3, dur * 0.5)))), ex = exitK(local, dur);
      ln.setAttribute("stroke-dasharray", `${L} ${L}`); ln.setAttribute("stroke-dashoffset", (L * (1 - k)).toFixed(1));
      const hp = ln.getPointAtLength(L * k);
      clip.setAttribute("width", hp.x);
      hd.setAttribute("transform", `translate(${hp.x.toFixed(1)} ${hp.y.toFixed(1)})`); hd.setAttribute("opacity", clamp(k * 6) * ex);
      const idx = Math.min(vals.length - 1, Math.round(k * (vals.length - 1)));
      const vNow = lerp(vals[Math.floor(k * (vals.length - 1))] ?? vals[0], vals[Math.ceil(k * (vals.length - 1))] ?? vals.at(-1), (k * (vals.length - 1)) % 1);
      tv.textContent = prefix + fmt(vNow, dec) + suffix;
      ptEls.forEach((p, i) => p.setAttribute("opacity", (pts[i][0] <= hp.x + 1 ? 1 : 0) * ex));
      s.style.opacity = ex;
      void idx;
    };
  }

  if (type === "donut" || type === "ring") {
    const data = type === "ring" ? [{ label: spec.label || "", value: spec.value ?? 70, color: spec.color }] : items;
    const total = type === "ring" ? 100 : data.reduce((a, d) => a + d.value, 0);
    const R = 210, sw = type === "ring" ? 58 : 74, circ = 2 * Math.PI * R;
    const wrap = div("", "", "display:flex;align-items:center;justify-content:center;gap:5vmin;flex-wrap:wrap");
    const s = svgEl("0 0 600 600", "width:min(52vmin,100%)");
    s.innerHTML = `<circle cx="300" cy="300" r="${R}" fill="none" stroke="currentColor" stroke-opacity=".1" stroke-width="${sw}"/>` +
      data.map((d, i) => `<circle class="sg" cx="300" cy="300" r="${R}" fill="none" stroke="${C(i, d)}" stroke-width="${sw}" stroke-linecap="${type === "ring" ? "round" : "butt"}" transform="rotate(-90 300 300)"/>`).join("") +
      `<text class="ct" x="300" y="${spec.centerLabel ? 312 : 330}" text-anchor="middle" font-size="${type === "ring" ? 120 : 96}" font-weight="900" fill="currentColor"></text>
       ${spec.centerLabel ? `<text x="300" y="372" text-anchor="middle" font-size="36" font-weight="700" fill="currentColor" opacity=".8">${spec.centerLabel}</text>` : ""}`;
    wrap.appendChild(s);
    let legs = [];
    if (type === "donut") {
      const lg = div("vz-legend");
      data.forEach((d, i) => { const e = div("vz-leg", `<i style="background:${C(i, d)}"></i>${d.label}<b>${fmt((d.value / total) * 100)}%</b>`); lg.appendChild(e); legs.push(e); });
      wrap.appendChild(lg);
    }
    root.appendChild(wrap);
    const segs = s.querySelectorAll(".sg"), ct = s.querySelector(".ct");
    frame = (local, dur) => {
      const ex = exitK(local, dur);
      let acc = 0;
      data.forEach((d, i) => {
        const frac = d.value / total, k = ease.inOutCubic(prog(local, at + (type === "ring" ? 0 : i * 0.35), type === "ring" ? 1.6 : 0.8));
        const len = circ * frac * k;
        segs[i].setAttribute("stroke-dasharray", `${Math.max(0.01, len - (type === "donut" && frac < 1 ? 4 : 0))} ${circ}`);
        segs[i].setAttribute("stroke-dashoffset", (-circ * acc).toFixed(1));
        acc += frac;
        if (legs[i]) { const q = prog(local, at + i * 0.35, 0.5); legs[i].style.opacity = q * ex; legs[i].style.transform = `translateX(${(1 - ease.outCubic(q)) * 4}vmin)`; }
      });
      const k0 = ease.outCubic(prog(local, at, 1.6));
      ct.textContent = spec.center ?? (type === "ring" ? fmt((spec.value ?? 70) * k0) + (spec.suffix ?? "%") : prefix + fmt(total * k0, dec) + suffix);
      s.style.opacity = ex; s.style.transform = `scale(${0.85 + 0.15 * ease.outBack(prog(local, at - 0.2, 0.6))}) rotate(${(1 - k0) * -30}deg)`;
    };
  }

  if (type === "pictogram") {
    const total = spec.total || 10, filled = spec.filled ?? 7, cols = spec.columns || Math.min(10, total);
    const g = div("vz-picto", "", `grid-template-columns:repeat(${cols},1fr)`);
    const icon = (on) => `<svg viewBox="0 0 40 60" style="width:${spec.size || 6}vmin;height:auto"><circle cx="20" cy="11" r="10" fill="${on ? spec.color || P.colors[0] : "currentColor"}"/><path d="M4 58 L4 34 Q4 24 14 24 L26 24 Q36 24 36 34 L36 58Z" fill="${on ? spec.color || P.colors[0] : "currentColor"}"/></svg>`;
    const cells = Array.from({ length: total }, (_, i) => { const c = div("", spec.icon ? `<span style="font-size:${spec.size || 6}vmin">${spec.icon}</span>` : icon(i < filled)); g.appendChild(c); return c; });
    root.appendChild(g);
    if (spec.label) root.appendChild(div("", `<b style="color:var(--c1)">${filled} dari ${total}</b> ${spec.label}`, "text-align:center;font-weight:700;font-size:4vmin;margin-top:3vmin"));
    frame = (local, dur) => {
      const ex = exitK(local, dur);
      cells.forEach((c, i) => {
        const q = prog(local, at + i * Math.min(0.08, 1.4 / total), 0.4), on = i < filled, lit = prog(local, at + 0.6 + i * 0.06, 0.3);
        c.style.opacity = (on ? 1 : 0.22 + 0.0 * lit) * clamp(q * 2) * ex;
        c.style.transform = `scale(${0.3 + 0.7 * ease.outBack(q)})`;
        if (spec.icon) c.style.filter = on ? "none" : "grayscale(1)";
      });
    };
  }

  if (type === "timeline") {
    const tl = div("vz-tl");
    const ln = div("ln"), lnOn = div("ln on");
    tl.append(ln, lnOn);
    const nodes = items.map((d, i) => {
      const n = div("vz-node", `<div class="dot"></div><div class="lbl ${i % 2 ? "dn" : "up"}"><div class="yr">${d.year ?? d.label ?? ""}</div><div class="tx">${d.text ?? ""}</div></div>`);
      tl.appendChild(n); return n;
    });
    root.appendChild(tl);
    root.style.padding = innerHeight > innerWidth ? "0" : "14vmin 0";
    frame = (local, dur) => {
      const ex = exitK(local, dur), span = Math.max(1.2, dur - at - 1.2), k = ease.inOutSine(prog(local, at, span));
      const portrait = innerHeight > innerWidth;
      lnOn.style.transform = portrait ? `scaleY(${k})` : `scaleX(${k})`;
      ln.style.transform = portrait ? `scaleY(${ease.outCubic(prog(local, at - 0.2, 0.6))})` : `scaleX(${ease.outCubic(prog(local, at - 0.2, 0.6))})`;
      tl.style.opacity = ex;
      nodes.forEach((n, i) => {
        const pos = items.length > 1 ? i / (items.length - 1) : 0, q = clamp((k - pos * 0.98) / 0.08 + 1);
        const dot = n.firstChild, lbl = n.lastChild, qq = ease.outBack(clamp(q));
        dot.style.transform = `scale(${qq})`; lbl.style.opacity = clamp(q);
        lbl.style.transform = portrait ? `translateX(${(1 - qq) * 4}vmin)` : `translateY(${(1 - qq) * (i % 2 ? -3 : 3)}vmin)`;
      });
    };
  }

  if (type === "steps") {
    const wrap = div("vz-steps");
    const els = items.map((d, i) => {
      const s = div("vz-step", `${i < items.length - 1 ? '<div class="bar"></div>' : ""}<div class="num" style="background:${C(i, d)};box-shadow:0 0 0 1.2vmin ${rgba(C(i, d), 0.22)}">${d.icon || i + 1}</div><div class="tx">${d.text ?? d.label ?? d}</div>`);
      wrap.appendChild(s); return s;
    });
    root.appendChild(wrap);
    frame = (local, dur) => {
      const ex = exitK(local, dur), gap = Math.max(0.35, (dur - at - 1) / items.length);
      els.forEach((s, i) => {
        const q = prog(local, at + i * gap, 0.5), k = ease.outBack(q);
        s.querySelector(".num").style.transform = `scale(${k})`;
        s.querySelector(".tx").style.opacity = clamp(q * 1.5) * ex; s.querySelector(".tx").style.transform = `translateY(${(1 - ease.outCubic(q)) * 3}vmin)`;
        s.style.opacity = ex;
        const b = s.querySelector(".bar"); if (b) b.style.transform = `scaleX(${ease.inOutCubic(prog(local, at + i * gap + 0.3, gap))})`;
      });
    };
  }

  if (type === "checklist") {
    const wrap = div("vz-check");
    const rows = items.map((d, i) => {
      const r = div("vz-ck", `<svg viewBox="0 0 40 40"><rect x="2" y="2" width="36" height="36" rx="10" fill="none" stroke="currentColor" stroke-opacity=".4" stroke-width="3"/>
        <rect class="fill" x="2" y="2" width="36" height="36" rx="10" fill="${C(i, d)}"/><path class="ck" d="M10 21 L17 28 L30 13" fill="none" stroke="${P.ink}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 1"/></svg><span>${d.text ?? d}</span>`);
      wrap.appendChild(r); return r;
    });
    root.appendChild(wrap);
    frame = (local, dur) => {
      const ex = exitK(local, dur), gap = Math.max(0.3, (dur - at - 1) / items.length);
      rows.forEach((r, i) => {
        const q = prog(local, at + i * gap, 0.45), c = prog(local, at + i * gap + 0.3, 0.35);
        r.style.opacity = clamp(q * 1.6) * ex; r.style.transform = `translateX(${(1 - ease.outExpo(q)) * -8}vmin)`;
        r.querySelector(".fill").setAttribute("opacity", ease.outCubic(c));
        r.querySelector(".fill").setAttribute("transform", `translate(20 20) scale(${0.4 + 0.6 * ease.outBack(c)}) translate(-20 -20)`);
        r.querySelector(".ck").setAttribute("stroke-dashoffset", 1 - ease.outCubic(prog(local, at + i * gap + 0.45, 0.35)));
      });
    };
  }

  if (type === "compare") {
    const L = spec.left || {}, R = spec.right || {};
    const card = (d, i) => div("vz-card", `<h3 style="color:${d.color || P.colors[i ? 2 : 0]}">${d.title ?? ""}</h3>${d.value != null ? `<div class="big" data-v="${d.value}">0</div>` : ""}${d.text ? `<div style="font-weight:600;font-size:3.2vmin;opacity:.85">${d.text}</div>` : ""}<ul>${(d.items || []).map((x) => `<li>${x}</li>`).join("")}</ul>`,
      `border-top:1vmin solid ${d.color || P.colors[i ? 2 : 0]}`);
    const wrap = div("vz-cmp"), a = card(L, 0), b = card(R, 1), vs = div("vz-vs", spec.vs || "VS");
    wrap.append(a, vs, b); root.appendChild(wrap);
    frame = (local, dur) => {
      const ex = exitK(local, dur), qa = ease.outExpo(prog(local, at, 0.7)), qb = ease.outExpo(prog(local, at + 0.25, 0.7)), qv = ease.outBack(prog(local, at + 0.5, 0.5));
      const portrait = innerHeight > innerWidth;
      a.style.transform = portrait ? `translateY(${(1 - qa) * -12}vmin)` : `translateX(${(1 - qa) * -18}vmin) rotate(${(1 - qa) * -4}deg)`; a.style.opacity = qa * ex;
      b.style.transform = portrait ? `translateY(${(1 - qb) * 12}vmin)` : `translateX(${(1 - qb) * 18}vmin) rotate(${(1 - qb) * 4}deg)`; b.style.opacity = qb * ex;
      vs.style.transform = `scale(${qv}) rotate(${(1 - qv) * 90}deg)`; vs.style.opacity = ex;
      [a, b].forEach((c, i) => { const big = c.querySelector(".big"); if (big) big.textContent = prefix + fmt(+big.dataset.v * ease.outCubic(prog(local, at + 0.3 + i * 0.25, 1.2)), dec) + ((i ? R : L).suffix ?? suffix); });
      [a, b].forEach((c, i) => c.querySelectorAll("li").forEach((li, j) => { const q = prog(local, at + 0.7 + i * 0.2 + j * 0.25, 0.4); li.style.opacity = q; li.style.transform = `translateX(${(1 - ease.outCubic(q)) * 3}vmin)`; }));
    };
  }

  if (type === "counter") {
    const len = (prefix + fmt(spec.value || 0, dec) + suffix).length, auto = Math.min(26, 150 / Math.max(1, len));
    const e = div("", "", `font-weight:900;white-space:nowrap;font-size:${spec.size || auto.toFixed(1)}vmin;line-height:1;text-align:center;background:linear-gradient(135deg,var(--c1),var(--c2));-webkit-background-clip:text;background-clip:text;color:transparent`);
    root.appendChild(e);
    if (spec.label) root.appendChild(div("", spec.label, "text-align:center;font-weight:700;font-size:4.6vmin;margin-top:2vmin;opacity:.9"));
    frame = (local, dur) => {
      const k = ease.outExpo(prog(local, at, 1.8));
      e.textContent = prefix + fmt((spec.value || 0) * k, dec) + suffix;
      e.style.transform = `scale(${0.7 + 0.3 * ease.outBack(prog(local, at - 0.1, 0.6))})`;
      root.style.opacity = exitK(local, dur);
    };
  }

  return { el: root, frame: (local, dur) => frame(local, dur) };
}
