# StudyStreak 2.0 — beta readiness record

**Status:** alpha 6, local verified build, not a deployed beta. The original main branch is untouched. Run the checks again on a release candidate and verify the actual hosting origin.

## Evidence from this stage

| Area | Method and observed outcome |
| --- | --- |
| Storage correctness | 54 unit/regression tests. Serialized same-tab writes, concurrent stale snapshot rejection, corrupted snapshot recovery, invalid input and quota errors tested. |
| Actual browser workflows | Chromium synthetic profiles: original onboarding, manual/editor logs, backups, timer, topic and recall workflows, planning, knowledge map, responsive desktop/mobile and offline paths. Two tabs competed under a real Web Lock; only the first committed, the other exported its own draft and reloaded the winning profile. Forced quota failure retained saved bytes and a recoverable draft; a later write saved both new logs. |
| Deployment coherence | Real Chromium synthetic two-release rollover with old server JS removed. Online and offline navigation stayed on release A while its worker controlled the tab; release B activated after tab closure, then reloaded offline. Original stored profile bytes matched throughout. |
| Accessibility screening | axe-core WCAG 2 A/AA and 2.1 A/AA-tagged rules: 60 populated-screen scans (8 views, session dialog and active recall × 3 widths × 2 themes), no violations after contrast corrections; width checks at 320/390/1280. Manual keyboard smoke includes modal focus containment, Escape, focus restoration and navigation. This is not a WCAG conformance audit. |
| Dependencies | npm audit before hardening reported 1 moderate production package entry and 44 total package entries, including transitive effects (not independent CVEs). After removing UUID and updating within existing declared version ranges: no reported vulnerabilities in either production-only or full audits. This is a point-in-time database check, not a security guarantee. |
| Build | Node 24, production Vite build, ESLint, git diff --check. |

Reproduce:
```bash
npm ci
TZ=Australia/Melbourne npm test
npm run lint
npm audit --omit=dev
npm audit
# Python Playwright with a compatible Chromium binary.
CHROMIUM_EXECUTABLE=/path/to/chromium python tests/browser_smoke.py
# Optional axe-core JS from its official npm package, installed separately.
CHROMIUM_EXECUTABLE=/path/to/chromium AXE_SCRIPT=/path/to/axe.min.js python tests/browser_release.py
```

## Constraints to communicate to testers

- Data is local to the browser origin, not synchronized, encrypted by StudyStreak or guaranteed durable. Browser eviction, clearing data, private browsing or changing domains can lose access. Export regular backups. Do not enter confidential assessment or personal data into a shared browser.
- Web Locks coordinate only cooperating versions in supported browsers. Older versions and browsers without locks can race; close older/all extra tabs and use one tab. Conflict recovery is explicit, not automatic merging. Browser crash or forced shutdown may prevent an in-memory draft from being exported.
- Offline install requires an initial successful online load. Close old controlled tabs to activate a new worker. Older pre-alpha-6 workers had network-first navigation; transition to alpha 6 while online and confirm the latest release before relying on offline behavior.
- Self-rating and planned workload are aids, not external grades, course-wide mastery predictions or validated learning outcomes. No paid features, ads, compulsory notifications or external data collection.
- Browser coverage here is Chromium, not Safari/Firefox or native installed PWAs on physical devices. Accessibility automation cannot establish usability with assistive technology. No penetration test or independent code review has been completed.

## Remaining release gates

1. Run Firefox and WebKit/actual Safari, installed PWA, keyboard and screen-reader tests on actual hardware. Verify lock fallback and data recovery.
2. Check the actual release environment, origin/subpath, cache headers, HTTPS, storage limits and safe migration with a backup of an original v1 profile. Serve compiled static assets, never expose a Vite development server to the network.
3. Perform a focused manual usability session with a voluntary tester using synthetic work, then fix observed friction. Keep test recordings private and obtain permission for any data collection. Use learning outcomes only under an appropriate evaluation protocol.
4. Prepare a reviewed release/rollback checklist, privacy notice, backup instructions and known limitations. Obtain owner direction before merging main, deployment or inviting external testers.
