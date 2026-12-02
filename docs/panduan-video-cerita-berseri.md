# Panduan Video Cerita Berseri (Part 1, 2, 3, …) dengan MS MotionLab

Untuk konten cerita bersambung di YouTube, Shorts, TikTok, atau Reels, memakai template `cartoon-story` (tokoh kartun + dialog), `cinematic-2d` (cerita narasi/siluet), atau `modern-2d` (karakter vektor).
Prinsipnya: **siapkan sekali di awal (tokoh, latar, aturan cerita), lalu tiap part cukup menulis naskah dan render.**

---

## 1. Tentukan format seri

| Pilihan | Durasi per part | Jumlah part | Cocok untuk |
|---|---|---|---|
| **Long-form** (YouTube 16:9) | 6–12 menit | 3–6 part per musim | Cerita horor/drama yang punya banyak babak |
| **Shorts berseri** (9:16) | 60–90 detik | 5–15 part | TikTok/Shorts/Reels, penonton datang tiap hari |
| **Gabungan** | Long-form + 2–3 Shorts potongan tiap part | Sama dengan long-form | Shorts jadi trailer yang menarik penonton ke video panjang |

Aturan tiap part:
- Satu part = **satu masalah utama** yang selesai atau memuncak di part itu.
- **Selalu ditutup cliffhanger** (pertanyaan menggantung, sosok baru muncul, rahasia terbuka setengah).
- Part 2 dan seterusnya dibuka dengan **rekap 10–20 detik** ("Sebelumnya…").
- Part terakhir menutup semua pertanyaan besar. Boleh ada twist kecil untuk musim berikutnya.

---

## 2. Story bible (dibuat sekali, dipakai semua part)

Tulis di `seri/bible.md`. Ini "kitab" supaya tokoh, logat, dan aturan dunia tidak berubah antar-part.

```
JUDUL SERI   : Gang Buntu
LOGLINE      : Anak iseng yang menjahili adiknya malah terjebak di gang yang tak berujung.
GENRE / TEMA : horor komedi keluarga / jangan bohong ke saudara
FORMAT       : YouTube 16:9, 8 menit per part, 4 part + 2 Shorts per part
GAYA VISUAL  : kartun anime semi-realis, latar foto dengan filter ilustrasi
BAHASA       : Indonesia santai, logat Jawa Timuran

TOKOH
- Raka  | 14 th | rambut acak, kaos hitam bergambar, celana pendek biru | jahil, sayang adik diam-diam
          suara: Ardi, pitch +12Hz, rate +8% | warna caption #8fb4ff
- Sari  | 7 th  | rambut kuncir dua, kaos pink, rok ungu | cengeng, keras kepala, suka jajan
          suara: Gadis, pitch +28Hz, rate +6% | warna caption #ff9ec4
- Ibu   | 40 th | daster batik, rambut dicepol | galak tapi lucu
          suara: Gadis, pitch -4Hz
- Nenek | ?     | rambut putih disanggul, kebaya kusam, tanpa alas kaki | bicara pelan & serak
          suara: Gadis, pitch -14Hz, rate -25%

LOKASI       : rumah (teras, ruang tamu), warung, gang samping rumah kosong, pos ronda
ATURAN DUNIA : gang hanya "berubah" setelah maghrib; nenek tidak pernah menyentuh orang;
               siapa pun yang berbohong akan tersesat lebih lama
ALUR MUSIM   :
  Part 1  Pindah rumah, rebutan uang kembalian, Raka menjahili Sari → Raka tersesat (cliff: nenek muncul)
  Part 2  Nenek bicara, Raka mencoba kabur 3 kali → (cliff: Sari ikut masuk gang mencari kakaknya)
  Part 3  Kakak-adik terpisah di gang, Raka mengaku salah → (cliff: rumah kosong terbuka)
  Part 4  Rahasia nenek (flashback), mereka keluar, twist: gang itu sebenarnya buntu
```

---

## 3. Struktur folder proyek

