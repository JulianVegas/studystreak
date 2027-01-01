"""Fieldnotes visual and behavior regression using a synthetic academic profile."""
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright
from datetime import datetime,timezone
import json,os
root=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(root/"dist")))
Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}/"
out=Path(os.environ.get("STUDIO_OUTPUT","/tmp/fieldnotes"));out.mkdir(exist_ok=True)
created="2027-03-01T00:00:00Z"
profile={"subjects":[{"id":"astro","name":"Astrobiology","createdAt":created},{"id":"math","name":"Mathematics","createdAt":created}],
"topics":[{"id":"bio","subjectId":"astro","name":"Biosignatures","createdAt":created},{"id":"transit","subjectId":"astro","name":"Planetary habitability","createdAt":created}],
"sessions":[{"id":"s1","subjectId":"astro","topicId":"bio","startedAt":"2027-03-07T02:00:00Z","endedAt":"2027-03-07T02:25:00Z","durationMinutes":25,"mode":"interval"}],
"settings":{"dailyTargetMinutes":60,"streakThresholdMinutes":25,"darkMode":False,"weeklyTargetMinutes":300,"studyDays":[1,2,3,4,5]},
"reviewPrompts":[{"id":f"p{i}","topicId":"bio","question":q,"answerKey":a,"createdAt":created,"revision":1,"stage":0,"dueOn":"2027-03-08"} for i,(q,a) in enumerate([("What is a biosignature?","Potential evidence of life."),("What is an abiotic false positive?","A nonbiological process mimicking a biological signal."),("Why is geological context important?","It helps distinguish possible biological from nonbiological origins.")])],
"reviewAttempts":[],"assessments":[{"id":"a1","subjectId":"astro","title":"Research report","dueOn":"2027-03-12","remainingMinutes":90,"done":False},{"id":"a2","subjectId":"math","title":"Chapter 3 reading","dueOn":"2027-03-15","remainingMinutes":60,"done":False}]}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE","/usr/bin/chromium"),args=["--no-sandbox","--disable-dev-shm-usage"])
 ctx=b.new_context(viewport={"width":1440,"height":900},timezone_id="Australia/Melbourne")
 page=ctx.new_page();errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
 page.clock.install(time=datetime(2027,3,8,0,0,tzinfo=timezone.utc))
 page.add_init_script("if(!localStorage.getItem('studystreak_state_v1'))localStorage.setItem('studystreak_state_v1',"+json.dumps(json.dumps(profile))+")")
 page.goto(url);page.evaluate("document.fonts.ready")
 def nav(name):page.get_by_role("button",name=name,exact=True).click()
 def snap(name):page.screenshot(path=out/(name+".png"),full_page=True)
 def state():
  page.get_by_text("Saved on this device",exact=True).wait_for()
  return page.evaluate('JSON.parse(localStorage.getItem("studystreak_state_v1"))')
 def axe(label):
  if os.environ.get("AXE_SCRIPT"):
   page.add_script_tag(path=os.environ["AXE_SCRIPT"])
   res=page.evaluate("""async()=> (await axe.run(document,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}})).violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)}))""")
   assert not res,(label,res)
 assert page.locator(".workspace-header").bounding_box()["height"]<100
 assert page.get_by_role("heading",name="Biosignatures",exact=True).is_visible()
 assert page.locator(".focus-config select").count()==0
 assert page.get_by_text("Last studied yesterday · 25 min focus").is_visible()
 assert page.get_by_text("3 questions ready to practice").is_visible()
 assert page.get_by_text("Research report",exact=True).is_visible()
 snap("StudyStreak-Fieldnotes-Today");axe("today")
 nav("Practice recall");assert page.get_by_role("heading",name="What is a biosignature?").is_visible();assert not page.locator(".review-overview").count();snap("StudyStreak-Fieldnotes-Review");axe("direct review")
 nav("Skip without recording");nav("Today")
 nav("Continue studying");assert state()["focus"]["subjectId"]=="astro" and state()["focus"]["topicId"]=="bio" and state()["focus"]["mode"]=="interval"
 assert not page.locator(".workspace-nav").count()
 page.clock.fast_forward(6*60*1000+18*1000)
 page.get_by_label("Session notes (optional)").fill("How can we distinguish biological signals from abiotic processes?")
 page.get_by_label("Session notes (optional)").blur();page.wait_for_timeout(500);snap("StudyStreak-Observatory-Focus");axe("observatory")
 nav("Quiet mode");assert not page.get_by_label("Session notes (optional)").count()
 nav("Show notes");assert "abiotic" in page.get_by_label("Session notes (optional)").input_value()
 page.get_by_role("button",name="Back to Today",exact=False).click();assert state()["focus"]["runningSince"];assert page.locator(".workspace-nav").is_visible()
 nav("Return to timer");assert page.get_by_label("Session notes (optional)").input_value().startswith("How")
 nav("Pause");assert state()["focus"]["runningSince"] is None;page.reload();page.get_by_role("button",name="Resume").wait_for()
 nav("Finish and log");assert "focus" not in state() and state()["sessions"][-1]["topicId"]=="bio"
 nav("Subjects");snap("StudyStreak-Fieldnotes-Subjects");nav("Planner");snap("StudyStreak-Fieldnotes-Planner");nav("This week");snap("StudyStreak-Fieldnotes-Week")
 nav("Today");page.set_viewport_size({"width":390,"height":844});snap("StudyStreak-Fieldnotes-Mobile")
 # Recheck layout with long timers at the narrowest supported viewport.
 nav("Configure session");page.get_by_label("Timer mode").select_option("interval");page.get_by_label("Focus minutes").fill("240");nav("Start focus timer")
 page.set_viewport_size({"width":320,"height":568});assert page.evaluate("document.documentElement.scrollWidth<=innerWidth");axe("long mobile timer")
 assert not errors,errors
 print("PASS: real profile-driven desk, one-click recall and continuation, immersive timer, quiet mode, back-to-desk persistence, reload and long mobile timer.")
 b.close()
server.shutdown()
