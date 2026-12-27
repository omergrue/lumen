import type { Tool } from "./types";
import {
  dateAndNum,
  dayDiff,
  daysInMonth,
  fmt,
  isoDate,
  longDate,
  num,
  parseDate,
  parts,
  today,
} from "./util";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function twoDates(input: string): [Date, Date] {
  const p = input
    .replace(/\s+and\s+/i, ", ")
    .split(/[;,\n]+/)
    .map((x) => x.trim())
    .filter(Boolean);
  if (p.length < 2) throw new Error("Enter two dates, separated by a comma. Example: 2026-01-01, 2026-12-31");
  return [parseDate(p[0]), parseDate(p[1])];
}

function isoWeek(d: Date): number {
  const x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = x.getUTCDay() || 7;
  x.setUTCDate(x.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(x.getUTCFullYear(), 0, 1));
  return Math.ceil(((x.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
}

function ageFrom(birth: Date, now: Date): string {
  if (dayDiff(now, birth) > 0) throw new Error("That date is in the future.");
  let y = now.getFullYear() - birth.getFullYear();
  let m = now.getMonth() - birth.getMonth();
  let d = now.getDate() - birth.getDate();
  if (d < 0) {
    m--;
    d += new Date(now.getFullYear(), now.getMonth(), 0).getDate();
  }
  if (m < 0) {
    y--;
    m += 12;
  }
  const totalDays = dayDiff(birth, now);
  let next = new Date(now.getFullYear(), birth.getMonth(), birth.getDate());
  if (dayDiff(now, next) < 0) next = new Date(now.getFullYear() + 1, birth.getMonth(), birth.getDate());
  const until = dayDiff(now, next);
  return [
    `Age: ${y} years, ${m} months, ${d} days`,
    `Born: ${longDate(birth)}`,
    `Total days alive: ${totalDays.toLocaleString()}`,
    `Total hours alive: ${(totalDays * 24).toLocaleString()}`,
    until === 0 ? "Happy birthday! 🎂" : `Next birthday: ${longDate(next)} (in ${until} day${until === 1 ? "" : "s"})`,
  ].join("\n");
}

function fmtClock(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

export const dateTools: Tool[] = [
  {
    id: "date-now-timestamp",
    name: "Current Unix timestamp",
    cat: "Date & Time",
    desc: "Show the current Unix time in seconds and milliseconds.",
    kw: "unix timestamp now current epoch time",
    hint: "Leave empty and press Run",
    run: () => {
      const d = new Date();
      return `Unix time (seconds): ${Math.floor(d.getTime() / 1000)}\nUnix time (milliseconds): ${d.getTime()}\nLocal time: ${isoDate(d)} ${fmtClock(d)}\nUTC: ${d.toISOString()}`;
    },
  },
  {
    id: "date-timestamp-to-date",
    name: "Unix timestamp to date",
    cat: "Date & Time",
    desc: "Convert Unix time (seconds or milliseconds) into a readable date.",
    kw: "unix timestamp to date epoch convert time",
    hint: "e.g. 1798339200",
    run: (i) => {
      const v = num(i, "a Unix timestamp");
      const ms = Math.abs(v) < 1e12 ? v * 1000 : v;
      const d = new Date(ms);
      if (Number.isNaN(d.getTime())) throw new Error("That timestamp is out of range.");
      return `Local: ${longDate(d)} ${fmtClock(d)}\nISO 8601: ${d.toISOString()}\nUTC: ${d.toUTCString()}`;
    },
  },
  {
    id: "date-date-to-timestamp",
    name: "Date to Unix timestamp",
    cat: "Date & Time",
    desc: "Convert a date into Unix time.",
    kw: "date to unix timestamp epoch convert time",
    hint: "e.g. 2026-12-27 or 2026-12-27 14:30",
    run: (i) => {
      const d = parseDate(i);
      return `Unix time (seconds): ${Math.floor(d.getTime() / 1000)}\nUnix time (milliseconds): ${d.getTime()}\nLocal: ${longDate(d)} ${fmtClock(d)}`;
    },
  },
  {
    id: "date-age-calculator",
    name: "Age calculator",
    cat: "Date & Time",
    desc: "Find your exact age and days until your next birthday.",
    kw: "age calculator birthday how old born date",
    hint: "Birth date, e.g. 1998-05-14",
    run: (i) => ageFrom(parseDate(i), today()),
  },
  {
    id: "date-days-between",
    name: "Days between two dates",
    cat: "Date & Time",
    desc: "Count the days from one date to another.",
    kw: "days between dates calculator difference date",
    hint: "Start date, end date — e.g. 2026-01-01, 2026-12-31",
    run: (i) => {
      const [a, b] = twoDates(i);
      const n = dayDiff(a, b);
      return [
        `From: ${longDate(a)}`,
        `To: ${longDate(b)}`,
        `Days: ${Math.abs(n).toLocaleString()}${n < 0 ? " (the end date is earlier)" : ""}`,
        `Weeks: ${fmt(Math.abs(n) / 7, 6)}`,
        `Hours: ${(Math.abs(n) * 24).toLocaleString()}`,
      ].join("\n");
    },
  },
  {
    id: "date-add-days",
    name: "Add days to a date",
    cat: "Date & Time",
    desc: "Find the date after a number of days.",
    kw: "add days date calculator future date",
    hint: "Date, days — e.g. 2026-12-27, 30",
    run: (i) => {
      const [d, n] = dateAndNum(i);
      const r = new Date(d.getFullYear(), d.getMonth(), d.getDate() + Math.trunc(n));
      return `${longDate(d)} + ${Math.trunc(n)} days = ${longDate(r)}\nISO: ${isoDate(r)}`;
    },
  },
  {
    id: "date-subtract-days",
    name: "Subtract days from a date",
    cat: "Date & Time",
    desc: "Find the date before a number of days.",
    kw: "subtract days date calculator past date",
    hint: "Date, days — e.g. 2026-12-27, 30",
    run: (i) => {
      const [d, n] = dateAndNum(i);
      const r = new Date(d.getFullYear(), d.getMonth(), d.getDate() - Math.trunc(n));
      return `${longDate(d)} − ${Math.trunc(n)} days = ${longDate(r)}\nISO: ${isoDate(r)}`;
    },
  },
  {
    id: "date-day-of-week",
    name: "What day of the week?",
    cat: "Date & Time",
    desc: "Find the weekday for any date.",
    kw: "day of week weekday what day date birthday",
    hint: "e.g. 2026-12-27",
    run: (i) => {
      const d = parseDate(i);
      return `${longDate(d)}\nDay of week: ${DAY_NAMES[d.getDay()]}`;
    },
  },
  {
    id: "date-week-number",
    name: "Week number of a date",
    cat: "Date & Time",
    desc: "Find the ISO week number and day of the year.",
    kw: "week number iso week date calculator day of year",
    hint: "e.g. 2026-12-27",
    run: (i) => {
      const d = parseDate(i);
      const start = new Date(d.getFullYear(), 0, 1);
      const doy = dayDiff(start, d) + 1;
      return `Date: ${isoDate(d)} (${longDate(d)})\nISO week: ${isoWeek(d)}\nDay of year: ${doy}\nDays left in ${d.getFullYear()}: ${(d.getFullYear() % 4 === 0 && d.getFullYear() % 100 !== 0) || d.getFullYear() % 400 === 0 ? 366 : 365} − ${doy}`;
    },
  },
  {
    id: "date-leap-year",
    name: "Leap year check",
    cat: "Date & Time",
    desc: "Check if a year is a leap year.",
    kw: "leap year check 366 february 29",
    hint: "e.g. 2028",
    run: (i) => {
      const y = num(i, "a year");
      if (!Number.isInteger(y) || y < 1 || y > 9999) throw new Error("Enter a year from 1 to 9999.");
      const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
      return leap
        ? `${y} is a leap year. February has 29 days.`
        : `${y} is not a leap year. February has 28 days.`;
    },
  },
  {
    id: "date-days-until",
    name: "Days until a date",
    cat: "Date & Time",
    desc: "Count the days from today to a date.",
    kw: "days until countdown how many days date",
    hint: "e.g. 2027-01-01",
    run: (i) => {
      const d = parseDate(i);
      const now = today();
      const n = dayDiff(now, d);
      const label = longDate(d);
      if (n === 0) return `That is today (${label}).`;
      if (n > 0) return `${n.toLocaleString()} day${n === 1 ? "" : "s"} until ${label}.\nThat is ${fmt(n / 7, 5)} weeks.`;
      return `${Math.abs(n).toLocaleString()} day${n === -1 ? "" : "s"} since ${label}.`;
    },
  },
  {
    id: "date-business-days",
    name: "Business days between dates",
    cat: "Date & Time",
    desc: "Count weekdays (Monday to Friday) between two dates. Holidays are not included.",
    kw: "business days working days weekdays between dates calculator",
    hint: "Start date, end date — e.g. 2026-01-01, 2026-01-31",
    run: (i) => {
      const [a0, b0] = twoDates(i);
      let a = a0;
      let b = b0;
      if (dayDiff(a, b) < 0) {
        [a, b] = [b, a];
      }
      let count = 0;
      let cur = new Date(a.getFullYear(), a.getMonth(), a.getDate());
      const total = dayDiff(a, b);
      for (let k = 0; k < total; k++) {
        cur = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + 1);
        const wd = cur.getDay();
        if (wd !== 0 && wd !== 6) count++;
      }
      return [
        `From: ${longDate(a)}`,
        `To: ${longDate(b)}`,
        `Calendar days: ${total.toLocaleString()}`,
        `Business days: ${count.toLocaleString()}`,
        "Public holidays are not included.",
      ].join("\n");
    },
  },
  {
    id: "date-seconds-to-hms",
    name: "Seconds to days, hours, minutes",
    cat: "Date & Time",
    desc: "Turn a number of seconds into days, hours, minutes and seconds.",
    kw: "seconds to hours minutes time converter duration",
    hint: "e.g. 93784",
    run: (i) => {
      let s = Math.round(num(i, "a number of seconds"));
      const neg = s < 0;
      s = Math.abs(s);
      const d = Math.floor(s / 86400);
      const h = Math.floor((s % 86400) / 3600);
      const m = Math.floor((s % 3600) / 60);
      const sec = s % 60;
      const p: string[] = [];
      if (d) p.push(`${d} day${d === 1 ? "" : "s"}`);
      if (h) p.push(`${h} hour${h === 1 ? "" : "s"}`);
      if (m) p.push(`${m} minute${m === 1 ? "" : "s"}`);
      p.push(`${sec} second${sec === 1 ? "" : "s"}`);
      const clock = `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
      return `${neg ? "−" : ""}${p.join(", ")}\n${neg ? "−" : ""}${clock}`;
    },
  },
  {
    id: "date-hms-to-seconds",
    name: "Hours, minutes, seconds to seconds",
    cat: "Date & Time",
    desc: "Turn a time like 1:30:00 or 2h 15m into total seconds.",
    kw: "hours minutes seconds to total seconds time converter duration",
    hint: "e.g. 1:30:00 or 2h 15m 30s",
    run: (i) => {
      const t = i.trim().toLowerCase();
      if (!t) throw new Error("Enter a time, like 1:30:00 or 2h 15m.");
      let total = 0;
      if (t.includes(":")) {
        const p = t.split(":").map((x) => x.trim());
        if (p.length < 2 || p.length > 3 || p.some((x) => !/^\d+(\.\d+)?$/.test(x))) {
          throw new Error("Use a format like h:mm:ss or mm:ss.");
        }
        const vals = p.map(Number);
        if (p.length === 3) total = vals[0] * 3600 + vals[1] * 60 + vals[2];
        else total = vals[0] * 60 + vals[1];
      } else {
        if (!/\d/.test(t)) throw new Error("Enter a time, like 1:30:00 or 2h 15m.");
        let matched = false;
        const re = /(\d+(?:\.\d+)?)\s*(d|days?|h|hrs?|hours?|m|mins?|minutes?|s|secs?|seconds?)/g;
        let m: RegExpExecArray | null;
        while ((m = re.exec(t))) {
          matched = true;
          const v = Number(m[1]);
          const u = m[2][0];
          total += v * (u === "d" ? 86400 : u === "h" ? 3600 : u === "m" ? 60 : 1);
        }
        if (!matched) throw new Error("Use a format like 1:30:00 or 2h 15m 30s.");
      }
      return `${fmt(total)} seconds`;
    },
  },
];

// keep unused import warning away
void parts;
