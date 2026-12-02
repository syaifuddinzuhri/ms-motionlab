// MS MotionLab: impor gambar hasil Gemini (setengah otomatis, tanpa API)
//
//   node render.mjs impor <proyek> <folder-download> [--tokoh <id> | --latar | --mulai <id-prompt>] [--ya] [--lubang]
//
// Alur: user generate di aplikasi Gemini mengikuti prompts-gambar.md lalu download ke satu folder (nama file bebas).
// Perintah ini mencocokkan file → baris prompt, lalu memproses:
//   pose   hapus latar putih (flood-fill dari tepi), buang watermark/bintik, kanvas sama dengan pose-diam
//   diam   + deteksi kepala → cast.face (titik tempel wajah), wajah-acuan.png & wajah-netral-tutup.png otomatis
//   wajah  hapus latar, ukuran = wajah-acuan, bagian bawah leher dibuang (supaya tidak menimpa badan pose lain)
//   latar  dipotong pas 1920×1080 (atau 1080×1920 untuk format portrait), JPG
// Pencocokan: nama file yang memuat id prompt (bima-3, bima-W5, L2) langsung dipakai; sisanya urut waktu download
// mengisi baris yang masih kosong dalam cakupan (--tokoh / --latar / --mulai). Tanpa --ya hanya menampilkan rencana.

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { writePromptPack } from "./assets.mjs";

const IMG = /\.(png|jpe?g|webp|heic)$/i;
let FF = "ffmpeg";

// ---------- I/O gambar lewat ffmpeg (RGBA mentah) ----------
function dims(file) {
  const r = spawnSync(FF, ["-hide_banner", "-i", file], { encoding: "utf8" });
  const m = /Video:.*?(\d{2,5})x(\d{2,5})/.exec(r.stderr || "");
  if (!m) throw new Error(`tidak bisa membaca gambar ${file}`);
  return [+m[1], +m[2]];
}
function readRGBA(file, vf) {
  let [w, h] = dims(file);
  const args = ["-hide_banner", "-loglevel", "error", "-i", file];
  if (vf) { args.push("-vf", vf.f); [w, h] = vf.wh; }
  args.push("-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgba", "-");
  const r = spawnSync(FF, args, { maxBuffer: 1 << 30 });
  if (r.status !== 0) throw new Error(String(r.stderr));
  return { w, h, d: new Uint8ClampedArray(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length) };
}
function writeImg(file, img, extra = []) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const r = spawnSync(FF, ["-hide_banner", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${img.w}x${img.h}`, "-i", "-", ...extra, "-frames:v", "1", file], { input: Buffer.from(img.d.buffer, img.d.byteOffset, img.d.length), maxBuffer: 1 << 30 });
  if (r.status !== 0) throw new Error(String(r.stderr));
}
function resize(img, w, h) {
  const r = spawnSync(FF, ["-hide_banner", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${img.w}x${img.h}`, "-i", "-", "-vf", `scale=${w}:${h}:flags=lanczos`, "-f", "rawvideo", "-pix_fmt", "rgba", "-"], { input: Buffer.from(img.d.buffer, img.d.byteOffset, img.d.length), maxBuffer: 1 << 30 });
  if (r.status !== 0) throw new Error(String(r.stderr));
  return { w, h, d: new Uint8ClampedArray(r.stdout.buffer, r.stdout.byteOffset, r.stdout.length) };
}

