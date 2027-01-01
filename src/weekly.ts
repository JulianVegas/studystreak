import type { StudySettings } from "./types";

export const DEFAULT_STUDY_DAYS = [0, 1, 2, 3, 4, 5, 6];
export const weeklyTarget = (settings: StudySettings) => settings.weeklyTargetMinutes ?? settings.dailyTargetMinutes * 7;
export const plannedStudyDays = (settings: StudySettings) => settings.studyDays ?? DEFAULT_STUDY_DAYS;
export const isPlannedRestDay = (settings: StudySettings, now: Date) => !plannedStudyDays(settings).includes(now.getDay());
