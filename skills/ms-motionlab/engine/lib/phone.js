// Layar HP: aplikasi chat generik (bukan tiruan aplikasi tertentu) untuk adegan pesan masuk/keluar.
// Semua gerak dihitung dari waktu scene (deterministik), cocok untuk render frame-per-frame.
//
//   const P = await buildPhone(spec, { W, H, lines, prev });  layer.appendChild(P.el);
//   P.frame(local)   → { show: 0..1 (seberapa tampil, untuk blur/dim latar) }
//
// spec (scene.data.phone):
//   mode     "full" (HP besar di tengah) | "side" (HP di samping, tokoh tetap terlihat) | "lock" (layar kunci + notifikasi)
//   contact  nama kontak di header ("Saya"), avatar: file gambar (opsional), status: "online" (default) | "" | teks
//   clock    jam di status bar ("23.47"), date: teks tanggal (lock screen / chip tanggal)
//   theme    "dark" (default) | "light";  x: posisi -1..1 (mode side, default 0.45);  scale: ukuran (default 1)
//   at       detik HP muncul (default 0),  until: detik HP turun (opsional)
//   continue true = lanjutkan riwayat chat dari HP scene sebelumnya
//   messages [{ side: "in"|"out", text, at | line, time, ticks: 1|2|"read", readAfter, deleted, typing, reveal: "type" }]
// Baris dialog dengan "chat": "in"|"out" otomatis jadi pesan, tersinkron dengan suaranya:
//   in  → muncul saat suara mulai (indikator "mengetik…" sebelumnya), "reveal": "type" = huruf demi huruf selama dibaca
//   out → diketik di kolom input selama baris dibaca, terkirim di akhir baris

import { ease as E, clamp } from "./anim.js";
const ease = E.outCubic;

const DELETED = "Pesan ini telah dihapus";
const THEMES = {
  dark: { screen: "#0e1317", pattern: "rgba(255,255,255,.035)", header: "#1b2228", head: "#e9edef", sub: "#8b989f", inBg: "#222b31", inFg: "#e9edef", outBg: "#2457b3", outFg: "#ffffff", meta: "rgba(233,237,239,.6)", metaOut: "rgba(255,255,255,.72)", field: "#222b31", fieldFg: "#e9edef", ph: "#7d8a91", chip: "#1b2228", send: "#2f6fdc", tick: "#9aa6ad", read: "#58c4f5" },
  light: { screen: "#e7ebee", pattern: "rgba(0,0,0,.035)", header: "#ffffff", head: "#111b21", sub: "#667781", inBg: "#ffffff", inFg: "#111b21", outBg: "#cfe2ff", outFg: "#0b1a33", meta: "rgba(17,27,33,.5)", metaOut: "rgba(11,26,51,.55)", field: "#ffffff", fieldFg: "#111b21", ph: "#8696a0", chip: "#ffffff", send: "#2f6fdc", tick: "#8696a0", read: "#2a8be0" },
};

