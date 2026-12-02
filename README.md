# MS MotionLab

Studio video AI untuk Claude. Bikin video YouTube, Shorts, TikTok, dan Reels, genre apa pun (edukasi, sains, sejarah, fakta unik, animasi serial 3D, tutorial, review, horor, iklan, anak), bahasa apa pun, **portrait atau landscape sesuai prompt**.

Dua mode:
- **Render MP4 langsung**: animasi 3D low-poly berkarakter atau motion graphic 2D, plus narasi TTS gratis, caption karaoke, musik dengan ducking, SFX, dan file `.srt`.
- **Paket produksi**: riset, naskah ber-hook, storyboard, prompt gambar & video AI (Midjourney, Veo, Kling, dll.), voice-over, panduan edit, judul, SEO, thumbnail.

## Install

### Claude Code (marketplace)
```
/plugin marketplace add https://github.com/syaifuddinzuhri/ms-motionlab.git
/plugin install ms-motionlab@ms-motionlab
```
Update: `/plugin marketplace update ms-motionlab`. Repo private → yang install butuh akses repo (login `gh`/git).

Sekali setelah install, siapkan engine render (Node.js 18+):
```bash
cd ~/.claude/plugins/marketplaces/ms-motionlab/skills/ms-motionlab/engine && npm run setup
```
(Atau minta Claude: "setup engine MS MotionLab".)

### Manual
Salin `skills/ms-motionlab/` ke `~/.claude/skills/`, lalu `npm run setup` di folder `engine/`.

### Claude.ai / desktop app (mode paket produksi saja)
Zip folder `skills/ms-motionlab/` (tanpa `node_modules`), upload di Settings → Capabilities → Skills.

## Isi
```
.claude-plugin/            marketplace.json + plugin.json
skills/ms-motionlab/
  SKILL.md                 alur utama + aturan konten
  references/              render-engine, genre-presets, prompt-gambar-video,
                           editing-audio-retensi, genre-horor-mitos-nusantara
  engine/                  render.mjs + lib/anim.js + lib/lowpoly.js (Three.js)
  templates/
    lowpoly-3d/            contoh animasi serial 3D (karakter, desa, kamera)
    motion-2d/             contoh explainer edukasi (judul, poin, angka, gambar)
```

## Contoh prompt
- *"bikinin video edukasi 8 menit landscape tentang cara kerja vaksin"*
- *"render Shorts portrait 40 detik: 3 fakta unik Gunung Bromo"*
- *"bikin animasi 3D low-poly serial harian kayak video desa ini, episode 2"*
- *"video penjelasan blockchain bahasa Inggris buat penonton global"*
- *"paket produksi video horor sandekala, prompt buat Kling"*
- *"judul sama thumbnail aja buat video sejarah Majapahit"*
