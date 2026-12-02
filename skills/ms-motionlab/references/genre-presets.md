# Preset Genre & Format

Titik awal saja. Video bisa tentang apa pun, untuk penonton mana pun. Kalau topiknya nggak ada di tabel, gabungin preset yang paling dekat atau bikin gaya sendiri dari brief.

## Genre
| Genre | Struktur | Nada narasi | Visual (style anchor / template engine) | Musik |
|---|---|---|---|---|
| Edukasi / explainer | Pertanyaan → konsep → contoh/analogi → rangkuman | Jelas, ramah, analogi sehari-hari | `clean flat 2D vector, infographic` · template `modern-2d` (karakter guru/siswa + chart) | Lo-fi / corporate ringan |
| Sains & teknologi | Fenomena → cara kerja langkah demi langkah → dampak | Penasaran, presisi | Diagram, 3D low-poly, motion graphic | Elektronik ambient |
| Sejarah / dokumenter | Kronologis + "kenapa ini penting sekarang" | Tenang, berwibawa | `cinematic historical painting, film grain`, peta, timeline | Orkestra pelan |
| Biografi / tokoh | Momen penentu (hook) → asal-usul → perjuangan → puncak → warisan | Bercerita, hangat | Ilustrasi semi-realis, foto arsip berlisensi | Piano/orkestra |
| Fakta unik / top list | Hitung mundur, nomor 1 paling kuat | Cepat, antusias | Bold 3D/2D, angka besar · `modern-2d` layout stat/viz | Upbeat |
| Bisnis / keuangan / produktivitas | Masalah → prinsip → contoh angka → langkah praktis | Lugas, meyakinkan | Grafik, ikon, kinetic typography | Corporate modern |
| Kesehatan / psikologi | Mitos vs fakta → mekanisme → tips aman | Empatik, hati-hati | Ilustrasi lembut, diagram tubuh | Ambient lembut |
| Motivasi / kisah inspiratif | Titik terendah → perjuangan → bangkit → pelajaran | Emosional, naik | Cinematic semi-realis | Piano → build up |
| Cerita / animasi serial (seperti "Desa Kita") | Episode harian, karakter tetap, ajak penonton ikut menentukan | Santai, akrab, lucu | Template `lowpoly-3d`, karakter konsisten | Ceria/akustik |
| Cerita anak / dongeng | Pembuka → masalah → usaha → akhir bahagia + moral | Hangat, ekspresif, kalimat sederhana | 3D/2D lucu, warna cerah (karakter original) | Ceria |
| Horor / misteri / true story | Hook seram → latar → eskalasi 3x → klimaks → twist | Pelan, berbisik, jeda | Gelap, desaturasi · lihat `genre-horor-mitos-nusantara.md` | Drone gelap |
| Religi / spiritual (semua agama) | Latar → kisah → hikmah | Lembut, khidmat | Watercolor/cahaya hangat; hormati larangan visual tiap agama | Ambient/nasyid/choir sesuai konteks |
| Berita / rangkuman isu | Apa yang terjadi → kenapa penting → apa selanjutnya | Netral, faktual | Kinetic typography, peta, kutipan | Minimal |
| Review / perbandingan produk | Verdict singkat → kriteria → plus/minus → rekomendasi | Jujur, praktis | Foto produk, tabel skor | Modern |
| Promosi / iklan / UMKM | Masalah → solusi → bukti → penawaran → CTA | Meyakinkan, nggak lebay | Product shot, lifestyle | Upbeat |
| Tutorial / how-to | Hasil akhir dulu → langkah bernomor → kesalahan umum → hasil | Langsung, praktis | Rekaman layar + overlay · `modern-2d` layout steps/checklist | Tipis |
| Travel / tempat | Hook pemandangan → 3–5 spot → tips biaya/waktu | Antusias, deskriptif | Peta + B-roll/gambar AI Ken Burns | Akustik/world |
| Kuliner / resep | Hasil jadi → bahan → langkah → plating | Hangat | Close-up makanan | Jazz/akustik |
| Gaming / pop culture | Hook momen epik → konteks → analisis → opini | Energik | Footage sendiri/berlisensi, overlay | Elektronik |
| Bahasa / belajar | Satu konsep → contoh → latihan → kuis | Sabar, jelas | Teks besar, warna per kategori | Lo-fi |
| Kuis / tebak-tebakan | Pertanyaan → hitung mundur → jawaban → skor | Seru | `modern-2d` layout talk/cards/stat | Upbeat + SFX tick |
| Lagu / lirik / puisi visual | Bait → refrain | Sesuai lagu | Kinetic typography | Lagu milik sendiri/berlisensi |

## Format & orientasi
Ikut permintaan user ("portrait", "landscape", "Shorts", "buat YouTube", "buat IG feed"). Kalau nggak disebut: long-form YouTube → 16:9, Shorts/Reels/TikTok → 9:16.

| Platform | Format engine | Ukuran | Durasi ideal |
|---|---|---|---|
| YouTube long-form | `16:9` | 1920×1080 (atau `4k`) | 6–15 menit (edukasi 8–12) |
| YouTube Shorts | `9:16` | 1080×1920 | 30–60 dtk (maks 3 menit) |
| TikTok | `9:16` | 1080×1920 | 20–60 dtk |
| Instagram Reels | `9:16` | 1080×1920 | 15–60 dtk |
| Instagram feed | `4:5` atau `1:1` | 1080×1350 / 1080×1080 | 15–60 dtk |
| Facebook / LinkedIn | `1:1` atau `16:9` | | 30–120 dtk |

Safe zone portrait: atas ±12% dan bawah ±20% sering ketutup UI aplikasi (judul, tombol, caption). Teks penting taruh di tengah.

## Penonton global
- Bahasa narasi ikut target penonton, bukan bahasa user. Cek suara TTS: `node engine/render.mjs voices <locale>` (mis. `en-US`, `es-ES`, `ar-SA`, `hi-IN`, `ja-JP`, `pt-BR`).
- Versi multi-bahasa: salin folder proyek, terjemahin `narration`, ganti `voice`. Visual tetap.
- Hindari idiom/lelucon lokal yang nggak nyambung di budaya lain; pakai satuan internasional (km, kg, USD) kalau penontonnya global.
- Judul & deskripsi ditulis ulang per bahasa (jangan terjemahan kaku). YouTube mendukung judul/deskripsi terjemahan & subtitle multi-bahasa (upload .srt per bahasa).

## Promo, event, olahraga, trailer (gaya hype)
Template `modern-2d` dengan `"preset": "hype"`: tipografi poster condensed dua warna (putih + aksen), potongan cepat 1.5–3 dtk, kamera `ramp` (zoom hentak), transisi `rgb`/`flare`/`whip`/`paper`/`glitch`, background `newsprint` dan `lights`, cairan 3D (`liquid`), grain film. Pakai foto/still footage milik user di layout `photo` (`image`), tutup dengan `lockup` (logo + nama acara + tahun). Narasi tegas, `rate` +10–15%, `ambience: "epik"`. Contoh: `templates/modern-2d/video.hype.json`.

