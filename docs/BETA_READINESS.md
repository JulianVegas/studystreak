# StudyStreak 2.0 — beta readiness record

**Status:** alpha 6, private pilot preview prepared, not a deployed beta. The original main branch is untouched. Run the checks again on a release candidate and verify the actual hosting origin.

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

## Cross-browser follow-up (2 January 2027)

The same production build was tested on Chromium 158.0.8127.0 and headless WPE WebKit 26.5 using Python Playwright 1.62.0. The latter is a real WebKit engine, not a physical Apple device or Safari.

- Both engines completed the smoke workflow, real lock contention with one committed profile and one recoverable draft, and simulated quota failure. WebKit can select a different winner from Chromium even when pending lock requests are observed in sequence; the test now asserts the actual invariant (only one saved profile, losing draft retained, reload restores winner) rather than requiring the first tab to win.
- Both passed 60 populated WCAG-tagged axe-core scans (120 across the two engines, zero reported violations) and responsive width checks. Both passed the synthetic service-worker release rollover.
- Both passed a separate test at a repository-style `/studystreak/` subpath, with Web Locks deliberately unavailable: sequential stale snapshot rejection, draft export, reload, and an offline reload retaining the saved data. This does not establish atomicity without locks.
- WebKit's Playwright offline-emulation call produced a navigation error despite a populated cache. The browser harness now temporarily closes network connections at the local origin, verifies an uncached fetch fails, and checks reload. Chromium and WebKit both passed using that actual origin outage. The original Chromium offline-emulation tests were also successful in the previous stage. This is not a physical network-disconnect or installed-device test.
- Firefox 153.0 downloaded successfully but could not launch a Playwright session on this host (headless graphics framebuffer error and startup timeouts, including after setting a writable cache). No Firefox app result is asserted.
- The 54 Node tests and lint passed again. No production code changed in this verification step.

Reproduce with Playwright's matching browser binaries and host requirements:
```bash
BROWSER_ENGINE=chromium python tests/browser_smoke.py
BROWSER_ENGINE=webkit python tests/browser_smoke.py
BROWSER_ENGINE=webkit AXE_SCRIPT=/path/to/axe.min.js python tests/browser_release.py
BROWSER_ENGINE=webkit python tests/browser_compat.py
# Repeat on Firefox in a compatible execution environment.
```

The [private pilot checklist](PILOT_PREVIEW.md) and local-only preview launcher have been prepared. The extracted ZIP was tested serving its production shell and worker over loopback; app behavior at the same path was separately verified in both engines. No merge, deployment, invitation or data collection has occurred.

## Original deployment migration rehearsal (2 January 2027)

Built the unmodified original `main` revision `dedb697369ff0b77f28f841886ae22738d7d7176` and alpha 6 `e2880cf06576bf214ea847c719d27e5c3962f74e` separately. This tests the repository artifacts, not a confirmed live deployment. Created two synthetic subjects, a 45-minute session with notes, and settings in the original UI. Both Chromium and WPE WebKit completed these checks:

- The standalone read-only migration utility exported a version-1 JSON backup, retaining the exact original state. A fresh browser profile imported it with deep equality. Empty state produced no download; malformed state was exported byte-for-byte as raw recovery data.
- Staging retained the original hashed JS and CSS. The old cached app continued working while its worker controlled the page. After closure and activation, the 2.0 UI read the original profile with byte-identical saved localStorage and the session note visible.
- The reverse rehearsal confirmed a data-loss hazard: after selecting a 600-minute weekly goal and rest-day exclusions in 2.0, saving settings in the unmodified original app dropped both fields. This is why the original app is **not** a safe rollback target for a migrated profile.
- Forward recovery to 2.0 and a confirmed restore of the archived v4 backup recovered the full alpha profile (deep equality). The test permits closing and reopening during the browser's asynchronous worker activation, not force-activation.

Five standard-library tests of the release staging helper passed. For these actual builds, the staged directory contained eight current files plus two previous assets, with [SHA-256 inventory](ALPHA6_STAGING_MANIFEST.json) and identical current file hashes. The script rejects conflicting assets and existing output. All 54 Node tests and lint passed again. In the migration rehearsal, Playwright-observed HTTP requests (63 Chromium, 39 WebKit) stayed on the loopback origin; this limited observation does not audit every browser or host-level request.

```bash
python3 tests/release_packager_test.py
python3 tools/prepare_release.py --current dist --previous /path/to/original/dist --output /path/to/fresh/staging > release-manifest.json
ORIGINAL_DIST=/path/to/original/dist CANDIDATE_DIST=/path/to/fresh/staging BROWSER_ENGINE=chromium python tests/browser_migration.py
# Repeat with BROWSER_ENGINE=webkit.
```

See [release and recovery playbook](RELEASE_PLAYBOOK.md) and [data notice](PRIVACY_AND_DATA.md). These are repository preparations only; live host, owner pilot, Firefox/Safari physical-device and deployment checks remain.

## Constraints to communicate to testers

- Data is local to the browser origin, not synchronized, encrypted by StudyStreak or guaranteed durable. Browser eviction, clearing data, private browsing or changing domains can lose access. Export regular backups. Do not enter confidential assessment or personal data into a shared browser.
- Web Locks coordinate only cooperating versions in supported browsers. Older versions and browsers without locks can race; close older/all extra tabs and use one tab. Conflict recovery is explicit, not automatic merging. Browser crash or forced shutdown may prevent an in-memory draft from being exported.
- Offline install requires an initial successful online load. Close old controlled tabs to activate a new worker. The original 2025 worker cached HTML but not JavaScript/CSS; retain its exact hashed assets through migration. Intermediate pre-alpha-6 workers used network-first navigation. Transition while online and confirm the latest release before relying on offline behavior.
- Self-rating and planned workload are aids, not external grades, course-wide mastery predictions or validated learning outcomes. No paid features, ads, compulsory notifications or external data collection.
- Browser coverage here is Chromium and headless WPE WebKit, not actual Safari/Firefox or native installed PWAs on physical devices. Accessibility automation cannot establish usability with assistive technology. No penetration test or independent code review has been completed.

## Remaining release gates

1. Run Firefox and actual Safari, installed PWA and screen-reader tests on actual hardware. Linux Chromium and WPE WebKit smoke, keyboard, recovery and sequential lock fallback are now covered.
2. Check the actual release environment, origin/subpath, cache headers, HTTPS, storage limits and safe migration with the exact deployed previous assets. Synthetic original-v1 migration and backup recovery are rehearsed. Serve compiled static assets, never expose a Vite development server to the network.
3. Perform a focused manual usability session with a voluntary tester using synthetic work, then fix observed friction. Keep test recordings private and obtain permission for any data collection. Use learning outcomes only under an appropriate evaluation protocol.
4. Review the prepared release/rollback playbook, data notice, backup instructions and known limitations. Obtain owner direction before merging main, deployment or inviting external testers.
