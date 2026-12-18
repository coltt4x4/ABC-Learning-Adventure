"""Local browser smoke tests. Requires Python Playwright + Chromium (not a runtime dependency)."""
import json, os, threading
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
KEY = "leo-interactive.abc.save"
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args): pass

server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(ROOT)))
threading.Thread(target=server.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{server.server_port}/abc/"
checks = []
def check(name):
    checks.append(name)
    print("PASS", name, flush=True)
def ready(page, path=""):
    page.goto(URL + path)
    page.locator("#app-container[aria-busy]").wait_for(state="detached")
def open_settings(page):
    page.get_by_role("button", name="Settings", exact=True).click()
    expect(page.get_by_role("heading", name="Settings", exact=True)).to_be_visible()
def menu(page): page.get_by_role("button", name="Back to Home").click()

try:
  with sync_playwright() as p:
    executable = os.environ.get("CHROMIUM_PATH") or ("/usr/bin/chromium" if Path("/usr/bin/chromium").exists() else None)
    browser = p.chromium.launch(executable_path=executable, args=["--no-sandbox"])
    c = browser.new_context(viewport={"width":1280,"height":800})
    page = c.new_page()
    errors, failed, external = [], [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: failed.append((r.status,r.url)) if r.status >= 400 else None)
    page.on("request", lambda r: external.append(r.url) if not r.url.startswith((URL.rsplit("/abc/",1)[0], "data:audio/mpeg;base64,")) else None)
    ready(page)
    expect(page.get_by_role("heading", name="Let’s learn our ABCs!")).to_be_visible()
    expect(page.get_by_role("button",name="Start flashcards")).to_be_visible()
    expect(page.get_by_role("button",name="Start matching")).to_be_visible()
    check("Application starts with two learning levels")
    page.keyboard.press("Tab")
    expect(page.locator("#skip-link")).to_be_focused()
    page.keyboard.press("Enter")
    expect(page.locator("#main-content")).to_be_focused()
    assert page.url.endswith("#home")
    check("Keyboard skip navigation")
    page.get_by_role("button",name="Start flashcards").click()
    expect(page.locator(".letter-card")).to_have_count(26)
    assert page.locator(".letter-card").first.inner_text().strip().startswith("A a")
    assert page.locator(".letter-card").last.inner_text().strip().startswith("Z z")
    expect(page.locator(".study-picture")).to_have_attribute("src", "./assets/illustrations/apple.webp")
    expect(page.get_by_role("button", name="Hear letter A")).to_be_visible()
    expect(page.get_by_role("button", name="Hear word Apple")).to_be_visible()
    page.get_by_role("button", name="Hear letter A").click()
    page.get_by_role("button", name="Hear word Apple").click()
    page.get_by_role("button", name="Next →").click()
    expect(page.locator(".study-picture")).to_have_attribute("src", "./assets/illustrations/ball.webp")
    page.get_by_role("button",name="Z z, Zebra").click()
    expect(page.locator(".study-picture")).to_have_attribute("src", "./assets/illustrations/zebra.webp")
    expect(page.get_by_role("button",name="Next →")).to_be_disabled()
    page.get_by_role("button",name="A a, Apple").click()
    expect(page.locator(".study-picture")).to_have_attribute("src", "./assets/illustrations/apple.webp")
    page.locator(".vocabulary-picture").evaluate_all("(images)=>images.forEach(img=>img.loading='eager')")
    page.wait_for_function("Array.from(document.querySelectorAll('.vocabulary-picture')).every(img => img.complete && img.naturalWidth > 0)")
    check("Actual JSON alphabet: all 26 letters and pictures, interactive study navigation")
    page.get_by_role("button",name="Try Level 2: Match pictures").click()
    expect(page.get_by_role("heading",name="Level 2 · Match letters and pictures")).to_be_visible()
    page.locator('[data-side="letter"][data-id="a"]').click()
    page.locator('[data-side="picture"][data-id="b"]').click()
    expect(page.get_by_text("Not quite. Try another pair!")).to_be_visible()
    page.locator('[data-side="picture"][data-id="a"]').click()
    page.locator('[data-side="letter"][data-id="a"]').click()
    expect(page.locator('[data-side="letter"][data-id="a"]')).to_be_disabled()
    page.locator('[data-side="letter"][data-id="b"]').click()
    page.locator('[data-side="picture"][data-id="b"]').click()
    page.locator('[data-side="picture"][data-id="c"]').click()
    page.locator('[data-side="letter"][data-id="c"]').click()
    page.get_by_role("button",name="Next round →").click()
    expect(page.locator('[data-side="letter"][data-id="d"]')).to_be_visible()
    expect(page.locator(".match-score")).to_have_text("3 / 26 matched")
    menu(page)
    page.get_by_role("button",name="My Achievements").click()
    expect(page.locator(".achievement-item").filter(has_text="Matching Champion").get_by_text("3 / 26",exact=True)).to_be_visible()
    check("Matching works in both orders, wrong pair is retryable, round advances and progress is recorded")
    menu(page)
    page.get_by_role("button",name="Language: English",exact=True).click()
    expect(page.locator("#language-select option")).to_have_count(4)
    assert page.locator("#language-select").input_value()=="en"
    page.locator("#language-select").select_option("es")
    menu(page)
    page.get_by_role("button",name="Start flashcards").click()
    expect(page.locator(".letter-card")).to_have_count(27)
    page.get_by_role("button",name="Ñ ñ, ñandú").click()
    expect(page.locator(".study-picture")).to_have_attribute("src","./assets/illustrations/rhea.webp")
    menu(page)
    page.get_by_role("button",name="Language: Español",exact=True).click()
    page.locator("#language-select").select_option("en")
    check("Four language packs selectable; Spanish Ñ flashcard and English switch")
    menu(page)
    open_settings(page)
    page.locator("#difficulty-select").select_option("3")
    page.locator("#speech-toggle").uncheck()
    page.locator("#sound-effects-toggle").uncheck()
    page.locator("#music-toggle").check()
    page.locator("#high-contrast-toggle").check()
    page.locator("#reduced-motion-toggle").check()
    page.locator("#speech-rate").fill("1.1")
    page.locator("#speech-rate").press("Tab")
    assert page.locator("html").evaluate("(e)=>e.classList.contains('high-contrast') && e.classList.contains('reduced-motion')")
    page.reload()
    expect(page.locator("#difficulty-select")).to_have_value("3")
    expect(page.locator("#speech-toggle")).not_to_be_checked()
    expect(page.locator("#sound-effects-toggle")).not_to_be_checked()
    expect(page.locator("#music-toggle")).to_be_checked()
    expect(page.locator("#high-contrast-toggle")).to_be_checked()
    expect(page.locator("#reduced-motion-toggle")).to_be_checked()
    expect(page.locator("#speech-rate")).to_have_value("1.1")
    check("All preferences persist after reload and accessibility classes apply")
    menu(page)
    page.go_back()
    expect(page.get_by_role("heading",name="Settings",exact=True)).to_be_visible()
    page.go_forward()
    expect(page.get_by_role("heading",name="Let’s learn our ABCs!")).to_be_visible()
    page.goto(URL+"#not-a-route")
    expect(page.get_by_role("heading",name="Let’s learn our ABCs!")).to_be_visible()
    assert page.url.endswith("#home")
    ready(page,"#trace")
    expect(page.get_by_text("This activity is not available in the foundation preview.")).to_be_visible()
    check("Back/forward, direct routes and invalid route fallback")
    menu(page)
    for width in (320,390,768,1280):
      page.set_viewport_size({"width":width,"height":844})
      assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
      open_settings(page)
      assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
      menu(page)
      page.get_by_role("button",name="Start flashcards").click()
      assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
      menu(page)
      page.get_by_role("button",name="Start matching").click()
      assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
      menu(page)
    check("Responsive menu, alphabet, matching and settings at 320/390/768/1280 pixels")
    # Seed distinct language records for backup/reset verification.
    data = page.evaluate("""async () => {
      const {storageManager:s} = await import('./js/storage.js');
      localStorage.setItem('another-game.save','keep');
      s.setProgress('en',{lettersPracticed:['a']});
      s.setProgress('es',{lettersPracticed:['b']});
      return s.load();
    }""")
    assert data["progressByLanguage"]["en"]["lettersPracticed"]==["a"]
    assert data["progressByLanguage"]["es"]["lettersPracticed"]==["b"]
    open_settings(page)
    with page.expect_download() as download:
      page.get_by_role("button",name="Export progress").click()
    exported=json.loads(Path(download.value.path()).read_text())
    assert exported["progressByLanguage"]["es"]["lettersPracticed"]==["b"]
    page.once("dialog",lambda d:d.accept())
    page.get_by_role("button",name="Reset progress").click()
    assert page.evaluate("localStorage.getItem('another-game.save')")=="keep"
    assert page.evaluate(f"JSON.parse(localStorage.getItem('{KEY}')).preferences.difficulty")==3
    assert page.evaluate(f"JSON.parse(localStorage.getItem('{KEY}')).progressByLanguage.en.lettersPracticed.length")==0
    check("Separate language progress, JSON download and isolated reset")
    page.once("dialog",lambda d:d.accept())
    page.locator("#progress-import").set_input_files({"name":"backup.json","mimeType":"application/json","buffer":json.dumps(exported).encode()})
    expect(page.get_by_text("Backup imported.")).to_be_visible()
    assert page.evaluate(f"JSON.parse(localStorage.getItem('{KEY}')).progressByLanguage.es.lettersPracticed[0]")=="b"
    page.once("dialog",lambda d:d.accept())
    page.locator("#progress-import").set_input_files({"name":"bad.json","mimeType":"application/json","buffer":b'{"schemaVersion":1,"preferences":{}}'})
    expect(page.get_by_text("Invalid backup or unable to save. Existing progress was kept.")).to_be_visible()
    assert page.evaluate(f"JSON.parse(localStorage.getItem('{KEY}')).progressByLanguage.es.lettersPracticed[0]")=="b"
    check("Valid backup import; malformed backup rejected without data loss")
    # Test cache isolation and offline reload.
    page.evaluate("""async () => { await caches.open('leo-interactive-other-game'); await navigator.serviceWorker.ready; }""")
    page.wait_for_function("navigator.serviceWorker.controller !== null")
    c.set_offline(True)
    ready(page,"#learn")
    expect(page.locator(".letter-card")).to_have_count(26)
    page.get_by_role("button",name="Try Level 2: Match pictures").click()
    expect(page.locator(".match-choice")).to_have_count(10)
    page.locator(".match-image").evaluate_all("(images)=>images.forEach(img=>img.loading='eager')")
    page.wait_for_function("Array.from(document.querySelectorAll('.match-image')).every(img=>img.complete && img.naturalWidth > 0)")
    c.set_offline(False)
    assert "leo-interactive-other-game" in page.evaluate("caches.keys()")
    check("Service worker offline reload and unrelated cache preserved")
    assert not errors, errors
    assert not failed, failed
    assert not external, external
    check("No uncaught errors, HTTP errors or external network requests")
    # Separate scenarios in isolated browser contexts.
    for name,raw,expected in [
      ("Malformed JSON recovery","{broken",1),
      ("Invalid schema fields repaired",json.dumps({"schemaVersion":1,"preferences":{"difficulty":99},"progressByLanguage":None}),1),
      ("Legacy single-language migration",json.dumps({"schemaVersion":0,"preferences":{"language":"en","difficulty":2},"progress":{"lettersPracticed":["a"]}}),2),
      ("Future schema preserved",json.dumps({"schemaVersion":999,"preferences":{"difficulty":2}}),1),
    ]:
      ctx=browser.new_context()
      pg=ctx.new_page()
      pg.add_init_script(f"if(localStorage.getItem({json.dumps(KEY)})===null) localStorage.setItem({json.dumps(KEY)}, {json.dumps(raw)});")
      ready(pg,"#settings")
      expect(pg.locator("#difficulty-select")).to_have_value(str(expected))
      if name=="Future schema preserved":
        pg.locator("#difficulty-select").select_option("3")
        assert pg.evaluate(f"localStorage.getItem('{KEY}')")==raw
      else:
        assert pg.evaluate(f"localStorage.getItem('{KEY}.recovery')")==raw
        if name.startswith("Legacy"):
          assert pg.evaluate(f"JSON.parse(localStorage.getItem('{KEY}')).progressByLanguage.en.lettersPracticed[0]")=="a"
      check(name)
      ctx.close()
    ctx=browser.new_context(service_workers="block")
    pg=ctx.new_page()
    pg.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('storage blocked')}})")
    ready(pg,"#settings")
    pg.locator("#difficulty-select").select_option("2")
    expect(pg.get_by_text("Device storage is unavailable. Changes are temporary.").last).to_be_visible()
    check("Blocked storage degrades safely with a visible warning")
    ctx.close()
    ctx=browser.new_context(service_workers="block")
    pg=ctx.new_page()
    pg.route("**/languages/en.json",lambda route:route.fulfill(status=404,body="missing"))
    ready(pg)
    expect(pg.get_by_role("heading",name="Unable to load the alphabet")).to_be_visible()
    check("Missing language data produces visible recovery screen")
    ctx.close()
    # Optional screenshot for developer inspection.
    if os.environ.get("ABC_SCREENSHOT"):
      page.set_viewport_size({"width":1280,"height":800})
      page.goto(URL+"#home")
      page.screenshot(path=os.environ["ABC_SCREENSHOT"],full_page=True)
    browser.close()
finally:
  server.shutdown()
print(f"{len(checks)} browser test groups passed.")
