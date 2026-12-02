#!/usr/bin/env node
// MS MotionLab Engine
// Render MP4 dari scene HTML (Three.js / Canvas / CSS) + narasi TTS + caption + musik + SFX.
//
//   node render.mjs <folder-proyek> [--format 16:9|9:16|1:1|4:5] [--out file.mp4] [--preview] [--still detik] [--from s] [--to s] [--no-tts] [--cpu] [--workers n]
//   node render.mjs voices [locale]        daftar suara TTS (mis. id-ID, en-US, ja-JP)
//   node render.mjs <folder-proyek> --check-assets   cek gambar/audio yang belum ada
//   node render.mjs <folder-proyek> --prompt-pack    tulis prompts-gambar.md (prompt Gemini → nama file)
//   node render.mjs crop-wajah <folder-proyek> <tokoh>   potong kepala pose-diam → wajah-acuan.png
//   node render.mjs impor <folder-proyek> <folder-download> [--tokoh id|--latar|--mulai id] [--ya]   proses hasil download Gemini
//
// Folder proyek berisi video.json + scene.html (+ aset). Lihat README.md.

import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import crypto from "node:crypto";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import ffmpegPath from "ffmpeg-static";
import { checkAssets, writePromptPack } from "./assets.mjs";
import { importImages, makeFaceRef } from "./impor.mjs";

const ENGINE_DIR = path.dirname(fileURLToPath(import.meta.url));

// ---------- util ----------
const log = (...a) => console.log("[video]", ...a);
const die = (msg) => { console.error("[video] ERROR:", msg); process.exit(1); };

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const k = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith("--")) { out[k] = next; i++; } else out[k] = true;
    } else out._.push(a);
  }
  return out;
}

function mediaDuration(file) {
  const r = spawnSync(ffmpegPath, ["-hide_banner", "-i", file], { encoding: "utf8" });
  const m = /Duration: (\d+):(\d+):([\d.]+)/.exec(r.stderr || "");
  if (!m) die(`Nggak bisa baca durasi ${file}`);
  return +m[1] * 3600 + +m[2] * 60 + +m[3];
}

function runFfmpeg(args, label) {
  const r = spawnSync(ffmpegPath, ["-hide_banner", "-loglevel", "error", "-y", ...args], { encoding: "utf8", maxBuffer: 1 << 26 });
  if (r.status !== 0) die(`ffmpeg (${label}) gagal:\n${r.stderr}`);
}

const hash = (s) => crypto.createHash("sha1").update(s).digest("hex").slice(0, 12);

// ---------- TTS ----------
async function tts(text, opts, cacheDir) {
  const key = hash(JSON.stringify([text, opts.voice, opts.rate, opts.pitch, opts.volume]));
  const dir = path.join(cacheDir, key);
  const audio = path.join(dir, "audio.mp3");
  const meta = path.join(dir, "metadata.json");
  const tmp = dir + ".tmp";
  if (!fs.existsSync(audio)) {
    const { MsEdgeTTS, OUTPUT_FORMAT } = await import("msedge-tts");
    const prosody = {};
    if (opts.rate) prosody.rate = opts.rate;
    if (opts.pitch) prosody.pitch = opts.pitch;
    if (opts.volume) prosody.volume = opts.volume;
    const plain = text.replace(/\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim();
    for (let attempt = 1; ; attempt++) {
      const t = new MsEdgeTTS();
      try {
        fs.rmSync(tmp, { recursive: true, force: true });
        fs.mkdirSync(tmp, { recursive: true });
        await t.setMetadata(opts.voice, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3, { wordBoundaryEnabled: true });
        await t.toFile(tmp, escapeXml(plain), prosody);
        t.close();
        fs.rmSync(dir, { recursive: true, force: true });
        fs.renameSync(tmp, dir); // atomik: cache cuma berisi audio yang utuh
        break;
      } catch (e) {
        try { t.close(); } catch {}
        fs.rmSync(tmp, { recursive: true, force: true });
        if (attempt >= 5) die(`TTS gagal setelah 5x: ${e.message}. Cek internet, atau isi "audio" per scene pakai file suara sendiri.`);
        log(`TTS putus, coba lagi (${attempt}/5)…`);
        await new Promise((r) => setTimeout(r, 1500 * attempt));
      }
    }
  }
  let words = [];
  if (fs.existsSync(meta)) {
    try {
      words = JSON.parse(fs.readFileSync(meta, "utf8")).Metadata
        .filter((m) => m.Type === "WordBoundary")
        .map((m) => ({ text: m.Data.text.Text, start: m.Data.Offset / 1e7, end: (m.Data.Offset + m.Data.Duration) / 1e7 }));
    } catch { words = []; }
  }
  return { audio, words };
}

const escapeXml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Selaraskan token caption (dengan tanda baca) ke timing kata dari TTS.
function alignWords(captionText, ttsWords, audioDur) {
  const tokens = captionText.replace(/\[[^\]]*\]/g, " ").split(/\s+/).filter(Boolean);
  if (!tokens.length) return [];
  const norm = (s) => s.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]/gu, "");
  if (ttsWords.length) {
    const out = [];
    let j = 0;
    for (const tok of tokens) {
      const n = norm(tok);
      let k = j;
      while (k < ttsWords.length && k < j + 4 && norm(ttsWords[k].text) !== n && !norm(ttsWords[k].text).startsWith(n) && !n.startsWith(norm(ttsWords[k].text))) k++;
      if (k < ttsWords.length && k < j + 4) { out.push({ text: tok, start: ttsWords[k].start, end: ttsWords[k].end }); j = k + 1; }
      else out.push({ text: tok, start: null, end: null });
    }
    // isi yang kosong secara interpolasi
    for (let i = 0; i < out.length; i++) {
      if (out[i].start !== null) continue;
      const prev = out.slice(0, i).reverse().find((w) => w.start !== null);
      const next = out.slice(i + 1).find((w) => w.start !== null);
      const s = prev ? prev.end : 0;
      const e = next ? next.start : audioDur;
      out[i].start = s; out[i].end = Math.max(s + 0.05, e);
    }
    return out;
  }
  // tanpa metadata: bagi proporsional panjang karakter
  const total = tokens.reduce((a, t) => a + t.length + 1, 0);
  let acc = 0;
  return tokens.map((t) => {
    const s = (acc / total) * audioDur; acc += t.length + 1;
    return { text: t, start: s, end: (acc / total) * audioDur };
  });
}

