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
