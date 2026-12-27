export type ViewId = "overview" | "tools" | "cleanup" | "disk" | "startup" | "bigfiles" | "duplicates";

export const nav: { id: ViewId; label: string; hint: string }[] = [
  { id: "overview", label: "Overview", hint: "Your PC at a glance" },
  { id: "tools", label: "Tools", hint: "Everyday converters, calculators and PC shortcuts" },
  { id: "cleanup", label: "Smart Cleanup", hint: "Find junk, preview, remove safely" },
  { id: "disk", label: "Disk Map", hint: "See what fills your drive" },
  { id: "startup", label: "Startup Apps", hint: "Control what runs at boot" },
  { id: "bigfiles", label: "Big Files", hint: "Find files over 100 MB" },
  { id: "duplicates", label: "Duplicates", hint: "Find identical files by content" },
];

export function fmtBytes(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)} GB`;
  if (n >= 1e6) return `${Math.round(n / 1e6)} MB`;
  if (n >= 1e3) return `${Math.round(n / 1e3)} KB`;
  return `${n} B`;
}

export function baseName(path: string): string {
  const parts = path.split(/[\\/]/);
  return parts[parts.length - 1] || path;
}

export function dirName(path: string): string {
  const idx = Math.max(path.lastIndexOf("\\"), path.lastIndexOf("/"));
  return idx > 0 ? path.slice(0, idx) : path;
}
