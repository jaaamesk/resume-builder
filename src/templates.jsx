// All 10 resume template components. Each receives { data, accent } where
// data is the resume object from data.js. Empty sections are omitted.

import { Fragment } from "react";
import { createPortal } from "react-dom";
import { DEFAULT_SECTION_ORDER, legibleAccentText, SECTION_LABELS } from "./data.js";

// Accent-colored TEXT on paper white resolves --accent-on-paper (shared
// legibleAccentText rule in data.js, computed against paper white): the accent
// as-is when it clears 4.5:1 on white, otherwise darkened toward ink in 5%
// steps until it does. Fills, rules, and bands keep raw --accent.
const accentColor = { color: "var(--accent-on-paper)" };

// Root style for every template: the accent as a CSS var plus its
// AA-legible variant for text on paper white. Band templates add
// --on-accent, Tech adds --accent-on-dark.
const tplRootStyle = (accent, extra = {}) => ({
  "--accent": accent,
  "--accent-on-paper": legibleAccentText(accent, "#ffffff"),
  ...extra,
});

function fmtDate(start, end) {
  const s = (start || "").trim();
  const e = (end || "").trim();
  if (s && e) return `${s} – ${e}`;
  return s || e;
}

function cleanBullets(bullets) {
  return (Array.isArray(bullets) ? bullets : [])
    .map((b) => String(b).trim())
    .filter(Boolean);
}

const degreeLine = (edu) => [edu.degree, edu.field].filter(Boolean).join(" in ");

// Bullet list for a cleaned bullet array; renders nothing when empty.
// Callers pass their own class string — spacing/size differ per template.
function BulletList({ bullets, className }) {
  if (!bullets.length) return null;
  return (
    <ul className={className}>
      {bullets.map((b, i) => (
        <li key={i}>{b}</li>
      ))}
    </ul>
  );
}

// Readable text color for user-chosen accent backgrounds: dark text on light
// accents, white otherwise (mid-tone accents like emerald still trade off; see
// swatch choices in App.jsx).
function onAccentColor(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  if (!m) return "#ffffff";
  const chan = (i) => parseInt(m[1].slice(i, i + 2), 16) / 255;
  const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const lum = 0.2126 * lin(chan(0)) + 0.7152 * lin(chan(2)) + 0.0722 * lin(chan(4));
  return lum > 0.21 ? "#0f172a" : "#ffffff";
}

// Margin-system formula, shared with Preview's per-region guides: text that
// sits inside a color band or dark ground is inset by
// min(margin, floor(columnWidth * 0.3)) so a narrow band keeps a usable text
// width; white content areas of the sheet take the full margin. Bands,
// headers, and grounds themselves still bleed to the paper edge — only the
// text insets follow the margin preset.
function bandTextInset(marginPx, columnWidthPx) {
  return Math.min(marginPx, Math.floor(columnWidthPx * 0.3));
}

// Reading measure for the summary/intro paragraph (F24): a long career
// summary must not stretch past ~110 characters per line across the full
// sheet at narrow margins. ch tracks the actual face, so the cap lands in
// the 80–90-character band for the 13–14px summary type at every text
// scale, and it is pure CSS — the text stays real selectable system-stack
// text (ATS-safe) and the cap is scoped to summary paragraphs, leaving
// section bodies and the one-page density Compact relies on untouched.
const summaryMeasure = "max-w-[80ch]";

const hasName = (d) => !!(d.name && d.name.trim());
const hasTitle = (d) => !!(d.title && d.title.trim());
const hasSummary = (d) => !!(d.summary && d.summary.trim());
const hasSkills = (d) => Array.isArray(d.skills) && d.skills.length > 0;
const hasExperience = (d) => Array.isArray(d.experience) && d.experience.length > 0;
const hasEducation = (d) => Array.isArray(d.education) && d.education.length > 0;

function contactItems(d) {
  return [d.email, d.phone, d.location, d.website]
    .map((v) => (v || "").trim())
    .filter(Boolean);
}

// Six-dot grip, the drag affordance for a section on the preview sheet.
function DragHandle({ label, onPointerDown }) {
  return (
    // Pointer-only affordance: hidden from the a11y tree (it cannot be
    // keyboard-activated); the editor's arrow buttons are the accessible
    // path for the same reorder. The title stays for the visual tooltip.
    <span
      data-drag-handle={label}
      aria-hidden="true"
      title="Drag to reorder"
      onPointerDown={onPointerDown}
      className="drag-handle absolute right-0 top-0.5 z-10 p-1 rounded text-[var(--ink-soft)] opacity-0 group-hover:opacity-100 cursor-grab active:cursor-grabbing transition-opacity duration-150 print:hidden"
    >
      <svg width="10" height="16" viewBox="0 0 10 16" fill="currentColor" aria-hidden="true">
        <circle cx="3" cy="3" r="1.4" />
        <circle cx="7" cy="3" r="1.4" />
        <circle cx="3" cy="8" r="1.4" />
        <circle cx="7" cy="8" r="1.4" />
        <circle cx="3" cy="13" r="1.4" />
        <circle cx="7" cy="13" r="1.4" />
      </svg>
    </span>
  );
}

