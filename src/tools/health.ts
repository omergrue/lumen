import type { Tool } from "./types";
import { dayDiff, fmt, isoDate, longDate, num, parseDate, parts, tuple } from "./util";

function sexOf(s: string): "male" | "female" {
  const t = s.trim().toLowerCase();
  if (t.startsWith("m")) return "male";
  if (t.startsWith("f") || t.startsWith("w")) return "female";
  throw new Error("For sex, type m (male) or f (female).");
}

function activityOf(s: string | undefined): number {
  if (!s) return 1.2;
  const v = num(s, "an activity factor");
  if (v < 1.1 || v > 2.5) throw new Error("Use an activity factor from 1.2 to 1.9.");
  return v;
}

function parts4(i: string, needSex: boolean): { w: number; h: number; age: number; sex: "male" | "female"; rest: string[] } {
  const p = parts(i);
  const min = needSex ? 4 : 3;
  if (p.length < min) {
    throw new Error(
      needSex
        ? "Enter weight (kg), height (cm), age and sex (m/f), separated by commas."
        : "Enter weight (kg), height (cm) and age, separated by commas."
    );
  }
  const w = num(p[0], "weight in kg");
  const h = num(p[1], "height in cm");
  const age = num(p[2], "age");
  if (w <= 0 || h <= 0 || age <= 0) throw new Error("Weight, height and age must be above 0.");
  return { w, h, age, sex: needSex ? sexOf(p[3]) : "male", rest: p.slice(needSex ? 4 : 3) };
}

