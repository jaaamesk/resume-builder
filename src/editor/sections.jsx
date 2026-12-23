import { useRef } from "react";
import { SECTION_LABELS } from "../data.js";
import { dragIsTarget, dragSlotStyle, useListDrag } from "../hooks/useListDrag.js";
import {
  AddButton,
  DragGrip,
  DropLine,
  EntryCard,
  Field,
  IconButton,
  ListField,
  Section,
  TextField,
  chipBtn,
  labelClass,
  selectClass,
  textareaClass,
} from "./fields.jsx";

// EntryCard's drag descriptor for one slot.
const dragFor = (drag, startDrag, i) => ({
  drag,
  startDrag,
  index: i,
  style: dragSlotStyle(drag, i),
  isTarget: dragIsTarget(drag, i),
});

export function GetStartedSection({ onLoadSample }) {
  return (
    <Section title="Get started">
      <p className="text-xs leading-relaxed text-[var(--ink-soft)]">
        Your sheet is blank. Load the sample to see a finished resume
        typeset on the page, then Reset to start your own.
      </p>
      <button type="button" onClick={onLoadSample} className={`${chipBtn} w-full`}>
        Load sample
      </button>
    </Section>
  );
}

export function PersonalSection({ resume, setField }) {
  return (
    <Section title="Personal">
      <TextField id="name" label="Full name" placeholder="Jane Doe" value={resume.name} onChange={(v) => setField("name", v)} />
      <TextField id="job-title" label="Job title" placeholder="Senior Product Designer" value={resume.title} onChange={(v) => setField("title", v)} />
      <div className="grid grid-cols-2 gap-3">
        <TextField id="email" label="Email" type="email" placeholder="you@example.com" value={resume.email} onChange={(v) => setField("email", v)} />
        <TextField id="phone" label="Phone" type="tel" placeholder="(555) 000-0000" value={resume.phone} onChange={(v) => setField("phone", v)} />
        <TextField id="location" label="Location" placeholder="City, State" value={resume.location} onChange={(v) => setField("location", v)} />
        <TextField id="website" label="Website" placeholder="yoursite.com" value={resume.website} onChange={(v) => setField("website", v)} />
      </div>
    </Section>
  );
}

export function SummarySection({ resume, setField }) {
  return (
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
  );
}

export function SkillsSection({ resume, updateList, addToList, removeFromList, moveInList, reorderList }) {
  const { drag, startDrag } = useListDrag((from, target, before) => reorderList("skills", from, target, before));
  return (
    <Section title="Skills">
      {/* Repeated row labels and actions carry their row index in the
          accessible name (F7) — visible labels stay unindexed. "Remove
          skill N" already indexed the action; the two field labels join
          it so every name in the a11y tree is unique. */}
      <div data-drag-list className="space-y-2">
        {resume.skills.map((s, i) => (
          <EntryCard
            key={i}
            drag={dragFor(drag, startDrag, i)}
            title={`Skill ${i + 1}`}
            upLabel={`Move skill ${i + 1} up`}
            downLabel={`Move skill ${i + 1} down`}
            removeLabel={`Remove skill ${i + 1}`}
            onUp={() => moveInList("skills", i, -1)}
            onDown={() => moveInList("skills", i, 1)}
            onRemove={() => removeFromList("skills", i)}
            cols={1}
            grid={
              <ListField
                id={`skill-label-${i}`}
                listKey="skills"
                i={i}
                field="label"
                label="Category"
                ariaLabel={`Category — Skill ${i + 1}`}
                value={s.label}
                updateList={updateList}
              />
            }
            trailing={
              <ListField
                id={`skill-items-${i}`}
                listKey="skills"
                i={i}
                field="items"
                label="Skills (comma separated)"
                ariaLabel={`Skills (comma separated) — Skill ${i + 1}`}
                value={s.items}
                updateList={updateList}
              />
            }
          />
        ))}
      </div>
      <AddButton label="Add skill" onClick={() => addToList("skills", { label: "", items: "" })} />
    </Section>
  );
}

export function EmploymentSection({ resume, updateList, addToList, removeFromList, moveInList, reorderList }) {
  const { drag, startDrag } = useListDrag((from, target, before) => reorderList("experience", from, target, before));
  return (
    <Section title="Employment">
      <div data-drag-list className="space-y-2">
      {resume.experience.map((job, i) => (
        <EntryCard
          key={i}
          drag={dragFor(drag, startDrag, i)}
          title={`Position ${i + 1}`}
          upLabel={`Move position ${i + 1} up`}
          downLabel={`Move position ${i + 1} down`}
          removeLabel={`Remove position ${i + 1}`}
          onUp={() => moveInList("experience", i, -1)}
          onDown={() => moveInList("experience", i, 1)}
          onRemove={() => removeFromList("experience", i)}
          grid={
            <>
              <ListField id={`exp-title-${i}`} listKey="experience" i={i} field="title" label="Job title" ariaLabel={`Job title — Position ${i + 1}`} value={job.title} updateList={updateList} />
              <ListField id={`exp-company-${i}`} listKey="experience" i={i} field="company" label="Company" ariaLabel={`Company — Position ${i + 1}`} value={job.company} updateList={updateList} />
              <ListField id={`exp-start-${i}`} listKey="experience" i={i} field="start" label="Start" ariaLabel={`Start — Position ${i + 1}`} placeholder="01/2023" value={job.start} updateList={updateList} />
              <ListField id={`exp-end-${i}`} listKey="experience" i={i} field="end" label="End" ariaLabel={`End — Position ${i + 1}`} placeholder="Present" value={job.end} updateList={updateList} />
            </>
          }
          trailing={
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
          }
        />
      ))}
      </div>
      <AddButton
        label="Add position"
        onClick={() => addToList("experience", { title: "", company: "", start: "", end: "", bullets: [] })}
      />
    </Section>
  );
}

