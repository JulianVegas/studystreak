import type { AppState } from "./types";

export const STORAGE_KEY = "studystreak_state_v1";

export function loadState(): AppState | null {
  try {
    if (typeof localStorage === "undefined") {
      return null;
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    return JSON.parse(raw) as AppState;
  } catch {
    return null;
  }
}

export function saveState(state: AppState): void {
  try {
    if (typeof localStorage === "undefined") {
      return;
    }
    const raw = JSON.stringify(state);
    localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    // ignore persistence errors
  }
}
