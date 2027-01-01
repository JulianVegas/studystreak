# StudyStreak 2.0 — private usability preview

This is a local, pre-release build, not a public service. Use synthetic course material for the first session. Do not enter private assessment data. Existing profiles on a different browser origin are not automatically imported; download a backup from the original application before any migration.

## Start the extracted preview

1. Extract the complete ZIP into a new folder.
2. Open a terminal in that folder. Run `python3 preview_server.py` on macOS/Linux, or `py -3 preview_server.py` on Windows (Python 3 required).
3. Open **http://127.0.0.1:8765/studystreak/** in your browser. Keep the terminal open. The server listens only on the local computer. Stop it with Ctrl+C.

If port 8765 is in use, pass a different port as an argument. The app's data is tied to its exact browser origin (including port) and not the ZIP. Do not open index.html directly; offline installation needs a secure context (localhost qualifies). Close older preview tabs before restarting an updated build; keep backups.

## 15-minute pilot (synthetic records only)

- Set up Astronomy and Mathematics, add a topic such as Biosignatures and set a weekly target with rest days.
- Start and pause a focus timer. Reload, resume, then finish; verify the session appears in History.
- Add a recall prompt with a question and rubric. Attempt it before revealing the answer; rate your recollection honestly. Check the topic's coverage in Knowledge.
- Add an assessment and remaining study time. Observe whether the planner's suggestion feels reasonable. Complete and reopen it.
- Try both themes and a narrow browser window; use only your keyboard for the session dialog.
- Export a backup in Settings, then test restoring the exported file (only synthetic data). Stop the server after a successful online load and reload the same page; note what works.
- Write down any step that surprised you, took too long, felt confusing or lost information. No automated telemetry is collected by this preview.

## Before release

Use this session to identify usability problems, not to prove learning efficacy. Keep backup instructions and known limitations visible. Actual Firefox, Safari and installed-PWA device checks remain necessary where not verified. This preview uses a separate local origin and leaves the existing deployed app untouched.