// ---------- hapus latar ----------
// flood-fill dari tepi gambar melewati piksel yang mirip warna latar; alpha halus di pinggir
export function removeBg(img, { holes = false } = {}) {
  const { w, h, d } = img, N = w * h;
  // warna latar = median piksel tepi
  const edge = [];
  for (let x = 0; x < w; x += 3) edge.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y += 3) edge.push(y * w, y * w + w - 1);
  // sudah transparan (latar dihapus sendiri)? pakai alpha yang ada, cukup buang watermark & bintik
  const clear = edge.filter((i) => d[i * 4 + 3] < 10).length / edge.length > 0.9;
  const med = [0, 1, 2].map((c) => { const v = edge.map((i) => d[i * 4 + c]).sort((a, b) => a - b); return v[v.length >> 1]; });
  const dist = (i) => Math.hypot(d[i * 4] - med[0], d[i * 4 + 1] - med[1], d[i * 4 + 2] - med[2]);
  // latar berwarna jenuh (hijau chroma key) → kunci global: celah tertutup (sela lengan) ikut hilang, baju putih aman
  const chroma = Math.max(...med) - Math.min(...med) > 110, key = med.indexOf(Math.max(...med));
  const HARD = chroma ? 70 : 26, SOFT = chroma ? 150 : 72;
  const a = new Float32Array(N).fill(1), seen = new Uint8Array(N), q = new Int32Array(N);
  let qh = 0, qt = 0;
  if (clear) for (let i = 0; i < N; i++) { a[i] = d[i * 4 + 3] / 255; seen[i] = 1; }
  const push = (i) => { if (!seen[i] && dist(i) < SOFT) { seen[i] = 1; q[qt++] = i; } };
  if (!clear) for (const i of edge) push(i);
  if (!clear) { for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); } for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); } }
  while (qh < qt) {
    const i = q[qh++], dd = dist(i);
    a[i] = dd <= HARD ? 0 : (dd - HARD) / (SOFT - HARD);
    if (dd > HARD + 14) continue;   // pinggiran: jangan merembes lebih dalam
    const x = i % w;
    if (x > 0) push(i - 1); if (x < w - 1) push(i + 1); if (i >= w) push(i - w); if (i < N - w) push(i + w);
  }
  // opsional: lubang tertutup berwarna latar (sela lengan-badan). Hati-hati dengan baju putih polos.
  if (chroma && !clear) for (let i = 0; i < N; i++) { if (seen[i]) continue; const dd = dist(i); if (dd < SOFT) a[i] = dd <= HARD ? 0 : (dd - HARD) / (SOFT - HARD); }
  else if (holes) for (let i = 0; i < N; i++) if (!seen[i] && dist(i) < 10) a[i] = 0;
  // simpan hanya potongan besar (buang watermark & bintik)
  const lab = new Int32Array(N).fill(-1), sizes = [];
  for (let s = 0; s < N; s++) {
    if (a[s] < 0.5 || lab[s] >= 0) continue;
    const id = sizes.length; let n = 0; qh = qt = 0; q[qt++] = s; lab[s] = id;
    while (qh < qt) {
      const i = q[qh++]; n++; const x = i % w;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < N && lab[j] < 0 && a[j] >= 0.5) { lab[j] = id; q[qt++] = j; }
    }
    sizes.push(n);
  }
  const big = Math.max(0, ...sizes);
  const out = new Uint8ClampedArray(d);
  for (let i = 0; i < N; i++) {
    let al = a[i];
    if (al >= 0.5 && sizes[lab[i]] < big * 0.03) al = 0;
    if (al < 0.5 && al > 0) {   // piksel pinggir: buang sisa warna latar
      let near = false; const x = i % w;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < N && lab[j] >= 0 && sizes[lab[j]] >= big * 0.03) near = true;
      if (!near) al = 0;
    }
    if (!clear && al > 0 && al < 1) for (let c = 0; c < 3; c++) out[i * 4 + c] = Math.max(0, Math.min(255, (d[i * 4 + c] - med[c] * (1 - al)) / al));
    if (chroma && !clear && al > 0) {   // buang semburat hijau di pinggiran
      const o = [0, 1, 2].filter((c) => c !== key), lim = Math.max(out[i * 4 + o[0]], out[i * 4 + o[1]]);
      if (out[i * 4 + key] > lim) out[i * 4 + key] = lim + (out[i * 4 + key] - lim) * (al >= 1 ? 0.35 : 0);
    }
    out[i * 4 + 3] = Math.round(al * 255);
  }
  return { w, h, d: out };
}

function bbox(img) {
  const { w, h, d } = img; let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) throw new Error("gambar kosong setelah latar dihapus (latar bukan warna polos?)");
  return { x0, y0, x1, y1 };
}
function crop(img, box) {   // box boleh keluar batas → transparan
  const out = { w: box.w, h: box.h, d: new Uint8ClampedArray(box.w * box.h * 4) };
  for (let y = 0; y < box.h; y++) {
    const sy = y + box.y; if (sy < 0 || sy >= img.h) continue;
    for (let x = 0; x < box.w; x++) {
      const sx = x + box.x; if (sx < 0 || sx >= img.w) continue;
      const si = (sy * img.w + sx) * 4, di = (y * box.w + x) * 4;
      out.d[di] = img.d[si]; out.d[di + 1] = img.d[si + 1]; out.d[di + 2] = img.d[si + 2]; out.d[di + 3] = img.d[si + 3];
    }
  }
  return out;
}

