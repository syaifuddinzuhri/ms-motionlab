// MS MotionLab: alat aset (dipanggil dari render.mjs)
//
//   node render.mjs <proyek> --check-assets      daftar gambar/audio yang dipakai video.json tapi belum ada
//   node render.mjs <proyek> --prompt-pack       tulis prompts-gambar.md: prompt Gemini berurutan → nama file
//   node render.mjs crop-wajah <proyek> <tokoh>  potong kepala dari pose-diam.png → wajah-acuan.png (bahan edit wajah)
//
// Konvensi tokoh puppet (template cartoon-story): folder cast[id].folder (default tokoh/<id>)
//   pose-<aksi>.png, wajah-<ekspresi>-tutup|buka|kedip.png

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const MEDIA = /\.(png|jpe?g|webp|gif|svg|mp3|wav|m4a|ogg|aac|mp4|webm|mov|glb|gltf|ttf|otf|woff2?)$/i;
const STATES = ["tutup", "buka", "kedip"];

const POSE_EN = {
  diam: "standing straight, arms relaxed at the sides",
  nunjuk: "pointing to the right with one arm extended",
  pinggang: "both hands on hips, confident stance",
  kaget: "startled, leaning back slightly with both hands raised near the chest",
  melambai: "waving with one hand raised",
  takut: "hunched, both hands clutched near the chest, scared",
  lari: "running pose, mid-stride",
  duduk: "sitting on the floor with legs crossed",
  sedekap: "arms crossed over the chest",
  pegangkepala: "both hands on the head",
  jongkok: "squatting down",
  mikir: "one hand on the chin, thinking",
  hp: "holding a smartphone with both hands at chest height, looking down at the screen",
  telepon: "holding a smartphone to the ear with one hand, on a phone call",
  nulis: "holding a small notebook in one hand and writing in it with a pen",
  kruk: "standing with a crutch under one arm, one leg in a white cast",
};
const EXPR_EN = {
  netral: "a calm neutral expression",
  senang: "a big happy smile",
  sedih: "a sad expression, eyebrows tilted up, slightly teary eyes",
  marah: "an angry expression, furrowed eyebrows, frowning",
  takut: "a scared expression, wide eyes, small sweat drops on the forehead",
  jahil: "a mischievous smirk, one eyebrow raised",
  kaget: "a shocked expression, very wide eyes, raised eyebrows",
  malas: "a bored, half-lidded expression",
  nangis: "crying, tears streaming down the cheeks",
  teriak: "screaming in fear",
  bingung: "a confused expression, one eyebrow raised",
  malu: "an embarrassed expression with blushing cheeks",
};
const GRADE_EN = {
  netral: "soft daylight", hangat: "warm late-afternoon sunlight", ceria: "bright cheerful daylight",
  sore: "golden dusk light, orange sky", malam: "at night, dim warm lamp light", horor: "at night, dark, thick fog, eerie and quiet",
  flashback: "soft hazy light", sedih: "overcast, muted colors",
};
const GREEN = "solid flat chroma-key green background (#00FF00), no gradient, no shadow";
const DEFAULT_STYLE = "Semi-realistic anime illustration, clean bold line art, soft painted shading, vibrant but natural colors";

const ids = (list) => (list || []).map((c) => (typeof c === "string" ? c : c && c.id)).filter(Boolean);

function isPuppetScene(projectDir, cfg) {
  if (Object.values(cfg.cast || {}).some((c) => c && c.folder)) return true;
  const f = path.join(projectDir, cfg.scene || "scene.html");
  try { const s = fs.readFileSync(f, "utf8"); return s.includes("pose-") && s.includes("wajah-"); } catch { return false; }
}

