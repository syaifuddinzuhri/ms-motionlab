# Asal paket

Disalin dari https://github.com/Vincentwei1021/video-shotcraft (lisensi Apache-2.0, hak cipta Wei Yihao).
Lisensi asli ada di file `LICENSE` di folder ini dan tetap berlaku untuk isi paket ini.
Disertakan di plugin MS MotionLab (folder `vendor/ms-motionlab-shotcraft`); perubahan dari upstream dicatat di bawah.

## Perubahan dari upstream
- Manifest `.claude-plugin/plugin.json` dibuang; skill/command/agent/MCP/hook didaftarkan lewat manifest plugin `ms-motionlab`.
- Folder `.git`, `.github`, demo/media README, dan test dibuang agar ringan.
