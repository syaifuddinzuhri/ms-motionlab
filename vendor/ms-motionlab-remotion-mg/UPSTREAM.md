# Asal paket

Disalin dari https://github.com/haidrrrry/claude-remotion-skill (lisensi MIT, hak cipta haidrrrry).
Lisensi asli ada di file `LICENSE` di folder ini dan tetap berlaku untuk isi paket ini.
Disertakan di plugin MS MotionLab (folder `vendor/ms-motionlab-remotion-mg`); perubahan dari upstream dicatat di bawah.

## Perubahan dari upstream
- Manifest `.claude-plugin/plugin.json` dibuang; skill/command/agent/MCP/hook didaftarkan lewat manifest plugin `ms-motionlab`.
- Folder `.git`, `.github`, demo/media README, dan test dibuang agar ringan.
