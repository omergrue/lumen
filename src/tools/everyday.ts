import type { Tool } from "./types";
import { dayDiff, fmt, isoDate, longDate, money, num, parseDate, parts, today, tuple } from "./util";

function randInt(n: number): number {
  return Math.floor(Math.random() * n);
}

function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const ONES = [
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen",
];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const SCALES = ["", "thousand", "million", "billion"];

function chunkWords(n: number): string {
  const out: string[] = [];
  const h = Math.floor(n / 100);
  const r = n % 100;
  if (h) out.push(`${ONES[h]} hundred`);
  if (r >= 20) {
    const t = TENS[Math.floor(r / 10)];
    const o = r % 10;
    out.push(o ? `${t}-${ONES[o]}` : t);
  } else if (r > 0) out.push(ONES[r]);
  return out.join(" ");
}

function integerWords(n: number): string {
  if (n === 0) return "zero";
  const groups: number[] = [];
  let v = n;
  while (v > 0) {
    groups.push(v % 1000);
    v = Math.floor(v / 1000);
  }
  const partsOut: string[] = [];
  for (let k = groups.length - 1; k >= 0; k--) {
    if (groups[k] === 0) continue;
    partsOut.push(`${chunkWords(groups[k])}${SCALES[k] ? " " + SCALES[k] : ""}`);
  }
  return partsOut.join(", ");
}

function numberToWords(input: string): string {
  const n = num(input, "a number");
  if (Math.abs(n) > 999_999_999_999) throw new Error("Keep the number under one trillion.");
  const neg = n < 0;
  const abs = Math.abs(n);
  const intPart = Math.floor(abs);
  const frac = Math.round((abs - intPart) * 1e6) / 1e6;
  let words = integerWords(intPart);
  if (frac > 0) {
    const digits = frac.toFixed(6).replace(/0+$/, "").slice(2);
    words += " point " + digits.split("").map((d) => ONES[Number(d)]).join(" ");
  }
  return neg ? `minus ${words}` : words;
}

// [month, day the new sign starts, new sign]
const ZODIAC: [number, number, string][] = [
  [1, 20, "Aquarius"], [2, 19, "Pisces"], [3, 21, "Aries"], [4, 20, "Taurus"],
  [5, 21, "Gemini"], [6, 21, "Cancer"], [7, 23, "Leo"], [8, 23, "Virgo"],
  [9, 23, "Libra"], [10, 23, "Scorpio"], [11, 22, "Sagittarius"], [12, 22, "Capricorn"],
];
const ZODIAC_END: Record<string, string> = {
  Capricorn: "January 19", Aquarius: "February 18", Pisces: "March 20", Aries: "April 19",
  Taurus: "May 20", Gemini: "June 20", Cancer: "July 22", Leo: "August 22",
  Virgo: "September 22", Libra: "October 22", Scorpio: "November 21", Sagittarius: "December 21",
};

function zodiacOf(d: Date): string {
  const m = d.getMonth() + 1;
  const day = d.getDate();
  if (m === 1) return day < 20 ? "Capricorn" : "Aquarius";
  if (m === 12) return day < 22 ? "Sagittarius" : "Capricorn";
  const entry = ZODIAC[m - 1];
  return day < entry[1] ? ZODIAC[m - 2][2] : entry[2];
}

