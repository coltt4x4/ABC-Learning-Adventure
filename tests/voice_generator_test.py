"""Tests for the optional developer-side Piper audio bank generator."""
from pathlib import Path
from types import SimpleNamespace
import importlib.util
import json
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("voice_generator", ROOT / "tools/generate_piper_voices.py")
generator = importlib.util.module_from_spec(spec)
spec.loader.exec_module(generator)


class VoiceGeneratorTests(unittest.TestCase):
    def test_all_letters_and_words_generated_in_order(self):
        letters = json.loads((ROOT / "abc/languages/en.json").read_text())["alphabet"]
        calls = []
        def synthesize(phrase, path):
            calls.append(phrase)
        with patch.object(generator.subprocess, "run", return_value=SimpleNamespace(stdout=b"ID3" + b"0"*600)) as run:
            clips = generator.make_bank(letters, Path("mock.wav"), synthesize)
        self.assertEqual(list(clips), list("abcdefghijklmnopqrstuvwxyz"))
        self.assertEqual(run.call_count, 52)
        self.assertEqual(calls[:2], ["ay", "Apple"])
        self.assertEqual(calls[-2:], ["zee", "Zebra"])

    def test_empty_clip_rejected(self):
        with patch.object(generator.subprocess, "run", return_value=SimpleNamespace(stdout=b"")):
            with self.assertRaises(RuntimeError):
                generator.make_bank([{"id":"a","spokenName":"ay","exampleWord":"Apple"}],
                                    Path("mock.wav"), lambda *args: None)

    def test_new_bank_updates_service_worker_cache_and_is_idempotent(self):
        worker = "const CACHE = PREFIX + 'v0.1.6';"
        updated = generator.generation_version(worker, "bank contents")
        self.assertRegex(updated, r"v0\.1\.6-[0-9a-f]{12}")
        self.assertEqual(generator.generation_version(updated, "bank contents"), updated)
        self.assertNotEqual(generator.generation_version(updated, "different"), updated)
        with self.assertRaises(RuntimeError):
            generator.generation_version("invalid", "bank contents")


if __name__ == "__main__":
    unittest.main()
