import type { IconName } from "../icons";
import type { Tool, ToolCat } from "./types";

// Each tool gets a small logo. Rules match the stable tool id first,
// then fall back to the category icon.
const rules: [RegExp, IconName][] = [
  // Converters
  [/^conv-temp/, "thermometer"],
  [/^conv-length/, "ruler"],
  [/^conv-weight/, "scale"],
  [/^conv-area/, "square"],
  [/^conv-volume/, "flask"],
  [/^conv-speed/, "gauge"],
  [/^conv-time/, "clock"],
  [/^conv-data/, "database"],
  [/^conv-pressure/, "gauge"],
  [/^conv-energy/, "bolt"],
  [/^conv-power/, "bolt"],
  [/^conv-angle/, "angle"],

  // Text
  [/^text-.*(email)/, "mail"],
  [/^text-.*(url)/, "link"],
  [/^text-.*(binary|hex|morse)/, "code"],
  [/^text-.*(html)/, "code"],
  [/^text-.*(sort|reverse|shuffle)/, "sort"],
  [/^text-.*(extract)/, "search"],
  [/^text-.*(count|stats|frequency|lines)/, "list"],
  [/^text-/, "type"],

  // Developer
  [/^dev-.*(md5|sha)/, "hash"],
  [/^dev-.*(password|uuid|pin)/, "key"],
  [/^dev-.*(url)/, "link"],
  [/^dev-.*(json|csv|escape|validate|minify)/, "braces"],
  [/^dev-.*(rgb|hsl|color|contrast)/, "palette"],
  [/^dev-.*(binary|decimal|hex|octal|roman|ascii)/, "code"],
  [/^dev-.*(random)/, "dice"],
  [/^dev-/, "code"],

  // Date & Time
  [/^date-.*(now|timestamp|seconds|hms)/, "clock"],
  [/^date-/, "calendar"],

  // Math
  [/^math-.*percent/, "percent"],
  [/^math-.*(triangle|circle|rectangle|sphere)/, "shapes"],
  [/^math-.*(sin|cos|tan)/, "angle"],
  [/^math-/, "calculator"],

  // Finance
  [/^fin-.*(tip|split|discount|tax)/, "receipt"],
  [/^fin-.*(salary|hourly|inflation)/, "banknote"],
  [/^fin-/, "chart"],

  // Health
  [/^health-.*(due-date)/, "calendar"],
  [/^health-.*(bmi|ideal-weight)/, "scale"],
  [/^health-.*(water)/, "droplet"],
  [/^health-.*(heart)/, "heart"],
  [/^health-.*(calories|bmr|tdee)/, "flame"],
  [/^health-.*(pace|speed|steps|walk)/, "run"],
  [/^health-/, "heart"],

  // Everyday
  [/^everyday-.*dice/, "dice"],
  [/^everyday-.*coin/, "coin"],
  [/^everyday-.*(random|team)/, "shuffle"],
  [/^everyday-.*fuel/, "car"],
  [/^everyday-.*(paint|tiles)/, "palette"],
  [/^everyday-.*zodiac/, "star"],
  [/^everyday-.*(number)/, "type"],
  [/^everyday-.*sleep/, "moon"],
  [/^everyday-.*days-alive/, "calendar"],
  [/^everyday-/, "star"],

  // PC
  [/^pc-pictures/, "image"],
  [/^pc-music/, "music"],
  [/^pc-videos/, "video"],
  [/^pc-recycle/, "trash"],
  [/^pc-(temp|downloads|desktop|documents|appdata|users|startup|startupall)/, "folder"],
  [/^pc-(cpu|processes|taskmgr)/, "cpu"],
  [/^pc-ram/, "memory"],
  [/^pc-(sysinfo|os|hostname|username)/, "monitor"],
  [/^pc-battery|power/, "battery"],
  [/^pc-(ip|network|hosts)/, "wifi"],
  [/^pc-(drives|disk)/, "drive"],
  [/^pc-env/, "terminal"],
  [/^pc-uptime|datetime/, "clock"],
  [/^pc-(control|settings|devices|services|programs|display|sound)/, "sliders"],
  [/^pc-/, "wrench"],
];

const fallback: Record<ToolCat, IconName> = {
  Converters: "ruler",
  Text: "type",
  Developer: "code",
  "Date & Time": "calendar",
  Math: "calculator",
  Finance: "banknote",
  Health: "heart",
  Everyday: "star",
  PC: "monitor",
};

export function toolIcon(t: Tool): IconName {
  for (const [re, icon] of rules) {
    if (re.test(t.id)) return icon;
  }
  return fallback[t.cat];
}

const catIcons: Record<ToolCat | "All", IconName> = {
  All: "wrench",
  Converters: "ruler",
  Text: "type",
  Developer: "code",
  "Date & Time": "calendar",
  Math: "calculator",
  Finance: "banknote",
  Health: "heart",
  Everyday: "star",
  PC: "monitor",
};

export function catIcon(c: ToolCat | "All"): IconName {
  return catIcons[c];
}
