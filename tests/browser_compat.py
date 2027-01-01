"""Production subpath and lock-unavailable recovery checks, using synthetic data.

Run after npm run build. BROWSER_ENGINE=chromium|firefox|webkit;
CHROMIUM_EXECUTABLE optionally selects a compatible Chromium executable.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
import json
import os
import shutil
from playwright.sync_api import sync_playwright

class OfflineHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if getattr(self.server, "offline", False):
            self.close_connection = True
            return
        super().do_GET()


def network_fails(page, url):
    return page.evaluate("(url) => fetch(url, {cache:'no-store'}).then(()=>false,()=>true)", url + "unavailable-probe")


key = "studystreak_state_v1"
engine = os.environ.get("BROWSER_ENGINE", "chromium")
options = {"headless": True, "timeout": 30000}
if engine == "chromium":
    options.update(executable_path=os.environ.get("CHROMIUM_EXECUTABLE"),
                   args=["--no-sandbox", "--disable-dev-shm-usage"])

with TemporaryDirectory() as temp:
    root = Path(temp)
    shutil.copytree(Path(__file__).resolve().parents[1] / "dist", root / "studystreak")
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(OfflineHandler, directory=temp))
    Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/studystreak/"
    try:
        with sync_playwright() as p:
            browser = getattr(p, engine).launch(**options)
            print(f"Browser: {engine} {browser.version}")
            ctx = browser.new_context(accept_downloads=True, timezone_id="Australia/Melbourne")
            ctx.add_init_script("Object.defineProperty(navigator, 'locks', {value: undefined, configurable: true})")
            a = ctx.new_page()
            a.goto(url)
            assert a.evaluate("navigator.locks === undefined")
            a.get_by_placeholder("e.g. Calculus").fill("Compatibility test")
            a.get_by_role("button", name="Add subject").click()
            a.get_by_role("button", name="Start tracking").click()
            a.get_by_text("Saved on this device", exact=True).wait_for()
            a.wait_for_function("navigator.serviceWorker.controller !== null")
            scope = a.evaluate("navigator.serviceWorker.getRegistration().then(r=>r.scope)")
            assert scope == url, scope
            b = ctx.new_page()
            b.goto(url)
            b.get_by_text("Saved on this device", exact=True).wait_for()

            # Open the second tab's draft before the first writes; preserve it when
            # the saved profile changes. This is sequential detection, NOT atomicity.
            b.get_by_role("button", name="Log study session").click()
            b.get_by_label("Note").fill("Second draft")
            a.get_by_role("button", name="Log study session").click()
            a.get_by_label("Note").fill("First saved")
            a.get_by_role("button", name="Save session").click()
            a.get_by_text("Saved on this device", exact=True).wait_for()
            saved = a.evaluate(f"localStorage.getItem('{key}')")
            assert json.loads(saved)["sessions"][0]["note"] == "First saved"
            b.get_by_role("button", name="Save session").click()
            b.get_by_role("alert").filter(has_text="Another tab").wait_for()
            assert b.evaluate(f"localStorage.getItem('{key}')") == saved
            with b.expect_download() as download:
                b.get_by_role("button", name="Download current draft").click()
            draft = json.loads(Path(download.value.path()).read_text())
            assert draft["state"]["sessions"][0]["note"] == "Second draft"
            b.once("dialog", lambda dialog: dialog.accept())
            b.get_by_role("button", name="Reload saved profile").click()
            b.get_by_text("Saved on this device", exact=True).wait_for()
            b.get_by_role("button", name="History", exact=True).click()
            b.get_by_role("button", name="Edit", exact=True).click()
            assert b.get_by_label("Note").input_value() == "First saved"
            b.get_by_role("button", name="Cancel").click()
            a.close()
            # Offline reload at a repository-style hosting subpath.
            server.offline = True
            # Prove that ordinary, uncached network requests now fail.
            assert network_fails(b, url)
            b.reload(wait_until="load")
            b.get_by_role("button", name="History", exact=True).click()
            assert b.evaluate(f"localStorage.getItem('{key}')") == saved
            print("PASS: absent Web Locks, stale sequential write rejected, draft export, reload and offline subpath")
            ctx.close()
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
