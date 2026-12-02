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
   - `templates/modern-2d` → **motion graphic modern** (edukasi, explainer, data, karakter 2D, dialog) dan `"preset": "hype"` untuk promo/event/olahraga
   - `templates/motion-2d` → explainer klasik sederhana/slideshow gambar AI
   - `templates/cinematic-2d` → cerita sinematik 2.5D (horor, misteri, drama, sejarah, dokumenter): lokasi berlapis parallax, tokoh, sosok, gambar AI
   - `templates/cartoon-story` → kartun bertokoh dengan dialog: tokoh "wayang potongan" dari gambar AI (pose + wajah) yang bicara, berkedip, berganti pose & ekspresi
2. Edit `video.json` (naskah per scene) dan `scene.html` (visual) sesuai brief.
3. Cek still dulu (murah): `node <engine>/render.mjs <proyek> --preview --still 2,8,15` → lihat PNG-nya pakai Read. Perbaiki komposisi, caption ketutup, objek kepotong.
4. Preview cepat (½ resolusi, 15 fps): `node <engine>/render.mjs <proyek> --preview`
5. Render final: `node <engine>/render.mjs <proyek>` → `<output>.mp4` + `<output>.srt`

Kecepatan: default pakai GPU (Mac M1 ±1 detik render per 1 detik video 1080p). Tanpa GPU otomatis pindah ke CPU (±6–8× lebih lambat); di CPU boleh `--workers 3` buat bagi kerja. Selalu cek still dulu, baru render.

Opsi lain: `--cpu` (paksa CPU), `--workers n`, `--format 16:9|9:16|1:1|4:5|4k`, `--from 10 --to 20` (render sebagian), `--out file.mp4`, `--no-tts` (tanpa suara, durasi diperkirakan dari jumlah kata), `--check-assets` (daftar gambar/audio yang dipakai video.json tapi belum ada; exit 1 kalau ada yang wajib), `--prompt-pack [file]` (tulis `prompts-gambar.md`, lihat template cartoon-story).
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

### Mode dialog (`lines`)
Untuk cerita bertokoh, ganti `narration` dengan `lines`: beberapa baris dari tokoh berbeda dalam satu scene. Tiap baris dapat TTS sendiri, diputar berurutan, dan durasi scene mengikuti total dialog.
```jsonc
"lineGap": 0.3,                       // jeda antar-baris (dtk), bisa ditimpa per baris dengan "gap"
"cast": {                             // suara + label caption per tokoh (di modern-2d juga tampilan karakter)
  "ibu":  { "voice": "id-ID-GadisNeural", "pitch": "-4Hz", "name": "Ibu", "color": "#ffb36b" },
  "raka": { "voice": "id-ID-ArdiNeural", "pitch": "+12Hz", "rate": "+8%", "name": "Raka" },
  "sari": { "voice": "id-ID-GadisNeural", "pitch": "+28Hz", "rate": "+6%", "name": "Sari" }
},
"scenes": [{
  "id": "token", "data": { "characters": ["ibu", "raka"] },
  "lines": [
    { "who": "ibu",  "text": "Raka! Beliin token dulu.", "expr": "serious", "action": "point-right" },
    { "who": "raka", "text": "Bentar to, Bu.", "expr": "neutral", "action": "shrug", "sfx": [{ "synth": "pop" }] },
    { "who": "narator", "text": "Raka lalu punya ide jahil." }       // "narator" atau tokoh tanpa cast = suara utama
  ]
}]
```
- Per baris: `who`, `text`, `expr`, `action`, `voice`/`rate`/`pitch` (timpa cast), `audio` (rekaman sendiri), `caption` (teks beda / `false`), `gap`, `sfx` (waktu relatif ke awal baris).
- Indonesia baru punya dua suara Edge (`id-ID-ArdiNeural` pria, `id-ID-GadisNeural` wanita). Bedakan tokoh dengan `pitch` (anak +20…+30Hz, remaja +8…+14Hz, orang tua −4…−12Hz) dan `rate`.
- Caption diberi label nama pembicara (warna dari `cast[who].color`); matikan dengan `"captions": { "speakers": false }`. Label juga masuk ke `.srt`.
- Hening di ekor file TTS dibuang, jadi obrolan terasa rapat. Tambah `gap` untuk jeda dramatis.
- `scene.html` menerima `data.lines` = `[{ who, text, start, end, expr, action, words }]` (detik relatif ke awal scene) untuk menggerakkan tokoh. `modern-2d` sudah memakainya: layout otomatis `talk`, tokoh diambil dari `who` kalau `characters` kosong, mulut hanya bergerak di pembicara, ekspresi/pose ikut baris terakhir tokoh itu, pendengar menoleh ke pembicara.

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
- Library engine bisa di-import: `/_engine/lib/anim.js`, `/_engine/lib/lowpoly.js`, `/_engine/lib/modern.js`, `/_engine/lib/character.js`, `/_engine/lib/viz.js`, Three.js via importmap `"three": "/_engine/node_modules/three/build/three.module.js"`.

