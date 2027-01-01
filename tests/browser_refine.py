"""Real browser test of Studio feedback fixes, including confirmation and focus layout."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
import os,json
root=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(root/"dist")))
Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/"
out=Path(os.environ.get("STUDIO_OUTPUT","/tmp/refine-preview"));out.mkdir(exist_ok=True)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE","/usr/bin/chromium"),args=["--no-sandbox","--disable-dev-shm-usage"])
 ctx=browser.new_context(viewport={"width":1440,"height":900},timezone_id="Australia/Melbourne",accept_downloads=True)
 page=ctx.new_page();page.goto(url)
 errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
 def axe(label):
  if os.environ.get("AXE_SCRIPT"):
   page.add_script_tag(path=os.environ["AXE_SCRIPT"])
   result=page.evaluate("""async()=> (await axe.run(document,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}})).violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)}))""")
   assert not result,(label,result)
 def state():
  page.get_by_text("Saved on this device",exact=True).wait_for()
  return page.evaluate('JSON.parse(localStorage.getItem("studystreak_state_v1"))')
 def nav(name):page.get_by_role("button",name=name,exact=True).click()
 page.get_by_text("Already have a StudyStreak backup?",exact=True).click()
 page.get_by_role("button",name="Restore backup").wait_for()
 assert page.get_by_role("button",name="Restore backup").evaluate("e=>getComputedStyle(e).backgroundColor")=="rgb(37, 101, 78)"
 axe("onboarding restore");page.screenshot(path=out/"restore.png",full_page=True)
 page.get_by_text("Already have a StudyStreak backup?",exact=True).click()
 for name in ("Astrobiology","Mathematics"):
  page.get_by_placeholder("e.g. Calculus").fill(name);page.get_by_role("button",name="Add subject").click()
 nav("Start tracking");s=state();sub=s["subjects"][0]["id"]
 nav("Subjects");page.get_by_placeholder("e.g. Biosignatures").fill("Biosignatures");nav("Add topic")
 t=state()["topics"][0]["id"]
 nav("Review");nav("New recall prompt");page.get_by_label("Question or problem").fill("What is a biosignature?");page.get_by_label("Reference answer / rubric").fill("A possible indicator of life.");nav("Add recall prompt")
 nav("Today")
 nav("Configure session")
 focus=page.locator(".focus-card")
 page.locator(".focus-card select").nth(1).select_option(t)
 right=page.locator(".desk-aside");initial_y=right.bounding_box()["y"]
 page.locator(".focus-card select").nth(2).select_option("interval")
 assert abs(right.bounding_box()["y"]-initial_y)<1,(right.bounding_box(),initial_y)
 page.screenshot(path=out/"pomodoro-config.png",full_page=True)
 nav("Start focus timer");page.get_by_text("TIME REMAINING",exact=True).wait_for()
 assert not page.locator(".desk-aside").is_visible()
 assert not page.locator(".workspace-nav").is_visible()
 page.wait_for_timeout(1100);page.screenshot(path=out/"focus-room.png",full_page=True);axe("active focus room")
 for width in [390,320]:
  page.set_viewport_size({"width":width,"height":844});assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth");axe("mobile focus "+str(width))
 page.set_viewport_size({"width":1440,"height":900})
 nav("Pause");page.get_by_label("Session notes (optional)").fill("A sample note");page.get_by_role("button",name="Back to Today",exact=False).click();nav("Subjects")
 nav("Remove subject");dlg=page.get_by_role("dialog",name="Remove subject?")
 assert dlg.get_by_text("Finish or discard",exact=False).is_visible()
 assert not dlg.get_by_role("button",name="Delete permanently").count();dlg.get_by_role("button",name="Cancel").click()
 nav("Today");nav("Resume");page.wait_for_timeout(1500);nav("Finish and log")
 assert state()["sessions"][0]["topicId"]==t
 nav("Subjects");nav("Remove topic Biosignatures");dlg=page.get_by_role("dialog",name="Remove topic?")
 page.screenshot(path=out/"confirm-topic.png");axe("topic confirmation")
 page.set_viewport_size({"width":320,"height":568});assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth");axe("mobile confirmation");page.set_viewport_size({"width":1440,"height":900})
 dlg.get_by_role("button",name="Cancel").click();assert state()["topics"][0]["id"]==t
 nav("Remove topic Biosignatures");dlg=page.get_by_role("dialog",name="Remove topic?")
 with page.expect_download() as download:dlg.get_by_role("button",name="Download backup first").click()
 before=json.loads(Path(download.value.path()).read_text())["state"];assert before["topics"][0]["id"]==t
 dlg.get_by_role("button",name="Delete permanently").click();s=state();assert s["topics"]==[] and s["reviewPrompts"]==[] and len(s["sessions"])==1 and "topicId" not in s["sessions"][0]
 nav("Remove subject");dlg=page.get_by_role("dialog",name="Remove subject?")
 axe("subject confirmation");dlg.get_by_role("button",name="Cancel").click();assert len(state()["subjects"])==2
 nav("Remove subject");dlg=page.get_by_role("dialog",name="Remove subject?");dlg.get_by_role("button",name="Confirm archive").click();assert state()["subjects"][0]["archived"] and len(state()["sessions"])==1
 nav("Settings");nav("Unarchive");assert not state()["subjects"][0]["archived"]
 nav("Subjects");page.locator(".subject-row").filter(has_text="Astrobiology").click();nav("Remove subject");dlg=page.get_by_role("dialog",name="Remove subject?")
 dlg.get_by_role("radio",name="Delete permanently",exact=False).check();page.screenshot(path=out/"confirm-subject.png");dlg.get_by_role("button",name="Delete permanently").click();s=state()
 assert len(s["subjects"])==1 and s["subjects"][0]["name"]=="Mathematics" and s["sessions"]==[]
 page.reload();assert len(state()["subjects"])==1
 nav("Planner");page.screenshot(path=out/"planner-empty.png",full_page=True)
 nav("New assessment");page.get_by_label("Assessment title").fill("Problem set");page.get_by_label("Remaining minutes (optional)").fill("45");nav("Add assessment");assert state()["assessments"][0]["title"]=="Problem set"
 page.screenshot(path=out/"planner-populated.png",full_page=True);axe("planner")
 nav("Settings");page.get_by_label("Dark mode").check();nav("Save");nav("Today");nav("Configure session");page.locator(".focus-card select").nth(2).select_option("interval");nav("Start focus timer");page.screenshot(path=out/"focus-room-dark.png",full_page=True);axe("dark focus")
 assert not errors,errors
 print("PASS: themed first-run restore; stable right column when switching timer; focus room; active-session lock; cancel, backup, topic delete, archive/unarchive and permanent subject delete; planner, dark focus and accessibility.")
 browser.close()
server.shutdown()
