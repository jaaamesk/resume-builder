import { useRef } from "react";
import { hasContent } from "./data.js";

// Placeholder tone #6f6b66 clears 4.5:1 on white; the preflight default
// (50%-alpha currentcolor) computes to only ~3.4:1.
const inputClass =
  "h-10 w-full rounded-md border border-[var(--hairline)] bg-white px-3 text-sm text-[var(--ink)] placeholder:text-[#6f6b66] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--spot)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--card)] transition duration-200";

const textareaClass =
  "w-full rounded-md border border-[var(--hairline)] bg-white px-3 py-2 text-sm leading-relaxed text-[var(--ink)] placeholder:text-[#6f6b66] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--spot)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--card)] transition duration-200 resize-y";

const selectClass =
  "h-10 w-full rounded-md border border-[var(--hairline)] bg-white px-2.5 text-sm text-[var(--ink)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--spot)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--card)] transition duration-200";

const labelClass = "block text-[11px] font-medium text-[var(--ink-soft)] mb-1";

const chipBtn =
  "inline-flex items-center justify-center h-10 rounded-md border border-[var(--hairline)] bg-white px-3.5 text-sm font-medium text-[var(--ink)] cursor-pointer transition duration-200 hover:bg-[var(--desk)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--spot)]";

function Section({ title, children }) {
  return (
    <section className="py-5 space-y-3">
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--ink-soft)]">{title}</h3>
      {children}
    </section>
  );
}

function Field({ id, label, children, className = "" }) {
  return (
    <div className={className}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {children}
    </div>
  );
}

function Icon({ path, className = "w-4 h-4" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d={path} />
    </svg>
  );
}

const ICONS = {
  plus: "M12 4.5v15m7.5-7.5h-15",
  x: "M6 18L18 6M6 6l12 12",
  up: "M4.5 15.75l7.5-7.5 7.5 7.5",
  down: "M19.5 8.25l-7.5 7.5-7.5-7.5",
  chevronRight: "M8.25 4.5l7.5 7.5-7.5 7.5",
  chevronDown: "M19.5 8.25l-7.5 7.5-7.5-7.5",
};

function IconButton({ label, onClick, icon, danger = false }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      // 36px visual box; a 2px transparent ring (before pseudo) widens the
      // hit area to 40px without touching the glyph or the 4px row gaps (F8).
      className={`relative inline-flex items-center justify-center w-9 h-9 rounded-md cursor-pointer transition duration-200 before:absolute before:-inset-0.5 before:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--spot)] ${
        danger
          ? "text-[var(--danger)] hover:bg-[rgba(220,38,38,0.08)]"
          : "text-[var(--ink-soft)] hover:bg-[var(--desk)] hover:text-[var(--ink)]"
      }`}
    >
      <Icon path={ICONS[icon]} />
    </button>
  );
}

function AddButton({ label, onClick }) {
  return (
    <button type="button" onClick={onClick} className={`${chipBtn} w-full gap-1.5`}>
      <Icon path={ICONS.plus} className="w-4 h-4" />
      {label}
    </button>
  );
}

