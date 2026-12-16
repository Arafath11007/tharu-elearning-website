/** 45 → "45 min", 60 → "1 h", 135 → "2 h 15 min" */
export function duration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest} min`;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

export const roundTo15 = (minutes: number) => Math.max(15, Math.round(minutes / 15) * 15);

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;

export function money(amount: number, currency: string, digits = 0): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(amount);
}

const WORDS = [
  "no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
];
export const numberWord = (value: number) => WORDS[value] ?? String(value);
export const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export function list(items: string[]): string {
  if (items.length < 2) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

export const paragraphs = (text: string) =>
  text.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);

const MONTHS = [
  "January", "February", "March", "April", "May", "June", "July",
  "August", "September", "October", "November", "December",
];

/** "2021-03-04" → "4 March" or "4 March 2021" */
export function longDate(iso: string, withYear = false): string {
  const [year, month, day] = iso.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]}${withYear ? ` ${year}` : ""}`;
}

/** Minutes after midnight → "7:30 pm", "6 pm" */
export function clock(minutes: number): string {
  const { time, half } = clockParts(minutes);
  return `${time} ${half}`;
}

function clockParts(minutes: number) {
  const ofDay = ((minutes % 1440) + 1440) % 1440;
  const hour = Math.floor(ofDay / 60);
  const rest = ofDay % 60;
  return {
    time: `${hour % 12 || 12}${rest ? `:${String(rest).padStart(2, "0")}` : ""}`,
    half: hour < 12 ? "am" : "pm",
  };
}

/** "7:30 to 8:30 pm", "9:15 am to 3:30 pm" */
export function clockRange(start: number, end: number): string {
  const from = clockParts(start);
  const to = clockParts(end);
  return from.half === to.half
    ? `${from.time} to ${to.time} ${to.half}`
    : `${from.time} ${from.half} to ${to.time} ${to.half}`;
}

/** Keeps "pm" on the same line as its number. */
export const noBreak = (text: string) => text.replace(/(\d) (am|pm)/g, "$1\u00a0$2");