export const everydayTools: Tool[] = [
  {
    id: "everyday-dice",
    name: "Dice roller",
    cat: "Everyday",
    desc: "Roll dice. Enter something like 2d6 or 1d20 (default 1d6).",
    kw: "dice roller roll d6 d20 random rpg",
    hint: "e.g. 2d6 (leave empty for 1d6)",
    run: (i) => {
      let count = 1;
      let sides = 6;
      const t = i.trim().toLowerCase();
      if (t) {
        const m = t.match(/^(\d*)\s*d\s*(\d+)$/);
        if (m) {
          count = m[1] ? Number(m[1]) : 1;
          sides = Number(m[2]);
        } else if (/^\d+$/.test(t)) {
          sides = Number(t);
        } else {
          throw new Error("Use a format like 2d6 or 1d20.");
        }
      }
      if (count < 1 || count > 100) throw new Error("Roll between 1 and 100 dice.");
      if (sides < 2 || sides > 1000) throw new Error("Dice need 2 to 1000 sides.");
      const rolls = Array.from({ length: count }, () => 1 + randInt(sides));
      const total = rolls.reduce((s, x) => s + x, 0);
      return count === 1
        ? `🎲 ${rolls[0]}`
        : `Rolls: ${rolls.join(", ")}\nTotal: ${total}`;
    },
  },
  {
    id: "everyday-coin-flip",
    name: "Coin flip",
    cat: "Everyday",
    desc: "Flip a coin. Enter how many flips (default 1).",
    kw: "coin flip heads tails toss random decision",
    hint: "Number of flips (leave empty for 1)",
    run: (i) => {
      const n = i.trim() ? Math.floor(num(i, "a number of flips")) : 1;
      if (n < 1 || n > 10000) throw new Error("Choose 1 to 10000 flips.");
      if (n === 1) return Math.random() < 0.5 ? "Heads" : "Tails";
      let heads = 0;
      for (let k = 0; k < n; k++) if (Math.random() < 0.5) heads++;
      return `Heads: ${heads}\nTails: ${n - heads}\nFlips: ${n}`;
    },
  },
  {
    id: "everyday-random-pick",
    name: "Pick a random item",
    cat: "Everyday",
    desc: "Choose one line at random from your list.",
    kw: "random picker pick choose from list winner name",
    hint: "One item per line",
    run: (i) => {
      const items = i.split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
      if (items.length === 0) throw new Error("Enter at least one item — one per line.");
      return `${items[randInt(items.length)]}\n\n(chosen from ${items.length} items)`;
    },
  },
  {
    id: "everyday-team-split",
    name: "Split into two teams",
    cat: "Everyday",
    desc: "Shuffle your list and split it into two teams.",
    kw: "team splitter random teams shuffle divide group",
    hint: "One name per line",
    run: (i) => {
      const items = i.split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
      if (items.length < 2) throw new Error("Enter at least two names — one per line.");
      const mixed = shuffle(items);
      const half = Math.ceil(mixed.length / 2);
      const a = mixed.slice(0, half);
      const b = mixed.slice(half);
      return `Team A:\n${a.map((x) => `  ${x}`).join("\n")}\n\nTeam B:\n${b.map((x) => `  ${x}`).join("\n")}`;
    },
  },
  {
    id: "everyday-fuel-cost",
    name: "Fuel cost calculator",
    cat: "Everyday",
    desc: "Cost of a trip from distance, fuel use and fuel price.",
    kw: "fuel cost calculator gas trip liters petrol mileage",
    hint: "distance km, L per 100 km, price per liter — e.g. 300, 6.5, 1.75",
    run: (i) => {
      const [km, per100, price] = tuple(i, ["distance in km", "fuel use in L/100 km", "price per liter"]);
      if (km < 0 || per100 <= 0 || price < 0) throw new Error("Check the distance, fuel use and price.");
      const liters = (km * per100) / 100;
      const cost = liters * price;
      return [
        `Fuel needed: ${fmt(liters, 5)} liters`,
        `Trip cost: ${money(cost)}`,
        `Cost per km: ${money(km > 0 ? cost / km : 0)}`,
        `Cost for 100 km: ${money(per100 * price)}`,
      ].join("\n");
    },
  },
  {
    id: "everyday-tiles",
    name: "Tile calculator",
    cat: "Everyday",
    desc: "How many tiles a room needs. Site shows the floor area and tile count with 10% extra.",
    kw: "tile calculator floor room tiles needed area",
    hint: "room width m, room length m, tile size cm — e.g. 3, 4, 60",
    run: (i) => {
      const [w, l, t] = tuple(i, ["room width in m", "room length in m", "tile size in cm"]);
      if (w <= 0 || l <= 0 || t <= 0) throw new Error("All values must be above 0.");
      const area = w * l;
      const tileArea = (t / 100) ** 2;
      const tiles = area / tileArea;
      const extra = Math.ceil(tiles * 1.1);
      return [
        `Floor area: ${fmt(area, 6)} m²`,
        `Tile size: ${fmt(t)} cm → ${fmt(tileArea, 5)} m² each`,
        `Tiles needed: ${Math.ceil(tiles)}`,
        `Buy with 10% extra for cuts: ${extra} tiles`,
      ].join("\n");
    },
  },
  {
    id: "everyday-paint",
    name: "Paint calculator",
    cat: "Everyday",
    desc: "Liters of paint for a wall. About 10 m² per liter per coat.",
    kw: "paint calculator wall liters coverage painting room",
    hint: "wall length m, wall height m, coats — e.g. 5, 2.5, 2",
    run: (i) => {
      const [l, h, coats] = tuple(i, ["wall length in m", "wall height in m", "number of coats"]);
      if (l <= 0 || h <= 0 || coats <= 0) throw new Error("All values must be above 0.");
      const area = l * h;
      const liters = (area * coats) / 10;
      return [
        `Wall area: ${fmt(area, 6)} m²`,
        `Coats: ${fmt(coats)}`,
        `Paint needed: ${fmt(liters, 5)} liters`,
        "Coverage used: 10 m² per liter per coat. Check the label on your paint can.",
      ].join("\n");
    },
  },
  {
    id: "everyday-number-to-words",
    name: "Number to words",
    cat: "Everyday",
    desc: "Write a number out in English words.",
    kw: "number to words converter spelling write out check amount",
    hint: "e.g. 1250.50",
    run: (i) => numberToWords(i),
  },
  {
    id: "everyday-zodiac",
    name: "Zodiac sign",
    cat: "Everyday",
    desc: "Find the star sign for a birth date.",
    kw: "zodiac sign star sign horoscope birthday astrology",
    hint: "Birth date, e.g. 1998-05-14",
    run: (i) => {
      const d = parseDate(i);
      const sign = zodiacOf(d);
      return `${longDate(d)}\nZodiac sign: ${sign}\nThis sign runs until about ${ZODIAC_END[sign]}.`;
    },
  },
  {
    id: "everyday-chinese-zodiac",
    name: "Chinese zodiac animal",
    cat: "Everyday",
    desc: "Find the Chinese zodiac animal and element for a year.",
    kw: "chinese zodiac animal year element horoscope",
    hint: "Year or date, e.g. 1995 or 1995-08-20",
    run: (i) => {
      const t = i.trim();
      let year: number;
      if (/^\d{4}$/.test(t)) year = Number(t);
      else year = parseDate(t).getFullYear();
      if (year < 1900 || year > 2100) throw new Error("Enter a year from 1900 to 2100.");
      const animals = ["Rat", "Ox", "Tiger", "Rabbit", "Dragon", "Snake", "Horse", "Goat", "Monkey", "Rooster", "Dog", "Pig"];
      const elements = ["Wood", "Fire", "Earth", "Metal", "Water"];
      const idx = ((year - 4) % 12 + 12) % 12;
      const stem = ((year - 4) % 10 + 10) % 10;
      const element = elements[Math.floor(stem / 2)];
      const yinYang = stem % 2 === 0 ? "Yang" : "Yin";
      return `${year}: ${element} ${animals[idx]}\nElement: ${element} (${yinYang})\nChinese zodiac: ${animals[idx]}`;
    },
  },
  {
    id: "everyday-days-alive",
    name: "Days alive calculator",
    cat: "Everyday",
    desc: "How many days you have lived, and days to your next birthday.",
    kw: "days alive calculator birthday life days old",
    hint: "Birth date, e.g. 1998-05-14",
    run: (i) => {
      const b = parseDate(i);
      const now = today();
      const n = dayDiff(b, now);
      if (n < 0) throw new Error("That date is in the future.");
      let next = new Date(now.getFullYear(), b.getMonth(), b.getDate());
      if (dayDiff(now, next) < 0) next = new Date(now.getFullYear() + 1, b.getMonth(), b.getDate());
      const until = dayDiff(now, next);
      return [
        `Days alive: ${n.toLocaleString()}`,
        `Weeks: ${Math.floor(n / 7).toLocaleString()}`,
        `Hours: ${(n * 24).toLocaleString()}`,
        `Minutes: ${(n * 1440).toLocaleString()}`,
        until === 0 ? "Today is your birthday! 🎂" : `Next birthday in ${until} days (${isoDate(next)})`,
      ].join("\n");
    },
  },
  {
    id: "everyday-sleep",
    name: "Sleep calculator",
    cat: "Everyday",
    desc: "Bedtimes for a wake-up time, based on 90-minute sleep cycles.",
    kw: "sleep calculator bedtime wake up time cycles",
    hint: "Wake-up time, e.g. 07:00",
    run: (i) => {
      const m = i.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i);
      if (!m) throw new Error("Enter a wake-up time like 07:00 or 7:30 am.");
      let h = Number(m[1]);
      const min = Number(m[2] ?? 0);
      if (min > 59 || h > 23) throw new Error("Enter a time like 07:00.");
      const ap = m[3]?.toLowerCase();
      if (ap === "pm" && h < 12) h += 12;
      if (ap === "am" && h === 12) h = 0;
      const wake = h * 60 + min;
      const fmtT = (total: number) => {
        const t = ((total % 1440) + 1440) % 1440;
        const hh = Math.floor(t / 60);
        const mm = t % 60;
        const suffix = hh < 12 ? "AM" : "PM";
        const h12 = hh % 12 === 0 ? 12 : hh % 12;
        return `${h12}:${String(mm).padStart(2, "0")} ${suffix}`;
      };
      const out = ["Bedtimes (15 minutes to fall asleep included):"];
      for (const cycles of [6, 5, 4]) {
        const bed = wake - (cycles * 90 + 15);
        const m90 = cycles * 90;
        out.push(
          `${cycles} cycles (${Math.floor(m90 / 60)}h${m90 % 60 ? ` ${m90 % 60}m` : ""}): ${fmtT(bed)}${bed < 0 ? " (previous day)" : ""}`
        );
      }
      return out.join("\n");
    },
  },
];

void parts;
