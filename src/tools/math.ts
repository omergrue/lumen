import type { Tool } from "./types";
import { fmt, listNums, num, tuple } from "./util";

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) {
    [x, y] = [y, x % y];
  }
  return x;
}

function isPrime(n: number): boolean {
  if (!Number.isInteger(n) || n < 2) return false;
  if (n < 4) return true;
  if (n % 2 === 0 || n % 3 === 0) return false;
  for (let k = 5; k * k <= n; k += 6) {
    if (n % k === 0 || n % (k + 2) === 0) return false;
  }
  return true;
}

function primeFactors(n: number): number[] {
  const out: number[] = [];
  let v = n;
  while (v % 2 === 0) {
    out.push(2);
    v /= 2;
  }
  for (let k = 3; k * k <= v; k += 2) {
    while (v % k === 0) {
      out.push(k);
      v /= k;
    }
  }
  if (v > 1) out.push(v);
  return out;
}

function bigFactorial(n: number): string {
  if (!Number.isInteger(n) || n < 0) throw new Error("Enter a whole number from 0 to 10000.");
  if (n > 10000) throw new Error("Keep the number at 10000 or less.");
  let r = 1n;
  for (let k = 2n; k <= BigInt(n); k++) r *= k;
  return r.toString();
}

function bigFib(n: number): string {
  if (!Number.isInteger(n) || n < 0) throw new Error("Enter a whole number from 0 to 100000.");
  if (n > 100000) throw new Error("Keep the number at 100000 or less.");
  if (n === 0) return "0";
  let a = 0n;
  let b = 1n;
  for (let k = 2; k <= n; k++) [a, b] = [b, a + b];
  return b.toString();
}

function intList(input: string): number[] {
  return listNums(input, "a list of numbers");
}

function pct(x: number): string {
  return `${fmt(x, 8)}%`;
}