Tokoh dan latar disimpan **satu kali** di folder seri, lalu tiap part menautkannya (symlink). Kalau gambar tokoh diperbaiki, semua part ikut berubah.

```
seri-gang-buntu/
  bible.md                 ← story bible
  kontinuitas.md           ← catatan keadaan cerita di akhir tiap part
  tokoh/                   ← dipakai semua part
    raka/  pose-diam.png, pose-nunjuk.png, wajah-senang-tutup.png, …
    sari/  …
    nenek/ …
  latar/                   ← teras.jpg, gang.jpg, warung.jpg, …
  cast.json                ← konfigurasi tokoh + suara (disalin ke tiap part)
  part-01/
    scene.html             ← salinan dari templates/cartoon-story
    video.json
    tokoh -> ../tokoh      ← symlink
    latar -> ../latar      ← symlink
  part-02/ …
```

Membuat part baru:
```bash
cp -R part-01 part-02 && cd part-02 && rm -rf .build *.mp4 *.srt still-*.png
```
Membuat symlink (sekali, kalau belum):
```bash
ln -s ../tokoh tokoh && ln -s ../latar latar
```

**`cast.json` harus sama persis di semua part** (folder, suara, pitch, rate, nama, warna). Ini yang menjaga suara tokoh tidak berubah.

---

## 4. Bahan yang disiapkan (sekali di awal)

| Bahan | Jumlah minimal | Cara bikin |
|---|---|---|
| Gambar tokoh utama | 3–5 pose + 4–6 ekspresi × (tutup, buka, kedip) ≈ 15–25 PNG per tokoh | AI image + hapus latar. Langkahnya di `skills/ms-motionlab/references/prompt-gambar-video.md` bagian "Tokoh puppet" |
| Gambar tokoh pendukung | 1–2 pose + 2–3 ekspresi | Sama |
| Latar | 1 gambar per lokasi, ditambah versi siang/malam kalau perlu | Foto sendiri atau AI image tanpa orang |
| Thumbnail template | 1 desain dengan tempat nomor part | Canva atau Photoshop |
| (Opsional) rekaman suara | Per baris dialog | HP, voice actor, atau ElevenLabs → isi `audio` di baris |

Tips konsistensi gambar AI:
- Simpan **prompt character sheet** dan **gambar acuan** di `tokoh/<nama>/acuan/`. Setiap gambar baru selalu dibuat dari acuan itu.
- Ekspresi baru dibuat dengan **edit sebagian wajah** dari kepala yang sama, bukan generate ulang.
- Kalau di tengah seri butuh pose baru (misalnya `pose-lari.png`), buat dari gambar acuan yang sama, dengan ukuran kanvas yang sama.

---

## 5. Alur kerja tiap part

| Langkah | Yang dikerjakan | Hasil |
|---|---|---|
| 1. Outline part | Ambil baris alur dari bible + isi `kontinuitas.md` part sebelumnya | 5–8 babak singkat |
| 2. Naskah | Dialog per baris: siapa, teks, ekspresi, aksi. Rekap di awal, cliffhanger di akhir | Naskah siap |
| 3. `video.json` | Naskah diubah jadi `scenes` + `lines`, dengan latar, grade, dan shot per scene | File proyek |
| 4. Cek still | 6–10 titik: tokoh tidak tertutup caption, ekspresi benar, warna sesuai suasana | Perbaikan |
| 5. Preview | `--preview`: dengarkan dialog, cek tempo & jeda | Perbaikan |
| 6. Render final | Untuk long-form, render per bagian dulu (`--from/--to`) | `.mp4` + `.srt` |
| 7. Packaging | Judul, deskripsi, thumbnail, tag, playlist, end screen | Siap upload |
| 8. Catat kontinuitas | Tulis keadaan cerita di akhir part ke `kontinuitas.md` | Bekal part berikutnya |

Perintah render (dari folder part):
```bash
node <engine>/render.mjs . --preview --still 3,15,40,90,200,400
```
```bash
node <engine>/render.mjs . --preview
```
```bash
node <engine>/render.mjs .
```

