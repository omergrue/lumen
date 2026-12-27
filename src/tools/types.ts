export type ToolCat =
  | "Converters"
  | "Text"
  | "Developer"
  | "Date & Time"
  | "Math"
  | "Finance"
  | "Health"
  | "Everyday"
  | "PC";

export type Tool = {
  id: string;
  name: string;
  cat: ToolCat;
  desc: string;
  kw?: string;
  hint?: string;
  run?: (input: string) => string | Promise<string>;
  /** Backend action for Windows PC tools (runs through pc_tool). */
  pc?: string;
  pcArg?: string;
};

export const categories: (ToolCat | "All")[] = [
  "All",
  "Converters",
  "Text",
  "Developer",
  "Date & Time",
  "Math",
  "Finance",
  "Health",
  "Everyday",
  "PC",
];
