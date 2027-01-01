"""Visual preview and bounds checks using the real built app (synthetic data)."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
import os, json
root=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(root/"dist")))
Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/"
out=Path(os.environ.get("STUDIO_OUTPUT","/tmp/studio-preview"));out.mkdir(exist_ok=True)
with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE","/usr/bin/chromium"),args=["--no-sandbox","--disable-dev-shm-usage"])
  ctx=browser.new_context(viewport={"width":1440,"height":900},timezone_id="Australia/Melbourne")
  page=ctx.new_page()
  errors=[];page.on("pageerror",lambda error:errors.append(str(error)))
  page.goto(url)
  def bounds():
    return page.evaluate("({scroll:document.documentElement.scrollWidth,width:document.documentElement.clientWidth})")
  if os.environ.get("AXE_SCRIPT"): page.add_script_tag(path=os.environ["AXE_SCRIPT"])
  for width,height in [(1440,900),(1280,720),(390,844),(320,568)]:
    page.set_viewport_size({"width":width,"height":height})
    assert bounds()["scroll"]<=bounds()["width"],("onboarding",width,bounds())
    assert page.get_by_role("button",name="Add subject").is_visible()
    page.screenshot(path=out/f"onboarding-{width}.png",full_page=True)
    if os.environ.get("AXE_SCRIPT"):
      violations=page.evaluate("""async()=> (await axe.run(document,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}})).violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)}))""")
      assert not violations,(width,violations)
  page.set_viewport_size({"width":1440,"height":900})
  for name in ["Astrobiology","Mathematics","Stellar Astronomy"]:
    page.get_by_placeholder("e.g. Calculus").fill(name)
    page.get_by_role("button",name="Add subject").click()
  page.get_by_role("button",name="Start tracking").click()
  page.get_by_text("Saved on this device",exact=True).wait_for()
  page.screenshot(path=out/"today-empty.png",full_page=True)
  for name in ["Subjects","This week","Today"]:
    page.get_by_role("button",name=name,exact=True).click()
    if name=="Subjects":
      page.get_by_placeholder("e.g. Biosignatures").fill("Biosignatures")
      page.get_by_role("button",name="Add topic",exact=True).click()
  page.get_by_role("button",name="Log study session").click()
  page.get_by_role("button",name="Save session").click()
  page.get_by_text("Saved on this device",exact=True).wait_for()
  page.screenshot(path=out/"today-populated.png",full_page=True)
  for dark in [False,True]:
    if dark:
      page.get_by_role("button",name="Settings",exact=True).click()
      page.get_by_label("Dark mode").check();page.get_by_role("button",name="Save",exact=True).click()
    for width,height in [(1440,900),(1280,720),(390,844),(320,568)]:
      page.set_viewport_size({"width":width,"height":height})
      for view in ["Today","This week","Subjects","Review","Planner","Knowledge","History","Settings"]:
        page.get_by_role("button",name=view,exact=True).click()
        assert bounds()["scroll"]<=bounds()["width"],(dark,view,width,bounds())
        if width in [1440,390]: page.screenshot(path=out/f"{view.replace(' ','-')}-{width}-{'dark' if dark else 'light'}.png",full_page=True)
  assert not errors,errors
  print("PASS: four first-run viewport sizes, 64 populated workspace layout checks, light/dark screenshots; no JS errors.")
  ctx.close();browser.close()
server.shutdown()
