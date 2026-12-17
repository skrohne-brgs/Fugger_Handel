// Kalender: Tag 0 = 1. Januar 1370. Vereinfachtes Jahr mit 365 Tagen.
export const START_YEAR = 1370;
const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
export const MONTH_NAMES = [
  "Januar", "Februar", "März", "April", "Mai", "Juni",
  "Juli", "August", "September", "Oktober", "November", "Dezember",
];

export interface DateParts {
  year: number;
  /** 1–12 */
  month: number;
  /** 1–31 */
  day: number;
  dayOfYear: number;
}

export function dateOf(dayNumber: number): DateParts {
  const year = START_YEAR + Math.floor(dayNumber / 365);
  let rest = ((dayNumber % 365) + 365) % 365;
  const dayOfYear = rest;
  let month = 0;
  while (rest >= MONTH_DAYS[month]) {
    rest -= MONTH_DAYS[month];
    month++;
  }
  return { year, month: month + 1, day: rest + 1, dayOfYear };
}

export function dayNumberOf(year: number, month: number, day: number): number {
  let n = (year - START_YEAR) * 365;
  for (let m = 0; m < month - 1; m++) n += MONTH_DAYS[m];
  return n + day - 1;
}

export function formatDate(dayNumber: number): string {
  const d = dateOf(dayNumber);
  return `${d.day}. ${MONTH_NAMES[d.month - 1]} Anno ${d.year}`;
}

export function monthOf(dayNumber: number): number {
  return dateOf(dayNumber).month;
}

/** Winterzeit: Nach Martini bis Petri Stuhlfeier ruht eigentlich die Schifffahrt. */
export function isWinterSeason(dayNumber: number): boolean {
  const d = dateOf(dayNumber);
  if (d.month === 12 || d.month === 1) return true;
  if (d.month === 11 && d.day >= 11) return true;
  if (d.month === 2 && d.day < 22) return true;
  return false;
}

export function seasonName(dayNumber: number): string {
  const m = monthOf(dayNumber);
  if (m >= 3 && m <= 5) return "Frühjahr";
  if (m >= 6 && m <= 8) return "Sommer";
  if (m >= 9 && m <= 11) return "Herbst";
  return "Winter";
}
