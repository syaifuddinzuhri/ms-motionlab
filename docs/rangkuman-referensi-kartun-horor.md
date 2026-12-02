# Rangkuman Referensi: Kartun Horor Bertokoh "Hidup"

Referensi yang dibedah: video YouTube "GANG SETAN – Iseng masuk gak bisa keluar" (kanal Rizky Riplay, 13:45, 1080p).
Tujuannya meniru **gaya dan teknik**, bukan karakter, nama, atau ceritanya (lihat bagian "Catatan hak cipta").

---

## 1. Kenapa video itu terasa hidup

| Aspek | Yang dilakukan referensi | Kondisi ms-motionlab sekarang |
|---|---|---|
| **Tokoh** | Ilustrasi 2D semi-realis gaya anime/manhwa: garis tepi, shading cat, baju bermotif (batik, kaos bergambar, celana kargo) | `cinematic-2d`: siluet tanpa wajah. `modern-2d`: karakter vektor datar ala explainer |
| **Gerak tokoh** | Animasi potongan (puppet/cut-out): mulut buka-tutup ikut suara, kedip, alis, kepala miring, tangan menunjuk/menyentuh, badan condong, napas | Siluet hanya "bernapas". `character.js` punya pose & lip-sync, tapi gayanya flat |
| **Ekspresi** | Air mata, keringat, mulut teriak, mata melotot, senyum jahil, muka cemberut | Belum ada untuk gaya cerita |
| **Cerita lewat dialog** | ±90% dialog antar-tokoh dengan suara berbeda, narator cuma sesekali ("Keluarga Hendri baru saja pindah ke Surabaya") | Narator satu suara + satu-dua kalimat dialog |
| **Bahasa** | Logat Jawa Timuran ("wes", "cah cilik", "gelut piye"), candaan pop culture, julukan antar-saudara | Bahasa baku narasi |
| **Latar** | Foto/lukisan yang diberi filter ilustrasi (garis + warna dicat), lokasi nyata yang dikenali (stasiun, warung) | Lokasi prosedural (siluet berlapis) |
| **Suasana** | Siang: grade hangat sepia. Horor: abu-abu kebiruan, kabut tebal, vignette berat, desaturasi. Flashback: gelap dan blur di tepi | `mood` sudah mirip, tapi satu mood untuk seluruh video |
| **Bahasa kamera** | Rata-rata ganti shot ±5 detik (±160 potongan dalam 13,7 menit). Establishing → two-shot → close-up reaksi → insert (meteran token, pentol) → POV kaki berjalan → time-lapse langit (sore ke malam) | Gerak kamera bagus, tapi variasi jenis shot terbatas |
| **Horor** | Bangun pelan: gang sepi → tersesat → nenek muncul samar → close-up wajah dengan seringai gigi → kaki telanjang → jumpscare. Protagonis berkeringat, mata melotot | Ada reveal sosok & flash, tapi sosok tanpa wajah |
| **Struktur** | Komedi keluarga dulu (±3 menit) → konflik kecil (uang kembalian, adik ikut) → masuk tempat angker → teror → diselamatkan warga/hansip → penjelasan orang tua + flashback sedih → pesan moral | Struktur horor-mitos sudah ada, tapi tanpa babak komedi & resolusi warga |

**Kesimpulan:** yang membuatnya hidup adalah **tokoh berwajah yang ekspresif + dialog bersuara banyak + perpindahan shot yang rapat**. Efek film sudah dimiliki engine; yang kurang adalah lapisan tokoh dan dialog.

---

## 2. Pengembangan yang disarankan (urut dari dampak terbesar)

### A. Template baru `cartoon-story` (tokoh puppet dari gambar)
Kualitas ilustrasi setara referensi tidak realistis digambar dengan kode. Jalurnya: **gambar tokoh dibuat dengan AI (sekali, konsisten), engine yang menganimasikan**.

- Satu tokoh = satu folder bagian PNG transparan:
  `badan.png`, `kepala.png`, `mulut-tutup.png`, `mulut-buka.png`, `mulut-o.png`, `mata-buka.png`, `mata-tutup.png`, `alis-*.png`, `tangan-kiri-*.png`, `tangan-kanan-*.png` (pose: diam, nunjuk, pinggang, melambai).
- Engine menganimasikan: lip-sync dari waktu kata TTS (sudah ada di engine), kedip acak deterministik, napas, kepala miring, ganti pose tangan dengan transisi, gerak badan saat bicara, "menoleh" (flip).
- Ekspresi = set gambar wajah (`senang`, `sebal`, `takut`, `nangis`, `teriak`, `jahil`) plus overlay (keringat, air mata, rona merah, tanda `!`).
- Alternatif tanpa AI: tingkatkan `character.js` dengan gaya "anime" (garis tepi, shading, rambut berlapis, mata besar, motif baju). Lebih ringan, tapi tidak akan menyamai ilustrasi tangan.

### B. Mode dialog
```jsonc
"cast": {
  "hendri": { "folder": "tokoh/hendri", "voice": "id-ID-ArdiNeural", "pitch": "+8Hz", "rate": "+6%" },
  "dinda":  { "folder": "tokoh/dinda",  "voice": "id-ID-GadisNeural", "pitch": "+25Hz" },
  "ibu":    { "folder": "tokoh/ibu",    "voice": "id-ID-GadisNeural", "pitch": "-2Hz" }
},
"scenes": [
  { "id": "token", "bg": "latar/teras.jpg", "shot": "two-shot",
    "lines": [
      { "who": "ibu",    "text": "Le, tokennya mau habis. Beliin ya.", "expr": "sebal", "action": "nunjuk" },
      { "who": "hendri", "text": "Bentar to, Bu. Lagi seru.", "expr": "malas" },
      { "who": "ibu",    "text": "Sekarang!", "expr": "marah", "sfx": "hit" }
    ] }
]
```
- Satu scene bisa berisi banyak baris; engine membuat TTS per baris, menggerakkan mulut tokoh yang bicara, dan tokoh lain bereaksi (kedip, menoleh ke pembicara).
- Kamera otomatis: two-shot saat percakapan biasa, close-up ke pembicara saat baris emosional (`"cam": "close"`).
- Caption memakai warna per tokoh atau label nama kecil.