export default function Editor({
  resume,
  setField,
  updateList,
  addToList,
  removeFromList,
  moveInList,
  paper,
  onPaper,
  margin,
  onMargin,
  marginGrid,
  onToggleMarginGrid,
  scale,
  onScale,
  onLoadSample,
  onReset,
  onBackup,
  onRestoreFile,
  onToggle,
}) {
  // The restore file picker lives here and stays hidden: the named button
  // below opens it, and App reads, validates, and confirms the pick (F22).
  const fileRef = useRef(null);
  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="shrink-0 flex items-center justify-between border-b border-[var(--hairline)] px-5 py-4">
        <h2 className="text-[13px] font-bold uppercase tracking-[0.22em] text-[var(--ink-soft)]">Editor</h2>
        <button
          type="button"
          onClick={onToggle}
          aria-label="Collapse editor"
          title="Collapse editor"
          className="relative inline-flex items-center justify-center w-9 h-9 rounded-md text-[var(--ink-soft)] hover:bg-[var(--desk)] hover:text-[var(--ink)] cursor-pointer transition duration-200 before:absolute before:-inset-0.5 before:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--spot)]"
        >
          <Icon path={ICONS.chevronRight} className="w-4 h-4 hidden editor:block" />
          <Icon path={ICONS.chevronDown} className="w-4 h-4 editor:hidden" />
        </button>
      </div>

      {/* tabIndex makes this scroll region keyboard-reachable (F10, axe
          scrollable-region-focusable), matching the desk scroller's idiom. */}
      <div
        tabIndex={0}
        aria-label="Editor, scrollable"
        className="flex-1 min-h-0 overflow-y-auto px-5 divide-y divide-[var(--hairline)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--spot)]"
      >
        {/* First run is blank (F3), so the sample needs to be found without
            scrolling to the bottom of the panel: while the sheet holds no
            content, one plain line plus the existing one-click Load sample
            button lead the editor. It unmounts the moment content lands. */}
        {!hasContent(resume) && (
          <Section title="Get started">
            <p className="text-xs leading-relaxed text-[var(--ink-soft)]">
              Your sheet is blank. Load the sample to see a finished resume
              typeset on the page, then Reset to start your own.
            </p>
            <button type="button" onClick={onLoadSample} className={`${chipBtn} w-full`}>
              Load sample
            </button>
          </Section>
        )}
        <Section title="Personal">
          <Field id="name" label="Full name">
            <input id="name" className={inputClass} placeholder="Jane Doe" value={resume.name} onChange={(e) => setField("name", e.target.value)} />
          </Field>
          <Field id="job-title" label="Job title">
            <input id="job-title" className={inputClass} placeholder="Senior Product Designer" value={resume.title} onChange={(e) => setField("title", e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field id="email" label="Email">
              <input id="email" type="email" className={inputClass} placeholder="you@example.com" value={resume.email} onChange={(e) => setField("email", e.target.value)} />
            </Field>
            <Field id="phone" label="Phone">
              <input id="phone" type="tel" className={inputClass} placeholder="(555) 000-0000" value={resume.phone} onChange={(e) => setField("phone", e.target.value)} />
            </Field>
            <Field id="location" label="Location">
              <input id="location" className={inputClass} placeholder="City, State" value={resume.location} onChange={(e) => setField("location", e.target.value)} />
            </Field>
            <Field id="website" label="Website">
              <input id="website" className={inputClass} placeholder="yoursite.com" value={resume.website} onChange={(e) => setField("website", e.target.value)} />
            </Field>
          </div>
        </Section>

        <Section title="Summary">
          <Field id="summary" label="Professional summary">
            <textarea
              id="summary"
              rows={5}
              className={textareaClass}
              placeholder="Two or three sentences on what you do best."
              value={resume.summary}
              onChange={(e) => setField("summary", e.target.value)}
            />
          </Field>
        </Section>

        {/* Repeated row labels and actions carry their row index in the
            accessible name (F7) — visible labels stay unindexed. "Remove
            skill N" already indexed the action; the two field labels join
            it so every name in the a11y tree is unique. */}
        <Section title="Skills">
          {resume.skills.map((s, i) => (
            <div key={i} className="flex items-end gap-2">
              <Field id={`skill-label-${i}`} label="Category" className="w-2/5">
                <input
                  id={`skill-label-${i}`}
                  aria-label={`Category — Skill ${i + 1}`}
                  className={inputClass}
                  value={s.label}
                  onChange={(e) => updateList("skills", i, "label", e.target.value)}
                />
              </Field>
              <Field id={`skill-items-${i}`} label="Skills (comma separated)" className="flex-1 min-w-0">
                <input
                  id={`skill-items-${i}`}
                  aria-label={`Skills (comma separated) — Skill ${i + 1}`}
                  className={inputClass}
                  value={s.items}
                  onChange={(e) => updateList("skills", i, "items", e.target.value)}
                />
              </Field>
              <IconButton label={`Remove skill ${i + 1}`} icon="x" danger onClick={() => removeFromList("skills", i)} />
            </div>
          ))}
          <AddButton label="Add skill" onClick={() => addToList("skills", { label: "", items: "" })} />
        </Section>

        <Section title="Employment">
          {resume.experience.map((job, i) => (
            <div key={i} className="border border-[var(--hairline)] rounded-md p-3 space-y-2 bg-white">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--ink-soft)]">Position {i + 1}</span>
                <div className="flex gap-1">
                  <IconButton label={`Move position ${i + 1} up`} icon="up" onClick={() => moveInList("experience", i, -1)} />
                  <IconButton label={`Move position ${i + 1} down`} icon="down" onClick={() => moveInList("experience", i, 1)} />
                  <IconButton label={`Remove position ${i + 1}`} icon="x" danger onClick={() => removeFromList("experience", i)} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Field id={`exp-title-${i}`} label="Job title">
                  <input id={`exp-title-${i}`} aria-label={`Job title — Position ${i + 1}`} className={inputClass} value={job.title} onChange={(e) => updateList("experience", i, "title", e.target.value)} />
                </Field>
                <Field id={`exp-company-${i}`} label="Company">
                  <input id={`exp-company-${i}`} aria-label={`Company — Position ${i + 1}`} className={inputClass} value={job.company} onChange={(e) => updateList("experience", i, "company", e.target.value)} />
                </Field>
                <Field id={`exp-start-${i}`} label="Start">
                  <input id={`exp-start-${i}`} aria-label={`Start — Position ${i + 1}`} className={inputClass} placeholder="01/2023" value={job.start} onChange={(e) => updateList("experience", i, "start", e.target.value)} />
                </Field>
                <Field id={`exp-end-${i}`} label="End">
                  <input id={`exp-end-${i}`} aria-label={`End — Position ${i + 1}`} className={inputClass} placeholder="Present" value={job.end} onChange={(e) => updateList("experience", i, "end", e.target.value)} />
                </Field>
              </div>
              <Field id={`exp-bullets-${i}`} label="Achievements">
                <textarea
                  id={`exp-bullets-${i}`}
                  aria-label={`Achievements — Position ${i + 1}`}
                  rows={4}
                  className={textareaClass}
                  placeholder="One achievement per line"
                  value={job.bullets.join("\n")}
                  onChange={(e) => updateList("experience", i, "bullets", e.target.value.split("\n"))}
                />
              </Field>
            </div>
          ))}
          <AddButton
            label="Add position"
            onClick={() => addToList("experience", { title: "", company: "", start: "", end: "", bullets: [] })}
          />
        </Section>

        <Section title="Education">
          {resume.education.map((edu, i) => (
            <div key={i} className="border border-[var(--hairline)] rounded-md p-3 space-y-2 bg-white">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--ink-soft)]">Entry {i + 1}</span>
                <div className="flex gap-1">
                  <IconButton label={`Move education ${i + 1} up`} icon="up" onClick={() => moveInList("education", i, -1)} />
                  <IconButton label={`Move education ${i + 1} down`} icon="down" onClick={() => moveInList("education", i, 1)} />
                  <IconButton label={`Remove education ${i + 1}`} icon="x" danger onClick={() => removeFromList("education", i)} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Field id={`edu-school-${i}`} label="School" className="col-span-2">
                  <input id={`edu-school-${i}`} aria-label={`School — Education ${i + 1}`} className={inputClass} value={edu.school} onChange={(e) => updateList("education", i, "school", e.target.value)} />
                </Field>
                <Field id={`edu-degree-${i}`} label="Degree">
                  <input id={`edu-degree-${i}`} aria-label={`Degree — Education ${i + 1}`} className={inputClass} value={edu.degree} onChange={(e) => updateList("education", i, "degree", e.target.value)} />
                </Field>
                <Field id={`edu-field-${i}`} label="Field of study">
                  <input id={`edu-field-${i}`} aria-label={`Field of study — Education ${i + 1}`} className={inputClass} value={edu.field} onChange={(e) => updateList("education", i, "field", e.target.value)} />
                </Field>
                <Field id={`edu-start-${i}`} label="Start">
                  <input id={`edu-start-${i}`} aria-label={`Start — Education ${i + 1}`} className={inputClass} placeholder="09/2008" value={edu.start} onChange={(e) => updateList("education", i, "start", e.target.value)} />
                </Field>
                <Field id={`edu-end-${i}`} label="End">
                  <input id={`edu-end-${i}`} aria-label={`End — Education ${i + 1}`} className={inputClass} placeholder="05/2010" value={edu.end} onChange={(e) => updateList("education", i, "end", e.target.value)} />
                </Field>
              </div>
              <Field id={`edu-detail-${i}`} label="Detail (GPA, honors, ...)">
                <input id={`edu-detail-${i}`} aria-label={`Detail (GPA, honors, ...) — Education ${i + 1}`} className={inputClass} value={edu.detail} onChange={(e) => updateList("education", i, "detail", e.target.value)} />
              </Field>
            </div>
          ))}
          <AddButton
            label="Add education"
            onClick={() => addToList("education", { school: "", degree: "", field: "", start: "", end: "", detail: "" })}
          />
        </Section>

        <Section title="Page">
          <div role="group" aria-labelledby="paper-label">
            <span id="paper-label" className={labelClass}>
              Paper
            </span>
            <div className="grid grid-cols-2 gap-2">
              {[
                ["a4", "A4"],
                ["letter", "US Letter"],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={paper === id}
                  onClick={() => onPaper(id)}
                  className={`h-10 rounded-md border text-sm font-medium cursor-pointer transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--spot)] ${
                    paper === id
                      ? "bg-[var(--ink)] text-[var(--desk)] border-[var(--ink)]"
                      : "bg-white text-[var(--ink)] border-[var(--hairline)] hover:bg-[var(--desk)]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <Field id="page-margin" label="Margins">
            <select
              id="page-margin"
              value={margin}
              onChange={(e) => onMargin(Number(e.target.value))}
              title="How much blank paper surrounds the text. 0.5″ fits more on the page; 1″ feels roomy and classic."
              className={selectClass}
            >
              <option value={48}>0.5″ Narrow</option>
              <option value={72}>0.75″ Regular</option>
              <option value={96}>1″ Wide</option>
            </select>
          </Field>
          <Field id="size-scale" label="Text size">
            <div className="flex items-center gap-3">
              <input
                id="size-scale"
                type="range"
                min="85"
                max="110"
                step="5"
                value={scale}
                onChange={(e) => onScale(Number(e.target.value))}
                title="Scales resume text only (85–110%); margins and layout stay fixed"
                className="flex-1 cursor-pointer accent-[var(--spot)]"
              />
              <span className="text-xs tabular-nums text-[var(--ink-soft)] w-10 text-right">{scale}%</span>
            </div>
          </Field>
          {/* The margin-grid toggle lives here (F2): a print-guide control
              belongs beside the margins it measures, not floating on the
              desk. Same pressed anatomy as the paper buttons and the
              panel's full-width buttons (white face, hairline, 40px); the
              On word wears the spot color per the Spot Ink Rule, in the
              legible --spot-text variant. */}
          <div>
            <span className={labelClass}>Margin grid</span>
            <button
              type="button"
              onClick={onToggleMarginGrid}
              aria-pressed={marginGrid}
              aria-label="Margin grid"
              title={marginGrid ? "Hide the dashed print-margin guides" : "Show where the print margins fall on the sheet"}
              className={`w-full h-10 inline-flex items-center justify-center gap-1.5 rounded-md border border-[var(--hairline)] bg-white px-3.5 text-sm font-medium cursor-pointer transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--spot)] ${
                marginGrid ? "text-[var(--spot-text)]" : "text-[var(--ink)] hover:bg-[var(--desk)]"
              }`}
            >
              Margin grid · <span className="font-bold">{marginGrid ? "On" : "Off"}</span>
            </button>
          </div>
        </Section>

        <Section title="Resume data">
          {/* The persistence trade is disclosed, not assumed (F3): the
              privacy promise, the loss vector it trades against, and the
              in-world recovery, in three plain sentences. */}
          <p className="text-xs leading-relaxed text-[var(--ink-soft)]">
            Everything stays in this browser — nothing is uploaded, ever. The trade: clearing
            browser data or opening this page on another device loses your resumes. A backup saves
            every resume as one JSON file straight to your own disk — still never uploaded
            anywhere.
          </p>
          <button type="button" onClick={onBackup} className={`${chipBtn} w-full`}>
            Download backup
          </button>
          {/* Restore sits immediately beside Download backup: the same JSON
              file format, the way back. */}
          <button type="button" onClick={() => fileRef.current?.click()} className={`${chipBtn} w-full`}>
            Restore from backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files && e.target.files[0];
              // Reset first: restoring the same file twice must fire change.
              e.target.value = "";
              if (file) onRestoreFile(file);
            }}
          />
          <div className="flex gap-2 pt-1">
            <button type="button" onClick={onLoadSample} className={`${chipBtn} flex-1`}>
              Load sample
            </button>
            <button
              type="button"
              onClick={onReset}
              className={`${chipBtn} flex-1 text-[var(--danger)] hover:bg-[rgba(220,38,38,0.08)]`}
            >
              Reset
            </button>
          </div>
        </Section>
      </div>
    </div>
  );
}