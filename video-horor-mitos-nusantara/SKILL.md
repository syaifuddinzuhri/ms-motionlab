---
name: video-horor-mitos-nusantara
description: Bikin paket produksi video animasi horor mitos Jawa/Sunda/Nusantara (naskah narasi, scene, prompt gambar & video AI, voice, judul, thumbnail) buat long-form 16:9 dan Shorts 9:16.
---

# Video Horor Mitos Nusantara

Skill ini ngebantu bikin **paket produksi lengkap** buat video animasi horor bertema mitos, cerita rakyat, dan kisah mistis Nusantara (terutama Jawa & Sunda), gaya channel animasi horor Indonesia. Hasil akhirnya berupa naskah + prompt siap tempel ke tool AI. Render visual dan suara dikerjakan user di tool-nya sendiri.

Bahasa output: **Bahasa Indonesia** (narasi boleh diselipin istilah Jawa/Sunda dengan arti singkat).

## Kapan dipakai
- User minta ide/naskah video horor mitos, cerita rakyat, hantu lokal, pamali, kisah "katanya nyata".
- User kasih nama mitos/sosok (sandekala, wewe gombel, kuntilanak, genderuwo, banaspati, kalong wewe, pesugihan, dll.) dan minta dibikinin video.
- User minta versi Shorts dari naskah yang udah ada.

## Langkah 0: Kumpulin brief (singkat)
Kalau user belum nyebut, tanya maksimal sekali (atau pakai default):
| Item | Default |
|---|---|
| Mitos/topik | Usulin 3 ide dulu |
| Format | Long-form 8–12 menit + 1–3 Shorts turunan |
| Sudut cerita | Cerita fiksi berlatar mitos (tokoh, desa, kejadian) |
| Gaya visual | Animasi 2D semi-realis, gelap, palet senja oranye-ungu & hijau kusam |
| Tool | Midjourney/Leonardo (gambar), Kling/Hailuo/Runway/Veo (video), ElevenLabs (narasi) |

Kalau user minta "bebas", langsung kerjain pakai default.

## Langkah 1: Riset mitos
- Pakai web search buat ngecek asal daerah, arti nama, ciri sosok, pantangan, dan versi-versi ceritanya. Catat versi yang beda-beda.
- Bikin **Fact Sheet** pendek: asal daerah, arti istilah, ciri fisik sosok, waktu muncul, pantangan/penangkal, variasi versi.
- Jangan nyontek cerita, tokoh, atau naskah channel lain. Ambil mitosnya (milik budaya), bikin cerita sendiri.

## Langkah 2: Struktur cerita

### Long-form (8–12 menit, ±1.100–1.700 kata narasi; ±140 kata/menit)
1. **Hook (0:00–0:20)**: adegan paling mencekam atau pertanyaan menggantung. Langsung tegang, tanpa salam pembuka panjang.
2. **Pengantar mitos (0:20–1:30)**: "Di tanah Pasundan, orang tua dulu melarang...". Jelasin mitosnya singkat.
3. **Setup tokoh & latar (1:30–3:00)**: desa, tahun, tokoh utama yang relatable (anak, ibu, pemuda perantau), pantangan yang dilanggar.
4. **Teror meningkat (3:00–7:00)**: 3 eskalasi: tanda kecil → kejadian aneh → konfrontasi. Tiap eskalasi diakhiri mini-cliffhanger.
5. **Klimaks (7:00–9:00)**: penampakan penuh / momen paling seram.
6. **Resolusi + twist (9:00–10:30)**: akhir menggantung atau twist; boleh ada orang pintar/kyai/sesepuh.
7. **Penutup (akhir)**: pesan moral/pamali + ajakan komentar ("Di daerahmu, mitos ini disebut apa?").

### Shorts (45–58 detik, ±110–140 kata)
- Detik 0–3: hook visual + kalimat pertama yang bikin berhenti scroll ("Jangan main di luar pas maghrib. Ini alasannya.").
- Detik 3–45: satu kejadian inti, cepat.
- Detik 45–58: twist/jumpscare halus + loop ke awal kalau bisa.
- Satu long-form → turunin 1–3 Shorts (hook, klimaks, fakta mitos).

## Langkah 3: Gaya narasi
- Sudut pandang orang ketiga, nada bercerita kayak didongengin pas malam: pelan, berbisik, jeda dramatis.
- Kalimat pendek. Variasiin ritme. Pakai indera: suara jangkrik berhenti, bau melati/kemenyan, angin dingin.
- Tandain jeda dan emosi buat TTS: `[jeda]`, `[berbisik]`, `[tegang]`.
- Framing "kisah nyata": jangan klaim cerita fiksi sebagai fakta. Pakai "konon", "menurut cerita warga", "terinspirasi kisah yang beredar". Kalau memang dari pengalaman pengirim, tulis "berdasarkan cerita kiriman".
- Horor atmosferik, bukan gore. Hindari kekerasan eksplisit ke anak; tokoh anak boleh terancam tapi tanpa adegan sadis.
- Hormati agama dan budaya: jangan ngejek ritual, tokoh agama, atau daerah tertentu.

