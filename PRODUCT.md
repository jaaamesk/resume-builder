# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Job seekers (public audience, confirmed) preparing application-ready resumes, working on desktop in a browser. Situation: applying through ATS-filtered portals; they need clean, ATS-parseable output quickly, without creating accounts or uploading their data anywhere.

## Product Purpose

A local-first resume builder that lets anyone compose an ATS-friendly resume in the browser and export it as real selectable text via browser print-to-PDF, with no accounts, backend, or uploads. Success: a job seeker goes from blank page to submitted resume without their data ever leaving their machine.

## Positioning

Local-first (resume data never leaves the browser — no accounts, no uploads) plus ATS-friendly export (real selectable text via print-to-PDF, no PDF library), across 10 templates sharing one data model. The privacy mechanism is what a server-based builder cannot truthfully copy: nothing is ever sent anywhere.

## Operating Context

- Desktop-first tool: live paginated page preview on a scrolling desk; a 356px editor panel floats right at ≥1024px and becomes a bottom-anchored full-width sheet at ~60vh with a grab bar (collapsed by default) below 1024px, leaving the page visible and scrollable above it.
- Workflow: fill in the editor → watch the live preview → choose template, accent, text size, and margins → browser print dialog → save as PDF → submit through an ATS portal.
- Persistence is localStorage only (key `resume-builder:v2` — the v1 key is migrated on first load — debounced ~400ms autosave). Clearing browser data loses the resume; the editor states this trade plainly and Download backup writes every resume as one plain-JSON file to the user's own disk (no import UI, no sync).
- Run locally with `npm run dev` (Vite, :5173); production build via `npm run build`.

## Capabilities and Constraints

Confirmed, shipped capabilities:

- Single-page app: live paginated preview (A4 or US Letter) with a floating editor panel.
- 10 templates (classic, modern, dark, minimalist, executive, creative, tech, academic, compact, split), all rendering the same data; every template must render correctly with both full sample data and partially-filled/empty data (empty sections omitted, no crashes).
- Global accent color picker (6 swatches + custom input) applied across all templates; swatches chosen so white on-accent text clears WCAG AA; light accents are auto-darkened for accent text on chrome and paper, hue preserved.
- Text-size scaling (85–110%) that scales resume text only; margins and layout stay fixed.
- Page-margin control (0.5″ / 0.75″ / 1″) on every template: padding-based templates band the paper, bleed templates inset their text while color fields keep bleeding to the paper edge. Per-template defaults: Dark Sidebar, Tech / Dev, and Split open at 0.5″, all others at 0.75″; switching templates adopts the new default only while your margin still equals the previous template's default, so a customized margin survives.
- PDF export = browser print (`window.print()` + `@media print` CSS printing only the page): real selectable text, ATS-friendly, no PDF library.
- Page-count estimate badge; URL hash reflects template and scale (`#tpl=…&scale=…`).
- Load sample / Reset buttons; Load sample confirms only when the resume holds content, Reset always confirms, row removal confirms when the row holds content, and every committed destruction keeps one in-world undo in the status region for an 8s window.
- Reorder (↑↓), add, and remove controls for skills, experience, and education entries; bullets edited as one-per-line textarea.

Added in the Identity Card redesign round (shipped):

- **Multiple saved resumes** — save, name, switch between, and manage several resumes; localStorage v2 store with v1 migration and last-resume protection.
- **Paginated preview** — one sheet card per printed page with item-aware breaks matching print; per-template margin system with per-template defaults (0.5″ for dark/tech/split, 0.75″ otherwise).
- **Identity Card world** — collapsible template deck, floating collapsible editor, ink shell, spot-ink system (recorded in DESIGN.md).

Still deferred:

- **Desktop wrapper** — eventually a one-click launchable application; the web app remains the design surface (local-first, no backend, already well-suited to a shell).

Constraints:

- Paper: A4 (794×1123 CSS px as shipped) and US Letter (816×1056) are both implemented; the print `@page` size follows the selection.
- Dependencies limited to: react, react-dom, vite, @vitejs/plugin-react, tailwindcss, @tailwindcss/vite. No state library, no router, no UI kit; keep it small (~7 source files).
- No webfonts inside the printable page — templates use ATS-safe system font stacks. Archivo (Google Fonts) is app-chrome only.
- Dates are free-text (e.g. `01/2023`, `Present`), rendered with en-dash ranges.
- Icons are inline SVG only; no emoji.
- Open decisions: public deployment/hosting target is undecided (repo has no remote; currently local-only).

## Brand Commitments

- Product name: "Resume Builder".
- Modeled on utiliome.com/tools/cv-builder (resumes only): the data model and section order (Summary, Skills, Employment, Education) mirror the original site — binding reference.
- App chrome uses Archivo (Identity Card world, confirmed in the redesign brief); resume templates never load webfonts.

## Evidence on Hand

- `PLAN.md` — the full build spec: product definition, data model, exact specs for all 10 templates, print CSS, and the acceptance checklist.
- `src/data.js` — sample resume (Alex Mitchell), empty resume, localStorage helpers.
- `src/templates.jsx` — the 10 template implementations.
- Git history: initial build commit plus the margin-control/accessibility commit.
- Absent (do not fabricate): testimonials, user data or analytics, deployed URL, logo or marketing assets.

## Product Principles

1. Privacy by architecture — resume content never leaves the browser; no accounts, no uploads, and no future feature may quietly change that.
2. ATS-safe output is a hard promise — export stays real selectable text with ATS-safe fonts; never rasterize the page or embed webfonts in the printable output.
3. One data model, every template — all templates render the same resume and degrade cleanly on empty data; no template-specific forks of the model.
4. Small by choice — minimal dependencies and file count; boring technology over clever.
5. Accessible by default — labeled inputs, visible focus, ≥4.5:1 contrast, and reduced-motion support are baseline, not features.

## Accessibility & Inclusion

Established standard (PLAN.md §4, reinforced by shipped work): every input has a visible `<label htmlFor>`; visible focus rings on all controls (`focus:ring-2` / `focus-visible:outline`); contrast ≥ 4.5:1 including accent-on-white text; `cursor-pointer` on all clickable elements; `prefers-reduced-motion` respected (transitions only, nothing essential animated); buttons ≥ 44px hit area where practical.