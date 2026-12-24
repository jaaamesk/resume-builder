---
name: Resume Builder
description: Local-first, ATS-safe resume builder staged as identity print — one card on a warm desk, one spot ink, printed to a real selectable-text PDF.
world: "the-identity-card"
colors:
  desk: "#f5f1e8"
  card: "#fffef9"
  ink: "#191713"
  ink-soft: "#57534e"
  hairline: "#ddd5c2"
  muted: "#8a8171"
  spot: "#1e3a5f"
  danger: "#dc2626"
  placeholder: "#6f6b66"
  template-slate: "#1e293b"
typography:
  chrome-body:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: "1.43"
  chrome-label:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 600
    letterSpacing: "0.18em"
  chrome-fieldlabel:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 500
  chrome-title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 700
    letterSpacing: "0.22em"
  status-guidance:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: "1.375"
    # ≥1024px the stress guidance is 12px at rgba(245,241,232,0.8) (≈10:1 on
    # ink) with a 22rem measure; below 1024px the 64px bar is at capacity, so
    # it steps down to 0.625rem muted as a compact whisper.
  page-serif:
    fontFamily: "ui-serif, Georgia, Cambria, 'Times New Roman', Times, serif"
  page-sans:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', 'Noto Sans', Arial, sans-serif"
  page-mono:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace"
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  panel: "10px"
  full: "9999px"
shadows:
  chip: "0 10px 26px -12px rgba(25, 23, 19, 0.35)"
  panel: "0 22px 50px -18px rgba(25, 23, 19, 0.4)"
  page: "0 30px 70px -24px rgba(25, 23, 19, 0.45), 0 2px 10px rgba(25, 23, 19, 0.14)"
spacing:
  control-sm: "36px"
  control: "40px"
  control-lg: "44px"
  panel-inset: "20px"
  section-gap: "12px"
components:
  chip:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink-soft}"
    typography: "{typography.chrome-label}"
    rounded: "{rounded.md}"
    height: "40px"
    padding: "0 14px"
    shadow: "{shadows.chip}"
  chip-hover:
    textColor: "{colors.ink}"
  chip-press:
    backgroundColor: "{colors.desk}"
  button-primary:
    backgroundColor: "{colors.desk}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "44px"
    padding: "0 16px"
  button-primary-hover:
    backgroundColor: "#ffffff"
  button-ghost-ink:
    backgroundColor: "rgba(245, 241, 232, 0.08)"
    textColor: "{colors.desk}"
    rounded: "{rounded.md}"
    height: "44px"
    padding: "0 12px"
  save-status:
    textColor: "{colors.desk}"
    typography: "{typography.chrome-label}"
    dot: "6px round, rgba(245,241,232,0.45) saved / 0.9 saving / danger on a failed write"
    guidance: "{typography.status-guidance} one line under the stamp: when a write fails (storage unavailable, private mode, quota, cleared data), when a newer store arrived from another tab, and after a print pass (Save as PDF for selectable text)"
    note: "quiet status region, not a control: no box, no hover, no pointer cursor; a committed destruction replaces the stamp with an undo offer (Removed/Deleted/Replaced/Cleared — Undo, 8s window) in the same voice, and one afterprint pass stamps Print dialog closed for the same window; the undo offer keeps priority while open; when the stored payload itself can't be read it is quarantined under a timestamped key (resume-builder:v2:corrupt-…) and the region opens in place of the stamp — Not saved with the guidance 'Couldn't read your saved data — kept a copy of the damaged file.' and an underlined 'Download it' action for the preserved raw file, holding until the first successful save cycle restores the normal stamp"
  input:
    backgroundColor: "#ffffff"
    textColor: "{colors.ink}"
    typography: "{typography.chrome-body}"
    rounded: "{rounded.md}"
    height: "40px"
    padding: "0 12px"
  field-label:
    textColor: "{colors.ink-soft}"
    typography: "{typography.chrome-fieldlabel}"
  panel-editor:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.panel}"
    width: "356px"
  popover:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.lg}"
    border: "{colors.hairline}"
    shadow: "{shadows.panel}"
    header: "px-4 pt-3 pb-2 row: chrome-label title + 36px close button"
    bodyPadding: "px-4 pb-4"
  specimen:
    backgroundColor: "#ffffff"
    rounded: "{rounded.md}"
    width: "132px"
  swatch:
    backgroundColor: "transparent"
    rounded: "{rounded.full}"
    height: "32px"
    width: "32px"
