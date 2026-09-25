# Resume Builder — Plan & Build Spec

A simpler local-first clone of https://utiliome.com/tools/cv-builder/ (resumes only).
React web app, launched with `npm run dev`. No backend, no accounts, no server uploads.

## 1. Product

- Single-page app: **editor on the left, live A4 preview on the right**.
- **10 templates**, all rendering the same data. Every template must render correctly with
  both full sample data AND partially-filled data (empty sections are simply omitted).
- **Accent color picker** (global, applied to all templates).
- **PDF export = browser print** (`window.print()` + `@media print` CSS that prints only the
  A4 page). Real selectable text → ATS-friendly. No PDF library needed.
- **localStorage autosave** (debounced ~400ms). Buttons: "Load sample" (default Alex Mitchell
  data), "Reset" (empty resume).
- Data model, section order (Summary, Skills, Employment, Education) mirror the original site.

## 2. Stack

- **Vite + React 18 + Tailwind CSS v4** (use `@tailwindcss/vite` plugin, `@import "tailwindcss"`
  in `src/index.css`, no tailwind.config needed).
- UI font: **Plus Jakarta Sans** (Google Fonts `<link>` in index.html) for app chrome only.
- Resume templates use Tailwind `font-serif` / `font-sans` / `font-mono` system stacks
  (ATS-safe, no webfont loading inside the printed page).
- Keep it small: ~7 source files. No state library, no router, no UI kit.

### File layout
```
package.json, vite.config.js, index.html
src/main.jsx, src/index.css
src/data.js        # types, empty + sample data, localStorage helpers
src/App.jsx        # layout, state, autosave, print button, template/accent picker
src/Editor.jsx     # form panel (all input sections)
src/Preview.jsx    # A4 page frame + template registry + scaling
src/templates.jsx  # all 10 template components (one file)
```

## 3. Data model

```js
resume = {
  name: "Alex Mitchell",
  title: "Lead Software Engineer",
  email: "alex.mitchell@example.com",
  phone: "+1 (555) 123-4567",
  location: "San Francisco, CA, US",
  website: "alexmitchell.dev",
  summary: "Visionary software engineer with over 13 years of experience architecting highly scalable, local-first web applications. Deeply passionate about open-source ecosystems, data privacy, and redefining how users interact with browser-based tools. Proven track record of leading cross-functional teams to deliver enterprise-grade products from conception to millions of active users.",
  skills: [
    { label: "Frontend Architecture", items: "React, Next.js, TypeScript, Tailwind CSS, Redux, Zustand" },
    { label: "Backend & Systems", items: "Node.js, PostgreSQL, Redis, Docker, GraphQL, REST APIs" },
    { label: "Leadership", items: "Agile/Scrum, Product Strategy, Mentoring, Open Source" },
  ],
  experience: [
    { title: "Lead Engineer", company: "Acme Corp", start: "01/2023", end: "Present",
      bullets: [
        "Architected and launched a suite of 40+ local-first, privacy-focused productivity tools.",
        "Scaled application infrastructure to smoothly handle 100k+ Monthly Active Users.",
        "Designed the proprietary client-side PDF rendering engine using WebAssembly.",
        "Established company culture, managed product roadmap, and led community growth initiatives.",
      ]},
    { title: "Senior Staff Frontend Engineer", company: "TechNova Solutions", start: "03/2018", end: "12/2022",
      bullets: [
        "Spearheaded the migration of a legacy monolithic application to a modern React micro-frontend architecture.",
        "Improved Core Web Vitals (LCP and CLS) by 45%, directly contributing to a 15% increase in user retention.",
        "Mentored a team of 8 junior and mid-level engineers, establishing robust code-review guidelines.",
        "Authored the internal UI component library used across 12 different enterprise products.",
      ]},
    { title: "Senior Full Stack Developer", company: "Innovate Digital", start: "06/2013", end: "02/2018",
      bullets: [
        "Developed robust RESTful APIs using Node.js and PostgreSQL handling 5M+ daily requests.",
        "Implemented real-time collaboration features using WebSockets and Redis.",
        "Reduced server hosting costs by 30% through Docker containerization and AWS ECS optimization.",
      ]},
    { title: "Web Developer", company: "Global Web Agency", start: "05/2010", end: "05/2013",
      bullets: [
        "Built custom e-commerce and CMS platforms for Fortune 500 clients.",
        "Led the transition from jQuery to early SPA frameworks (AngularJS).",
        "Optimized database queries for massive inventory systems.",
      ]},
  ],
  education: [
    { school: "National Technical University", degree: "Master of Science", field: "Computer Science",
      start: "09/2008", end: "05/2010", detail: "Graduated with Honors" },
    { school: "State Engineering College", degree: "Bachelor of Science", field: "Software Engineering",
      start: "09/2004", end: "05/2008", detail: "3.9 GPA" },
  ],
}
```