export function EducationSection({ resume, updateList, addToList, removeFromList, moveInList, reorderList }) {
  const { drag, startDrag } = useListDrag((from, target, before) => reorderList("education", from, target, before));
  return (
    <Section title="Education">
      <div data-drag-list className="space-y-2">
      {resume.education.map((edu, i) => (
        <EntryCard
          key={i}
          drag={dragFor(drag, startDrag, i)}
          title={`Entry ${i + 1}`}
          upLabel={`Move education ${i + 1} up`}
          downLabel={`Move education ${i + 1} down`}
          removeLabel={`Remove education ${i + 1}`}
          onUp={() => moveInList("education", i, -1)}
          onDown={() => moveInList("education", i, 1)}
          onRemove={() => removeFromList("education", i)}
          grid={
            <>
              <ListField id={`edu-school-${i}`} listKey="education" i={i} field="school" label="School" ariaLabel={`School — Education ${i + 1}`} value={edu.school} updateList={updateList} className="col-span-2" />
              <ListField id={`edu-degree-${i}`} listKey="education" i={i} field="degree" label="Degree" ariaLabel={`Degree — Education ${i + 1}`} value={edu.degree} updateList={updateList} />
              <ListField id={`edu-field-${i}`} listKey="education" i={i} field="field" label="Field of study" ariaLabel={`Field of study — Education ${i + 1}`} value={edu.field} updateList={updateList} />
              <ListField id={`edu-start-${i}`} listKey="education" i={i} field="start" label="Start" ariaLabel={`Start — Education ${i + 1}`} placeholder="09/2008" value={edu.start} updateList={updateList} />
              <ListField id={`edu-end-${i}`} listKey="education" i={i} field="end" label="End" ariaLabel={`End — Education ${i + 1}`} placeholder="05/2010" value={edu.end} updateList={updateList} />
            </>
          }
          trailing={
            <ListField id={`edu-detail-${i}`} listKey="education" i={i} field="detail" label="Detail (GPA, honors, ...)" ariaLabel={`Detail (GPA, honors, ...) — Education ${i + 1}`} value={edu.detail} updateList={updateList} />
          }
        />
      ))}
      </div>
      <AddButton
        label="Add education"
        onClick={() => addToList("education", { school: "", degree: "", field: "", start: "", end: "", detail: "" })}
      />
    </Section>
  );
}

export function SectionOrderSection({ sectionOrder, onMoveSection, onReorderSections }) {
  const { drag, startDrag } = useListDrag((from, target, before) =>
    onReorderSections(sectionOrder[from], sectionOrder[target], before)
  );
  return (
    <Section title="Section order">
      {/* A layout preference, not content: moves are immediate (no confirm
          or undo, like template/margin changes). On two-column templates
          each section reorders within its own column. */}
      <div data-drag-list className="space-y-2">
        {sectionOrder.map((id, i) => (
          <div key={id} data-drag-slot className="relative flex items-center gap-1" style={dragSlotStyle(drag, i)}>
            {dragIsTarget(drag, i) && <DropLine before={drag.before} />}
            <DragGrip label={`Drag to reorder ${SECTION_LABELS[id]}`} onPointerDown={(e) => startDrag(i, e)} />
            <span className="flex-1 text-sm text-[var(--ink)]">{SECTION_LABELS[id]}</span>
            <div className="flex gap-1">
              <IconButton label={`Move ${SECTION_LABELS[id]} up`} icon="up" onClick={() => onMoveSection(id, -1)} />
              <IconButton label={`Move ${SECTION_LABELS[id]} down`} icon="down" onClick={() => onMoveSection(id, 1)} />
            </div>
          </div>
        ))}
      </div>
      <p className="text-xs leading-relaxed text-[var(--ink-soft)]">
        Sections appear on the page in this order. Two-column templates reorder
        each section within its own column.
      </p>
    </Section>
  );
}

export function PageSection({ paper, onPaper, margin, onMargin, marginGrid, onToggleMarginGrid, scale, onScale }) {
  return (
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
  );
}

export function DataSection({ onLoadSample, onReset, onBackup, onRestoreFile }) {
  // The restore file picker lives here and stays hidden: the named button
  // below opens it, and App reads, validates, and confirms the pick (F22).
  const fileRef = useRef(null);
  return (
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
  );
}
