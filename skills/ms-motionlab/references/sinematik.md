# Standar Sinematik (wajib untuk semua render)

Video yang terasa "kaku" hampir selalu karena: kamera diam, gambar datar satu lapis, teks muncul begitu saja, warna polos, dan sunyi. Aturan di bawah ini **default**, jadi tetap dipakai walau user cuma menulis topik. User tidak perlu menulis "smooth", "kabut", atau "goyang kamera" di prompt.

## 1. Kamera selalu bergerak
- Tiap scene punya satu gerakan kamera (`data.move`): `push-in`, `pull-out`, `pan-left`, `pan-right`, `tilt-up`, `tilt-down`, `drift`, `handheld`, `orbit`. Kalau tidak diisi, template memilih bergiliran sesuai suasana. Dua scene berurutan jangan pakai gerakan yang sama.
- Semua gerak memakai easing (`inOutSine`, `outCubic`, `outExpo`). Tidak boleh linear dan tidak boleh berhenti mendadak.
- Goyangan handheld halus selalu aktif (`fx.shake`, `L.handheld`). Besarkan (`shake: 0.5–0.8`) di momen tegang.
- Variasi ukuran shot: `wide` (lokasi) → `medium` (tokoh) → `close` (emosi/detail). Jangan tiga shot sama berturut-turut.

## 2. Gambar berlapis (kedalaman)
Minimal 4 lapis dengan kecepatan parallax berbeda: langit → latar jauh → tengah (tokoh) → **latar depan gelap yang dekat** (rumput, ranting, bambu). Latar depan adalah kunci rasa "kamera sungguhan". Template `cinematic-2d` sudah melakukan ini otomatis.

## 3. Suasana (mood) = satu kata, semuanya ikut
Isi `"mood"` di `video.json`. Satu kata mengatur color grade, grain, vignette, kabut, partikel, kedip cahaya, letterbox, transisi, dan goyangan:

| mood | Untuk | Ciri |
|---|---|---|
| `horor` | horor, mitos, creepy | desaturasi hijau dingin, kabut rendah, debu, lampu berkedip, dip ke hitam |
| `misteri` | misteri, true crime, konspirasi | biru keunguan, kabut, transisi blur |
| `malam` | cerita malam, romantis sendu | biru tua, kunang-kunang |
| `hujan` | sedih, dramatis | hujan, petir acak |
| `epik` | sejarah, perang, motivasi | kontras tinggi, bara api, letterbox, zoom |
| `hangat` | cerita keluarga, kuliner, vlog, serial desa | sepia lembut, bokeh, light leak |
| `dokumenter` | fakta, biografi, sejarah ringan | netral, grain halus, debu |
| `sains` | edukasi, teknologi | bersih, titik cahaya biru, zoom |
| `ceria` | anak, iklan, tips ringan | saturasi tinggi, bokeh, whip |

Bisa ditimpa: `"fx": { "grain": 0.05, "letterbox": 0 }`.

## 4. Teks kinetik dan posisi
- Teks tidak pernah muncul begitu saja. Pakai preset `kinetic.js`: `rise`, `mask`, `blur`, `punch`, `slide`, `scale`, `type`, `glitch`, `fade`. Preset dipilih bergiliran per suasana kalau `text.style` kosong. Horor: `blur`/`glitch`/`mask`. Edukasi: `rise`/`mask`/`slide`.
- Urutan masuk bertahap: kicker → judul → garis → sub. Semuanya keluar halus sebelum pindah scene.
- Posisi (`text.position`): `upper` (default), `center` (hook dan penutup), `top`, `lower-third`, `left`, `right`, `top-left`, `bottom-left`. Semua sudah dalam area aman: atas ≥ 10%, samping ≥ 7%, bawah dikosongkan untuk caption.
- Teks di layar = kata kunci (2–5 kata), bukan salinan narasi. Narasi lengkap sudah ada di caption.
- Caption: `maxWords` 3–5 (portrait). Taruh caption di bawah tokoh (`bottom` 0.10–0.14 untuk `cinematic-2d`, karena tokoh ada di tengah layar).

## 5. Transisi bermakna
`data.transition`: `fade` (waktu berlalu), `dip` (ganti babak/tegang), `flash` (kejutan/jumpscare), `blur` (ingatan/mimpi), `zoom` (masuk lebih dalam), `whip` (energik), `cut` (cepat). Tidak diisi → ikut suasana.

## 6. Suara tidak pernah kosong
- `"ambience"`: `horor`, `malam` (jangkrik), `angin`, `hujan`, `drone`, `hangat`, `sains`, `epik`, `dokumenter`. Dibuat otomatis tanpa file, bebas royalti, dan mengecil sendiri saat narasi.
- `"autoSfx": true` → whoosh/hit otomatis di tiap transisi, petir di scene `lightning`.
- SFX sintetis per scene: `"sfx": [{ "synth": "heartbeat", "at": 1.2 }]`. Pilihan: `whoosh`, `whoosh-soft`, `hit`, `boom`, `riser`, `heartbeat`, `ding`, `pop`, `thunder`.
- Musik sendiri (`music.file`) tetap bisa, dicampur dengan ambience.
- Narasi horor: `rate` −5 s/d −10%, `pitch` −3 s/d −6Hz, `padding` 0.4–0.6 (jeda tegang). Edukasi/Shorts: `rate` +5 s/d +15%.

