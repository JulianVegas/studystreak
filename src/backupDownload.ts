import type { AppState } from "./types";
import { serializeBackup } from "./storage";

export function download(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadStudyBackup(state:AppState) {
  download(serializeBackup(state), `studystreak-${new Date().toISOString().slice(0,10)}.json`);
}

