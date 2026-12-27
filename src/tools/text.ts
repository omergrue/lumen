import type { Tool } from "./types";
import { need } from "./util";

function splitWords(s: string): string[] {
  return s
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean);
}

function wordsOf(s: string): string[] {
  return s.match(/[A-Za-z0-9']+/g) ?? [];
}

function lines(s: string): string[] {
  return s.replace(/\r\n/g, "\n").split("\n");
}

function titleCase(s: string): string {
  return s.toLowerCase().replace(/(^|[\s\-_/([{'"“])([a-z])/g, (_m, p1: string, p2: string) => p1 + p2.toUpperCase());
}

function sentenceCase(s: string): string {
  return s
    .toLowerCase()
    .replace(/(^\s*|[.!?]\s+|\n\s*)([a-z])/g, (_m, p1: string, p2: string) => p1 + p2.toUpperCase());
}

const MORSE: Record<string, string> = {
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..",
  J: ".---", K: "-.-", L: ".-..", M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.",
  S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..",
  "0": "-----", "1": ".----", "2": "..---", "3": "...--", "4": "....-", "5": ".....",
  "6": "-....", "7": "--...", "8": "---..", "9": "----.",
  ".": ".-.-.-", ",": "--..--", "?": "..--..", "!": "-.-.--", "'": ".----.", "/": "-..-.",
  "(": "-.--.", ")": "-.--.-", "&": ".-...", ":": "---...", "=": "-...-", "+": ".-.-.",
  "-": "-....-", '"': ".-..-.", "@": ".--.-.",
};
const MORSE_REV: Record<string, string> = Object.fromEntries(
  Object.entries(MORSE).map(([k, v]) => [v, k])
);

function toMorse(s: string): string {
  return s
    .toUpperCase()
    .split(/\n/)
    .map((line) =>
      line
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((word) =>
          word
            .split("")
            .map((ch) => MORSE[ch] ?? "")
            .filter(Boolean)
            .join(" ")
        )
        .join(" / ")
    )
    .join("\n");
}

function fromMorse(s: string): string {
  return s
    .split(/\n/)
    .map((line) =>
      line
        .trim()
        .split(/\s*\/\s*/)
        .map((word) =>
          word
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .map((code) => MORSE_REV[code] ?? "?")
            .join("")
        )
        .join(" ")
    )
    .join("\n");
}

const LOREM = [
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
  "Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
  "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
  "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.",
  "Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.",
  "Integer posuere erat a ante venenatis dapibus posuere velit aliquet.",
  "Cras mattis consectetur purus sit amet fermentum.",
  "Praesent commodo cursus magna, vel scelerisque nisl consectetur et.",
  "Donec sed odio dui. Nulla vitae elit libero, a pharetra augue.",
  "Maecenas faucibus mollis interdum. Aenean lacinia bibendum nulla sed consectetur.",
];

export const textTools: Tool[] = [
  // ----- case -----
  {
    id: "text-uppercase",
    name: "Uppercase",
    cat: "Text",
    desc: "Change all letters to capitals.",
    kw: "uppercase caps upper case capital letters",
    hint: "Paste your text",
    run: (i) => need(i).toUpperCase(),
  },
  {
    id: "text-lowercase",
    name: "Lowercase",
    cat: "Text",
    desc: "Change all letters to small letters.",
    kw: "lowercase lower case small letters",
    hint: "Paste your text",
    run: (i) => need(i).toLowerCase(),
  },
  {
    id: "text-title-case",
    name: "Title Case",
    cat: "Text",
    desc: "Put a capital letter at the start of every word.",
    kw: "title case capitalize each word headline",
    hint: "Paste your text",
    run: (i) => titleCase(need(i)),
  },
  {
    id: "text-sentence-case",
    name: "Sentence case",
    cat: "Text",
    desc: "Capital letters at the start of sentences only.",
    kw: "sentence case capitalize sentences",
    hint: "Paste your text",
    run: (i) => sentenceCase(need(i)),
  },
  {
    id: "text-camel-case",
    name: "camelCase",
    cat: "Text",
    desc: "Join words into camelCase for code.",
    kw: "camel case camelcase variable naming code",
    hint: "e.g. hello big world",
    run: (i) => {
      const w = splitWords(need(i));
      if (w.length === 0) throw new Error("Enter some words.");
      return w
        .map((x, idx) => (idx === 0 ? x.toLowerCase() : x.charAt(0).toUpperCase() + x.slice(1).toLowerCase()))
        .join("");
    },
  },
  {
    id: "text-pascal-case",
    name: "PascalCase",
    cat: "Text",
    desc: "Join words into PascalCase for code.",
    kw: "pascal case pascalcase class name code",
    hint: "e.g. hello big world",
    run: (i) => {
      const w = splitWords(need(i));
      if (w.length === 0) throw new Error("Enter some words.");
      return w.map((x) => x.charAt(0).toUpperCase() + x.slice(1).toLowerCase()).join("");
    },
  },
  {
    id: "text-snake-case",
    name: "snake_case",
    cat: "Text",
    desc: "Join words with underscores.",
    kw: "snake case underscore variable naming code",
    hint: "e.g. hello big world",
    run: (i) => {
      const w = splitWords(need(i));
      if (w.length === 0) throw new Error("Enter some words.");
      return w.map((x) => x.toLowerCase()).join("_");
    },
  },
  {
    id: "text-kebab-case",
    name: "kebab-case",
    cat: "Text",
    desc: "Join words with hyphens.",
    kw: "kebab case hyphen dash slug url code",
    hint: "e.g. hello big world",
    run: (i) => {
      const w = splitWords(need(i));
      if (w.length === 0) throw new Error("Enter some words.");
      return w.map((x) => x.toLowerCase()).join("-");
    },
  },
  {
    id: "text-constant-case",
    name: "CONSTANT_CASE",
    cat: "Text",
    desc: "Join words with underscores in capitals.",
    kw: "constant case screaming snake uppercase underscore code",
    hint: "e.g. hello big world",
    run: (i) => {
      const w = splitWords(need(i));
      if (w.length === 0) throw new Error("Enter some words.");
      return w.map((x) => x.toUpperCase()).join("_");
    },
  },
  {
    id: "text-alternating-case",
    name: "Alternating case",
    cat: "Text",
    desc: "Swap between capital and small letters.",
    kw: "alternating case aLtErNaTiNg sPoNgE mOcK",
    hint: "Paste your text",
    run: (i) => {
      let n = 0;
      return need(i)
        .split("")
        .map((c) => {
          if (/[a-zA-Z]/.test(c)) {
            return n++ % 2 === 0 ? c.toLowerCase() : c.toUpperCase();
          }
          return c;
        })
        .join("");
    },
  },
  {
    id: "text-reverse",
    name: "Reverse text",
    cat: "Text",
    desc: "Read the text backwards.",
    kw: "reverse text backwards mirror string",
    hint: "Paste your text",
    run: (i) => Array.from(need(i)).reverse().join(""),
  },
  {
    id: "text-reverse-words",
    name: "Reverse word order",
    cat: "Text",
    desc: "Keep the words, but put them in the opposite order.",
    kw: "reverse words order sentence backwards",
    hint: "Paste your text",
    run: (i) => {
      const w = need(i).trim().split(/\s+/);
      if (w.length === 0) throw new Error("Enter some words.");
      return w.reverse().join(" ");
    },
  },

  // ----- stats -----
  {
    id: "text-count-words",
    name: "Count words",
    cat: "Text",
    desc: "Count the words in your text.",
    kw: "word count counter words",
    hint: "Paste your text",
    run: (i) => `${wordsOf(need(i)).length.toLocaleString()} words`,
  },
  {
    id: "text-count-characters",
    name: "Count characters",
    cat: "Text",
    desc: "Count letters, spaces and symbols.",
    kw: "character count counter characters letters length",
    hint: "Paste your text",
    run: (i) => {
      const t = need(i);
      return `${Array.from(t).length.toLocaleString()} characters (with spaces)\n${Array.from(t.replace(/\s/g, "")).length.toLocaleString()} characters (no spaces)`;
    },
  },
  {
    id: "text-count-sentences",
    name: "Count sentences",
    cat: "Text",
    desc: "Count the sentences in your text.",
    kw: "sentence count counter sentences",
    hint: "Paste your text",
    run: (i) => {
      const t = need(i).trim();
      const n = t.split(/[.!?]+(?:\s|$)/).filter((x) => x.trim().length > 0).length;
      return `${n} sentence${n === 1 ? "" : "s"}`;
    },
  },
  {
    id: "text-count-paragraphs",
    name: "Count paragraphs",
    cat: "Text",
    desc: "Count the paragraphs in your text.",
    kw: "paragraph count counter paragraphs",
    hint: "Paste your text",
    run: (i) => {
      const n = need(i).split(/\n\s*\n/).filter((x) => x.trim().length > 0).length;
      return `${n} paragraph${n === 1 ? "" : "s"}`;
    },
  },
  {
    id: "text-count-lines",
    name: "Count lines",
    cat: "Text",
    desc: "Count the lines in your text.",
    kw: "line count counter lines rows",
    hint: "Paste your text",
    run: (i) => `${lines(need(i)).length.toLocaleString()} lines`,
  },
  {
    id: "text-word-frequency",
    name: "Word frequency",
    cat: "Text",
    desc: "Show the words you use most, with counts.",
    kw: "word frequency count most used repeated words statistics",
    hint: "Paste your text",
    run: (i) => {
      const w = wordsOf(need(i).toLowerCase());
      if (w.length === 0) throw new Error("Enter some words.");
      const map = new Map<string, number>();
      for (const x of w) map.set(x, (map.get(x) ?? 0) + 1);
      return [...map.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 20)
        .map(([word, n]) => `${word} — ${n}`)
        .join("\n");
    },
  },
  {
    id: "text-reading-time",
    name: "Reading time",
    cat: "Text",
    desc: "Estimate how long your text takes to read.",
    kw: "reading time read minutes words speech",
    hint: "Paste your text",
    run: (i) => {
      const n = wordsOf(need(i)).length;
      const mins = n / 200;
      return `About ${Math.max(1, Math.ceil(mins))} min read (${n.toLocaleString()} words at 200 words per minute)`;
    },
  },
  {
    id: "text-stats",
    name: "Text statistics",
    cat: "Text",
    desc: "All counts in one place: words, characters, lines and more.",
    kw: "text statistics stats word count characters summary",
    hint: "Paste your text",
    run: (i) => {
      const t = need(i);
      const w = wordsOf(t);
      return [
        `Characters: ${Array.from(t).length.toLocaleString()}`,
        `Characters (no spaces): ${Array.from(t.replace(/\s/g, "")).length.toLocaleString()}`,
        `Words: ${w.length.toLocaleString()}`,
        `Sentences: ${t.split(/[.!?]+(?:\s|$)/).filter((x) => x.trim().length > 0).length}`,
        `Paragraphs: ${t.split(/\n\s*\n/).filter((x) => x.trim().length > 0).length}`,
        `Lines: ${lines(t).length}`,
        `Reading time: about ${Math.max(1, Math.ceil(w.length / 200))} min`,
      ].join("\n");
    },
  },

  // ----- clean -----
  {
    id: "text-trim-lines",
    name: "Trim each line",
    cat: "Text",
    desc: "Remove spaces at the start and end of each line.",
    kw: "trim whitespace spaces lines clean",
    hint: "Paste your text",
    run: (i) => lines(need(i)).map((l) => l.trim()).join("\n"),
  },
  {
    id: "text-remove-extra-spaces",
    name: "Remove extra spaces",
    cat: "Text",
    desc: "Turn many spaces into one space.",
    kw: "remove extra spaces double spaces whitespace clean",
    hint: "Paste your text",
    run: (i) => need(i).replace(/[ \t]{2,}/g, " "),
  },
  {
    id: "text-remove-line-breaks",
    name: "Remove line breaks",
    cat: "Text",
    desc: "Join all lines into one line.",
    kw: "remove line breaks newlines join lines one line",
    hint: "Paste your text",
    run: (i) => lines(need(i)).map((l) => l.trim()).filter(Boolean).join(" "),
  },
  {
    id: "text-remove-punctuation",
    name: "Remove punctuation",
    cat: "Text",
    desc: "Keep words and numbers, drop punctuation marks.",
    kw: "remove punctuation marks commas periods clean",
    hint: "Paste your text",
    run: (i) => need(i).replace(/[^\p{L}\p{N}\s]/gu, ""),
  },
  {
    id: "text-remove-numbers",
    name: "Remove numbers",
    cat: "Text",
    desc: "Remove every digit from the text.",
    kw: "remove numbers digits delete numbers",
    hint: "Paste your text",
    run: (i) => need(i).replace(/[0-9]/g, ""),
  },
  {
    id: "text-remove-accents",
    name: "Remove accents",
    cat: "Text",
    desc: "Turn é, ü, ñ and similar letters into plain letters.",
    kw: "remove accents diacritics normalize unicode plain letters",
    hint: "Paste your text",
    run: (i) => need(i).normalize("NFD").replace(/[\u0300-\u036f]/g, ""),
  },
  {
    id: "text-remove-duplicate-lines",
    name: "Remove duplicate lines",
    cat: "Text",
    desc: "Keep only the first copy of each line.",
    kw: "remove duplicate lines unique lines dedupe",
    hint: "Paste your list, one item per line",
    run: (i) => {
      const seen = new Set<string>();
      const out: string[] = [];
      for (const l of lines(need(i))) {
        if (!seen.has(l)) {
          seen.add(l);
          out.push(l);
        }
      }
      return out.join("\n");
    },
  },
  {
    id: "text-remove-empty-lines",
    name: "Remove empty lines",
    cat: "Text",
    desc: "Delete blank lines from the text.",
    kw: "remove empty lines blank lines whitespace clean",
    hint: "Paste your text",
    run: (i) => lines(need(i)).filter((l) => l.trim().length > 0).join("\n"),
  },
  {
    id: "text-strip-html",
    name: "Strip HTML tags",
    cat: "Text",
    desc: "Turn HTML into plain text.",
    kw: "strip html tags remove html plain text",
    hint: "Paste HTML",
    run: (i) =>
      need(i)
        .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, "")
        .replace(/<[^>]*>/g, "")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\n{3,}/g, "\n\n")
        .trim(),
  },

  // ----- lines -----
  {
    id: "text-sort-lines-az",
    name: "Sort lines A–Z",
    cat: "Text",
    desc: "Sort lines in alphabetical order.",
    kw: "sort lines alphabetical a-z ascending text",
    hint: "Paste your list, one item per line",
    run: (i) => lines(need(i)).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" })).join("\n"),
  },
  {
    id: "text-sort-lines-za",
    name: "Sort lines Z–A",
    cat: "Text",
    desc: "Sort lines in reverse alphabetical order.",
    kw: "sort lines reverse z-a descending text",
    hint: "Paste your list, one item per line",
    run: (i) => lines(need(i)).sort((a, b) => b.localeCompare(a, undefined, { sensitivity: "base" })).join("\n"),
  },
  {
    id: "text-sort-lines-length",
    name: "Sort lines by length",
    cat: "Text",
    desc: "Put the shortest lines first.",
    kw: "sort lines by length shortest longest",
    hint: "Paste your list, one item per line",
    run: (i) => lines(need(i)).sort((a, b) => a.length - b.length).join("\n"),
  },
  {
    id: "text-reverse-lines",
    name: "Reverse line order",
    cat: "Text",
    desc: "Put the last line first.",
    kw: "reverse lines order flip list upside down",
    hint: "Paste your list, one item per line",
    run: (i) => lines(need(i)).reverse().join("\n"),
  },
  {
    id: "text-shuffle-lines",
    name: "Shuffle lines",
    cat: "Text",
    desc: "Put the lines in a random order.",
    kw: "shuffle lines randomize list random order",
    hint: "Paste your list, one item per line",
    run: (i) => {
      const l = lines(need(i));
      for (let k = l.length - 1; k > 0; k--) {
        const j = Math.floor(Math.random() * (k + 1));
        [l[k], l[j]] = [l[j], l[k]];
      }
      return l.join("\n");
    },
  },
  {
    id: "text-number-lines",
    name: "Number lines",
    cat: "Text",
    desc: "Add 1, 2, 3 … in front of each line.",
    kw: "number lines add line numbers list numbering",
    hint: "Paste your list, one item per line",
    run: (i) => lines(need(i)).map((l, n) => `${n + 1}. ${l}`).join("\n"),
  },
  {
    id: "text-add-prefix",
    name: "Add prefix to lines",
    cat: "Text",
    desc: "Put the same text in front of every line.",
    kw: "add prefix lines prepend text each line",
    hint: "Enter prefix, then your lines (one per line)",
    run: (i) => {
      const l = lines(need(i));
      const prefix = l[0];
      return l.slice(1).map((x) => prefix + x).join("\n");
    },
  },
  {
    id: "text-add-suffix",
    name: "Add suffix to lines",
    cat: "Text",
    desc: "Put the same text at the end of every line.",
    kw: "add suffix lines append text each line",
    hint: "Enter suffix, then your lines (one per line)",
    run: (i) => {
      const l = lines(need(i));
      const suffix = l[0];
      return l.slice(1).map((x) => x + suffix).join("\n");
    },
  },
  {
    id: "text-wrap-80",
    name: "Wrap text at 80 characters",
    cat: "Text",
    desc: "Break long lines into shorter lines of 80 characters.",
    kw: "wrap text lines 80 columns width format",
    hint: "Paste your text",
    run: (i) => {
      const out: string[] = [];
      for (const para of need(i).split("\n")) {
        if (para.length <= 80) {
          out.push(para);
          continue;
        }
        let cur = "";
        for (const w of para.split(/\s+/)) {
          if (!cur) cur = w;
          else if (cur.length + 1 + w.length <= 80) cur += " " + w;
          else {
            out.push(cur);
            cur = w;
          }
        }
        if (cur) out.push(cur);
      }
      return out.join("\n");
    },
  },

  // ----- extract -----
  {
    id: "text-extract-emails",
    name: "Extract email addresses",
    cat: "Text",
    desc: "Find all email addresses in the text.",
    kw: "extract emails email addresses find list",
    hint: "Paste text with email addresses",
    run: (i) => {
      const m = need(i).match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) ?? [];
      const u = [...new Set(m)];
      return u.length ? u.join("\n") : "No email addresses found.";
    },
  },
  {
    id: "text-extract-urls",
    name: "Extract links",
    cat: "Text",
    desc: "Find all web links in the text.",
    kw: "extract urls links websites http https find",
    hint: "Paste text with links",
    run: (i) => {
      const m = need(i).match(/https?:\/\/[^\s<>"')]+/g) ?? [];
      const u = [...new Set(m)];
      return u.length ? u.join("\n") : "No links found.";
    },
  },
  {
    id: "text-extract-numbers",
    name: "Extract numbers",
    cat: "Text",
    desc: "Pull every number out of the text.",
    kw: "extract numbers digits find list",
    hint: "Paste text with numbers",
    run: (i) => {
      const m = need(i).match(/-?\d+(?:[.,]\d+)?/g) ?? [];
      return m.length ? m.join("\n") : "No numbers found.";
    },
  },
  {
    id: "text-extract-hashtags",
    name: "Extract hashtags",
    cat: "Text",
    desc: "Find all #hashtags in the text.",
    kw: "extract hashtags tags social media",
    hint: "Paste text with hashtags",
    run: (i) => {
      const m = need(i).match(/#[\p{L}\p{N}_]+/gu) ?? [];
      const u = [...new Set(m)];
      return u.length ? u.join("\n") : "No hashtags found.";
    },
  },
  {
    id: "text-extract-mentions",
    name: "Extract @mentions",
    cat: "Text",
    desc: "Find all @names in the text.",
    kw: "extract mentions at names handles social media",
    hint: "Paste text with @mentions",
    run: (i) => {
      const m = need(i).match(/(^|[^\w])@[A-Za-z0-9_.]+/g) ?? [];
      const u = [...new Set(m.map((x) => x.trim()))];
      return u.length ? u.join("\n") : "No @mentions found.";
    },
  },

  // ----- encode -----
  {
    id: "text-slugify",
    name: "Slugify",
    cat: "Text",
    desc: "Turn a title into a URL-friendly slug.",
    kw: "slug slugify url friendly permalink title",
    hint: "e.g. My Great Post Title!",
    run: (i) =>
      need(i)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "text",
  },
  {
    id: "text-to-binary",
    name: "Text to binary",
    cat: "Text",
    desc: "Turn text into 8-bit binary numbers.",
    kw: "text to binary convert binary code",
    hint: "Paste your text",
    run: (i) =>
      Array.from(new TextEncoder().encode(need(i)))
        .map((b) => b.toString(2).padStart(8, "0"))
        .join(" "),
  },
  {
    id: "text-from-binary",
    name: "Binary to text",
    cat: "Text",
    desc: "Turn binary numbers back into text.",
    kw: "binary to text decode binary converter",
    hint: "e.g. 01001000 01101001",
    run: (i) => {
      const t = need(i).replace(/[^01]/g, "");
      if (t.length === 0) throw new Error("Enter binary digits (0 and 1).");
      const chunks = t.match(/.{1,8}/g) ?? [];
      const bytes = new Uint8Array(chunks.map((c) => parseInt(c.padEnd(8, "0"), 2)));
      return new TextDecoder().decode(bytes);
    },
  },
  {
    id: "text-to-hex",
    name: "Text to hex",
    cat: "Text",
    desc: "Turn text into hexadecimal bytes.",
    kw: "text to hex hexadecimal convert encode",
    hint: "Paste your text",
    run: (i) =>
      Array.from(new TextEncoder().encode(need(i)))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join(" "),
  },
  {
    id: "text-from-hex",
    name: "Hex to text",
    cat: "Text",
    desc: "Turn hexadecimal bytes back into text.",
    kw: "hex to text decode hexadecimal converter",
    hint: "e.g. 48 69",
    run: (i) => {
      const t = need(i).replace(/0x/gi, "").replace(/[^0-9a-fA-F]/g, "");
      if (t.length === 0) throw new Error("Enter hex digits (0-9, a-f).");
      const pairs = t.match(/.{1,2}/g) ?? [];
      const bytes = new Uint8Array(pairs.map((p) => parseInt(p.padEnd(2, "0"), 16)));
      return new TextDecoder().decode(bytes);
    },
  },
  {
    id: "text-to-morse",
    name: "Text to Morse code",
    cat: "Text",
    desc: "Translate letters and numbers into Morse code.",
    kw: "morse code translator text to morse encode dots dashes",
    hint: "Paste your text",
    run: (i) => toMorse(need(i)),
  },
  {
    id: "text-from-morse",
    name: "Morse code to text",
    cat: "Text",
    desc: "Translate Morse code back into text.",
    kw: "morse code decoder translate to text dots dashes",
    hint: "e.g. .... . .-.. .-.. ---",
    run: (i) => fromMorse(need(i)),
  },
  {
    id: "text-rot13",
    name: "ROT13",
    cat: "Text",
    desc: "Shift each letter by 13 places. Run it again to undo.",
    kw: "rot13 caesar cipher shift letters encode decode",
    hint: "Paste your text",
    run: (i) =>
      need(i).replace(/[a-zA-Z]/g, (c) => {
        const base = c <= "Z" ? 65 : 97;
        return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
      }),
  },
  {
    id: "text-html-escape",
    name: "HTML escape",
    cat: "Text",
    desc: "Make text safe to put inside HTML.",
    kw: "html escape encode entities special characters",
    hint: "Paste your text",
    run: (i) =>
      need(i)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;"),
  },
  {
    id: "text-html-unescape",
    name: "HTML unescape",
    cat: "Text",
    desc: "Turn HTML entities back into normal text.",
    kw: "html unescape decode entities",
    hint: "Paste HTML-escaped text",
    run: (i) =>
      need(i)
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&apos;/g, "'")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&"),
  },

  // ----- generators -----
  {
    id: "text-lorem-ipsum",
    name: "Lorem ipsum generator",
    cat: "Text",
    desc: "Make placeholder paragraphs. Enter how many paragraphs you need (default 3).",
    kw: "lorem ipsum generator placeholder dummy text paragraphs",
    hint: "Number of paragraphs (leave empty for 3)",
    run: (i) => {
      const n = i.trim() ? Math.max(1, Math.min(50, Math.floor(Number(i.trim())))) : 3;
      if (!Number.isFinite(n)) throw new Error("Enter a number of paragraphs.");
      const out: string[] = [];
      for (let p = 0; p < n; p++) {
        const start = (p * 3) % LOREM.length;
        const s = [0, 1, 2, 3, 4].map((k) => LOREM[(start + k) % LOREM.length]);
        out.push(s.join(" "));
      }
      return out.join("\n\n");
    },
  },
];