// ---------- deteksi kepala di pose-diam → titik tempel wajah ----------
export function detectHead(img) {
  const { w, h, d } = img, b = bbox(img), figH = b.y1 - b.y0 + 1;
  const ext = (y) => { let a = -1, z = -1; for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 100) { if (a < 0) a = x; z = x; } return a < 0 ? [0, -1, -1] : [z - a + 1, a, z]; };
  let wide = b.y0, wMax = 0;
  for (let y = b.y0; y < b.y0 + figH * 0.17; y++) { const [e] = ext(y); if (e > wMax) { wMax = e; wide = y; } }
  let neck = wide, nMin = 1e9;
  for (let y = wide; y < b.y0 + figH * 0.3; y++) { const [e] = ext(y); if (e > 0 && e < nMin) { nMin = e; neck = y; } }
  if (neck - b.y0 < figH * 0.06) neck = Math.round(b.y0 + figH * 0.15);   // gagal deteksi → proporsi rata-rata
  let sx = 0, n = 0;
  for (let y = b.y0; y <= neck; y++) { const [e, a, z] = ext(y); if (e > 0) { sx += (a + z) / 2; n++; } }
  const cx = n ? sx / n : (b.x0 + b.x1) / 2, headH = neck - b.y0, side = Math.max(wMax, headH) * 1.12;
  const cy = b.y0 + headH / 2 + side * 0.04;
  return { x: +(cx / w).toFixed(4), y: +(cy / h).toFixed(4), w: +(side / w).toFixed(4), cut: +(((neck + headH * 0.04) - (cy - side / 2)) / side).toFixed(4) };
}

function cutBelow(img, frac) {   // transparan di bawah garis leher (dengan feather)
  if (!frac || frac >= 1) return img;
  const f = Math.max(2, Math.round(img.h * 0.03)), y0 = Math.round(img.h * frac);
  for (let y = y0 - f; y < img.h; y++) {
    if (y < 0) continue;
    const k = y >= y0 ? 0 : (y0 - y) / f;
    for (let x = 0; x < img.w; x++) { const i = (y * img.w + x) * 4 + 3; img.d[i] = Math.round(img.d[i] * k); }
  }
  return img;
}

export function makeFaceRef(projectDir, folder, face) {
  const pose = readRGBA(path.join(projectDir, folder, "pose-diam.png"));
  const side = Math.round(face.w * pose.w);
  const box = { x: Math.round(face.x * pose.w - side / 2), y: Math.round(face.y * pose.h - side / 2), w: side, h: side };
  const ref = cutBelow(crop(pose, box), face.cut);
  writeImg(path.join(projectDir, folder, "wajah-acuan.png"), ref);
  const neutral = path.join(projectDir, folder, "wajah-netral-tutup.png");
  if (!fs.existsSync(neutral)) fs.copyFileSync(path.join(projectDir, folder, "wajah-acuan.png"), neutral);
}

