import type { Tool } from "./types";
import { md5, sha1, sha256 } from "./hash";
import { fmt, need, num, tuple } from "./util";

function base64Encode(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

function base64Decode(s: string): string {
  let t = s.trim().replace(/\s+/g, "");
  if (!t) throw new Error("Enter Base64 text.");
  t = t.replace(/-/g, "+").replace(/_/g, "/");
  while (t.length % 4 !== 0) t += "=";
  try {
    const bin = atob(t);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  } catch {
    throw new Error("That is not valid Base64 text.");
  }
}

function randInt(n: number): number {
  if (n <= 0) return 0;
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const buf = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / n) * n;
    let v = 0;
    do {
      crypto.getRandomValues(buf);
      v = buf[0];
    } while (v >= limit);
    return v % n;
  }
  return Math.floor(Math.random() * n);
}

function uuidV4(): string {
  const b = new Uint8Array(16);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(b);
  } else {
    for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  }
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

function randomPassword(length: number): string {
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const digits = "23456789";
  const symbols = "!@#$%^&*-_=+?";
  const all = lower + upper + digits + symbols;
  const chars = [
    lower[randInt(lower.length)],
    upper[randInt(upper.length)],
    digits[randInt(digits.length)],
    symbols[randInt(symbols.length)],
  ];
  while (chars.length < length) chars.push(all[randInt(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.slice(0, length).join("");
}

function strength(s: string): string {
  const common = [
    "password", "123456", "123456789", "qwerty", "111111", "iloveyou", "admin", "welcome",
    "letmein", "monkey", "abc123", "password1", "000000", "qwerty123", "dragon", "sunshine",
  ];
  const low = s.toLowerCase();
  let score = 0;
  const notes: string[] = [];
  if (s.length >= 8) score++;
  else notes.push("Use at least 8 characters.");
  if (s.length >= 12) score++;
  else if (s.length >= 8) notes.push("12 or more characters is stronger.");
  if (s.length >= 16) score++;
  if (/[a-z]/.test(s)) score++;
  else notes.push("Add small letters.");
  if (/[A-Z]/.test(s)) score++;
  else notes.push("Add capital letters.");
  if (/[0-9]/.test(s)) score++;
  else notes.push("Add numbers.");
  if (/[^A-Za-z0-9]/.test(s)) score++;
  else notes.push("Add symbols.");
  if (/(.)\1{2,}/.test(s)) {
    score -= 2;
    notes.push("Avoid repeated characters like aaa.");
  }
  if (common.some((c) => low === c || low.includes(c))) {
    score -= 3;
    notes.push("This contains a very common password.");
  }
  const label =
    score <= 2 ? "Weak" : score <= 4 ? "Fair" : score <= 6 ? "Good" : "Strong";
  const out = [`Strength: ${label}`, `Length: ${s.length} characters`];
  if (notes.length) out.push("", "How to make it better:", ...notes.map((n) => `- ${n}`));
  else out.push("", "This looks like a strong password.");
  out.push("", "Tip: use a different password for every account.");
  return out.join("\n");
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cur += '"';
          i++;
        } else q = false;
      } else cur += c;
    } else if (c === '"') q = true;
    else if (c === ",") {
      row.push(cur);
      cur = "";
    } else if (c === "\n") {
      row.push(cur);
      rows.push(row);
      row = [];
      cur = "";
    } else if (c !== "\r") cur += c;
  }
  if (cur.length > 0 || row.length > 0) {
    row.push(cur);
    rows.push(row);
  }
  return rows.filter((r) => r.some((x) => x.trim().length > 0));
}

function csvToJson(text: string): string {
  const rows = parseCsv(text);
  if (rows.length < 2) throw new Error("Enter a CSV with a header row and at least one data row.");
  const headers = rows[0].map((h) => h.trim());
  const data = rows.slice(1).map((r) => {
    const o: Record<string, string> = {};
    headers.forEach((h, i) => {
      o[h] = (r[i] ?? "").trim();
    });
    return o;
  });
  return JSON.stringify(data, null, 2);
}

