#!/usr/bin/env python3
"""Build compact local English MP3 banks using public-domain-data Piper voices."""
import argparse
import base64
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import wave

ROOT = Path(__file__).resolve().parents[1]
VOICE_IDS = ("ljspeech", "kristin", "norman")
NAMES = ("LJ Speech", "Kristin", "Norman")


def generation_version(worker, contents):
    """Change the offline cache version only when the generated bank changes."""
    digest = hashlib.sha256(contents.encode()).hexdigest()[:12]
    updated, count = re.subn(
        r"const CACHE = PREFIX \+ '(v\d+\.\d+\.\d+)(?:-[a-f0-9]+)?';",
        lambda match: f"const CACHE = PREFIX + '{match[1]}-{digest}';",
        worker, count=1,
    )
    if count != 1:
        raise RuntimeError("Service worker cache version could not be updated")
    return updated


def make_bank(letters, wav_path, synthesize):
    """Synthesize exactly 52 independently playable clips with the loaded voice."""
    clips = {}
    for letter in letters:
        sounds = {}
        for kind, phrase in (("letter", letter["spokenName"]), ("word", letter["exampleWord"])):
            synthesize(phrase, wav_path)
            result = subprocess.run(
                ["ffmpeg", "-nostdin", "-v", "error", "-i", str(wav_path),
                 "-af", "apad=pad_dur=0.12", "-ar", "22050", "-ac", "1",
                 "-c:a", "libmp3lame", "-b:a", "32k", "-f", "mp3", "pipe:1"],
                capture_output=True, check=True,
            )
            if len(result.stdout) < 500:
                raise RuntimeError(f"Empty audio: {letter['id']} {kind}")
            sounds[kind] = base64.b64encode(result.stdout).decode("ascii")
        clips[letter["id"]] = sounds
    if len(clips) != 26:
        raise RuntimeError("Expected all 26 letters")
    return clips


def generate(models_dir):
    # Limit only this short-lived generator's CPU affinity on Linux. No change
    # to system power profiles, fan control, Colibri or other applications.
    if hasattr(os, "sched_getaffinity"):
        try:
            available = sorted(os.sched_getaffinity(0))
            if len(available) > 2:
                os.sched_setaffinity(0, available[:2])
        except OSError:
            pass
    try:
        from piper_tts import PiperVoice
        module = "piper_tts"
    except ImportError:
        from piper import PiperVoice
        module = "piper"

    letters = json.loads((ROOT / "abc/languages/en.json").read_text())["alphabet"]
    if [letter["uppercase"] for letter in letters] != list("ABCDEFGHIJKLMNOPQRSTUVWXYZ"):
        raise RuntimeError("English pack does not contain A–Z in order")
    models_dir.mkdir(parents=True, exist_ok=True)
    bank = {}
    for identifier, label in zip(VOICE_IDS, NAMES, strict=True):
        key = "en_US-" + identifier + "-medium"
        model = models_dir / (key + ".onnx")
        config = Path(str(model) + ".json")
        print(f"Preparing {label}…", flush=True)
        if not (model.is_file() and config.is_file()):
            subprocess.run([sys.executable, "-m", module + ".download_voices",
                            "--data-dir", str(models_dir), key], check=True)
        voice = PiperVoice.load(str(model))
        with tempfile.TemporaryDirectory() as tmp:
            wav_path = Path(tmp) / "clip.wav"

            def synthesize(phrase, destination):
                with wave.open(str(destination), "wb") as wav:
                    voice.synthesize_wav(phrase + ".", wav)

            bank[identifier] = make_bank(letters, wav_path, synthesize)
        del voice
        print(f"  {label}: 52 clips ready", flush=True)

    contents = (
        "// Generated locally by tools/generate_piper_voices.py. See abc/VOICE_CREDITS.md.\n"
        "export const PIPER_AUDIO = " + json.dumps(bank, separators=(",", ":")) + ";\n"
    )
    output = ROOT / "abc/js/piper-recordings.js"
    sw = ROOT / "abc/sw.js"
    updated = generation_version(sw.read_text(), contents)
    # Publish only after every clip succeeds. Write each replacement atomically.
    for dest, text in ((output, contents), (sw, updated)):
        temp = dest.with_suffix(dest.suffix + ".tmp")
        temp.write_text(text, encoding="utf-8")
        temp.replace(dest)
    print(f"Done: {len(bank)*52} clips, {output.stat().st_size//1024} KiB of bundled audio.")
    print("Refresh the locally served game twice, then open Settings → Pronunciation voice.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--models-dir", type=Path, required=True)
    args = parser.parse_args()
    generate(args.models_dir.resolve())
