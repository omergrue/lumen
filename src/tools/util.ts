export function need(input: string, what = "some text"): string {
  const s = input.trim();
  if (!s) throw new Error(`Enter ${what} first.`);
  return input;
}

/** Parse one number. Accepts "1,000" and plain decimals. */
export function num(input: string, label = "a number"): number {
  const t = input.trim().replace(/(\d),(?=\d{3}(\D|$))/g, "$1");
  if (!t) throw new Error(`Enter ${label}.`);
  const m = t.match(/-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/);
  if (!m) throw new Error(`Enter ${label}.`);
  const v = Number(m[0]);
  if (!Number.isFinite(v)) throw new Error(`Enter ${label}.`);
  return v;
}

/** Parse comma / newline separated values ("kg, cm"). */
export function parts(input: string): string[] {
  return input
    .split(/[;,\n]+/)
    .map((x) => x.trim())
    .filter((x) => x.length > 0);
}

/** Parse an ordered tuple of numbers with labels. */
export function tuple(input: string, labels: string[]): number[] {
  const p = parts(input);
  if (p.length < labels.length) {
    throw new Error(`Enter ${labels.join(", ")} — separated by commas.`);
  }
  return labels.map((l, i) => num(p[i], `${l}`));
}

/** Parse a list of numbers separated by spaces, commas, semicolons or new lines. */
export function listNums(input: string, label = "a list of numbers"): number[] {
  const t = input.trim();
  if (!t) throw new Error(`Enter ${label}.`);
  const tokens = t.replace(/(\d),(?=\d{3}(\D|$))/g, "$1").split(/[\s,;]+/).filter(Boolean);
  const out = tokens.map((x) => Number(x));
  if (out.length === 0 || out.some((v) => !Number.isFinite(v))) {
    throw new Error(`Enter ${label}, separated by spaces or commas.`);
  }
  return out;
}

/** Format a number with up to `sig` significant digits and no float noise. */
export function fmt(v: number, sig = 8): string {
  if (!Number.isFinite(v)) return "—";
  if (v === 0) return "0";
  const a = Math.abs(v);
  if (a >= 1e15 || a < 1e-7) {
    return v.toExponential(6).replace(/\.?0+e/, "e");
  }
  const decimals = Math.max(0, Math.min(10, sig - Math.floor(Math.log10(a)) - 1));
  let s = v.toFixed(decimals);
  if (s.includes(".")) s = s.replace(/0+$/, "").replace(/\.$/, "");
  if (s === "-0") s = "0";
  return s;
}

const moneyFmt = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money0 = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** Format money with two decimals and thousands separators. */
export function money(v: number): string {
  if (!Number.isFinite(v)) return "—";
  const sign = v < 0 ? "-" : "";
  return `${sign}$${moneyFmt.format(Math.abs(v))}`;
}

export function moneyWhole(v: number): string {
  if (!Number.isFinite(v)) return "—";
  return `$${money0.format(v)}`;
}

export function moneySign(v: number): string {
  const s = money(v);
  return v > 0 ? `+${s}` : s;
}

/** Today at local midnight. */
export function today(): Date {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Parse "YYYY-MM-DD", "YYYY-MM-DD HH:mm", "MM/DD/YYYY" or any Date-parsable text. */
export function parseDate(s: string): Date {
  const t = s.trim();
  if (!t) throw new Error("Enter a date, like 2026-12-27.");
  const iso = t.match(
    /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/
  );
  if (iso) {
    const d = new Date(+iso[1], +iso[2] - 1, +iso[3], +(iso[4] ?? 0), +(iso[5] ?? 0), +(iso[6] ?? 0));
    if (!Number.isNaN(d.getTime())) return d;
  }
  const us = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (us) {
    const d = new Date(+us[3], +us[1] - 1, +us[2]);
    if (!Number.isNaN(d.getTime())) return d;
  }
  const d = new Date(t);
  if (Number.isNaN(d.getTime())) throw new Error("Could not read that date. Use a date like 2026-12-27.");
  return d;
}

/** Split input where the first part is a date and the second is a number. */
export function dateAndNum(input: string): [Date, number] {
  const p = parts(input);
  if (p.length < 2) throw new Error("Enter a date and a number of days, separated by a comma.");
  return [parseDate(p[0]), num(p[1], "a number of days")];
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function longDate(d: Date): string {
  return `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

export function isoDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function daysInMonth(year: number, month0: number): number {
  return new Date(year, month0 + 1, 0).getDate();
}

/** Signed whole days from a to b (b − a), ignoring clock time. */
export function dayDiff(a: Date, b: Date): number {
  const ua = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const ub = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((ub - ua) / 86_400_000);
}

export function signed(n: number): string {
  return n > 0 ? `+${n}` : String(n);
}
