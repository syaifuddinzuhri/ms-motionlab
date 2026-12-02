# MS MotionLab

Studio video AI untuk Claude. Bikin video YouTube, Shorts, TikTok, dan Reels, genre apa pun (edukasi, sains, sejarah, fakta unik, animasi serial 3D, tutorial, review, horor, iklan, anak), bahasa apa pun, **portrait atau landscape sesuai prompt**.

Dua mode:
- **Render MP4 langsung**: cerita sinematik 2.5D (horor, misteri, drama, dokumenter), animasi 3D low-poly berkarakter, motion graphic modern dengan karakter 2D ber-lip-sync & chart animatif, atau promo gaya hype (tipografi poster, flare, RGB split). Sudah termasuk kamera bergerak, efek film per suasana (grade, kabut, partikel, grain), teks kinetik, transisi, narasi TTS gratis, caption karaoke, audio suasana + SFX otomatis, dan file `.srt`.
- **Paket produksi**: riset, naskah ber-hook, storyboard, prompt gambar & video AI (Midjourney, Veo, Kling, dll.), voice-over, panduan edit, judul, SEO, thumbnail.

## Install

### Claude Code (marketplace)
```
/plugin marketplace add https://github.com/syaifuddinzuhri/ms-motionlab.git
/plugin install ms-motionlab@ms-motionlab
```

Engine render disiapkan **otomatis** saat sesi Claude Code dimulai (hook `SessionStart`, jalan di background, butuh Node.js 18+). Dependensinya disimpan di folder data plugin, jadi tetap ada setelah update.

### Update
Auto-update (sekali atur): tambahkan ke `~/.claude/settings.json`
```json
"extraKnownMarketplaces": {
  "ms-motionlab": {
    "source": { "source": "git", "url": "https://github.com/syaifuddinzuhri/ms-motionlab.git" },
    "autoUpdate": true
  }
}
```
Atau lewat `/plugin` → Marketplaces → ms-motionlab → Enable auto-update.

Update manual:
```
/plugin marketplace update ms-motionlab
/plugin update ms-motionlab@ms-motionlab
```
Restart sesi Claude Code setelah update.

**Buat yang ngembangin plugin:** naikkan `version` di `.claude-plugin/plugin.json` tiap rilis, commit, push. Tanpa naik versi, update nggak terdeteksi.

### Manual
Salin `skills/ms-motionlab/` ke `~/.claude/skills/`, lalu `npm run setup` di folder `engine/` (tanpa hook otomatis).

### Claude.ai / desktop app (mode paket produksi saja)
Zip folder `skills/ms-motionlab/` (tanpa `node_modules`), upload di Settings → Capabilities → Skills.

## Isi
```
.claude-plugin/            marketplace.json + plugin.json
hooks/hooks.json           SessionStart: siapkan engine otomatis
scripts/ensure-engine.sh   install/link dependensi engine (sekali per versi)
skills/ms-motionlab/
  SKILL.md                 alur utama + aturan konten
  references/              sinematik, render-engine, genre-presets, prompt-gambar-video,
                           editing-audio-retensi, genre-horor-mitos-nusantara
  engine/                  render.mjs + lib/anim.js, fx.js (efek film), kinetic.js (teks),
                           lowpoly.js (Three.js), modern.js (background, transisi, palet),
                           character.js (karakter 2D ber-rig + lip-sync), viz.js (chart animatif),
                           mg3d.js (motion graphic 3D: teks 3D, piala, globe, grafik 3D, dll.)
  templates/
    cinematic-2d/          cerita sinematik berlapis (contoh: Shorts horor Sandekala)
    cartoon-story/         kartun bertokoh + dialog: tokoh gambar (pose + wajah) yang bicara, berkedip, ganti ekspresi;
                           --prompt-pack menyusun prompt Gemini untuk gambarnya, --check-assets mengecek kelengkapan, impor memproses hasil download Gemini;
                           data.phone = layar chat HP (pesan masuk/keluar tersinkron dialog)
    lowpoly-3d/            contoh animasi serial 3D (karakter, desa, kamera)
    modern-2d/             motion graphic modern: karakter, dialog, chart, timeline, kartu kaca,
                           objek 3D (data.three), footage/talking head + overlay neon;
                           video.hype.json = gaya promo/event (poster, flare, RGB split, cairan 3D)
    motion-2d/             contoh explainer edukasi klasik (judul, poin, angka, gambar)
vendor/                    skill video open-source yang ikut terpasang (lihat bawah)
```

## Skill tambahan (ikut terpasang)
Satu `/plugin install ms-motionlab@ms-motionlab` sudah memasang semua skill di bawah, dan satu `/plugin marketplace update ms-motionlab` meng-update semuanya. Semua open-source, **gratis, dan tanpa API key wajib**.

| Skill / command | Isi | Sumber (lisensi) | Butuh |
|---|---|---|---|
| `remotion-motion-graphics` | Aturan motion design Remotion + loop cek frame | [haidrrrry/claude-remotion-skill](https://github.com/haidrrrry/claude-remotion-skill) (MIT) | Node, ffmpeg |
| `product-launch-video` | Video peluncuran produk 15–30 dtk | [EveryInc/product-launch-video](https://github.com/EveryInc/product-launch-video) (MIT) | Node |
| `video-shotcraft` | Promo produk sinematik dari screenshot | [Vincentwei1021/video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft) (Apache-2.0) | Node |
| `video-motion-craft` | Remotion + FFmpeg + Whisper untuk footage | [vibegameengine/video-motion-craft](https://github.com/vibegameengine/video-motion-craft) (MIT) | Node, ffmpeg |
| `watch` | Tonton video: frame + transkrip | [bradautomates/claude-video](https://github.com/bradautomates/claude-video) (MIT) | yt-dlp, ffmpeg (transkrip: caption bawaan / WhisperX lokal) |
| `video-perception`, `/watch-video`, `/setup-video-vision` | Persepsi video via MCP server | [jordanrendric/claude-video-vision](https://github.com/jordanrendric/claude-video-vision) (MIT) | ffmpeg, whisper lokal; MCP `npx claude-video-vision@latest` |

Kodenya ada di `vendor/<paket>/`, masing-masing dengan `LICENSE` asli dan `UPSTREAM.md` (asal + perubahan). Hasil kerja (proyek, output) selalu ditulis di folder kerja kamu, bukan di folder plugin.

Mode cloud opsional (Gemini/OpenAI/Groq di watch & vision, upload sosmed di shotcraft) tetap ada tapi tidak wajib.

## Contoh prompt
- *"bikinin video edukasi 8 menit landscape tentang cara kerja vaksin"*
- *"render Shorts portrait 40 detik: 3 fakta unik Gunung Bromo"*
- *"bikin animasi 3D low-poly serial harian kayak video desa ini, episode 2"*
- *"video penjelasan blockchain bahasa Inggris buat penonton global"*
- *"video edukasi siklus air, ada karakter guru yang menjelaskan + grafik"*
- *"reel promo turnamen futsal pelajar gaya hype, pakai foto-foto ini"*
- *"render Shorts horor 50 detik tentang wewe gombel"* (suasana, kamera, efek, dan audio otomatis)
- *"paket produksi video horor sandekala, prompt buat Kling"*
- *"judul sama thumbnail aja buat video sejarah Majapahit"*
