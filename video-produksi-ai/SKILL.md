---
name: video-produksi-ai
description: Bikin paket produksi video YouTube/Shorts/TikTok segala genre (ide, riset, naskah, scene, prompt gambar & video AI, voice-over, judul, thumbnail) siap dikerjain pakai tool AI.
---

# Video Produksi AI

Skill umum buat bikin **paket produksi video** dari ide sampai siap upload, untuk genre apa pun: edukasi, sejarah, religi, motivasi, fakta unik, cerita anak, horor, promosi produk, tutorial. Hasilnya naskah + prompt siap tempel ke tool AI (Midjourney/Leonardo/Ideogram, Kling/Hailuo/Runway/Veo, ElevenLabs). User yang render dan edit sendiri.

Bahasa output: ikut bahasa user (default **Bahasa Indonesia**). Prompt gambar/video ditulis dalam **bahasa Inggris** karena tool AI lebih nurut.

Kalau user minta video yang beneran jadi MP4 di sesi ini (bukan paket produksi), pakai skill `video-making` kalau tersedia. Kalau topiknya horor/mitos Nusantara dan skill `video-horor-mitos-nusantara` ada, pakai skill itu.

## Langkah 0: Brief
Tanya sekali kalau belum jelas, atau pakai default:
| Item | Default |
|---|---|
| Topik | Usulin 3–5 ide dengan hook masing-masing |
| Genre | Tebak dari topik (lihat Preset Genre) |
| Format | Long-form 16:9 8–12 menit + 1–3 Shorts 9:16 turunan |
| Target penonton | Umum, 18–35 tahun, Indonesia |
| Gaya visual | Sesuai preset genre |
| Narasi | Voice-over AI (ElevenLabs), tanpa wajah (faceless) |
| CTA | Ajakan komentar + subscribe, singkat |

## Langkah 1: Riset
- Topik faktual (sejarah, sains, religi, berita, kesehatan, angka): **wajib web search**. Catat sumber, tanggal, dan angka. Jangan ngarang fakta, kutipan, atau dalil.
- Bikin **Fact Sheet**: 5–10 poin kunci + sumber. Tandai yang masih diperdebatkan.
- Topik fiksi: cukup cek latar budaya/istilah biar nggak salah.
- Jangan nyontek naskah atau konten channel lain. Ambil gayanya, bukan isinya.

## Langkah 2: Struktur naskah

### Long-form (±140 kata/menit narasi)
| Bagian | Porsi | Isi |
|---|---|---|
| Hook | 0–20 dtk | Pertanyaan, fakta mengejutkan, atau adegan paling menarik. Tanpa intro panjang. |
| Janji | 20–40 dtk | Apa yang bakal penonton dapat kalau nonton sampai habis. |
| Isi | 70–80% | 3–5 bagian; tiap bagian ditutup open loop/mini-cliffhanger ke bagian berikutnya. |
| Puncak | 10% | Bagian paling kuat/twist/payoff. |
| Penutup | 30–45 dtk | Rangkuman 1–2 kalimat + pesan + CTA + pertanyaan buat komentar. |

### Shorts / Reels / TikTok (30–58 dtk, ±80–140 kata)
- 0–2 dtk: hook visual + kalimat pertama yang bikin berhenti scroll.
- Isi: satu ide inti aja, cepat, potongan visual tiap 1.5–3 detik.
- Akhir: payoff/twist; usahain kalimat terakhir nyambung ke awal (loop).
- Teks di layar: 3–6 kata per potongan.

## Langkah 3: Preset genre
Pakai sebagai titik awal, sesuaikan sama brief.

| Genre | Struktur | Nada narasi | Gaya visual (style anchor) | Musik |
|---|---|---|---|---|
| Edukasi / explainer | Masalah → konsep → contoh → kesimpulan | Jelas, ramah, analogi sehari-hari | `clean flat 2D vector illustration, soft pastel palette, simple shapes, infographic style` | Lo-fi ringan |
| Sejarah / dokumenter | Kronologis + "kenapa ini penting" | Tenang, berwibawa | `cinematic historical painting style, warm muted tones, dramatic lighting, film grain` | Orkestra pelan |
| Religi / kisah islami | Latar → kisah → hikmah | Lembut, khidmat | `soft watercolor illustration, desert/village landscape, warm golden light`; tanpa wajah nabi/sahabat | Nasyid/ambient tanpa alat musik (opsional) |
| Motivasi / kisah inspiratif | Titik terendah → perjuangan → bangkit → pelajaran | Emosional, naik | `cinematic semi-realistic digital art, dramatic sunrise lighting` | Piano → build up |
| Fakta unik / top list | Hitung mundur, nomor 1 paling kuat | Cepat, antusias | `bold colorful 3D render, high contrast, playful` | Upbeat |
| Cerita anak / dongeng | Pembuka → masalah → usaha → akhir bahagia + moral | Hangat, ekspresif, kalimat sederhana | `cute 3D Pixar-like children's illustration, bright colors, soft lighting` (gaya original, bukan karakter berhak cipta) | Ceria |
| Horor / misteri | Hook seram → latar → eskalasi 3x → klimaks → twist | Pelan, berbisik, jeda | `2D animated horror illustration, muted desaturated palette, heavy shadows, film grain` | Drone gelap |
| Promosi produk / UMKM | Masalah → solusi (produk) → bukti → penawaran → CTA | Meyakinkan, nggak lebay | `clean product photography style, studio lighting, lifestyle setting` | Modern upbeat |
| Tutorial / how-to | Hasil akhir dulu → langkah bernomor → tips → hasil | Langsung, praktis | Rekaman layar/kamera + overlay teks; B-roll AI seperlunya | Tipis di background |

