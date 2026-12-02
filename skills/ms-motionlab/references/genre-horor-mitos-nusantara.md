# Genre: Horor Mitos Nusantara

Dipakai kalau topiknya horor, mitos, cerita rakyat, hantu lokal, pamali, atau kisah "katanya nyata" dari Jawa/Sunda/Nusantara (sandekala, wewe gombel, kuntilanak, genderuwo, banaspati, kalong wewe, pesugihan, dll.). Ikuti alur utama di `SKILL.md`; file ini cuma nambah/ganti bagian yang khusus horor.

## Render langsung (mode A)
Pakai template `cinematic-2d` dengan `"mood": "horor"`, `"ambience": "horor"` (atau `malam`/`hujan`), `"autoSfx": true`, narasi `rate` −6%, `pitch` −4Hz, `padding` 0.45. Contoh lengkap: `templates/cinematic-2d/video.json` (Shorts Sandekala). Sosok gaib: `subject: "sosok"` dengan `reveal` (detik munculnya), dan cukup tampil penuh di klimaks. Kejutan: `transition: "flash"` + `lightning`. Momen hening: scene pendek `move: "handheld"`, `shake` 0.6, teks `blur`.

## Brief default
| Item | Default |
|---|---|
| Mitos/topik | Usulin 3 ide dulu |
| Sudut cerita | Cerita fiksi berlatar mitos (tokoh, desa, kejadian) |
| Gaya visual | Animasi 2D semi-realis, gelap, palet senja oranye-ungu & hijau kusam |
| Bahasa | Indonesia, boleh selipin istilah Jawa/Sunda + arti singkat |

## Riset mitos
- Web search: asal daerah, arti nama, ciri sosok, waktu muncul, pantangan/penangkal, variasi versi.
- Fact Sheet pendek berisi poin di atas. Catat versi yang beda-beda.
- Mitosnya milik budaya, ceritanya bikin sendiri. Jangan nyontek tokoh/naskah channel lain.

## Struktur long-form (8–12 menit, ±1.100–1.700 kata)
1. **Hook (0:00–0:20)**: adegan paling mencekam atau pertanyaan menggantung.
2. **Pengantar mitos (0:20–1:30)**: "Di tanah Pasundan, orang tua dulu melarang...".
3. **Setup tokoh & latar (1:30–3:00)**: desa, tahun, tokoh relatable, pantangan yang dilanggar.
4. **Teror meningkat (3:00–7:00)**: 3 eskalasi (tanda kecil → kejadian aneh → konfrontasi), tiap eskalasi ditutup mini-cliffhanger.
5. **Klimaks (7:00–9:00)**: penampakan penuh.
6. **Resolusi + twist (9:00–10:30)**: akhir menggantung/twist; boleh ada orang pintar/kyai/sesepuh.
7. **Penutup**: pesan pamali + pertanyaan komentar ("Di daerahmu, mitos ini disebut apa?").

## Shorts (45–58 detik)
- 0–3 dtk: "Jangan main di luar pas maghrib. Ini alasannya."
- 3–45 dtk: satu kejadian inti.
- 45–58 dtk: twist/jumpscare halus + loop ke awal.
- Satu long-form → 1–3 Shorts (hook, klimaks, fakta mitos).

## Gaya narasi
- Orang ketiga, kayak didongengin malam-malam: pelan, berbisik, jeda dramatis.
- Kalimat pendek, ritme bervariasi, main indera: jangkrik tiba-tiba diam, bau melati/kemenyan, angin dingin.
- Tanda TTS: `[jeda]`, `[berbisik]`, `[tegang]`.
- Jangan klaim fiksi sebagai fakta: "konon", "menurut cerita warga", "terinspirasi kisah yang beredar", atau "berdasarkan cerita kiriman".
- Horor atmosferik, bukan gore. Tokoh anak boleh terancam, tanpa adegan sadis.
- Hormati agama & budaya: jangan ngejek ritual, tokoh agama, atau daerah.

## Visual
- Style anchor: `2D animated horror illustration, semi-realistic Indonesian village, muted desaturated palette, dusk orange and violet sky, heavy shadows, film grain, cinematic lighting`
- Sosok gaib: deskripsi tetap; cukup siluet/sebagian tubuh, penampakan penuh disimpan buat klimaks. Wajahnya mending blur/gelap.
- Lokasi berulang: rumah panggung, sawah senja, pohon beringin, kebun bambu, langgar.
- Tambah `--style raw` di Midjourney.

Contoh prompt gambar:
```
A 9-year-old Sundanese boy in a faded red shirt standing alone at the edge of a rice field, tall bamboo grove behind him swaying, last light of maghrib, eerie silence, wide shot low angle, 2D animated horror illustration, semi-realistic Indonesian village, muted desaturated palette, dusk orange and violet sky, heavy shadows, film grain --ar 16:9 --style raw
```
Contoh prompt video:
```
bamboo leaves sway in the wind, the boy slowly turns his head toward the grove, slow push-in camera, fog drifting low, subtle, cinematic
```

## Audio
- Voice berat, tempo lambat. ElevenLabs: Stability 35–45, Similarity 75, Style 20–35.
- Fonetik istilah daerah ("sandekala" → "san-de-ka-la").
- SFX: jangkrik, azan maghrib dari jauh, langkah di tanah, tawa lirih, gamelan pelan. Musik: drone gelap, gamelan slendro diperlambat.

## Metadata
- Hashtag: #mitosjawa #ceritahoror #animasihoror #ceritarakyat
- Thumbnail: teks 2–4 kata ("JANGAN KELUAR!"), satu wajah/sosok dominan.
- Deskripsi wajib ada disclaimer fiksi/"terinspirasi cerita rakyat".
- Jangan pernah set "Made for Kids".
