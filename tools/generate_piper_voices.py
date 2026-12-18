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


def generation_version(worker, contents, companion=""):
    """Change the offline cache version only when the generated bank changes."""
    digest = hashlib.sha256((contents+companion).encode()).hexdigest()[:12]
    updated, count = re.subn(
        r"const CACHE = PREFIX \+ '(v\d+\.\d+\.\d+)(?:-[a-f0-9]+)?';",
        lambda match: f"const CACHE = PREFIX + '{match[1]}-{digest}';",
        worker, count=1,
    )
    if count != 1:
        raise RuntimeError("Service worker cache version could not be updated")
    return updated


def letter_input(letter):
    # The isolated A phoneme can be unstable in these sentence-trained
    # voices. "Letter A" supplies natural context for the letter name.
    # Z must begin with the voiced /z/, rather than the unvoiced /s/ in C.
    explicit = {"a": "Letter A", "z": "[[ zˈiː ]]"}
    return explicit.get(letter["id"], letter["spokenName"])


def word_input(letter):
    # A word boundary makes the compound easier for the voice model to
    # articulate, without changing the vocabulary word shown to the learner.
    if letter["exampleWord"].casefold() == "jellyfish":
        return "jelly fish"
    if letter["exampleWord"].casefold() == "yo-yo":
        return "yo yo"
    if letter["exampleWord"].casefold() == "violin":
        return "vie uh lin"
    return letter["exampleWord"]


def make_clip(phrase, wav_path, synthesize):
    synthesize(phrase, wav_path)
    result = subprocess.run(
        ["ffmpeg", "-nostdin", "-v", "error", "-i", str(wav_path),
         "-af", "apad=pad_dur=0.12", "-ar", "22050", "-ac", "1",
         "-c:a", "libmp3lame", "-b:a", "32k", "-f", "mp3", "pipe:1"],
        capture_output=True, check=True,
    )
    if len(result.stdout) < 500:
        raise RuntimeError(f"Empty audio: {phrase}")
    return base64.b64encode(result.stdout).decode("ascii")


def make_bank(letters, wav_path, synthesize):
    """Synthesize exactly 52 independently playable clips with the loaded voice."""
    clips = {}
    for letter in letters:
        sounds = {}
        for kind, phrase in (("letter", letter_input(letter)), ("word", word_input(letter))):
            sounds[kind] = make_clip(phrase, wav_path, synthesize)
        clips[letter["id"]] = sounds
    if len(clips) != 26:
        raise RuntimeError("Expected all 26 letters")
    return clips


def load_existing_bank(output, letters):
    """Allow a single-letter repair only when a complete generated bank exists."""
    try:
        source = output.read_text(encoding="utf-8")
        bank = json.loads(source.split("export const PIPER_AUDIO = ", 1)[1].strip().removesuffix(";"))
        if not all(
            isinstance(bank[voice][letter["id"]][kind], str) and bank[voice][letter["id"]][kind]
            for voice in VOICE_IDS for letter in letters for kind in ("letter", "word")
        ):
            raise ValueError("Incomplete recording bank")
    except (OSError, IndexError, KeyError, ValueError, TypeError) as exc:
        raise RuntimeError("Generate the full bank first: bash tools/setup_english_voices.sh") from exc
    return bank


def repair_targets(letters, repair_letters=None, repair_words=None):
    return [(letter, kind) for letter in letters
            for kind, selected in (("letter", repair_letters), ("word", repair_words))
            if letter["id"] in (selected or [])]


def repair_bank(bank, selected, wav_path, synthesize):
    """Replace only the selected recordings; leave all other clips intact."""
    for letter, kind in selected:
        phrase = letter_input(letter) if kind == "letter" else word_input(letter)
        bank[letter["id"]][kind] = make_clip(phrase, wav_path, synthesize)


def generate(models_dir, repair_letters=None, repair_words=None):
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
    output = ROOT / "abc/js/piper-recordings.js"
    selected = repair_targets(letters, repair_letters, repair_words)
    bank = load_existing_bank(output, letters) if selected else {}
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

            if selected:
                repair_bank(bank[identifier], selected, wav_path, synthesize)
            else:
                bank[identifier] = make_bank(letters, wav_path, synthesize)
        del voice
        corrected = ", ".join(letter["uppercase"] if kind == "letter" else letter["exampleWord"] for letter, kind in selected)
        print(f"  {label}: {corrected} corrected" if selected else f"  {label}: 52 clips ready", flush=True)

    contents = (
        "// Generated locally by tools/generate_piper_voices.py. See abc/VOICE_CREDITS.md.\n"
        "export const PIPER_AUDIO = " + json.dumps(bank, separators=(",", ":")) + ";\n"
    )
    sw = ROOT / "abc/sw.js"
    companion = ROOT / "abc/js/multilingual-recordings.js"
    updated = generation_version(sw.read_text(), contents, companion.read_text() if companion.is_file() else "")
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
    parser.add_argument("--repair-letter", action="append", choices=list("abcdefghijklmnopqrstuvwxyz"),
                        help="Regenerate selected letter names only; repeat the flag for multiple letters")
    parser.add_argument("--repair-word", action="append", choices=list("abcdefghijklmnopqrstuvwxyz"),
                        help="Regenerate selected example words only; repeat for multiple words")
    args = parser.parse_args()
    generate(args.models_dir.resolve(), args.repair_letter, args.repair_word)
