import {
  endOfWeek,
  isSameDay as dfIsSameDay,
  isToday as dfIsToday,
  isWithinInterval,
  startOfWeek,
} from "date-fns";

export function isSameDay(a: Date, b: Date): boolean {
  return dfIsSameDay(a, b);
}

export function isToday(date: Date): boolean {
  return dfIsToday(date);
}

export function isInWeek(date: Date, referenceDate: Date): boolean {
  const start = startOfWeek(referenceDate, { weekStartsOn: 1 });
  const end = endOfWeek(referenceDate, { weekStartsOn: 1 });
  return isWithinInterval(date, { start, end });
}