## 7. Ritme
- Shorts: ganti shot tiap 2–4 detik (satu kalimat pendek = satu scene). Long-form: 4–8 detik, dan ada reset perhatian tiap 30–60 detik (shot baru, transisi kuat, SFX).
- Ada satu momen hening/pelan sebelum puncak (scene pendek, kamera handheld, teks `blur`).

## 8. "Seperti nyata" (realistis)
Engine menggambar dengan kode, jadi gaya bawaannya ilustrasi sinematik (siluet berlapis dengan cahaya tepi). Untuk tokoh dan lokasi yang terlihat **nyata**:
1. Generate gambar per scene di tool AI (Midjourney, Imagen, Flux, Ideogram) memakai **style anchor** dan **character sheet** yang sama di setiap prompt (lihat `prompt-gambar-video.md`). Simpan di `img/01.jpg`, dst.
2. Tokoh dengan latar transparan (PNG) → `data.subjectImage`. Tokoh jadi lapisan terpisah yang bergerak parallax dan "bernapas" di depan latar.
3. Isi `data.image` untuk latar. Template menambahkan gerak kamera, kabut, partikel, grade, cahaya, dan transisi di atasnya, jadi foto diam pun terasa seperti footage.
4. Klip video AI (Kling/Veo/Runway) bisa dipakai sebagai referensi gaya atau diedit terpisah. Engine ini fokus pada gambar diam + gerak 2.5D.

Kalau user tidak punya gambar, pakai lokasi prosedural `cinematic-2d` dan katakan terus terang bahwa gayanya ilustrasi, bukan foto nyata.

## 9. Gaya modern (motion graphic) & hype
Untuk edukasi, explainer, data, dan promo, pakai template `modern-2d`. Standarnya:
- **Background tidak pernah diam**: `mesh`, `aurora`, `grid`, `dots`, `waves`, `shapes`, `network`, `notebook`, `spotlight`, `gradient`, `newsprint`, `lights`, `techgrid`. Boleh ganti per scene (`data.bg`) untuk reset perhatian.
- **Transisi grafis** bergiliran otomatis (`wipe`, `circle`, `slices`, `ink`, `diagonal`, `pixel`) atau dipilih per scene: `blinds`, `zoom`, `whip`, `push`, `glitch`, `flare`, `rgb`, `paper`, `fade`, `cut`.
- **Teks**: kata kunci di `highlight` jadi gradien + garis stabilo; kicker berbentuk pil kaca; isi berupa kartu kaca/chip/checklist yang muncul berurutan mengikuti narasi.
- **Data selalu animatif**: bar, hbar, line, donut, ring, pictogram, timeline, steps, checklist, compare, counter.
- **Karakter** menjelaskan sambil bergerak: pose (`explain`, `point-right`, `present-left`, `think`, `cheer`, `wave`, ...), ekspresi, kedip, lip-sync otomatis dari TTS. Pose berpindah mulus antar-scene.
- **Hype** (`"preset": "hype"`, terinspirasi reel promo olahraga): poster teks condensed menghentak dengan RGB split, foto user dengan zoom ramp, flare cahaya, kertas koran, cairan 3D mengkilap, lampu sorot di penutup.
- **Motion graphic 3D** (`data.three`): taruh satu objek 3D mengkilap per scene penting, misalnya judul 3D emas di hook, piala/medali untuk pencapaian, koin `Rp` untuk uang, globe untuk topik dunia, grafik batang 3D untuk data, kartu peta miring untuk lokasi, `shapes` di sekitar judul agar layar terasa hidup. Jangan di semua scene, cukup 2–4 per video supaya tetap istimewa.
- **Talking head / footage** (`layout: "host"` + `data.video`): presenter di tengah, dikelilingi teks neon, label kata bergantian, busur cahaya, stiker, dan lower third (terinspirasi reel explainer).

## Checklist sebelum kirim
- [ ] Tiap scene punya gerak kamera, tidak ada dua yang sama berturut-turut
- [ ] Ada lapisan depan/kedalaman dan suasana (`mood`) sesuai genre
- [ ] Teks kinetik, posisi aman, tidak menutup wajah/tokoh, tidak bertabrakan dengan caption
- [ ] Transisi sesuai makna, ambience dan SFX aktif, narasi tetap jelas (ambience di jeda ±10–12 dB di bawah suara)
- [ ] Still dicek di 5–8 titik + preview ditonton per bagian
