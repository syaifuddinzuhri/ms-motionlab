# Asal paket

Disalin dari https://github.com/EveryInc/product-launch-video (lisensi MIT, hak cipta Every Media, Inc.).
Lisensi asli ada di file `LICENSE` di folder ini dan tetap berlaku untuk isi paket ini.
Disertakan di plugin MS MotionLab (folder `vendor/ms-motionlab-launch`); perubahan dari upstream dicatat di bawah.

## Perubahan dari upstream
- Manifest `.claude-plugin/plugin.json` dibuang; skill/command/agent/MCP/hook didaftarkan lewat manifest plugin `ms-motionlab`.
- Folder `.git`, `.github`, demo/media README, dan test dibuang agar ringan.
- `SKILL.md` asli berupa symlink ke `.claude/skills/product-launch-video/SKILL.md`; diganti file biasa dan salinan di `.claude/` dibuang.