## Library
**`anim.js`**: `ease.*` (outCubic, outBack, outElastic, outBounce, inOutCubic, …), `lerp`, `clamp`, `remap`, `keyframes(keys, t)`, `seeded(seed)`, `wobble(t)`, `inOut(local, dur)` (fade masuk/keluar), `typewriter(text, local)`.

**`lowpoly.js`** (Three.js): `createStage`, `terrain`, `ground`, `path`, `tree`, `pine`, `mountain`, `cloud`, `rock`, `scatter`, `house`, `post`, `fence`, `signboard(text)`, `textTexture`, `character({skin, shirt, pants, hat:'peci'|'cap'|'hijab'|'hair'|'none', mustache, sarong, scale})`, `pose(ch, t, {talk, wave, point, hammer, walk, lookX})`, `cameraPath(camera, keys, t)`, `orbit`, `buildIn(obj, p)`.
Butuh objek lain? Susun dari primitif Three.js (Box/Cylinder/Cone/Icosahedron + `flatShading`) atau muat model `.glb` gratis (Poly Pizza, Kenney — cek lisensi) dengan `GLTFLoader` dari `/_engine/node_modules/three/examples/jsm/loaders/GLTFLoader.js`.

**`fx.js`** (efek film, untuk template apa pun termasuk Three.js): `createFX({ mood, target })` → `fx.frame(t, ctx)` mengurus color grade, grain, vignette, kabut, partikel (`dust`, `embers`, `rain`, `snow`, `ash`, `fireflies`, `bokeh`, `dots`), kedip cahaya, petir, light leak, letterbox, transisi `dip`/`flash`/`blur`, buka dari hitam dan tutup ke hitam. Mengembalikan `{ shake }` untuk kamera. Helper: `cameraMove(move, local, dur, {zoom})`, `shake(t, amount)`, `flickerAt(t, strength)`, `MOODS`, `MOVES`.
Urutan lapisan (z-index): scene < 20 kabut < 30 partikel < 40 tint < **50 teks kamu** < 60 vignette < 70 grain < 80 letterbox < 90 transisi < caption.

**`kinetic.js`** (teks): `textBlock(parent, text, {cls, by:'word'|'char'})`, `animateText(el, preset, local, dur, {delay})` dengan preset `rise|mask|blur|punch|slide|scale|type|glitch|fade` (masuk bertahap + keluar halus otomatis), `place(box, position)` posisi aman `upper|center|top|lower-third|left|right|top-left|bottom-left`, `PRESETS_BY_MOOD`.

**`lowpoly.js`** tambahan: `createStage({ mood: 'siang'|'pagi'|'senja'|'malam'|'horor'|'mendung' })` untuk suasana cahaya, `handheld(camera, t, amount)` setelah `cameraPath`.

**`modern.js`** (gaya modern): `PALETTES` (`edu`, `neon`, `ocean`, `sunset`, `forest`, `royal`, `mono`, `fire`, `sport`, `promo`, terang: `candy`, `pastel`, `paper`), `palette(nama|objek)`, `applyTheme(P)` (CSS var `--bg1 --bg2 --c1..--c4 --text --ink --glass --soft`), `createBackground(el, {style, palette})` → `.frame(t, cam)`, `createTransitions({palette, root, defaultType})` → `.frame(ctx)`, `createConfetti`, `createLiquid` (cairan 3D), `marker(kata, p)` (garis stabilo), `newsprintURL()`, `rgba`, `shade`. Background: `mesh`, `aurora`, `grid`, `dots`, `waves`, `shapes`, `network`, `notebook`, `spotlight`, `gradient`, `newsprint`, `lights`, `techgrid`.