export const mathTools: Tool[] = [
  {
    id: "math-percent-of",
    name: "Percentage calculator",
    cat: "Math",
    desc: "Find a percent of a number. Example: 20, 150 gives 30.",
    kw: "percentage calculator percent of number what is",
    hint: "percent, number — e.g. 20, 150",
    run: (i) => {
      const [p, n] = tuple(i, ["percent", "number"]);
      return `${fmt(p)}% of ${fmt(n)} = ${fmt((p / 100) * n, 10)}`;
    },
  },
  {
    id: "math-percent-change",
    name: "Percentage change",
    cat: "Math",
    desc: "Find the percent change from one number to another.",
    kw: "percentage change increase decrease calculator difference percent",
    hint: "from, to — e.g. 50, 75",
    run: (i) => {
      const [a, b] = tuple(i, ["starting number", "ending number"]);
      if (a === 0) throw new Error("The starting number cannot be 0.");
      const ch = ((b - a) / Math.abs(a)) * 100;
      return `From ${fmt(a)} to ${fmt(b)} is a ${ch >= 0 ? "increase" : "decrease"} of ${fmt(Math.abs(ch), 8)}%`;
    },
  },
  {
    id: "math-percent-increase",
    name: "Increase by a percent",
    cat: "Math",
    desc: "Add a percentage to a number.",
    kw: "increase by percent add percentage markup calculator",
    hint: "number, percent — e.g. 80, 25",
    run: (i) => {
      const [v, p] = tuple(i, ["number", "percent"]);
      const added = (v * p) / 100;
      return `${fmt(v)} + ${fmt(p)}% = ${fmt(v + added, 10)}\nIncrease: ${fmt(added, 10)}`;
    },
  },
  {
    id: "math-percent-decrease",
    name: "Decrease by a percent",
    cat: "Math",
    desc: "Take a percentage off a number.",
    kw: "decrease by percent subtract percentage discount calculator",
    hint: "number, percent — e.g. 80, 25",
    run: (i) => {
      const [v, p] = tuple(i, ["number", "percent"]);
      const cut = (v * p) / 100;
      return `${fmt(v)} − ${fmt(p)}% = ${fmt(v - cut, 10)}\nDecrease: ${fmt(cut, 10)}`;
    },
  },
  {
    id: "math-average",
    name: "Average (mean)",
    cat: "Math",
    desc: "Find the average of a list of numbers.",
    kw: "average mean calculator list numbers",
    hint: "Numbers separated by spaces or commas",
    run: (i) => {
      const a = intList(i);
      return `Average: ${fmt(a.reduce((s, x) => s + x, 0) / a.length, 10)}\nCount: ${a.length}\nSum: ${fmt(a.reduce((s, x) => s + x, 0), 12)}`;
    },
  },
  {
    id: "math-median",
    name: "Median",
    cat: "Math",
    desc: "Find the middle value of a list of numbers.",
    kw: "median calculator middle value list numbers",
    hint: "Numbers separated by spaces or commas",
    run: (i) => {
      const a = intList(i).slice().sort((x, y) => x - y);
      const mid = Math.floor(a.length / 2);
      const m = a.length % 2 ? a[mid] : (a[mid - 1] + a[mid]) / 2;
      return `Median: ${fmt(m, 10)}\nSorted: ${a.map((x) => fmt(x)).join(", ")}`;
    },
  },
  {
    id: "math-mode",
    name: "Mode",
    cat: "Math",
    desc: "Find the value that appears most often.",
    kw: "mode calculator most frequent value list numbers",
    hint: "Numbers separated by spaces or commas",
    run: (i) => {
      const a = intList(i);
      const counts = new Map<number, number>();
      for (const x of a) counts.set(x, (counts.get(x) ?? 0) + 1);
      const max = Math.max(...counts.values());
      if (max <= 1) return "No value repeats in this list.";
      const modes = [...counts.entries()].filter(([, c]) => c === max).map(([v]) => v);
      return `Mode: ${modes.map((x) => fmt(x)).join(", ")} (appears ${max} times)`;
    },
  },
  {
    id: "math-sum",
    name: "Sum of numbers",
    cat: "Math",
    desc: "Add up a list of numbers.",
    kw: "sum add total calculator list numbers",
    hint: "Numbers separated by spaces or commas",
    run: (i) => {
      const a = intList(i);
      return `Sum: ${fmt(a.reduce((s, x) => s + x, 0), 12)}\nCount: ${a.length}`;
    },
  },
  {
    id: "math-standard-deviation",
    name: "Standard deviation",
    cat: "Math",
    desc: "Sample standard deviation of a list of numbers.",
    kw: "standard deviation statistics calculator sample",
    hint: "Numbers separated by spaces or commas",
    run: (i) => {
      const a = intList(i);
      if (a.length < 2) throw new Error("Enter at least two numbers.");
      const mean = a.reduce((s, x) => s + x, 0) / a.length;
      const v = a.reduce((s, x) => s + (x - mean) ** 2, 0) / (a.length - 1);
      return `Standard deviation (sample): ${fmt(Math.sqrt(v), 10)}\nMean: ${fmt(mean, 10)}\nCount: ${a.length}`;
    },
  },
  {
    id: "math-variance",
    name: "Variance",
    cat: "Math",
    desc: "Sample variance of a list of numbers.",
    kw: "variance statistics calculator sample",
    hint: "Numbers separated by spaces or commas",
    run: (i) => {
      const a = intList(i);
      if (a.length < 2) throw new Error("Enter at least two numbers.");
      const mean = a.reduce((s, x) => s + x, 0) / a.length;
      const v = a.reduce((s, x) => s + (x - mean) ** 2, 0) / (a.length - 1);
      return `Variance (sample): ${fmt(v, 10)}\nMean: ${fmt(mean, 10)}`;
    },
  },
  {
    id: "math-gcd",
    name: "GCD (greatest common divisor)",
    cat: "Math",
    desc: "Find the largest number that divides both numbers.",
    kw: "gcd greatest common divisor factor hcf calculator",
    hint: "two whole numbers — e.g. 24, 36",
    run: (i) => {
      const [a, b] = tuple(i, ["first number", "second number"]);
      if (!Number.isInteger(a) || !Number.isInteger(b)) throw new Error("Enter whole numbers.");
      const g = gcd(a, b);
      if (g === 0) throw new Error("Both numbers cannot be 0.");
      return `GCD(${a}, ${b}) = ${g}`;
    },
  },
  {
    id: "math-lcm",
    name: "LCM (least common multiple)",
    cat: "Math",
    desc: "Find the smallest number both numbers divide into.",
    kw: "lcm least common multiple calculator",
    hint: "two whole numbers — e.g. 4, 6",
    run: (i) => {
      const [a, b] = tuple(i, ["first number", "second number"]);
      if (!Number.isInteger(a) || !Number.isInteger(b)) throw new Error("Enter whole numbers.");
      if (a === 0 || b === 0) return "LCM is 0.";
      const r = Math.abs((a / gcd(a, b)) * b);
      if (!Number.isSafeInteger(r)) throw new Error("The result is too large to show exactly.");
      return `LCM(${a}, ${b}) = ${r}`;
    },
  },
  {
    id: "math-factorial",
    name: "Factorial",
    cat: "Math",
    desc: "Calculate n! for a whole number.",
    kw: "factorial n! calculator math",
    hint: "e.g. 10",
    run: (i) => `${Math.trunc(num(i, "a whole number"))}! = ${bigFactorial(Math.trunc(num(i)))}`,
  },
  {
    id: "math-fibonacci",
    name: "Fibonacci number",
    cat: "Math",
    desc: "Find the n-th Fibonacci number. F(0)=0, F(1)=1.",
    kw: "fibonacci sequence number calculator golden ratio",
    hint: "Position, e.g. 20",
    run: (i) => `F(${Math.trunc(num(i, "a whole number"))}) = ${bigFib(Math.trunc(num(i)))}`,
  },
  {
    id: "math-prime-check",
    name: "Prime number check",
    cat: "Math",
    desc: "Check if a number is prime.",
    kw: "prime number check is prime test calculator",
    hint: "e.g. 97",
    run: (i) => {
      const n = num(i, "a whole number");
      if (!Number.isInteger(n) || n < 0) throw new Error("Enter a whole number.");
      if (n > 1e13) throw new Error("Keep the number at 10,000,000,000,000 or less.");
      return isPrime(n) ? `${n} is a prime number.` : `${n} is not a prime number.`;
    },
  },
  {
    id: "math-prime-factors",
    name: "Prime factorization",
    cat: "Math",
    desc: "Break a number into its prime factors.",
    kw: "prime factors factorization calculator decompose number",
    hint: "e.g. 360",
    run: (i) => {
      const n = num(i, "a whole number");
      if (!Number.isInteger(n) || n < 2) throw new Error("Enter a whole number of 2 or more.");
      if (n > 1e13) throw new Error("Keep the number at 10,000,000,000,000 or less.");
      const f = primeFactors(n);
      const counts = new Map<number, number>();
      for (const p of f) counts.set(p, (counts.get(p) ?? 0) + 1);
      const pretty = [...counts.entries()].map(([p, c]) => (c === 1 ? `${p}` : `${p}^${c}`)).join(" × ");
      return `${n} = ${pretty}`;
    },
  },
  {
    id: "math-square-root",
    name: "Square root",
    cat: "Math",
    desc: "Find the square root of a number.",
    kw: "square root sqrt calculator math",
    hint: "e.g. 144",
    run: (i) => {
      const n = num(i);
      if (n < 0) throw new Error("Square root needs a number of 0 or more.");
      return `√${fmt(n)} = ${fmt(Math.sqrt(n), 10)}`;
    },
  },
  {
    id: "math-power",
    name: "Power (exponent)",
    cat: "Math",
    desc: "Raise a number to a power.",
    kw: "power exponent raised to calculator math",
    hint: "base, exponent — e.g. 2, 10",
    run: (i) => {
      const [a, b] = tuple(i, ["base", "exponent"]);
      const r = Math.pow(a, b);
      if (!Number.isFinite(r)) throw new Error("That result is too large to show.");
      return `${fmt(a)}^${fmt(b)} = ${fmt(r, 12)}`;
    },
  },
  {
    id: "math-log10",
    name: "Logarithm (base 10)",
    cat: "Math",
    desc: "Find the base-10 logarithm of a number.",
    kw: "log logarithm log10 calculator math",
    hint: "e.g. 1000",
    run: (i) => {
      const n = num(i);
      if (n <= 0) throw new Error("Enter a number above 0.");
      return `log10(${fmt(n)}) = ${fmt(Math.log10(n), 10)}`;
    },
  },
  {
    id: "math-ln",
    name: "Natural logarithm (ln)",
    cat: "Math",
    desc: "Find the natural logarithm of a number.",
    kw: "ln natural log logarithm e calculator math",
    hint: "e.g. 10",
    run: (i) => {
      const n = num(i);
      if (n <= 0) throw new Error("Enter a number above 0.");
      return `ln(${fmt(n)}) = ${fmt(Math.log(n), 10)}`;
    },
  },
  {
    id: "math-sin",
    name: "Sine (degrees)",
    cat: "Math",
    desc: "Find the sine of an angle in degrees.",
    kw: "sine sin trigonometry degrees calculator",
    hint: "Angle in degrees, e.g. 30",
    run: (i) => `sin(${fmt(num(i))}°) = ${fmt(Math.sin((num(i) * Math.PI) / 180), 10)}`,
  },
  {
    id: "math-cos",
    name: "Cosine (degrees)",
    cat: "Math",
    desc: "Find the cosine of an angle in degrees.",
    kw: "cosine cos trigonometry degrees calculator",
    hint: "Angle in degrees, e.g. 60",
    run: (i) => `cos(${fmt(num(i))}°) = ${fmt(Math.cos((num(i) * Math.PI) / 180), 10)}`,
  },
  {
    id: "math-tan",
    name: "Tangent (degrees)",
    cat: "Math",
    desc: "Find the tangent of an angle in degrees.",
    kw: "tangent tan trigonometry degrees calculator",
    hint: "Angle in degrees, e.g. 45",
    run: (i) => {
      const a = num(i);
      const mod = ((a % 180) + 180) % 180;
      if (Math.abs(mod - 90) < 1e-9) return `tan(${fmt(a)}°) is undefined.`;
      return `tan(${fmt(a)}°) = ${fmt(Math.tan((a * Math.PI) / 180), 10)}`;
    },
  },
  {
    id: "math-quadratic",
    name: "Quadratic equation solver",
    cat: "Math",
    desc: "Solve ax² + bx + c = 0.",
    kw: "quadratic equation solver roots discriminant algebra",
    hint: "a, b, c — e.g. 1, -3, 2",
    run: (i) => {
      const [a, b, c] = tuple(i, ["a", "b", "c"]);
      if (a === 0) throw new Error("a cannot be 0 (that is a linear equation).");
      const d = b * b - 4 * a * c;
      if (d > 0) {
        const r = Math.sqrt(d);
        return `Two real roots:\nx₁ = ${fmt((-b + r) / (2 * a), 10)}\nx₂ = ${fmt((-b - r) / (2 * a), 10)}\nDiscriminant: ${fmt(d)}`;
      }
      if (d === 0) return `One repeated root:\nx = ${fmt(-b / (2 * a), 10)}`;
      const re = -b / (2 * a);
      const im = Math.sqrt(-d) / (2 * a);
      return `Two complex roots:\nx₁ = ${fmt(re, 8)} + ${fmt(Math.abs(im), 8)}i\nx₂ = ${fmt(re, 8)} − ${fmt(Math.abs(im), 8)}i\nDiscriminant: ${fmt(d)}`;
    },
  },
  {
    id: "math-random-between",
    name: "Random number generator",
    cat: "Math",
    desc: "Pick a random whole number between two numbers.",
    kw: "random number generator between range pick",
    hint: "min, max — e.g. 1, 100",
    run: (i) => {
      const [a, b] = tuple(i, ["minimum", "maximum"]);
      const lo = Math.ceil(Math.min(a, b));
      const hi = Math.floor(Math.max(a, b));
      if (lo > hi) throw new Error("There is no whole number between those values.");
      const n = lo + Math.floor(Math.random() * (hi - lo + 1));
      return `${n}`;
    },
  },
  {
    id: "math-simplify-ratio",
    name: "Simplify a ratio",
    cat: "Math",
    desc: "Reduce a ratio like 12:18 to 2:3.",
    kw: "ratio simplify reduce calculator proportion",
    hint: "a:b or a, b — e.g. 12:18",
    run: (i) => {
      const t = i.trim().replace(":", ",");
      const [a, b] = tuple(t, ["first number", "second number"]);
      if (!Number.isInteger(a) || !Number.isInteger(b)) throw new Error("Enter whole numbers.");
      if (a === 0 && b === 0) throw new Error("Both numbers cannot be 0.");
      const g = gcd(a, b) || 1;
      return `${a}:${b} simplifies to ${a / g}:${b / g}`;
    },
  },
  {
    id: "math-triangle-area",
    name: "Triangle area",
    cat: "Math",
    desc: "Area of a triangle from base and height.",
    kw: "triangle area calculator base height geometry",
    hint: "base, height — e.g. 10, 6",
    run: (i) => {
      const [b, h] = tuple(i, ["base", "height"]);
      return `Area = ${fmt((b * h) / 2, 10)} square units`;
    },
  },
  {
    id: "math-circle-area",
    name: "Circle area and circumference",
    cat: "Math",
    desc: "Find the area and circumference of a circle from its radius.",
    kw: "circle area circumference radius calculator geometry",
    hint: "Radius, e.g. 5",
    run: (i) => {
      const r = num(i, "a radius");
      if (r < 0) throw new Error("The radius cannot be negative.");
      return `Area = ${fmt(Math.PI * r * r, 10)}\nCircumference = ${fmt(2 * Math.PI * r, 10)}`;
    },
  },
  {
    id: "math-rectangle-area",
    name: "Rectangle area and perimeter",
    cat: "Math",
    desc: "Find the area, perimeter and diagonal of a rectangle.",
    kw: "rectangle area perimeter diagonal calculator geometry",
    hint: "width, height — e.g. 8, 5",
    run: (i) => {
      const [w, h] = tuple(i, ["width", "height"]);
      if (w < 0 || h < 0) throw new Error("Sizes cannot be negative.");
      return `Area = ${fmt(w * h, 10)}\nPerimeter = ${fmt(2 * (w + h), 10)}\nDiagonal = ${fmt(Math.hypot(w, h), 10)}`;
    },
  },
  {
    id: "math-sphere-volume",
    name: "Sphere volume and area",
    cat: "Math",
    desc: "Find the volume and surface area of a sphere from its radius.",
    kw: "sphere volume surface area radius calculator geometry",
    hint: "Radius, e.g. 3",
    run: (i) => {
      const r = num(i, "a radius");
      if (r < 0) throw new Error("The radius cannot be negative.");
      return `Volume = ${fmt((4 / 3) * Math.PI * r ** 3, 10)}\nSurface area = ${fmt(4 * Math.PI * r * r, 10)}`;
    },
  },
];

void pct;