// Kelompokkan kata jadi potongan caption (maks N kata, putus di tanda baca).
function chunkWords(words, maxWords) {
  const chunks = [];
  let cur = [];
  for (const w of words) {
    cur.push(w);
    const endPunct = /[.!?…,;:]$/.test(w.text);
    if (cur.length >= maxWords || (endPunct && cur.length >= 2) || /[.!?…]$/.test(w.text)) { chunks.push(cur); cur = []; }
  }
  if (cur.length) chunks.push(cur);
  return chunks.map((c) => ({ start: c[0].start, end: c[c.length - 1].end, words: c }));
}

// ---------- server statis ----------
function startServer(projectDir) {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".glb": "model/gltf-binary", ".gltf": "model/gltf+json", ".mp4": "video/mp4", ".webm": "video/webm", ".mp3": "audio/mpeg", ".wav": "audio/wav", ".ttf": "font/ttf", ".otf": "font/otf", ".woff2": "font/woff2" };
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (p === "/favicon.ico") { res.writeHead(204); return res.end(); }
    let base = projectDir;
    if (p.startsWith("/_engine/")) { base = ENGINE_DIR; p = p.slice("/_engine".length); }
    const file = path.normalize(path.join(base, p));
    if (!file.startsWith(base) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end("404"); }
    res.writeHead(200, { "Content-Type": types[path.extname(file).toLowerCase()] || "application/octet-stream", "Access-Control-Allow-Origin": "*" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port })));
}

// ---------- overlay caption (disuntik ke halaman) ----------
const CAPTION_CSS = (c, W, H) => `
#__cap{position:fixed;left:0;right:0;z-index:2147483646;display:flex;justify-content:center;pointer-events:none;
  ${c.position === "top" ? `top:${Math.round(H * 0.12)}px` : c.position === "center" ? `top:50%;transform:translateY(-50%)` : `bottom:${Math.round(H * (c.bottom ?? 0.22))}px`}}
#__cap .box{max-width:${Math.round(W * 0.84)}px;text-align:center;font-family:${c.font};font-weight:${c.weight};
  font-size:${Math.round(W * c.size)}px;line-height:1.18;color:${c.color};letter-spacing:.01em;
  ${c.box ? `background:${c.box};padding:.18em .45em;border-radius:.3em;` : ""}
  -webkit-text-stroke:${c.stroke ? Math.max(2, Math.round(W * c.size * 0.12)) + "px " + c.strokeColor : "0"};paint-order:stroke fill;
  text-shadow:${c.shadow ? "0 " + Math.round(W * 0.004) + "px " + Math.round(W * 0.012) + "px rgba(0,0,0,.55)" : "none"};
  ${c.uppercase ? "text-transform:uppercase;" : ""}}
#__cap .w{display:inline-block;margin:0 .12em;transition:none}
#__cap .who{display:block;font-size:.62em;letter-spacing:.06em;margin-bottom:.1em;color:${c.highlight}}
#__cap .w.on{color:${c.highlight};${c.pop ? "transform:scale(1.08);" : ""}}
`;

