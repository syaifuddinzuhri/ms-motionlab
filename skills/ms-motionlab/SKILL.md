---
name: ms-motionlab
description: MS MotionLab, studio video AI untuk YouTube, Shorts, TikTok, dan Reels, genre apa pun (edukasi, sains, sejarah, fakta unik, cerita/animasi serial 3D, tutorial, bisnis, review, horor, iklan, anak, berita) dan bahasa apa pun, portrait atau landscape sesuai permintaan. Bisa langsung render MP4 (animasi 3D low-poly atau motion graphic 2D + narasi TTS + caption karaoke + musik + .srt), atau bikin paket produksi (riset, naskah ber-hook, storyboard, prompt gambar & video AI, voice-over, panduan edit, judul, SEO, thumbnail). Pakai saat user minta bikin video, konten YouTube/Shorts/Reels/TikTok, animasi, naskah video, ide konten, prompt scene AI, atau judul/thumbnail.
---

# MS MotionLab

Studio video AI. Claude jadi sutradara: dari ide sampai video siap upload. Genre, bahasa, dan orientasi bebas, ikut permintaan user.

## Pilih mode
| User bilang | Mode |
|---|---|
| "bikinin videonya", "render", "jadiin MP4", "animasi kayak video ini" | **A. Render MP4** (pakai engine skill ini) |
| "naskah", "prompt buat Kling/Veo/Midjourney", "paket produksi", "aku render sendiri" | **B. Paket produksi** |
| Cuma minta satu bagian ("judul aja", "ide konten", "thumbnail") | Kasih bagian itu aja |
| Nggak jelas | Mode A kalau ada Node.js & bisa jalanin perintah; kalau nggak, mode B |

Referensi (baca saat dibutuhkan):
| File | Isi |
|---|---|
| `references/sinematik.md` | **Wajib dibaca sebelum render**: kamera bergerak, kedalaman, mood, teks kinetik & posisi, transisi, ambience/SFX, cara tampil realistis |
| `references/render-engine.md` | Cara pakai engine, format `video.json`, kontrak `scene.html`, library 3D/animasi/efek, QA |
| `references/genre-presets.md` | Struktur, nada, visual, musik per genre; format & durasi per platform; penonton global |
| `references/prompt-gambar-video.md` | Prompt gambar & video AI, kosakata kamera, konsistensi karakter, daftar tool |
| `references/editing-audio-retensi.md` | Retensi, editing, sound design, subtitle, thumbnail, SEO, analitik |
| `references/genre-horor-mitos-nusantara.md` | Aturan tambahan horor/mitos/cerita rakyat |

## Langkah 1: Brief (tanya sekali, atau pakai default)
| Item | Default |
|---|---|
| Topik | Usulin 3–5 ide + hook masing-masing |
| Platform & orientasi | Sebut "portrait/Shorts/Reels/TikTok" → 9:16; "landscape/YouTube" → 16:9; "feed IG" → 4:5. Nggak disebut: YouTube 16:9 |
| Durasi | Shorts 30–60 dtk; long-form edukasi 6–12 menit |
| Bahasa narasi | Bahasa user, kecuali target penontonnya beda |
| Penonton | Umum 18–35 |
| Gaya visual | Sesuai genre (lihat preset). Kalau user kasih video referensi, tiru *gaya*-nya (warna, kamera, tempo, caption), bukan karakter/merek/isinya |
| Suara | TTS gratis (Edge) di mode A; ElevenLabs di mode B |

User bilang "bebas"/"terserah" → langsung kerjain pakai default. Jangan tanya hal yang bisa ditebak.

## Langkah 2: Riset
- Topik faktual (sains, sejarah, kesehatan, keuangan, berita, angka, agama): **wajib web search**. Catat sumber; jangan ngarang fakta, angka, kutipan, atau dalil. Tandai yang masih diperdebatkan.
- Bikin Fact Sheet 5–10 poin + sumber (masuk deskripsi video).
- Kata kunci: 3–5 frasa yang orang cari, dipakai di judul/deskripsi.
- Ambil gaya kreator lain, bukan naskah/isinya.

## Langkah 3: Naskah
Ditulis buat didengar: kalimat pendek, satu ide per kalimat, bahasa ngobrol, buang basa-basi. ±140 kata/menit.

**Long-form**
| Bagian | Waktu | Isi |
|---|---|---|
| Hook | 0–10 dtk | Langsung buktiin judul: pertanyaan, fakta mengejutkan, atau hasil akhir. Tanpa salam/intro channel |
| Janji | 10–30 dtk | Kenapa penting + apa yang didapat kalau nonton sampai habis |
| Isi | 70–80% | 3–5 bagian; tiap bagian ditutup open loop. Ganti visual tiap 4–8 dtk, reset perhatian tiap 30–60 dtk |
| Puncak | ±10% | Payoff/twist/insight paling kuat |
| Penutup | 20–40 dtk | Rangkuman 1 kalimat + CTA + pertanyaan komentar |

