# ABC Learning Adventure — Two-level test build (0.1.8)

Free, privacy-conscious alphabet learning by Leo Interactive. This test build provides two learning levels, four selectable learning languages and device-local achievements.

## Try it on your NUC

1. Extract the repository ZIP into a new folder (keep the original Qwen ZIP).
2. Open a terminal in the extracted repository folder, which contains the `abc` directory.
3. Run:

   ```bash
   python3 -m http.server 8081 --bind 127.0.0.1
   ```

4. Open http://127.0.0.1:8081/abc/ in Firefox or Chromium.
5. Press Ctrl+C in the server terminal to stop it.

Do not double-click index.html: ES modules, JSON fetch and the offline service
worker require a web server. HTTPS or localhost is required for offline caching.

## Regenerate the bundled natural English voices (optional, developer only)

All three natural English voice banks are included in this test build. English Y now uses Yo-yo instead of Yak; its word clip temporarily uses the basic voice until the three natural clips are regenerated with `bash tools/setup_english_voices.sh --repair-word y`. Players do not need Piper, Python packages or model downloads. To regenerate the recordings for development, run from the repository root:

```bash
bash tools/setup_english_voices.sh
```

This creates an isolated Python environment and downloads Piper and three medium
US English models (LJ Speech, Kristin, Norman) into your user cache. It requires
internet access for this one-time setup, plus Python venv and FFmpeg. It does not
install a system service or include the model weights in the game. The synthesis
process limits its CPU affinity to two available logical CPUs on Linux where possible.

After successful completion, refresh the local game twice. Settings now offers
all three voices, a preview, and the basic offline fallback. The default is
LJ Speech when the natural banks are present; an explicitly selected voice is
remembered on the device. Test the letters and words, then commit the generated
`abc/js/piper-recordings.js` and updated `abc/sw.js` to the test branch.
Do not commit the virtual environment or model files.
See [voice credits](VOICE_CREDITS.md) for provenance.

## Generate the three additional voices (owner/developer only)

This build includes complete visual activities for Spanish, French and German;
English recordings are already bundled. The new languages use a matching local
device voice if available until the prepared recording bank is generated. On
the NUC run:

```bash
bash tools/setup_multilingual_voices.sh
```

This reuses the existing Piper environment and cached models. It downloads
CarlFM (Spanish, Spain; x_low quality), SIWIS (French, medium), and
Thorsten (German, medium). It generates 158 clips: 54 Spanish, 52 French, 52 German. The
English clips and English voice preference are not modified. Actual speech
quality requires owner listening tests. Refresh the game twice and choose a
language; Settings will show its bundled voice once generated. Share
`abc/js/multilingual-recordings.js` and `abc/sw.js` after QA for inclusion
in the repository. Players will not require Piper once the recordings are bundled.
Use `--language es` (or `fr`/`de`) to generate a single language, and
`--language es --repair-letter ñ` or `--language es --repair-word ñ` for
individual corrections. To update Spanish to speak bare letter names without
"Letra", use `bash tools/setup_multilingual_voices.sh --language es --letters-only`
after creating the full bank. This preserves all word clips and other languages.
Spanish uses the Spain accent. To replace an older Ald recording bank, run
`bash tools/setup_multilingual_voices.sh --language es` to generate all 54
Spanish clips with CarlFM; French, German and English clips are unchanged.
French is France French and German is Germany German.

## Test checklist

- Main menu shows Level 1 flashcards and Level 2 matching; both are available so learners can study or practice at their own pace.
- Level 1 shows 26 uppercase/lowercase pairs, recognizable original pictures, and example words. Check the large A–Z study card, Previous/Next and the selectable picture gallery. Tap Hear letter and Hear word separately on each card; navigating to another card cancels ongoing pronunciation.
- Level 2 shows shuffled pictures alongside letters. Select a letter, then its picture (or the reverse). Incorrect pairs give a gentle retry; correct pairs show a check mark, are locked and pronounce the matched word if speech is enabled. Complete all pairs and select Next round until all 26 letters are matched. Play again starts a new game.
- My Achievements shows Flashcard Explorer after exploring all 26 flashcards and Matching Champion after matching each of the 26 letters at least once. Flashcard exploration is not counted as a correct answer. Unique-letter progress and correct-answer counts are saved per language. Individual in-progress rounds restart when leaving or reloading the activity; accumulated learning progress remains.
- Select English, Spanish, French or German. Spanish includes all 27 letters (Ñ); French and German cover the basic 26-letter alphabet. French accents are included in words, while extra German umlaut/Eszett lessons are planned. Menus remain in English. Check language-specific example words, illustrations, voice availability and independent progress.
- Change difficulty, speech/sounds/music, high contrast, reduced motion and speech
  rate; reload; confirm the preferences are retained. The two accessibility
  modes apply now; difficulty sets 3, 4 or 5 pairs per round (the final round may be smaller). Speech and speech rate apply to pronunciation now. Music and sound-effects preferences are saved for future activities.
- Use browser Back and Forward, and keyboard Tab/Enter, to navigate.
- Narrow the browser to phone width and check that everything remains readable.
- Export progress, reset the game's progress, then import the exported file.
  These are local operations. The reset keeps preferences and other games' data.
- Wait for the footer to say offline files are ready. Use the browser's offline
  mode or disconnect networking, then reload. Reconnect after testing.
- Report browser/device, exact action, and any console errors.

## Development

All 47 illustrations are original local 256-color WebP assets. The language packs share appropriate objects across languages.
English pronunciation plays bundled US English MP3 clips through the browser media output, avoiding system speech engines that may use a different audio output device. The basic voice has 52 clips (about 212 KiB including encoding); three bundled neural banks contain 156 clips (about 1.15 MiB including encoding) and can be regenerated locally using the instructions above. The clips are available without a network connection. Speech playback and voice quality depend on the device/browser; the basic voice was generated with FFmpeg/Flite and the three natural voice banks with Piper on the owner’s NUC. No application dependencies, remote services, online accounts, telemetry or
player database. Source files use relative paths; the offline cache is scoped
to the game directory. Save key: `leo-interactive.abc.save`. Progress is
separated by language. Backups of malformed saves use namespaced recovery keys.
Local browser storage can be cleared by the browser or user; export backups
for safekeeping. Do not edit progress in multiple tabs at once (cross-tab
synchronization is not implemented).

### Automated tests (optional)

From the repository root, with a recent Node.js installation (tested on Node 24):

```bash
node --test tests/foundation.test.mjs
```

These tests exercise pronunciation routing, local voice selection, offline audio coverage and matching rules, both selection orders, complete 26-letter progression, achievement persistence, storage, language loading, router behavior using a DOM double, service-worker logic using a cache double, and packaged assets.
For real browser smoke tests, Python Playwright and Chromium must be installed:

```bash
python3 tests/browser_test.py
```

The test program starts a temporary local HTTP server. Set CHROMIUM_PATH to a
working Chromium binary if needed.

## Remaining work

Additional game activities, music, sound effects, more languages, and device-specific accessibility/installability checks remain
pending. WCAG 2.2 AA is a design target, not a verified certification.

See DEVELOPMENT_STATUS.md. MIT license (repository root).
