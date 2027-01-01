# StudyStreak

StudyStreak is a streak-based study tracker built with Vite, React, and TypeScript. It helps you log study sessions, track progress across Today, This week, Subjects, and History views, and stay motivated with streak insights.

## Features
- Guided onboarding to set up your subjects and study goals
- Light/dark mode support throughout the experience
- Installable Progressive Web App (PWA) shell with offline caching
- Create, edit, and delete study sessions with notes
- Archive subjects to hide them from new sessions while keeping history intact

## Getting Started
```bash
npm install
npm run dev
```

## Build for Production
```bash
npm run build
```

## Data and offline use

Study records are stored locally in the browser using the original
`studystreak_state_v1` key. Settings → Data backup lets you download a
versioned JSON backup and restore it after reviewing the replacement counts.
An unreadable original profile is never silently overwritten; download the
original or explicitly restore a valid backup. Backups are not cloud sync.

The production build precaches its JavaScript, CSS, web manifest, icons and
HTML. Open the installed app online once before relying on it offline.
Updates are activated when prior app tabs are closed. Development mode does
not register a service worker.

A current streak includes yesterday if today's goal is still unfinished.
A missed completed calendar day ends it.

## Development checks

Use Node.js 24 or later for the native TypeScript test runner:

```bash
npm ci
npm run lint
npm test
```

The test command builds production assets, checks study data and streak
logic, and exercises the generated service worker in an isolated harness.
For a real Chromium browser smoke test, install Python Playwright in a
separate environment, run `python -m playwright install chromium`, then:

```bash
npm run build
python tests/browser_smoke.py
```

Set `CHROMIUM_EXECUTABLE` to use an existing compatible Chromium executable.
The smoke test serves the production build locally, exercises the original
study workflow, backup/restore, and offline reload; it uses synthetic data.

## StudyStreak 2.0 alpha A1

This first alpha adds a course/topic workspace (existing subjects remain intact), study-period labels, a persistent stopwatch and configurable focus/rest intervals, timestamped manual logs, and flexible weekly goals with planned rest days. All features remain local-first.

- Today: start, pause, resume, discard or explicitly log a focus session. An interval stops counting study time at its configured limit. A break never counts as study time, and another session never starts automatically.
- Subjects: create courses, rename them, label their study period and add/rename topics. Archived subjects remain in history and can be unarchived.
- Settings: choose a separate weekly goal and days you expect to study. Rest days are planning context; the original calendar-day streak remains truthful.
- Backups now use version 2, with explicit version 1 import support. The storage key is unchanged. Active timer state and its notes are backed up with the records.
- Stopwatch time uses wall-clock time while running, even during tab closure, so pause it before stepping away. Saving requires deliberate confirmation; it is possible to correct the logged duration. Multiple independent tabs editing the same profile concurrently are not yet coordinated.

The alpha is intentionally not an efficacy claim: time and topic coverage are not mastery. The next stage is the topic-linked recall/revision engine, with the [learning-science design](docs/LEARNING_SCIENCE.md) and [engagement research](docs/ENGAGEMENT_DESIGN.md) as references.

## StudyStreak 2.0 alpha A2 — retrieval and spaced review

The Review workspace connects learner-authored questions and reference answers to existing topics. Try an answer before revealing the reference, then compare, self-rate the result, optionally record pre-check confidence and write a correction. Skip without recording at any point. No AI grading or automatically generated answer keys.

New prompts are due on the local calendar day of creation. A successful due review moves through an intentionally transparent 1, 3, 7, 14 and 30-day interval ladder; successful early practice does not postpone a due review. Partial recall lowers a stage and retries tomorrow; failed recall resets it. If the original due date is earlier, retain that earlier date. Dates can be changed deliberately. Missed reviews aren't punitive and there is no compulsory completion. These intervals are a starting heuristic, not an individualized, validated predictor of memory.

Review attempts are separate from study minutes, store the prompt's revision and the actual question, reference, learner response, outcome, confidence, correction, and scheduled dates. Changing a question or answer resets the new revision's schedule without deleting old observations. Archive/unarchive and manual rescheduling preserve history. The overview clearly reports self-rated scheduled later-day attempts on current active revisions, rather than a mastery percentage.

Backups are now version 3, still accepting versions 1 and 2. Existing subjects, timers and study history are unchanged. The recall engine has unit tests for calendar boundaries, due/early/overdue reviews, feedback records, revision history, backup validation and archived prompts; the Chromium smoke test checks the actual interactive and offline workflows.

This follows the [learning-science evidence](docs/LEARNING_SCIENCE.md) but does not claim StudyStreak's effectiveness has been experimentally demonstrated. Next: deadlines, workload planning, honest analytics and the visual knowledge workspace.

