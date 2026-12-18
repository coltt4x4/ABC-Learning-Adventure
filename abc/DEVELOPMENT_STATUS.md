# ABC Learning Adventure — Foundation review

Version 0.1.6 — ready for owner testing; not released.

## Implemented

- Valid browser ES module imports with asynchronous startup and visible error recovery.
- Real English JSON alphabet containing A–Z; only validated installed packs are selectable.
- Hash navigation supporting direct routes, Back/Forward and known-route fallback.
- Accessible settings controls with local persistence; high contrast and reduced motion apply.
- Versioned namespace-scoped progress, migration, malformed save recovery, safe import/export and reset.
- Responsive original green/cream visual palette, visible focus, keyboard skip link and touch targets.
- Level 1: picture-based flashcards with 26 original illustrations, a selectable letter gallery and Previous/Next controls. Flashcard Explorer records all letters viewed, not mastery.
- Level 2: match letters to pictures in either order across all 26 letters; shuffled picture order, 3–5 pairs per round, gentle retry feedback and replay. Matching Champion requires a correct match for each letter.
- English pronunciation: separate Hear letter and Hear word controls on flashcards, spoken example words after a correct match, adjustable rate and speech on/off; bundled US English recordings played directly through browser media audio. Settings offers available voice banks, preview, and device-local voice preference. Three complete Piper voice banks (LJ Speech, Kristin and Norman, 156 total clips) are bundled, with the basic voice retained as a fallback. The user reports that the previously identified pronunciation issues have been resolved.
- Device-local learning progress and separate achievement criteria; no score for wrong guesses, no account, no timer.
- Scoped service worker, versioned cache, manifest and original local icons.

## Verification

- TESTED AND PASSED: 22 Node test groups using real source modules with storage,
  DOM and service-worker doubles; asset paths, complete alphabet, all matching rounds, selection in either order, achievement persistence, pronunciation controls, local voice selection, and bundled audio playback priority, voice selection, old-save migration and voice preview wiring checked. All 52 basic MP3 clips and all 156 uploaded neural MP3 clips decoded successfully with FFmpeg; all 156 neural recordings contain non-silent audio. Cache suffix verified against the generated bank.
- TESTED AND PASSED: JS syntax checks and JSON parse checks.
- BLOCKED: real browser automation. Chromium executable was unavailable/broken
  in the development environment; the separate browser could not connect to
  the local preview. Browser test script supplied but not executed to completion.
- OWNER TESTED: browser playback via Bluetooth headset on the NUC; the owner reports previously identified pronunciation issues resolved.
- NOT VERIFIED: independently listening to every neural clip, broader desktop/mobile browser behavior, offline installation,
  screen reader use and WCAG 2.2 AA compliance.

## Not started / pending

- Additional educational activities beyond the two requested levels.
- Wider pronunciation listening QA across all recordings and device/browser combinations.
- Music and sound effects.
- Spanish and other languages; only English is currently supported.
- Cross-tab save synchronization and real iPhone/Android testing.

Difficulty applies to matching board size. Speech and speech-rate settings apply now. Music and sound effects are planned. The user should test this branch before
a merge or production deployment. Qwen's original source remains unchanged in
the baseline archive/branch.