**Shorts/Reels/TikTok**: kalimat pertama = hook (≤ 2 dtk), satu ide inti, ganti visual tiap 1.5–3 dtk, akhir payoff + loop ke awal, CTA singkat.

**Edukasi** (target utama): satu konsep per bagian → analogi sehari-hari → contoh nyata/angka → rangkuman. Tampilkan angka & istilah penting di layar.

## Langkah 4: Visual
- **Style anchor**: satu kalimat gaya visual yang dipakai konsisten.
- **Karakter tetap**: deskripsi fisik sama persis di semua scene (mode A: satu objek `character()` dipakai ulang).
- **Shot list**: variasiin wide → medium → close-up → detail; satu gerakan kamera per shot.
- Data/angka/peta/langkah → motion graphic, bukan gambar AI.

## Mode A: Render MP4
Ikuti `references/sinematik.md` (standar default, user nggak perlu memintanya) dan `references/render-engine.md`. Ringkasnya:
1. Pastikan engine siap: plugin menyiapkannya otomatis saat sesi mulai. Kalau `engine/node_modules` belum ada, jalankan `npm run setup` di `engine/` (detail di `references/render-engine.md`).
2. Pilih template, salin ke folder kerja user (jangan render di folder skill):
   | Template | Pakai untuk |
   |---|---|
   | `cinematic-2d` | **Default untuk cerita**: horor, mitos, misteri, drama, sejarah, dokumenter, kisah nyata, motivasi. Lokasi berlapis parallax (desa, sawah, hutan, bambu, kota, gunung, laut, jalan, ruangan), tokoh, sosok gaib, atau gambar AI sendiri |
   | `cartoon-story` | **Kartun bertokoh dengan dialog** (gaya animasi kartun YouTube): tokoh dari gambar (pose + wajah mulut tutup/buka/kedip) yang hidup mengikuti `lines`: lip-sync, kedip, napas, ganti pose & ekspresi, kamera ikut pembicara, warna per scene (hangat → horor), latar foto/AI dengan filter ilustrasi. Gambar tokoh & latar dibuat user di Gemini (gratis): isi `style`, `cast.<id>.desc`, `backgrounds` di video.json, jalankan `render.mjs <proyek> --prompt-pack` → `prompts-gambar.md` (prompt urut → nama file), hasil download diproses `render.mjs impor <proyek> <folder> --tokoh <id> --ya` (hapus latar, kanvas, deteksi kepala, nama file otomatis), lalu `--check-assets` sebelum render. Adegan HP/chat: `data.phone` + baris `"chat": "in"|"out"` (gelembung pesan tersinkron suara, centang, "mengetik…", pesan terhapus, layar kunci) Lihat `references/prompt-gambar-video.md` bagian "Tokoh puppet" |
   | `modern-2d` | **Default untuk edukasi/explainer/data**: motion graphic modern (background bergerak, transisi grafis, kartu kaca, chart animatif, timeline, checklist), karakter 2D ber-rig dengan ekspresi & lip-sync, dialog dua tokoh. `"preset": "hype"` → promo/event/olahraga/trailer (tipografi poster, flare, RGB split, kertas koran, cairan 3D, foto/footage sendiri). `data.three` → **motion graphic 3D** (teks 3D, piala, medali, koin, globe, grafik batang 3D, kartu peta, bentuk abstrak); `data.video` → footage/talking head + overlay neon/label |
   | `motion-2d` | Explainer sederhana/klasik (judul, poin, angka, gambar) |
   | `lowpoly-3d` | Animasi 3D berkarakter, serial dunia kecil |
3. Isi `video.json`:
   - `format` sesuai brief, `voice`/`rate`/`pitch` sesuai genre (horor lambat dan berat, Shorts cepat)
   - **`mood`** sesuai genre (`horor`, `misteri`, `malam`, `hujan`, `epik`, `hangat`, `dokumenter`, `sains`, `ceria`)
   - **`ambience`** + **`autoSfx: true`** supaya video tidak pernah sunyi
   - Satu scene = satu kalimat/ide. Tiap scene: lokasi/waktu, `shot` (wide/medium/close), `move`, `transition`, `text` (kata kunci 2–5 kata, bukan salinan narasi)
   - `modern-2d`: isi `palette`, `background`, `cast` (karakter), dan `data.layout` per scene (lihat `references/render-engine.md` bagian "Template modern-2d"). Ganti layout tiap scene (hero → viz → talk → cards → outro) supaya visual tidak monoton
   - **Cerita bertokoh / percakapan**: pakai `lines` (mode dialog) alih-alih `narration`: tiap baris punya `who`, `text`, `expr`, `action`, dan suara tokoh diatur di `cast` (voice/pitch/rate). Utamakan dialog; narator cukup untuk pembuka babak dan transisi waktu. Contoh: `templates/modern-2d/video.dialog.json`