// Render section blocks in the user's order. `blocks` maps section id to
// its JSX (or null when the section has no content); ids a template does
// not support (e.g. summary on Tech) are skipped, so column templates
// call this once per zone with only that zone's blocks. With a `drag`
// descriptor (every sheet, every zone), each block is
// wrapped in a positioned wrapper carrying a grip handle and a drop
// indicator; the wrapper's bottom margin collapses through it, so the
// layout is unchanged from the bare render.
function orderedSections(order, blocks, drag) {
  const out = [];
  for (const id of order) {
    const node = blocks[id];
    if (!node) continue;
    if (!drag) {
      out.push(
        <Fragment key={id}>
          {node}
        </Fragment>
      );
      continue;
    }
    const isDragging = drag.id === id;
    const isOver = drag.overId === id;
    // Push offsets animate the slots apart so the drop gap is visible before
    // release; the dragged section itself floats on the pointer instead.
    const shift = drag.shifts && drag.shifts[id];
    out.push(
      <div
        key={id}
        data-section-id={id}
        className="group relative"
        style={{
          transition: "transform 160ms ease",
          transform: shift ? `translateY(${shift}px)` : undefined,
        }}
      >
        <DragHandle label={SECTION_LABELS[id]} onPointerDown={(e) => drag.startDrag(id, e)} />
        {isOver && (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute left-0 right-0 h-0.5 rounded bg-[var(--spot)] ${
              drag.overBefore ? "-top-px" : "-bottom-px"
            }`}
          />
        )}
        {isDragging ? (
          // The section leaves the page entirely: the original stays as an
          // invisible placeholder (layout and margins intact), while a
          // portal ghost follows the pointer in
          // fixed viewport coordinates. The sheet's overflow:hidden windows
          // would otherwise clip the section the moment it crosses the
          // paper edge. Tilted, scaled, shadowed, accent-ringed so the grab
          // reads as physical.
          <>
            <div style={{ visibility: "hidden" }}>{node}</div>
            {drag.rect &&
              createPortal(
                <div
                  aria-hidden="true"
                  className="print:hidden drag-ghost fixed z-[9999] cursor-grabbing"
                  style={{
                    left: drag.rect.left + drag.dx,
                    top: drag.rect.top + drag.dy,
                    width: drag.rect.width,
                    transform: "scale(1.03) rotate(-0.5deg)",
                    // Drag ghost: translucent and soft-cornered so it reads
                    // as a held copy, not a sharp cut-out of the page. The
                    // border is a washed-out accent tint, not a hard ring.
                    opacity: 0.85,
                    // The portal lives outside the template root, so --accent
                    // needs a fallback or the whole declaration is dropped.
                    border: "1px solid color-mix(in srgb, var(--accent, #475569) 40%, transparent)",
                    boxShadow: "0 24px 48px -12px rgb(0 0 0 / 0.3)",
                    borderRadius: 12,
                    ...drag.rect.vars,
                    fontFamily: drag.rect.fontFamily,
                    background: drag.rect.bg || "var(--card, #fff)",
                    padding: "8px 12px",
                  }}
                >
                  {node}
                </div>,
                document.body
              )}
          </>
        ) : (
          node
        )}
      </div>
    );
  }
  return out;
}

function SectionTitle({ children, className = "text-lg font-bold uppercase mb-4 border-b border-slate-200 pb-1", style = accentColor }) {
  return (
    <h2 className={className} style={style}>
      {children}
    </h2>
  );
}

function ExperienceItem({ job }) {
  const bullets = cleanBullets(job.bullets);
  return (
    <div className="print:break-inside-avoid">
      <div className="flex flex-wrap justify-between items-baseline font-bold gap-2">
        <span className="text-slate-900">{job.title || ""}</span>
        <span className="text-sm font-normal text-slate-500 whitespace-nowrap ml-auto">{fmtDate(job.start, job.end)}</span>
      </div>
      {job.company && (
        <div className="text-sm font-bold mb-1 text-slate-600">{job.company}</div>
      )}
      <BulletList bullets={bullets} className="list-disc list-outside ml-4 space-y-1 mt-1 text-sm text-slate-700" />
    </div>
  );
}

function EducationItem({ edu }) {
  return (
    <div className="print:break-inside-avoid">
      {/* flex-wrap: in narrow columns (bleed templates at wide margins) the
          nowrap date drops to its own line instead of overflowing the text
          inset; wide columns fit on one line, unchanged. */}
      <div className="flex flex-wrap justify-between items-baseline font-bold gap-2">
        <span className="text-slate-900">{edu.school || ""}</span>
        <span className="text-sm font-normal text-slate-500 whitespace-nowrap ml-auto">{fmtDate(edu.start, edu.end)}</span>
      </div>
      {(edu.degree || edu.field) && (
        <div className="mt-1 text-sm font-bold text-slate-600">
          {degreeLine(edu)}
        </div>
      )}
      {edu.detail && <div className="text-sm text-slate-700">{edu.detail}</div>}
    </div>
  );
}

function SkillRow({ skill }) {
  return (
    <div className="text-sm">
      <span className="font-bold text-slate-900 mr-2">{skill.label}</span>
      <span className="text-slate-500 italic">{skill.items}</span>
    </div>
  );
}

function CenteredHeader({ data, headerClass = "text-center mb-8 border-b-2 pb-6" }) {
  const contacts = contactItems(data);
  return (
    <header className={headerClass} style={{ borderBottomColor: "var(--accent)" }}>
      {/* One h1 per app (F21): the chrome lockup owns the level-1. The
          résumé's name keeps its h1 tag — the printable page and its
          exported outline are untouched — but wears aria-level 2 in the
          screen-reader tree so the page outline is sane. Same treatment on
          every template's name heading. */}
      {hasName(data) && (
        <h1 aria-level={2} className="text-4xl font-bold mb-2" style={accentColor}>
          {data.name}
        </h1>
      )}
      {hasTitle(data) && <div className="text-xl text-slate-600 mb-3 italic">{data.title}</div>}
      {contacts.length > 0 && (
        <div className="flex flex-wrap justify-center items-center gap-x-3 text-sm text-slate-500">
          {contacts.map((c, i) => (
            <span key={i} className="flex items-center gap-x-3">
              {i > 0 && <span aria-hidden="true">•</span>}
              {c}
            </span>
          ))}
        </div>
      )}
    </header>
  );
}

/* 1. Classic Serif */
export function Classic({ data, accent, order = DEFAULT_SECTION_ORDER, drag = null }) {
  const sections = {
    summary: hasSummary(data) && (
      <section className="mb-6">
        <SectionTitle>Summary</SectionTitle>
        <p className={`text-sm leading-relaxed ${summaryMeasure}`}>{data.summary}</p>
      </section>
    ),
    skills: hasSkills(data) && (
      <section className="mb-6">
        <SectionTitle>Skills</SectionTitle>
        <div className="space-y-1">
          {data.skills.map((s, i) => (
            <SkillRow key={i} skill={s} />
          ))}
        </div>
      </section>
    ),
    experience: hasExperience(data) && (
      <section className="mb-6">
        <SectionTitle>Employment</SectionTitle>
        <div className="space-y-4">
          {data.experience.map((job, i) => (
            <ExperienceItem key={i} job={job} />
          ))}
        </div>
      </section>
    ),
    education: hasEducation(data) && (
      <section className="mb-6">
        <SectionTitle>Education</SectionTitle>
        <div className="space-y-4">
          {data.education.map((edu, i) => (
            <EducationItem key={i} edu={edu} />
          ))}
        </div>
      </section>
    ),
  };
  return (
    <div className="tpl-root bg-white tpl-pad font-serif" style={tplRootStyle(accent)}>
      <CenteredHeader data={data} />
      {orderedSections(order, sections, drag)}
    </div>
  );
}

/* 2. Modern Sans */
export function Modern({ data, accent, order = DEFAULT_SECTION_ORDER, drag = null }) {
  const contacts = contactItems(data);
  const modHeader = "text-base font-bold uppercase mb-3 pb-1 border-b-2";
  // The left column holds only Skills; the right column reorders.
  const rightSections = {
    summary: hasSummary(data) && (
      <section className="mb-8">
        <SectionTitle className={modHeader} style={{ ...accentColor, borderBottomColor: "var(--accent)" }}>
          Summary
        </SectionTitle>
        <p className={`text-sm leading-relaxed text-slate-700 ${summaryMeasure}`}>{data.summary}</p>
      </section>
    ),
    experience: hasExperience(data) && (
      <section className="mb-8">
        <SectionTitle className={modHeader} style={{ ...accentColor, borderBottomColor: "var(--accent)" }}>
          Employment
        </SectionTitle>
        <div className="space-y-4">
          {data.experience.map((job, i) => (
            <ExperienceItem key={i} job={job} />
          ))}
        </div>
      </section>
    ),
    education: hasEducation(data) && (
      <section className="mb-8">
        <SectionTitle className={modHeader} style={{ ...accentColor, borderBottomColor: "var(--accent)" }}>
          Education
        </SectionTitle>
        <div className="space-y-4">
          {data.education.map((edu, i) => (
            <EducationItem key={i} edu={edu} />
          ))}
        </div>
      </section>
    ),
  };
  return (
    <div className="tpl-root bg-white tpl-pad font-sans" style={tplRootStyle(accent)}>
      <header className="text-center mb-8">
        {hasName(data) && (
          <h1 aria-level={2} className="text-4xl font-black tracking-tight mb-2 text-slate-900">{data.name}</h1>
        )}
        {hasTitle(data) && (
          <div className="text-xl mb-4 font-semibold" style={accentColor}>
            {data.title}
          </div>
        )}
        {contacts.length > 0 && (
          <div className="flex flex-wrap justify-center gap-x-6 text-sm text-slate-500">
            {contacts.map((c, i) => (
              <span key={i}>{c}</span>
            ))}
          </div>
        )}
      </header>
      <div className="flex">
        <div className="w-1/3 pr-6 border-r border-slate-200 mb-8">
          {hasSkills(data) && (
            <section className="print:break-inside-avoid">
              <SectionTitle className={modHeader} style={{ ...accentColor, borderBottomColor: "var(--accent)" }}>
                Skills
              </SectionTitle>
              <div className="space-y-2">
                {data.skills.map((s, i) => (
                  <div key={i}>
                    <div className="font-bold text-slate-900 block text-sm">{s.label}</div>
                    <div className="text-sm text-slate-600">{s.items}</div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
        <div className="w-2/3 pl-6">
          {orderedSections(order, rightSections, drag)}
        </div>
      </div>
    </div>
  );
}

/* 3. Dark Sidebar */
export function DarkSidebar({ data, accent, margin = 96, pageW = 794, asideLabel = "Resume sidebar", order = DEFAULT_SECTION_ORDER, drag = null }) {
  const contacts = contactItems(data);
  const asideSections = {
    summary: hasSummary(data) && (
      <div className={`text-sm mb-8 leading-relaxed ${summaryMeasure}`}>{data.summary}</div>
    ),
    skills: hasSkills(data) && (
      <section className="print:break-inside-avoid">
        <h2 className="text-lg font-bold uppercase mb-4 border-b border-white/30 pb-1">Skills</h2>
        <div className="space-y-1.5">
          {data.skills.map((s, i) => (
            <div key={i}>
              <div className="font-bold text-sm">{s.label}</div>
              <div className="text-sm">{s.items}</div>
            </div>
          ))}
        </div>
      </section>
    ),
  };
  const mainSections = {
    experience: hasExperience(data) && (
      <section className="mb-6">
        <SectionTitle>Employment</SectionTitle>
        <div className="space-y-4">
          {data.experience.map((job, i) => (
            <ExperienceItem key={i} job={job} />
          ))}
        </div>
      </section>
    ),
    education: hasEducation(data) && (
      <section className="mb-6">
        <SectionTitle>Education</SectionTitle>
        <div className="space-y-4">
          {data.education.map((edu, i) => (
            <EducationItem key={i} edu={edu} />
          ))}
        </div>
      </section>
    ),
  };
  return (
    <div className="tpl-root bg-white flex font-sans" style={tplRootStyle(accent, { "--on-accent": onAccentColor(accent) })}>
      <aside
        className="margin-region w-1/3"
        aria-label={asideLabel}
        style={{
          backgroundColor: "var(--accent)",
          color: "var(--on-accent)",
          padding: bandTextInset(margin, pageW / 3),
        }}
      >
        {hasName(data) && <h1 aria-level={2} className="text-3xl font-bold mb-2">{data.name}</h1>}
        {hasTitle(data) && <div className="mb-8">{data.title}</div>}
        {contacts.length > 0 && (
          <div className="space-y-3 text-sm mb-8">
            {contacts.map((c, i) => (
              <div key={i}>{c}</div>
            ))}
          </div>
        )}
        {orderedSections(order, asideSections, drag)}
      </aside>
      <div className="margin-region w-2/3 bg-white" style={{ padding: margin }}>
        {orderedSections(order, mainSections, drag)}
      </div>
    </div>
  );
}

/* 4. Minimalist */
export function Minimalist({ data, accent, order = DEFAULT_SECTION_ORDER, drag = null }) {
  const contacts = contactItems(data);
  const minHeader = "text-sm font-semibold uppercase tracking-widest text-slate-500 mb-4";
  const sections = {
    summary: hasSummary(data) && (
      <section className="mb-8 text-sm leading-relaxed text-slate-600">
        <p className={summaryMeasure}>{data.summary}</p>
      </section>
    ),
    skills: hasSkills(data) && (
      <section className="mb-8">
        <h2 className={minHeader}>Skills</h2>
        <div className="space-y-1">
          {data.skills.map((s, i) => (
            <div key={i} className="text-sm">
              <span className="font-bold text-slate-900 mr-2">{s.label}</span>
              <span className="text-slate-600">{s.items}</span>
            </div>
          ))}
        </div>
      </section>
    ),
    experience: hasExperience(data) && (
      <section className="mb-8">
        <h2 className={minHeader}>Employment</h2>
        <div className="space-y-5">
          {data.experience.map((job, i) => {
            const bullets = cleanBullets(job.bullets);
            return (
              <div key={i} className="print:break-inside-avoid">
                <div className="flex justify-between items-baseline font-bold gap-2">
                  <span className="text-slate-900">{job.title || ""}</span>
                  <span className="text-sm font-normal text-slate-500 whitespace-nowrap">
                    {fmtDate(job.start, job.end)}
                  </span>
                </div>
                {job.company && <div className="text-sm font-bold mb-1 text-slate-600">{job.company}</div>}
                <BulletList bullets={bullets} className="list-disc list-outside ml-4 space-y-1 mt-1 text-sm text-slate-700" />
              </div>
            );
          })}
        </div>
      </section>
    ),
    education: hasEducation(data) && (
      <section className="mb-8">
        <h2 className={minHeader}>Education</h2>
        <div className="space-y-5">
          {data.education.map((edu, i) => (
            <div key={i} className="print:break-inside-avoid">
              <div className="flex justify-between items-baseline font-bold gap-2">
                <span className="text-slate-900">{edu.school || ""}</span>
                <span className="text-sm font-normal text-slate-500 whitespace-nowrap">
                  {fmtDate(edu.start, edu.end)}
                </span>
              </div>
              {(edu.degree || edu.field) && (
                <div className="mt-1 text-sm font-bold text-slate-600">
                  {degreeLine(edu)}
                </div>
              )}
              {edu.detail && <div className="text-sm text-slate-700">{edu.detail}</div>}
            </div>
          ))}
        </div>
      </section>
    ),
  };
  return (
    <div className="tpl-root bg-white tpl-pad font-sans" style={tplRootStyle(accent)}>
      <header className="mb-10 pb-6 border-b border-slate-200">
        {hasName(data) && <h1 aria-level={2} className="text-4xl font-semibold mb-2 text-slate-900">{data.name}</h1>}
        {hasTitle(data) && <div className="text-xl text-slate-500 mb-4">{data.title}</div>}
        {contacts.length > 0 && (
          <div className="flex flex-wrap gap-4 text-sm text-slate-500">
            {contacts.map((c, i) => (
              <span key={i}>{c}</span>
            ))}
          </div>
        )}
      </header>
      {orderedSections(order, sections, drag)}




    </div>
  );
}

/* 5. Executive */
export function Executive({ data, accent, order = DEFAULT_SECTION_ORDER, drag = null }) {
  const execTitle = "text-lg font-bold uppercase mb-3 border-b border-slate-200 pb-1";
  const sections = {
        summary: hasSummary(data) && (
      <section className="mb-4">
        <SectionTitle className={execTitle}>Summary</SectionTitle>
        <p className={`text-[13px] leading-relaxed ${summaryMeasure}`}>{data.summary}</p>
      </section>
        ),
        skills: hasSkills(data) && (
      <section className="mb-4">
        <SectionTitle className={execTitle}>Skills</SectionTitle>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {data.skills.map((s, i) => (
            <div key={i} className="text-[13px]">
              <span className="font-bold text-slate-900 mr-2">{s.label}</span>
              <span className="text-slate-500 italic">{s.items}</span>
            </div>
          ))}
        </div>
      </section>
        ),
        experience: hasExperience(data) && (
      <section className="mb-4">
        <SectionTitle className={execTitle}>Employment</SectionTitle>
        <div className="space-y-3">
          {data.experience.map((job, i) => (
            <ExperienceItem key={i} job={job} />
          ))}
        </div>
      </section>
        ),
        education: hasEducation(data) && (
      <section className="mb-4">
        <SectionTitle className={execTitle}>Education</SectionTitle>
        <div className="space-y-3">
          {data.education.map((edu, i) => (
            <EducationItem key={i} edu={edu} />
          ))}
        </div>
      </section>
        ),
  };
  return (
    <div
      className="tpl-root bg-white tpl-pad font-serif leading-[1.35]"
      style={tplRootStyle(accent)}
    >
      <CenteredHeader data={data} headerClass="text-center mb-6 border-b-2 pb-5" />
      {orderedSections(order, sections, drag)}




    </div>
  );
}

/* 6. Creative */
export function Creative({ data, accent, margin = 96, pageW = 794, order = DEFAULT_SECTION_ORDER, drag = null }) {
  const contacts = contactItems(data);
  const sections = {
          summary: hasSummary(data) && (
        <section className="mb-8 text-sm italic text-slate-600 text-center leading-relaxed">
          <p className={`mx-auto ${summaryMeasure}`}>{data.summary}</p>
        </section>
          ),
          skills: hasSkills(data) && (
        <section className="mb-6">
          <SectionTitle>Skills</SectionTitle>
          <div className="space-y-1">
            {data.skills.map((s, i) => (
              <SkillRow key={i} skill={s} />
            ))}
          </div>
        </section>
          ),
          experience: hasExperience(data) && (
        <section className="mb-6">
          <SectionTitle>Employment</SectionTitle>
          <div className="space-y-4">
            {data.experience.map((job, i) => (
              <ExperienceItem key={i} job={job} />
            ))}
          </div>
        </section>
          ),
          education: hasEducation(data) && (
        <section className="mb-6">
          <SectionTitle>Education</SectionTitle>
          <div className="space-y-4">
            {data.education.map((edu, i) => (
              <EducationItem key={i} edu={edu} />
            ))}
          </div>
        </section>
          ),
  };
  return (
    <div className="tpl-root bg-white font-sans" style={tplRootStyle(accent, { "--on-accent": onAccentColor(accent) })}>
      <header
        className="margin-region"
        style={{
          backgroundColor: "var(--accent)",
          color: "var(--on-accent)",
          padding: bandTextInset(margin, pageW),
        }}
      >
        {hasName(data) && <h1 aria-level={2} className="text-5xl font-black mb-3">{data.name}</h1>}
        {hasTitle(data) && <div className="text-2xl font-light mb-6">{data.title}</div>}
        {contacts.length > 0 && (
          <div className="flex flex-wrap gap-6 text-sm">
            {contacts.map((c, i) => (
              <span key={i}>{c}</span>
            ))}
          </div>
        )}
      </header>
      <div className="margin-region" style={{ padding: margin }}>
      {orderedSections(order, sections, drag)}




      </div>
    </div>
  );
}

/* 7. Tech / Dev */
export function Tech({ data, accent, margin = 96, pageW = 794, order = DEFAULT_SECTION_ORDER, drag = null }) {
  // Full-bleed dark ground: the text column is the page width, so the cap
  // never binds at the shipped presets and the inset is the margin itself.
  const inset = bandTextInset(margin, pageW);
  const contacts = contactItems(data);
  const sections = {
          skills: hasSkills(data) && (
        <section>
          <h2 className="text-lg font-bold uppercase mb-4 border-b border-slate-700 pb-1" style={{ color: "var(--accent-on-dark)" }}>
            Skills
          </h2>
          <div className="space-y-1">
            {data.skills.map((s, i) => (
              <div key={i} className="text-sm">
                <span className="font-bold text-slate-100 mr-2">{s.label}</span>
                <span className="text-slate-400">{s.items}</span>
              </div>
            ))}
          </div>
        </section>
          ),
          experience: hasExperience(data) && (
        <section>
          <h2 className="text-sm font-bold uppercase mb-4 mt-8" style={{ color: "var(--accent-on-dark)" }}>
            Employment
          </h2>
          <div className="space-y-6 pl-4 border-l border-slate-700">
            {data.experience.map((job, i) => {
              const bullets = cleanBullets(job.bullets);
              return (
                <div key={i} className="relative print:break-inside-avoid">
                  <span
                    className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-slate-900 border-2"
                    style={{ borderColor: "var(--accent)" }}
                  />
                  <div className="font-bold text-slate-100">{job.title || ""}</div>
                  <div className="text-sm text-slate-400 mb-2">
                    {[job.company, fmtDate(job.start, job.end)].filter(Boolean).join(" | ")}
                  </div>
                  <BulletList bullets={bullets} className="list-disc list-outside ml-4 space-y-1 text-sm text-slate-300" />
                </div>
              );
            })}
          </div>
        </section>
          ),
          education: hasEducation(data) && (
        <section>
          <h2 className="text-sm font-bold uppercase mb-4 mt-8" style={{ color: "var(--accent-on-dark)" }}>
            Education
          </h2>
          <div className="space-y-6 pl-4 border-l border-slate-700">
            {data.education.map((edu, i) => (
              <div key={i} className="relative print:break-inside-avoid">
                <span
                  className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-slate-900 border-2"
                  style={{ borderColor: "var(--accent)" }}
                />
                <div className="font-bold text-slate-100">{edu.school || ""}</div>
                <div className="text-sm text-slate-400 mb-1">
                  {[
                    degreeLine(edu),
                    fmtDate(edu.start, edu.end),
                  ]
                    .filter(Boolean)
                    .join(" | ")}
                </div>
                {edu.detail && <div className="text-sm text-slate-300">{edu.detail}</div>}
              </div>
            ))}
          </div>
        </section>
          ),
  };
  return (
    <div
      className="tpl-root bg-slate-900 text-slate-300 font-mono"
      style={tplRootStyle(accent, { "--accent-on-dark": "color-mix(in srgb, var(--accent) 42%, white)" })}
    >
      <header className="margin-region border-b border-slate-800" style={{ padding: inset }}>
        {hasName(data) && <h1 aria-level={2} className="text-3xl font-bold text-white mb-2">{data.name}</h1>}
        {hasTitle(data) && (
          /* Accent-colored text on the dark ground uses the lightened tint:
             raw accent on slate-900 fails WCAG AA (navy is 1.55:1). */
          <div className="text-lg mb-4" style={{ color: "var(--accent-on-dark)" }}>
            {data.title}
          </div>
        )}
        {/* Contact values print plain (F9): the "$ echo"/"$ curl" prompt gag
            was selectable text on the submittable PDF and polluted ATS
            parsing. The monospace stack and stacked lines carry the
            personality without the prompt tokens. */}
        {contacts.length > 0 && (
          <div className="flex flex-col gap-1">
            {contacts.map((c) => (
              <div key={c} className="text-sm text-slate-400">{c}</div>
            ))}
          </div>
        )}
      </header>
      <div className="margin-region" style={{ padding: inset }}>
        {orderedSections(order, sections, drag)}



      </div>
    </div>
  );
}

/* 8. Academic */
export function Academic({ data, accent, order = DEFAULT_SECTION_ORDER, drag = null }) {
  const contacts = contactItems(data);
  const sections = {
        summary: hasSummary(data) && (
      <section className="mb-6">
        <h2 className="text-sm font-bold uppercase text-center mb-2">Summary</h2>
        <p className={`text-sm text-center leading-relaxed mx-auto ${summaryMeasure}`}>{data.summary}</p>
      </section>
        ),
        skills: hasSkills(data) && (
      <section className="mb-6">
        <h2 className="text-sm font-bold uppercase text-center mb-2">Skills</h2>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {data.skills.map((s, i) => (
            <div key={i} className="text-sm">
              <span className="font-bold mr-2">{s.label}</span>
              <span className="text-slate-600 italic">{s.items}</span>
            </div>
          ))}
        </div>
      </section>
        ),
        experience: hasExperience(data) && (
      <section className="mb-6">
        <h2 className="text-sm font-bold uppercase text-center mb-2">Employment</h2>
        <div className="space-y-3 text-sm">
          {data.experience.map((job, i) => {
            const bullets = cleanBullets(job.bullets);
            return (
              <div key={i} className="print:break-inside-avoid">
                <div className="flex justify-between items-baseline gap-2">
                  <span className="font-bold">
                    {[job.title, job.company].filter(Boolean).join(", ")}
                  </span>
                  <span className="text-sm whitespace-nowrap">{fmtDate(job.start, job.end)}</span>
                </div>
                <BulletList bullets={bullets} className="list-disc list-outside ml-4 space-y-1 mt-1" />
              </div>
            );
          })}
        </div>
      </section>
        ),
        education: hasEducation(data) && (
      <section className="mb-6">
        <h2 className="text-sm font-bold uppercase text-center mb-2">Education</h2>
        <div className="space-y-3 text-sm">
          {data.education.map((edu, i) => (
            <div key={i} className="print:break-inside-avoid">
              <div className="flex justify-between items-baseline gap-2">
                <span className="font-bold">{edu.school || ""}</span>
                <span className="text-sm whitespace-nowrap">{fmtDate(edu.start, edu.end)}</span>
              </div>
              <div>
                {degreeLine(edu)}
                {edu.detail && <span> — {edu.detail}</span>}
              </div>
            </div>
          ))}
        </div>
      </section>
        ),
  };
  return (
    <div className="tpl-root bg-white tpl-pad font-serif text-black" style={tplRootStyle(accent)}>
      <header className="text-center mb-6 border-b border-black pb-4">
        {hasName(data) && (
          <h1 aria-level={2} className="text-2xl font-bold uppercase tracking-wide">{data.name}</h1>
        )}
        {hasTitle(data) && <div className="text-sm mt-1">{data.title}</div>}
        {contacts.length > 0 && (
          <div className="text-sm mt-2 flex justify-center gap-2 flex-wrap">
            {contacts.map((c, i) => (
              <span key={i} className="flex items-center gap-2">
                {i > 0 && <span aria-hidden="true">|</span>}
                {c}
              </span>
            ))}
          </div>
        )}
      </header>
      {orderedSections(order, sections, drag)}




    </div>
  );
}

/* 9. Compact */
export function Compact({ data, accent, order = DEFAULT_SECTION_ORDER, drag = null }) {
  const compTitle = "text-base font-bold uppercase mb-2 pb-1 border-b border-slate-200";
  const sections = {
        summary: hasSummary(data) && (
      <section className="mb-4">
        <SectionTitle className={compTitle}>Summary</SectionTitle>
        <p className={`text-[13px] leading-relaxed ${summaryMeasure}`}>{data.summary}</p>
      </section>
        ),
        skills: hasSkills(data) && (
      <section className="mb-4">
        <SectionTitle className={compTitle}>Skills</SectionTitle>
        <div className="flex flex-wrap gap-x-4 gap-y-0.5">
          {data.skills.map((s, i) => (
            <div key={i} className="text-[13px]">
              <span className="font-bold text-slate-900 mr-2">{s.label}</span>
              <span className="text-slate-500 italic">{s.items}</span>
            </div>
          ))}
        </div>
      </section>
        ),
        experience: hasExperience(data) && (
      <section className="mb-4">
        <SectionTitle className={compTitle}>Employment</SectionTitle>
        <div className="space-y-2.5">
          {data.experience.map((job, i) => {
            const bullets = cleanBullets(job.bullets);
            return (
              <div key={i} className="print:break-inside-avoid">
                <div className="flex justify-between items-baseline font-bold gap-2">
                  <span className="text-slate-900">{job.title || ""}</span>
                  <span className="text-[13px] font-normal text-slate-500 whitespace-nowrap">
                    {fmtDate(job.start, job.end)}
                  </span>
                </div>
                {job.company && <div className="text-[13px] font-bold mb-0.5 text-slate-600">{job.company}</div>}
                <BulletList bullets={bullets} className="list-disc list-outside ml-4 space-y-0.5 mt-0.5 text-[13px] text-slate-700" />
              </div>
            );
          })}
        </div>
      </section>
        ),
        education: hasEducation(data) && (
      <section className="mb-4">
        <SectionTitle className={compTitle}>Education</SectionTitle>
        <div className="space-y-2.5">
          {data.education.map((edu, i) => (
            <div key={i} className="print:break-inside-avoid">
              <div className="flex justify-between items-baseline font-bold gap-2">
                <span className="text-slate-900">{edu.school || ""}</span>
                <span className="text-[13px] font-normal text-slate-500 whitespace-nowrap">
                  {fmtDate(edu.start, edu.end)}
                </span>
              </div>
              {(edu.degree || edu.field) && (
                <div className="mt-0.5 text-[13px] font-bold text-slate-600">
                  {degreeLine(edu)}
                </div>
              )}
              {edu.detail && <div className="text-[13px] text-slate-700">{edu.detail}</div>}
            </div>
          ))}
        </div>
      </section>
        ),
  };
  return (
    <div
      className="tpl-root bg-white tpl-pad font-serif text-[13px] leading-[1.35]"
      style={tplRootStyle(accent)}
    >
      <CenteredHeader data={data} headerClass="text-center mb-6 border-b-2 pb-4" />
      {orderedSections(order, sections, drag)}




    </div>
  );
}

/* 10. 50/50 Split */
export function Split({ data, accent, margin = 96, pageW = 794, asideLabel = "Resume sidebar", order = DEFAULT_SECTION_ORDER, drag = null }) {
  const contacts = contactItems(data);
  const asideSections = {
          summary: hasSummary(data) && (
        <div className={`text-sm text-white/90 mb-8 leading-relaxed ${summaryMeasure}`}>{data.summary}</div>
          ),
          skills: hasSkills(data) && (
        <section className="print:break-inside-avoid">
          <h2 className="text-lg font-bold uppercase mb-4 border-b border-slate-200 pb-1">Skills</h2>
          <div className="space-y-1.5">
            {data.skills.map((s, i) => (
              <div key={i}>
                <div className="font-bold text-white text-sm">{s.label}</div>
                <div className="text-white/80 text-sm">{s.items}</div>
              </div>
            ))}
          </div>
        </section>
          ),
  };
  const mainSections = {
          experience: hasExperience(data) && (
        <section className="mb-6">
          <SectionTitle>Employment</SectionTitle>
          <div className="space-y-4">
            {data.experience.map((job, i) => (
              <ExperienceItem key={i} job={job} />
            ))}
          </div>
        </section>
          ),
          education: hasEducation(data) && (
        <section className="mb-6">
          <SectionTitle>Education</SectionTitle>
          <div className="space-y-4">
            {data.education.map((edu, i) => (
              <EducationItem key={i} edu={edu} />
            ))}
          </div>
        </section>
          ),
  };
  return (
    <div className="tpl-root bg-white flex font-sans" style={tplRootStyle(accent)}>
      <aside
        className="margin-region w-1/2 text-white"
        aria-label={asideLabel}
        style={{ backgroundColor: "#1e293b", padding: bandTextInset(margin, pageW / 2) }}
      >
        {hasName(data) && <h1 aria-level={2} className="text-4xl font-bold mb-2">{data.name}</h1>}
        {hasTitle(data) && <div className="text-white/80 mb-8">{data.title}</div>}
        {contacts.length > 0 && (
          <div className="space-y-3 text-sm text-white/90 mb-8">
            {contacts.map((c, i) => (
              <div key={i}>{c}</div>
            ))}
          </div>
        )}


        {orderedSections(order, asideSections, drag)}
      </aside>
      <div className="margin-region w-1/2 bg-white" style={{ padding: margin }}>
        {orderedSections(order, mainSections, drag)}


      </div>
    </div>
  );
}