// ---------- daftar baris prompt dari prompts-gambar.md ----------
function packRows(projectDir, cfg) {
  const pack = path.join(projectDir, "prompts-gambar.md");
  writePromptPack(projectDir, cfg, pack);   // selalu segarkan centang dulu
  const rows = [];
  for (const ln of fs.readFileSync(pack, "utf8").split("\n")) {
    const m = /^\| ([A-Za-z0-9_-]+) \| (.*) \| `([^`]+)` \| (✅|⬜) \|$/.exec(ln);
    if (!m) continue;
    const file = m[3], kind = /\/pose-[^/]+\.png$/.test(file) ? "pose" : /\/wajah-[^/]+\.png$/.test(file) ? "wajah" : "latar";
    const who = kind === "latar" ? null : m[1].replace(/-(W?\d+)$/, "");
    rows.push({ id: m[1], file, kind, who, done: m[4] === "✅", auto: /tanpa Gemini/.test(m[2]) });
  }
  return rows;
}

function updateCastFace(projectDir, who, face) {
  for (const f of [path.join(projectDir, "video.json"), path.join(projectDir, "..", "cast.json")]) {
    if (!fs.existsSync(f)) continue;
    const j = JSON.parse(fs.readFileSync(f, "utf8")), cast = f.endsWith("video.json") ? j.cast : j;
    if (!cast || !cast[who]) continue;
    cast[who].face = face;
    fs.writeFileSync(f, JSON.stringify(j, null, 1));
  }
}

// ---------- perintah impor ----------
export function importImages(projectDir, cfg, srcDir, opts, ffmpegPath) {
  FF = ffmpegPath || FF;
  if (!fs.existsSync(srcDir)) throw new Error(`folder ${srcDir} tidak ada`);
  const rows = packRows(projectDir, cfg);
  const byId = new Map(rows.map((r) => [r.id.toLowerCase(), r]));
  const files = fs.readdirSync(srcDir).filter((f) => IMG.test(f) && !f.startsWith("."))
    .map((f) => ({ name: f, full: path.join(srcDir, f), t: fs.statSync(path.join(srcDir, f)).mtimeMs })).sort((a, b) => a.t - b.t);
  if (!files.length) { console.log(`Tidak ada gambar di ${srcDir}`); return { plan: [] }; }

  // cakupan untuk file tanpa id di namanya
  let queue = rows.filter((r) => !r.done && !r.auto);
  if (opts.tokoh) queue = queue.filter((r) => r.who === opts.tokoh).sort((a, b) => (a.kind === b.kind ? 0 : a.kind === "pose" ? -1 : 1));
  else if (opts.latar) queue = queue.filter((r) => r.kind === "latar");
  else if (opts.mulai) { const k = rows.findIndex((r) => r.id.toLowerCase() === String(opts.mulai).toLowerCase()); if (k < 0) throw new Error(`id prompt ${opts.mulai} tidak ada`); queue = rows.slice(k).filter((r) => !r.done && !r.auto); }

  const plan = [], used = new Set();
  for (const f of files) {   // 1) nama file memuat id
    const base = f.name.replace(/\.[^.]+$/, "").toLowerCase();
    const hit = [...byId.keys()].filter((k) => new RegExp(`(^|[^a-z0-9])${k.replace(/-/g, "[-_ ]")}($|[^a-z0-9])`).test(base)).sort((a, b) => b.length - a.length)[0];
    if (hit) { plan.push({ f, r: byId.get(hit) }); used.add(byId.get(hit).id); f.named = true; }
  }
  const scoped = opts.tokoh || opts.latar || opts.mulai;
  let qi = 0;
  for (const f of files) {   // 2) sisanya urut waktu download
    if (f.named) continue;
    if (!scoped) { plan.push({ f, r: null, why: "nama tanpa id, pakai --tokoh/--latar/--mulai" }); continue; }
    while (qi < queue.length && used.has(queue[qi].id)) qi++;
    const r = queue[qi++];
    plan.push({ f, r: r || null, why: r ? "" : "tidak ada baris kosong tersisa di cakupan ini" });
    if (r) used.add(r.id);
  }
  // pose-diam diproses dulu (pose lain & wajah bergantung padanya)
  const rank = (p) => !p.r ? 9 : p.r.kind === "pose" && /pose-diam\.png$/.test(p.r.file) ? 0 : p.r.kind === "pose" ? 1 : p.r.kind === "wajah" ? 2 : 3;
  plan.sort((a, b) => rank(a) - rank(b));

  console.log(`\nRencana impor (${files.length} file dari ${srcDir}):`);
  for (const p of plan) console.log(`  ${p.f.name.padEnd(42)} → ${p.r ? `${p.r.id.padEnd(9)} ${p.r.file}${p.r.done ? "  (menimpa yang sudah ada)" : ""}` : `(dilewati: ${p.why})`}`);
  if (!opts.ya) { console.log(`\nBelum ada yang diubah. Jalankan lagi dengan --ya untuk memproses.\n`); return { plan }; }

  const doneDir = path.join(srcDir, "_terpakai"); fs.mkdirSync(doneDir, { recursive: true });
  const portrait = /9:16|portrait|shorts|reels|tiktok/i.test(cfg.format || "") || (cfg.height || 0) > (cfg.width || 0);
  const results = [];
  for (const p of plan) {
    if (!p.r) continue;
    const r = p.r, dst = path.join(projectDir, r.file), folder = path.dirname(r.file), metaF = path.join(projectDir, folder, ".impor.json");
    try {
      if (r.kind === "latar") {
        const [W, H] = portrait ? [1080, 1920] : [1920, 1080];
        const q = spawnSync(FF, ["-hide_banner", "-loglevel", "error", "-y", "-i", p.f.full, "-vf", `scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos,crop=${W}:${H}`, "-q:v", "2", "-frames:v", "1", dst], { encoding: "utf8" });
        if (q.status !== 0) throw new Error(q.stderr);
        results.push(`${r.id}: latar ${W}×${H}`);
      } else if (r.kind === "pose") {
        const isDiam = /pose-diam\.png$/.test(r.file);
        let meta = fs.existsSync(metaF) ? JSON.parse(fs.readFileSync(metaF, "utf8")) : null;
        if (!isDiam && !meta) throw new Error(`pose-diam ${r.who} belum diimpor (pose lain mengikuti kanvasnya)`);
        let img;
        if (isDiam) img = readRGBA(p.f.full);
        else {   // samakan ukuran sumber dengan pose-diam (muat penuh, rata bawah, sisa latar putih)
          const [sw, sh] = meta.src;
          img = readRGBA(p.f.full, { f: `scale=${sw}:${sh}:force_original_aspect_ratio=decrease,pad=${sw}:${sh}:(ow-iw)/2:oh-ih:color=white,format=rgba`, wh: [sw, sh] });
        }
        img = removeBg(img, { holes: !!opts.lubang });
        if (isDiam) {
          const b = bbox(img), bw = b.x1 - b.x0 + 1, bh = b.y1 - b.y0 + 1;
          // lebar penuh gambar sumber (lengan pose lain tidak terpotong), tinggi dipangkas: sedikit ruang di atas, pas di kaki
          const box = { x: Math.min(0, Math.round(b.x0 - bh * 0.25)), y: Math.round(b.y0 - bh * 0.04), w: 0, h: Math.round(bh * 1.05) };
          box.w = Math.max(img.w, Math.round(b.x1 + bh * 0.25)) - box.x;
          meta = { src: [img.w, img.h], box };
        }
        const out = crop(img, meta.box);
        writeImg(dst, out);
        if (isDiam) {
          meta.face = detectHead(out);
          fs.writeFileSync(metaF, JSON.stringify(meta));
          updateCastFace(projectDir, r.who, meta.face);
          (cfg.cast[r.who] = cfg.cast[r.who] || {}).face = meta.face;
          makeFaceRef(projectDir, folder, meta.face);
          results.push(`${r.id}: pose-diam ${out.w}×${out.h}, kepala terdeteksi (x ${meta.face.x}, y ${meta.face.y}, lebar ${meta.face.w}) → wajah-acuan.png + wajah-netral-tutup.png`);
        } else results.push(`${r.id}: ${path.basename(r.file)}`);
      } else {   // wajah
        const ref = path.join(projectDir, folder, "wajah-acuan.png");
        if (!fs.existsSync(ref)) throw new Error(`wajah-acuan ${r.who} belum ada (impor pose-diam dulu)`);
        const [rw, rh] = dims(ref), meta = fs.existsSync(metaF) ? JSON.parse(fs.readFileSync(metaF, "utf8")) : {};
        // selaraskan dengan wajah-acuan: lebar kepala & puncak rambut sama (Gemini kadang menggeser/mengubah skala)
        const img0 = removeBg(readRGBA(p.f.full), { holes: !!opts.lubang }), refImg = readRGBA(ref);
        const fb = bbox(img0), rb = bbox(refImg), s = (rb.x1 - rb.x0 + 1) / (fb.x1 - fb.x0 + 1);
        const big = resize(img0, Math.max(1, Math.round(img0.w * s)), Math.max(1, Math.round(img0.h * s)));
        let img = crop(big, { x: Math.round(fb.x0 * s - rb.x0), y: Math.round(fb.y0 * s - rb.y0), w: rw, h: rh });
        img = cutBelow(img, meta.face && meta.face.cut);
        writeImg(dst, img);
        results.push(`${r.id}: ${path.basename(r.file)}`);
      }
      fs.renameSync(p.f.full, path.join(doneDir, `${r.id}__${p.f.name}`));
    } catch (e) { results.push(`${r.id}: GAGAL — ${e.message.split("\n")[0]}`); }
  }
  const pack = writePromptPack(projectDir, cfg, path.join(projectDir, "prompts-gambar.md"));
  console.log("\nHasil:"); results.forEach((x) => console.log("  " + x));
  console.log(`\nProgres: ${pack.done}/${pack.total} file. File sumber dipindah ke ${doneDir}\n`);
  return { plan, results };
}
