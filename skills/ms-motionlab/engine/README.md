# MS MotionLab Engine

Render MP4 dari `scene.html` + `video.json` (narasi TTS, caption karaoke, musik, SFX, .srt).
Dokumentasi lengkap: `../references/render-engine.md`.

```bash
npm run setup                                   # sekali: install deps + Chromium
node render.mjs ../templates/motion-2d --preview --still 2,8   # cek frame
node render.mjs <folder-proyek> --format 9:16   # render final portrait
node render.mjs voices en-US                    # daftar suara TTS
```