### C. Latar bergaya ilustrasi
- `bg` menerima foto/gambar AI, lalu engine memberi filter `"bgStyle": "ilustrasi"`: posterize ringan, garis tepi (edge detect), saturasi diatur, grain kertas.
- Grade per scene, bukan per video: `"grade": "hangat" | "horor" | "flashback" | "malam"`. Ini penting untuk pergantian dari komedi siang ke horor malam.
- Lapisan kabut/asap depan yang bisa dipakai di latar gambar mana pun.

### D. Kosakata shot baru
| Shot | Kegunaan |
|---|---|
| `establishing` | Lokasi baru (stasiun, kompleks, gang) dengan pan lambat + teks lokasi |
| `two-shot` / `ots` (over the shoulder) | Percakapan |
| `close` / `extreme-close` | Reaksi, mata, seringai hantu |
| `insert` | Benda penting: meteran token berbunyi, uang, pentol |
| `pov-walk` | Kaki berjalan, kamera goyang mengikuti langkah |
| `timelapse` | Langit sore → malam untuk tanda waktu berlalu |
| `flashback` | Grade gelap, tepi blur, suara bergema |

### E. Paket horor kartun
- Hantu punya wajah, tapi disimpan untuk klimaks: muncul samar → setengah badan → close-up seringai + `boom` + flash.
- Detail seram: kaki telanjang, rambut sanggul, kebaya lusuh, mangkuk berisi sesuatu, kursi goyang.
- Reaksi protagonis wajib: keringat, napas cepat (SFX), mata melotot, mundur.
- Jangan gore. Seram dari atmosfer, suara, dan wajah.

### F. Audio
- Suara per tokoh (pitch/rate beda) dan baris pendek-pendek.
- SFX gag komedi (`pop`, `boing`, `ding`) di babak awal, ambience horor di babak gang.
- Musik ceria → hening → drone horor; sting saat jumpscare.

---

## 3. Format perintah yang disarankan untuk user

Supaya hasil maksimal, user cukup mengisi kerangka ini (yang kosong pakai default):

```
JUDUL/IDE   : Anak iseng menjahili adik, malah tersesat di gang angker
GENRE       : horor komedi keluarga
TEMA/PESAN  : jangan bohong ke saudara
FORMAT      : YouTube 16:9, 8–12 menit   (atau Shorts 9:16, 60 dtk)
GAYA VISUAL : kartun anime semi-realis | chibi lucu | siluet sinematik | 3D low-poly
BAHASA      : Indonesia logat Jawa Timuran, santai, ada candaan

TOKOH:
- Raka, 14 th, rambut acak, kaos hitam bergambar, celana pendek; jahil tapi sayang adik; suara remaja cowok
- Sari, 7 th, rambut kuncir dua, kaos pink; cengeng, suka jajan; suara anak cewek cempreng
- Ibu, 40 th, daster batik, rambut dicepol; galak tapi lucu
- Nenek misterius, rambut putih disanggul, kebaya kusam, tanpa alas kaki; bicara pelan & serak

LOKASI: rumah baru di kompleks (siang), warung kelontong (sore), gang sempit samping rumah kosong (malam)

ALUR (babak):
1. Komedi pagi/sore di rumah (disuruh beli token, rebutan uang kembalian)
2. Adik merengek, Raka menjahili
3. Masuk gang, tersesat, lampu berkedip
4. Ketemu nenek → klimaks
5. Diselamatkan / keluar → penjelasan warga → twist

SUASANA: babak 1–2 hangat ceria; babak 3–4 horor berkabut; babak 5 sendu lalu lega
PROPORSI: 80% dialog, 20% narator
AKHIR   : selamat + twist (nenek ternyata sudah lama meninggal)
```

Skill lalu menerjemahkannya ke: `cast` (deskripsi tokoh + suara), daftar `scenes` berisi `lines` dialog, `grade` per babak, dan shot list.

---

## 4. Urutan kerja yang disarankan

1. **Mode dialog (B)** di engine: `lines` per scene, suara per tokoh, lip-sync ke pembicara. Ini bisa dipakai juga oleh karakter vektor `modern-2d` yang sudah ada, jadi langsung terasa.
2. **Grade per scene (C)**, supaya satu video bisa pindah dari hangat ke horor.
3. **Template `cartoon-story` (A)** dengan puppet PNG, plus panduan prompt AI untuk membuat lembar bagian tokoh yang konsisten (`references/prompt-gambar-video.md`).
4. **Shot baru (D)** dan paket horor kartun (E).
5. Perbarui `SKILL.md`: tambah baris "cerita bertokoh / kartun" di tabel template, dan kerangka perintah di bagian 3.

---

## Catatan hak cipta
- Premis cerita video Hendri (pindah rumah, beli token, adik minta pentol, gang tak berujung, nenek seram, tokoh bernama Hendri) **sama dengan video referensi ini**. Kalau mau diunggah, ganti nama tokoh, kota, detail kejadian, dan akhir cerita supaya jadi karya sendiri, bukan adaptasi tanpa izin.
- Jangan pakai tokoh atau kostum milik orang lain (referensi memakai jubah Akatsuki/Itachi dari Naruto). Untuk ms-motionlab, buat desain tokoh orisinal.
