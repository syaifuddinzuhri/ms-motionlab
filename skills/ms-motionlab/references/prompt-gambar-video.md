# Prompt Gambar & Video AI

## Prompt gambar (Midjourney / Leonardo / Ideogram / Imagen / Flux)
```
[subjek + aksi], [lokasi], [waktu/cahaya], [mood], [kamera/komposisi], [style anchor] --ar 16:9 (atau 9:16)
```
- Tulis deskripsi scene lengkap, bukan label pendek ("a girl" ❌ → "a 10-year-old girl in a yellow raincoat jumping over a puddle" ✅).
- Konteks 3–5 elemen aja; kebanyakan bikin model bingung.
- Jangan minta teks di dalam gambar; teks ditambah pas editing.
- Variasiin shot: wide → medium → close-up → detail/insert.

## Prompt video
Image-to-video lebih bisa dikontrol daripada text-to-video kalau butuh konsistensi. Generate gambar dulu, baru animasikan.
```
[gerakan subjek], [gerakan kamera], [efek lingkungan], [kecepatan/mood], cinematic
```
- **Satu aksi + satu gerakan kamera per klip.** Numpuk gerakan kamera bikin goyang/jitter.
- Satu momen per klip; adegan berurutan dipecah jadi beberapa klip.
- Gerakan kecil lebih stabil daripada gerakan besar.
- Pakai bahasa konkret berbasis aksi ("slowly turns her head", bukan "feels nervous").

### Kosakata kamera
| Gerakan | Kapan |
|---|---|
| static / locked-off | Dialog, momen tenang |
| slow push-in / dolly in | Bangun ketegangan, fokus emosi |
| pull-out / dolly out | Reveal, penutup |
| pan left/right | Nunjukin lokasi |
| tilt up/down | Reveal objek tinggi/sosok |
| tracking / follow shot | Subjek bergerak |
| orbit / arc shot | Momen dramatis/produk |
| crane / drone / aerial | Establishing shot |
| handheld | Panik, dokumenter |

Sudut: eye level, low angle (kuat/mengancam), high angle (lemah/kecil), over-the-shoulder, POV, dutch angle (gelisah).

### Audio bawaan (Veo 3 dan model yang bisa generate suara)
Tulis arahan audio di kalimat terpisah: `Audio: distant thunder, crickets, soft wind.` Dialog ditulis dalam tanda kutip dan sebut siapa yang ngomong. Kalau voice-over dibikin terpisah, tulis `no dialogue, no music`.

## Konsistensi karakter
- Character sheet bahasa Inggris (umur, etnis, rambut, baju, ciri khas), ditempel persis sama di tiap prompt.
- Pakai fitur referensi: `--cref`/`--oref` Midjourney, Character Reference Leonardo, Elements/reference Kling, reference-to-video Veo (sampai 3 gambar), Ingredients Runway.
- Kunci seed kalau tool-nya bisa.
- Bikin 1 gambar referensi utama (depan, samping, full body) sebelum produksi scene.

## Tokoh puppet (template `cartoon-story`)
Tujuannya satu set gambar tokoh yang konsisten untuk digerakkan engine.

**Jalur cepat (Gemini, gratis):** isi `style`, `cast.<id>.desc` (bahasa Inggris), dan `backgrounds` di video.json, lalu `render.mjs <proyek> --prompt-pack`. Hasilnya `prompts-gambar.md` berisi prompt urut + nama file + checklist. Saat menulis `desc`, sebut umur, etnis, rambut, warna & jenis baju, alas kaki, satu ciri khas; jangan pakai nama tokoh atau kostum milik orang lain. Hasil download tidak perlu diedit: `render.mjs impor <proyek> <folder-download> --tokoh <id> --ya` menghapus latar hijau, menyamakan kanvas, mendeteksi kepala, dan menyimpan dengan nama yang benar. Aturan konsistensi Gemini: satu chat per tokoh untuk semua pose, chat baru untuk wajah dari `wajah-acuan.png` (`render.mjs crop-wajah <proyek> <tokoh>`), selalu minta "keep everything else identical", dan ulangi kalau wajah/baju berubah.

Langkah manual (tool lain):
1. **Character sheet**: satu gambar badan penuh tampak depan, latar putih polos.
   `Character sheet of a 14-year-old Indonesian boy, messy black hair, black graphic t-shirt, blue shorts, flip-flops. Semi-realistic anime illustration, clean line art, soft painted shading. Full body, front view, standing straight, arms relaxed, plain white background.`
2. **Pose**: minta variasi dari gambar yang sama: "same character, same outfit, same size and framing, now pointing to the right / hands on hips / both hands on head (scared)". Kepala usahakan tetap di posisi yang sama.
3. **Wajah**: crop kepala jadi persegi (rambut ikut) dari pose diam, lalu edit sebagian (inpaint) hanya area wajah: mulut terbuka, mata tertutup, lalu ekspresi lain (senang, takut, marah, jahil, sedih) masing-masing versi tutup/buka/kedip. Jangan ubah rambut dan bentuk kepala supaya tidak "loncat" saat ditukar.
4. **Hapus latar** (remove.bg, Canva/Photoshop, atau `rembg`) → PNG transparan. Samakan ukuran kanvas semua pose.
5. **Latar**: foto lokasi sendiri atau gambar AI tanpa tokoh (`… empty alley at dusk, no people, wide shot`). `bgStyle: "ilustrasi"` membuat foto senada dengan tokoh kartun.
Desain tokoh harus orisinal; jangan meniru tokoh, kostum, atau gaya khas kreator lain.

## Tool (cek versi terbaru, cepat berubah)
| Kebutuhan | Pilihan |
|---|---|
| Gambar | Midjourney, Leonardo, Ideogram (bagus buat teks thumbnail), Imagen/Gemini, Flux |
| Video | Veo, Kling, Hailuo/MiniMax, Runway, Seedance, Sora, Pika |
| Avatar presenter | HeyGen, Synthesia (kalau butuh "orang ngomong") |
| Upscale | Topaz, upscaler bawaan tool |

Model dan versi ganti-ganti tiap beberapa bulan. Tulis prompt yang umum (subjek, aksi, kamera, cahaya), jangan bergantung ke parameter khusus satu versi.