## Langkah 4: Character & style sheet (biar visual konsisten)
Sebelum scene, bikin:
- **Style anchor** (ditempel ke semua prompt), contoh: `2D animated horror illustration, semi-realistic Indonesian village, muted desaturated palette, dusk orange and violet sky, heavy shadows, film grain, cinematic lighting`.
- **Karakter**: tiap tokoh dapat deskripsi fisik tetap (umur, rambut, baju, ciri khas) dalam bahasa Inggris, dipakai persis sama di setiap prompt. Saranin pakai fitur character reference (`--cref` Midjourney, Character Reference Leonardo, Elements Kling).
- **Sosok gaib**: deskripsi tetap. Seringnya cukup siluet/sebagian tubuh; penampakan penuh disimpan buat klimaks.
- **Lokasi**: 3–5 lokasi berulang (rumah panggung, sawah senja, pohon beringin, kebun bambu, langgar).

## Langkah 5: Scene breakdown
Tabel scene, tiap scene 4–8 detik (long-form ±80–140 scene; boleh dikelompokin per segmen). Kolom:

| # | Waktu | Narasi (potongan) | Visual | Prompt gambar | Prompt gerak video | SFX/Musik |

### Template prompt gambar (Midjourney/Leonardo, bahasa Inggris)
```
[subjek + aksi], [lokasi], [waktu/cahaya], [mood], [komposisi/kamera], [style anchor] --ar 16:9 (atau 9:16) --style raw
```
Contoh:
```
A 9-year-old Sundanese boy in a faded red shirt standing alone at the edge of a rice field, tall bamboo grove behind him swaying, last light of maghrib, eerie silence, wide shot low angle, 2D animated horror illustration, semi-realistic Indonesian village, muted desaturated palette, dusk orange and violet sky, heavy shadows, film grain --ar 16:9 --style raw
```

### Template prompt video (image-to-video Kling/Hailuo/Runway/Veo)
Pendek, fokus ke gerakan dan kamera:
```
[gerakan subjek], [gerakan kamera], [efek lingkungan], slow, subtle, cinematic
```
Contoh: `bamboo leaves sway in the wind, the boy slowly turns his head toward the grove, slow push-in camera, fog drifting low, subtle, cinematic`

Tips: gerakan kecil lebih stabil daripada gerakan besar; wajah sosok gaib mending blur/gelap; hindari teks di dalam gambar.

## Langkah 6: Narasi & audio
- Naskah narasi bersih (tanpa tabel) siap tempel ke ElevenLabs, dipotong per paragraf ≤ 800 karakter.
- Saran voice: suara pria/wanita berat, tempo lambat. Setting awal ElevenLabs: Stability 35–45, Similarity 75, Style 20–35. Cek pelafalan istilah daerah; tulis fonetik kalau perlu (mis. "sandekala" → "san-de-ka-la").
- Daftar SFX per segmen (jangkrik, azan maghrib dari jauh, langkah di tanah, tawa lirih, gamelan pelan) + mood musik (drone gelap, gamelan slendro diperlambat).

## Langkah 7: Metadata YouTube
- **5 opsi judul** (≤ 70 karakter, ada kata kunci mitos + rasa penasaran; hindari clickbait palsu).
- **Deskripsi**: 2–3 kalimat ringkasan + penjelasan mitos + disclaimer fiksi/"terinspirasi cerita rakyat" + hashtag (#mitosjawa #ceritahoror #animasihoror #ceritarakyat).
- **10–15 tag**.
- **Thumbnail**: 2 konsep (prompt gambar + teks 2–4 kata, mis. "JANGAN KELUAR!"), kontras tinggi, satu wajah/sosok dominan.
- Pengingat: video horor jangan diset "Made for Kids"; cek aturan konten AI/sintetis YouTube (centang label konten sintetis kalau perlu).

## Format output
Kirim dalam satu dokumen terstruktur (pakai artifact dokumen kalau tersedia, kalau nggak Markdown):
1. Brief & Fact Sheet mitos
2. Logline + ringkasan cerita
3. Style & character sheet
4. Naskah narasi lengkap (dengan tanda jeda)
5. Tabel scene + prompt gambar + prompt video + SFX
6. Versi Shorts (naskah + scene 9:16)
7. Metadata: judul, deskripsi, tag, thumbnail
8. Checklist produksi

Untuk long-form panjang, kerjain bertahap: outline dulu → konfirmasi singkat (kalau user lagi online) → naskah → scene & prompt.

## Checklist produksi (taruh di akhir)
- [ ] Generate karakter reference dulu, kunci seed/ref
- [ ] Generate gambar per scene → image-to-video
- [ ] Render narasi ElevenLabs per paragraf
- [ ] Edit (CapCut/Premiere/DaVinci): susun scene ikut narasi, SFX, musik, subtitle
- [ ] Cek pelafalan & sinkron subtitle
- [ ] Export 16:9 1080p / 9:16 1080×1920
- [ ] Upload + metadata + label konten sintetis
