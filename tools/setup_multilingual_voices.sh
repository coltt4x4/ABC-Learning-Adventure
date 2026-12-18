#!/usr/bin/env bash
# One-time developer generation; reuses the isolated Piper install and model cache.
set -euo pipefail
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
CACHE="${XDG_CACHE_HOME:-$HOME/.cache}/leo-interactive/abc-voices"
VENV="$CACHE/venv"
if ! command -v ffmpeg >/dev/null; then
  echo "FFmpeg is required. Install it with: sudo apt install ffmpeg" >&2; exit 1
fi
mkdir -p "$CACHE/models"
if [ ! -x "$VENV/bin/python" ]; then
  python3 -m venv "$VENV" || { echo "Please install python3-venv and retry." >&2; exit 1; }
fi
PY="$VENV/bin/python"
if ! "$PY" -c 'from importlib.metadata import version; assert tuple(map(int,version("piper-tts").split(".")[:2])) >= (1,5)' >/dev/null 2>&1; then
  "$PY" -m pip install --upgrade 'piper-tts>=1.5'
fi
export OMP_NUM_THREADS=2
export OPENBLAS_NUM_THREADS=2
"$PY" "$ROOT/tools/generate_multilingual_voices.py" --models-dir "$CACHE/models" "$@"