export const healthTools: Tool[] = [
  {
    id: "health-bmi",
    name: "BMI calculator",
    cat: "Health",
    desc: "Body mass index from weight and height. BMI is a rough guide only.",
    kw: "bmi body mass index calculator weight height health",
    hint: "weight kg, height cm — e.g. 75, 178",
    run: (i) => {
      const [w, h] = tuple(i, ["weight in kg", "height in cm"]);
      if (w <= 0 || h <= 0) throw new Error("Weight and height must be above 0.");
      const m = h / 100;
      const bmi = w / (m * m);
      const cat =
        bmi < 18.5 ? "Underweight" : bmi < 25 ? "Normal weight" : bmi < 30 ? "Overweight" : "Obesity range";
      return [
        `BMI: ${fmt(bmi, 4)}`,
        `Category: ${cat}`,
        "",
        "BMI does not measure body fat directly. Ask a doctor for personal advice.",
      ].join("\n");
    },
  },
  {
    id: "health-bmr",
    name: "BMR calculator",
    cat: "Health",
    desc: "Calories your body burns at rest (Mifflin-St Jeor).",
    kw: "bmr basal metabolic rate calories resting calculator",
    hint: "weight kg, height cm, age, m/f — e.g. 75, 178, 30, m",
    run: (i) => {
      const { w, h, age, sex } = parts4(i, true);
      const bmr = 10 * w + 6.25 * h - 5 * age + (sex === "male" ? 5 : -161);
      return [
        `BMR: ${Math.round(bmr).toLocaleString()} calories per day at rest`,
        `Formula: Mifflin-St Jeor (${sex})`,
        "",
        "This is energy for basic body functions only. Activity adds more.",
      ].join("\n");
    },
  },
  {
    id: "health-tdee",
    name: "TDEE calculator",
    cat: "Health",
    desc: "Daily calories you burn with activity. Add an activity factor (default 1.2).",
    kw: "tdee total daily energy expenditure calories maintenance calculator",
    hint: "weight kg, height cm, age, m/f, activity 1.2–1.9 — e.g. 75, 178, 30, m, 1.4",
    run: (i) => {
      const p = parts(i);
      if (p.length < 4) throw new Error("Enter weight (kg), height (cm), age and sex (m/f), separated by commas.");
      const w = num(p[0], "weight in kg");
      const h = num(p[1], "height in cm");
      const age = num(p[2], "age");
      const sex = sexOf(p[3]);
      if (w <= 0 || h <= 0 || age <= 0) throw new Error("Weight, height and age must be above 0.");
      const factor = activityOf(p[4]);
      const bmr = 10 * w + 6.25 * h - 5 * age + (sex === "male" ? 5 : -161);
      const tdee = bmr * factor;
      return [
        `BMR (at rest): ${Math.round(bmr).toLocaleString()} calories`,
        `TDEE (with activity ${fmt(factor)}): ${Math.round(tdee).toLocaleString()} calories per day`,
        "",
        "Activity factors: 1.2 desk job · 1.375 light · 1.55 moderate · 1.725 very active · 1.9 athlete",
        "To lose about 0.5 kg a week, many people eat around 500 calories below TDEE. Ask a doctor first.",
      ].join("\n");
    },
  },
  {
    id: "health-ideal-weight",
    name: "Ideal body weight",
    cat: "Health",
    desc: "Healthy weight estimate from height (Devine formula).",
    kw: "ideal body weight calculator height healthy weight",
    hint: "height cm, m/f — e.g. 178, m",
    run: (i) => {
      const p = parts(i);
      if (p.length < 2) throw new Error("Enter height in cm and sex (m/f), separated by a comma.");
      const h = num(p[0], "height in cm");
      const sex = sexOf(p[1]);
      if (h <= 0) throw new Error("Height must be above 0.");
      const inchesOver5ft = Math.max(0, h / 2.54 - 60);
      const kg = (sex === "male" ? 50 : 45.5) + 2.3 * inchesOver5ft;
      return [
        `Ideal body weight: ${fmt(kg, 4)} kg (${fmt(kg * 2.20462, 4)} lb)`,
        "Formula: Devine. It is an estimate for adults, not a medical target.",
      ].join("\n");
    },
  },
  {
    id: "health-water-intake",
    name: "Water intake calculator",
    cat: "Health",
    desc: "Rough daily water goal from body weight.",
    kw: "water intake calculator drink hydration liters ounces",
    hint: "weight kg, e.g. 70",
    run: (i) => {
      const w = num(i, "weight in kg");
      if (w <= 0) throw new Error("Weight must be above 0.");
      const ml = w * 35;
      return [
        `Water per day: ${fmt(ml / 1000, 4)} liters (${Math.round(ml)} ml)`,
        `That is about ${(ml / 240).toFixed(1)} cups (240 ml each)`,
        `In ounces: ${Math.round(ml / 29.5735)} fl oz`,
        "",
        "About 20% usually comes from food. Drink more in heat or with exercise.",
      ].join("\n");
    },
  },
  {
    id: "health-heart-rate-zones",
    name: "Heart rate zones",
    cat: "Health",
    desc: "Training zones from your age (max HR = 220 − age).",
    kw: "heart rate zones calculator running cardio max bpm",
    hint: "Age, e.g. 30",
    run: (i) => {
      const age = num(i, "your age");
      if (age <= 0 || age > 120) throw new Error("Enter an age from 1 to 120.");
      const max = 220 - age;
      const z = (a: number, b: number) => `${Math.round((max * a) / 100)}–${Math.round((max * b) / 100)} bpm`;
      return [
        `Estimated max heart rate: ${max} bpm`,
        `Zone 1 warm-up (50–60%): ${z(0.5, 0.6)}`,
        `Zone 2 easy (60–70%): ${z(0.6, 0.7)}`,
        `Zone 3 aerobic (70–80%): ${z(0.7, 0.8)}`,
        `Zone 4 hard (80–90%): ${z(0.8, 0.9)}`,
        `Zone 5 max (90–100%): ${z(0.9, 1)}`,
        "",
        "220 − age is an estimate. Check with a doctor before hard training.",
      ].join("\n");
    },
  },
  {
    id: "health-pace",
    name: "Running pace calculator",
    cat: "Health",
    desc: "Pace per km and speed from distance and time.",
    kw: "running pace calculator km time speed min per km",
    hint: "distance km, time minutes — e.g. 10, 50",
    run: (i) => {
      const [km, mins] = tuple(i, ["distance in km", "time in minutes"]);
      if (km <= 0 || mins <= 0) throw new Error("Distance and time must be above 0.");
      const pace = mins / km;
      const mm = Math.floor(pace);
      const ss = Math.round((pace - mm) * 60);
      const paceStr = `${mm}:${String(ss === 60 ? 0 : ss).padStart(2, "0")}${ss === 60 ? " (+1 min)" : ""} per km`;
      return [
        `Pace: ${paceStr}`,
        `Speed: ${fmt(km / (mins / 60), 6)} km/h`,
        `Speed: ${fmt((km / 1.609344) / (mins / 60), 6)} mph`,
        `Pace per mile: ${fmt(mins / (km / 1.609344), 6)} min`,
      ].join("\n");
    },
  },
  {
    id: "health-speed-distance",
    name: "Speed from distance and time",
    cat: "Health",
    desc: "Average speed from distance and time.",
    kw: "speed calculator km/h distance time mph average",
    hint: "distance km, time minutes — e.g. 30, 45",
    run: (i) => {
      const [km, mins] = tuple(i, ["distance in km", "time in minutes"]);
      if (km < 0 || mins <= 0) throw new Error("Distance cannot be negative and time must be above 0.");
      const kmh = km / (mins / 60);
      return `Average speed: ${fmt(kmh, 6)} km/h\nThat is ${fmt(kmh / 1.609344, 6)} mph\nPace: ${fmt(mins / km, 6)} minutes per km`;
    },
  },
  {
    id: "health-steps-to-km",
    name: "Steps to kilometers",
    cat: "Health",
    desc: "Turn step count into distance. Add height in cm for a better estimate.",
    kw: "steps to km distance walking calculator stride",
    hint: "steps, height cm (optional) — e.g. 10000, 175",
    run: (i) => {
      const p = i.split(/[;,\n]+/).map((x) => x.trim()).filter(Boolean);
      const steps = num(p[0], "a number of steps");
      if (steps < 0) throw new Error("Steps cannot be negative.");
      const height = p[1] ? num(p[1], "height in cm") : 0;
      if (height < 0) throw new Error("Height cannot be negative.");
      const stride = height > 0 ? (height * 0.415) / 100 : 0.762;
      const km = (steps * stride) / 1000;
      return [
        `Distance: ${fmt(km, 5)} km`,
        `Distance: ${fmt(km / 1.609344, 5)} miles`,
        `Stride used: ${fmt(stride * 100, 4)} cm${height > 0 ? " (from height)" : " (average adult)"}`,
        `Calories burned (rough): ${Math.round(steps * 0.04)} kcal`,
      ].join("\n");
    },
  },
  {
    id: "health-calories-walk",
    name: "Calories burned walking",
    cat: "Health",
    desc: "Estimate calories burned by walking.",
    kw: "calories burned walking calculator steps exercise weight",
    hint: "weight kg, minutes — e.g. 70, 30",
    run: (i) => {
      const [w, mins] = tuple(i, ["weight in kg", "minutes"]);
      if (w <= 0 || mins <= 0) throw new Error("Weight and minutes must be above 0.");
      const kcal = (3.5 * 3.5 * w) / 200 * mins;
      return [
        `Calories burned: about ${Math.round(kcal).toLocaleString()} kcal`,
        "Based on a steady walk (3.5 METs). Speed and hills change the result.",
      ].join("\n");
    },
  },
  {
    id: "health-due-date",
    name: "Pregnancy due date calculator",
    cat: "Health",
    desc: "Estimate the due date from the first day of the last period.",
    kw: "pregnancy due date calculator baby weeks pregnant",
    hint: "First day of last period, e.g. 2026-05-01",
    run: (i) => {
      const lmp = parseDate(i);
      const due = new Date(lmp.getFullYear(), lmp.getMonth(), lmp.getDate() + 280);
      const now = new Date();
      const days = dayDiff(lmp, now);
      const weeksTxt =
        days < 0
          ? "That date is in the future."
          : `Today: about ${Math.floor(days / 7)} weeks and ${days % 7} days pregnant`;
      const left = dayDiff(now, due);
      return [
        `Estimated due date: ${longDate(due)} (${isoDate(due)})`,
        weeksTxt,
        left >= 0 ? `${left} days to go` : `${Math.abs(left)} days past the due date`,
        "",
        "This is an estimate (Naegele's rule, 280 days). Only a doctor can confirm.",
      ].join("\n");
    },
  },
];
