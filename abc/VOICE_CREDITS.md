# English voice recordings

The optional neural pronunciation bank is synthesized locally with [Piper](https://github.com/OHF-Voice/piper1-gpl). Only the generated MP3 assets are incorporated into the game; no Piper code, model weights, or inference service is distributed with the web app.

The selected US English, medium-quality Piper voice models are published in [rhasspy/piper-voices](https://huggingface.co/rhasspy/piper-voices):

- **LJ Speech (female)** — [model card](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/ljspeech/medium/MODEL_CARD); [LJ Speech dataset](https://keithito.com/LJ-Speech-Dataset/) (public domain).
- **Kristin (female)** — [model card](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/kristin/medium/MODEL_CARD); recordings from LibriVox, listed as public domain.
- **Norman (male)** — [model card](https://huggingface.co/rhasspy/piper-voices/blob/main/en/en_US/norman/medium/MODEL_CARD); recordings from LibriVox, listed as public domain.

HFC Male was not selected for this build because its model card describes a noncommercial/share-alike training-data license.

The basic offline voice is generated with FFmpeg's Flite voice and retained as a fallback.

Model attribution and publicly stated dataset terms were checked, but no legal determination about the rights to every generated recording or international distribution is made here.