// ---------- audio sintetis (tanpa file): ambience suasana + SFX ----------
// Semua dibuat ffmpeg dari rumus, jadi bebas royalti dan selalu tersedia.
const E = (x) => x.replace(/,/g, "\\,");   // escape koma di dalam ekspresi filtergraph
const SFX_SYNTH = {
  whoosh: { d: 0.9, g: `anoisesrc=d=0.9:c=pink:a=0.9:r=48000,highpass=f=300,lowpass=f=5200,afade=t=in:d=0.5:curve=exp,afade=t=out:st=0.5:d=0.4` },
  "whoosh-soft": { d: 1.3, g: `anoisesrc=d=1.3:c=brown:a=0.9:r=48000,lowpass=f=1600,afade=t=in:d=0.7,afade=t=out:st=0.7:d=0.6` },
  hit: { d: 2.2, g: `aevalsrc=exprs=${E("0.9*sin(2*PI*(42+40*exp(-8*t))*t)*exp(-2.2*t)+0.25*(random(0)*2-1)*exp(-18*t)")}:d=2.2:s=48000,lowpass=f=1800` },
  boom: { d: 2.5, g: `aevalsrc=exprs=${E("0.95*sin(2*PI*(38+30*exp(-5*t))*t)*exp(-1.8*t)")}:d=2.5:s=48000` },
  riser: { d: 2.5, g: `aevalsrc=exprs=${E("0.35*sin(2*PI*(120*t+90*t*t))*(t/2.5)+0.25*(random(0)*2-1)*(t/2.5)^2")}:d=2.5:s=48000,highpass=f=150,afade=t=out:st=2.35:d=0.15` },
  heartbeat: { d: 1.1, g: `aevalsrc=exprs=${E("0.9*sin(2*PI*48*t)*(exp(-28*t)+0.75*exp(-28*max(0,t-0.28))*gte(t,0.28))")}:d=1.1:s=48000,lowpass=f=400` },
  ding: { d: 1.4, g: `aevalsrc=exprs=${E("0.5*sin(2*PI*1318.5*t)*exp(-4*t)+0.22*sin(2*PI*2637*t)*exp(-7*t)")}:d=1.4:s=48000` },
  notif: { d: 0.7, g: `aevalsrc=exprs=${E("0.42*sin(2*PI*988*t)*exp(-16*t)*lt(t,0.13)+0.42*sin(2*PI*1480*(t-0.13))*exp(-9*(t-0.13))*gte(t,0.13)")}:d=0.7:s=48000` },
  kirim: { d: 0.35, g: `aevalsrc=exprs=${E("0.3*sin(2*PI*(450+2600*t)*t)*exp(-11*t)")}:d=0.35:s=48000` },
  getar: { d: 1, g: `aevalsrc=exprs=${E("0.55*sin(2*PI*165*t)*(0.6+0.4*sin(2*PI*37*t))*lt(mod(t,0.5),0.32)")}:d=1:s=48000,lowpass=f=600` },
  ketik: { d: 1, g: `aevalsrc=exprs=${E("0.5*(random(0)*2-1)*exp(-70*mod(t+0.03*sin(7*t),0.13))")}:d=1:s=48000,highpass=f=1800,lowpass=f=7000` },
  pop: { d: 0.25, g: `aevalsrc=exprs=${E("0.7*sin(2*PI*(900-2400*t)*t)*exp(-30*t)")}:d=0.25:s=48000` },
  thunder: { d: 4, g: `anoisesrc=d=4:c=brown:a=1:r=48000,lowpass=f=420,volume=2.2,afade=t=in:d=0.04,afade=t=out:st=0.4:d=3.6:curve=exp` },
};
const AMBIENCE = {
  drone: (D) => [`aevalsrc=exprs=${E("0.22*sin(2*PI*55*t)*(0.75+0.25*sin(2*PI*0.06*t))+0.15*sin(2*PI*82.41*t+0.8*sin(2*PI*0.09*t))+0.06*sin(2*PI*110*t)*(0.5+0.5*sin(2*PI*0.13*t))")}:d=${D}:s=48000,lowpass=f=800`],
  horor: (D) => [
    `aevalsrc=exprs=${E("0.2*sin(2*PI*55*t)+0.12*sin(2*PI*58.27*t)*(0.6+0.4*sin(2*PI*0.05*t))+0.05*sin(2*PI*233.08*t)*(0.5+0.5*sin(2*PI*0.11*t))")}:d=${D}:s=48000,lowpass=f=900`,
    `anoisesrc=d=${D}:c=brown:a=0.6:r=48000,lowpass=f=550,tremolo=f=0.13:d=0.8`],
  angin: (D) => [`anoisesrc=d=${D}:c=brown:a=0.9:r=48000,lowpass=f=700,tremolo=f=0.11:d=0.85`, `anoisesrc=d=${D}:c=pink:a=0.12:r=48000,highpass=f=2500,tremolo=f=0.17:d=0.9`],
  hujan: (D) => [`anoisesrc=d=${D}:c=white:a=0.28:r=48000,highpass=f=900,lowpass=f=7500`, `anoisesrc=d=${D}:c=brown:a=0.5:r=48000,lowpass=f=260`],
  malam: (D) => [
    `aevalsrc=exprs=${E("0.08*sin(2*PI*4300*t)*gt(sin(2*PI*30*t),0.2)*gt(sin(2*PI*0.85*t),-0.1)+0.05*sin(2*PI*3900*t)*gt(sin(2*PI*26*t+1),0.3)*gt(sin(2*PI*0.6*t+2),0)")}:d=${D}:s=48000`,
    `anoisesrc=d=${D}:c=brown:a=0.35:r=48000,lowpass=f=400,tremolo=f=0.1:d=0.7`],
  hangat: (D) => [`aevalsrc=exprs=${E("0.09*(sin(2*PI*220*t)+sin(2*PI*277.18*t)+sin(2*PI*329.63*t)+0.5*sin(2*PI*440.5*t))*(0.7+0.3*sin(2*PI*0.1*t))")}:d=${D}:s=48000,lowpass=f=1400`],
  sains: (D) => [`aevalsrc=exprs=${E("0.07*(sin(2*PI*261.63*t)+sin(2*PI*392*t)+0.6*sin(2*PI*523.25*t))*(0.7+0.3*sin(2*PI*0.25*t))+0.04*sin(2*PI*1046.5*t)*exp(-9*mod(t,0.5))")}:d=${D}:s=48000,lowpass=f=3000`],
  epik: (D) => [`aevalsrc=exprs=${E("0.2*sin(2*PI*41.2*t)+0.12*sin(2*PI*61.74*t)+0.35*sin(2*PI*55*t)*exp(-5*mod(t,0.857))")}:d=${D}:s=48000,lowpass=f=1000`],
  dokumenter: (D) => [`aevalsrc=exprs=${E("0.07*(sin(2*PI*220*t)+sin(2*PI*261.63*t)+sin(2*PI*329.63*t))*(0.7+0.3*sin(2*PI*0.08*t))")}:d=${D}:s=48000,lowpass=f=1100`],
};
const AMB_VOL = { drone: 0.25, horor: 0.28, angin: 0.2, hujan: 0.22, malam: 0.3, hangat: 0.18, sains: 0.16, epik: 0.24, dokumenter: 0.15 };
// transisi bawaan suasana (harus sama dengan MOODS di lib/fx.js) → SFX otomatis
const MOOD_TRANS = { horor: "dip", misteri: "blur", malam: "fade", hujan: "dip", epik: "zoom", hangat: "fade", dokumenter: "fade", sains: "zoom", ceria: "whip", none: "cut" };

