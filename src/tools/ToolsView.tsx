import { useEffect, useMemo, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { Icon } from "../icons";
import { Logo } from "../Logo";
import { categories, type Tool, type ToolCat } from "./types";
import { countByCat, searchTools, toolCount } from "./index";
import { catIcon, toolIcon } from "./icons";

function errText(e: unknown): string {
  if (typeof e === "string") return e;
  if (e && typeof e === "object" && "message" in e) return String((e as { message: unknown }).message);
  return "Something went wrong.";
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the old way
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function ToolsView() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<ToolCat | "All">("All");
  const [active, setActive] = useState<Tool | null>(null);
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<number | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const list = useMemo(() => searchTools(q, cat), [q, cat]);

  async function runTool(t: Tool, value: string) {
    setBusy(true);
    setError("");
    setOutput("");
    setCopied(false);
    try {
      const out = t.pc
        ? await invoke<string>("pc_tool", { action: t.pc, arg: t.pcArg ?? "" })
        : await t.run!(value);
      setOutput(out);
    } catch (e) {
      setError(errText(e));
    } finally {
      setBusy(false);
    }
  }

  function openTool(t: Tool) {
    setActive(t);
    setInput("");
    setOutput("");
    setError("");
    setCopied(false);
    if (t.pc) {
      void runTool(t, "");
    } else {
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }

  useEffect(() => {
    return () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
    };
  }, []);

  async function copy() {
    if (!output) return;
    const ok = await copyText(output);
    if (ok) {
      setCopied(true);
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(false), 1800);
    } else {
      setError("Could not copy. Select the text and press Ctrl+C.");
    }
  }

  // ---------------- detail view ----------------
  if (active) {
    const t = active;
    const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        if (!busy) void runTool(t, input);
      }
    };
    return (
      <section className="panel tool-detail">
        <button className="tool-back" onClick={() => setActive(null)}>
          <Icon name="back" size={16} />
          All tools
        </button>

        <div className="tool-detail-head">
          <div className="tool-detail-title">
            <span className="tool-logo tool-logo-lg">
              <Icon name={toolIcon(t)} size={28} />
            </span>
            <div>
              <div className="tool-cat-tag">{t.cat}</div>
              <h2>{t.name}</h2>
              <p>{t.desc}</p>
            </div>
          </div>
          <span className="real-pill">
            <span className="real-dot" /> {t.pc ? "Runs on this PC" : "Works offline"}
          </span>
        </div>

        {t.pc ? (
          <p className="tool-note">
            This tool runs a real action on your Windows PC. It opens or reads only — it does not change your files or
            settings.
          </p>
        ) : (
          <>
            <label className="tool-label" htmlFor="tool-input">
              Input
            </label>
            <textarea
              id="tool-input"
              ref={inputRef}
              className="tool-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKey}
              placeholder={t.hint ?? "Type or paste here"}
              spellCheck={false}
              rows={4}
            />
            <div className="tool-actions">
              <button className="btn btn-primary" disabled={busy} onClick={() => void runTool(t, input)}>
                <Icon name="play" size={16} />
                {busy ? "Working…" : "Run"}
              </button>
              <span className="tool-kbd">or press Ctrl + Enter</span>
              {t.hint && <span className="tool-hint">Example: {t.hint}</span>}
            </div>
          </>
        )}

        {t.pc && (
          <div className="tool-actions">
            <button className="btn btn-primary" disabled={busy} onClick={() => void runTool(t, "")}>
              <Icon name="play" size={16} />
              {busy ? "Working…" : "Run again"}
            </button>
          </div>
        )}

        {busy && !t.pc && (
          <div className="scan-state tool-busy">
            <span className="spinner" />
            <div>Working…</div>
          </div>
        )}

        {error && (
          <div className="tool-error" role="alert">
            <strong>Could not run this tool.</strong>
            <span>{error}</span>
          </div>
        )}

        {output && (
          <div className="tool-result">
            <div className="tool-result-head">
              <span>Result</span>
              <button className="btn btn-ghost tool-copy" onClick={() => void copy()}>
                <Icon name="copy" size={15} />
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <pre className="tool-pre">{output}</pre>
          </div>
        )}
      </section>
    );
  }

  // ---------------- catalog view ----------------
  return (
    <>
      <section className="panel tools-hero">
        <div className="tools-hero-art" aria-hidden="true">
          <Logo size={300} />
        </div>
        <div className="tools-hero-head">
          <div>
            <div className="hero-kicker">
              <span className="live-dot" />
              {toolCount} tools · offline · free
            </div>
            <h2>
              Every small tool you need.
              <br />
              <span className="tools-hero-dim">One window. No clutter.</span>
            </h2>
            <p>
              Converters, text tools, calculators and Windows shortcuts. Everything runs on your PC. Nothing is sent to
              the internet.
            </p>
          </div>
          <div className="tools-stats">
            <div className="tools-stat">
              <strong>{toolCount}</strong>
              <span>tools</span>
            </div>
            <div className="tools-stat">
              <strong>{categories.length - 1}</strong>
              <span>groups</span>
            </div>
            <div className="tools-stat">
              <strong>0</strong>
              <span>bytes sent</span>
            </div>
          </div>
        </div>
        <div className="tools-search-wrap">
          <Icon name="search" size={19} />
          <input
            className="tools-search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search tools, like “cm to inches”, “json”, “bmi”, “temp folder”…"
            spellCheck={false}
            aria-label="Search tools"
          />
          {q && (
            <button className="tools-clear" onClick={() => setQ("")} aria-label="Clear search">
              Clear
            </button>
          )}
        </div>
        <div className="chips">
          {categories.map((c) => (
            <button
              key={c}
              className={`chip ${cat === c ? "chip-on" : ""}`}
              onClick={() => setCat(c)}
            >
              <Icon name={catIcon(c)} size={14} />
              {c}
              <span className="chip-count">{c === "All" ? toolCount : countByCat(c)}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="panel tools-list-panel">
        <div className="panel-head">
          <div>
            <h2>{q || cat !== "All" ? `Found ${list.length} tool${list.length === 1 ? "" : "s"}` : "All tools"}</h2>
            <p>Click a tool to open it.</p>
          </div>
        </div>
        {list.length === 0 ? (
          <div className="empty">
            <h3>No tools match “{q}”</h3>
            <p>Try a shorter word, or pick another category.</p>
          </div>
        ) : (
          <div className="tools-grid">
            {list.map((t) => (
              <button key={t.id} className={`tool-card ${t.pc ? "tool-card-pc" : ""}`} onClick={() => openTool(t)}>
                <span className="tool-card-top">
                  <span className="tool-logo">
                    <Icon name={toolIcon(t)} size={19} />
                  </span>
                  <span className="tool-card-cat">{t.cat}</span>
                  <span className="tool-card-arrow">
                    <Icon name="arrow" size={15} />
                  </span>
                </span>
                <span className="tool-card-name">{t.name}</span>
                <span className="tool-card-desc">{t.desc}</span>
              </button>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
