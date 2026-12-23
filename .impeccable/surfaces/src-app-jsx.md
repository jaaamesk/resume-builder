---
version: 1
slug: "src-app-jsx"
primary_target: "src/App.jsx"
related_targets: []
---

# Surface brief — Resume Builder app (redesign)

Mode: operate · Platform: web · Primary target: src/App.jsx (app shell; whole single-page app)

## Scope

Full visual-world replacement of the existing single-page resume builder, plus two feature additions: multiple saved resumes (quick switcher) and US Letter paper support (A4 remains the default).

## Audience and job

Job seekers on desktop applying through ATS portals. Build a submittable, ATS-friendly resume and export it as real selectable text via browser print. Preview-first: the page is the hero, chrome recedes.

## Proof

Blank page to submittable resume without data leaving the machine. Two resumes for two job types, switched without lost work. SAVED state visible, never lost silently.

## Direction

The Identity Card — assigned by the roll, user-confirmed on the decision page. Business-card and letterhead world: bond-stock desk ground, ink shell bar, one committed spot color (the accent picker is the spot ink), hairline rules, small-caps labels, precise name lockup, floating card-stock editor panel, collapsed template deck. Six donated disciplines: restyle-never-restructure (split-flap); picker-and-page-are-one-space (catalog); rank-by-weight/case/reversal (timetable); inspectable margin grid (Crouwel); templates-as-specimens (bitmap); state-stamps-itself (ticket wallet). Compositional reference: .impeccable/mocks/decision/assigned.html — the build matches its arrangement, palette, type, and density, and owes the responsive page, below-fold content, and every state the sketch skipped.

## Constraints

- Preserve: 10 templates (full and empty data), print-to-PDF (only the page, colored sidebars exact), accent picker, text-size 85–110%, margins 0.5/0.75/1″, localStorage autosave, load sample/reset, page-count estimate, URL hash.
- Dependencies: react, react-dom, vite, @vitejs/plugin-react, tailwindcss, @tailwindcss/vite only. No new deps. No state library, no router, no UI kit.
- Printable page: ATS-safe system font stacks only, no webfonts, real selectable text. Chrome font may be a webfont (Archivo).
- Paper: A4 default (794×1123 CSS px as shipped) plus US Letter (816×1056 CSS px); @page size follows the selection.
- Accessibility: labels on all inputs, visible focus, ≥4.5:1 contrast, prefers-reduced-motion, ≥44px hit areas where practical.
- Process (user spec): implement via subagent, test after implementation, review via subagent, commit nothing.

## Open decisions

None material. Desktop wrapper deferred; public deployment undecided.

## Direction contract

THESIS: A resume builder that behaves like fine stationery — the document is a card laid on a desk, precise, warm, unmistakably yours — refusing the category default of a white SaaS toolbar wrapped around a cramped preview.

OWN-WORLD: Bond-stock ground (#f5f1e8 desk, #fffef9 card stock), ink shell (#191713), one committed spot color — the user's accent, default navy #1e3a5f — owning the lockup, rules, and primary action; hairline rules (#ddd5c2); small-caps tracked labels in Archivo; Georgia serif confined to the ATS-safe page; card-stock panels with soft deboss shadows.

STORY: The seeker sits down, sees their resume already centered like a card on the desk, believes nothing leaves this machine (the stamp reads SAVED), edits in a floating panel, switches templates and resumes from collapsed controls, and leaves with a parseable printable PDF.

FIRST VIEWPORT: 1440×900 per the picked sketch: 64px ink top bar (lockup left; resume switcher, SAVED stamp, Download PDF right); warm desk below; A4 page centered with a 42px spot-color name lockup; 356px floating editor panel right, collapsible; template-deck popover top-left; margin-grid toggle bottom-left.

FORM: The Identity Card — business cards, letterhead & identity print; 7th of the grounded list, assigned by roll. seed:31e2e061b9607fd3

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