function jsonToCsv(text: string): string {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("That is not valid JSON. Paste an array of objects.");
  }
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error("Paste a JSON array with at least one object, like [{\"name\":\"Ana\",\"age\":30}].");
  }
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  if (data.every((r) => r && typeof r === "object" && !Array.isArray(r))) {
    const rows = data as Record<string, unknown>[];
    const headers: string[] = [];
    for (const r of rows) for (const k of Object.keys(r)) if (!headers.includes(k)) headers.push(k);
    return [headers.map(esc).join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join("\n");
  }
  if (data.every((r) => Array.isArray(r))) {
    return (data as unknown[][]).map((r) => r.map(esc).join(",")).join("\n");
  }
  throw new Error("All items in the array must be objects or all must be arrays.");
}

function bigFrom(input: string, base: 2 | 8 | 10 | 16, label: string): bigint {
  let t = input.trim().replace(/[\s_,]/g, "").replace(/^0x/i, "");
  if (!t) throw new Error(`Enter ${label}.`);
  let neg = false;
  if (t.startsWith("-")) {
    neg = true;
    t = t.slice(1);
  } else if (t.startsWith("+")) t = t.slice(1);
  const re = base === 2 ? /^[01]+$/ : base === 8 ? /^[0-7]+$/ : base === 10 ? /^\d+$/ : /^[0-9a-fA-F]+$/;
  if (!re.test(t)) {
    throw new Error(base === 2 ? "Enter only 0 and 1." : base === 8 ? "Enter only digits 0 to 7." : base === 10 ? "Enter a whole number." : "Enter only hex digits 0-9 and a-f.");
  }
  const prefix = base === 2 ? "0b" : base === 8 ? "0o" : base === 10 ? "" : "0x";
  const v = BigInt(prefix + t);
  return neg ? -v : v;
}

function parseHexColor(s: string): [number, number, number] {
  let t = s.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(t)) t = t.split("").map((c) => c + c).join("");
  if (!/^[0-9a-fA-F]{6}$/.test(t)) throw new Error("Enter a hex color like #ff8800 or #f80.");
  return [parseInt(t.slice(0, 2), 16), parseInt(t.slice(2, 4), 16), parseInt(t.slice(4, 6), 16)];
}

function rgbToHex(r: number, g: number, b: number): string {
  const h = (x: number) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rr = r / 255;
  const gg = g / 255;
  const bb = b / 255;
  const max = Math.max(rr, gg, bb);
  const min = Math.min(rr, gg, bb);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rr) h = (gg - bb) / d + (gg < bb ? 6 : 0);
    else if (max === gg) h = (bb - rr) / d + 2;
    else h = (rr - gg) / d + 4;
    h /= 6;
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hh = (((h % 360) + 360) % 360) / 360;
  const ss = Math.max(0, Math.min(100, s)) / 100;
  const ll = Math.max(0, Math.min(100, l)) / 100;
  if (ss === 0) {
    const v = Math.round(ll * 255);
    return [v, v, v];
  }
  const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
  const p = 2 * ll - q;
  const hue = (t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return [Math.round(hue(hh + 1 / 3) * 255), Math.round(hue(hh) * 255), Math.round(hue(hh - 1 / 3) * 255)];
}

