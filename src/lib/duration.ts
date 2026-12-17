/**
 * Employment durations. The resume gives months, not days, so everything here counts in
 * whole months. A month is a single number, year * 12 + month (January = 0).
 */
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

/** "April 2026" → its month number. */
export function parseMonth(label: string) {
  const [name, year] = label.trim().split(/\s+/);
  const month = MONTHS.indexOf(name.toLowerCase());
  if (month < 0 || !/^\d{4}$/.test(year ?? "")) throw new Error(`Expected a month and year such as "April 2026", got "${label}"`);
  return Number(year) * 12 + month;
}

export const toMonth = (date: Date) => date.getFullYear() * 12 + date.getMonth();

/**
 * Past jobs count both the first and the last month listed (April – August is 5 months).
 * The current job counts the months completed since it started: the present month is not
 * over yet. It shows 1 month from the start.
 */
export function employmentMonths(start: string, end: string, currentMonth: number) {
  const from = parseMonth(start);
  return Math.max(1, end === "Present" ? currentMonth - from : parseMonth(end) - from + 1);
}

/** 5 → "5 months", 12 → "1 year", 18 → "1 year 6 months". */
export function formatDuration(months: number) {
  const unit = (n: number, name: string) => (n > 0 ? `${n} ${name}${n === 1 ? "" : "s"}` : "");
  return [unit(Math.floor(months / 12), "year"), unit(months % 12, "month")].filter(Boolean).join(" ");
}
