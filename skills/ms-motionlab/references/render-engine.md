# Render Engine (bikin MP4 langsung)

Engine di folder `engine/` skill ini. Alurnya: `scene.html` (Three.js / Canvas / CSS) digambar frame demi frame di Chromium headless → di-encode ffmpeg → dicampur narasi TTS + musik + SFX → caption karaoke otomatis + file `.srt`.

Kebutuhan: Node.js 18+, internet (suara TTS Microsoft Edge gratis + Google Fonts). ffmpeg & Chromium dipasang otomatis lewat npm.

## Setup
Kalau dipasang sebagai plugin, engine disiapkan otomatis saat sesi mulai (hook `SessionStart`, background, ±30 dtk pertama kali). Cek dulu: kalau `engine/node_modules` belum ada, jalankan salah satu:
```bash
bash <folder-plugin>/scripts/ensure-engine.sh    # versi plugin (dependensi tahan update)
cd <folder-skill>/engine && npm run setup         # versi manual
```
Kalau render gagal karena modul nggak ketemu, tunggu sebentar (install background mungkin masih jalan) atau jalankan `npm run setup`. Log install: `~/.claude/plugins/data/<plugin>/setup.log`.

## Alur kerja
1. Salin template ke folder kerja user (jangan render di dalam folder skill):
   - `templates/lowpoly-3d` → animasi 3D low-poly berkarakter (serial cerita, edukasi bertokoh, dunia kecil)
   - `templates/motion-2d` → motion graphic/explainer/listicle/kuis/slideshow gambar AI
   - `templates/cinematic-2d` → cerita sinematik 2.5D (horor, misteri, drama, sejarah, dokumenter): lokasi berlapis parallax, tokoh, sosok, gambar AI
2. Edit `video.json` (naskah per scene) dan `scene.html` (visual) sesuai brief.
3. Cek still dulu (murah): `node <engine>/render.mjs <proyek> --preview --still 2,8,15` → lihat PNG-nya pakai Read. Perbaiki komposisi, caption ketutup, objek kepotong.
4. Preview cepat (½ resolusi, 15 fps): `node <engine>/render.mjs <proyek> --preview`
5. Render final: `node <engine>/render.mjs <proyek>` → `<output>.mp4` + `<output>.srt`

Kecepatan: default pakai GPU (Mac M1 ±1 detik render per 1 detik video 1080p). Tanpa GPU otomatis pindah ke CPU (±6–8× lebih lambat); di CPU boleh `--workers 3` buat bagi kerja. Selalu cek still dulu, baru render.

Opsi lain: `--cpu` (paksa CPU), `--workers n`, `--format 16:9|9:16|1:1|4:5|4k`, `--from 10 --to 20` (render sebagian), `--out file.mp4`, `--no-tts` (tanpa suara, durasi diperkirakan dari jumlah kata).
Daftar suara: `node <engine>/render.mjs voices id-ID` (ganti locale sesuai bahasa).