---

## 6. Struktur naskah per part

**Long-form (±8 menit)**
| Bagian | Waktu | Isi |
|---|---|---|
| Rekap | 0:00–0:20 | Narator + potongan adegan penting part sebelumnya (shot `wide`, grade `flashback`) |
| Hook | 0:20–0:40 | Langsung ke momen menegangkan atau lucu dari part ini |
| Babak 1 | ±2 menit | Situasi + dialog ringan (komedi, `grade: hangat`) |
| Babak 2 | ±3 menit | Masalah memburuk; ada 2–3 kejutan kecil (`grade: sore`/`malam`) |
| Puncak | ±1,5 menit | Konfrontasi (`grade: horor`, `shot: close`, `cam: speaker`, SFX) |
| Cliffhanger | ±20 detik | Pertanyaan menggantung, lalu teks "BERSAMBUNG…" |
| CTA | ±10 detik | "Part selanjutnya…" + ajakan subscribe |

**Shorts berseri (60–90 detik)**
| Bagian | Waktu | Isi |
|---|---|---|
| Rekap kilat | 0–3 dtk | Satu kalimat: "Raka masih terjebak di gang…" |
| Kejadian inti | 3–70 dtk | Satu adegan dialog, ganti shot tiap 2–4 detik |
| Cliffhanger | 70–85 dtk | Potong tepat di momen tegang |
| Teks penutup | 2 dtk | "PART 4 →" |

Aturan menulis dialog:
- Satu baris = satu kalimat pendek (maksimal ±12 kata), supaya mulut dan caption enak diikuti.
- Narator hanya untuk rekap, pindah waktu/tempat, dan penutup. Sisanya dialog.
- Selipkan humor di babak awal, justru supaya bagian seramnya terasa lebih seram.
- Ekspresi dan aksi ditulis di tiap baris (`expr`, `action`). Inilah yang membuat tokoh terlihat hidup.

---

## 7. Contoh `video.json` part (dipotong)

```jsonc
{
  "title": "Gang Buntu – Part 2: Nenek di Ujung Gang",
  "output": "gang-buntu-part-02",
  "format": "16:9",
  "scene": "scene.html",
  "ambience": "horor",
  "autoSfx": true,
  "bgStyle": "ilustrasi",
  "cast": { "…": "salin dari cast.json" },
  "scenes": [
    { "id": "rekap", "data": { "bg": "latar/teras.jpg", "grade": "flashback", "shot": "wide", "characters": ["raka", "sari"],
        "text": { "kicker": "SEBELUMNYA", "title": "GANG BUNTU", "position": "top" } },
      "lines": [{ "who": "narator", "text": "Raka menjahili adiknya, dan sekarang dia sendiri yang terjebak di gang itu." }] },

    { "id": "hook", "data": { "bg": "latar/gang.jpg", "grade": "horor", "shot": "close", "cam": "speaker", "characters": ["raka", "nenek"] },
      "lines": [
        { "who": "nenek", "text": "Cu... cari pentol, ya?", "expr": "netral" },
        { "who": "raka", "text": "Nenek... siapa?", "expr": "takut", "action": "kaget", "sfx": [{ "synth": "heartbeat" }] }
      ] },

    { "id": "bersambung", "data": { "bg": "latar/gang.jpg", "grade": "horor", "shot": "wide", "transition": "dip",
        "text": { "title": "BERSAMBUNG...", "sub": "Part 3 segera", "position": "center" } },
      "lines": [{ "who": "narator", "text": "Dan dari ujung gang, terdengar suara Sari memanggil kakaknya." }] }
  ]
}
```

---

## 8. Cara meminta ke Claude (per part)