const el = (tag, css = "", txt) => { const e = document.createElement(tag); if (css) e.style.cssText = css; if (txt != null) e.textContent = txt; return e; };
const ticksSvg = (n, color, size) => {
  const one = (dx) => `<path d="M${1 + dx} 6.2l3 3 6.5-7.4" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  return `<svg width="${size * (n > 1 ? 1.45 : 1.05)}" height="${size}" viewBox="0 0 ${n > 1 ? 17 : 12} 11">${one(0)}${n > 1 ? one(4.6) : ""}</svg>`;
};
const easeBack = (p) => { const c = 1.6; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };
const loadImg = (src) => new Promise((res) => { if (!src) return res(null); const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });

function collect(spec, lines) {
  const out = [];
  lines.forEach((l, k) => {
    if (!l.chat) return;
    const side = l.chat === "out" ? "out" : "in";
    const m = { side, text: l.chatText || l.text || "", time: l.chatTime, ticks: l.ticks, readAfter: l.readAfter, reveal: l.reveal, line: k };
    if (side === "in") { m.at = l.start - 0.05; m.typing = l.typing ?? 0.9; m.revealEnd = l.end; }
    else { m.typeFrom = l.start; m.typeTo = l.end; m.at = l.end + 0.15; }
    if (l.deleted) m.deletedAt = (side === "in" ? l.end : m.at) + (typeof l.deleted === "number" ? l.deleted : 0.7);   // detik setelah baris selesai
    out.push(m);
  });
  for (const raw of spec.messages || []) {
    const m = { side: raw.side || raw.from || "in", ...raw };
    if (m.side === "me") m.side = "out";
    if (m.side === "them") m.side = "in";
    if (m.at == null) m.at = raw.line != null && lines[raw.line] ? lines[raw.line].start : 0;
    if (m.side === "out" && raw.typingFor) { m.typeTo = m.at; m.typeFrom = m.at - raw.typingFor; m.at += 0.15; }
    if (m.side === "in" && m.typing == null) m.typing = m.at > 0.5 ? 0.7 : 0;
    if (raw.deleted) m.deletedAt = typeof raw.deleted === "number" ? m.at + raw.deleted : m.at + 1.2;
    out.push(m);
  }
  return out.sort((a, b) => a.at - b.at);
}

export async function buildPhone(spec, { W, H, lines = [], prev = null } = {}) {
  const T = THEMES[spec.theme] || THEMES.dark, mode = spec.mode || "full", portrait = H > W;
  const PH = H * (mode === "side" ? 0.76 : portrait ? 0.7 : 0.84) * (spec.scale ?? 1), PW = PH * 0.47, fs = PH * 0.027;
  const cx = mode === "side" ? W / 2 + (spec.x ?? 0.45) * W / 2 : W / 2;
  const top = portrait ? H * 0.08 : (H - PH) / 2 - H * 0.035;

  const msgs = [...(prev ? prev.history() : []), ...collect(spec, lines)];
  const root = el("div", "position:absolute;inset:0;pointer-events:none;display:none");
  const dim = el("div", "position:absolute;inset:0;background:#000;opacity:0"); root.appendChild(dim);
  const phone = el("div", `position:absolute;left:${cx - PW / 2}px;top:${top}px;width:${PW}px;height:${PH}px;border-radius:${PW * 0.13}px;background:#0a0a0c;padding:${PW * 0.028}px;box-sizing:border-box;box-shadow:0 ${PH * 0.03}px ${PH * 0.08}px rgba(0,0,0,.55),inset 0 0 0 ${PW * 0.006}px #3a3a40;will-change:transform`);
  root.appendChild(phone);
  const screen = el("div", `position:relative;width:100%;height:100%;border-radius:${PW * 0.105}px;overflow:hidden;display:flex;flex-direction:column;font-family:Roboto,'Helvetica Neue',Arial,sans-serif;background:${mode === "lock" ? "linear-gradient(160deg,#1d2b4a,#3b2550 55%,#120f1c)" : T.screen}`);
  phone.appendChild(screen);
  screen.appendChild(el("div", `position:absolute;top:${fs * 0.55}px;left:50%;transform:translateX(-50%);width:${PW * 0.28}px;height:${fs * 1.25}px;border-radius:${fs}px;background:#000;z-index:5`));

  // status bar
  const sb = el("div", `display:flex;justify-content:space-between;align-items:center;padding:${fs * 0.55}px ${fs * 1.4}px 0;height:${fs * 1.9}px;font-size:${fs * 0.82}px;font-weight:600;color:${mode === "lock" || spec.theme !== "light" ? "#fff" : "#111"};background:${mode === "lock" ? "transparent" : T.header};flex:none`);
  sb.appendChild(el("span", "", mode === "lock" ? "" : spec.clock || ""));
  const icons = el("span", `display:flex;gap:${fs * 0.35}px;align-items:center`);
  icons.innerHTML = `<svg width="${fs * 1.1}" height="${fs * 0.8}" viewBox="0 0 14 10"><rect x="0" y="7" width="2.4" height="3" rx=".5" fill="currentColor"/><rect x="3.8" y="5" width="2.4" height="5" rx=".5" fill="currentColor"/><rect x="7.6" y="2.6" width="2.4" height="7.4" rx=".5" fill="currentColor"/><rect x="11.4" y="0" width="2.4" height="10" rx=".5" fill="currentColor" opacity=".45"/></svg><span style="display:inline-block;width:${fs * 1.45}px;height:${fs * 0.72}px;border:1.5px solid currentColor;border-radius:3px;position:relative;box-sizing:border-box"><span style="position:absolute;left:1px;top:1px;bottom:1px;width:62%;background:currentColor;border-radius:1px"></span></span>`;
  sb.appendChild(icons); screen.appendChild(sb);

  const rows = [];
  let status = null, input = null, typingRow = null, dots = [];
  const avatarIm = await loadImg(spec.avatar);
  const name = spec.contact || "Kontak";

  if (mode === "lock") {
    screen.appendChild(el("div", `text-align:center;color:#fff;font-size:${fs * 4.4}px;font-weight:300;margin-top:${fs * 2.2}px;letter-spacing:.02em`, spec.clock || "23.47"));
    screen.appendChild(el("div", `text-align:center;color:rgba(255,255,255,.8);font-size:${fs}px;margin-top:${fs * 0.2}px`, spec.date || ""));
    const list = el("div", `display:flex;flex-direction:column;padding:${fs * 1.6}px ${fs * 0.9}px;gap:0`);
    screen.appendChild(list);
    msgs.forEach((m, i) => {
      const row = el("div", "overflow:hidden;height:0;flex:none;align-items:flex-start;flex-direction:column"), card = el("div", `margin-bottom:${fs * 0.6}px;background:rgba(255,255,255,.17);border-radius:${fs * 1.1}px;padding:${fs * 0.8}px ${fs * 0.95}px;color:#fff;transform-origin:50% 0`);
      const hd = el("div", `display:flex;align-items:center;gap:${fs * 0.5}px;font-size:${fs * 0.72}px;opacity:.85;margin-bottom:${fs * 0.3}px`);
      hd.innerHTML = `<span style="width:${fs * 1.1}px;height:${fs * 1.1}px;border-radius:${fs * 0.3}px;background:#2f6fdc;display:inline-flex;align-items:center;justify-content:center"><svg width="${fs * 0.7}" height="${fs * 0.7}" viewBox="0 0 10 10"><path d="M1 2.2h8v5H4.2L2 9V7.2H1z" fill="#fff"/></svg></span>`;
      hd.appendChild(el("span", "flex:1;font-weight:700;letter-spacing:.06em", "PESAN")); hd.appendChild(el("span", "", m.time || "sekarang"));
      card.appendChild(hd);
      card.appendChild(el("div", `font-weight:700;font-size:${fs * 0.95}px`, m.from && m.from !== "in" ? m.from : name));
      const body = el("div", `font-size:${fs * 0.92}px;line-height:1.3;opacity:.95;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden`, m.text);
      card.appendChild(body); row.appendChild(card); row.style.order = String(-i); list.appendChild(row);
      rows.push({ m, row, inner: card, body, lock: true });
    });
  } else {
    // header kontak
    const hdr = el("div", `display:flex;align-items:center;gap:${fs * 0.6}px;padding:${fs * 0.5}px ${fs * 0.8}px ${fs * 0.7}px;background:${T.header};color:${T.head};flex:none;box-shadow:0 1px 0 rgba(0,0,0,.25)`);
    hdr.appendChild(el("span", `font-size:${fs * 1.7}px;line-height:1;opacity:.8;margin-top:-${fs * 0.2}px`, "‹"));
    const av = el("div", `width:${fs * 2.3}px;height:${fs * 2.3}px;border-radius:50%;overflow:hidden;flex:none;background:#5b7a99;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:${fs}px`);
    if (avatarIm) { avatarIm.style.cssText = "width:100%;height:100%;object-fit:cover"; av.appendChild(avatarIm); } else av.textContent = name.charAt(0).toUpperCase();
    hdr.appendChild(av);
    const nm = el("div", "flex:1;min-width:0");
    nm.appendChild(el("div", `font-weight:700;font-size:${fs * 1.02}px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis`, name));
    status = el("div", `font-size:${fs * 0.72}px;color:${T.sub};height:${fs}px`); nm.appendChild(status);
    hdr.appendChild(nm);
    hdr.appendChild(el("span", `font-size:${fs * 1.2}px;opacity:.75;letter-spacing:.1em`, "⋮"));
    screen.appendChild(hdr);

    // area chat: rata bawah, riwayat lama otomatis terdorong ke atas
    const area = el("div", `flex:1;min-height:0;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;padding:${fs * 0.6}px ${fs * 0.7}px;background-color:${T.screen};background-image:radial-gradient(${T.pattern} 1.2px,transparent 1.3px);background-size:${fs * 1.6}px ${fs * 1.6}px`);
    screen.appendChild(area);
    if (spec.date !== false) area.appendChild(el("div", `align-self:center;flex:none;background:${T.chip};color:${T.sub};font-size:${fs * 0.7}px;padding:${fs * 0.25}px ${fs * 0.7}px;border-radius:${fs * 0.5}px;margin-bottom:${fs * 0.5}px`, spec.date || "Hari ini"));
    for (const m of msgs) {
      const out = m.side === "out";
      const row = el("div", `display:flex;align-items:flex-start;justify-content:${out ? "flex-end" : "flex-start"};overflow:hidden;height:0;flex:none`);
      const b = el("div", `max-width:78%;margin:${fs * 0.18}px 0;padding:${fs * 0.42}px ${fs * 0.6}px ${fs * 0.3}px;border-radius:${fs * 0.75}px;border-${out ? "top-right" : "top-left"}-radius:${fs * 0.15}px;background:${out ? T.outBg : T.inBg};color:${out ? T.outFg : T.inFg};font-size:${fs * 0.95}px;line-height:1.32;box-shadow:0 1px 1px rgba(0,0,0,.18);transform-origin:${out ? "100%" : "0"} 100%;box-sizing:border-box`);
      const body = el("span", "white-space:pre-wrap;word-wrap:break-word");
      const meta = el("span", `float:right;margin:${fs * 0.35}px 0 0 ${fs * 0.6}px;font-size:${fs * 0.62}px;color:${out ? T.metaOut : T.meta};display:inline-flex;align-items:center;gap:${fs * 0.2}px;white-space:nowrap`);
      const tm = el("span", "", m.time || spec.clock || ""), tk = el("span", "display:inline-flex");
      meta.appendChild(tm); if (out) meta.appendChild(tk);
      b.appendChild(body); b.appendChild(meta); row.appendChild(b); area.appendChild(row);
      rows.push({ m, row, inner: b, body, tk, meta, state: "" });
    }
    typingRow = el("div", "display:none;flex:none");
    const tb = el("div", `margin:${fs * 0.18}px 0;padding:${fs * 0.55}px ${fs * 0.75}px;border-radius:${fs * 0.75}px;border-top-left-radius:${fs * 0.15}px;background:${T.inBg};display:inline-flex;gap:${fs * 0.3}px`);
    for (let i = 0; i < 3; i++) { const d = el("span", `width:${fs * 0.5}px;height:${fs * 0.5}px;border-radius:50%;background:${T.sub};display:inline-block`); tb.appendChild(d); dots.push(d); }
    typingRow.appendChild(tb); area.appendChild(typingRow);

    // kolom ketik
    const bar = el("div", `display:flex;align-items:center;gap:${fs * 0.5}px;padding:${fs * 0.5}px ${fs * 0.6}px ${fs * 1.1}px;background:${T.screen};flex:none`);
    const field = el("div", `flex:1;min-height:${fs * 2.1}px;border-radius:${fs * 1.1}px;background:${T.field};color:${T.fieldFg};font-size:${fs * 0.92}px;padding:${fs * 0.45}px ${fs * 0.9}px;box-sizing:border-box;display:flex;align-items:center;overflow:hidden`);
    input = el("span", "white-space:pre-wrap;word-break:break-word;line-height:1.3"); field.appendChild(input);
    bar.appendChild(field);
    const send = el("div", `width:${fs * 2.1}px;height:${fs * 2.1}px;border-radius:50%;background:${T.send};display:flex;align-items:center;justify-content:center;flex:none`);
    send.innerHTML = `<svg width="${fs}" height="${fs}" viewBox="0 0 10 10"><path d="M1 1l8 4-8 4 1.4-4z" fill="#fff"/></svg>`;
    bar.appendChild(send); screen.appendChild(bar);
    input._ph = T.ph; input._fg = T.fieldFg;
  }

  const tickState = (m, local) => {
    if (m.side !== "out") return null;
    let s = m.ticks ?? 1;
    if (m.readAfter != null && local >= m.at + m.readAfter) s = "read";
    return s;
  };

  return {
    el: root, mode,
    history() {   // riwayat akhir, untuk "continue" di scene berikutnya
      return msgs.map((m) => ({ side: m.side, text: m.text, time: m.time || spec.clock, ticks: m.readAfter != null ? "read" : m.ticks, at: -1, static: true, deletedAt: m.deletedAt != null ? -1 : undefined }));
    },
    frame(local) {
      const a = spec.at ?? 0;
      if (local < a) { root.style.display = "none"; return { show: 0 }; }
      root.style.display = "block";
      const pin = clamp((local - a) / 0.5), pout = spec.until != null ? clamp((local - spec.until) / 0.4) : 0;
      const show = ease(pin) * (1 - pout);
      // getar saat pesan masuk
      let buzz = 0;
      for (const m of msgs) if (m.side === "in" && !m.static && local >= m.at && local < m.at + 0.35) buzz = Math.sin((local - m.at) * 95) * PW * 0.012 * (1 - (local - m.at) / 0.35);
      const bob = Math.sin(local * 1.3) * PH * 0.004;
      const tilt = mode === "side" ? -3 + Math.sin(local * 0.9) * 0.6 : Math.sin(local * 0.7) * 0.3;
      phone.style.transform = `translate(${buzz}px, ${(1 - easeBack(pin)) * H * 0.9 + pout * H * 0.9 + bob}px) rotate(${tilt}deg)`;
      dim.style.opacity = String((spec.dim ?? (mode === "side" ? 0.12 : 0.45)) * show);

      let typing = false;
      for (const r of rows) {
        const m = r.m;
        if (!m.static && m.side === "in" && m.typing && local >= m.at - m.typing && local < m.at) typing = true;
        if (!m.static && local < m.at) { r.row.style.display = "none"; continue; }
        r.row.style.display = "flex";
        const del = m.deletedAt != null && local >= m.deletedAt;
        let txt = m.text;
        if (!del && m.reveal === "type" && !m.static && m.revealEnd > m.at) txt = m.text.slice(0, Math.ceil(m.text.length * clamp((local - m.at) / (m.revealEnd - m.at - 0.1))));
        const st = (del ? "D" : "T") + txt.length + "|" + tickState(m, local);
        if (st !== r.state) {
          r.state = st;
          if (del) { r.body.textContent = "⊘  " + DELETED; r.body.style.fontStyle = "italic"; r.body.style.opacity = ".6"; if (r.tk) r.tk.innerHTML = ""; }
          else { r.body.textContent = txt; r.body.style.fontStyle = ""; r.body.style.opacity = "1"; }
          if (r.tk && !del) { const s = tickState(m, local); r.tk.innerHTML = ticksSvg(s === 1 ? 1 : 2, s === "read" ? THEMES[spec.theme || "dark"].read : THEMES[spec.theme || "dark"].tick, fs * 0.7); }
        }
        const p = m.static ? 1 : clamp((local - m.at) / 0.28), e = ease(p);
        r.row.style.height = r.inner.offsetHeight * e + "px";
        r.inner.style.opacity = String(e);
        r.inner.style.transform = r.lock ? `translateY(${(1 - e) * -40}%)` : `scale(${0.82 + 0.18 * e})`;
      }
      if (typingRow) {
        typingRow.style.display = typing ? "flex" : "none";
        dots.forEach((d, i) => d.style.transform = `translateY(${-Math.max(0, Math.sin(local * 9 - i * 0.9)) * fs * 0.3}px)`);
      }
      if (status) status.textContent = typing ? "mengetik…" : spec.status ?? "online";
      if (input) {
        const m = msgs.find((x) => x.side === "out" && !x.static && x.typeFrom != null && local >= x.typeFrom && local < x.at);
        if (m) {
          const n = Math.ceil(m.text.length * clamp((local - m.typeFrom) / Math.max(0.3, m.typeTo - m.typeFrom - 0.15)));
          input.textContent = m.text.slice(0, n) + (Math.floor(local * 2.2) % 2 ? "▏" : " ");
          input.style.color = input._fg;
        } else { input.textContent = "Ketik pesan"; input.style.color = input._ph; }
      }
      return { show: mode === "side" ? 0 : show };
    },
  };
}
