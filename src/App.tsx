import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Icon, type IconName } from "./icons";
import { Logo } from "./Logo";
import { ToolsView } from "./tools/ToolsView";
import { toolCount } from "./tools";
import { nav, fmtBytes, baseName, dirName, type ViewId } from "./data";

type DiskUsage = { drive: string; total: number; free: number; used: number };
type JunkCategory = { id: string; name: string; detail: string; bytes: number; fileCount: number };
type StartupApp = { id: string; name: string; command: string; scope: "user" | "all"; enabled: boolean };
type DiskTile = { name: string; bytes: number; kind: "dir" | "file" };
type BigFile = { path: string; name: string; bytes: number };
type DupFile = { path: string; bytes: number };
type DupGroup = { id: string; name: string; bytes: number; wastedBytes: number; files: DupFile[] };
type CleanResult = { bytes: number; count: number };
type Toast = { id: number; text: string; undo?: () => void; error?: boolean };

const iconFor: Record<ViewId, IconName> = {
  overview: "home",
  tools: "wrench",
  cleanup: "broom",
  disk: "disk",
  startup: "rocket",
  bigfiles: "file",
  duplicates: "copy",
};

function isDesktop(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

function errText(e: unknown): string {
  if (typeof e === "string") return e;
  if (e && typeof e === "object" && "message" in e) return String((e as { message: unknown }).message);
  return "Something went wrong.";
}

function Pill({ children, tone }: { children: React.ReactNode; tone: "good" | "warn" | "info" | "muted" }) {
  return <span className={`pill pill-${tone}`}>{children}</span>;
}

function Check({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      className={`check ${on ? "check-on" : ""}`}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      role="checkbox"
      aria-checked={on}
      aria-label={label}
    >
      {on && <Icon name="check" size={14} />}
    </button>
  );
}

function Toggle({
  on,
  onClick,
  label,
  disabled,
}: {
  on: boolean;
  onClick: () => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      className={`toggle ${on ? "toggle-on" : ""}`}
      onClick={onClick}
      disabled={disabled}
      role="switch"
      aria-checked={on}
      aria-label={label}
    >
      <span className="toggle-knob" />
    </button>
  );
}

function Spinner({ text }: { text: string }) {
  return (
    <div className="scan-state">
      <span className="spinner" />
      <div>{text}</div>
    </div>
  );
}

function toggleIn(set: React.Dispatch<React.SetStateAction<string[]>>, value: string) {
  set((list) => (list.includes(value) ? list.filter((x) => x !== value) : [...list, value]));
}

export default function App() {
  const [view, setView] = useState<ViewId>("overview");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [toast, setToast] = useState<Toast | null>(null);
  const desktop = isDesktop();
  const preview =
    !desktop && typeof window !== "undefined" && new URLSearchParams(window.location.search).has("preview");

  const [usage, setUsage] = useState<DiskUsage | null>(null);
  const [junk, setJunk] = useState<JunkCategory[] | null>(null);
  const [startup, setStartup] = useState<StartupApp[] | null>(null);
  const [tiles, setTiles] = useState<DiskTile[] | null>(null);
  const [big, setBig] = useState<BigFile[] | null>(null);
  const [dups, setDups] = useState<DupGroup[] | null>(null);
  const [busy, setBusy] = useState<Record<string, boolean>>({});

  const [selectedCleanup, setSelectedCleanup] = useState<string[]>([]);
  const [selectedBig, setSelectedBig] = useState<string[]>([]);
  const [selectedDup, setSelectedDup] = useState<string[]>([]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 7000);
    return () => clearTimeout(t);
  }, [toast]);

  const say = (text: string, undo?: () => void) => setToast({ id: Date.now(), text, undo });
  const sayError = (e: unknown) => setToast({ id: Date.now(), text: errText(e), error: true });

  // ----- loaders -----

  async function loadCore() {
    if (!desktop) return;
    const [u, j, s] = await Promise.allSettled([
      invoke<DiskUsage>("disk_usage"),
      invoke<JunkCategory[]>("scan_junk"),
      invoke<StartupApp[]>("startup_apps"),
    ]);
    if (u.status === "fulfilled") setUsage(u.value);
    if (j.status === "fulfilled") {
      setJunk(j.value);
      setSelectedCleanup(j.value.map((c) => c.id));
    }
    if (s.status === "fulfilled") setStartup(s.value);
    const failed = [u, j, s].find((r) => r.status === "rejected");
    if (failed && failed.status === "rejected") sayError(failed.reason);
  }

  async function rescanJunkAndUsage() {
    const [j, u] = await Promise.all([invoke<JunkCategory[]>("scan_junk"), invoke<DiskUsage>("disk_usage")]);
    setJunk(j);
    setSelectedCleanup(j.map((c) => c.id));
    setUsage(u);
  }

  async function scanDisk() {
    setBusy((b) => ({ ...b, disk: true }));
    try {
      const [t, u] = await Promise.all([invoke<DiskTile[]>("disk_map"), invoke<DiskUsage>("disk_usage")]);
      setTiles(t);
      setUsage(u);
    } catch (e) {
      sayError(e);
    } finally {
      setBusy((b) => ({ ...b, disk: false }));
    }
  }

  async function scanBig() {
    setBusy((b) => ({ ...b, big: true }));
    try {
      const list = await invoke<BigFile[]>("big_files", { minbytes: 100 * 1024 * 1024 });
      setBig(list);
      setSelectedBig([]);
    } catch (e) {
      sayError(e);
    } finally {
      setBusy((b) => ({ ...b, big: false }));
    }
  }

  async function scanDups() {
    setBusy((b) => ({ ...b, dups: true }));
    try {
      const list = await invoke<DupGroup[]>("find_duplicates");
      setDups(list);
      setSelectedDup([]);
    } catch (e) {
      sayError(e);
    } finally {
      setBusy((b) => ({ ...b, dups: false }));
    }
  }

  useEffect(() => {
    void loadCore();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!desktop) return;
    if (view === "disk" && tiles === null && !busy.disk) void scanDisk();
    if (view === "bigfiles" && big === null && !busy.big) void scanBig();
    if (view === "duplicates" && dups === null && !busy.dups) void scanDups();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  // ----- actions -----

  async function runCleanup() {
    const ids = [...selectedCleanup];
    if (ids.length === 0 || busy.clean) return;
    setBusy((b) => ({ ...b, clean: true }));
    try {
      const res = await invoke<CleanResult>("clean_junk", { ids });
      await rescanJunkAndUsage();
      say(`Moved ${fmtBytes(res.bytes)} (${res.count} files) to the Recycle Bin`, async () => {
        try {
          await invoke<number>("undo_trash");
          await rescanJunkAndUsage();
          say("Restored from the Recycle Bin.");
        } catch (e) {
          sayError(e);
        }
      });
    } catch (e) {
      sayError(e);
      await rescanJunkAndUsage().catch(() => {});
    } finally {
      setBusy((b) => ({ ...b, clean: false }));
    }
  }

  async function deleteBig() {
    const paths = [...selectedBig];
    if (paths.length === 0) return;
    try {
      const res = await invoke<CleanResult>("delete_paths", { paths });
      setBig((list) => (list ?? []).filter((f) => !paths.includes(f.path)));
      setSelectedBig([]);
      say(`Moved ${res.count} file${res.count === 1 ? "" : "s"} (${fmtBytes(res.bytes)}) to the Recycle Bin`, async () => {
        try {
          await invoke<number>("undo_trash");
          setBig(null);
          void scanBig();
          say("Restored from the Recycle Bin.");
        } catch (e) {
          sayError(e);
        }
      });
    } catch (e) {
      sayError(e);
    }
  }

  async function deleteDups() {
    const picked = (dups ?? []).filter((g) => selectedDup.includes(g.id));
    if (picked.length === 0) return;
    const paths = picked.flatMap((g) => g.files.slice(1).map((f) => f.path));
    const bytes = picked.reduce((s, g) => s + g.wastedBytes, 0);
    try {
      const res = await invoke<CleanResult>("delete_paths", { paths });
      setDups((list) => (list ?? []).filter((g) => !selectedDup.includes(g.id)));
      setSelectedDup([]);
      say(`Removed ${res.count} extra copies. You get back ${fmtBytes(bytes)}.`, async () => {
        try {
          await invoke<number>("undo_trash");
          setDups(null);
          void scanDups();
          say("Restored from the Recycle Bin.");
        } catch (e) {
          sayError(e);
        }
      });
    } catch (e) {
      sayError(e);
    }
  }

  async function toggleStartup(a: StartupApp) {
    try {
      const list = await invoke<StartupApp[]>("set_startup", {
        name: a.name,
        command: a.command,
        scope: a.scope,
        enable: !a.enabled,
      });
      setStartup(list);
    } catch (e) {
      sayError(e);
    }
  }

  // ----- derived -----

  const titles: Record<ViewId, string> = {
    overview: "Overview",
    tools: "Tools",
    cleanup: "Smart Cleanup",
    disk: "Disk Map",
    startup: "Startup Apps",
    bigfiles: "Big Files",
    duplicates: "Duplicates",
  };
  const page = nav.find((n) => n.id === view)!;

  // Cleanup view scans any junk left out after earlier runs
  useEffect(() => {
    if (view === "cleanup" && desktop && junk === null && !busy.clean) void loadCore();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  const junkBytes = (junk ?? []).reduce((s, c) => s + c.bytes, 0);
  const selectedCleanupBytes = (junk ?? [])
    .filter((c) => selectedCleanup.includes(c.id))
    .reduce((s, c) => s + c.bytes, 0);

  const startupCount = (startup ?? []).length;
  const userEnabled = (startup ?? []).filter((a) => a.scope === "user" && a.enabled).length;
  const turnedOff = (startup ?? []).filter((a) => !a.enabled).length;

  const bigBytesSelected = (big ?? []).filter((f) => selectedBig.includes(f.path)).reduce((s, f) => s + f.bytes, 0);

  const dupWasted = (dups ?? []).reduce((s, g) => s + g.wastedBytes, 0);
  const totalBytes = usage?.total ?? 0;
  const freeBytes = usage?.free ?? 0;
  const usedPct = totalBytes > 0 ? Math.round(((totalBytes - freeBytes) / totalBytes) * 100) : 0;

  const topTiles = (tiles ?? []).slice(0, 6);
  const tileTotal = topTiles.reduce((s, t) => s + t.bytes, 0) + freeBytes;
  const shades = ["t1", "t2", "t3", "t4", "t5", "t6"];

  if (!desktop && !preview) {
    return (
      <div className="desktop-only">
        <Logo size={56} />
        <h1>Lumen is a desktop app</h1>
        <p>
          This page is only the window view. Open the real app on your PC with <code>npm run tauri dev</code>, or build it
          with <code>npm run tauri build</code>.
        </p>
      </div>
    );
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <Logo size={36} />
          <div>
            <div className="brand-name">Lumen</div>
            <div className="brand-tag">Your PC, lighter.</div>
          </div>
        </div>

        <nav className="nav">
          {nav.map((n) => (
            <button
              key={n.id}
              className={`nav-item ${view === n.id ? "nav-active" : ""}`}
              onClick={() => setView(n.id)}
            >
              <Icon name={iconFor[n.id]} size={19} />
              <span>{n.label}</span>
              {n.id === "cleanup" && junkBytes > 0 && <em className="nav-badge">{fmtBytes(junkBytes)}</em>}
              {n.id === "duplicates" && dups !== null && dupWasted > 0 && (
                <em className="nav-badge">{fmtBytes(dupWasted)}</em>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div className="trust">
            <Icon name="shield" size={18} />
            <div>
              <div className="trust-title">No telemetry. No ads.</div>
              <div className="trust-sub">Every change can be undone.</div>
            </div>
          </div>
          <button className="theme-btn" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
            <Icon name={theme === "dark" ? "sun" : "moon"} size={18} />
            <span>{theme === "dark" ? "Light theme" : "Dark theme"}</span>
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <h1>{titles[view]}</h1>
            <p>{page.hint}</p>
          </div>
          <div className="topbar-right">
            <span className="real-pill">
              <span className="real-dot" /> Live on this PC
            </span>
            <button className="btn btn-primary" onClick={() => setView("cleanup")}>
              <Icon name="search" size={18} />
              Smart Scan
            </button>
          </div>
        </header>

        <div className="content">
          {/* ---------------- OVERVIEW ---------------- */}
          {view === "overview" && (
            <>
              <section className="hero">
                <div className="hero-left">
                  <div className="hero-kicker">
                    <span className="live-dot" />
                    {junk === null ? "Scanning your PC" : junkBytes > 0 ? "Your PC has room to breathe" : "Your PC is clean"}
                  </div>
                  <h2>
                    {junk === null ? (
                      "Looking for junk files…"
                    ) : junkBytes > 0 ? (
                      <>
                        You can free <span className="accent">{fmtBytes(junkBytes)}</span> right now.
                      </>
                    ) : (
                      "Nothing to clean right now."
                    )}
                  </h2>
                  <p>
                    {junk === null
                      ? "Lumen is checking temp files, browser caches, old installers and crash dumps."
                      : `${junkBytes > 0 ? fmtBytes(junkBytes) + " of junk files found." : "No junk files found."} ${
                          startupCount > 0 ? `${startupCount} app${startupCount === 1 ? "" : "s"} start with Windows.` : ""
                        } Nothing is touched until you say so.`}
                  </p>
                  <div className="hero-actions">
                    <button className="btn btn-primary btn-lg" onClick={() => setView("cleanup")}>
                      <Icon name="broom" size={19} />
                      Review cleanup
                    </button>
                    <button className="btn btn-ghost btn-lg" onClick={() => setView("startup")}>
                      <Icon name="rocket" size={19} />
                      Check startup
                    </button>
                    <button className="btn btn-ghost btn-lg" onClick={() => setView("tools")}>
                      <Icon name="wrench" size={19} />
                      {toolCount} tools
                    </button>
                  </div>
                </div>
                <div className="hero-right">
                  <div className="ring" style={{ ["--pct" as string]: `${usedPct}%` }}>
                    <div className="ring-inner">
                      <div className="ring-num">{usage ? fmtBytes(freeBytes) : "—"}</div>
                      <div className="ring-label">free</div>
                    </div>
                  </div>
                  <div className="ring-sub">
                    {usage ? `${usage.drive} · ${usedPct}% used` : "Reading drive info…"}
                  </div>
                </div>
              </section>

              <div className="cards">
                <button className="card" onClick={() => setView("cleanup")}>
                  <div className="card-icon ic-green">
                    <Icon name="broom" size={22} />
                  </div>
                  <div className="card-num">{junk === null ? "…" : fmtBytes(junkBytes)}</div>
                  <div className="card-label">Junk to remove</div>
                  <div className="card-link">
                    Open Smart Cleanup <Icon name="arrow" size={15} />
                  </div>
                </button>
                <button className="card" onClick={() => setView("disk")}>
                  <div className="card-icon ic-blue">
                    <Icon name="disk" size={22} />
                  </div>
                  <div className="card-num">{usage ? fmtBytes(usage.used) : "…"}</div>
                  <div className="card-label">Used on your C: drive</div>
                  <div className="card-link">
                    Open Disk Map <Icon name="arrow" size={15} />
                  </div>
                </button>
                <button className="card" onClick={() => setView("startup")}>
                  <div className="card-icon ic-amber">
                    <Icon name="rocket" size={22} />
                  </div>
                  <div className="card-num">{startup === null ? "…" : `${startupCount}`}</div>
                  <div className="card-label">Apps that start with Windows</div>
                  <div className="card-link">
                    Open Startup Apps <Icon name="arrow" size={15} />
                  </div>
                </button>
                <button className="card" onClick={() => setView("duplicates")}>
                  <div className="card-icon ic-violet">
                    <Icon name="copy" size={22} />
                  </div>
                  <div className="card-num">{dups === null ? "Scan" : fmtBytes(dupWasted)}</div>
                  <div className="card-label">{dups === null ? "Find duplicate files" : "Wasted by duplicate files"}</div>
                  <div className="card-link">
                    Open Duplicates <Icon name="arrow" size={15} />
                  </div>
                </button>
              </div>

              <div className="two-col">
                <section className="panel">
                  <div className="panel-head">
                    <div>
                      <h2>How the tools work</h2>
                      <p>Plain facts. No scores, no tricks.</p>
                    </div>
                  </div>
                  <ul className="promise">
                    <li>
                      <Icon name="check" size={16} /> Smart Cleanup removes only known junk: temp files, caches, old
                      installers, thumbnails and crash dumps.
                    </li>
                    <li>
                      <Icon name="check" size={16} /> Removed files go to the Windows Recycle Bin. Undo puts them back.
                    </li>
                    <li>
                      <Icon name="check" size={16} /> Startup Apps edits only your own Windows startup entries. Lumen
                      keeps a backup so you can turn them on again.
                    </li>
                    <li>
                      <Icon name="check" size={16} /> Duplicates are matched by file content, not by name. The first
                      copy always stays.
                    </li>
                  </ul>
                </section>

                <section className="panel">
                  <div className="panel-head">
                    <div>
                      <h2>Our promise</h2>
                      <p>What Lumen will never do.</p>
                    </div>
                  </div>
                  <ul className="promise">
                    <li>
                      <Icon name="check" size={16} /> No fake "errors found" numbers
                    </li>
                    <li>
                      <Icon name="check" size={16} /> No registry cleaning. It gives no speed.
                    </li>
                    <li>
                      <Icon name="check" size={16} /> No ads, no upsells, no telemetry
                    </li>
                    <li>
                      <Icon name="check" size={16} /> Every change can be undone
                    </li>
                  </ul>
                </section>
              </div>
            </>
          )}

          {/* ---------------- TOOLS ---------------- */}
          {view === "tools" && <ToolsView />}

          {/* ---------------- CLEANUP ---------------- */}
          {view === "cleanup" && (
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Safe to remove</h2>
                  <p>Real scan of your PC. Nothing leaves your PC until you press Clean.</p>
                </div>
                {junk !== null && junk.length > 0 && (
                  <button
                    className="btn btn-ghost"
                    onClick={() =>
                      setSelectedCleanup(selectedCleanup.length === junk.length ? [] : junk.map((c) => c.id))
                    }
                  >
                    {selectedCleanup.length === junk.length ? "Clear selection" : "Select all"}
                  </button>
                )}
              </div>

              {junk === null || busy.clean ? (
                <Spinner text={busy.clean ? "Moving files to the Recycle Bin…" : "Scanning temp files, caches and downloads…"} />
              ) : junk.length === 0 ? (
                <div className="empty">
                  <div className="empty-icon">
                    <Icon name="check" size={26} />
                  </div>
                  <h3>All clean</h3>
                  <p>Lumen found nothing to remove. Check back after a few days of normal use.</p>
                </div>
              ) : (
                <div className="rows">
                  {junk.map((c) => {
                    const on = selectedCleanup.includes(c.id);
                    return (
                      <div key={c.id} className="row" onClick={() => toggleIn(setSelectedCleanup, c.id)}>
                        <Check
                          on={on}
                          onClick={() => toggleIn(setSelectedCleanup, c.id)}
                          label={`Select ${c.name}`}
                        />
                        <div className="row-main">
                          <div className="row-title">{c.name}</div>
                          <div className="row-sub">
                            {c.detail} · {c.fileCount.toLocaleString()} files
                          </div>
                        </div>
                        <Pill tone="good">Safe</Pill>
                        <div className="row-size">{fmtBytes(c.bytes)}</div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="actionbar">
                <div>
                  <div className="action-total">{fmtBytes(selectedCleanupBytes)} selected</div>
                  <div className="action-sub">Moves to the Windows Recycle Bin. Undo puts the files back.</div>
                </div>
                <button
                  className="btn btn-primary"
                  disabled={selectedCleanup.length === 0 || busy.clean}
                  onClick={runCleanup}
                >
                  <Icon name="broom" size={18} />
                  Clean {fmtBytes(selectedCleanupBytes)}
                </button>
              </div>
            </section>
          )}

          {/* ---------------- DISK MAP ---------------- */}
          {view === "disk" && (
            <section className="panel">
              <div className="usage-head">
                <div>
                  <div className="muted">{usage?.drive ?? "Local Disk (C:)"}</div>
                  <div className="usage-num">
                    {usage ? fmtBytes(usage.free) : "—"} <span>free of {usage ? fmtBytes(usage.total) : "—"}</span>
                  </div>
                </div>
                <div className="usage-bar">
                  <div className="usage-used" style={{ width: `${usedPct}%` }} />
                </div>
              </div>

              {tiles === null || busy.disk ? (
                <Spinner text="Measuring every folder on C: … this can take a minute." />
              ) : tiles.length === 0 ? (
                <div className="empty">
                  <h3>Could not read the drive</h3>
                  <p>Windows did not let Lumen look at C:. Try again as administrator.</p>
                </div>
              ) : (
                <>
                  <div className="treemap">
                    {topTiles.map((t, i) => (
                      <div
                        key={t.name}
                        className={`tile tile-${shades[i] ?? "t5"} ${t.kind === "file" ? "tile-file" : ""}`}
                        style={{ flexGrow: Math.max(t.bytes, 1) / Math.max(tileTotal, 1) }}
                      >
                        <div className="tile-name">{t.name}</div>
                        <div className="tile-size">{fmtBytes(t.bytes)}</div>
                      </div>
                    ))}
                    {freeBytes > 0 && (
                      <div className="tile tile-free" style={{ flexGrow: freeBytes / Math.max(tileTotal, 1) }}>
                        <div className="tile-name">Free space</div>
                        <div className="tile-size">{fmtBytes(freeBytes)}</div>
                      </div>
                    )}
                  </div>

                  <div className="disk-list">
                    {tiles.slice(0, 10).map((t, i) => (
                      <div key={t.name} className="disk-row">
                        <span className={`disk-dot disk-dot-${i < 6 ? i + 1 : 6}`} />
                        <div className="row-main">
                          <div className="row-title">{t.name}</div>
                          <div className="row-sub">{t.kind === "dir" ? "Folder" : "File"}</div>
                        </div>
                        <div className="row-size">{fmtBytes(t.bytes)}</div>
                      </div>
                    ))}
                  </div>
                  <p className="note">
                    Tile size matches the real space each folder uses. System folders with restricted access are skipped.
                  </p>
                </>
              )}
            </section>
          )}

          {/* ---------------- STARTUP ---------------- */}
          {view === "startup" && (
            <section className="panel">
              <div className="stat-strip">
                <div className="stat">
                  <div className="stat-num">{startup === null ? "…" : startupCount}</div>
                  <div className="stat-label">apps start with Windows</div>
                </div>
                <div className="stat">
                  <div className="stat-num">{startup === null ? "…" : userEnabled}</div>
                  <div className="stat-label">your entries turned on</div>
                </div>
                <div className="stat">
                  <div className="stat-num good">{startup === null ? "…" : turnedOff}</div>
                  <div className="stat-label">entries turned off by you</div>
                </div>
              </div>

              {startup === null ? (
                <Spinner text="Reading the Windows startup list…" />
              ) : startup.length === 0 ? (
                <div className="empty">
                  <h3>No startup apps</h3>
                  <p>Nothing is set to start with Windows.</p>
                </div>
              ) : (
                <div className="rows">
                  {startup.map((a) => (
                    <div key={a.id} className="row row-static">
                      <div className="app-icon">{a.name.charAt(0).toUpperCase()}</div>
                      <div className="row-main">
                        <div className="row-title">{a.name}</div>
                        <div className="row-sub" title={a.command}>
                          {a.command}
                        </div>
                      </div>
                      {a.scope === "all" && <Pill tone="muted">All users</Pill>}
                      {!a.enabled && <Pill tone="warn">Off</Pill>}
                      <Toggle
                        on={a.enabled}
                        disabled={a.scope === "all"}
                        label={a.enabled ? `Turn off ${a.name} at startup` : `Turn on ${a.name} at startup`}
                        onClick={() => toggleStartup(a)}
                      />
                    </div>
                  ))}
                </div>
              )}
              <div className="actionbar">
                <div>
                  <div className="action-total">Changes apply at the next sign-in</div>
                  <div className="action-sub">
                    Lumen edits only your own startup entries and keeps a backup. "All users" entries need
                    administrator rights.
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ---------------- BIG FILES ---------------- */}
          {view === "bigfiles" && (
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Files over 100 MB</h2>
                  <p>Real scan of your user folder, sorted by size.</p>
                </div>
                {big !== null && !busy.big && (
                  <button className="btn btn-ghost" onClick={() => void scanBig()}>
                    <Icon name="search" size={16} />
                    Scan again
                  </button>
                )}
              </div>
              {big === null || busy.big ? (
                <Spinner text="Looking for files over 100 MB in your user folder…" />
              ) : big.length === 0 ? (
                <div className="empty">
                  <div className="empty-icon">
                    <Icon name="check" size={26} />
                  </div>
                  <h3>No big files</h3>
                  <p>No file over 100 MB in your user folder.</p>
                </div>
              ) : (
                <div className="rows">
                  {big.map((f) => {
                    const on = selectedBig.includes(f.path);
                    return (
                      <div key={f.path} className="row" onClick={() => toggleIn(setSelectedBig, f.path)}>
                        <Check on={on} onClick={() => toggleIn(setSelectedBig, f.path)} label={`Select ${f.name}`} />
                        <div className="file-icon">
                          <Icon name="file" size={18} />
                        </div>
                        <div className="row-main">
                          <div className="row-title">{f.name}</div>
                          <div className="row-sub" title={f.path}>
                            {dirName(f.path)}
                          </div>
                        </div>
                        <div className="row-size">{fmtBytes(f.bytes)}</div>
                      </div>
                    );
                  })}
                </div>
              )}
              <div className="actionbar">
                <div>
                  <div className="action-total">{fmtBytes(bigBytesSelected)} selected</div>
                  <div className="action-sub">Goes to the Windows Recycle Bin. Undo is one click.</div>
                </div>
                <button className="btn btn-danger" disabled={selectedBig.length === 0} onClick={deleteBig}>
                  Move to Recycle Bin
                </button>
              </div>
            </section>
          )}

          {/* ---------------- DUPLICATES ---------------- */}
          {view === "duplicates" && (
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Identical files</h2>
                  <p>Real scan of Desktop, Documents, Downloads, Pictures, Music and Videos. Files over 1 MB.</p>
                </div>
                {dups !== null && !busy.dups ? (
                  <div className="dup-total">{fmtBytes(dupWasted)} can be freed</div>
                ) : null}
              </div>

              {dups === null || busy.dups ? (
                <Spinner text="Reading and comparing files. Larger folders take longer." />
              ) : dups.length === 0 ? (
                <div className="empty">
                  <div className="empty-icon">
                    <Icon name="check" size={26} />
                  </div>
                  <h3>No duplicates</h3>
                  <p>You have one copy of every file in your folders.</p>
                </div>
              ) : (
                <>
                  <div className="dup-list">
                    {dups.map((g) => {
                      const on = selectedDup.includes(g.id);
                      return (
                        <div key={g.id} className={`dup-group ${on ? "dup-on" : ""}`}>
                          <div className="dup-head" onClick={() => toggleIn(setSelectedDup, g.id)}>
                            <Check
                              on={on}
                              onClick={() => toggleIn(setSelectedDup, g.id)}
                              label={`Select extra copies of ${g.name}`}
                            />
                            <div className="row-main">
                              <div className="row-title">
                                {g.name} · {g.files.length} copies
                              </div>
                              <div className="row-sub">
                                {fmtBytes(g.bytes)} each · select to remove {g.files.length - 1} extra
                              </div>
                            </div>
                            <div className="row-size">{fmtBytes(g.wastedBytes)} back</div>
                          </div>
                          <div className="dup-files">
                            {g.files.map((f, i) => (
                              <div key={f.path} className="dup-file">
                                <Icon name="file" size={14} />
                                <span className="dup-path" title={f.path}>
                                  {f.path}
                                </span>
                                {i === 0 ? <Pill tone="good">Keep</Pill> : <Pill tone="warn">Extra copy</Pill>}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="actionbar">
                    <div>
                      <div className="action-total">First copy always stays</div>
                      <div className="action-sub">Extra copies go to the Windows Recycle Bin. Undo is one click.</div>
                    </div>
                    <button className="btn btn-danger" disabled={selectedDup.length === 0} onClick={deleteDups}>
                      Remove extra copies ({selectedDup.length})
                    </button>
                  </div>
                </>
              )}
            </section>
          )}
        </div>
      </main>

      {toast && (
        <div className={`toast ${toast.error ? "toast-error" : ""}`} key={toast.id}>
          <Icon name={toast.error ? "shield" : "check"} size={18} />
          <span>{toast.text}</span>
          {toast.undo && (
            <button className="toast-undo" onClick={() => toast.undo?.()}>
              <Icon name="undo" size={15} />
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
