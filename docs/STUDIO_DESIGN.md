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