- Dates are free-text (e.g. `01/2023`, `Present`). Rendered as `{start} – {end}` (en dash).
  If `end === "Present"` keep as-is. If start/end empty, render what exists.
- Bullets edited as a textarea, one bullet per line (split on `\n`, trim, drop empties).
- Sections render only if they have content (non-empty summary / skills list / experience / education).
- `emptyResume` = same shape, all strings "" / arrays [].

## 4. Design system (app chrome) — from UI/UX Pro Max "Minimalism & Swiss"

- Tokens (CSS vars in index.css):
  `--color-primary:#1E3A5F; --color-on-primary:#FFFFFF; --color-secondary:#2563EB;
   --color-accent:#16A34A; --color-background:#F8FAFC; --color-foreground:#0F172A;
   --color-card:#FFFFFF; --color-muted:#E9EEF5; --color-muted-foreground:#475569;
   --color-border:#CBD5E1; --color-destructive:#DC2626; --color-ring:#1E3A5F`
- UI: white cards, hairline borders, subtle hover (200ms), sharp/small shadows, clear type hierarchy.
- SVG icons only (inline heroicons-style paths). **No emoji.**
- Accessibility: every input has a visible `<label htmlFor>`; visible focus rings
  (`focus:ring-2 focus:ring-[var(--color-ring)]`); contrast ≥ 4.5:1; `cursor-pointer` on all
  clickable elements; respect `prefers-reduced-motion` (only use transitions, nothing essential animated).