**`character.js`** (karakter 2D SVG ber-rig): `createCharacter({skin, hair, hairColor, outfit, shirt, pants, skirt, glasses, mustache, tie, accent, scale})` → `{el, frame(t, {action, expression, talk, prev, local, facing, lookX, lookY})}`. `talk: true` = lip-sync otomatis dari waktu kata TTS. `CAST` siap pakai: `guru`, `siswa`, `siswi`, `ilmuwan`, `bapak`, `ibu`, `anak`, `kreator`, `pemuda`, `pemudi`. `SKIN`: `terang`, `kuning`, `sawo`, `coklat`, `gelap`.
- hair: `short`, `long`, `bun`, `curly`, `ponytail`, `spiky`, `bald`, `hijab`, `peci`, `cap` · outfit: `shirt`, `kemeja`, `hoodie`, `coat` (jas lab), `batik`, `jacket`
- action: `idle`, `talk`, `explain`, `wave`, `point-left/right`, `present-left/right`, `think`, `cheer`, `shrug`, `walk`, `clap`, `hips`, `thumbs`, `write`
- expression: `neutral`, `happy`, `excited`, `surprised`, `sad`, `think`, `serious`, `wink`

**`viz.js`** (chart animatif): `createViz(spec, palette)` → `{el, frame(local, dur)}`. `type`: `bar`, `hbar`, `line`, `donut`, `ring`, `pictogram`, `timeline`, `steps`, `checklist`, `compare`, `counter`. Opsi umum: `items`, `prefix`, `suffix`, `decimals`, `max`, `delay`.

**`mg3d.js`** (motion graphic 3D, Three.js): lapisan 3D transparan di atas background, di bawah teks. Semua objek dibuat procedural (tanpa file model), mengkilap dengan pantulan lingkungan dan lampu sewarna palet. `createMG3D(el, {palette})` → `preload(specs)`, `set(spec|null)`, `frame(t, local, dur)`. Di template modern-2d cukup isi `data.three` (lihat di bawah).

## Template modern-2d
Tingkat `video.json`:
```jsonc
"preset": "hype",            // opsional: hype (promo/event/olahraga) | clean; preset mengisi palette, transition, fx, background, font judul
"palette": "ocean",          // nama palet modern.js, atau "theme": { "colors": [...4 warna], "font": "Poppins" }
"background": "mesh",        // background default (bisa ditimpa per scene dengan data.bg)
"transition": ["wipe","circle","slices"],   // default bergiliran; per scene: data.transition
"mood": "none",              // efek film fx.js di atas (grain dll.), default none (bersih)
"cast": { "guru": { "shirt": "#ffd166" }, "budi": { "hair": "spiky", "outfit": "hoodie", "shirt": "#7b5cff" } },  // id dari CAST atau baru
"liquidColor": "#a855f7",
"captions": { "bottom": 0.06 }   // landscape 0.06; portrait 0.14–0.2
```
Per scene `data` (umum): `layout`, `kicker`, `title`, `highlight` (kata/array kata yang disorot), `subtitle`, `emoji`, `bg`, `transition`, `move` (`ramp`, `push-in`, `drift`, …), `textStyle`, `character` / `characters`, `side` (`left`|`right`), `speaker`, `rgb` (aberasi kromatik di awal scene), `liquid`, `confetti`.

**Motion graphic 3D (`data.three`)**, bisa di layout apa pun: `"three": "trophy"` atau objek `{type, position, scale, color, at, ...}`. `position`: `center` (default), `upper`, `lower`, `left`, `right`. Teks layout otomatis bergeser menjauhi objek; di portrait `left`/`right` jadi `upper` (teks di bawah). Ukuran objek otomatis dibatasi agar tidak keluar layar.

| type | Opsi | Untuk |
|---|---|---|
| `text` | `text`, `metal` (emas/krom), `color`, `depth` | Judul 3D diekstrusi, huruf jatuh berputar satu-satu (hanya huruf Latin dasar; kosongkan `title` layout) |
| `trophy` | `color`, `spin` | Juara, pencapaian |
| `medal` | `image` (muka medali), `color` | Penghargaan, peringkat |
| `coin` | `text` (mis. `"Rp"`), `image` (logo), `spin` | Uang, harga, logo berputar |
| `globe` | – | Dunia, geografi, global |
| `bars` | `items` `{label, value, color}`, `prefix`, `suffix`, `max` | Grafik batang 3D tumbuh |
| `card` | `image`, `pins` `{label, x, y}` (-1..1) | Foto/peta miring 3D dengan label |
| `shapes` | `count`, `seed` | Bentuk abstrak mengambang di sekitar judul |
| `rings` | – | Teknologi, sains, atom |

