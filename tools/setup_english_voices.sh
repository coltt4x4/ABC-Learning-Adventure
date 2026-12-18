#!/usr/bin/env bash
# One-time development task. No system package changes or running service.
set -euo pipefail
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
CACHE="${XDG_CACHE_HOME:-$HOME/.cache}/leo-interactive/abc-voices"
VENV="$CACHE/venv"
if ! command -v ffmpeg >/dev/null; then
  echo "FFmpeg is required. Install it with: sudo apt install ffmpeg" >&2
  exit 1
fi
mkdir -p "$CACHE/models"
if [ ! -x "$VENV/bin/python" ]; then
  echo "Creating a dedicated Python environment..."
  python3 -m venv "$VENV" || { echo "Please install python3-venv and retry." >&2; exit 1; }
fi
PY="$VENV/bin/python"
if ! "$PY" -c 'import importlib.util as u; assert u.find_spec("piper_tts") or u.find_spec("piper")' >/dev/null 2>&1; then
  echo "Installing Piper into the dedicated environment..."
  "$PY" -m pip install piper-tts
fi
export OMP_NUM_THREADS=2
export OPENBLAS_NUM_THREADS=2
"$PY" "$ROOT/tools/generate_piper_voices.py" --models-dir "$CACHE/models" "$@"
