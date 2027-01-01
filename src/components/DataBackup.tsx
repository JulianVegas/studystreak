import { useRef, useState } from "react";
import type { AppState } from "../types";
import { parseBackup } from "../storage";
import { download, downloadStudyBackup } from "../backupDownload";

export default function DataBackup({ state, original, onRestore }: {
  state: AppState;
  original: string | null;
  onRestore: (state: AppState) => Promise<boolean>;
}) {
  const file = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState<AppState | null>(null);
  const [replacing,setReplacing]=useState(false);
  const exportData = () => {
    try {
      downloadStudyBackup(state);
      setMessage("Backup downloaded.");
    } catch {
      setMessage("Could not create a valid backup.");
    }
  };
  return <section className="card settings-card backup-card">
    <h2>Data backup</h2>
    <p className="muted">Your records stay on this device. Download a backup before switching browsers or clearing storage.</p>
    <div className="backup-actions">
      <button type="button" onClick={exportData}>Download backup</button>
      <button type="button" className="backup-primary" onClick={() => file.current?.click()}>Restore backup</button>
      {original !== null && <button type="button" onClick={() => download(original, "studystreak-original.json")}>Download original data</button>}
    </div>
    <input hidden type="file" accept=".json,application/json" ref={file} onChange={async event => {
      const selected = event.currentTarget.files?.[0];
      event.currentTarget.value = "";
      setPending(null);
      if (!selected) return;
      try {
        setPending(parseBackup(await selected.text()));
        setMessage("");
      } catch (error) {
        setMessage(`Backup rejected: ${error instanceof Error ? error.message : "Invalid file."} Your data is unchanged.`);
      }
    }} />
    {pending && <div role="group" aria-label="Confirm restore">
      <p>Replace your current records with {pending.subjects.length} subjects, {pending.sessions.length} sessions, {pending.topics?.length ?? 0} topics and {pending.reviewPrompts?.length ?? 0} review prompts ({pending.reviewAttempts?.length ?? 0} attempts), plus {pending.assessments?.length ?? 0} assessments? Download your current backup first.</p>
      <div className="backup-actions">
        <button type="button" disabled={replacing} onClick={() => setPending(null)}>Cancel</button>
        <button type="button" className="backup-primary" disabled={replacing} onClick={async () => {
          setReplacing(true);
          if (await onRestore(pending)) { setPending(null); setMessage("Backup restored."); }
          else setMessage("Restore failed. Existing records are unchanged.");
          setReplacing(false);
        }}>Replace records</button>
      </div>
    </div>}
    <p role="status">{message}</p>
  </section>;
}
