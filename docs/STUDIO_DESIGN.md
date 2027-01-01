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
