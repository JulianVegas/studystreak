"""Synthetic release rollover and optional axe-core scans of both color themes.
Run after npm run build. Set CHROMIUM_EXECUTABLE and AXE_SCRIPT when needed.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
import json, os, re, shutil
from playwright.sync_api import sync_playwright

class NoCache(SimpleHTTPRequestHandler):
    def do_GET(self):
        if getattr(self.server, "offline", False):
            self.close_connection = True
            return
        super().do_GET()

    def end_headers(self):
        self.send_header("Cache-Control","no-store")
        super().end_headers()

dist=Path(__file__).resolve().parents[1]/"dist"
with TemporaryDirectory() as temp:
    root=Path(temp)/"release"
    shutil.copytree(dist,root)
    html=root/"index.html"
    html.write_text(html.read_text().replace("<html",'<html data-release="A"',1))
    server=ThreadingHTTPServer(("127.0.0.1",0),partial(NoCache,directory=str(root)))
    Thread(target=server.serve_forever,daemon=True).start()
    url=f"http://127.0.0.1:{server.server_port}/"
    try:
        with sync_playwright() as p:
            engine = os.environ.get("BROWSER_ENGINE", "chromium")
            options = {"headless": True}
            if engine == "chromium":
                options.update(executable_path=os.environ.get("CHROMIUM_EXECUTABLE"), args=["--no-sandbox", "--disable-dev-shm-usage"])
            browser = getattr(p, engine).launch(**options)
            print(f"Browser: {engine} {browser.version}")
            ctx=browser.new_context(timezone_id="Australia/Melbourne",viewport={"width":1280,"height":900})
            page=ctx.new_page()
            page.goto(url)
            page.get_by_placeholder("e.g. Calculus").fill("Astronomy")
            page.get_by_role("button",name="Add subject").click()
            page.get_by_role("button",name="Start tracking").click()
            page.get_by_text("Saved on this device",exact=True).wait_for()
            page.get_by_role("button",name="Log study session").click()
            page.get_by_role("button",name="Save session").click()
            page.get_by_text("Saved on this device",exact=True).wait_for()
            page.wait_for_function("navigator.serviceWorker.controller!==null")
            saved=page.evaluate("localStorage.getItem('studystreak_state_v1')")
            assert page.locator("html").get_attribute("data-release")=="A"
            old=page.evaluate("caches.keys()")[0]
            # Simulate a new deployment with a new JS URL and shell, removing old server JS.
            script_path=re.search(r'src="\./([^"]+\.js)"',html.read_text()).group(1)
            original_js=root/script_path
            new_path=script_path.replace(".js","-releaseB.js")
            (root/new_path).write_text(original_js.read_text()+"\n;globalThis.releaseProbe='B';\n")
            original_js.unlink()
            html.write_text(html.read_text().replace('data-release="A"','data-release="B"').replace(script_path,new_path))
            worker=root/"service-worker.js"
            payload=worker.read_text()
            version=re.search(r'[0-9a-f]{24}',payload).group()
            worker.write_text(payload.replace(version,"9"*24).replace(script_path,new_path))
            page.evaluate("navigator.serviceWorker.getRegistration().then(r=>r.update())")
            page.wait_for_function("navigator.serviceWorker.getRegistration().then(r=>!!r.waiting)")
            # A new online navigation under the old controller still uses version A.
            page.reload(wait_until="load")
            assert page.locator("html").get_attribute("data-release")=="A"
            server.offline = True
            assert page.evaluate("url=>fetch(url,{cache:'no-store'}).then(()=>false,()=>true)", url+"unavailable-probe")
            page.reload(wait_until="load")
            page.get_by_role("button",name="History",exact=True).click()
            assert page.evaluate("localStorage.getItem('studystreak_state_v1')")==saved
            server.offline = False
            page.close()
            page=ctx.new_page()
            page.goto(url)
            page.wait_for_function("document.documentElement.dataset.release==='B' && globalThis.releaseProbe==='B'")
            page.wait_for_function("navigator.serviceWorker.controller!==null")
            page.wait_for_function("(async()=>!(await caches.keys()).includes("+json.dumps(old)+"))()")
            assert page.evaluate("localStorage.getItem('studystreak_state_v1')")==saved
            server.offline = True
            assert page.evaluate("url=>fetch(url,{cache:'no-store'}).then(()=>false,()=>true)", url+"unavailable-probe")
            page.reload(wait_until="load")
            assert page.locator("html").get_attribute("data-release")=="B"
            page.get_by_role("button",name="History",exact=True).click()
            assert page.evaluate("localStorage.getItem('studystreak_state_v1')")==saved
            print(f"PASS: actual {engine} service worker rollover; old and new releases consistent offline, profile unchanged.")
            if os.environ.get("AXE_SCRIPT"):
                # Populate realistic synthetic topic, prompt and assessment states.
                page.get_by_role("button",name="Subjects",exact=True).click()
                page.get_by_placeholder("e.g. Biosignatures").fill("Spectroscopy")
                page.get_by_role("button",name="Add topic",exact=True).click()
                page.get_by_role("button",name="Review",exact=True).click()
                page.get_by_role("button",name="New recall prompt").click()
                page.get_by_label("Question or problem").fill("What is a spectrum?")
                page.get_by_label("Reference answer / rubric").fill("Intensity as a function of wavelength.")
                page.get_by_role("button",name="Add recall prompt").click()
                page.get_by_role("button",name="Planner",exact=True).click()
                page.get_by_role("button",name="New assessment").click()
                page.get_by_label("Assessment title").fill("Observation report")
                page.get_by_label("Remaining minutes (optional)").fill("120")
                page.get_by_role("button",name="Add assessment").click()
                page.get_by_text("Saved on this device",exact=True).wait_for()
                failures=[]
                for dark in (False,True):
                    page.get_by_role("button",name="Settings",exact=True).click()
                    toggle=page.get_by_label("Dark mode")
                    toggle.set_checked(dark)
                    page.get_by_role("button",name="Save",exact=True).click()
                    page.get_by_text("Saved on this device",exact=True).wait_for()
                    page.add_script_tag(path=os.environ["AXE_SCRIPT"])
                    for width in (1280,390,320):
                        page.set_viewport_size({"width":width,"height":900})
                        for view in ("Today","This week","Subjects","Review","Planner","Knowledge","History","Settings"):
                            page.get_by_role("button",name=view,exact=True).click()
                            assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"),(view,width,dark)
                            result=page.evaluate("""async()=>await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})""")
                            for v in result["violations"]:
                                failures.append({"theme":"dark" if dark else "light","width":width,"view":view,"id":v["id"],"impact":v["impact"],"targets":[n["target"] for n in v["nodes"]]})
                        page.get_by_role("button",name="Log study session").click()
                        result=page.evaluate("""async()=>await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})""")
                        for v in result["violations"]:
                            failures.append({"theme":"dark" if dark else "light","width":width,"view":"Log dialog","id":v["id"],"impact":v["impact"],"targets":[n["target"] for n in v["nodes"]]})
                        page.keyboard.press("Escape")
                        page.get_by_role("button",name="Review",exact=True).click()
                        page.get_by_role("button",name="Start next due review").click()
                        result=page.evaluate("""async()=>await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})""")
                        for v in result["violations"]:
                            failures.append({"theme":"dark" if dark else "light","width":width,"view":"Recall attempt","id":v["id"],"impact":v["impact"],"targets":[n["target"] for n in v["nodes"]]})
                        page.get_by_role("button",name="Skip without recording").click()
                print("AXE_SCAN",json.dumps(failures))
                assert not failures, "Automated accessibility findings require review."
                print("PASS: 60 WCAG-tagged automated screen scans plus responsive width checks.")
            ctx.close()
            browser.close()
    finally:
        server.shutdown();server.server_close()