**Video/footage sendiri (`data.video`)**: `"video": "clip/a.mp4"` atau `{src, start, duration, audio, speed}`. Engine mengekstrak frame sesuai waktu scene; `audio: true` memakai suara klip sebagai audio scene (talking head). `videoShade` (0–1) menggelapkan klip agar teks terbaca.

**Overlay (layout apa pun)**: `neon` `{lines, chevrons, position: top|upper|center|lower, color}` (teks neon berkedip menyala), `labels` `{items, position, color, at, gap}` (label kata bergantian), `arc` (busur cahaya; `true` atau warna), `sticker` (emoji/gambar `{src, x, y, size, rot, at}`), `lowerThird` `{title, sub}`, `frame` (bingkai di atas foto).

| layout | Data khusus | Untuk |
|---|---|---|
| `hero` | `emoji`, `kicker`, `title`, `highlight`, `subtitle` | Hook, judul bagian |
| `talk` | `character`/`characters` (maks 2), `speaker`, `bubble` | Karakter bicara dengan balon; dialog 2 tokoh (pakai `voice` per scene) |
| `bullets` | `items`: string atau `{icon, text}` | Poin berurutan |
| `cards` | `items`: `{icon, title, text, color}` (2–4) | Konsep berdampingan |
| `viz` | `viz`: spec viz.js | Data, siklus, langkah, timeline, perbandingan, checklist |
| `stat` | `value`, `prefix`, `suffix`, `label`, `decimals` | Satu angka besar |
| `tags` | `tags`: `{w, r, c}`, `labelAt` | Bedah kalimat/istilah berlabel |
| `quote` | `title` (kutipan), `subtitle` (sumber) | Kutipan |
| `media` | `image` | Gambar dalam kartu 3D + Ken Burns |
| `poster` | `lines`: string atau `{t, c, s, x, at}` (`c`: indeks warna, `"white"`, atau hex; `s`: skala), `align`, `position`, `image` | Tipografi poster menghentak (hype) |
| `photo` | sama dengan poster + `image` wajib, `pan` | Foto/still footage full layar + teks di samping subjek |
| `lockup` | `logos` (path gambar atau emoji), `lines`, `subtitle` | Pembuka/penutup acara, logo |
| `host` | `video` (talking head) atau `character`, plus overlay | Pembawa acara/presenter dengan motion graphic di sekitarnya |
| `gallery` | `images`, `columns`, `focus` (indeks), `focusAt` | Grid foto, lalu satu disorot |
| `outro` | `cta`, `ctaIcon`, karakter opsional | Ajakan follow + confetti |

Layout apa pun yang diberi `character` otomatis jadi dua kolom (karakter + isi). Pose karakter berpindah mulus kalau tokoh yang sama muncul di scene berikutnya. Contoh lengkap: `templates/modern-2d/video.json` (edukasi berkarakter), `video.dialog.json` (dialog antar-tokoh, mode `lines`), dan `video.hype.json` (promo).

## Template cartoon-story (kartun bertokoh + dialog)
Tokoh berupa gambar (bukan kode), jadi kualitasnya mengikuti gambar yang disiapkan. Contoh siap jalan: tokoh `raka` & `sari` + latar `teras`/`gang` (placeholder, ganti dengan gambar sendiri).

**Aset per tokoh** (folder `cast[id].folder`, default `tokoh/<id>`), PNG transparan, semua pose satu ukuran kanvas:
| File | Isi |
|---|---|
| `pose-<aksi>.png` | Badan penuh per pose. Wajib `pose-diam.png`; lainnya bebas nama (`nunjuk`, `pinggang`, `kaget`, `duduk`, …) |
| `wajah-<ekspresi>-tutup.png` | Potongan kepala (persegi), mulut tertutup. Wajib `wajah-netral-tutup.png` |
| `wajah-<ekspresi>-buka.png` | Sama, mulut terbuka (lip-sync). Opsional per ekspresi |
| `wajah-<ekspresi>-kedip.png` | Sama, mata tertutup (kedip otomatis). Opsional |
File yang tidak ada otomatis jatuh ke `diam` / `netral`. Wajah ditempel di atas kepala pose: atur `cast[id].face = { x, y, w }` (pusat & lebar, pecahan ukuran gambar pose; default `{ x: 0.5, y: 0.2, w: 0.6 }`), dan `faceAt: { "<aksi>": {…} }` kalau kepala bergeser di pose tertentu.

