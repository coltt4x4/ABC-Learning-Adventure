# ABC Learning Adventure — Phase 1 test build (0.1.2)

Free, privacy-conscious alphabet learning by Leo Interactive. This is a corrected
foundation preview, not a completed educational game.

## Try it on your NUC

1. Extract the repository ZIP into a new folder (keep the original Qwen ZIP).
2. Open a terminal in the extracted repository folder, which contains the `abc` directory.
3. Run:

   ```bash
   python3 -m http.server 8080 --bind 127.0.0.1
   ```

4. Open http://127.0.0.1:8080/abc/ in Firefox or Chromium.
5. Press Ctrl+C in the server terminal to stop it.

Do not double-click index.html: ES modules, JSON fetch and the offline service
worker require a web server. HTTPS or localhost is required for offline caching.

## Test checklist

- Main menu loads and unavailable game modes are disabled.
- Learn the Alphabet shows 26 uppercase/lowercase pairs, recognizable original pictures, and example words. Check the large A–Z study card, Previous/Next and the selectable picture gallery.
- Language offers English only, with additional language packs planned.
- Change difficulty, speech/sounds/music, high contrast, reduced motion and speech
  rate; reload; confirm the preferences are retained. The two accessibility
  modes apply now; audio and difficulty affect future activities only.
- Use browser Back and Forward, and keyboard Tab/Enter, to navigate.
- Narrow the browser to phone width and check that everything remains readable.
- Export progress, reset the game's progress, then import the exported file.
  These are local operations. The reset keeps preferences and other games' data.
- Wait for the footer to say offline files are ready. Use the browser's offline
  mode or disconnect networking, then reload. Reconnect after testing.
- Report browser/device, exact action, and any console errors.

## Development

All 26 original illustrations are local 256-color WebP assets (about 719 KiB total).
No application dependencies, remote services, online accounts, telemetry or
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

These tests exercise storage, language loading, router behavior using a DOM
double, service-worker logic using a cache double, and packaged assets.
For real browser smoke tests, Python Playwright and Chromium must be installed:

```bash
python3 tests/browser_test.py
```

The test program starts a temporary local HTTP server. Set CHROMIUM_PATH to a
working Chromium binary if needed.

## Remaining work

Actual game activities, pronunciation, audio, achievements,
more languages, and device-specific accessibility/installability checks remain
pending. WCAG 2.2 AA is a design target, not a verified certification.

See DEVELOPMENT_STATUS.md. MIT license (repository root).
