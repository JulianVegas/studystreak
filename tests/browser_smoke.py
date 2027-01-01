"""Optional real-browser smoke test: Python Playwright with a Chromium executable."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import json
import os
from playwright.sync_api import sync_playwright

server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(Path(__file__).resolve().parents[1] / "dist")))
Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE"), args=["--no-sandbox","--disable-dev-shm-usage"], headless=True)
        ctx=browser.new_context(accept_downloads=True,timezone_id="Australia/Melbourne")
        page=ctx.new_page()
        page.set_default_timeout(8000)
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto(f"http://127.0.0.1:{server.server_port}/")
        page.get_by_placeholder("e.g. Calculus").fill("Astronomy")
        page.get_by_role("button",name="Add subject").click()
        page.get_by_role("button",name="Start tracking").click()
        page.get_by_role("button",name="Start study session").click()
        page.get_by_role("button",name="Save session").click()
        def state():
            return page.evaluate('JSON.parse(localStorage.getItem("studystreak_state_v1"))')
        assert len(state()["sessions"])==1
        page.get_by_role("button",name="Start study session").click()
        page.get_by_role("dialog").locator("select").select_option("new")
        page.get_by_placeholder("e.g. Biology").fill("Mathematics")
        page.get_by_role("button",name="Save session").click()
        assert len(state()["sessions"])==2 and len(state()["subjects"])==2 and state()["sessions"][-1]["subjectId"]==state()["subjects"][-1]["id"]
        page.get_by_role("button",name="History").click()
        page.get_by_role("button",name="Edit",exact=True).first.click()
        page.get_by_label("Duration (minutes)").fill("45")
        page.get_by_role("button",name="Save changes").click()
        assert state()["sessions"][-1]["durationMinutes"]==45
        page.get_by_role("button",name="Settings",exact=True).click()
        with page.expect_download() as d:
            page.get_by_role("button",name="Download backup").click()
        backup=json.loads(Path(d.value.path()).read_text())
        assert len(backup["state"]["sessions"])==2
        prior=state()
        page.locator('input[type=file]').set_input_files({"name":"invalid.json","mimeType":"application/json","buffer":b'{"bad":true}'})
        page.get_by_text("Backup rejected:",exact=False).wait_for()
        assert state()==prior
        backup["state"]["sessions"]=backup["state"]["sessions"][:1]
        file={"name":"valid.json","mimeType":"application/json","buffer":json.dumps(backup).encode()}
        page.locator('input[type=file]').set_input_files(file)
        page.get_by_role("button",name="Replace records").wait_for()
        assert state()==prior
        page.get_by_role("button",name="Cancel",exact=True).click()
        assert state()==prior
        page.locator('input[type=file]').set_input_files(file)
        page.get_by_role("button",name="Replace records").click()
        assert len(state()["sessions"])==1
        page.wait_for_function("navigator.serviceWorker.controller !== null")
        print("cached:",page.evaluate("caches.keys().then(async keys => Promise.all(keys.map(async k=>[k,(await (await caches.open(k)).keys()).map(q=>q.url)])))"))
        ctx.set_offline(True)
        page.reload(wait_until="load")
        page.get_by_role("button",name="History").click()
        assert page.get_by_text("Astronomy",exact=True).count()==1
        assert len(state()["sessions"])==1
        assert not errors, errors
        print("PASS: onboarding, existing/new subject entry, edit, backup, invalid/cancel/confirmed restore, persistent offline reload")
        ctx.close()
        # Existing damaged local storage must not be overwritten by onboarding.
        ctx=browser.new_context()
        page=ctx.new_page()
        page.add_init_script("if (!sessionStorage.getItem('seeded')) { localStorage.setItem('studystreak_state_v1', '{broken'); sessionStorage.setItem('seeded','1'); }")
        page.goto(f"http://127.0.0.1:{server.server_port}/")
        page.get_by_role("alert").wait_for()
        page.get_by_placeholder("e.g. Calculus").fill("Recovery test")
        page.get_by_role("button",name="Add subject").click()
        page.get_by_role("button",name="Start tracking").click()
        assert page.evaluate("localStorage.getItem('studystreak_state_v1')") == "{broken"
        page.get_by_role("button",name="Settings",exact=True).click()
        page.get_by_role("button",name="Download original data").wait_for()
        page.locator('input[type=file]').set_input_files(file)
        page.get_by_role("button",name="Replace records").click()
        assert len(state()["sessions"])==1
        print("PASS: corrupt original preserved until confirmed restore")
        ctx.close()
        browser.close()
finally:
    server.shutdown()
    server.server_close()