**video.json**
```jsonc
"charHeight": 0.66,          // tinggi tokoh (pecahan tinggi layar) di shot wide
"bgStyle": "ilustrasi",      // latar: ilustrasi (posterize + garis tepi, disarankan untuk foto) | asli
"cast": { "raka": { "folder": "tokoh/raka", "scale": 1, "voice": "id-ID-ArdiNeural", "pitch": "+12Hz", "name": "Raka", "color": "#8fb4ff",
                    "poses": { "point-right": "nunjuk" }, "expressions": { "happy": "senang" } } },   // alias opsional
"scenes": [{ "data": { "bg": "latar/teras.jpg", "grade": "hangat", "shot": "medium", "cam": "speaker", "move": "drift",
                       "characters": ["raka", { "id": "sari", "x": 0.4, "facing": -1 }], "text": { "kicker": "…", "title": "…" } },
             "lines": [{ "who": "raka", "text": "…", "expr": "jahil", "action": "nunjuk" }] }]
```
- `grade` per scene: `netral`, `hangat`, `ceria`, `sore`, `malam`, `horor`, `flashback`, `sedih` (horor/malam menambah kabut; tokoh di-grade lebih ringan dari latar supaya tetap terbaca). `fog` (0–1) dan `flicker` menimpa.
- `shot`: `wide` | `medium` | `close` | `extreme`. `cam: "speaker"` + `close` = kamera pindah ke tokoh yang sedang bicara; `focus: "<id>"` mengunci ke satu tokoh.
- Tokoh: `x` (-1 kiri … 1 kanan; default disebar otomatis), `facing` (1/-1, default saling berhadapan), `scale`, `action`/`expr` awal. `charScale` per scene.
- Gerak otomatis: napas, badan goyang saat bicara, kepala mengangguk, gemetar saat `takut`/`kaget`, hentakan kecil saat ganti pose, kedip acak, pendengar menoleh.

**Layar HP / chat (`data.phone`)**
Aplikasi chat generik (bukan tiruan aplikasi tertentu) untuk adegan pesan masuk/keluar. Baris dialog dengan `"chat"` otomatis jadi gelembung yang tersinkron dengan suaranya.
```jsonc
"data": { "phone": {
  "mode": "full",            // full (HP besar di tengah, latar blur) | side (HP di samping, tokoh tetap terlihat) | lock (layar kunci + notifikasi)
  "contact": "Saya", "avatar": "tokoh/bima/wajah-netral-tutup.png", "status": "",   // status default "online"; otomatis "mengetik…"
  "clock": "23.47", "date": "Kamis, 12 Maret",   // jam status bar / layar kunci, chip tanggal (false = tanpa chip)
  "theme": "dark",           // dark | light
  "continue": true,          // lanjutkan riwayat chat dari HP scene sebelumnya
  "x": 0.45, "scale": 1, "at": 0, "until": 8, "dim": 0.45, "blur": 0.5,
  "messages": [ { "side": "in", "text": "Aku udah di halte nih", "at": 1.2, "time": "07.02" },          // pesan tanpa suara
                { "side": "out", "text": "Siapa ini?", "at": 4, "typingFor": 1.5, "ticks": 1 } ] } },
"lines": [
  { "who": "bima2036", "chat": "in", "text": "Besok pagi jangan ke Halte Cempaka.", "chatTime": "23.47" },  // muncul saat suara mulai, didahului "mengetik…"
  { "who": "bima", "chat": "out", "text": "Siapa ini?", "ticks": 1, "readAfter": 2 },   // diketik di kolom input selama dibaca, terkirim di akhir baris
  { "who": "bima2036", "chat": "in", "reveal": "type", "deleted": 0.8, "text": "Kalau kamu ke halte itu, Ibu akan..." }
]
```
- `chat`: `in` (pesan masuk) | `out` (Bima mengetik). Baris chat tidak diberi caption (teksnya sudah di gelembung); paksa dengan `"caption": "…"`. Pengirim `in` tidak ikut muncul sebagai tokoh.
- `ticks`: `1` (terkirim) | `2` (sampai) | `"read"` (biru); `readAfter`: detik setelah terkirim berubah biru.
- `deleted`: berubah jadi "Pesan ini telah dihapus" (angka = detik setelah baris selesai). `reveal: "type"`: huruf muncul satu per satu selama dibaca. `typing`: lama indikator mengetik sebelum pesan masuk (default 0.9).
- Bunyi otomatis: `notif` (pesan masuk; `getar` di mode lock), `ketik` + `kirim` (pesan keluar). Matikan per baris dengan `"chatSound": false`, per pesan dengan `"sound": false`. SFX ini juga bisa dipakai manual: `{ "synth": "notif" }`.