## video.json
```jsonc
{
  "title": "Judul",
  "output": "nama-file",            // tanpa .mp4
  "format": "16:9",                 // atau width/height manual
  "fps": 30,
  "scene": "scene.html",
  "voice": "id-ID-ArdiNeural",      // id-ID-GadisNeural (wanita), en-US-AndrewNeural, dll.
  "rate": "+0%", "pitch": "+0Hz",   // tempo & nada suara
  "padding": 0.35,                  // jeda (dtk) setelah narasi tiap scene
  "captions": {                     // semua opsional
    "enabled": true, "maxWords": 6, "position": "bottom|center|top", "bottom": 0.22,
    "font": "'Montserrat', sans-serif", "weight": 900, "size": 0.062,   // size = fraksi lebar layar
    "color": "#fff", "highlight": "#ffd400", "stroke": true, "box": null, "uppercase": false, "karaoke": true
  },
  "music": { "file": "music.mp3", "volume": 0.18, "duck": true },   // otomatis mengecil saat ada narasi
  "mood": "horor",                  // preset efek film (lib/fx.js): horor|misteri|malam|hujan|epik|hangat|dokumenter|sains|ceria|none
  "fx": { "grain": 0.05 },          // opsional: timpa sebagian preset mood
  "ambience": "horor",              // audio suasana sintetis: horor|malam|angin|hujan|drone|hangat|sains|epik|dokumenter
                                    //   atau { "type": "hujan", "volume": 0.2, "duck": true }
  "autoSfx": true,                  // whoosh/hit otomatis di tiap transisi + petir di scene "lightning"
  "scenes": [
    {
      "id": "hook",
      "narration": "Teks yang dibacakan TTS.",
      "caption": "Opsional: teks caption beda dari narasi (false = tanpa caption)",
      "audio": "vo/hook.mp3",       // opsional: pakai rekaman/ElevenLabs sendiri, TTS dilewati
      "voice": "en-US-AvaNeural",   // opsional: suara beda per scene (dialog 2 tokoh)
      "duration": 4,                // opsional: paksa durasi; default = panjang narasi + padding
      "minDuration": 1.5,
      "sfx": [{ "file": "sfx/whoosh.mp3", "at": 0.1, "volume": 0.8 },
              { "synth": "heartbeat", "at": 1.2 }],   // sintetis: whoosh|whoosh-soft|hit|boom|riser|heartbeat|ding|pop|thunder
      "data": { }                   // bebas, diteruskan ke scene.html (shot, judul, gambar, dll.)
    }
  ]
}
```
Durasi tiap scene otomatis ngikut panjang suara, jadi visual selalu sinkron dengan narasi.

## Kontrak scene.html
```js
window.video = {
  async setup({ config, timeline, total, width, height, fps, preview }) { /* bangun dunia/elemen sekali */ },
  frame(t, ctx) { /* gambar keadaan pada detik t */ },
};
// ctx = { t, total, fps, width, height, scene, sceneIndex, local, progress, timeline, data }
// scene/data = isi scene aktif dari video.json; local = detik sejak scene mulai; progress = 0..1
```
Aturan wajib:
- **Deterministik**: semua gerak dihitung dari `t`/`local`. Dilarang `requestAnimationFrame`, `setTimeout`, `Date.now()`, `Math.random()` (pakai `seeded()` dari `anim.js`), video/CSS animation yang jalan sendiri.
- Ukuran ikut `width/height` (responsif, pakai `vmin`), supaya satu scene bisa dirender portrait maupun landscape.
- Caption digambar engine; jangan bikin caption sendiri. Sisakan area bawah ±20% (portrait) / ±12% (landscape) bebas dari teks penting.
- Aset lokal (gambar AI, model .glb, font) taruh di folder proyek dan panggil dengan path relatif.
- Library engine bisa di-import: `/_engine/lib/anim.js`, `/_engine/lib/lowpoly.js`, Three.js via importmap `"three": "/_engine/node_modules/three/build/three.module.js"`.

## Library
**`anim.js`**: `ease.*` (outCubic, outBack, outElastic, outBounce, inOutCubic, …), `lerp`, `clamp`, `remap`, `keyframes(keys, t)`, `seeded(seed)`, `wobble(t)`, `inOut(local, dur)` (fade masuk/keluar), `typewriter(text, local)`.

**`lowpoly.js`** (Three.js): `createStage`, `terrain`, `ground`, `path`, `tree`, `pine`, `mountain`, `cloud`, `rock`, `scatter`, `house`, `post`, `fence`, `signboard(text)`, `textTexture`, `character({skin, shirt, pants, hat:'peci'|'cap'|'hijab'|'hair'|'none', mustache, sarong, scale})`, `pose(ch, t, {talk, wave, point, hammer, walk, lookX})`, `cameraPath(camera, keys, t)`, `orbit`, `buildIn(obj, p)`.
Butuh objek lain? Susun dari primitif Three.js (Box/Cylinder/Cone/Icosahedron + `flatShading`) atau muat model `.glb` gratis (Poly Pizza, Kenney — cek lisensi) dengan `GLTFLoader` dari `/_engine/node_modules/three/examples/jsm/loaders/GLTFLoader.js`.

