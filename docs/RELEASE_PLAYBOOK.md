# StudyStreak 2.0 — controlled beta and release playbook

**Status: prepared, not approved or deployed.** Main stays unchanged until the owner approves the reviewed release. The private pilot uses real compiled assets, not a mock-up.

## 1. Establish the actual production baseline

Identify and confirm the hosting provider, current public URL/origin and active deployed commit. Determine whether other applications share the origin. The original 2025 app uses an origin-root service worker, caches its HTML and manifest, and looks up JS/CSS at the origin root. It does **not** precache its JS/CSS. Its service worker can delete other cache names on that origin. Avoid installing the original worker on a shared origin for testing.

Do not assume the last Git commit equals the live deployment. Save and hash the actually deployed artifacts, particularly exact filenames referenced by cached HTML. Keep all old hashed assets available during the transition. If the host cannot retain them, do not replace the original origin until a safe compatibility strategy is verified. A separate beta origin protects existing records; localStorage is not shared across origins and the same browser origin is not isolated by path.

## 2. Back up before upgrading

Close all other StudyStreak tabs and installed instances. The original v1 app has no in-app export button. `tools/legacy-export.html` is a dependency-free, read-only migration utility. With explicit release authorization, serve this file temporarily at the **original origin** without replacing the old app or service worker. It reads only the original storage key after the user clicks Download; it never writes it or makes a network submission. Its wrapped v1 JSON is importable in 2.0 when valid. If the original bytes cannot be interpreted, it downloads them unchanged for private recovery.

A downloaded backup is not encrypted. Verify it exists and keep it private; do not ask users to send study records back to the developer. Confirm the synthetic v1 backup/import flow in the target browser before relying on it. If the original version is no longer accessible, preserve local site data and investigate recovery; do not clear storage.

## 3. Build and verify a staging directory

From a clean, reviewed revision, use Node.js 24, `npm ci`, `npm run lint` and `npm test`; rerun audits and browser checks from [beta readiness](BETA_READINESS.md). Keep the commit, build inventory, and results together. Use `tools/prepare_release.py` to create a fresh static directory from the current production build and exact previous distribution:

```bash
python3 tests/release_packager_test.py
python3 tools/prepare_release.py --current dist --previous /path/to/previous-dist --output /path/to/new-staging-dir > release-manifest.json
```

The helper preserves the new index, service worker and manifest, retains old hashed assets, rejects conflicting asset bytes and refuses existing output. The manifest lists SHA-256 hashes and retained files; keep it with release evidence, not necessarily in the public site. Never expose source, credentials, personal backups or an internet-facing development server.

On a staging origin that matches the intended hosting path, verify secure HTTPS, relative asset and service-worker scope, correct MIME types, fresh shell/worker responses (revalidate), and immutable caching only for content-hashed files. Verify no unexpected network destinations. Verify that the host's fallback does not serve HTML for missing assets. Run synthetic upgrade, refresh, offline, export/import, multi-tab, narrow-screen and manual keyboard tests. Verify real Firefox and Safari where possible and test installed PWAs on physical devices. Record unverified environments rather than claiming universal support.

## 4. Private pilot first

Follow [PILOT_PREVIEW.md](PILOT_PREVIEW.md). Observe actual usability with a voluntary tester and synthetic records. Fix reproducible friction. Do not infer educational effectiveness from session count, streaks or reviewer feedback. A real learning outcome evaluation is separate and requires informed consent and appropriate research design.

## 5. Release decision and transition

Before public release, confirm the user-facing [data notice](PRIVACY_AND_DATA.md), host privacy policy, release announcement and support process. No payments, advertisements, tracking or public research recruitment are enabled. Obtain owner approval for main merge, hosting change and external invitations.

Where host support permits, atomically switch staged shell/worker/assets, retain legacy hashed assets, and check the deployed inventory. The original worker will keep serving its cached HTML while controlling a tab. Stay online, close every old StudyStreak tab or installed instance, then reopen. If the original interface still appears, close and reopen again after the new worker activates. Confirm the visible 2.0 workspace and check original history **before editing**. Export a fresh v4 backup from the new app. Keep both old and new backups.

## 6. Recovery and rollback

**Do not downgrade the existing origin to the original 2025 app after users start using 2.0.** A real browser rehearsal demonstrated that saving settings in v1 silently drops 2.0 weekly targets and rest-day selections. The old app also does not enforce the coordinated profile writer. It is not a safe rollback target.

For a critical problem, stop additional rollout and preserve evidence and assets. Ask affected users to export their current or unsaved draft if possible, and close the app. Prefer a forward repair or a reviewed data-compatible 2.0 build with the same backup/storage invariants; retain older hashed files. Test its transition on synthetic data, confirm original profile counts and data preservation, and reopen only once the fixed build is verified. If data was changed by an accidental downgrade, return to 2.0 and restore the last valid 2.0 backup after examining replacement counts. Restoring is destructive to later edits; export current data first and do not claim an automatic merge. Never clear localStorage or caches as a generic recovery step.

If publishing on a separate beta origin, leaving the earlier origin untouched is the simplest rollback. The beta records remain on their own origin and can be exported independently.

## 7. Evidence and stop conditions

Stop before public deployment if an exact old build cannot be identified, old assets cannot be served through migration, a backup is not importable, or data-integrity/accessibility/security issues remain unresolved. Report any untested browser or host property. The staged files are a release preparation artifact, not evidence of live deployment.
