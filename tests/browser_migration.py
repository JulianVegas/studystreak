"""Exercise actual original release -> alpha -> original -> alpha using synthetic data.

Build the original main revision separately and pass ORIGINAL_DIST. Build this
checkout with npm run build. Never run against a real user's browser/profile.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from urllib.parse import urlsplit
import json
import os
import shutil
import time
from playwright.sync_api import sync_playwright


class NoCache(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


key = "studystreak_state_v1"
original = Path(os.environ["ORIGINAL_DIST"]).resolve()
candidate = Path(os.environ.get("CANDIDATE_DIST", Path(__file__).resolve().parents[1] / "dist")).resolve()
helper = Path(__file__).resolve().parents[1] / "tools" / "legacy-export.html"
assert (original / "index.html").is_file() and (candidate / "index.html").is_file()
engine = os.environ.get("BROWSER_ENGINE", "chromium")
options = {"headless": True}
if engine == "chromium":
    options.update(executable_path=os.environ.get("CHROMIUM_EXECUTABLE"),
                   args=["--no-sandbox", "--disable-dev-shm-usage"])

with TemporaryDirectory() as temp:
    root = Path(temp) / "site"
    shutil.copytree(original, root)
    shutil.copy2(helper, root / "legacy-export.html")
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(NoCache, directory=str(root)))
    Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/"

    def raw(page):
        return page.evaluate(f"localStorage.getItem('{key}')")

    def profile(page):
        return json.loads(raw(page))

    def stage(page, dist):
        # Real deployments should retain superseded hashed assets during the
        # transition: the original worker caches HTML but not JS and CSS.
        shutil.copytree(dist, root, dirs_exist_ok=True)
        page.evaluate("navigator.serviceWorker.getRegistration().then(r=>r.update())")
        page.wait_for_function("navigator.serviceWorker.getRegistration().then(r=>!!r.waiting)")

    def activate(page, ctx, alpha):
        # Closing the final page allows activation, which is asynchronous.
        # Reopen once the worker has had a chance to activate. If navigation
        # raced activation, close that page too rather than force skipWaiting.
        from playwright.sync_api import TimeoutError
        for _ in range(3):
            page.close()
            time.sleep(1)
            page = ctx.new_page()
            page.goto(url)
            marker = (page.get_by_role("navigation", name="Study workspace")
                      if alpha else page.get_by_role("button", name="Start study session"))
            try:
                marker.wait_for(timeout=3000)
                page.wait_for_function("navigator.serviceWorker.controller!==null", timeout=3000)
                return page
            except TimeoutError:
                continue
        raise AssertionError("Expected release did not activate after closing all app pages")

    observed_requests = []

    def tracked_context(browser, **kwargs):
        ctx = browser.new_context(**kwargs)
        ctx.on("request", lambda request: observed_requests.append(request.url))
        return ctx

    try:
        with sync_playwright() as p:
            browser = getattr(p, engine).launch(**options)
            print(f"Browser: {engine} {browser.version}")
            ctx = tracked_context(browser, accept_downloads=True, timezone_id="Australia/Melbourne")
            page = ctx.new_page()
            page.goto(url)
            page.get_by_placeholder("e.g. Calculus").fill("Astronomy")
            page.get_by_role("button", name="Add subject").click()
            page.get_by_placeholder("e.g. Calculus").fill("Mathematics")
            page.get_by_role("button", name="Add subject").click()
            page.get_by_role("button", name="Start tracking").click()
            page.get_by_role("button", name="Start study session").click()
            page.get_by_label("Duration (minutes)").fill("45")
            page.get_by_label("Note").fill("Original v1 observation")
            page.get_by_role("button", name="Save session").click()
            page.wait_for_function(f"JSON.parse(localStorage.getItem('{key}')).sessions.length===1")
            page.get_by_role("button", name="Settings", exact=True).click()
            page.get_by_label("Daily study target (minutes)").fill("100")
            page.get_by_label("Dark mode").check()
            page.get_by_role("button", name="Save", exact=True).click()
            page.wait_for_function(f"JSON.parse(localStorage.getItem('{key}')).settings.dailyTargetMinutes===100")
            page.wait_for_function("navigator.serviceWorker.ready.then(()=>true)")
            page.reload()
            page.wait_for_function("navigator.serviceWorker.controller!==null")
            before = raw(page)
            assert len(profile(page)["subjects"]) == 2
            print("PASS: actual original app generated two subjects, session and settings")

            page.close()
            export = ctx.new_page()
            export.goto(url + "legacy-export.html")
            with export.expect_download() as legacy_download:
                export.get_by_role("button", name="Download original-profile backup").click()
            legacy_backup = Path(legacy_download.value.path()).read_bytes()
            assert legacy_download.value.suggested_filename == "studystreak-original-backup.json"
            assert json.loads(legacy_backup) == {"format":"StudyStreak","version":1,"state":json.loads(before)}
            assert raw(export) == before
            export.close()
            page = ctx.new_page()
            page.goto(url)
            page.get_by_role("button", name="Start study session").wait_for()
            assert raw(page) == before
            print("PASS: read-only legacy export preserves profile and produces a version-1 import")

            stage(page, candidate)
            page.reload()
            page.get_by_role("button", name="Start study session").wait_for()
            assert raw(page) == before
            page = activate(page, ctx, True)
            page.get_by_role("navigation", name="Study workspace").wait_for()
            page.wait_for_function("navigator.serviceWorker.controller!==null")
            assert raw(page) == before
            page.get_by_role("button", name="History", exact=True).click()
            page.get_by_role("button", name="Edit", exact=True).click()
            assert page.get_by_label("Note").input_value() == "Original v1 observation"
            page.get_by_role("button", name="Cancel", exact=True).click()
            print("PASS: original cached app remains usable with old assets retained; alpha activates and preserves original bytes")

            page.get_by_role("button", name="Subjects", exact=True).click()
            page.get_by_placeholder("e.g. Biosignatures").fill("Biosignatures")
            page.get_by_role("button", name="Add topic", exact=True).click()
            page.get_by_role("button", name="Settings", exact=True).click()
            page.get_by_label("Weekly study target (minutes)").fill("600")
            page.get_by_label("Sat", exact=True).uncheck()
            page.get_by_role("button", name="Save", exact=True).click()
            page.get_by_text("Saved on this device", exact=True).wait_for()
            with page.expect_download() as d:
                page.get_by_role("button", name="Download backup").click()
            backup = Path(d.value.path()).read_bytes()
            alpha = profile(page)
            assert json.loads(backup)["state"] == alpha
            assert alpha["settings"]["weeklyTargetMinutes"] == 600
            assert len(alpha["topics"]) == 1

            # Demonstrate why a direct old-version rollback is unsafe.
            stage(page, original)
            page = activate(page, ctx, False)
            page.get_by_role("button", name="Start study session").wait_for()
            page.get_by_role("button", name="Settings", exact=True).click()
            page.get_by_label("Daily study target (minutes)").fill("110")
            page.get_by_role("button", name="Save", exact=True).click()
            page.wait_for_function(f"JSON.parse(localStorage.getItem('{key}')).settings.dailyTargetMinutes===110")
            downgraded = profile(page)
            assert "weeklyTargetMinutes" not in downgraded["settings"]
            assert "studyDays" not in downgraded["settings"]
            print("CONFIRMED ROLLBACK HAZARD: old settings save discards weekly target and rest-day selections")

            stage(page, candidate)
            page = activate(page, ctx, True)
            page.get_by_role("navigation", name="Study workspace").wait_for()
            page.get_by_role("button", name="Settings", exact=True).click()
            page.locator("input[type=file]").set_input_files({
                "name": "alpha-backup.json", "mimeType": "application/json", "buffer": backup,
            })
            page.get_by_role("button", name="Replace records").click()
            page.get_by_text("Saved on this device", exact=True).wait_for()
            assert profile(page) == alpha
            print("PASS: forward recovery and confirmed backup restore recover full alpha profile")
            ctx.close()

            # Simulate a fresh browser profile or migrated origin via import.
            fresh = tracked_context(browser, accept_downloads=True)
            page = fresh.new_page()
            page.goto(url)
            page.get_by_placeholder("e.g. Calculus").fill("Temporary subject")
            page.get_by_role("button", name="Add subject").click()
            page.get_by_role("button", name="Start tracking").click()
            page.get_by_text("Saved on this device", exact=True).wait_for()
            page.get_by_role("button", name="Settings", exact=True).click()
            page.locator("input[type=file]").set_input_files({
                "name":"legacy-backup.json","mimeType":"application/json","buffer":legacy_backup,
            })
            page.get_by_role("button", name="Replace records").click()
            page.get_by_text("Saved on this device", exact=True).wait_for()
            assert profile(page) == json.loads(before)
            print("PASS: version-1 backup imports exactly into a fresh browser profile")
            fresh.close()

            # Empty and corrupt profiles on the export helper are handled safely.
            fresh = tracked_context(browser, accept_downloads=True)
            page = fresh.new_page()
            page.goto(url + "legacy-export.html")
            page.get_by_role("button", name="Download original-profile backup").click()
            page.get_by_text("No StudyStreak records found", exact=False).wait_for()
            assert raw(page) is None
            page.evaluate(f"localStorage.setItem('{key}', '{{broken')")
            with page.expect_download() as corrupt:
                page.get_by_role("button", name="Download original-profile backup").click()
            assert corrupt.value.suggested_filename == "studystreak-original-raw.json"
            assert Path(corrupt.value.path()).read_text() == "{broken" and raw(page) == "{broken"
            print("PASS: absent profile makes no file, malformed data exports unchanged")
            fresh.close()
            observed_http = [u for u in observed_requests if urlsplit(u).scheme in ("http", "https")]
            assert observed_http
            assert all(urlsplit(u).netloc == urlsplit(url).netloc for u in observed_http)
            print(f"PASS: {len(observed_http)} observed HTTP requests remained on the loopback origin")
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
