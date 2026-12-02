# video-skill

Kumpulan Claude skill buat produksi video.

## Skills

| Skill | Fungsi |
|---|---|
| [`video-produksi-ai`](video-produksi-ai/SKILL.md) | Skill utama, segala genre (edukasi, sejarah, religi, motivasi, fakta unik, cerita anak, horor, promosi, tutorial): ide, riset, naskah, scene, prompt gambar & video AI, voice-over, judul, thumbnail. |
| [`video-horor-mitos-nusantara`](video-horor-mitos-nusantara/SKILL.md) | Versi khusus horor: paket produksi video animasi horor mitos Jawa/Sunda/Nusantara: riset, naskah narasi, scene, prompt gambar & video AI, narasi ElevenLabs, metadata YouTube. Long-form 16:9 + Shorts 9:16. |

## Cara pakai
- **Claude.ai / desktop app:** upload folder skill (zip) lewat Settings → Capabilities → Skills, atau simpan dari kartu review di chat.
- **Claude Code:** salin folder skill ke `~/.claude/skills/` (global) atau `.claude/skills/` di project.

Contoh prompt:
- *"bikinin video edukasi 10 menit tentang cara kerja internet"*
- *"bikin Shorts fakta unik tentang Gunung Bromo"*
- *"bikinin video horor tentang sandekala"*
