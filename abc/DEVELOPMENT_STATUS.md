# ABC Learning Adventure — Foundation review

Version 0.1.2 — ready for owner testing; not released.

## Implemented

- Valid browser ES module imports with asynchronous startup and visible error recovery.
- Real English JSON alphabet containing A–Z; only validated installed packs are selectable.
- Hash navigation supporting direct routes, Back/Forward and known-route fallback.
- Accessible settings controls with local persistence; high contrast and reduced motion apply.
- Versioned namespace-scoped progress, migration, malformed save recovery, safe import/export and reset.
- Responsive original green/cream visual palette, visible focus, keyboard skip link and touch targets.
- Picture-based alphabet study with 26 original illustrations, selectable letter gallery and Previous/Next controls. Viewing letters does not confer mastery or achievements.
- Scoped service worker, versioned cache, manifest and original local icons.

## Verification

- TESTED AND PASSED: 13 Node test groups using real source modules with storage,
  DOM and service-worker doubles; asset paths and complete alphabet checked.
- TESTED AND PASSED: JS syntax checks and JSON parse checks.
- BLOCKED: real browser automation. Chromium executable was unavailable/broken
  in the development environment; the separate browser could not connect to
  the local preview. Browser test script supplied but not executed to completion.
- NOT VERIFIED: real desktop/mobile browser behavior, offline installation,
  screen reader use and WCAG 2.2 AA compliance.

## Not started / pending

- Educational gameplay and achievement criteria.
- Local speech synthesis and audio.
- Spanish and other languages; only English is currently supported.
- Cross-tab save synchronization and real iPhone/Android testing.

Audio and difficulty settings are stored now but will affect gameplay only after
the activity/audio modules are implemented. The user should test this branch before
a merge or production deployment. Qwen's original source remains unchanged in
the baseline archive/branch.
