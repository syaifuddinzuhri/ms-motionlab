#!/usr/bin/env bash
# Pastikan engine/node_modules siap. Dependensi disimpan di CLAUDE_PLUGIN_DATA (tetap ada
# walau plugin di-update), lalu di-link ke folder engine versi yang aktif.
# Install baru hanya jalan kalau package-lock.json berubah. Jalan di background, nggak nahan sesi.
set -u
ROOT="${CLAUDE_PLUGIN_ROOT:-$(cd "$(dirname "$0")/.." && pwd)}"
ENGINE="$ROOT/skills/ms-motionlab/engine"
DATA="${CLAUDE_PLUGIN_DATA:-$HOME/.claude/plugins/data/ms-motionlab}"
DEPS="$DATA/engine-deps"
LOG="$DATA/setup.log"
command -v node >/dev/null 2>&1 || exit 0
[ -f "$ENGINE/package.json" ] || exit 0
mkdir -p "$DEPS"

LOCK_HASH=$(shasum "$ENGINE/package-lock.json" 2>/dev/null | cut -d' ' -f1)
READY="$DEPS/.ready-$LOCK_HASH"

link() {
  if [ ! -e "$ENGINE/node_modules" ] || [ "$(readlink "$ENGINE/node_modules")" != "$DEPS/node_modules" ]; then
    rm -rf "$ENGINE/node_modules" 2>/dev/null
    ln -s "$DEPS/node_modules" "$ENGINE/node_modules"
  fi
}

if [ -f "$READY" ] && [ -d "$DEPS/node_modules" ]; then link; exit 0; fi

# install di background (sekali per versi dependensi)
(
  exec >>"$LOG" 2>&1
  echo "== $(date) install deps untuk lock $LOCK_HASH"
  cp "$ENGINE/package.json" "$ENGINE/package-lock.json" "$DEPS/"
  cd "$DEPS" && npm ci --no-audit --no-fund && npx playwright install chromium \
    && rm -f "$DEPS"/.ready-* && touch "$READY" && link && echo "== siap"
) </dev/null &
exit 0
