const inputClass =
  "h-10 w-full rounded-md border border-[var(--color-border)] px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)] bg-white transition duration-200";

const textareaClass =
  "w-full rounded-md border border-[var(--color-border)] px-3 py-2 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)] bg-white transition duration-200 resize-y";

function Section({ title, children }) {
  return (
    <section className="bg-white rounded-lg border border-[var(--color-border)] p-4 space-y-3">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)]">
        {title}
      </h3>
      {children}
    </section>
  );
}

function Field({ id, label, children, className = "" }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-xs font-medium text-[var(--color-muted-foreground)] mb-1">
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
};

function IconButton({ label, onClick, icon, danger = false }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`inline-flex items-center justify-center w-8 h-8 rounded-md cursor-pointer transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-ring)] ${
        danger ? "text-[var(--color-destructive)] hover:bg-red-50" : "text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)]"
      }`}
    >
      <Icon path={ICONS[icon]} />
    </button>
  );
}

function AddButton({ label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-md border border-[var(--color-border)] px-3 py-2 text-sm font-medium text-[var(--color-foreground)] bg-white cursor-pointer transition duration-200 hover:bg-[var(--color-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-ring)]"
    >
      <Icon path={ICONS.plus} className="w-4 h-4" />
      {label}
    </button>
  );
}

export default function Editor({ resume, setField, updateList, addToList, removeFromList, moveInList }) {
  return (
    <div className="space-y-4 p-4">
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

      <Section title="Skills">
        {resume.skills.map((s, i) => (
          <div key={i} className="flex items-end gap-2">
            <Field id={`skill-label-${i}`} label="Category" className="w-2/5">
              <input
                id={`skill-label-${i}`}
                className={inputClass}
                value={s.label}
                onChange={(e) => updateList("skills", i, "label", e.target.value)}
              />
            </Field>
            <Field id={`skill-items-${i}`} label="Skills (comma separated)" className="flex-1 min-w-0">
              <input
                id={`skill-items-${i}`}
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
          <div key={i} className="border border-[var(--color-border)] rounded-md p-3 space-y-2 bg-white">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--color-muted-foreground)]">Position {i + 1}</span>
              <div className="flex gap-1">
                <IconButton label="Move position up" icon="up" onClick={() => moveInList("experience", i, -1)} />
                <IconButton label="Move position down" icon="down" onClick={() => moveInList("experience", i, 1)} />
                <IconButton label="Remove position" icon="x" danger onClick={() => removeFromList("experience", i)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field id={`exp-title-${i}`} label="Job title">
                <input id={`exp-title-${i}`} className={inputClass} value={job.title} onChange={(e) => updateList("experience", i, "title", e.target.value)} />
              </Field>
              <Field id={`exp-company-${i}`} label="Company">
                <input id={`exp-company-${i}`} className={inputClass} value={job.company} onChange={(e) => updateList("experience", i, "company", e.target.value)} />
              </Field>
              <Field id={`exp-start-${i}`} label="Start">
                <input id={`exp-start-${i}`} className={inputClass} placeholder="01/2023" value={job.start} onChange={(e) => updateList("experience", i, "start", e.target.value)} />
              </Field>
              <Field id={`exp-end-${i}`} label="End">
                <input id={`exp-end-${i}`} className={inputClass} placeholder="Present" value={job.end} onChange={(e) => updateList("experience", i, "end", e.target.value)} />
              </Field>
            </div>
            <Field id={`exp-bullets-${i}`} label="Achievements">
              <textarea
                id={`exp-bullets-${i}`}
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
          <div key={i} className="border border-[var(--color-border)] rounded-md p-3 space-y-2 bg-white">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--color-muted-foreground)]">Entry {i + 1}</span>
              <div className="flex gap-1">
                <IconButton label="Move education up" icon="up" onClick={() => moveInList("education", i, -1)} />
                <IconButton label="Move education down" icon="down" onClick={() => moveInList("education", i, 1)} />
                <IconButton label="Remove education" icon="x" danger onClick={() => removeFromList("education", i)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field id={`edu-school-${i}`} label="School" className="col-span-2">
                <input id={`edu-school-${i}`} className={inputClass} value={edu.school} onChange={(e) => updateList("education", i, "school", e.target.value)} />
              </Field>
              <Field id={`edu-degree-${i}`} label="Degree">
                <input id={`edu-degree-${i}`} className={inputClass} value={edu.degree} onChange={(e) => updateList("education", i, "degree", e.target.value)} />
              </Field>
              <Field id={`edu-field-${i}`} label="Field of study">
                <input id={`edu-field-${i}`} className={inputClass} value={edu.field} onChange={(e) => updateList("education", i, "field", e.target.value)} />
              </Field>
              <Field id={`edu-start-${i}`} label="Start">
                <input id={`edu-start-${i}`} className={inputClass} placeholder="09/2008" value={edu.start} onChange={(e) => updateList("education", i, "start", e.target.value)} />
              </Field>
              <Field id={`edu-end-${i}`} label="End">
                <input id={`edu-end-${i}`} className={inputClass} placeholder="05/2010" value={edu.end} onChange={(e) => updateList("education", i, "end", e.target.value)} />
              </Field>
            </div>
            <Field id={`edu-detail-${i}`} label="Detail (GPA, honors, ...)">
              <input id={`edu-detail-${i}`} className={inputClass} value={edu.detail} onChange={(e) => updateList("education", i, "detail", e.target.value)} />
            </Field>
          </div>
        ))}
        <AddButton
          label="Add education"
          onClick={() => addToList("education", { school: "", degree: "", field: "", start: "", end: "", detail: "" })}
        />
      </Section>
    </div>
  );
}
