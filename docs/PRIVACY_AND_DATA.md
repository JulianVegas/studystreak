# StudyStreak 2.0 — your data

This notice describes the alpha 6 application as built, not the policies of a future hosting provider.

**StudyStreak stores your study records in your browser.** The current app has no account, synchronization service, advertising, analytics, AI API or study-record transmission. Your course and topic titles, session times and notes, recall questions, answers and self-ratings, assessments, preferences and active timer are stored on the browser origin. The service worker caches the app files so you can study offline after an initial successful online load.

- Your browser profile is not a secure vault. StudyStreak does not encrypt its saved records or exported JSON backups. Anyone with access to that profile or backup file may be able to read them. Avoid sensitive personal or institutional assessment information, especially on a shared device.
- Use **Settings → Data backup → Download backup** regularly and before updating or switching devices. Save the JSON somewhere you control. It can be imported on another device or origin: inspect the replacement counts before confirming. Imports replace the current record set; they do not merge profiles.
- Records remain until you edit/delete them where supported, restore a different profile or remove the website's stored data in your browser. Clearing website data, browser eviction, private browsing or device failure may remove it. Export a backup first if you wish to keep it.
- If two tabs try to save conflicting edits, StudyStreak reports the problem and lets you export the unsaved draft. Close old versions and use one active tab, especially where Web Locks are unavailable.
- Loading or updating the hosted app can expose ordinary request metadata (such as IP address and browser details) to the host. Hosting details and its separate privacy policy will be supplied before a public deployment. The private loopback preview does not need an external hosting account.
- A local backup may be copied or synchronized by your operating system or chosen backup provider. StudyStreak itself does not control that activity.

The current release is free. If accounts, telemetry, advertisements or payment features are ever introduced, the data notice and consent choices must be reviewed before they are enabled. No learning results are collected by default. Participation in future research must be voluntary and separate from everyday use.