- Responsive: work desktop-first (it's a two-pane tool); at <1024px stack editor above preview.

### Layout
- **Top bar** (h-14, white, border-b): left = small SVG doc icon + "Resume Builder" (font-semibold);
  right = `Load sample` (ghost), `Reset` (ghost, destructive text), `Download PDF` (primary navy, white text, printer SVG icon).
- **Template strip** (below top bar, white, border-b, horizontal scroll): 10 thumbnails.
  Each thumbnail = the actual template component rendered inside `w-[150px] h-[200px] overflow-hidden`
  with inner content `style="width:800px; transform:scale(0.1875); transform-origin:top left"` (800×1131 page → 150×212 visible).
  Selected: ring-2 ring-[#2563EB] + name in primary color. Below each thumb: name (text-xs).
- **Accent picker**: row of 6 swatches (#2563EB blue, #059669 emerald, #DC2626 red, #7C3AED violet, #1E3A5F navy, #0F172A black)
  + `<input type="color">` for custom. Placed at the right end of the template strip.
- **Body**: flex. Left editor `w-[400px] shrink-0 overflow-y-auto` (bg white, border-r).
  Right preview: `flex-1 bg-[#F8FAFC] overflow-auto`, A4 page `800×1131px` (CSS px, = A4 at 96dpi)
  centered with `shadow-lg`, scaled to fit container width via a measured wrapper
  (`transform: scale(k)`; k = min(1, (containerWidth-48)/800)). Page id `resume-page`.
- A4 height constant: 1131px. Templates use `min-h-[1131px]`; content flows naturally and
  pagination across print pages works via `break-inside-avoid` on items.

## 5. Editor panel sections (top → bottom)

Card style: `bg-white rounded-lg border border-[var(--color-border)] p-4 space-y-3`,
section header `text-xs font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)]`.

1. **Personal** — name, job title, email (type=email), phone, location, website. Single/two-column inputs.
2. **Summary** — textarea (rows 5).
3. **Skills** — rows of [label input | items input] + remove (×) button; "+ Add skill" button.
4. **Employment** — per entry (card-in-card, border, rounded, p-3): title, company, start, end (2-col grid),
   bullets textarea (rows 4, placeholder "One achievement per line"), controls: ↑ ↓ (reorder) and × (remove).
   "+ Add position" button.
5. **Education** — per entry: school, degree, field, start, end (2-col), detail, ↑ ↓ × . "+ Add education" button.

All inputs: `w-full rounded-md border border-[var(--color-border)] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--color-ring)] bg-white`.
Buttons ≥ 44px hit area where practical. Reorder buttons swap array items (no drag-and-drop).

## 6. TEMPLATES — exact specs (10)

Common page root for every template:
`<div class="w-full max-w-[800px] mx-auto bg-white min-h-[1131px] font-{font}" style="--accent:{accent}">`
(templates decide their own padding/background).
Section header helper (most templates):
`<h2 class="text-lg font-bold uppercase mb-4 border-b border-slate-200 pb-1" style="color:var(--accent)">Title</h2>`
Experience item (classic family):
```
<div class="print:break-inside-avoid">
  <div class="flex justify-between items-baseline font-bold">
    <span class="text-slate-900">{title}</span>
    <span class="text-sm font-normal text-slate-500">{start} – {end}</span>
  </div>
  <div class="text-sm font-bold mb-1 text-slate-600">{company}</div>
  <ul class="list-disc list-outside ml-4 space-y-1 mt-1 text-sm text-slate-700">{bullets}</ul>
</div>
```
Education item (classic family):
```
<div class="print:break-inside-avoid">
  <div class="flex justify-between items-baseline font-bold">
    <span class="text-slate-900">{school}</span>
    <span class="text-sm font-normal text-slate-500">{start} – {end}</span>
  </div>
  <div class="mt-1 text-sm font-bold text-slate-600">{degree} in {field}</div>
  {detail && <div class="text-sm text-slate-700">{detail}</div>}
</div>
```
Skills row (classic family): `<div class="text-sm"><span class="font-bold text-slate-900 mr-2">{label}</span><span class="text-slate-500 italic">{items}</span></div>`

### 1. `classic` — "Classic Serif"
Root: `p-10 font-serif`.
Header: `text-center mb-8 border-b-2 pb-6` (border-color = accent).
- h1 `text-4xl font-bold mb-2` color=accent
- title `text-xl text-slate-600 mb-3 italic`
- contacts: `flex flex-wrap justify-center items-center gap-x-3 text-sm text-slate-500`, items joined by "•" spans.
Summary: `mb-6 text-sm`, `<p class="leading-relaxed">`.
Skills: header, then `space-y-1` rows. Employment: `space-y-4` items. Education: `space-y-4` items. Sections `mb-6`.

### 2. `modern` — "Modern Sans" (clean lines, bold headers, two-column flow)
Root: `p-10 font-sans`.
Header (full width, centered, clean):
- h1 `text-4xl font-black tracking-tight mb-2 text-slate-900`
- title `text-xl mb-4` color=accent, font-semibold
- contacts `flex flex-wrap justify-center gap-x-6 text-sm text-slate-500` (plain, no bullets).
Then a `flex` two-column flow:
- Left `w-1/3 pr-6 border-r border-slate-200 mb-8`: Skills section (header, `space-y-2` rows; label `font-bold text-slate-900 block`, items `text-sm text-slate-600`).
- Right `w-2/3 pl-6`: Employment (space-y-4) and Education (space-y-4) stacked.
Section headers: `text-base font-bold uppercase mb-3 pb-1 border-b-2` border + color = accent.

### 3. `dark` — "Dark Sidebar" (colored sidebar for skills)
Root: `flex font-sans min-h-[1131px]`.
- Left `w-1/3 text-white p-8` with `background-color: var(--accent)`:
  h1 `text-3xl font-bold mb-2`; title `text-white/80 mb-8`;
  contacts `space-y-3 text-sm text-white/90 mb-8` (one div per value);
  summary `text-sm text-white/90 mb-8 leading-relaxed`;
  Skills section: header `text-lg font-bold uppercase mb-4 border-b border-white/30 pb-1` (white), rows `space-y-1.5` (label `font-bold`, items `text-white/80 text-sm`).
- Right `w-2/3 p-8 bg-white`: Employment + Education (classic item markup), headers use accent.

### 4. `minimalist` — "Minimalist" (lots of whitespace, extremely clean)
Root: `p-12 font-sans`.
Header: `mb-10 pb-6 border-b border-slate-200`:
- h1 `text-4xl font-semibold mb-2 text-slate-900`
- title `text-xl text-slate-500 mb-4`
- contacts `flex flex-wrap gap-4 text-sm text-slate-500`
Summary: `mb-8 text-sm leading-relaxed text-slate-600`.
Sections: `mb-8`; headers `text-sm font-semibold uppercase tracking-widest text-slate-400 mb-4` (NO border, NO accent — accent only on name? no: keep entirely gray; accent not used here).
Skills: `space-y-1` rows (label bold, items normal, not italic). Employment/Education `space-y-5`, items with `text-sm` bullets, dates `text-sm text-slate-400`.

### 5. `executive` — "Executive" (dense, 10+ yrs)
Root: `p-10 font-serif` with tighter spacing: sections `mb-4`, items `space-y-3`, line-height tighter (`leading-[1.35]` on root), body text `text-[13px]` (keep h1/h2 sizes from classic).
Otherwise identical structure to classic (centered header, accent, bordered headers) — plus skills rendered as `flex flex-wrap gap-x-4 gap-y-1` inline rows to save vertical space.

### 6. `creative` — "Creative" (bold colors, unique header)
Root: `font-sans`.
- Full-bleed header: `p-12 text-white` with `background-color: var(--accent)`:
  h1 `text-5xl font-black mb-3`; title `text-2xl font-light opacity-90 mb-6`;
  contacts `flex flex-wrap gap-6 text-sm opacity-80`.
- Body `p-12`:
  Summary: `mb-8 text-sm italic text-slate-600 text-center leading-relaxed`.
  Skills: `mb-6` header (accent), `space-y-1` rows. Employment `mb-6` `space-y-4`. Education `mb-6` `space-y-4`.

### 7. `tech` — "Tech / Dev" (monospaced, dark accents)
Root: `bg-slate-900 text-slate-300 font-mono`.
- Header `p-10 border-b border-slate-800`:
  h1 `text-3xl font-bold text-white mb-2`; title `text-lg mb-4` color=accent;
  contacts `flex flex-col gap-1 text-sm text-slate-500`:
  `$ echo {email}` / `$ call {phone}` / `$ cd {location}` / `$ curl https://{website}` (each line only if value present).
- Body `p-10`:
  Skills: header `text-lg font-bold uppercase mb-4 border-b border-slate-700 pb-1` color=accent; rows `space-y-1` (label `font-bold text-slate-100`, items `text-slate-400`).
  Employment: header `text-sm font-bold uppercase mb-4 mt-8` color=accent prefixed `&gt; `; items in `space-y-6 pl-4 border-l border-slate-700`; each item `relative` with dot `absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-slate-900 border-2` (border-color=accent); title `font-bold text-slate-100`; meta `text-sm text-slate-400 mb-2` = `{company} | {start} – {end}`; bullets `text-sm text-slate-300`.
  Education: same timeline pattern; meta = `{degree} in {field} | {start} – {end}`; detail below.

### 8. `academic` — "Academic" (LaTeX style, publications)
Root: `p-12 font-serif text-black`.
- Header `text-center mb-6 border-b border-black pb-4`:
  h1 `text-2xl font-bold uppercase tracking-wide` (NO accent — pure black);
  contacts `text-sm mt-2 flex justify-center gap-2 flex-wrap` joined by `|` spans.
- Sections `mb-6`; headers `text-sm font-bold uppercase text-center mb-2` (black, no border).
- Skills: `flex flex-wrap gap-x-4 gap-y-1` rows (label bold, items `text-slate-600 italic`).
- Employment items `space-y-3 text-sm`: single line `font-bold` = `{title}, {company}` + date on right; bullets below. (No separate company line.)
- Education items `space-y-3 text-sm`: school + date line bold; second line `{degree} in {field}` (+ ` — {detail}` if present).

### 9. `compact` — "Compact" (max data on one page)
Root: `p-8 font-serif text-[13px] leading-[1.35]`.
Structure = classic (centered header etc.) but:
- Header: h1 `text-3xl`, `mb-6 pb-4`; summary `mb-4 text-[13px]`.
- Sections `mb-4`; headers `text-base mb-2 pb-1`.
- Skills inline `flex flex-wrap gap-x-4 gap-y-0.5`.
- Employment/Education `space-y-2.5`; bullets `space-y-0.5 text-[13px]`.

### 10. `split` — "50/50 Split" (balanced two-column)
Root: `flex font-sans min-h-[1131px]`.
- Left `w-1/2 text-white p-8` with `background-color:#1e293b` (FIXED slate-800, not accent):
  h1 `text-4xl font-bold mb-2`; title `text-white/80 mb-8`;
  contacts `space-y-3 text-sm text-white/90 mb-8` (one div each);
  summary `text-sm text-white/90 mb-8 leading-relaxed`;
  Skills: header `text-lg font-bold uppercase mb-4 border-b border-slate-200 pb-1` (white text), rows `space-y-1.5` (label bold white, items `text-white/80`).
- Right `w-1/2 p-8 bg-white`: Employment + Education (classic item markup, `space-y-4`), headers use accent.

Template registry (Preview.jsx):
```js
TEMPLATES = [
  { id:"classic", name:"Classic Serif", desc:"Standard, professional ATS-friendly layout", Component:Classic },
  { id:"modern",  name:"Modern Sans",  desc:"Clean lines, bold headers, two-column flow", Component:Modern },
  { id:"dark",    name:"Dark Sidebar", desc:"Eye-catching colored sidebar for skills", Component:DarkSidebar },
  { id:"minimalist", name:"Minimalist", desc:"Lots of whitespace, extremely clean", Component:Minimalist },
  { id:"executive", name:"Executive", desc:"Dense, optimized for 10+ years experience", Component:Executive },
  { id:"creative",  name:"Creative",   desc:"Bold colors, unique header structure", Component:Creative },
  { id:"tech",      name:"Tech / Dev", desc:"Monospaced fonts, dark accents", Component:Tech },
  { id:"academic",  name:"Academic",   desc:"LaTeX style, great for publications", Component:Academic },
  { id:"compact",   name:"Compact",    desc:"Squeezes maximum data onto one page", Component:Compact },
  { id:"split",     name:"50/50 Split",desc:"Perfectly balanced two-column design", Component:Split },
]
```

## 7. Print / PDF export

In `src/index.css`:
```css
@media print {
  @page { size: A4; margin: 0; }
  html, body { background: white !important; }
  body * { visibility: hidden; }
  #resume-page, #resume-page * { visibility: visible; }
  #resume-page { position: absolute; left: 0; top: 0; width: 210mm; min-height: auto;
                 box-shadow: none !important; transform: none !important; }
  * { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
}
```
Also set `print-color-adjust: exact` on the page in screen CSS so sidebar colors are faithful.
The scaling wrapper must be disabled in print (transform: none) — handled by the rules above
(apply transform to a wrapper, id `resume-scale-wrap`, and override `#resume-scale-wrap { transform:none !important }` in print).
"Download PDF" button just calls `window.print()`.

## 8. State & persistence (App.jsx)

- `const [resume, setResume] = useState(load())` — load from localStorage key `resume-builder:v1`,
  falling back to SAMPLE (data.js exports `sampleResume`, `emptyResume`).
- `useEffect` debounced 400ms → `localStorage.setItem`.
- `const [templateId, setTemplateId]` + `const [accent, setAccent]` also persisted in the same object.
- Updater helpers: `setField(k,v)`, `updateList(id, k, v)`, `addToList`, `removeFromList`, `moveInList(list,id,dir)`.
- Reset: `setResume(emptyResume)` with `confirm()` dialog.

## 9. Acceptance / verification checklist (must ALL pass)

1. `npm install` clean; `npm run build` clean (no errors); `npm run dev` serves at :5173.
2. All 10 templates render with sample data — visually correct per specs above (verify each via browser screenshot).
3. All 10 templates render with an EMPTY resume (no sections shown, no crashes, no "undefined"/"null" text; contact lines skipped).
4. Editing name/summary in the editor updates the preview instantly; add/remove/reorder works for skills, experience, education.
5. Reload page → data + template + accent restored from localStorage. "Load sample" / "Reset" work.
6. Accent picker recolors the active template (and thumbnails).
7. `window.print()` CSS: only `#resume-page` visible, A4, no scaling, colored sidebars print (print-color-adjust exact).
8. No console errors in dev.
9. Accessibility: labels on all inputs, visible focus rings, no emoji icons.

## 10. Notes for implementer

- The original site's static preview renders Classic/Executive/Compact/Modern with identical
  markup (they differ only via live-app CSS vars). The specs above deliberately give each a
  distinct, description-faithful design — that is intended.
- `&` in JSX text is fine; use `–` (en dash) for date ranges.
- Keep the preview page exactly 800×1131 CSS px in all templates so pagination matches A4.
- Do not add dependencies beyond react, react-dom, vite, @vitejs/plugin-react, tailwindcss, @tailwindcss/vite.