**`fx.js`** (efek film, untuk template apa pun termasuk Three.js): `createFX({ mood, target })` → `fx.frame(t, ctx)` mengurus color grade, grain, vignette, kabut, partikel (`dust`, `embers`, `rain`, `snow`, `ash`, `fireflies`, `bokeh`, `dots`), kedip cahaya, petir, light leak, letterbox, transisi `dip`/`flash`/`blur`, buka dari hitam dan tutup ke hitam. Mengembalikan `{ shake }` untuk kamera. Helper: `cameraMove(move, local, dur, {zoom})`, `shake(t, amount)`, `flickerAt(t, strength)`, `MOODS`, `MOVES`.
Urutan lapisan (z-index): scene < 20 kabut < 30 partikel < 40 tint < **50 teks kamu** < 60 vignette < 70 grain < 80 letterbox < 90 transisi < caption.

**`kinetic.js`** (teks): `textBlock(parent, text, {cls, by:'word'|'char'})`, `animateText(el, preset, local, dur, {delay})` dengan preset `rise|mask|blur|punch|slide|scale|type|glitch|fade` (masuk bertahap + keluar halus otomatis), `place(box, position)` posisi aman `upper|center|top|lower-third|left|right|top-left|bottom-left`, `PRESETS_BY_MOOD`.

**`lowpoly.js`** tambahan: `createStage({ mood: 'siang'|'pagi'|'senja'|'malam'|'horor'|'mendung' })` untuk suasana cahaya, `handheld(camera, t, amount)` setelah `cameraPath`.

## Template cinematic-2d (data per scene)
```jsonc
"data": {
  "set": "desa",            // desa|sawah|hutan|bambu|kota|gunung|laut|jalan|ruang
  "time": "senja",          // senja|malam|siang|subuh|mendung
  "shot": "medium",         // wide|medium|close (zoom otomatis ke subjek)
  "move": "push-in",        // gerak kamera; kosong = bergiliran sesuai mood
  "transition": "dip",      // fade|dip|flash|blur|zoom|whip|cut; kosong = ikut mood
  "subject": "anak",        // anak|orang|sosok|none (+ subjectX -1..1, subjectColor "#7a1f1f", reveal detik munculnya sosok)
  "landmark": "beringin",   // pohon besar ikonik (+ landmarkX)
  "fg": "grass",            // latar depan: grass|branches|none (default sesuai lokasi)
  "image": "img/03.jpg",    // opsional: latar gambar AI (lokasi prosedural diganti)
  "subjectImage": "img/raka.png", // opsional: tokoh PNG transparan sebagai lapisan parallax
  "shake": 0.6, "flicker": 0.3, "lightning": true, "lightningAt": 0.2, "fog": 1,
  "text": { "kicker": "MITOS SUNDA", "title": "Sandekala", "sub": "…", "rule": true,
            "value": 2329, "prefix": "", "suffix": " m", "items": ["…"],
            "style": "blur", "position": "center", "hold": 3 }
}
```

## Memakai gambar/klip dari tool AI
Generate gambar per scene (Midjourney/Imagen/Ideogram), simpan di `proyek/img/`. Untuk cerita: template `cinematic-2d` dengan `data.image` (latar) + `data.subjectImage` (tokoh PNG transparan) → gerak kamera 2.5D, kabut, partikel, grade, transisi di atasnya. Untuk explainer: `data.image` di `motion-2d` → Ken Burns.

## Checklist QA sebelum kirim
- [ ] Still di 3–5 titik dicek: subjek kelihatan, nggak kepotong, caption nggak nutup wajah/teks
- [ ] Nggak ada error halaman di log render
- [ ] Pelafalan TTS benar (istilah asing ditulis fonetik di `narration`, versi asli di `caption`)
- [ ] Durasi sesuai platform; hook ada di 3 detik pertama
- [ ] Loudness ±−14 LUFS (otomatis), musik nggak nutup suara
- [ ] File `.mp4` + `.srt` dikirim ke user (SendUserFile kalau tersedia)
