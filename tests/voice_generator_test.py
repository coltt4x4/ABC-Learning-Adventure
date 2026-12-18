"""Tests for the optional developer-side Piper audio bank generator."""
from pathlib import Path
from types import SimpleNamespace
import importlib.util
import json
import tempfile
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
        self.assertEqual(calls[:2], ["Letter A", "Apple"])
        self.assertEqual(calls[19], "jelly fish")
        self.assertEqual(calls[43], "vie uh lin")
        self.assertEqual(calls[49], "yo yo")
        self.assertEqual(calls[-2:], ["[[ zˈiː ]]", "Zebra"])

    def test_targeted_word_repair_preserves_letter_and_other_words(self):
        letters = json.loads((ROOT / "abc/languages/en.json").read_text())["alphabet"]
        targets = generator.repair_targets(letters, ["a", "z"], ["j", "j"])
        self.assertEqual([(letter["id"], kind) for letter, kind in targets],
                         [("a", "letter"), ("j", "word"), ("z", "letter")])
        bank = {letter["id"]:{"letter":"old-letter","word":"old-word"} for letter in letters}
        with patch.object(generator, "make_clip", side_effect=lambda phrase,*_: phrase):
            generator.repair_bank(bank, targets, Path("mock.wav"), lambda *_: None)
        self.assertEqual(bank["j"], {"letter":"old-letter", "word":"jelly fish"})
        self.assertEqual(bank["a"], {"letter":"Letter A", "word":"old-word"})
        self.assertEqual(bank["z"], {"letter":"[[ zˈiː ]]", "word":"old-word"})
        self.assertEqual(bank["b"], {"letter":"old-letter", "word":"old-word"})

    def test_repair_requires_complete_existing_bank(self):
        letters = json.loads((ROOT / "abc/languages/en.json").read_text())["alphabet"]
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "bank.js"
            path.write_text("export const PIPER_AUDIO = {};")
            with self.assertRaises(RuntimeError):
                generator.load_existing_bank(path, letters)
            bank = {voice:{letter["id"]:{"letter":"clipA","word":"clipB"} for letter in letters}
                    for voice in generator.VOICE_IDS}
            path.write_text("export const PIPER_AUDIO = " + json.dumps(bank) + ";")
            self.assertEqual(generator.load_existing_bank(path, letters), bank)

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