// Kumpulkan semua aset yang dibutuhkan video.json
export function collectAssets(projectDir, cfg) {
  const out = new Map();
  const add = (file, info) => { const k = path.normalize(file); if (!out.has(k)) out.set(k, { file: k, ...info, scenes: new Set() }); return out.get(k); };

  // 1) referensi file langsung di mana pun dalam video.json (bg, audio, musik, sfx, gambar)
  const walk = (v, where, key) => {
    if (typeof v === "string") {
      if (key === "output" || /^(https?:|data:)/.test(v) || !MEDIA.test(v)) return;
      const kind = /^(bg|latar|background)$/i.test(key) ? "latar" : /\.(mp3|wav|m4a|ogg|aac)$/i.test(v) ? "audio" : "file";
      add(v, { kind, required: true }).scenes.add(where);
    } else if (Array.isArray(v)) v.forEach((x) => walk(x, where, key));
    else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, where, k);
  };
  const { scenes = [], ...top } = cfg;
  walk(top, "global", "");
  scenes.forEach((sc, i) => walk(sc, sc.id || `s${i + 1}`, ""));

  // 2) tokoh puppet
  const tokoh = {};
  if (isPuppetScene(projectDir, cfg)) {
    const cast = cfg.cast || {};
    scenes.forEach((sc, i) => {
      const d = sc.data || {}, where = sc.id || `s${i + 1}`;
      const who = new Set([...ids(d.characters), ...(sc.lines || []).map((l) => l.who).filter((w) => w && w !== "narator" && cast[w])]);
      for (const id of who) {
        const conf = cast[id] || {}, t = (tokoh[id] = tokoh[id] || { actions: new Map(), exprs: new Map() });
        const ch = (d.characters || []).find((c) => c && typeof c === "object" && c.id === id) || {};
        const acts = ["diam", ch.action || conf.action, ...(sc.lines || []).filter((l) => l.who === id).map((l) => l.action)];
        const exps = ["netral", ch.expr || conf.expr, ...(sc.lines || []).filter((l) => l.who === id).map((l) => l.expr)];
        for (const a of acts) if (a) { const n = (conf.poses || {})[a] || a; (t.actions.get(n) || t.actions.set(n, new Set()).get(n)).add(where); }
        for (const e of exps) if (e) { const n = (conf.expressions || {})[e] || e; (t.exprs.get(n) || t.exprs.set(n, new Set()).get(n)).add(where); }
      }
    });
    for (const [id, t] of Object.entries(tokoh)) {
      const f = (cast[id] || {}).folder || `tokoh/${id}`;
      t.folder = f;
      for (const [a, w] of t.actions) { const x = add(`${f}/pose-${a}.png`, { kind: "pose", who: id, name: a, required: a === "diam", fallback: a === "diam" ? null : "pose-diam" }); w.forEach((s) => x.scenes.add(s)); }
      for (const [e, w] of t.exprs) for (const st of STATES) {
        const x = add(`${f}/wajah-${e}-${st}.png`, { kind: "wajah", who: id, name: e, state: st,
          required: e === "netral" && st === "tutup",
          fallback: st === "tutup" ? (e === "netral" ? null : "wajah-netral-tutup") : `wajah-${e}-tutup (mulut/mata tidak bergerak)` });
        w.forEach((s) => x.scenes.add(s));
      }
    }
  }
  const list = [...out.values()].map((a) => ({ ...a, scenes: [...a.scenes], exists: fs.existsSync(path.join(projectDir, a.file)) }));
  return { list, tokoh };
}

export function checkAssets(projectDir, cfg) {
  const { list } = collectAssets(projectDir, cfg);
  const missReq = list.filter((a) => !a.exists && a.required), missOpt = list.filter((a) => !a.exists && !a.required);
  const ok = list.length - missReq.length - missOpt.length;
  console.log(`\nCek aset: ${projectDir}`);
  console.log(`  ada ${ok}/${list.length}  |  wajib belum ada ${missReq.length}  |  opsional belum ada ${missOpt.length}\n`);
  const row = (a) => `  ${a.file.padEnd(44)} ${(a.kind || "").padEnd(6)} scene: ${a.scenes.join(", ")}${a.fallback ? `  → sementara pakai ${a.fallback}` : ""}`;
  if (missReq.length) { console.log("WAJIB (render akan kosong/rusak tanpa ini):"); missReq.forEach((a) => console.log(row(a))); console.log(""); }
  if (missOpt.length) { console.log("OPSIONAL (ada fallback, tapi tokoh jadi kurang hidup):"); missOpt.forEach((a) => console.log(row(a))); console.log(""); }
  if (!missReq.length && !missOpt.length) console.log("Semua aset lengkap.\n");
  else console.log(`Buat paket prompt Gemini untuk yang kurang: node render.mjs ${(() => { const r = path.relative(process.cwd(), projectDir) || "."; return r.startsWith("../..") ? projectDir : r; })()} --prompt-pack\n`);
  return missReq.length ? 1 : 0;
}

