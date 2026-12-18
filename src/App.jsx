import { useEffect, useState } from "react";
import { sampleResume, emptyResume, loadState, saveState } from "./data.js";
import Editor from "./Editor.jsx";
import Preview, { TemplateThumbs, TEMPLATES } from "./Preview.jsx";

// Swatches chosen so white on-accent text clears WCAG AA (≥4.5:1);
// #047857 replaces emerald-600, which fails at 3.77:1.
const ACCENT_SWATCHES = ["#2563EB", "#047857", "#DC2626", "#7C3AED", "#1E3A5F", "#0F172A"];

const initial = loadState();

function DocIcon() {
  return (
    <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
      />
    </svg>
  );
}

function PrinterIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0110.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0l.229 2.523a1.125 1.125 0 01-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0h1.091A2.25 2.25 0 0021 15.75V9.456c0-1.081-.768-2.015-1.837-2.175a48.055 48.055 0 00-1.913-.247M6.34 18H5.25A2.25 2.25 0 013 15.75V9.456c0-1.081.768-2.015 1.837-2.175a48.041 48.041 0 011.913-.247m10.5 0a48.536 48.536 0 00-10.5 0m10.5 0V3.375c0-.621-.504-1.125-1.125-1.125h-8.25c-.621 0-1.125.504-1.125 1.125v3.659M18 10.5h.008v.008H18V10.5z"
      />
    </svg>
  );
}

export default function App() {
  const [resume, setResume] = useState(initial.resume);
  const [templateId, setTemplateId] = useState(TEMPLATES.some((t) => t.id === initial.templateId) ? initial.templateId : "classic");
  const [accent, setAccent] = useState(initial.accent);
  const [scale, setScale] = useState(initial.scale);
  const [margin, setMargin] = useState(initial.margin);
  const [pages, setPages] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => saveState({ resume, templateId, accent, scale, margin }), 400);
    return () => clearTimeout(t);
  }, [resume, templateId, accent, scale, margin]);

  useEffect(() => {
    history.replaceState(null, "", `#tpl=${templateId}&scale=${scale}`);
  }, [templateId, scale]);

  const setField = (k, v) => setResume((r) => ({ ...r, [k]: v }));
  const updateList = (listKey, i, k, v) =>
    setResume((r) => ({
      ...r,
      [listKey]: r[listKey].map((item, j) => (j === i ? { ...item, [k]: v } : item)),
    }));
  const addToList = (listKey, item) => setResume((r) => ({ ...r, [listKey]: [...r[listKey], item] }));
  const removeFromList = (listKey, i) =>
    setResume((r) => ({ ...r, [listKey]: r[listKey].filter((_, j) => j !== i) }));
  const moveInList = (listKey, i, dir) =>
    setResume((r) => {
      const j = i + dir;
      if (j < 0 || j >= r[listKey].length) return r;
      const copy = [...r[listKey]];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return { ...r, [listKey]: copy };
    });

  const loadSample = () => setResume(sampleResume);
  const reset = () => {
    if (confirm("Reset all resume data? This cannot be undone.")) setResume(emptyResume);
  };

  const ghostBtn =
    "inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium cursor-pointer transition duration-200 hover:bg-[var(--color-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-ring)]";

  return (
    <div className="h-screen flex flex-col">
      <header className="h-14 shrink-0 bg-white border-b border-[var(--color-border)] flex items-center justify-between px-4 print:hidden">
        <div className="flex items-center gap-2 text-[var(--color-primary)]">
          <DocIcon />
          <span className="font-semibold text-base">Resume Builder</span>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={loadSample} className={`${ghostBtn} text-[var(--color-foreground)]`}>
            Load sample
          </button>
          <button type="button" onClick={reset} className={`${ghostBtn} text-[var(--color-destructive)]`}>
            Reset
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-md bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white cursor-pointer transition duration-200 hover:bg-[#16304f]"
          >
            <PrinterIcon />
            Download PDF
          </button>
        </div>
      </header>

      <div className="shrink-0 bg-white border-b border-[var(--color-border)] flex items-center gap-3 print:hidden">
        <TemplateThumbs data={resume} accent={accent} templateId={templateId} scale={scale} margin={margin} onSelect={setTemplateId} />
        <div className="shrink-0 flex items-center gap-3 pr-2 pl-3 border-l border-[var(--color-border)]">
          <label
            htmlFor="size-scale"
            className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)] cursor-pointer"
          >
            Text size
          </label>
          <input
            id="size-scale"
            type="range"
            min="85"
            max="110"
            step="5"
            value={scale}
            onChange={(e) => setScale(Number(e.target.value))}
            title="Scales resume text only (85–110%); margins and layout stay fixed"
            className="w-28 cursor-pointer accent-[var(--color-primary)]"
          />
          <span className="text-xs tabular-nums text-[var(--color-muted-foreground)] w-9">{scale}%</span>
          <span
            role="status"
            aria-label={`Resume is about ${pages} printed page${pages > 1 ? "s" : ""}`}
            title="Estimated printed pages at the current text size"
            className={`text-xs font-semibold px-2 py-1 rounded-md whitespace-nowrap ${
              pages === 1
                ? "bg-green-50 text-green-700"
                : pages === 2
                  ? "bg-amber-50 text-amber-700"
                  : "bg-red-50 text-red-700"
            }`}
          >
            {pages} page{pages > 1 ? "s" : ""}
          </span>
        </div>
        <div className="shrink-0 flex items-center gap-2 pr-2 pl-3 border-l border-[var(--color-border)]">
          <label
            htmlFor="page-margin"
            className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)] cursor-pointer"
          >
            Margins
          </label>
          <select
            id="page-margin"
            value={margin}
            onChange={(e) => setMargin(Number(e.target.value))}
            title="Paper margin for printable templates. Sidebar and full-bleed templates keep their designed insets, where the color band acts as the margin."
            className="h-8 cursor-pointer rounded-md border border-[var(--color-border)] bg-white px-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)]"
          >
            <option value={48}>0.5″ narrow</option>
            <option value={72}>0.75″</option>
            <option value={96}>1″ standard</option>
          </select>
        </div>
        <div className="shrink-0 flex items-center gap-2 pr-4 pl-2 border-l border-[var(--color-border)]">
          <label
            htmlFor="accent-custom"
            className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)] cursor-pointer"
          >
            Accent
          </label>
          {ACCENT_SWATCHES.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Set accent color ${c}`}
              title={c}
              onClick={() => setAccent(c)}
              className={`w-6 h-6 rounded-full cursor-pointer transition duration-200 border ${
                accent.toLowerCase() === c.toLowerCase()
                  ? "ring-2 ring-offset-1 ring-[var(--color-ring)] border-white"
                  : "border-black/10 hover:scale-110"
              }`}
              style={{ backgroundColor: c }}
            />
          ))}
          <input
            id="accent-custom"
            type="color"
            value={accent}
            onChange={(e) => setAccent(e.target.value)}
            title="Custom accent color"
            className="w-8 h-8 rounded-md border border-[var(--color-border)] bg-white p-0.5 cursor-pointer"
          />
        </div>
      </div>

      <main className="flex flex-1 min-h-0 flex-col lg:flex-row print:block">
        <div className="lg:w-[400px] lg:shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-[var(--color-border)] overflow-y-auto print:hidden">
          <Editor
            resume={resume}
            setField={setField}
            updateList={updateList}
            addToList={addToList}
            removeFromList={removeFromList}
            moveInList={moveInList}
          />
        </div>
        <Preview data={resume} accent={accent} templateId={templateId} scale={scale} margin={margin} onPagesChange={setPages} />
      </main>
    </div>
  );
}
