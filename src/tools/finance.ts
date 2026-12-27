import type { Tool } from "./types";
import { fmt, money, moneySign, num, tuple } from "./util";

export const financeTools: Tool[] = [
  {
    id: "fin-loan-payment",
    name: "Loan payment calculator",
    cat: "Finance",
    desc: "Monthly payment for a loan with fixed interest.",
    kw: "loan payment calculator monthly interest mortgage car",
    hint: "amount, annual rate %, years — e.g. 20000, 6.5, 5",
    run: (i) => {
      const [p, r, y] = tuple(i, ["loan amount", "interest rate", "years"]);
      if (p <= 0 || y <= 0) throw new Error("Amount and years must be above 0.");
      if (r < 0) throw new Error("The interest rate cannot be negative.");
      const n = Math.round(y * 12);
      const mr = r / 100 / 12;
      const pmt = mr === 0 ? p / n : (p * mr) / (1 - Math.pow(1 + mr, -n));
      const total = pmt * n;
      return [
        `Monthly payment: ${money(pmt)}`,
        `Number of payments: ${n}`,
        `Total paid: ${money(total)}`,
        `Total interest: ${money(total - p)}`,
      ].join("\n");
    },
  },
  {
    id: "fin-compound-interest",
    name: "Compound interest calculator",
    cat: "Finance",
    desc: "Growth of an amount with interest added each year.",
    kw: "compound interest calculator savings investment growth",
    hint: "amount, annual rate %, years — e.g. 5000, 7, 10",
    run: (i) => {
      const [p, r, y] = tuple(i, ["starting amount", "annual rate", "years"]);
      if (p < 0 || y < 0) throw new Error("Amount and years cannot be negative.");
      const final = p * Math.pow(1 + r / 100, y);
      return [
        `Final amount: ${money(final)}`,
        `Interest earned: ${money(final - p)}`,
        `Growth: ${p > 0 ? fmt(((final - p) / p) * 100, 6) : "0"}%`,
        "Interest is added once a year.",
      ].join("\n");
    },
  },
  {
    id: "fin-simple-interest",
    name: "Simple interest calculator",
    cat: "Finance",
    desc: "Interest that is not compounded.",
    kw: "simple interest calculator principal rate time",
    hint: "amount, annual rate %, years — e.g. 5000, 5, 3",
    run: (i) => {
      const [p, r, y] = tuple(i, ["amount", "annual rate", "years"]);
      if (p < 0 || r < 0 || y < 0) throw new Error("Values cannot be negative.");
      const interest = (p * r * y) / 100;
      return `Interest: ${money(interest)}\nTotal: ${money(p + interest)}`;
    },
  },
  {
    id: "fin-savings-goal",
    name: "Savings goal calculator",
    cat: "Finance",
    desc: "How much to save each month to reach a goal.",
    kw: "savings goal calculator monthly deposit save up",
    hint: "goal amount, annual rate %, years — e.g. 10000, 4, 3",
    run: (i) => {
      const [goal, r, y] = tuple(i, ["goal amount", "annual rate", "years"]);
      if (goal <= 0 || y <= 0) throw new Error("Goal and years must be above 0.");
      if (r < 0) throw new Error("The interest rate cannot be negative.");
      const n = Math.round(y * 12);
      const mr = r / 100 / 12;
      const pmt = mr === 0 ? goal / n : (goal * mr) / (Math.pow(1 + mr, n) - 1);
      return [
        `Save each month: ${money(pmt)}`,
        `Months: ${n}`,
        `You put in: ${money(pmt * n)}`,
        `Interest helps with: ${money(goal - pmt * n)}`,
        "Assumes interest is added each month.",
      ].join("\n");
    },
  },
  {
    id: "fin-tip",
    name: "Tip calculator",
    cat: "Finance",
    desc: "Work out a tip and the total bill.",
    kw: "tip calculator restaurant bill gratuity",
    hint: "bill, tip % — e.g. 45.50, 18",
    run: (i) => {
      const [bill, p] = tuple(i, ["bill amount", "tip percent"]);
      if (bill < 0 || p < 0) throw new Error("Values cannot be negative.");
      const tip = (bill * p) / 100;
      return `Tip (${fmt(p)}%): ${money(tip)}\nTotal: ${money(bill + tip)}`;
    },
  },
  {
    id: "fin-split-bill",
    name: "Split a bill",
    cat: "Finance",
    desc: "Divide a bill between people.",
    kw: "split bill calculator share people dinner",
    hint: "bill, people — e.g. 120, 4",
    run: (i) => {
      const [bill, people] = tuple(i, ["bill amount", "number of people"]);
      if (bill < 0 || people < 1) throw new Error("Enter a bill and at least one person.");
      const n = Math.max(1, Math.round(people));
      return `Each person pays: ${money(bill / n)}\nPeople: ${n}`;
    },
  },
  {
    id: "fin-discount",
    name: "Discount price calculator",
    cat: "Finance",
    desc: "Find the sale price after a discount.",
    kw: "discount calculator sale price percent off savings",
    hint: "price, discount % — e.g. 80, 25",
    run: (i) => {
      const [price, p] = tuple(i, ["price", "discount percent"]);
      if (price < 0 || p < 0 || p > 100) throw new Error("Use a price of 0 or more, and a discount from 0 to 100.");
      const save = (price * p) / 100;
      return `Sale price: ${money(price - save)}\nYou save: ${money(save)}`;
    },
  },
  {
    id: "fin-sales-tax",
    name: "Sales tax calculator",
    cat: "Finance",
    desc: "Add sales tax or VAT to a price.",
    kw: "sales tax calculator vat gst add tax price",
    hint: "price, tax % — e.g. 50, 8.25",
    run: (i) => {
      const [price, p] = tuple(i, ["price", "tax percent"]);
      if (price < 0 || p < 0) throw new Error("Values cannot be negative.");
      const tax = (price * p) / 100;
      return `Tax: ${money(tax)}\nTotal with tax: ${money(price + tax)}`;
    },
  },
  {
    id: "fin-profit-margin",
    name: "Profit margin calculator",
    cat: "Finance",
    desc: "Profit and margin from revenue and cost.",
    kw: "profit margin calculator markup revenue cost business",
    hint: "revenue, cost — e.g. 1000, 650",
    run: (i) => {
      const [rev, cost] = tuple(i, ["revenue", "cost"]);
      if (rev <= 0) throw new Error("Revenue must be above 0.");
      const profit = rev - cost;
      return [
        `Profit: ${money(profit)}`,
        `Profit margin: ${fmt((profit / rev) * 100, 6)}%`,
        `Markup on cost: ${cost > 0 ? fmt((profit / cost) * 100, 6) + "%" : "—"}`,
      ].join("\n");
    },
  },
  {
    id: "fin-roi",
    name: "ROI calculator",
    cat: "Finance",
    desc: "Return on investment from gain and cost.",
    kw: "roi return on investment calculator profit",
    hint: "gain, cost — e.g. 1500, 1000",
    run: (i) => {
      const [gain, cost] = tuple(i, ["gain", "cost"]);
      if (cost <= 0) throw new Error("Cost must be above 0.");
      const roi = ((gain - cost) / cost) * 100;
      return `ROI: ${fmt(roi, 6)}%\nProfit: ${money(gain - cost)}\nMoney back per $1: ${fmt(gain / cost, 6)}`;
    },
  },
  {
    id: "fin-cagr",
    name: "CAGR calculator",
    cat: "Finance",
    desc: "Compound annual growth rate from start and end values.",
    kw: "cagr compound annual growth rate calculator investment",
    hint: "start value, end value, years — e.g. 1000, 2000, 5",
    run: (i) => {
      const [a, b, y] = tuple(i, ["start value", "end value", "years"]);
      if (a <= 0 || b < 0 || y <= 0) throw new Error("Start and years must be above 0.");
      const c = (Math.pow(b / a, 1 / y) - 1) * 100;
      return `CAGR: ${fmt(c, 6)}% per year\nTotal growth: ${fmt((b / a - 1) * 100, 6)}%`;
    },
  },
  {
    id: "fin-hourly-to-salary",
    name: "Hourly wage to yearly salary",
    cat: "Finance",
    desc: "Turn an hourly wage into yearly, monthly and weekly pay.",
    kw: "hourly to salary wage yearly annual income calculator",
    hint: "hourly rate, hours per week (default 40) — e.g. 25, 40",
    run: (i) => {
      const p = i.split(/[;,\n]+/).map((x) => x.trim()).filter(Boolean);
      const rate = num(p[0], "an hourly rate");
      const hours = p[1] ? num(p[1], "hours per week") : 40;
      if (rate < 0 || hours < 0 || hours > 168) throw new Error("Check the rate and hours.");
      const year = rate * hours * 52;
      return [
        `Yearly (before tax): ${money(year)}`,
        `Monthly: ${money(year / 12)}`,
        `Bi-weekly: ${money(year / 26)}`,
        `Weekly: ${money(rate * hours)}`,
        `${fmt(hours)} hours per week, 52 weeks.`,
      ].join("\n");
    },
  },
  {
    id: "fin-salary-to-hourly",
    name: "Yearly salary to hourly wage",
    cat: "Finance",
    desc: "Turn a yearly salary into an hourly wage.",
    kw: "salary to hourly wage annual income calculator",
    hint: "yearly salary, hours per week (default 40) — e.g. 60000, 40",
    run: (i) => {
      const p = i.split(/[;,\n]+/).map((x) => x.trim()).filter(Boolean);
      const salary = num(p[0], "a yearly salary");
      const hours = p[1] ? num(p[1], "hours per week") : 40;
      if (salary < 0 || hours <= 0 || hours > 168) throw new Error("Check the salary and hours.");
      return [
        `Hourly: ${money(salary / (hours * 52))}`,
        `Daily (8 hours): ${money(salary / 52 / 5)}`,
        `Weekly: ${money(salary / 52)}`,
        `Monthly: ${money(salary / 12)}`,
        `${fmt(hours)} hours per week, 52 weeks.`,
      ].join("\n");
    },
  },
  {
    id: "fin-inflation",
    name: "Inflation calculator",
    cat: "Finance",
    desc: "See what an amount will be worth after inflation.",
    kw: "inflation calculator purchasing power future value money",
    hint: "amount, inflation rate %, years — e.g. 1000, 3, 10",
    run: (i) => {
      const [amount, r, y] = tuple(i, ["amount", "inflation rate", "years"]);
      if (amount < 0 || y < 0) throw new Error("Amount and years cannot be negative.");
      if (r <= -100) throw new Error("The inflation rate must be above -100%.");
      const future = amount * Math.pow(1 + r / 100, y);
      const power = amount / Math.pow(1 + r / 100, y);
      return [
        `To buy the same things in ${fmt(y)} years, you will need: ${money(future)}`,
        `Today's ${money(amount)} will feel like: ${money(power)}`,
        `Lost buying power: ${money(amount - power)}`,
      ].join("\n");
    },
  },
  {
    id: "fin-break-even",
    name: "Break-even calculator",
    cat: "Finance",
    desc: "How many units to sell to cover your costs.",
    kw: "break even calculator units business fixed cost price",
    hint: "fixed cost, price per unit, cost per unit — e.g. 5000, 25, 10",
    run: (i) => {
      const [fixed, price, cost] = tuple(i, ["fixed cost", "price per unit", "cost per unit"]);
      if (fixed < 0 || price < 0 || cost < 0) throw new Error("Values cannot be negative.");
      if (price <= cost) throw new Error("The price must be above the cost per unit to break even.");
      const units = fixed / (price - cost);
      const n = Math.ceil(units);
      return [
        `Break-even point: ${fmt(units, 6)} units`,
        `You must sell at least: ${n} units`,
        `Revenue at that point: ${money(n * price)}`,
        `Profit per unit: ${money(price - cost)}`,
      ].join("\n");
    },
  },
];

void moneySign;