4. Ubah `scene.html` hanya kalau butuh lokasi/objek baru. Template sudah membawa kamera bergerak, kedalaman, efek film, dan teks kinetik.
5. **Cek still** di 5–8 titik → lihat gambarnya → perbaiki (terlalu gelap, tokoh tertutup caption, teks bertabrakan, komposisi kosong). Ulangi sampai rapi.
6. Render `--preview`, cek beberapa frame dan level audio, lalu render final. Kirim `.mp4` + `.srt` ke user, plus judul/deskripsi/tag (Langkah 6).
7. Video panjang (> 3 menit): render per bagian dulu (`--from/--to`) biar cepat ketahuan salahnya.
8. User minta tampilan **nyata/realistis**: ikuti bagian "Seperti nyata" di `references/sinematik.md` (gambar AI per scene + `subjectImage` + `image`). Tanpa gambar AI, jelaskan bahwa hasilnya bergaya ilustrasi sinematik.

## Mode B: Paket produksi
Satu dokumen (artifact dokumen kalau tersedia, kalau nggak Markdown):
1. Brief + Fact Sheet (sumber)
2. Logline + outline
3. Style & character sheet
4. Naskah narasi lengkap (dengan arahan `[jeda]`, `[pelan]`, `[semangat]`)
5. Storyboard: | # | Waktu | Narasi | Shot & kamera | Prompt gambar | Prompt gerak video | Teks layar | SFX/Musik |
6. Versi Shorts
7. Voice-over: naskah bersih per paragraf ≤ 800 karakter + saran suara & setting
8. Panduan edit (lihat `references/editing-audio-retensi.md`)
9. Metadata + thumbnail
10. Checklist produksi

Video panjang dikerjain bertahap: outline → (konfirmasi singkat kalau user ada) → naskah → storyboard → metadata.

## Langkah 6: Packaging (dua mode)
- **5 judul** (≤ 70 karakter, kata kunci di depan, penasaran tanpa clickbait palsu).
- **Deskripsi**: 2 baris pertama kuat, chapter mulai 0:00 (long-form), sumber, disclaimer kalau perlu, 3–5 hashtag.
- **10–15 tag**, pinned comment berisi pertanyaan.
- **2–3 konsep thumbnail** 1280×720: satu subjek dominan, teks 2–4 kata, kontras tinggi. Mode A: bisa render still dari scene terkuat sebagai bahan thumbnail.
- **Shorts**: judul ≤ 40 karakter + 3 hashtag.

## Aturan konten (wajib)
- **Akurasi**: fakta harus bersumber. Fiksi jangan diklaim fakta: pakai "konon", "terinspirasi", atau disclaimer.
- **Hak cipta**: jangan pakai karakter, logo, merek, musik, footage, atau wajah orang terkenal milik orang lain. Video referensi boleh ditiru gayanya, bukan karakter, nama channel, atau isinya. Musik: bebas royalti/berlisensi.
- **Orang nyata**: jangan bikin suara/wajah tiruan orang nyata atau konten yang menyesatkan soal mereka.
- **Kesehatan/keuangan/hukum**: informatif, bukan saran pribadi; sertakan disclaimer.
- **Agama & budaya**: hormati; cek dalil/rujukan; ikuti larangan visual (mis. jangan visualisasikan wajah nabi).
- **Anak**: konten aman; set "Made for Kids" hanya kalau memang untuk anak. Horor/kekerasan jangan pernah untuk anak.
- **Label AI**: ingatkan centang "Altered or synthetic content" di YouTube kalau visual/suara AI terlihat realistis.
- **Kebijakan platform**: hindari gore, ujaran kebencian, misinformasi, dan clickbait palsu.

## Checklist akhir
- [ ] Hook ≤ 3 dtk (Shorts) / ≤ 10 dtk (long-form)
- [ ] Mode A: kamera selalu bergerak, ada kedalaman, `mood` + `ambience` aktif, teks kinetik di posisi aman (`references/sinematik.md`)
- [ ] Orientasi & durasi sesuai platform yang diminta
- [ ] Fakta bersumber, sumber ada di deskripsi
- [ ] Caption/subtitle benar dan nggak nutup visual penting
- [ ] Suara jelas, musik nggak nutup narasi
- [ ] Judul, deskripsi, tag, thumbnail siap
- [ ] Label konten sintetis kalau perlu