function synthSfx(name, dir) {
  const def = SFX_SYNTH[name];
  if (!def) die(`SFX sintetis "${name}" nggak ada. Pilihan: ${Object.keys(SFX_SYNTH).join(", ")}`);
  const out = path.join(dir, `sfx-${name}.wav`);
  if (!fs.existsSync(out)) runFfmpeg(["-filter_complex", `${def.g},aformat=channel_layouts=stereo[o]`, "-map", "[o]", "-ar", "48000", out], `sfx ${name}`);
  return out;
}
function synthAmbience(type, D, dir) {
  const make = AMBIENCE[type];
  if (!make) die(`ambience "${type}" nggak ada. Pilihan: ${Object.keys(AMBIENCE).join(", ")}`);
  const out = path.join(dir, `amb-${type}-${D.toFixed(2)}.wav`);
  if (fs.existsSync(out)) return out;
  const srcs = make(D.toFixed(2));
  const g = srcs.map((s, i) => `${s},aformat=channel_layouts=stereo[s${i}]`).join(";") +
    `;${srcs.map((_, i) => `[s${i}]`).join("")}${srcs.length > 1 ? `amix=inputs=${srcs.length}:normalize=0,` : "anull,"}afade=t=in:d=2,afade=t=out:st=${Math.max(0, D - 2).toFixed(2)}:d=2[o]`;
  runFfmpeg(["-filter_complex", g, "-map", "[o]", "-ar", "48000", out], `ambience ${type}`);
  return out;
}

