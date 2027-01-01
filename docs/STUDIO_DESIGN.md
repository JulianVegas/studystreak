# StudyStreak Studio — private design iteration

**Release is on hold until the owner is satisfied with the experience.** This is a design iteration, not a beta release.

The original hands-on screenshots exposed a small, centred shell with unused horizontal space, unhelpful empty states and management forms that dominated the study experience. The first-run page was also reported as misaligned. The previous automated visual checks didn't include onboarding.

## Changes
- A quiet forest-green and neutral visual system with aligned desktop navigation and responsive mobile controls.
- First-run setup now has an intentional two-panel layout with only information that is actually saved. Backup restoration is a separate disclosure, opened automatically for a storage error.
- Focus is the first working action on Today, rather than sitting underneath a row of metrics; study and recall information remain available.
- Subjects have a selectable index next to compact course and topic management.
- Weekly study now has a labelled, actual-data daily chart; empty knowledge charts show a useful explanation.
- Existing storage format, review scheduler, backup behavior and offline model remain unchanged.

## Verification (Chromium 158)
- 54 unit/regression tests and lint pass.
- Full browser smoke suite passes, including offline, data safety, recall workflows, planner, knowledge map, keyboard and concurrency checks.
- 60 automated WCAG-tagged scans pass for the populated workspace.
- Four first-run viewports (1440, 1280, 390, 320 CSS pixels), plus 64 light/dark populated-view width checks. First-run is also accessibility-scanned at those sizes.
- Real screenshots use synthetic subjects and sessions.
- WebKit and Firefox have not been revalidated for this iteration. No deployment or merge to main. Automated checks are not a substitute for visual acceptance or manual accessibility review.

## Iteration 2 — response to Julian's review

The welcome/menu/weekly chart visual direction is retained. The backup disclosure now uses the same forest palette and button tokens. Independent vertical columns prevent the right-hand panels drifting when Pomodoro settings expand. Starting a timer opens a dedicated focus room with a live progress dial, controls and session notes; surrounding dashboard statistics are hidden until the session ends.

The planner is now a compact seven-day agenda beside a deadline list. Scheduling details are disclosed on demand, and empty deadline categories are no longer repeated. Course metadata editing is secondary to topic management.

Confirmed removal allows either archiving (reversible, all records retained) or permanently deleting a subject and its dependent data. Topic removal keeps linked study sessions as general subject study while deleting that topic's related recall prompts and attempts. The modal names the subject/topic, shows affected counts, offers backup export, and prevents deleting an in-progress focus subject/topic. No schema or backup-version change is necessary.

Final Chromium verification: 57 regression tests; full workflow, storage and offline smoke passes; 60 populated WCAG-tagged scans; 64 responsive populated views and four onboarding scans; dedicated browser tests for both timer modes, 320/390px focus room, themed restore, removal/confirmation/cancel, backup, active session lock, archive/unarchive, persisted deletion and populated planner. No WebKit or Firefox revalidation in this iteration. Visual approval remains separate from technical validation.

## Iteration 3 — Fieldnotes and Observatory

Following a research-only review of learning dashboards, aesthetic quality and calm study environments, Julian selected the Fieldnotes visual direction with Observatory's immersive focus room. The design explorer was deliberately separate from this application.

- Today starts with the most recently completed session for a non-archived subject and its still-valid topic. The displayed timer choice is explicit; configuration is disclosed on demand. New users can begin with their first subject. Past/next deadlines and recall are actual profile data, not fabricated placeholders.
- Recall opens directly to the next due question from Today. The practice view prioritizes the question rather than summary statistics; ordinary Review navigation retains the queue and management screens.
- Time, streak and session information remain accessible below the primary action and in the weekly/history views, rather than defining the first impression.
- The wider editorial workspace uses a warm paper palette, Fraunces headings and DM Sans body type, with local font assets and OFL notices. Dark workspace colors remain available. Navigation is horizontal at desktop widths and compact at mobile widths.
- Observatory uses its own dark blue-green palette, notes alongside the timer, a quiet-mode notes toggle and a return-to-desk action. Returning to the desk, navigating, or reloading never implicitly finishes or discards a focus session. The original discard confirmation, archive/deletion safeguards, backup data format and timer calculations remain intact.
- Course index, topic rows, planner, weekly progress, settings and review now use the same editorial hierarchy. The app continues to serve a local-first, offline PWA. No data-schema migration or external font request.

Verification: production build and lint; 57 unit/regression checks; Chromium full browser smoke, 60 populated WCAG-tagged scans and 64 viewport checks, four first-run accessibility/width checks, focused removal and backup checks, and new synthetic-profile browser regression for resume/recall, quiet mode, active-session navigation, timer notes, reload, and 240-minute interval at 320px. These automated checks are not manual usability validation. No main merge, public release or deployment; this remains a private design preview pending hands-on approval.