---

# Design System: Resume Builder

## Overview

**Creative North Star: "The Identity Card"**

The app behaves like fine stationery: the resume is a single card laid on a bond-stock desk, and everything that is not the page recedes into an ink shell. The desk ground is warm paper, floating surfaces are card stock, structure is drawn with hairline rules instead of panels or gradients, and one committed spot color — the user's accent, navy by default — inks the lockup dot, active states, focus rings, the margin grid, and text selection. Chrome type is Archivo set in tracked small caps for labels and titles; the page itself is the one object that leaves the chrome world, typeset in ATS-safe system stacks so the printed PDF stays real selectable text.

This world replaced a previous, unrecorded visual system — a white SaaS toolbar wrapped around a cramped preview — that left no DESIGN.md or sidecar behind. This document is therefore the system's first and only record, written from the shipped build: every token and rule here was extracted from the built stylesheet, the components, or live computed styles, and where plan and build diverge the build wins.

The page is the hero and the chrome recedes: the ink bar carries only identity, switching, save state, and export; editing, templates, and controls live as floating card-stock surfaces, collapsed chips, or auto-hiding desk floats that yield to the page while it scrolls. Motion is a single 200ms settle — popovers drop in, the panel slides — and `prefers-reduced-motion` removes all of it.

**Key Characteristics:**

- Warm desk ground with a single bright card-stock page; an ink shell bar above.
- One spot color (the user accent) owns lockup, active states, focus, grid, and selection.
- Hairline 1px rules as the only structural device; soft deboss shadows for lift.
- Tracked small-caps Archivo labels (10–13px, 0.14–0.24em tracking) as the chrome voice.
- ATS-safe system-font page; no webfonts on paper; print forces pure white.
- Templates shown as live specimens, not thumbnails; state stamps itself (SAVED).

## Colors

The palette is stationery: warm paper, warm ink, one spot accent, and a single red reserved for destruction.

### Primary