Aturan konten:
- Fiksi jangan diklaim sebagai fakta. Pakai "konon", "terinspirasi", atau disclaimer.
- Religi: dalil/hadis wajib dicek sumbernya dan ditulis rujukannya; jangan visualisasikan wajah nabi.
- Kesehatan/keuangan: informatif, bukan saran pribadi; sertakan disclaimer.
- Konten anak: cerita aman, tanpa kekerasan/menakutkan. Kalau videonya memang untuk anak, ingatkan setting "Made for Kids". Horor jangan pernah diset untuk anak.
- Jangan pakai karakter, logo, musik, atau wajah orang terkenal yang berhak cipta.

## Langkah 4: Style & character sheet
Sebelum bikin scene:
- **Style anchor**: satu kalimat gaya visual yang ditempel ke setiap prompt.
- **Karakter**: deskripsi fisik tetap (umur, rambut, baju, ciri khas) dalam bahasa Inggris, dipakai persis sama di setiap prompt. Saranin pakai fitur referensi karakter (`--cref`/`--oref` Midjourney, Character Reference Leonardo, Elements Kling).
- **Lokasi berulang**: 3–5 lokasi dengan deskripsi tetap.
- **Palet warna**: 3–5 warna (hex) buat thumbnail dan teks layar.

## Langkah 5: Scene breakdown
Tabel per scene (4–8 detik long-form, 1.5–3 detik Shorts):

| # | Waktu | Narasi | Visual | Prompt gambar | Prompt gerak video | Teks layar | SFX/Musik |

Template prompt gambar:
```
[subjek + aksi], [lokasi], [waktu/cahaya], [mood], [kamera/komposisi], [style anchor] --ar 16:9 (atau 9:16)
```
Template prompt video (image-to-video):
```
[gerakan subjek], [gerakan kamera: slow push-in / pan left / static], [efek lingkungan], subtle, cinematic
```
Tips:
- Gerakan kecil lebih stabil daripada gerakan besar; satu aksi per klip.
- Jangan minta teks di dalam gambar; teks ditambah pas editing.
- Variasiin shot: wide → medium → close-up, biar nggak monoton.
- Kalau scene isinya data/angka, tandai sebagai **motion graphic** (dibikin di editor), bukan gambar AI.

## Langkah 6: Voice-over & audio
- Naskah narasi bersih (tanpa tabel), dipotong per paragraf ≤ 800 karakter, siap tempel ke ElevenLabs.
- Tanda arahan: `[jeda]`, `[pelan]`, `[semangat]`, `[berbisik]`.
- Saran voice sesuai genre + setting awal: Stability 35–50, Similarity 75, Style 15–35 (naikin Style buat genre emosional).
- Tulis pelafalan fonetik buat istilah asing/daerah/Arab.
- Daftar SFX & mood musik per bagian; saranin sumber bebas royalti (YouTube Audio Library, Pixabay).

## Langkah 7: Metadata & thumbnail
- **5 opsi judul** (≤ 70 karakter, kata kunci di depan, rasa penasaran tanpa clickbait palsu).
- **Deskripsi**: ringkasan 2–3 kalimat, timestamp/chapter (long-form), sumber (topik faktual), disclaimer kalau perlu, 3–5 hashtag.
- **10–15 tag**.
- **2 konsep thumbnail**: prompt gambar + teks 2–4 kata + palet; satu subjek dominan, kontras tinggi, kebaca di HP.
- **Shorts**: judul ≤ 40 karakter + 3 hashtag + caption TikTok/Reels.
- Ingatkan label konten sintetis/AI di YouTube kalau visualnya realistis.

## Format output
Satu dokumen terstruktur (artifact dokumen kalau tersedia, kalau nggak Markdown):
1. Brief + Fact Sheet (dengan sumber)
2. Logline + outline
3. Style & character sheet
4. Naskah narasi lengkap
5. Tabel scene + prompt
6. Versi Shorts
7. Metadata + thumbnail
8. Checklist produksi

Untuk video panjang kerjain bertahap: ide → outline (konfirmasi singkat kalau user lagi ada) → naskah → scene & prompt → metadata. Kalau user cuma minta satu bagian (misal "judul aja" atau "prompt scene aja"), kasih bagian itu aja.

## Checklist produksi
- [ ] Kunci style anchor & referensi karakter
- [ ] Generate gambar per scene → image-to-video
- [ ] Render voice-over per paragraf, cek pelafalan
- [ ] Edit (CapCut/Premiere/DaVinci): susun ikut narasi, SFX, musik, teks layar, subtitle
- [ ] Bikin thumbnail
- [ ] Export 16:9 1920×1080 / 9:16 1080×1920
- [ ] Upload + metadata + label konten sintetis kalau perlu