// ---------- main ----------
async function listVoices(locale) {
  const { MsEdgeTTS } = await import("msedge-tts");
  const t = new MsEdgeTTS();
  const v = await t.getVoices();
  t.close();
  v.filter((x) => !locale || x.Locale.toLowerCase().startsWith(locale.toLowerCase()))
    .forEach((x) => console.log(`${x.ShortName.padEnd(36)} ${x.Gender.padEnd(7)} ${x.Locale}`));
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args._[0] === "voices") return listVoices(args._[1]);
  if (args._[0] === "crop-wajah") {
    const dir = path.resolve(args._[1] || "."), id = args._[2];
    if (!id) die("Pakai: node render.mjs crop-wajah <folder-proyek> <id-tokoh>");
    const c = JSON.parse(fs.readFileSync(path.join(dir, "video.json"), "utf8"));
    const conf = (c.cast || {})[id] || {}, folder = conf.folder || `tokoh/${id}`;
    try { makeFaceRef(dir, folder, { x: 0.5, y: 0.2, w: 0.6, ...(conf.face || {}) }); log("wajah acuan →", path.join(dir, folder, "wajah-acuan.png")); } catch (e) { die(e.message); }
    return;
  }
  if (args._[0] === "impor") {
    const dir = path.resolve(args._[1] || "."), src = args._[2];
    if (!src) die("Pakai: node render.mjs impor <folder-proyek> <folder-download> [--tokoh <id> | --latar | --mulai <id-prompt>] [--ya]");
    const c = JSON.parse(fs.readFileSync(path.join(dir, "video.json"), "utf8"));
    try { importImages(dir, c, path.resolve(src), { tokoh: args.tokoh, latar: !!args.latar, mulai: args.mulai, ya: !!args.ya, lubang: !!args.lubang }, ffmpegPath); } catch (e) { die(e.message); }
    return;
  }
  if (!args._[0]) die("Pakai: node render.mjs <folder-proyek> [--out file.mp4] [--preview] [--still detik]");

  const projectDir = path.resolve(args._[0]);
  const cfgPath = path.join(projectDir, "video.json");
  if (!fs.existsSync(cfgPath)) die(`video.json nggak ada di ${projectDir}`);
  const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));

  // Orientasi: --format atau "format" di video.json → 16:9 (landscape/YouTube), 9:16 (portrait/Shorts/Reels/TikTok), 1:1, 4:5
  const FORMATS = { "16:9": [1920, 1080], landscape: [1920, 1080], youtube: [1920, 1080], "9:16": [1080, 1920], portrait: [1080, 1920], shorts: [1080, 1920], reels: [1080, 1920], tiktok: [1080, 1920], "1:1": [1080, 1080], square: [1080, 1080], "4:5": [1080, 1350], "4k": [3840, 2160] };
  const fmt = args.format || cfg.format;
  if (fmt) {
    const wh = FORMATS[String(fmt).toLowerCase()];
    if (!wh) die(`format "${fmt}" nggak dikenal. Pilihan: ${Object.keys(FORMATS).join(", ")}`);
    [cfg.width, cfg.height] = wh;
  }
  if (args["check-assets"]) process.exit(checkAssets(projectDir, cfg));
  if (args["prompt-pack"]) {
    const r = writePromptPack(projectDir, cfg, path.resolve(typeof args["prompt-pack"] === "string" ? args["prompt-pack"] : path.join(projectDir, "prompts-gambar.md")));
    log(`paket prompt → ${r.file}  (${r.done}/${r.total} file sudah ada)`);
    return;
  }
  const preview = !!args.preview;
  const scale = preview ? 0.5 : 1;
  const W = Math.round((cfg.width || 1080) * scale / 2) * 2;
  const H = Math.round((cfg.height || 1920) * scale / 2) * 2;
  const fps = preview ? Math.min(15, cfg.fps || 30) : (cfg.fps || 30);
  const workDir = path.join(projectDir, ".build");
  fs.mkdirSync(workDir, { recursive: true });

  // 1) Audio narasi per scene + timeline
  const voiceOpts = { voice: cfg.voice || "id-ID-ArdiNeural", rate: cfg.rate, pitch: cfg.pitch, volume: cfg.volume };
  const pad = cfg.padding ?? 0.35;
  const capCfg = Object.assign({
    enabled: true, maxWords: (cfg.height || 1920) > (cfg.width || 1080) ? 5 : 8, position: "bottom", bottom: 0.22,
    font: "'Montserrat','Poppins','Arial Black',Arial,sans-serif", weight: 900, size: (cfg.height || 1920) > (cfg.width || 1080) ? 0.062 : 0.04,
    color: "#ffffff", highlight: "#ffd400", stroke: true, strokeColor: "#000000", shadow: true, box: null, uppercase: false, karaoke: true, pop: false,
  }, cfg.captions || {});

  const scenes = [];
  let cursor = 0;
  // Mode dialog: scene.lines = [{ who, text, expr, action, voice, rate, pitch, audio, gap, caption }]
  // Suara tiap tokoh diambil dari cfg.cast[who] (voice/rate/pitch), bisa ditimpa per baris.
  const castCfg = cfg.cast || {};
  const lineGap = cfg.lineGap ?? 0.3;
  async function buildDialog(sc, i, start) {
    const delay = sc.audioDelay ?? 0.15;
    let at = delay;
    const audios = [], lines = [], capWords = [], chunks = [];
    for (const [k, ln] of sc.lines.entries()) {
      const who = ln.who || "narator", c = castCfg[who] || {};
      const v = { ...voiceOpts, ...(c.voice ? { voice: c.voice } : {}), ...(c.rate ? { rate: c.rate } : {}), ...(c.pitch ? { pitch: c.pitch } : {}),
        ...(ln.voice ? { voice: ln.voice } : {}), ...(ln.rate ? { rate: ln.rate } : {}), ...(ln.pitch ? { pitch: ln.pitch } : {}) };
      const text = (ln.text || "").trim();
      let file = null, words = [], d = 0;
      if (ln.audio) { file = path.resolve(projectDir, ln.audio); d = mediaDuration(file); }
      else if (text && !args["no-tts"]) {
        log(`TTS scene ${i + 1}/${cfg.scenes.length} [${who}]: ${text.slice(0, 44)}${text.length > 44 ? "…" : ""}`);
        const r = await tts(text, v, path.join(workDir, "tts")); file = r.audio; words = r.words; d = mediaDuration(file);
        if (words.length) d = Math.min(d, words[words.length - 1].end + 0.12);   // buang hening di ekor TTS biar obrolan rapat
      } else if (text) d = text.split(/\s+/).length / 2.4;
      if (k > 0) at += ln.gap ?? lineGap;
      if (file) audios.push({ file, at: start + at });
      const cap = ln.caption === false || (ln.chat && ln.caption == null) ? "" : (typeof ln.caption === "string" ? ln.caption : text);
      const ws = cap ? alignWords(cap, words, d).map((w) => ({ ...w, start: w.start + start + at, end: w.end + start + at })) : [];
      if (capCfg.enabled && sc.captions !== false && ws.length) {
        const label = capCfg.speakers === false || who === "narator" ? null : (c.name || who.charAt(0).toUpperCase() + who.slice(1));
        chunkWords(ws, sc.maxWords || capCfg.maxWords).forEach((ch) => chunks.push({ ...ch, who, label, color: c.captionColor || c.color || null }));
      }
      capWords.push(...ws);
      const { sfx: _s, audio: _a, ...extra } = ln;   // field lain (chat, ticks, deleted, …) diteruskan ke scene.html
      lines.push({ ...extra, who, text, start: at, end: at + d, words: ws.map((w) => ({ start: w.start - start, end: w.end - start })) });
      for (const fx of ln.sfx || []) (sc.sfx = sc.sfx || []).push({ ...fx, at: at + (fx.at || 0) });
      // bunyi HP otomatis untuk baris chat (matikan: "chatSound": false)
      if (ln.chat && ln.chatSound !== false && sc.data?.phone) {
        if (ln.chat === "out") { for (let s = 0; s < d - 0.3; s += 1) sc.sfx = [...(sc.sfx || []), { synth: "ketik", at: at + s, volume: 0.5 }]; sc.sfx.push({ synth: "kirim", at: at + d + 0.15, volume: 0.7 }); }
        else sc.sfx = [...(sc.sfx || []), { synth: (sc.data.phone.mode === "lock" ? "getar" : "notif"), at: Math.max(0, at - 0.05), volume: 0.8 }];
      }
      at += d;
    }
    const dur = sc.duration ?? Math.max(sc.minDuration ?? 1.5, at + pad);
    const narration = sc.lines.map((l) => l.text).join(" ");
    return { scene: { index: i, id: sc.id || `s${i + 1}`, start, duration: dur, audio: null, audios, narration,
      data: { ...(sc.data || {}), lines }, sfx: sc.sfx || [], chunks } };
  }
  for (const [i, sc] of (cfg.scenes || []).entries()) {
    let audio = null, words = [], aDur = 0;
    if (Array.isArray(sc.lines) && sc.lines.length) {
      const r = await buildDialog(sc, i, cursor);
      scenes.push(r.scene); cursor += r.scene.duration;
      continue;
    }
    const narration = (sc.narration || "").trim();
    const sceneVoice = { ...voiceOpts, ...(sc.voice ? { voice: sc.voice } : {}), ...(sc.rate ? { rate: sc.rate } : {}), ...(sc.pitch ? { pitch: sc.pitch } : {}) };
    const vclip = sc.data && sc.data.video ? (typeof sc.data.video === "string" ? { src: sc.data.video } : sc.data.video) : null;
    if (sc.audio) {
      audio = path.resolve(projectDir, sc.audio);
      aDur = mediaDuration(audio);
    } else if (vclip && vclip.audio) {
      // suara asli klip (talking-head/wawancara): potong segmen yang sama dengan frame video
      const src = path.resolve(projectDir, vclip.src), st = vclip.start || 0;
      if (!fs.existsSync(src)) die(`Video scene ${i + 1} tidak ditemukan: ${vclip.src}`);
      const len = vclip.duration || sc.duration || Math.max(0.5, mediaDuration(src) - st);
      const key = crypto.createHash("md5").update([src, fs.statSync(src).mtimeMs, st, len].join("|")).digest("hex").slice(0, 10);
      fs.mkdirSync(path.join(workDir, "clips"), { recursive: true });
      audio = path.join(workDir, "clips", `a-${key}.wav`);
      if (!fs.existsSync(audio)) runFfmpeg(["-ss", String(st), "-t", String(len), "-i", src, "-vn", "-ac", "2", "-ar", "48000", audio], "audio klip");
      aDur = mediaDuration(audio);
    } else if (narration && !args["no-tts"]) {
      log(`TTS scene ${i + 1}/${cfg.scenes.length}: ${narration.slice(0, 50)}${narration.length > 50 ? "…" : ""}`);
      const r = await tts(narration, sceneVoice, path.join(workDir, "tts"));
      audio = r.audio; words = r.words; aDur = mediaDuration(audio);
    } else if (narration) {
      aDur = narration.split(/\s+/).length / 2.4; // ±145 kata/menit
    }
    const delay = sc.audioDelay ?? (vclip && vclip.audio ? 0 : 0.15);
    const dur = sc.duration ?? Math.max(sc.minDuration ?? 1.5, aDur + delay + pad);
    const capText = sc.caption === false ? "" : (typeof sc.caption === "string" ? sc.caption : narration);
    const capWords = capText ? alignWords(capText, words, aDur).map((w) => ({ ...w, start: w.start + cursor + delay, end: w.end + cursor + delay })) : [];
    scenes.push({ index: i, id: sc.id || `s${i + 1}`, start: cursor, duration: dur, audio, audioStart: cursor + delay, narration, data: sc.data || {}, sfx: sc.sfx || [],
      chunks: capCfg.enabled && sc.captions !== false ? chunkWords(capWords, sc.maxWords || capCfg.maxWords) : [] });
    cursor += dur;
  }
  // klip video (footage, talking-head, B-roll): ekstrak frame sesuai fps render → deterministik, tanpa codec browser
  for (const s of scenes) {
    const v = s.data.video;
    if (!v) continue;
    const vid = typeof v === "string" ? { src: v } : v;
    const src = path.resolve(projectDir, vid.src);
    if (!fs.existsSync(src)) die(`Video tidak ditemukan: ${vid.src}`);
    const st = vid.start || 0, speed = vid.speed || 1;
    const key = crypto.createHash("md5").update([src, fs.statSync(src).mtimeMs, st, s.duration, speed, fps, W, H].join("|")).digest("hex").slice(0, 10);
    const dir = path.join(workDir, "clips", key);
    if (!fs.existsSync(path.join(dir, "done"))) {
      fs.mkdirSync(dir, { recursive: true });
      log(`Ekstrak frame video: ${vid.src}`);
      runFfmpeg(["-ss", String(st), "-t", ((s.duration + 0.3) * speed).toFixed(3), "-i", src, "-an",
        "-vf", `setpts=PTS/${speed},fps=${fps},scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H}`, "-q:v", "3", path.join(dir, "%05d.jpg")], "frame video");
      fs.writeFileSync(path.join(dir, "done"), "1");
    }
    const count = fs.readdirSync(dir).filter((f) => f.endsWith(".jpg")).length;
    s.data = { ...s.data, videoFrames: { dir: path.relative(projectDir, dir).split(path.sep).join("/"), count, fps } };
  }
  const total = cfg.duration || cursor;
  log(`Durasi total ${total.toFixed(2)} dtk, ${scenes.length} scene, ${W}x${H} @${fps}fps${preview ? " (preview)" : ""}`);
  const timeline = scenes.map(({ index, id, start, duration, data, narration }) => ({ index, id, start, duration, data, narration }));
  fs.writeFileSync(path.join(workDir, "timeline.json"), JSON.stringify({ total, scenes: scenes.map(({ chunks, ...s }) => ({ ...s, captions: chunks.map((c) => c.words.map((w) => w.text).join(" ")) })) }, null, 2));

  // 2) Browser (satu server, beberapa halaman paralel)
  const { server, port } = await startServer(projectDir);
  const { chromium } = await import("playwright");
  const errors = [];
  const browsers = [];
  const GPU = args.cpu ? false : (args.gpu || cfg.gpu !== false);
  let warnedGpu = false;
  async function openPage() {
    const cpuOpts = { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] };
    const gpuOpts = { channel: "chromium", args: ["--ignore-gpu-blocklist", "--enable-gpu", "--use-angle=" + (process.platform === "darwin" ? "metal" : "default"), "--autoplay-policy=no-user-gesture-required"] };
    let browser;
    if (GPU) {
      try { browser = await chromium.launch(gpuOpts); }
      catch (e) { if (!warnedGpu) { log("GPU nggak bisa dipakai, pindah ke CPU (lebih lambat)."); warnedGpu = true; } browser = await chromium.launch(cpuOpts); }
    } else browser = await chromium.launch(cpuOpts);
    browsers.push(browser);
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto(`http://127.0.0.1:${port}/${cfg.scene || "scene.html"}`, { waitUntil: "load" });
    await page.waitForFunction(() => window.video && typeof window.video.frame === "function", null, { timeout: 30000 })
      .catch(() => die(`scene.html belum mendefinisikan window.video.frame(t, ctx). Error halaman: ${errors.join(" | ") || "-"}`));
    await page.evaluate(async ({ css, cfg, timeline, total, W, H, fps, chunks, karaoke, preview }) => {
      const st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
      const cap = document.createElement("div"); cap.id = "__cap"; cap.innerHTML = '<div class="box"></div>'; document.body.appendChild(cap);
      const box = cap.firstChild;
      let lastKey = "";
      window.__engine = { chunks, karaoke };
      window.__engineFrame = async (t) => {
        const sc = timeline.find((s) => t >= s.start && t < s.start + s.duration) || timeline[timeline.length - 1];
        const local = t - sc.start;
        const ctx = { t, total, fps, width: W, height: H, preview, scene: sc, sceneIndex: sc.index, local, progress: Math.min(1, local / sc.duration), timeline, data: sc.data };
        await window.video.frame(t, ctx);
        const ch = chunks.find((c) => t >= c.start && t <= c.end + 0.25 && !chunks.some((d) => d !== c && d.start > c.start && t >= d.start));
        const key = ch ? ch.start + ":" + (karaoke ? ch.words.findIndex((w) => t >= w.start && t < w.end) : "") : "";
        if (key !== lastKey) {
          lastKey = key;
          box.style.visibility = ch ? "visible" : "hidden";
          box.innerHTML = ch ? (ch.label ? `<span class="who"${ch.color ? ` style="color:${ch.color}"` : ""}>${ch.label}</span>` : "") + ch.words.map((w) => `<span class="w${karaoke && t >= w.start && t < w.end ? " on" : ""}">${w.text.replace(/</g, "&lt;")}</span>`).join("") : "";
        }
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      };
      if (window.video.setup) await window.video.setup({ config: cfg, timeline, total, width: W, height: H, fps, preview });
      if (document.fonts) await document.fonts.ready;
    }, { css: CAPTION_CSS(capCfg, W, H), cfg, timeline, total, W, H, fps, chunks: scenes.flatMap((s) => s.chunks), karaoke: capCfg.karaoke, preview });
    return page;
  }
  const closeAll = async () => { await Promise.all(browsers.map((b) => b.close())); server.close(); };

  // still frame
  if (args.still !== undefined) {
    const page = await openPage();
    const times = String(args.still).split(",").map(Number);
    for (const t of times) {
      await page.evaluate((t) => window.__engineFrame(t), t);
      const f = path.resolve(args.out && times.length === 1 ? args.out : path.join(projectDir, `still-${t}.png`));
      await page.screenshot({ path: f });
      log(`Still ${t}s → ${f}`);
    }
    if (errors.length) log("Error di halaman:", errors.slice(0, 5).join(" | "));
    await closeAll();
    return;
  }

  // 3) Render frame → video tanpa suara, dibagi ke beberapa worker paralel lalu disambung
  const from = Number(args.from || 0), to = Math.min(total, Number(args.to || total));
  const nFrames = Math.round((to - from) * fps);
  const silent = path.join(workDir, "video-silent.mp4");
  const cpu = (await import("node:os")).cpus().length;
  const workers = Math.max(1, Math.min(Number(args.workers || cfg.workers || (GPU ? 1 : Math.max(1, Math.floor(cpu / 2)))), 8, Math.ceil(nFrames / fps)));
  log(`Render ${nFrames} frame pakai ${workers} worker paralel`);
  const t0 = Date.now();
  const done = new Array(workers).fill(0);
  const progress = () => {
    const d = done.reduce((a, b) => a + b, 0), el = (Date.now() - t0) / 1000;
    process.stdout.write(`\r[video] frame ${d}/${nFrames}  ETA ${Math.round((el / Math.max(1, d)) * (nFrames - d))}s   `);
  };
  const per = Math.ceil(nFrames / workers);
  const segs = await Promise.all(Array.from({ length: workers }, async (_, w) => {
    const f0 = w * per, f1 = Math.min(nFrames, f0 + per);
    const seg = path.join(workDir, `seg-${w}.mp4`);
    if (f1 <= f0) return null;
    const page = await openPage();
    const ff = spawn(ffmpegPath, ["-hide_banner", "-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", String(fps), "-c:v", "mjpeg", "-i", "-",
      "-c:v", "libx264", "-preset", preview ? "veryfast" : "fast", "-crf", preview ? "26" : "18", "-pix_fmt", "yuv420p", "-r", String(fps), seg], { stdio: ["pipe", "inherit", "inherit"] });
    for (let f = f0; f < f1; f++) {
      await page.evaluate((t) => window.__engineFrame(t), from + f / fps);
      const buf = await page.screenshot({ type: "jpeg", quality: preview ? 80 : 92 });
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
      done[w]++;
      if (w === 0 && f % 10 === 0) progress();
    }
    ff.stdin.end();
    await new Promise((r) => ff.on("close", r));
    return seg;
  }));
  progress(); process.stdout.write("\n");
  if (errors.length) log("Peringatan error di halaman:", [...new Set(errors)].slice(0, 5).join(" | "));
  await closeAll();
  const list = path.join(workDir, "segments.txt");
  fs.writeFileSync(list, segs.filter(Boolean).map((s) => `file '${s.replace(/'/g, "'\\''")}'`).join("\n"));
  runFfmpeg(["-f", "concat", "-safe", "0", "-i", list, "-c", "copy", silent], "sambung segmen");
  segs.filter(Boolean).forEach((s) => fs.rmSync(s, { force: true }));


  // 4) Mix audio: narasi + SFX + musik/ambience (ducking) → loudness −14 LUFS
  const synthDir = path.join(workDir, "synth");
  fs.mkdirSync(synthDir, { recursive: true });
  // SFX transisi otomatis sesuai jenis transisi tiap scene ("autoSfx": true)
  if (cfg.autoSfx) {
    const moodT = MOOD_TRANS[cfg.mood] || "fade";
    const dark = ["horor", "misteri", "hujan", "malam"].includes(cfg.mood);
    scenes.forEach((s, i) => {
      if (i === 0) return;
      const tr = s.data.transition || moodT;
      const name = { dip: dark ? "hit" : "whoosh-soft", flash: "hit", zoom: "whoosh", whip: "whoosh", blur: "whoosh-soft" }[tr];
      if (name) s.sfx.push({ synth: name, at: name.startsWith("whoosh") ? -0.35 : 0.02, volume: name === "hit" ? 0.55 : 0.4 });
    });
  }
  // bunyi HP untuk pesan di data.phone.messages (pesan dari baris dialog sudah diberi bunyi di buildDialog)
  scenes.forEach((s) => {
    const ph = s.data.phone; if (!ph || !Array.isArray(ph.messages)) return;
    for (const m of ph.messages) {
      if (m.sound === false || ["out", "me"].includes(m.side || m.from)) continue;
      const at = m.at ?? (m.line != null && s.data.lines?.[m.line] ? s.data.lines[m.line].start : 0);
      s.sfx.push({ synth: ph.mode === "lock" ? "getar" : "notif", at: Math.max(0, at), volume: 0.8 });
    }
  });
  scenes.forEach((s) => { if (s.data.lightning) s.sfx.push({ synth: "thunder", at: (s.data.lightningAt ?? 0.3) + 0.15, volume: 0.7 }); });
  const inputs = [], filters = [], voiceLabels = [];
  let idx = 1;
  const addInput = (file, extra = []) => { inputs.push(...extra, "-i", file); return idx++; };
  for (const s of scenes) {
    for (const a of s.audios || []) {
      if (a.at > to + 0.5) continue;
      const i = addInput(a.file);
      const ms = Math.max(0, Math.round((a.at - from) * 1000));
      filters.push(`[${i}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${ms}|${ms}[v${i}]`); voiceLabels.push(`[v${i}]`);
    }
    if (s.audio) {
      const i = addInput(s.audio);
      const ms = Math.max(0, Math.round((s.audioStart - from) * 1000));
      filters.push(`[${i}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${ms}|${ms}[v${i}]`); voiceLabels.push(`[v${i}]`);
    }
    for (const fx of s.sfx) {
      const at = s.start + (fx.at || 0) - from;
      if (at < -0.5 || at > to - from) continue;
      const i = addInput(fx.synth ? synthSfx(fx.synth, synthDir) : path.resolve(projectDir, fx.file));
      const ms = Math.max(0, Math.round(at * 1000));
      filters.push(`[${i}:a]aresample=48000,aformat=channel_layouts=stereo,volume=${fx.volume ?? 0.8},adelay=${ms}|${ms}[v${i}]`); voiceLabels.push(`[v${i}]`);
    }
  }
  const out = path.resolve(args.out || path.join(projectDir, `${cfg.output || "video"}${preview ? "-preview" : ""}.mp4`));
  const dur = (to - from).toFixed(3);
  // bed = musik dan/atau ambience sintetis, keduanya mengecil otomatis saat ada narasi
  const beds = [];
  if (cfg.music && cfg.music.file) beds.push({ file: path.resolve(projectDir, cfg.music.file), volume: cfg.music.volume ?? 0.18, loop: true, duck: cfg.music.duck !== false });
  if (cfg.ambience) {
    const a = typeof cfg.ambience === "string" ? { type: cfg.ambience } : cfg.ambience;
    beds.push({ file: synthAmbience(a.type, total, synthDir), volume: a.volume ?? AMB_VOL[a.type] ?? 0.4, trim: from, duck: a.duck !== false });
  }
  if (!voiceLabels.length && !beds.length) {
    fs.copyFileSync(silent, out);
  } else {
    const mixParts = [];
    if (voiceLabels.length) filters.push(`${voiceLabels.join("")}amix=inputs=${voiceLabels.length}:normalize=0:dropout_transition=0[voice]`);
    const fadeOut = Math.max(0, (to - from) - 2.5).toFixed(2);
    const bedLabels = beds.map((b, k) => {
      const i = addInput(b.file, b.loop ? ["-stream_loop", "-1"] : []);
      filters.push(`[${i}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=${b.trim ? b.trim.toFixed(3) : 0}:${((b.trim || 0) + (to - from)).toFixed(3)},asetpts=PTS-STARTPTS,volume=${b.volume},afade=t=in:d=1.2,afade=t=out:st=${fadeOut}:d=2.5[bed${k}]`);
      return `[bed${k}]`;
    });
    if (bedLabels.length) {
      filters.push(bedLabels.length > 1 ? `${bedLabels.join("")}amix=inputs=${bedLabels.length}:normalize=0[beds]` : `${bedLabels[0]}anull[beds]`);
      if (voiceLabels.length && beds.some((b) => b.duck)) {
        filters.push(`[voice]asplit=2[vo][sc]`, `[beds][sc]sidechaincompress=threshold=0.04:ratio=5:attack=20:release=400[duck]`);
        mixParts.push("[vo]", "[duck]");
      } else mixParts.push(voiceLabels.length ? "[voice]" : "", "[beds]");
    } else mixParts.push("[voice]");
    const parts = mixParts.filter(Boolean);
    filters.push(`${parts.join("")}${parts.length > 1 ? `amix=inputs=${parts.length}:normalize=0:dropout_transition=0,` : ""}apad,atrim=0:${dur},loudnorm=I=-14:TP=-1.5:LRA=11[aout]`);
    runFfmpeg(["-i", silent, ...inputs, "-filter_complex", filters.join(";"), "-map", "0:v", "-map", "[aout]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest", "-movflags", "+faststart", out], "mix audio");
  }

  // 5) File subtitle .srt
  const srt = scenes.flatMap((s) => s.chunks).map((c, i) => `${i + 1}\n${srtTime(c.start - from)} --> ${srtTime(c.end + 0.2 - from)}\n${c.label ? c.label + ": " : ""}${c.words.map((w) => w.text).join(" ")}\n`).join("\n");
  if (srt) fs.writeFileSync(out.replace(/\.mp4$/, ".srt"), srt);
  log(`Selesai dalam ${Math.round((Date.now() - t0) / 1000)} dtk → ${out}`);
}

function srtTime(s) {
  s = Math.max(0, s);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = Math.floor(s % 60), ms = Math.round((s % 1) * 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")},${String(Math.min(999, ms)).padStart(3, "0")}`;
}

main().catch((e) => die(e.stack || e.message));
