// Shared editor primitives: class specs, section shell, labeled fields,
// icon buttons. Sections in sections.jsx compose these; the DOM they
// produce (ids, aria, classes) is part of the a11y contract — keep it stable.

// Placeholder tone #6f6b66 clears 4.5:1 on white; the preflight default
// (50%-alpha currentcolor) computes to only ~3.4:1.
export const inputClass =
  "h-10 w-full rounded-md border border-[var(--hairline)] bg-white px-3 text-sm text-[var(--ink)] placeholder:text-[#6f6b66] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--spot)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--card)] transition duration-200";

export const textareaClass =
  "w-full rounded-md border border-[var(--hairline)] bg-white px-3 py-2 text-sm leading-relaxed text-[var(--ink)] placeholder:text-[#6f6b66] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--spot)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--card)] transition duration-200 resize-y";

export const selectClass =
  "h-10 w-full rounded-md border border-[var(--hairline)] bg-white px-2.5 text-sm text-[var(--ink)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--spot)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--card)] transition duration-200";

export const labelClass = "block text-[11px] font-medium text-[var(--ink-soft)] mb-1";

export const chipBtn =
  "inline-flex items-center justify-center h-10 rounded-md border border-[var(--hairline)] bg-white px-3.5 text-sm font-medium text-[var(--ink)] cursor-pointer transition duration-200 hover:bg-[var(--desk)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--spot)]";

export function Section({ title, children }) {
  return (
    <section className="py-5 space-y-3">
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--ink-soft)]">{title}</h3>
      {children}
    </section>
  );
}

export function Field({ id, label, children, className = "" }) {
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

export function IconButton({ label, onClick, icon, danger = false }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      // 28px visual box; a 4px transparent ring (before pseudo) widens the
      // hit area to 36px without touching the glyph or the row gaps.
      className={`relative inline-flex items-center justify-center w-7 h-7 rounded-md cursor-pointer transition duration-200 before:absolute before:-inset-1 before:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--spot)] ${
        danger
          ? "text-[var(--danger)] hover:bg-[rgba(220,38,38,0.08)]"
          : "text-[var(--ink-soft)] hover:bg-[var(--desk)] hover:text-[var(--ink)]"
      }`}
    >
      <Icon path={ICONS[icon]} className="w-3.5 h-3.5" />
    </button>
  );
}

export function AddButton({ label, onClick }) {
  return (
    <button type="button" onClick={onClick} className={`${chipBtn} w-full gap-1.5`}>
      <Icon path={ICONS.plus} className="w-4 h-4" />
      {label}
    </button>
  );
}

export function CollapseIcon({ direction, className }) {
  return <Icon path={ICONS[direction]} className={className} />;
}

// One labeled text input. `className` is the Field wrapper's class
// (w-2/5, flex-1 min-w-0, col-span-2); aria-label/type/placeholder render
// only when defined. Textareas are deliberately not this component.
export function TextField({ id, label, ariaLabel, type, placeholder, value, onChange, className = "" }) {
  return (
    <Field id={id} label={label} className={className}>
      <input
        id={id}
        {...(type ? { type } : {})}
        {...(ariaLabel ? { "aria-label": ariaLabel } : {})}
        {...(placeholder ? { placeholder } : {})}
        className={inputClass}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </Field>
  );
}

// A TextField bound to one list row: value edits call
// updateList(listKey, i, field, value).
export function ListField({ id, listKey, i, field, label, ariaLabel, placeholder, value, updateList, className = "" }) {
  return (
    <TextField
      id={id}
      label={label}
      ariaLabel={ariaLabel}
      placeholder={placeholder}
      value={value}
      onChange={(v) => updateList(listKey, i, field, v)}
      className={className}
    />
  );
}

// Six-dot drag grip: the pointer grab target for list reordering. It is a
// button for a real accessible name, but drags are pointer-driven (the
// arrow buttons beside it stay the keyboard path). touch-action: none
// (via .drag-handle) keeps a touch drag from scrolling the panel.
export function DragGrip({ label, onPointerDown }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onPointerDown={onPointerDown}
      className="drag-handle shrink-0 inline-flex items-center justify-center w-6 h-9 rounded text-[var(--ink-soft)] hover:text-[var(--ink)] hover:bg-[var(--desk)] cursor-grab active:cursor-grabbing transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--spot)]"
    >
      <svg width="10" height="16" viewBox="0 0 10 16" fill="currentColor" aria-hidden="true">
        <circle cx="3" cy="3" r="1.4" />
        <circle cx="7" cy="3" r="1.4" />
        <circle cx="3" cy="8" r="1.4" />
        <circle cx="7" cy="8" r="1.4" />
        <circle cx="3" cy="13" r="1.4" />
        <circle cx="7" cy="13" r="1.4" />
      </svg>
    </button>
  );
}

// Drop line shown on the target slot while a drag hovers it.
export function DropLine({ before }) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute left-0 right-0 h-0.5 rounded bg-[var(--spot)] ${before ? "-top-px" : "-bottom-px"}`}
    />
  );
}

// Shared card shell for every repeatable editor entry (skills,
// employment, education): header row (drag grip + title + move/remove
// actions), then the `grid` field block, then `trailing` (bullets
// textarea, detail input, or the skills items field) outside the grid.
// `cols` is the grid's column count (skills use one full-width field).
// `drag`, when given, is { drag, startDrag } from useListDrag for this
// card's index.
export function EntryCard({ title, upLabel, downLabel, removeLabel, onUp, onDown, onRemove, grid, trailing, drag, cols = 2 }) {
  const { drag: dragState, startDrag, index, style, isTarget } = drag || {};
  return (
    <div
      data-drag-slot={drag ? "" : undefined}
      className="relative border border-[var(--hairline)] rounded-md p-2.5 space-y-1.5 bg-white"
      style={style}
    >
      {isTarget && <DropLine before={dragState.before} />}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          {drag && <DragGrip label={`Drag to reorder ${title.toLowerCase()}`} onPointerDown={(e) => startDrag(index, e)} />}
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--ink-soft)]">{title}</span>
        </div>
        <div className="flex gap-1">
          <IconButton label={upLabel} icon="up" onClick={onUp} />
          <IconButton label={downLabel} icon="down" onClick={onDown} />
          <IconButton label={removeLabel} icon="x" danger onClick={onRemove} />
        </div>
      </div>
      <div className={`grid gap-1.5 ${cols === 1 ? "grid-cols-1" : "grid-cols-2"}`}>{grid}</div>
      {trailing}
    </div>
  );
}