**Bikin aset dengan Gemini (paket prompt)**
Engine tidak memanggil AI gambar; ia menyusun prompt yang tinggal ditempel ke aplikasi Gemini, lengkap dengan nama file tujuan.
```jsonc
"style": "Semi-realistic anime illustration, clean bold line art, soft painted shading",   // gaya, dipakai di semua prompt
"cast": { "raka": { "desc": "a 14-year-old Indonesian boy, messy black hair, black t-shirt, blue shorts, sandals", … } },
"backgrounds": { "latar/teras.jpg": "Front porch of a small house in an Indonesian housing complex, …" }
```
1. `node <engine>/render.mjs <proyek> --prompt-pack` → `prompts-gambar.md`: per tokoh (pose dulu, satu chat), lalu wajah (chat baru), lalu latar. Daftarnya diambil dari pose/ekspresi/latar yang benar-benar dipakai di `scenes`, warna/jam latar dari `grade`, rasio dari `format`. Tokoh diminta di **latar hijau chroma key** supaya bisa dihapus bersih. Centang ✅/⬜ menandai file yang sudah ada; jalankan ulang untuk memperbarui.
2. Generate di aplikasi Gemini, download semua ke satu folder (nama bebas), lalu impor:
   `node <engine>/render.mjs impor <proyek> <folder-download> --tokoh <id>` (latar: `--latar`, atau `--mulai <id-prompt>`). Tanpa `--ya` hanya menampilkan rencana pencocokan; dengan `--ya` diproses. File bernama id prompt (`bima-4.png`, `L2.jpg`) langsung cocok; sisanya urut waktu download mengisi baris kosong. Sumber dipindah ke `<folder>/_terpakai/`.
   - pose: latar hijau/putih dihapus (hijau = kunci global, sela lengan ikut hilang; putih = flood-fill dari tepi, `--lubang` untuk sela tertutup), watermark & bintik dibuang, semburat hijau dinetralkan, kanvas semua pose = kanvas `pose-diam` (lebar penuh sumber, tinggi dipangkas pas kaki).
   - `pose-diam`: kepala dideteksi → `cast.face` ditulis ke video.json dan `../cast.json`, lalu `wajah-acuan.png` + `wajah-netral-tutup.png` dibuat otomatis (bagian bawah leher dibuang supaya tidak menimpa badan pose lain).
   - wajah: latar dihapus, diselaraskan ke `wajah-acuan` (lebar kepala + puncak rambut), ukuran sama, leher dipotong.
   - latar: dipotong pas 1920×1080 (1080×1920 untuk format portrait), JPG.
   Tanpa impor: `node <engine>/render.mjs crop-wajah <proyek> <tokoh>` membuat `wajah-acuan.png` dari `pose-diam.png` yang sudah transparan.
3. `node <engine>/render.mjs <proyek> --check-assets` sebelum render: WAJIB (latar, `pose-diam`, `wajah-netral-tutup`) dan OPSIONAL (ada fallback) beserta scene pemakainya.
Yang tetap manual: copy-paste prompt ke Gemini dan download hasilnya.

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
Generate gambar per scene (Midjourney/Imagen/Ideogram), simpan di `proyek/img/`. Untuk cerita: template `cinematic-2d` dengan `data.image` (latar) + `data.subjectImage` (tokoh PNG transparan) → gerak kamera 2.5D, kabut, partikel, grade, transisi di atasnya. Untuk explainer: layout `media` di `modern-2d` (atau `data.image` di `motion-2d`) → Ken Burns. Untuk promo: layout `photo` dengan `"preset": "hype"`.

## Checklist QA sebelum kirim
- [ ] Still di 3–5 titik dicek: subjek kelihatan, nggak kepotong, caption nggak nutup wajah/teks
- [ ] Nggak ada error halaman di log render
- [ ] Pelafalan TTS benar (istilah asing ditulis fonetik di `narration`, versi asli di `caption`)
- [ ] Durasi sesuai platform; hook ada di 3 detik pertama
- [ ] Loudness ±−14 LUFS (otomatis), musik nggak nutup suara
- [ ] File `.mp4` + `.srt` dikirim ke user (SendUserFile kalau tersedia)
