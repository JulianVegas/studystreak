"""Optional real-browser smoke test: Python Playwright with Chromium, Firefox or WebKit."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import json
import re
import os
from playwright.sync_api import sync_playwright

class OfflineHandler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if getattr(self.server, "offline", False):
            self.close_connection = True
            return
        super().do_GET()


server = ThreadingHTTPServer(("127.0.0.1", 0), partial(OfflineHandler, directory=str(Path(__file__).resolve().parents[1] / "dist")))
Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        engine = os.environ.get("BROWSER_ENGINE", "chromium")
        options = {"headless": True}
        if engine == "chromium":
            options.update(executable_path=os.environ.get("CHROMIUM_EXECUTABLE"), args=["--no-sandbox", "--disable-dev-shm-usage"])
        browser = getattr(p, engine).launch(**options)
        print(f"Browser: {engine} {browser.version}")
        ctx=browser.new_context(accept_downloads=True,timezone_id="Australia/Melbourne")
        page=ctx.new_page()
        page.set_default_timeout(8000)
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto(f"http://127.0.0.1:{server.server_port}/")
        page.get_by_placeholder("e.g. Calculus").fill("Astronomy")
        page.get_by_role("button",name="Add subject").click()
        page.get_by_role("button",name="Start tracking").click()
        page.get_by_role("navigation",name="Study workspace").wait_for()
        assert page.get_by_role("button",name="Today",exact=True).get_attribute("aria-current")=="page"
        page.get_by_role("button",name="Log study session").click()
        dialog=page.get_by_role("dialog",name="Log a completed study session")
        dialog.wait_for()
        assert page.evaluate("document.activeElement.getAttribute('role')")=="dialog"
        page.keyboard.press("Shift+Tab")
        assert page.evaluate("document.activeElement.textContent").strip()=="Save session"
        page.keyboard.press("Tab")
        assert page.evaluate("document.activeElement.tagName")=="SELECT"
        page.keyboard.press("Escape")
        assert not dialog.is_visible()
        assert page.evaluate("document.activeElement.textContent").strip().endswith("Log study session")
        page.get_by_role("button",name="Log study session").click()
        page.get_by_role("button",name="Save session").click()
        def state():
            page.wait_for_function("!document.querySelector('.save-status') || !document.querySelector('.save-status').textContent.includes('Saving locally')")
            return page.evaluate('JSON.parse(localStorage.getItem("studystreak_state_v1"))')
        assert len(state()["sessions"])==1
        page.get_by_role("button",name="Log study session").click()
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
        server.offline = True
        assert page.evaluate("url=>fetch(url,{cache:'no-store'}).then(()=>false,()=>true)", f"http://127.0.0.1:{server.server_port}/unavailable-probe")
        page.reload(wait_until="load")
        page.get_by_role("button",name="History").click()
        assert page.get_by_text("Astronomy",exact=True).count()==1
        assert len(state()["sessions"])==1
        assert not errors, errors
        print("PASS: onboarding, existing/new subject entry, edit, backup, invalid/cancel/confirmed restore, persistent offline reload")
        ctx.close()
        server.offline = False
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
        page.get_by_role("navigation",name="Study workspace").wait_for()
        assert len(state()["sessions"])==1
        print("PASS: corrupt original preserved until confirmed restore")
        ctx.close()
        # Alpha: legacy storage, topic creation, persistent timer and flexible goals.
        ctx=browser.new_context(timezone_id="Australia/Melbourne",viewport={"width":390,"height":844})
        page=ctx.new_page()
        page.clock.install()
        page.set_default_timeout(8000)
        legacy={"subjects":[{"id":"legacy","name":"Astronomy","createdAt":"2026-12-01T00:00:00Z"}],"sessions":[],"settings":{"dailyTargetMinutes":120,"streakThresholdMinutes":30,"darkMode":False}}
        page.add_init_script("if (!localStorage.getItem('studystreak_state_v1')) localStorage.setItem('studystreak_state_v1', "+json.dumps(json.dumps(legacy))+");")
        page.goto(f"http://127.0.0.1:{server.server_port}/")
        page.get_by_role("button",name="Subjects",exact=True).click()
        page.get_by_text("Edit course name and study period",exact=True).click()
        page.get_by_placeholder("e.g. Semester 1, 2027").fill("SP1 2027")
        page.get_by_role("button",name="Save study period").click()
        page.get_by_placeholder("e.g. Biosignatures").fill("Biosignatures")
        page.get_by_role("button",name="Add topic",exact=True).click()
        assert state()["subjects"][0]["term"]=="SP1 2027"
        topic=state()["topics"][0]["id"]
        page.get_by_role("button",name="Today",exact=True).click()
        page.get_by_role("button",name="Configure session").click()
        page.locator(".focus-card select").nth(1).select_option(topic)
        page.get_by_role("button",name="Start focus timer").click()
        page.get_by_role("button",name="Pause",exact=True).click()
        page.get_by_label("Session notes (optional)").fill("Persist this note")
        paused=state()["focus"]
        assert paused["runningSince"] is None
        page.reload()
        page.get_by_label("Session notes (optional)").wait_for()
        assert page.get_by_label("Session notes (optional)").input_value()=="Persist this note"
        assert state()["focus"]["elapsedMs"]==paused["elapsedMs"]
        page.get_by_role("button",name="Resume",exact=True).click()
        page.wait_for_timeout(1500)
        page.get_by_role("button",name="Finish and log").click()
        assert state()["sessions"][-1]["topicId"]==topic
        assert state()["sessions"][-1]["note"]=="Persist this note"
        assert "focus" not in state()
        # Interval time is capped even after a simulated long elapsed period.
        page.get_by_role("button",name="Configure session").click()
        page.locator(".focus-card select").nth(2).select_option("interval")
        page.get_by_label("Focus minutes").fill("1")
        page.get_by_label("Break minutes").fill("2")
        page.get_by_role("button",name="Start focus timer").click()
        page.clock.fast_forward(70_000)
        page.get_by_text("Focus interval finished",exact=False).wait_for()
        page.get_by_role("button",name="Log and take a break").click()
        assert state()["sessions"][-1]["durationMinutes"]==1
        assert "breakUntil" in state()
        page.get_by_role("button",name="End break").click()
        assert "breakUntil" not in state()
        page.get_by_role("button",name="Settings",exact=True).click()
        page.get_by_label("Weekly study target (minutes)").fill("600")
        page.get_by_label("Sat",exact=True).uncheck()
        page.get_by_label("Sun",exact=True).uncheck()
        page.get_by_role("button",name="Save",exact=True).click()
        assert state()["settings"]["weeklyTargetMinutes"]==600
        assert sorted(state()["settings"]["studyDays"])==[1,2,3,4,5]
        page.get_by_role("button",name="This week",exact=True).click()
        page.get_by_text("Weekly target: 600 min").wait_for()
        print("PASS: legacy profile, new academic topics, paused timer reload, notes, capped interval, separate rest, flexible weekly plan (mobile viewport)")
        # Alpha 2: answer is concealed until attempt, feedback is explicit,
        # scheduled later-day review and historical prompt revisions survive.
        original_session_count=len(state()["sessions"])
        page.locator(".tab-bar").get_by_role("button",name="Review",exact=True).click()
        page.get_by_role("button",name="New recall prompt").click()
        page.get_by_label("Question or problem").fill("What is a biosignature?")
        page.get_by_label("Reference answer / rubric").fill("An observable indicator of possible life.")
        page.get_by_label("Source (optional)").fill("Synthetic course notes")
        page.get_by_role("button",name="Add recall prompt").click()
        prompt=state()["reviewPrompts"][0]["id"]
        assert state()["reviewPrompts"][0]["topicId"]==topic
        page.get_by_role("button",name="Start next due review").click()
        assert not page.get_by_text("An observable indicator of possible life.",exact=True).is_visible()
        assert not page.get_by_role("button",name="Check answer").is_enabled()
        page.get_by_role("button",name="Skip without recording").click()
        assert not state().get("reviewAttempts")
        page.get_by_role("button",name="Start next due review").click()
        page.get_by_label("Your answer").fill("An indicator suggesting the presence of life.")
        page.get_by_label("Confidence before checking (optional)").select_option("4")
        page.get_by_role("button",name="Check answer").click()
        page.get_by_text("An observable indicator of possible life.",exact=True).wait_for()
        page.get_by_label("What would you correct? (optional)").fill("Remember that the signal is not conclusive.")
        page.get_by_role("button",name=re.compile("Recalled accurately")).click()
        assert len(state()["reviewAttempts"])==1
        assert state()["reviewAttempts"][0]["confidence"]==4
        assert state()["reviewAttempts"][0]["promptId"]==prompt
        assert len(state()["sessions"])==original_session_count
        assert not page.get_by_role("button",name="Start next due review").is_enabled()
        page.clock.fast_forward(86_400_000)
        page.get_by_role("button",name="Start next due review").click()
        page.get_by_role("button",name="I couldn't recall").click()
        assert not page.get_by_role("button",name=re.compile("Recalled accurately")).is_enabled()
        page.get_by_role("button",name=re.compile("Couldn't recall")).click()
        assert state()["reviewAttempts"][-1]["couldNotRecall"] is True
        assert state()["reviewPrompts"][0]["stage"]==0
        page.get_by_role("button",name="Manage prompts and history").click()
        page.get_by_role("button",name="Review history",exact=True).click()
        page.get_by_text("Remember that the signal is not conclusive.",exact=False).wait_for()
        page.get_by_role("button",name="Edit prompt").click()
        page.get_by_label("Edit question").fill("Explain what makes a possible biosignature.")
        page.get_by_role("button",name="Save changes",exact=True).click()
        assert state()["reviewPrompts"][0]["revision"]==2
        assert state()["reviewAttempts"][0]["question"]=="What is a biosignature?"
        page.get_by_role("button",name="Archive",exact=True).click()
        assert state()["reviewPrompts"][0]["archived"] is True
        assert not page.get_by_role("button",name="Start next due review").is_enabled()
        page.get_by_role("button",name="Unarchive",exact=True).click()
        assert state()["reviewPrompts"][0]["archived"] is False
        page.get_by_role("button",name="Reschedule",exact=True).click()
        new_due=page.evaluate("new Date(Date.now()+3*86400000).toLocaleDateString('en-CA',{timeZone:'Australia/Melbourne'})")
        page.get_by_label("New review date").fill(new_due)
        page.get_by_role("button",name="Save date",exact=True).click()
        assert state()["reviewPrompts"][0]["dueOn"]==new_due
        # Alpha 3: deadlines, explicit estimate, completion and reopening survive reload.
        page.get_by_role("button",name="Planner",exact=True).click()
        page.get_by_role("button",name="New assessment").click()
        page.get_by_label("Assessment title").fill("Research report")
        page.get_by_label("Due date").fill(new_due)
        page.get_by_label("Remaining minutes (optional)").fill("360")
        page.get_by_label("Assessment notes / next steps").fill("Review sources")
        page.get_by_role("button",name="Add assessment").click()
        assert state()["assessments"][0]["remainingMinutes"]==360
        assert page.get_by_text("Research report",exact=True).count()>=1
        page.get_by_role("button",name="Edit assessment").click()
        page.get_by_label("Remaining minutes (optional)").fill("90")
        page.get_by_role("button",name="Save assessment").click()
        assert state()["assessments"][0]["remainingMinutes"]==90
        page.get_by_role("button",name="Mark complete").click()
        assert state()["assessments"][0]["done"] is True
        page.get_by_role("button",name="Show completed and archived (1)").click()
        page.get_by_role("button",name="Reopen").click()
        assert state()["assessments"][0]["done"] is False
        page.get_by_role("button",name="Remove",exact=True).click()
        page.get_by_role("button",name="Keep assessment").click()
        assert len(state()["assessments"])==1
        page.reload()
        page.get_by_role("button",name="Planner",exact=True).click()
        page.get_by_text("Review sources",exact=True).wait_for()
        assert state()["assessments"][0]["remainingMinutes"]==90
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
        page.get_by_role("button",name="Settings",exact=True).click()
        with page.expect_download() as d:
            page.get_by_role("button",name="Download backup").click()
        review_backup=json.loads(Path(d.value.path()).read_text())
        assert review_backup["version"]==4
        assert len(review_backup["state"]["reviewAttempts"])==2
        restore_file={"name":"alpha2.json","mimeType":"application/json","buffer":json.dumps(review_backup).encode()}
        page.locator('input[type=file]').set_input_files(restore_file)
        page.get_by_role("button",name="Replace records").click()
        assert state()==review_backup["state"]
        page.wait_for_function("navigator.serviceWorker.controller !== null")
        server.offline = True
        assert page.evaluate("url=>fetch(url,{cache:'no-store'}).then(()=>false,()=>true)", f"http://127.0.0.1:{server.server_port}/unavailable-probe")
        page.reload(wait_until="load")
        page.locator(".tab-bar").get_by_role("button",name="Review",exact=True).click()
        page.get_by_role("button",name="Manage prompts and history").click()
        page.get_by_text("Explain what makes a possible biosignature.",exact=True).wait_for()
        assert len(state()["reviewAttempts"])==2
        page.get_by_role("button",name="Planner",exact=True).click()
        page.get_by_text("Review sources",exact=True).wait_for()
        assert state()["assessments"][0]["remainingMinutes"]==90
        print("PASS: assessment add/edit, complete/reopen, cancel removal, mobile layout, backup and offline persistence")
        print("PASS: active recall hidden-answer workflow, skip, confidence, feedback, delayed queue, revision history, archive/reschedule and offline data (mobile)")
        # Alpha 4: evidence is revision-sensitive, navigable and usable offline.
        page.get_by_role("button",name="Knowledge",exact=True).click()
        tracked=page.locator(".knowledge-topic").filter(has=page.get_by_role("heading",name="Biosignatures"))
        tracked.get_by_text("Not yet attempted",exact=True).wait_for()
        tracked.get_by_role("button",name="View evidence").click()
        tracked.get_by_text("No attempt on current revision",exact=False).wait_for()
        page.get_by_label("Period").select_option("30")
        assert page.locator(".knowledge-chart-col").count()==30
        page.get_by_text("Daily activity details",exact=True).click()
        assert page.locator(".knowledge-table tbody tr").count()==30
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
        page.get_by_label("Show").select_option("due")
        page.get_by_text("No topics match this filter.").wait_for()
        page.get_by_label("Show").select_option("all")
        tracked.get_by_role("button",name="Practice topic").click()
        page.get_by_role("heading",name="Explain what makes a possible biosignature.").wait_for()
        page.get_by_label("Your answer").fill("Evidence compatible with life but not conclusive.")
        page.get_by_role("button",name="Check answer").click()
        page.get_by_role("button",name=re.compile("Recalled accurately")).click()
        page.get_by_role("button",name="Knowledge",exact=True).click()
        tracked.get_by_text("Latest recalls self-rated accurate",exact=True).wait_for()
        page.get_by_label("Show").select_option("gaps")
        page.get_by_text("No topics match this filter.").wait_for()
        page.get_by_role("button",name="Manage courses and topics").click()
        page.get_by_placeholder("e.g. Biosignatures").fill("Orbital dynamics")
        page.get_by_role("button",name="Add topic",exact=True).click()
        new_topic=state()["topics"][-1]["id"]
        page.get_by_role("button",name="Knowledge",exact=True).click()
        new_card=page.locator(".knowledge-topic").filter(has=page.get_by_role("heading",name="Orbital dynamics"))
        new_card.get_by_text("No prompts",exact=True).wait_for()
        new_card.get_by_role("button",name="Create prompt").click()
        assert page.get_by_label("Prompt topic").input_value()==new_topic
        page.get_by_label("Question or problem").fill("What determines orbital period?")
        page.get_by_label("Reference answer / rubric").fill("Orbital size and gravitational parameter.")
        page.get_by_role("button",name="Add recall prompt").click()
        assert state()["reviewPrompts"][-1]["topicId"]==new_topic
        page.get_by_role("button",name="Knowledge",exact=True).click()
        new_card.get_by_text("Not yet attempted",exact=True).wait_for()
        assert len(state()["reviewAttempts"])==3
        page.screenshot(path="/tmp/studystreak-knowledge-mobile.png",full_page=True)
        page.reload(wait_until="load")
        page.get_by_role("button",name="Knowledge",exact=True).click()
        tracked.get_by_text("Latest recalls self-rated accurate",exact=True).wait_for()
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
        print("PASS: knowledge map current revisions, 30-day chart/details, due/gap filters, topic practice, direct prompt editor and offline persistence")
        page.get_by_role("button",name="Today",exact=True).click()
        page.locator(".fieldnotes-desk").wait_for()
        assert page.locator(".recall-line .text-action").evaluate("""el=>{const c=getComputedStyle(el);const lum=v=>{const rgb=v.match(/\d+/g).slice(0,3).map(n=>{const s=Number(n)/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4});return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]};const a=lum(c.color),b=lum(getComputedStyle(document.body).backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)>=4.5}""")
        assert page.evaluate("getComputedStyle(document.querySelector('.workspace-log')).position")=="static"
        page.screenshot(path="/tmp/studystreak-workspace-mobile.png",full_page=True)
        page.get_by_role("button",name="Planner",exact=True).click()
        assert page.get_by_role("button",name="Planner",exact=True).get_attribute("aria-current")=="page"
        assert page.evaluate("document.activeElement.id")=="main-content"
        page.get_by_role("button",name="Today",exact=True).click()
        print("PASS: dashboard, mobile navigation, non-obstructing action and focus management")
        desktop_profile=state()
        desktop_time=page.evaluate("Date.now()")
        desktop_profile["settings"]["darkMode"]=True
        server.offline = False
        ctx.close()
        ctx=browser.new_context(timezone_id="Australia/Melbourne",viewport={"width":1280,"height":900})
        page=ctx.new_page()
        page.clock.install(time=desktop_time/1000)
        page.add_init_script("if (!localStorage.getItem('studystreak_state_v1')) localStorage.setItem('studystreak_state_v1', "+json.dumps(json.dumps(desktop_profile))+");")
        page.goto(f"http://127.0.0.1:{server.server_port}/")
        page.get_by_role("button",name="Knowledge",exact=True).click()
        page.locator("body.studystreak-dark").wait_for()
        assert page.locator(".knowledge-topic").count()==2
        page.get_by_text("Latest recalls self-rated accurate",exact=True).wait_for()
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
        page.screenshot(path="/tmp/studystreak-knowledge-desktop.png",full_page=True)
        page.get_by_role("button",name="Today",exact=True).click()
        page.locator(".fieldnotes-desk").wait_for()
        assert page.locator(".workspace-nav").is_visible()
        page.screenshot(path="/tmp/studystreak-workspace-desktop.png",full_page=True)
        print("PASS: desktop dark theme map, dashboard and responsive width")
        ctx.close()
        # Alpha 6: competing tabs on the same origin cannot silently clobber each other.
        ctx=browser.new_context(accept_downloads=True,timezone_id="Australia/Melbourne")
        a=ctx.new_page()
        a.goto(f"http://127.0.0.1:{server.server_port}/")
        a.get_by_placeholder("e.g. Calculus").fill("Concurrency test")
        a.get_by_role("button",name="Add subject").click()
        a.get_by_role("button",name="Start tracking").click()
        a.get_by_text("Saved on this device",exact=True).wait_for()
        b=ctx.new_page()
        b.goto(f"http://127.0.0.1:{server.server_port}/")
        b.get_by_text("Saved on this device",exact=True).wait_for()
        a.evaluate("""() => { navigator.locks.request('studystreak-profile-write',()=>new Promise(resolve=>{window.releaseWrite=resolve;})); }""")
        a.wait_for_function("typeof window.releaseWrite === 'function'")
        for index,(tab,label) in enumerate([(a,"First tab"),(b,"Second tab")],start=1):
            tab.get_by_role("button",name="Log study session").click()
            tab.get_by_label("Note").fill(label)
            tab.get_by_role("button",name="Save session").click()
            tab.get_by_text("Saving locally…",exact=True).wait_for()
            # UI status alone does not establish which request reached the lock queue.
            tab.wait_for_function("async expected => (await navigator.locks.query()).pending.filter(lock=>lock.name==='studystreak-profile-write').length===expected", arg=index)
        a.evaluate("window.releaseWrite()")
        # The application promises safety, not which competing tab wins. WebKit
        # can dispatch lock callbacks in a different order from Chromium.
        for tab in (a,b):
            tab.wait_for_function("document.querySelector('.save-status').textContent !== 'Saving locally…'")
        saved=a.evaluate('JSON.parse(localStorage.getItem("studystreak_state_v1"))')
        assert len(saved["sessions"])==1
        winner_note=saved["sessions"][0]["note"]
        assert winner_note in ("First tab","Second tab")
        winner,loser,loser_note=(a,b,"Second tab") if winner_note=="First tab" else (b,a,"First tab")
        winner.get_by_text("Saved on this device",exact=True).wait_for()
        loser.get_by_role("alert").filter(has_text="Another tab").wait_for()
        with loser.expect_download() as d:
            loser.get_by_role("button",name="Download current draft").click()
        draft=json.loads(Path(d.value.path()).read_text())
        assert len(draft["state"]["sessions"])==1 and draft["state"]["sessions"][0]["note"]==loser_note
        loser.once("dialog",lambda dlg:dlg.accept())
        loser.get_by_role("button",name="Reload saved profile").click()
        loser.get_by_text("Saved on this device",exact=True).wait_for()
        loser.get_by_role("button",name="History",exact=True).click()
        loser.get_by_role("button",name="Edit",exact=True).click()
        assert loser.get_by_label("Note").input_value()==winner_note
        loser.get_by_role("button",name="Cancel").click()
        print("PASS: real Web Locks contention, stale-write rejection, recoverable draft, explicit reload")
        ctx.close()
        ctx=browser.new_context(accept_downloads=True,timezone_id="Australia/Melbourne")
        page=ctx.new_page()
        page.add_init_script("""{
          const original=Storage.prototype.setItem;
          Storage.prototype.setItem=function(k,v){if(window.failSave&&k==='studystreak_state_v1')throw new DOMException('Test quota','QuotaExceededError');return original.call(this,k,v);}
        }""")
        page.goto(f"http://127.0.0.1:{server.server_port}/")
        page.get_by_placeholder("e.g. Calculus").fill("Quota test")
        page.get_by_role("button",name="Add subject").click()
        page.get_by_role("button",name="Start tracking").click()
        page.get_by_text("Saved on this device",exact=True).wait_for()
        page.evaluate("window.failSave=true")
        page.get_by_role("button",name="Log study session").click()
        page.get_by_role("button",name="Save session").click()
        page.get_by_text("Could not save on this device.",exact=False).wait_for()
        assert len(state()["sessions"])==0
        with page.expect_download() as d:
            page.get_by_role("button",name="Download current draft").click()
        assert len(json.loads(Path(d.value.path()).read_text())["state"]["sessions"])==1
        page.evaluate("window.failSave=false")
        page.get_by_role("button",name="Log study session").click()
        page.get_by_role("button",name="Save session").click()
        page.get_by_text("Saved on this device",exact=True).wait_for()
        assert len(state()["sessions"])==2
        print("PASS: quota failure preserves saved bytes and exports/retries unsaved draft")
        ctx.close()
        browser.close()
finally:
    server.shutdown()
    server.server_close()