// ---------- paket prompt Gemini ----------
export function writePromptPack(projectDir, cfg, outFile) {
  const { list, tokoh } = collectAssets(projectDir, cfg);
  const has = (f) => list.find((a) => a.file === path.normalize(f))?.exists ?? fs.existsSync(path.join(projectDir, f));
  const box = (f) => (has(f) ? "✅" : "⬜");
  const style = cfg.style || DEFAULT_STYLE;
  const portrait = (cfg.height || 1920) > (cfg.width || 1080) && !/16:9|landscape|youtube/i.test(cfg.format || "");
  const ratio = /9:16|portrait|shorts|reels|tiktok/i.test(cfg.format || "") || portrait ? "9:16 vertical" : "16:9 horizontal";
  const cast = cfg.cast || {};
  const L = [];
  const done = list.filter((a) => a.exists).length;

  L.push(`# Paket Prompt Gambar: ${cfg.title || path.basename(projectDir)}`, "");
  L.push(`Dibuat otomatis oleh \`render.mjs --prompt-pack\`. Jalankan ulang setelah menambah gambar untuk memperbarui centang. Progres: **${done}/${list.length}** file ada.`, "");
  L.push("## Cara pakai (aplikasi Gemini, gratis)", "");
  L.push("1. Kerjakan **per tokoh dalam satu chat**, urut dari atas: `pose-diam` dulu, lalu pose lain di chat yang sama. Gemini paling konsisten kalau mengedit gambar yang baru saja ia buat.");
  L.push("2. **Download** tiap hasil ke satu folder (misalnya `~/Downloads/gemini`). Nama file bebas, tidak perlu hapus latar. Tokoh sengaja dibuat di **latar hijau** (seperti green screen) supaya latarnya bisa dihapus bersih, termasuk sela lengan. Kalau Gemini memberi latar putih, tetap bisa diimpor, tapi sela tertutup bisa tersisa putih.");
  L.push("3. Proses otomatis (hapus latar, buang watermark, samakan kanvas, deteksi kepala, simpan dengan nama yang benar):");
  L.push("   `node <engine>/render.mjs impor <proyek> <folder-download> --tokoh <id>` (latar: `--latar`). Lihat rencananya, lalu ulangi dengan `--ya`.");
  L.push("   File yang urutannya beda: ganti namanya dengan id prompt (`bima-4.png`, `L2.jpg`) supaya langsung cocok.");
  L.push("4. Setelah `pose-diam` diimpor, `wajah-acuan.png` otomatis jadi. Buka **chat baru**, upload file itu, dan kirim prompt wajah satu per satu, lalu download dan impor seperti langkah 3.");
  L.push("5. Kalau wajah/baju berubah dari gambar sebelumnya, ulangi prompt dengan tambahan: *\"Keep the character exactly identical to the previous image.\"*");
  L.push("6. Cek kelengkapan kapan saja: `node <engine>/render.mjs <proyek> --check-assets`.", "");
  L.push("Catatan: Gemini kadang memberi watermark kecil di pojok. Pada tokoh, impor membuangnya otomatis; pada latar biasanya terpotong tepi atau tertutup tokoh. Desain tokoh harus orisinal.", "");
  L.push(`**Gaya visual (sama untuk semua gambar):** ${style}`, "");

  for (const [id, t] of Object.entries(tokoh)) {
    const c = cast[id] || {}, name = c.name || id, f = t.folder;
    const desc = c.desc || c.look || `[ISI DESKRIPSI ${name.toUpperCase()} DALAM BAHASA INGGRIS: umur, jenis kelamin, rambut, baju, alas kaki, ciri khas]`;
    L.push(`---`, "", `## Tokoh: ${name} (\`${f}/\`)`, "");
    L.push(`Deskripsi tetap: *${desc}*`, "");
    L.push("### A. Badan & pose (satu chat)", "");
    L.push("| # | Prompt | Simpan sebagai | Status |", "|---|---|---|---|");
    const acts = [...t.actions.keys()].sort((a, b) => (a === "diam" ? -1 : b === "diam" ? 1 : 0));
    acts.forEach((a, i) => {
      const pose = POSE_EN[a] || `[pose "${a}" dalam bahasa Inggris]`;
      const p = i === 0
        ? `Character design of ${desc}. ${style}. Full body, front view, ${pose}, the whole body visible from head to feet with empty space around it, ${GREEN}, no text. Portrait 2:3 image.`
        : `Same character, same outfit, same proportions, same camera distance and framing, head in the same position and size as the previous image. Change only the pose: ${pose}. Keep the ${GREEN}.`;
      L.push(`| ${id}-${i + 1} | ${p} | \`${f}/pose-${a}.png\` | ${box(`${f}/pose-${a}.png`)} |`);
    });
    L.push("", `Impor otomatis menyamakan kanvas semua pose dengan \`pose-diam\`. Kalau kepala di pose tertentu bergeser, atur \`cast.${id}.faceAt\` di video.json.`, "");
    L.push("### B. Wajah (chat baru, upload `wajah-acuan.png`)", "");
    L.push(`\`${f}/wajah-acuan.png\` dibuat otomatis saat \`pose-diam\` diimpor (kepala dipotong persegi, posisinya pas dengan tempelan engine). Tanpa impor: \`node <engine>/render.mjs crop-wajah ${path.basename(projectDir)} ${id}\`.`, "");
    L.push("| # | Prompt | Simpan sebagai | Status |", "|---|---|---|---|");
    let n = 0;
    const exprs = [...t.exprs.keys()].sort((a, b) => (a === "netral" ? -1 : b === "netral" ? 1 : 0));
    for (const e of exprs) {
      const ex = EXPR_EN[e] || `[ekspresi "${e}" dalam bahasa Inggris]`;
      for (const st of STATES) {
        const file = `${f}/wajah-${e}-${st}.png`;
        let p;
        if (e === "netral" && st === "tutup") p = "*(tanpa Gemini: salin `wajah-acuan.png` lalu ganti nama jadi file ini)*";
        else {
          const mouth = st === "buka" ? "mouth open as if talking mid-word" : "mouth closed";
          const eyes = st === "kedip" ? "eyes fully closed (blinking)" : "eyes open";
          p = `Edit only the face of this character: ${e === "netral" ? "keep the neutral expression" : `change it to ${ex}`}, ${mouth}, ${eyes}. Keep the hair, head shape, head size, position, framing, colors and art style exactly identical. ${GREEN}.`;
        }
        L.push(`| ${id}-W${++n} | ${p} | \`${file}\` | ${box(file)} |`);
      }
    }
    L.push("", "Minimal: `wajah-netral-tutup`, `wajah-netral-buka`, `wajah-netral-kedip`; ekspresi lain menyusul.", "");
  }

  const bgs = list.filter((a) => a.kind === "latar");
  if (bgs.length) {
    L.push("---", "", "## Latar (tanpa tokoh, tidak perlu hapus latar)", "");
    L.push("| # | Prompt | Simpan sebagai | Status |", "|---|---|---|---|");
    bgs.forEach((a, i) => {
      const sc = (cfg.scenes || []).find((s) => (s.id || "") === a.scenes[0]) || {};
      const grade = GRADE_EN[(sc.data || {}).grade || cfg.grade] || "natural light";
      const where = (cfg.backgrounds || {})[a.file] || `[DESKRIPSI LOKASI "${path.basename(a.file, path.extname(a.file))}" DALAM BAHASA INGGRIS, mis. small wooden house porch in an Indonesian village]`;
      L.push(`| L${i + 1} | ${where}, ${grade}. Empty scene, no people, no characters, no text. Eye-level wide shot with an open floor area in the lower middle for characters to stand. ${style}. ${ratio} aspect ratio. | \`${a.file}\` | ${box(a.file)} |`);
    });
    L.push("", "Foto lokasi sendiri juga boleh: `bgStyle: \"ilustrasi\"` membuat foto senada dengan tokoh kartun.", "");
  }

  const other = list.filter((a) => !a.exists && !["pose", "wajah", "latar"].includes(a.kind));
  if (other.length) {
    L.push("---", "", "## File lain yang belum ada", "");
    other.forEach((a) => L.push(`- ⬜ \`${a.file}\` (${a.kind}, scene: ${a.scenes.join(", ")})`));
    L.push("");
  }
  fs.writeFileSync(outFile, L.join("\n"));
  return { file: outFile, total: list.length, done };
}