```
Buatkan Part 2 seri "Gang Buntu".
- Bible: seri-gang-buntu/bible.md
- Kontinuitas: seri-gang-buntu/kontinuitas.md (akhir Part 1)
- Alur Part 2: nenek bicara, Raka mencoba kabur 3 kali, cliffhanger: Sari ikut masuk gang
- Format: 16:9, ±8 menit, template cartoon-story, tokoh & latar sudah ada di folder seri
- Tambahan: 2 Shorts 9:16 dari momen paling seram & paling lucu
Tulis naskah dulu, tunggu persetujuanku, baru render.
```

Claude akan menulis naskah → kamu setujui atau revisi → Claude membuat `video.json`, mengecek still, render preview, render final, lalu membuat packaging.

---

## 9. Catatan kontinuitas (`kontinuitas.md`)

Isi di akhir setiap part, supaya part berikutnya tidak salah:
```
## Akhir Part 1
- Waktu: malam pertama, ±19.30
- Raka: di gang, memegang token listrik, uang kembalian sisa 10 ribu, takut
- Sari: di rumah, menangis, belum tahu kakaknya hilang
- Nenek: baru muncul di bawah lampu, belum bicara
- Benda penting: lampu jalan berkedip, rumah kosong nomor 13
- Pertanyaan terbuka: siapa nenek itu? kenapa gang tidak berujung?
```

---

## 10. Packaging seri

- **Judul**: `Gang Buntu – Part 2: Nenek di Ujung Gang | Kartun Horor`. Nama seri di depan, nomor part, lalu subjudul yang membuat penasaran.
- **Thumbnail**: desain sama untuk semua part (warna, posisi teks), hanya adegan dan nomor part yang berganti. Satu wajah ekspresif + 2–3 kata.
- **Deskripsi**: 2 baris pertama berisi hook, lalu tautan ke part sebelumnya & playlist, chapter (0:00 Rekap, …), dan disclaimer "cerita fiksi".
- **Playlist**: satu playlist per seri, urut Part 1 → terakhir.
- **End screen**: arahkan ke part berikutnya (atau playlist kalau part berikutnya belum terbit).
- **Pinned comment**: pertanyaan yang memancing tebakan ("Menurut kalian, nenek itu siapa?").
- **Jadwal**: konsisten (misalnya long-form tiap Jumat, Shorts tiap hari). Umumkan jadwal di akhir video.
- **Shorts**: potong 2–3 momen terkuat tiap part dengan teks "Part lengkap di channel" dan tautan ke video panjang.

---

## 11. Checklist sebelum upload

- [ ] Rekap di awal (part 2+) dan cliffhanger di akhir
- [ ] Tokoh, suara, warna caption sama dengan part sebelumnya (`cast.json` tidak berubah)
- [ ] Kontinuitas cocok (waktu, baju, benda, luka, lokasi)
- [ ] Still dicek; caption tidak menutup wajah; grade sesuai suasana
- [ ] Audio jelas, ambience tidak menutup dialog
- [ ] Judul, thumbnail, deskripsi, playlist, end screen siap
- [ ] `kontinuitas.md` sudah diperbarui
- [ ] Centang "Altered or synthetic content" di YouTube kalau visual/suara AI terlihat realistis

---

## 12. Hak cipta & etika

- Cerita, nama tokoh, dan desain harus **orisinal**. Boleh terinspirasi gaya kreator lain, tapi jangan menyalin alur, tokoh, atau ciri khasnya.
- Jangan pakai karakter, logo, musik, atau kostum milik pihak lain (anime, film, merek).
- Horor tetap atmosferik, tanpa gore. Jangan centang "Made for Kids" untuk konten horor.
- Fiksi ditandai fiksi; jangan diklaim "kisah nyata" kalau bukan.

---

## Perkiraan waktu

| Pekerjaan | Pertama kali | Part berikutnya |
|---|---|---|
| Bible + gambar tokoh & latar | 1–2 hari | – (pakai ulang) |
| Naskah per part | 1–2 jam | 1–2 jam |
| `video.json` + cek still + preview | 1 jam | 30–60 menit |
| Render final 8 menit (Mac M1) | ±10–20 menit | Sama |
| Packaging | 30 menit | 15–30 menit |
