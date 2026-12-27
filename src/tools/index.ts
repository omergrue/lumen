import type { Tool, ToolCat } from "./types";
import { converterTools } from "./converters";
import { textTools } from "./text";
import { developerTools } from "./developer";
import { dateTools } from "./date";
import { mathTools } from "./math";
import { financeTools } from "./finance";
import { healthTools } from "./health";
import { everydayTools } from "./everyday";
import { pcTools } from "./pc";

export const tools: Tool[] = [
  ...converterTools,
  ...textTools,
  ...developerTools,
  ...dateTools,
  ...mathTools,
  ...financeTools,
  ...healthTools,
  ...everydayTools,
  ...pcTools,
];

// Guard against accidental duplicate ids.
const seen = new Set<string>();
for (const t of tools) {
  if (seen.has(t.id)) {
    throw new Error(`Duplicate tool id: ${t.id}`);
  }
  seen.add(t.id);
}

export const toolCount = tools.length;

export function countByCat(cat: ToolCat): number {
  return tools.filter((t) => t.cat === cat).length;
}

export function searchTools(query: string, cat: ToolCat | "All"): Tool[] {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  return tools.filter((t) => {
    if (cat !== "All" && t.cat !== cat) return false;
    if (tokens.length === 0) return true;
    const hay = `${t.name} ${t.cat} ${t.desc} ${t.kw ?? ""}`.toLowerCase();
    return tokens.every((tok) => hay.includes(tok));
  });
}

export type { Tool, ToolCat };
