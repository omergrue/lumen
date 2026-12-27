import type { Tool } from "./types";
import { fmt, num } from "./util";

type Unit = { short: string; long: string; f: number };

function linear(group: string, units: Unit[]): Tool[] {
  const out: Tool[] = [];
  for (const a of units) {
    for (const b of units) {
      if (a === b) continue;
      const id = `conv-${group}-${a.short}-to-${b.short}`.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
      out.push({
        id,
        name: `${a.short} to ${b.long}`,
        cat: "Converters",
        desc: `Convert ${a.long} to ${b.long}.`,
        kw: `convert ${a.short} ${b.long} ${a.long} to ${b.short} converter ${group}`,
        hint: `Value in ${a.long}`,
        run: (input) => {
          const x = num(input);
          const r = (x * a.f) / b.f;
          return `${fmt(x)} ${a.short} = ${fmt(r, 8)} ${b.short}`;
        },
      });
    }
  }
  return out;
}

function temperature(): Tool[] {
  const t = (from: string, to: string, fn: (x: number) => number, unit: string, fromCode: string, toCode: string) => ({
    id: `conv-temp-${fromCode}-to-${toCode}`,
    name: `${from} to ${to}`,
    cat: "Converters" as const,
    desc: `Convert degrees ${from === "°C" ? "Celsius" : from === "°F" ? "Fahrenheit" : "Kelvin"} to ${to}.`,
    kw: `temperature ${from} ${to} celsius fahrenheit kelvin converter`,
    hint: `Temperature in ${from}`,
    run: (input: string) => {
      const x = num(input);
      const r = fn(x);
      return `${fmt(x)} ${from} = ${fmt(r, 8)} ${unit}`;
    },
  });
  return [
    t("°C", "°F", (c) => (c * 9) / 5 + 32, "°F", "c", "f"),
    t("°F", "°C", (f) => ((f - 32) * 5) / 9, "°C", "f", "c"),
    t("°C", "K", (c) => c + 273.15, "K", "c", "k"),
    t("K", "°C", (k) => k - 273.15, "°C", "k", "c"),
    t("°F", "K", (f) => ((f - 32) * 5) / 9 + 273.15, "K", "f", "k"),
    t("K", "°F", (k) => ((k - 273.15) * 9) / 5 + 32, "°F", "k", "f"),
  ];
}

export const converterTools: Tool[] = [
  ...linear("length", [
    { short: "mm", long: "millimeters", f: 0.001 },
    { short: "cm", long: "centimeters", f: 0.01 },
    { short: "m", long: "meters", f: 1 },
    { short: "km", long: "kilometers", f: 1000 },
    { short: "in", long: "inches", f: 0.0254 },
    { short: "ft", long: "feet", f: 0.3048 },
    { short: "yd", long: "yards", f: 0.9144 },
    { short: "mi", long: "miles", f: 1609.344 },
  ]),
  ...linear("weight", [
    { short: "g", long: "grams", f: 1 },
    { short: "kg", long: "kilograms", f: 1000 },
    { short: "oz", long: "ounces", f: 28.349523125 },
    { short: "lb", long: "pounds", f: 453.59237 },
    { short: "stone", long: "stone", f: 6350.29318 },
  ]),
  ...temperature(),
  ...linear("area", [
    { short: "sqm", long: "square meters", f: 1 },
    { short: "sqft", long: "square feet", f: 0.09290304 },
    { short: "acre", long: "acres", f: 4046.8564224 },
    { short: "hectare", long: "hectares", f: 10000 },
  ]),
  ...linear("volume", [
    { short: "ml", long: "milliliters", f: 0.001 },
    { short: "l", long: "liters", f: 1 },
    { short: "cups", long: "cups", f: 0.2365882365 },
    { short: "gallons", long: "US gallons", f: 3.785411784 },
  ]),
  ...linear("speed", [
    { short: "km/h", long: "km/h", f: 1 },
    { short: "mph", long: "mph", f: 1.609344 },
    { short: "m/s", long: "meters per second", f: 3.6 },
    { short: "knots", long: "knots", f: 1.852 },
  ]),
  ...linear("time", [
    { short: "seconds", long: "seconds", f: 1 },
    { short: "minutes", long: "minutes", f: 60 },
    { short: "hours", long: "hours", f: 3600 },
    { short: "days", long: "days", f: 86400 },
    { short: "weeks", long: "weeks", f: 604800 },
  ]),
  ...linear("data", [
    { short: "B", long: "bytes", f: 1 },
    { short: "KB", long: "KB", f: 1024 },
    { short: "MB", long: "MB", f: 1024 ** 2 },
    { short: "GB", long: "GB", f: 1024 ** 3 },
    { short: "TB", long: "TB", f: 1024 ** 4 },
  ]),
  ...linear("pressure", [
    { short: "Pa", long: "pascals", f: 1 },
    { short: "kPa", long: "kilopascals", f: 1000 },
    { short: "bar", long: "bar", f: 100000 },
    { short: "psi", long: "psi", f: 6894.757293168 },
  ]),
  ...linear("energy", [
    { short: "J", long: "joules", f: 1 },
    { short: "cal", long: "calories", f: 4.184 },
    { short: "kcal", long: "kilocalories", f: 4184 },
    { short: "kWh", long: "kWh", f: 3600000 },
  ]),
  ...linear("power", [
    { short: "W", long: "watts", f: 1 },
    { short: "kW", long: "kilowatts", f: 1000 },
    { short: "hp", long: "horsepower", f: 745.6998715822702 },
  ]),
  ...linear("angle", [
    { short: "deg", long: "degrees", f: 1 },
    { short: "rad", long: "radians", f: 180 / Math.PI },
  ]),
].map((t) =>
  t.cat === "Converters" && t.id.startsWith("conv-data-")
    ? { ...t, desc: `${t.desc} Uses 1024-based units (1 KB = 1024 bytes).` }
    : t
);