- **Spot Ink** (#1e3a5f default, user-set by the accent picker): the world's one committed accent. It owns the switcher's lockup dot, active resume and template states, focus rings and outlines, margin-grid dashes, the text-selection background, and the template's name, section titles, and rules on the page. The app overrides `--spot` inline at the root from the accent picker; the six shipped swatches were chosen so white text on the swatch clears WCAG AA (≥4.5:1). On the Tech / Dev dark ground, accent-colored text uses a lightened tint of the accent (`--accent-on-dark`: color-mix of 42% accent and white) so headings clear AA on slate-900 — raw accent is never used as text on a dark ground. Chrome text that carries the accent (active switcher row, margin-grid chip state, deck count, selected specimen name) uses `--spot-text`: the accent as-is when it already clears 4.5:1 on card stock, otherwise the accent mixed toward ink in 5% steps until it clears; raw spot stays for fills, dots, rings, dashes, and selection. The same single-source rule (`legibleAccentText` in data.js) governs accent text on the printable page through `--accent-on-paper`, computed against paper white, so screen, print, and deck specimens share one variant; fills, rules, and bands always keep the raw accent.
- **Danger** (#dc2626): destructive text and hover wash only — Reset, delete icons. Never decorative.

### Neutral

- **Desk** (#f5f1e8): the ground behind everything; also the ink bar's light text and the primary button's face (reversal, not a second white).
- **Card Stock** (#fffef9): every floating surface and the on-screen page; print collapses it to pure white.
- **Ink** (#191713): the shell bar, primary page text on chrome, and the pressed toggle face.
- **Ink Soft** (#57534e): secondary text on card stock — labels, chips, metadata (7.5:1 on card).
- **Muted** (#8a8171): secondary text on ink only (4.7:1 on ink); never on card stock.
- **Hairline** (#ddd5c2): 1px borders, dividers, and scrollbars — the structural device.
- **Placeholder** (#6f6b66): input placeholder tone; clears 4.5:1 on white where the preflight alpha default would not.
- **Template Slate** (#1e293b): fixed interior color of the Split template's left column, mandated by the product spec (PLAN.md) — template-internal, never used in chrome.

### Named Rules

**The Spot Ink Rule.** One accent, one job: every element that means "chosen, active, here" wears the spot color, and no second accent may sit beside it.

**The Desk-and-Card Rule.** The chrome is ink shell over warm desk; card stock appears only on the page and on floating surfaces that hover above the desk. Light text on ink is the desk color reversed — never a second white.

## Typography

**Chrome / Page fonts:** the chrome is Archivo (Google Fonts, 400/500/600/700), a grotesque with printing-press confidence, set in tracked small caps for labels and titles; the page is typeset entirely in ATS-safe system stacks — serif, sans, or mono per template — because the printed PDF must remain real selectable text that ATS parsers and print engines reproduce with system fonts, never a webfont.

### Hierarchy

- **Chrome title / lockup** (13px, 700, uppercase, 0.22–0.24em tracking): the ink-bar lockup and the editor header.
- **Chrome label** (11px, 600, uppercase, 0.18em tracking — one tracking for the whole label role): section headings, chips and collapsed triggers, the save status, popover headers, switcher metadata, page indicators. Field labels sit one step softer (11px, 500, untracked).
- **Control names** (14px, 500, sentence case, chrome-body): the bar's named controls — the switcher trigger's resume name and the Download PDF label — so the bar speaks in one voice beside its tracked wordmark and status.
- **Status guidance** (10px, 400, sentence case, muted): the single explanatory line under the save stamp — when a storage write fails (private mode, quota, cleared data) or after a print pass (Save as PDF for selectable text); the only place a sentence-case whisper sits under tracked stamp type.
- **Chrome body** (14px/20px, 400): control text, menu rows, helper paragraphs.
- **Page ramp** (system stacks; every size multiplied by the `--ts` density factor, 0.85–1.1): name 36px bold, section titles 18px uppercase bold over an accent rule, body 16px/14px, meta 13px.

### Named Rule

**The Two-World Type Rule.** Chrome type never prints and page type never loads a webfont: Archivo belongs to the shell only, and the page speaks only system stacks so export stays ATS-safe.

## Layout

The shell is a 64px ink bar over a scrolling desk. The preview is truly paginated: a hidden measuring copy of the active template lays the content out at the usable width (paper width minus the margin bands for padding-based templates), and item-aware break computation — walking the same `print:break-inside-avoid` classes print uses — fills each sheet's usable height (paper height minus the top and bottom bands), so an avoid item that would straddle a boundary moves whole to the next sheet exactly as print does. Each printed page renders as its own card on card stock with the page shadow, separated by a 28px desk gap, with a quiet "Page N of M" indicator in the gap and its own margin-guide overlay. Every sheet past the first carries its windowed copy of the full flow aria-hidden on screen — screen readers and find-in-page meet the resume once, in sheet 1 — and a beforeprint/afterprint pair strips and restores that attribute around the print pass, so the printable DOM and the exported PDF stay exactly as they were. Padding-based templates carry the paper margin as per-sheet bands (sheet padding), so the guide rectangle, the content window, and the printed page agree on all four sides on every sheet; for those templates the on-screen sheet stack is also what prints. Full-bleed templates instead paint their color field across the full sheet and window each segment inside per-page top and bottom bands equal to the applicable insets: the field (sidebar column, dark ground, full-bleed header) keeps bleeding to the paper edge on every page, text follows the margin preset like every other template, and the guide overlay draws one dashed rectangle per content region (band text column, white column, header text block) so the guides equal the real text insets on every sheet; the last sheet's field runs to the sheet bottom beneath the windowed segment. The desk fit-scales by width (`fit = min(1, available / page width)`); below 640px the sheet keeps full size and the desk pans it sideways by default — fit-to-width at ~43% renders the hero unreadable on the one surface where people proof the document — with a Fit/100% segmented control stacked under the deck trigger letting the reader opt into fit-to-width for a whole-page overview. The editor is a 356px card-stock panel floating right at ≥1152px as a pure overlay — the desk reserves nothing for it, so the page stays centered whether the panel is open or closed — and below 1152px the editor becomes a bottom-anchored full-width sheet (60vh by default, dragged between 30vh and 85vh via the grab bar, which is a slider for keyboard users) — grab bar above its header, page visible and scrollable above it, and a screen-only desk padding reserves the sheet's height, following the dragged height. Controls dock or float clear of the page: the template-deck trigger is the desk's only float — top-left under the bar (with the mobile Fit/100% control stacked under it below 640px), transient, fading out while the desk scrolls and returning after ~700ms of idle, when the pointer rests in its zone, or when focus sits inside it, with `prefers-reduced-motion` making the fade instant (it stays visible while its own popover is open and drops pointer-events with the fade so nothing invisible stays clickable). The margin-grid toggle lives in the editor's Page section, not on the desk, and there are no bottom-left desk pills — page numbers are the quiet "Page N of M" labels in the desk gap under each sheet. The deck and switcher open as non-modal popovers (316px and min(400px, viewport−2rem) wide) with no backdrop, so the desk keeps scrolling beneath them and an outside pointerdown or Escape closes them; one popover is open at a time — the triggers own the mutual exclusion, so the keyboard path can never stack two surfaces in one anchor — and the deck's height is capped to the viewport.

Spacing rides Tailwind's 4px base at observed steps — 6/8/10/12/14/16/20px — with control heights as the rhythm: 36px icon buttons, 40px chips and inputs, 44px bar buttons. Panel inset is 20px; section rhythm is 12px gaps under 20px section padding.

Breakpoints: 640px (bar sizing and label steps up), 768px (the "Identity print · paper" descriptor appears), 1152px (editor floats — a dedicated editor breakpoint, not the global lg, which the guidance type keeps at 1024px).

Paper geometry: A4 is 794×1123 CSS px, US Letter 816×1056; the frame takes its width from the paper choice and feeds `--page-h` to templates and the page-count estimate. Margins are presets of 48/72/96px (0.5″/0.75″/1″): on padding-based templates they become the per-sheet bands (sheet padding on every page, screen and print), while full-bleed templates inset the text of each band, dark ground, or white column by the same preset, capped per text column at floor(columnWidth × 0.3) (`bandTextInset` in templates.jsx) so narrow bands keep a usable text width; white content areas take the full margin and the color fields keep bleeding to the paper edge. Every template also carries a default margin — Dark Sidebar, Tech / Dev, and Split default to 48px, every other template to 72px — and choosing a template adopts the new default only while the current margin still equals the previous template's default, so a customized margin survives a template change; a new resume starts at its template's default, and migrated stores keep their saved margin.

### Print & PDF

Print is the product's proof, so the print sheet isolates the page absolutely: everything else goes visibility-hidden, the page is positioned at 0/0 with its fit-scale and desk offsets stripped (`transform: none`, static wrappers), sized to `var(--print-page-width)`, and `@page` margin is 0 with the size following the paper selection — the app injects the `@page` rule for letter or A4, and the stylesheet's A4 rule is the fallback. `print-color-adjust: exact` is forced everywhere so sidebar and band colors print true, and `.bg-white` areas collapse to pure white in print while reading card stock on screen. Chrome and the on-screen page cards carry `print:hidden` — print emits the same sheet stack for every template (desk gap collapses to zero, one sheet per printed page, and the sheet windows stay windowed under a print overflow guard), so for full-bleed templates the printed page equals the screen sheet: full-height color field plus the sheet's windowed segment, with the same per-column text insets. The hidden measuring flow never prints; the margin-grid overlay never prints.

## Elevation & Depth

Depth is ambient, not structural: three soft deboss shadows, all ink-tinted with large blur and negative spread, no hard offset shadows anywhere, and the ink bar sits flat (tonal layering, not shadow).

**Shadow Vocabulary**

- **shadow-chip** (`0 10px 26px -12px rgba(25,23,19,0.35)`): docked chips and collapsed triggers — the smallest lift, a card resting on the desk.
- **shadow-panel** (`0 22px 50px -18px rgba(25,23,19,0.4)`): the editor panel and popovers — floating card stock.
- **shadow-page** (`0 30px 70px -24px rgba(25,23,19,0.45), 0 2px 10px rgba(25,23,19,0.14)`): the page — the heaviest lift in the world, because the card is the hero.

### Named Rule

**The Deboss Rule.** Lift is a soft, ink-tinted, negative-spread shadow, never a hard offset block, and a surface's shadow weight ranks it in the world: chip < panel < page.

## Shapes

Corners are small and quiet: 6px on chips, inputs, buttons, and collapsed triggers, 8px on popovers, 10px on the editor panel, full round on swatches and state dots. Structure comes from 1px hairline borders and rules — panel frames, entry cards, dividers, the lockup's boxed outline — not from fills or shadows. The lockup and stamp are boxed outlines (letterpress registration marks); inside the page, full-bleed color bands meet the paper edge with square corners while chrome keeps its radii.

## Components

Character: every control reads as a printed artifact — a stamp, a chip, a specimen, a card.

**Motion grammar.** One settle: 200ms ease on color and transform transitions; popovers mount with a 200ms ease-out fade and 6px drop; the editor panel fades and slides out, deferring visibility 200ms so it leaves last; the desk re-centers with a 200ms padding ease. `prefers-reduced-motion` removes all transitions and animations. Restyle, never restructure: the text-size slider scales type via `--ts` only, margin changes move padding only, and print restyles the same DOM — no layout is rebuilt to change state.

- **Ink Bar** — the shell: 64px as a floor, not a ceiling — expanded stamp states (conflict guidance + actions, long offers) grow the bar to fit instead of clipping — ink face, `print:hidden`; the fixed overlays anchored below it (deck trigger, deck and switcher popovers, ATS note, editor panel and its reopen chips) track the live bar height through `--bar-h`, never a constant. Lockup: boxed desk-color outline (40% alpha), 13px/700 uppercase 0.24em, unselectable. Descriptor ("Identity print · paper") in muted 11px/0.14em, visible ≥768px. Carries the switcher trigger, the save status, the ATS note chip (≥640px), and Download PDF; the gap tightens to the observed 12px step at ≥640px so the ATS chip fits without squeezing the trigger.
- **Switcher trigger** — 44px ghost on ink: 8% desk wash face, 25% desk border, a spot dot with a desk halo, resume name, chevron; the name holds from 420px up and below that the trigger falls back to dot + chevron with its aria-label and title still naming the current resume. Hover raises the wash to 14%; focus-visible draws a desk outline. The menu it opens is a card-stock popover with spot-dotted active rows, inline rename (pencil), a two-sheet **copy** glyph that clones the document and its look settings as "\<name\> copy" ("copy 2", "copy 3"… while names collide) into the row directly below the original — the selection and the pressed button's focus stay put, and the new row is the confirmation — and a danger **trash** glyph for removal — X dismisses surfaces in this world, it never deletes — with focus returned to the trigger on close. Each row's subtext leads with the resume's own hero name when it diverges from the document name, so the switcher and the page agree on who the resume belongs to. "New resume" keeps the menu open and opens the new row's rename input with the default name selected, so a fresh sheet is never silently "My Resume"; Escape in the input leaves the default name, and committing an empty name visibly restores the current one instead of reverting silently.
- **One popover at a time** — the switcher, deck, and ATS note triggers open exclusively; the innermost surface (the confirm) still closes first on Escape.
- **ATS note chip** — 44px ghost on ink beside Download PDF, visible ≥640px (below that the bar is at capacity and the print-moment stamp carries the selectable-text guidance instead). Opens the popover-shell ATS note: five plain sentences — the PDF is real selectable text, choose Save as PDF with headers and footers off, system-safe stacks need nothing embedded, one accent with no images/tables/text boxes, and dates are free text. Mechanism notes live in this document, not the tooltip.
- **Save status** — a quiet status region, not a control: a 6px state dot (desk at 45% alpha, 90% while saving, danger red on a failed write) plus 11px/600 0.18em desk type on the chrome-label step; no box, no hover, no pointer cursor; reads Saved, Saving…, or — when the localStorage write failed — Not saved with one muted guidance line ("Storage unavailable — your work is safe in this tab.") and an underlined Retry text action that re-runs the write; it never claims a save that hasn't happened, and one polite live region carries every state; a newer store arriving from another tab raises Changed in another tab with a danger dot and one guidance line that names the reload's cost ("Newer work was saved in another tab. Reload shows it — anything typed here and not saved is lost.") above two underlined text actions — Download this tab's work first (exports this tab's in-memory store in the backup format), Reload second; the fenced write never overwrites the newer payload. A committed destruction temporarily replaces the stamp with an undo offer in the same voice (Removed — Undo / Deleted — Undo / Replaced — Undo / Cleared — Undo, the word Undo an underlined text action with a 40px-tall quiet hit area, 8s window), and one afterprint pass replaces it with the post-print stamp (Print dialog closed + the guidance line "Choose “Save as PDF” with headers and footers off — the text stays selectable.", same 8s window, never fired on ordinary load, never moving focus; the copy stays neutral because afterprint also fires on cancelled passes); each window expires back to the stamp, and the undo offer keeps priority while open.
- **Download PDF (button-primary)** — the one solid button in the world: desk face, ink text, 44px, printer glyph, sentence-case chrome-body label; hover goes pure white; focus-visible desk outline.
- **Chips** — the one control spec for desk-level controls, expressed once: card face, hairline border, 40px height, 6px corners, 11px/600 0.18em ink-soft, chip shadow; hover lifts the text to ink, press washes the face to desk; the active word inside a chip (On/Off) goes spot-bold. The deck trigger and the editor-reopen chips share this anatomy at 40px and 6px corners with chip shadow.
- **Card-stock panels** — the editor panel (356px, 10px corners, panel shadow, hairline border) with a 20px-inset header rule and hairline-divided sections; popovers (switcher menu, template deck, destructive confirm) share one shell spec: card face, hairline border, 8px corners, panel shadow, the popover-in mount, Escape/outside-click close, focus return to trigger, and an identical header row — tracked chrome-label title plus a 36px close button — over the same body padding scale; they differ only in content and width. The ATS note (ATS-safe export) is the fourth: focus enters on its close button, and its body is five plain chrome-body sentences. The destructive confirm (role=alertdialog, centered, no backdrop) adds a danger-filled confirm action and focuses its Cancel on open so Enter never confirms by accident; every destructive path — delete resume, reset, sample overwrite of filled content, row removal of a row with content — routes through it.
- **Editor form** — field labels 11px/500 ink-soft above white 40px inputs (hairline border, 6px corners, placeholder #6f6b66, focus-visible 2px spot ring with a card-stock offset); relaxed-leading textareas; selects match inputs; entry cards are hairline boxes with Position/Entry micro-headings (chrome-label step) and 36px icon buttons (ink-soft, danger red for remove); Add buttons, Download backup, and Load sample / Reset are full-width panel buttons (white face, hairline, 40px, sentence-case body type); the panel's **Resume data** section discloses the persistence trade in plain sentences — browser-only storage loses the work to a cleared site data or another device, and Download backup hands every resume as one plain-JSON file straight to the user's own disk, an escape hatch that never touches the network; the paper toggle is a pair of chips whose pressed face inks (ink face, desk text); the Page section's margin-grid toggle is a single pressed chip whose On word wears the spot color (the legible `--spot-text` variant).
- **Deck specimens** — the signature component: the real template components rendered live at 132px wide with the current data, accent, text scale, and margins; a selected specimen wears a 2px spot ring, unselected a hairline ring that rises to ink-soft on hover; the name sits beneath in 11px, spot when selected. One quiet discoverability line under the header states the accelerators (click a specimen; number keys 1–9, 0 for the tenth). Accent swatches (32px round wells with 20px color dots) ring ink when set, and a custom color well completes the picker. Keyboard model: the specimen grid is **one roving tab stop** that follows the selection — arrow keys walk the ring with the visible focus ring, stepping within the focused group's 2-column grid and crossing to the adjacent group's same-column first/last row at the group edges so the keys match the eye, Enter/Space apply through the buttons' native activation, number keys 1–9/0 apply the nth specimen from anywhere in the open deck (header included), and Escape closes as with every popover; no other chrome is added for any of it.
- **Margin-grid guides** — inspectable print guides: padding-based templates draw a dashed spot rectangle at the margin inset with 50%-alpha center lines; bleed templates draw one dashed rectangle per content region, measured over each region's content box, so guides equal real text insets; a white drop-shadow keeps dashes legible over dark templates and full-bleed bands; pointer-events-none, aria-hidden, never printed.
- **Blank-sheet watermark** — while the active resume holds no content, sheet 1 carries one quiet screen-only line ("Your resume typesets here as you fill the editor.") centered on the paper: the placeholder tone on light grounds, the muted on-dark tone on Tech's slate ground, offset into the white column on Split so it never straddles a band boundary. Like the margin grid it is inspectable chrome — pointer-events-none, aria-hidden — and `print:hidden` keeps it out of the print pass entirely; it unmounts the moment any content lands.

## Do's and Don'ts

### Do:

- **Do** label every input with a visible `<label htmlFor>` and give every icon-only control an `aria-label`.
- **Do** keep focus visible: 2px spot rings or outlines with offset on every control, and a `tabIndex` on the scroll region so it is keyboard-reachable.
- **Do** hold contrast at ≥4.5:1 — ink-soft on card (7.5:1), muted on ink (4.7:1), placeholder on white, white on every accent swatch.
- **Do** reserve the spot color for chosen/active/here states, one accent only.
- **Do** let state stamp itself and speak through live regions (Saved, Saving…, Not saved, page count, Print dialog closed).
- **Do** keep glyph semantics single-meaning on chrome surfaces: X dismisses popovers and the trash glyph deletes resumes; the editor's row-removal X keeps its glyph because its label names the row and the in-world confirm gates it — and every destructive glyph still routes through that confirm.
- **Do** keep the deck keyboard-reachable without added chrome: one roving tab stop with arrow keys, digit shortcuts, and native Enter/Space activation.
- **Do** guard destruction: filled content confirms in-world on the popover shell with the safe action focused, and every committed destruction keeps one in-memory undo (session-only, never persisted) in the status region for an 8s window; the undo is surgical — it reverts only what that action removed (a row, a document, the data under a reset or sample swap), never edits made since.
- **Do** restyle, never restructure: change tokens, padding, or `--ts`; do not rebuild layout to change state.
- **Do** respect `prefers-reduced-motion` and keep hit areas ≥44px where practical (bar buttons; chips accept 40px).
- **Do** render templates as live specimens so the picker shows the truth.

### Don't:

- **Don't** load webfonts on the printable page or rasterize the export; the page speaks system stacks only.
- **Don't** introduce a second accent, a gradient, or a hard offset shadow in the chrome.
- **Don't** put card stock in the ink bar or ink in the desk except as the defined reversal.
- **Don't** dock the desk controls into a bar, footer, or strip; collapse the deck, and reserve desk width for the panel. The template-deck trigger floats over the desk at the top-left corner by design: transient, pointer-transparent, and auto-hidden while the desk scrolls (restored on idle, pointer-in-zone, or focus). Floating is the intended anatomy — docking it is a regression.
- **Don't** let the stamp claim a save before localStorage holds it — a failed write stamps Not saved with guidance instead.
- **Don't** reach for native window.confirm or window.alert: they are outside the world and block it; the world confirms in-world.
- **Don't** let the margin grid, the blank-sheet watermark, or any chrome print.
- **Don't** fork the data model per template; every template renders one resume and omits empty sections.