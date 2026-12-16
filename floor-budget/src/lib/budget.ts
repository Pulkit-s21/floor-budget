export const CATEGORIES = ["Labour", "Products", "Food", "Misc"] as const;
export const CUSTOM_CATEGORY = "__custom";
export const MAX_CATEGORY_LENGTH = 30;

export type Plan = { budget: number; months: number; start: string };
export type Expense = { id: number; amount: number; date: string; category: string };

/** Built-in categories first, then custom ones in the order they appear. */
export const allCategories = (expenses: Expense[]) => [
  ...new Set([...CATEGORIES, ...expenses.map((e) => e.category).reverse()]),
];

const DAYS_PER_MONTH = 30.44;
export const MIN_FORECAST_DAYS = 7;

const dayNumber = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d) / 864e5;
};

// Servers run in UTC, so pin "today" to the site's timezone.
export const todayIso = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

export const money = (n: number) =>
  `${n < 0 ? "-" : ""}₹${Math.abs(Math.round(n)).toLocaleString("en-IN")}`;

export const niceDate = (iso: string) =>
  new Date(dayNumber(iso) * 864e5).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

export function forecast({ budget, months, start }: Plan, spent: number, today: string) {
  const totalDays = Math.round(months * DAYS_PER_MONTH);
  const elapsed = Math.max(0, dayNumber(today) - dayNumber(start) + 1);
  const finished = elapsed >= totalDays;
  const daysLeft = Math.max(0, totalDays - elapsed);
  const tooEarly = elapsed < MIN_FORECAST_DAYS || spent === 0;

  // Linear projection of the average daily spend across the whole project.
  const projected = finished ? spent : tooEarly ? null : (spent / elapsed) * totalDays;

  return {
    finished,
    projected,
    timeUsedPct: Math.min(100, (elapsed / totalDays) * 100),
    monthsLeft: daysLeft / DAYS_PER_MONTH,
    monthlyRate: elapsed ? (spent / elapsed) * DAYS_PER_MONTH : 0,
    monthlyAllowance: daysLeft ? ((budget - spent) / daysLeft) * DAYS_PER_MONTH : null,
  };
}
