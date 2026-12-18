# ABC Learning Adventure — Foundation review

Version 0.1.3 — ready for owner testing; not released.

## Implemented

- Valid browser ES module imports with asynchronous startup and visible error recovery.
- Real English JSON alphabet containing A–Z; only validated installed packs are selectable.
- Hash navigation supporting direct routes, Back/Forward and known-route fallback.
- Accessible settings controls with local persistence; high contrast and reduced motion apply.
- Versioned namespace-scoped progress, migration, malformed save recovery, safe import/export and reset.
- Responsive original green/cream visual palette, visible focus, keyboard skip link and touch targets.
- Level 1: picture-based flashcards with 26 original illustrations, a selectable letter gallery and Previous/Next controls. Flashcard Explorer records all letters viewed, not mastery.
- Level 2: match letters to pictures in either order across all 26 letters; shuffled picture order, 3–5 pairs per round, gentle retry feedback and replay. Matching Champion requires a correct match for each letter.
- Device-local learning progress and separate achievement criteria; no score for wrong guesses, no account, no timer.
- Scoped service worker, versioned cache, manifest and original local icons.

## Verification

- TESTED AND PASSED: 16 Node test groups using real source modules with storage,
  DOM and service-worker doubles; asset paths, complete alphabet, all matching rounds, selection in either order, and achievement persistence checked.
- TESTED AND PASSED: JS syntax checks and JSON parse checks.
- BLOCKED: real browser automation. Chromium executable was unavailable/broken
  in the development environment; the separate browser could not connect to
  the local preview. Browser test script supplied but not executed to completion.
- NOT VERIFIED: real desktop/mobile browser behavior, offline installation,
  screen reader use and WCAG 2.2 AA compliance.

## Not started / pending

- Additional educational activities beyond the two requested levels.
- Local speech synthesis and audio.
- Spanish and other languages; only English is currently supported.
- Cross-tab save synchronization and real iPhone/Android testing.

Difficulty applies to matching board size. Audio settings are stored for future audio modules. The user should test this branch before
a merge or production deployment. Qwen's original source remains unchanged in
the baseline archive/branch.