const ROMAN: [number, string][] = [
  [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
  [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];

function toRoman(n: number): string {
  if (!Number.isInteger(n) || n < 1 || n > 3999) throw new Error("Enter a whole number from 1 to 3999.");
  let v = n;
  let out = "";
  for (const [num_, sym] of ROMAN) {
    while (v >= num_) {
      out += sym;
      v -= num_;
    }
  }
  return out;
}

function fromRoman(s: string): number {
  const t = s.trim().toUpperCase().replace(/\s+/g, "");
  if (!t) throw new Error("Enter a Roman numeral, like XIV.");
  const vals: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  if (!/^[IVXLCDM]+$/.test(t)) throw new Error("Use only Roman numeral letters I, V, X, L, C, D, M.");
  let total = 0;
  for (let i = 0; i < t.length; i++) {
    const cur = vals[t[i]];
    const next = vals[t[i + 1]] ?? 0;
    total += cur < next ? -cur : cur;
  }
  if (total < 1 || total > 3999 || toRoman(total) !== t) throw new Error("That is not a standard Roman numeral.");
  return total;
}

function luminance(r: number, g: number, b: number): number {
  const f = (c: number) => {
    const x = c / 255;
    return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

function twoColors(input: string): [string, string] {
  const p = input.trim().split(/[\s,;]+/).filter(Boolean);
  if (p.length < 2) throw new Error("Enter two hex colors, like #000000, #ffffff.");
  return [p[0], p[1]];
}

export const developerTools: Tool[] = [
  {
    id: "dev-base64-encode",
    name: "Base64 encode",
    cat: "Developer",
    desc: "Encode text as Base64. Handles Unicode text.",
    kw: "base64 encode encoder text string",
    hint: "Paste your text",
    run: (i) => base64Encode(need(i)),
  },
  {
    id: "dev-base64-decode",
    name: "Base64 decode",
    cat: "Developer",
    desc: "Decode Base64 back to text.",
    kw: "base64 decode decoder text string",
    hint: "Paste Base64 text",
    run: (i) => base64Decode(need(i)),
  },
  {
    id: "dev-url-encode",
    name: "URL encode",
    cat: "Developer",
    desc: "Percent-encode text for use in a URL.",
    kw: "url encode percent encode query string uri",
    hint: "Paste text or a query value",
    run: (i) => encodeURIComponent(need(i)),
  },
  {
    id: "dev-url-decode",
    name: "URL decode",
    cat: "Developer",
    desc: "Turn %20 and other escapes back into normal text.",
    kw: "url decode percent decode query string uri",
    hint: "Paste URL-encoded text",
    run: (i) => {
      try {
        return decodeURIComponent(need(i));
      } catch {
        throw new Error("That is not valid URL-encoded text.");
      }
    },
  },
  {
    id: "dev-md5",
    name: "MD5 hash",
    cat: "Developer",
    desc: "Make an MD5 hash of your text. For file checks only — not for passwords.",
    kw: "md5 hash checksum digest",
    hint: "Paste your text",
    run: (i) => md5(need(i)),
  },
  {
    id: "dev-sha1",
    name: "SHA-1 hash",
    cat: "Developer",
    desc: "Make a SHA-1 hash of your text.",
    kw: "sha1 sha-1 hash checksum digest",
    hint: "Paste your text",
    run: (i) => sha1(need(i)),
  },
  {
    id: "dev-sha256",
    name: "SHA-256 hash",
    cat: "Developer",
    desc: "Make a SHA-256 hash of your text.",
    kw: "sha256 sha-256 hash checksum digest",
    hint: "Paste your text",
    run: (i) => sha256(need(i)),
  },
  {
    id: "dev-uuid",
    name: "UUID v4 generator",
    cat: "Developer",
    desc: "Make a random UUID (version 4).",
    kw: "uuid guid generator v4 random id",
    hint: "Leave empty and press Run",
    run: () => uuidV4(),
  },
  {
    id: "dev-random-password",
    name: "Password generator",
    cat: "Developer",
    desc: "Make a strong random password. Enter a length (default 16).",
    kw: "password generator random secure strong create",
    hint: "Length, e.g. 20 (leave empty for 16)",
    run: (i) => {
      const n = i.trim() ? Math.floor(num(i, "a password length")) : 16;
      if (n < 4 || n > 128) throw new Error("Choose a length from 4 to 128.");
      return randomPassword(n);
    },
  },
  {
    id: "dev-random-pin",
    name: "PIN generator",
    cat: "Developer",
    desc: "Make a random number PIN. Enter how many digits (default 6).",
    kw: "pin generator random code digits number",
    hint: "Digits, e.g. 6 (leave empty for 6)",
    run: (i) => {
      const n = i.trim() ? Math.floor(num(i, "a PIN length")) : 6;
      if (n < 3 || n > 12) throw new Error("Choose 3 to 12 digits.");
      let s = "";
      for (let k = 0; k < n; k++) s += String(randInt(10));
      return s;
    },
  },
  {
    id: "dev-password-strength",
    name: "Password strength check",
    cat: "Developer",
    desc: "Check how strong a password is. Nothing is sent anywhere.",
    kw: "password strength checker test weak strong secure",
    hint: "Type a password (it stays on your PC)",
    run: (i) => strength(need(i, "a password")),
  },
  {
    id: "dev-json-format",
    name: "JSON formatter",
    cat: "Developer",
    desc: "Pretty-print JSON with 2-space indents.",
    kw: "json format pretty print beautify formatter",
    hint: "Paste JSON",
    run: (i) => {
      try {
        return JSON.stringify(JSON.parse(need(i)), null, 2);
      } catch (e) {
        throw new Error(`Invalid JSON: ${e instanceof Error ? e.message : "check the syntax"}`);
      }
    },
  },
  {
    id: "dev-json-minify",
    name: "JSON minify",
    cat: "Developer",
    desc: "Remove all extra spaces from JSON.",
    kw: "json minify compress compact remove spaces",
    hint: "Paste JSON",
    run: (i) => {
      try {
        return JSON.stringify(JSON.parse(need(i)));
      } catch (e) {
        throw new Error(`Invalid JSON: ${e instanceof Error ? e.message : "check the syntax"}`);
      }
    },
  },
  {
    id: "dev-json-validate",
    name: "JSON validator",
    cat: "Developer",
    desc: "Check if your JSON is valid and show a short summary.",
    kw: "json validate validator check valid syntax",
    hint: "Paste JSON",
    run: (i) => {
      let v: unknown;
      try {
        v = JSON.parse(need(i));
      } catch (e) {
        throw new Error(`Invalid JSON: ${e instanceof Error ? e.message : "check the syntax"}`);
      }
      if (Array.isArray(v)) return `Valid JSON ✓\nType: array\nItems: ${v.length}`;
      if (v && typeof v === "object") {
        const keys = Object.keys(v as Record<string, unknown>);
        return `Valid JSON ✓\nType: object\nKeys: ${keys.length}\n${keys.slice(0, 20).join(", ")}${keys.length > 20 ? " …" : ""}`;
      }
      return `Valid JSON ✓\nType: ${v === null ? "null" : typeof v}`;
    },
  },
  {
    id: "dev-json-escape",
    name: "JSON escape",
    cat: "Developer",
    desc: "Escape text so it can go inside a JSON string.",
    kw: "json escape stringify quotes encode",
    hint: "Paste your text",
    run: (i) => {
      const s = JSON.stringify(need(i));
      return s.slice(1, -1);
    },
  },
  {
    id: "dev-json-unescape",
    name: "JSON unescape",
    cat: "Developer",
    desc: "Turn escaped JSON string text back into normal text.",
    kw: "json unescape decode string quotes",
    hint: "Paste escaped text, like hello\\nworld",
    run: (i) => {
      const s = need(i);
      try {
        return JSON.parse(`"${s.replace(/\r?\n/g, "\\n")}"`);
      } catch {
        throw new Error("That is not valid escaped JSON text.");
      }
    },
  },
  {
    id: "dev-csv-to-json",
    name: "CSV to JSON",
    cat: "Developer",
    desc: "Turn a CSV table into a JSON array. The first row must be the column names.",
    kw: "csv to json convert table data converter",
    hint: "Paste CSV with a header row",
    run: (i) => csvToJson(need(i)),
  },
  {
    id: "dev-json-to-csv",
    name: "JSON to CSV",
    cat: "Developer",
    desc: "Turn a JSON array of objects into a CSV table.",
    kw: "json to csv convert table excel converter",
    hint: "Paste a JSON array of objects",
    run: (i) => jsonToCsv(need(i)),
  },
  {
    id: "dev-binary-to-decimal",
    name: "Binary to decimal",
    cat: "Developer",
    desc: "Convert a binary number to decimal.",
    kw: "binary to decimal bin dec convert number base",
    hint: "e.g. 1010",
    run: (i) => bigFrom(need(i), 2, "a binary number").toString(10),
  },
  {
    id: "dev-decimal-to-binary",
    name: "Decimal to binary",
    cat: "Developer",
    desc: "Convert a whole number to binary.",
    kw: "decimal to binary dec bin convert number base",
    hint: "e.g. 42",
    run: (i) => bigFrom(need(i), 10, "a whole number").toString(2),
  },
  {
    id: "dev-decimal-to-hex",
    name: "Decimal to hex",
    cat: "Developer",
    desc: "Convert a whole number to hexadecimal.",
    kw: "decimal to hex dec hexadecimal convert number base",
    hint: "e.g. 255",
    run: (i) => bigFrom(need(i), 10, "a whole number").toString(16).toUpperCase(),
  },
  {
    id: "dev-hex-to-decimal",
    name: "Hex to decimal",
    cat: "Developer",
    desc: "Convert a hexadecimal number to decimal.",
    kw: "hex to decimal hexadecimal dec convert number base",
    hint: "e.g. FF",
    run: (i) => bigFrom(need(i), 16, "a hex number").toString(10),
  },
  {
    id: "dev-decimal-to-octal",
    name: "Decimal to octal",
    cat: "Developer",
    desc: "Convert a whole number to octal.",
    kw: "decimal to octal oct convert number base",
    hint: "e.g. 64",
    run: (i) => bigFrom(need(i), 10, "a whole number").toString(8),
  },
  {
    id: "dev-octal-to-decimal",
    name: "Octal to decimal",
    cat: "Developer",
    desc: "Convert an octal number to decimal.",
    kw: "octal to decimal oct convert number base",
    hint: "e.g. 100",
    run: (i) => bigFrom(need(i), 8, "an octal number").toString(10),
  },
  {
    id: "dev-hex-to-rgb",
    name: "Hex to RGB",
    cat: "Developer",
    desc: "Turn a hex color into red, green and blue values.",
    kw: "hex to rgb color converter hex color code",
    hint: "e.g. #ff8800",
    run: (i) => {
      const [r, g, b] = parseHexColor(need(i));
      return `rgb(${r}, ${g}, ${b})\nRed: ${r}\nGreen: ${g}\nBlue: ${b}`;
    },
  },
  {
    id: "dev-rgb-to-hex",
    name: "RGB to hex",
    cat: "Developer",
    desc: "Turn red, green and blue values into a hex color.",
    kw: "rgb to hex color converter hex color code",
    hint: "r, g, b — e.g. 255, 136, 0",
    run: (i) => {
      const [r, g, b] = tuple(i, ["red", "green", "blue"]);
      if ([r, g, b].some((v) => v < 0 || v > 255)) throw new Error("Each value must be from 0 to 255.");
      return rgbToHex(r, g, b);
    },
  },
  {
    id: "dev-rgb-to-hsl",
    name: "RGB to HSL",
    cat: "Developer",
    desc: "Turn red, green and blue values into HSL.",
    kw: "rgb to hsl color converter hue saturation lightness",
    hint: "r, g, b — e.g. 255, 136, 0",
    run: (i) => {
      const [r, g, b] = tuple(i, ["red", "green", "blue"]);
      if ([r, g, b].some((v) => v < 0 || v > 255)) throw new Error("Each value must be from 0 to 255.");
      const [h, s, l] = rgbToHsl(r, g, b);
      return `hsl(${h}, ${s}%, ${l}%)`;
    },
  },
  {
    id: "dev-hsl-to-rgb",
    name: "HSL to RGB",
    cat: "Developer",
    desc: "Turn hue, saturation and lightness into RGB and hex.",
    kw: "hsl to rgb color converter hue saturation lightness",
    hint: "h, s%, l% — e.g. 32, 100, 50",
    run: (i) => {
      const [h, s, l] = tuple(i, ["hue", "saturation", "lightness"]);
      const [r, g, b] = hslToRgb(h, s, l);
      return `rgb(${r}, ${g}, ${b})\n${rgbToHex(r, g, b)}`;
    },
  },
  {
    id: "dev-number-to-roman",
    name: "Number to Roman numerals",
    cat: "Developer",
    desc: "Convert a number from 1 to 3999 into Roman numerals.",
    kw: "number to roman numerals converter",
    hint: "e.g. 2026",
    run: (i) => toRoman(num(i, "a number from 1 to 3999")),
  },
  {
    id: "dev-roman-to-number",
    name: "Roman numerals to number",
    cat: "Developer",
    desc: "Convert Roman numerals into a normal number.",
    kw: "roman numerals to number converter",
    hint: "e.g. MMXXVI",
    run: (i) => String(fromRoman(need(i))),
  },
  {
    id: "dev-text-to-ascii",
    name: "Text to ASCII codes",
    cat: "Developer",
    desc: "Show the character code of each letter.",
    kw: "ascii codes text to char code unicode",
    hint: "Paste your text",
    run: (i) => {
      const chars = Array.from(need(i));
      return chars.map((c) => `${JSON.stringify(c)} = ${c.codePointAt(0)}`).join("\n");
    },
  },
  {
    id: "dev-ascii-to-text",
    name: "ASCII codes to text",
    cat: "Developer",
    desc: "Turn character codes back into text.",
    kw: "ascii codes to text char code decode unicode",
    hint: "e.g. 72 105",
    run: (i) => {
      const tokens = need(i).split(/[\s,;]+/).filter(Boolean);
      const out = tokens.map((t) => {
        const n = Number(t);
        if (!Number.isInteger(n) || n < 0 || n > 0x10ffff) throw new Error(`Not a valid character code: ${t}`);
        return String.fromCodePoint(n);
      });
      return out.join("");
    },
  },
  {
    id: "dev-random-hex-color",
    name: "Random hex color",
    cat: "Developer",
    desc: "Pick a random color and show its RGB values.",
    kw: "random color hex hexcolor generator",
    hint: "Leave empty and press Run",
    run: () => {
      const r = randInt(256);
      const g = randInt(256);
      const b = randInt(256);
      return `${rgbToHex(r, g, b)}\nrgb(${r}, ${g}, ${b})`;
    },
  },
  {
    id: "dev-contrast-checker",
    name: "Color contrast checker",
    cat: "Developer",
    desc: "Check text contrast for WCAG. Enter text color and background color.",
    kw: "contrast checker wcag accessibility color ratio",
    hint: "Two hex colors — e.g. #000000, #ffffff",
    run: (i) => {
      const [a, b] = twoColors(need(i));
      const [r1, g1, b1] = parseHexColor(a);
      const [r2, g2, b2] = parseHexColor(b);
      const l1 = luminance(r1, g1, b1);
      const l2 = luminance(r2, g2, b2);
      const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
      const r = Math.round(ratio * 100) / 100;
      return [
        `Contrast ratio: ${r.toFixed(2)} : 1`,
        `Normal text: ${ratio >= 7 ? "AAA ✓" : ratio >= 4.5 ? "AA ✓" : "fails AA ✗"} (needs 4.5)`,
        `Large text: ${ratio >= 4.5 ? "AAA ✓" : ratio >= 3 ? "AA ✓" : "fails AA ✗"} (needs 3)`,
      ].join("\n");
    },
  },
  {
    id: "dev-byte-length",
    name: "Text byte size",
    cat: "Developer",
    desc: "See how many bytes your text uses in UTF-8.",
    kw: "byte size length utf8 text size bytes",
    hint: "Paste your text",
    run: (i) => {
      const bytes = new TextEncoder().encode(need(i)).length;
      return `${bytes.toLocaleString()} bytes\n${(bytes * 8).toLocaleString()} bits\n${Array.from(i).length.toLocaleString()} characters`;
    },
  },
  {
    id: "dev-format-number",
    name: "Format number with commas",
    cat: "Developer",
    desc: "Add thousands separators to a number.",
    kw: "format number commas thousands separator",
    hint: "e.g. 1234567.89",
    run: (i) => {
      const v = num(i);
      return v.toLocaleString("en-US", { maximumFractionDigits: 10 });
    },
  },
  {
    id: "dev-css-px-to-rem",
    name: "Pixels to rem",
    cat: "Developer",
    desc: "Convert pixels to rem. Uses a 16px base (enter your own base if needed).",
    kw: "px to rem css pixels converter",
    hint: "e.g. 24 (or 24, 16 for another base)",
    run: (i) => {
      const p = i.split(/[;,\n]+/).map((x) => x.trim()).filter(Boolean);
      const px = num(p[0], "pixels");
      const base = p[1] ? num(p[1], "a base size") : 16;
      if (base <= 0) throw new Error("The base size must be above zero.");
      return `${fmt(px)}px = ${fmt(px / base)}rem (base ${fmt(base)}px)`;
    },
  },
];
