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

// Shared Employment/Education card shell: header row (title + move/remove
// actions), then the `grid` field block, then `trailing` (bullets textarea
// or detail input) outside the grid.
export function EntryCard({ title, upLabel, downLabel, removeLabel, onUp, onDown, onRemove, grid, trailing }) {
  return (
    <div className="border border-[var(--hairline)] rounded-md p-3 space-y-2 bg-white">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--ink-soft)]">{title}</span>
        <div className="flex gap-1">
          <IconButton label={upLabel} icon="up" onClick={onUp} />
          <IconButton label={downLabel} icon="down" onClick={onDown} />
          <IconButton label={removeLabel} icon="x" danger onClick={onRemove} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">{grid}</div>
      {trailing}
    </div>
  );
}