## StudyStreak 2.0 alpha A3 — academic planner

Create assessments for a subject with a local deadline, optional remaining-work estimate, and notes. Edit the estimate as work progresses, mark complete/reopen deliberately, or remove after explicit confirmation. Completion is not inferred from study time. Archived subjects retain their assessments but are excluded from the active queue.

The seven-day planner suggests a workload, not calendar bookings. It divides the user's weekly study target across configured study days, subtracts today's logged minutes from today's allowance, and allocates estimated work with deadlines within the next seven days earliest-deadline first. Rest days are not assigned work. The planner never schedules work after its deadline, reports minutes that cannot fit, and surfaces overdue, unestimated and later tasks separately. This deliberately simple heuristic is transparent and does not account for time-of-day deadlines, actual availability, or work beyond the horizon; leave capacity for retrieval practice and other learning.

Assessments are included in version 4 backups, with versions 1–3 still supported. No sync or external calendar access is required.

## StudyStreak 2.0 alpha A4 — knowledge map

The Knowledge workspace groups topics by course and shows current active prompt evidence, with text and patterns as well as color. Its segmented bar counts each active prompt once by the latest self-rated result, or marks it unattempted. A topic with no prompts, an unattempted topic, a partially sampled topic and a topic with reported recall difficulties are distinct states. A topic whose latest prompt results are all self-rated accurate is still not necessarily mastered. Due reviews remain independent of these classifications.

The 7/30-day activity view separates tracked study minutes from counts of recall attempts and their self-rated outcomes. Study time includes archived subjects and unassigned time; recall counts exclude archived prompts/subjects and superseded prompt revisions. Topic coverage uses all current-revision evidence, not only the selected time window. Scheduled later-day evidence excludes the first attempt, same-day practice, and reviews before their scheduled due date. The map offers direct topic practice or prompt creation and a readable evidence breakdown; there is no automated grading or inference about syllabus-wide mastery.

All data stays on the device. No backup schema change was needed.

## StudyStreak 2.0 alpha A5 — cohesive workspace

The responsive workspace has a desktop navigation rail, compact mobile navigation, a non-obstructing manual-session action, and a daily briefing showing today's recorded study, review queue, deadlines, flexible weekly goal and planned rest. Study activity (Today, Week, Knowledge and Planner) uses the session's local completion day; the legacy calendar-day streak calculation retains its existing start-date behavior. Streaks are a separate personal milestone, not a learning score. Rest days never require a session.

The shared design system uses local system fonts, consistent accessible focus states, light/dark colors, generously sized controls and reduced-motion preferences. The session dialogs have labels, keyboard focus containment, Escape dismissal and focus restoration. The data model and version 4 backup format are unchanged.

## StudyStreak 2.0 alpha A6 — reliability and release hardening

Saving now uses a serialized per-tab queue and an expected-byte check. In browsers with Web Locks, cooperating tabs obtain an exclusive write lock before comparing and writing; stale drafts cannot overwrite newer stored data. A conflict is explicitly reported, the current draft can be downloaded, and the latest saved profile can be reloaded after confirmation. Quota errors preserve the prior stored data and permit a retry after capacity is restored. Closing a tab with an unsaved draft triggers the browser's standard unsaved-changes warning where supported. Backup restoration checks the original saved snapshot instead of blindly overwriting it. Browsers without Web Locks have best-effort conflict detection, not atomic cross-tab guarantees; use one tab there. Older app versions are not participants in the lock. Close all older tabs after updating.

The controlling service worker now serves the HTML shell from its own precached release, keeping shell and assets coherent across a deployment. A new release activates after the old controlled tabs close; the profile remains in its original storage key. Existing v1–v4 backups remain supported. No server, analytics tracker or account is required.

Development dependencies were updated within compatible declared ranges; UUID v4 IDs now use the platform cryptographic random generator, removing the UUID package. See [beta readiness](docs/BETA_READINESS.md) for verification, limitations and planned release gates.


## Private pilot and release preparation

Use the [private preview instructions](docs/PILOT_PREVIEW.md) to try the compiled app locally. For developers, the [beta readiness record](docs/BETA_READINESS.md) documents verified Chromium/WebKit workflows and accessibility screening; [release playbook](docs/RELEASE_PLAYBOOK.md) covers migration, staging, and recovery. The [data notice](docs/PRIVACY_AND_DATA.md) describes what is stored locally and how to back it up.

The original 2025 app is not a safe rollback target after using 2.0 features: its settings save discards newer weekly planning fields. Use a verified data-compatible 2.0 build for recovery. The read-only legacy export utility must be served at the original origin only with release approval, allowing original users to save a v1 backup before updating. No public deployment is implied by this repository branch.
