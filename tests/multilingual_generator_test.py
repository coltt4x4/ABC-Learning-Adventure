"""Tests run without Piper, model files, or network access."""
import json
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"tools"))
import generate_multilingual_voices as generator


class MultilingualGeneratorTests(unittest.TestCase):
    def test_selected_spanish_voice_matches_spain_locale(self):
        pack=json.loads((ROOT/"abc/languages/es.json").read_text())
        self.assertEqual(pack["locale"],"es-ES")
        self.assertEqual(generator.VOICES["es"],("carlfm","es_ES-carlfm-x_low"))

    def test_every_language_has_complete_synthesis_inputs(self):
        for code,count in {"es":27,"fr":26,"de":26}.items():
            letters=json.loads((ROOT/"abc/languages"/(code+".json")).read_text())["alphabet"]
            with patch.object(generator,"make_clip",side_effect=lambda phrase,*args: phrase) as make:
                bank=generator.generate_bank(letters,Path("mock.wav"),lambda *_:None)
            self.assertEqual(len(bank),count)
            self.assertEqual(make.call_count,count*2)
            self.assertEqual(bank[letters[0]["id"]]["word"],letters[0]["exampleWord"])
            if code=="es":
                self.assertEqual(bank["ñ"],{"letter":"eñe","word":"ñandú"})

    def test_repair_preserves_other_recordings(self):
        letters=json.loads((ROOT/"abc/languages/es.json").read_text())["alphabet"]
        bank={letter["id"]:{"letter":"old-letter","word":"old-word"} for letter in letters}
        with patch.object(generator,"make_clip",side_effect=lambda phrase,*args:phrase):
            generator.repair_bank(bank,letters,[("word","ñ")],Path("mock.wav"),lambda *_:None)
        self.assertEqual(bank["ñ"],{"letter":"old-letter","word":"ñandú"})
        self.assertEqual(bank["a"],{"letter":"old-letter","word":"old-word"})
        with self.assertRaises(RuntimeError):
            generator.repair_bank({},letters,[("word","ñ")],Path("mock.wav"),lambda *_:None)

    def test_spanish_letter_names_only_preserve_vocabulary(self):
        letters=json.loads((ROOT/"abc/languages/es.json").read_text())["alphabet"]
        expected="a|be|ce|de|e|efe|ge|hache|i|jota|ka|ele|eme|ene|eñe|o|pe|cu|erre|ese|te|u|uve|uve doble|equis|ye|zeta".split("|")
        self.assertEqual([letter["spokenName"] for letter in letters], expected)
        bank={letter["id"]:{"letter":"old-letter","word":"existing-"+letter["id"]} for letter in letters}
        with patch.object(generator,"make_clip",side_effect=lambda phrase,*args:phrase) as make:
            generator.repair_bank(bank,letters,[("letter",letter["id"]) for letter in letters],Path("mock.wav"),lambda *_:None)
        self.assertEqual(make.call_count,27)
        for letter,name in zip(letters,expected,strict=True):
            self.assertEqual(bank[letter["id"]],{"letter":name,"word":"existing-"+letter["id"]})

    def test_change_either_recording_bank_updates_cache(self):
        sw="const CACHE = PREFIX + 'v0.1.7';"
        base=generator.generation_version(sw,"en","abc")
        self.assertNotEqual(base,generator.generation_version(sw,"changed","abc"))
        self.assertNotEqual(base,generator.generation_version(sw,"en","changed"))

if __name__=="__main__":
    unittest.main()
