// Shared chrome: icons, class specs, and constants used by App, the
// resume switcher, and the hooks. Pure presentation — no state.

// Swatches chosen so white on-accent text clears WCAG AA (≥4.5:1);
// #047857 replaces emerald-600, which fails at 3.77:1.
export const ACCENT_SWATCHES = ["#2563EB", "#047857", "#DC2626", "#7C3AED", "#1E3A5F", "#0F172A"];

// Chrome text that carries the accent clears WCAG AA on card stock through
// the shared legibleAccentText rule (data.js): the accent itself when it
// already reads on card, otherwise the accent darkened toward ink in 5% steps
// until it does. Non-text spot uses (dots, rings, grid dashes, selection) keep
// the raw accent.
export const CARD_STOCK = "#fffef9";


export function PrinterIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0110.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0l.229 2.523a1.125 1.125 0 01-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0h1.091A2.25 2.25 0 0021 15.75V9.456c0-1.081-.768-2.015-1.837-2.175a48.055 48.055 0 00-1.913-.247M6.34 18H5.25A2.25 2.25 0 013 15.75V9.456c0-1.081.768-2.015 1.837-2.175a48.041 48.041 0 011.913-.247m10.5 0a48.536 48.536 0 00-10.5 0m10.5 0V3.375c0-.621-.504-1.125-1.125-1.125h-8.25c-.621 0-1.125.504-1.125 1.125v3.659M18 10.5h.008v.008H18V10.5z"
      />
    </svg>
  );
}

export function GlyphIcon({ path, className = "w-4 h-4" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d={path} />
    </svg>
  );
}

export const GLYPHS = {
  chevronUp: "M4.5 15.75l7.5-7.5 7.5 7.5",
  chevronDown: "M19.5 8.25l-7.5 7.5-7.5-7.5",
  chevronLeft: "M15.75 19.5l-7.5-7.5 7.5-7.5",
  plus: "M12 4.5v15m7.5-7.5h-15",
  pencil:
    "M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.862 4.487zm0 0L19.5 7.125",
  x: "M6 18L18 6M6 6l12 12",
  trash:
    "M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0",
  // Two sheets, one behind: the duplicate glyph, drawn in the same 2px
  // round-stroke line as the rest of the set (no unicode stand-ins).
  copy:
    "M11 9h8a2 2 0 012 2v8a2 2 0 01-2 2h-8a2 2 0 01-2-2v-8a2 2 0 012-2zM5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1",
  // Three round dots: the row overflow affordance (F6). Stroked r-0.75
  // circles read as solid dots at the set's 2px stroke.
  more:
    "M6.75 12a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm6 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm6 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z",
  questionMark:
    "M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z",
};

// One chrome control spec, expressed once: desk-level chips and collapsed
// triggers share height, radius, hairline, type, shadow, hover/press, and
// focus treatment (40px chips on the control rhythm, 6px corners,
// chrome-label type, chip shadow, ink hover, desk press wash, spot focus

export const chipClass =
  "inline-flex items-center justify-center gap-1.5 h-10 rounded-md border border-[var(--hairline)] bg-[var(--card)] px-3.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--ink-soft)] shadow-[var(--shadow-chip)] transition duration-200 hover:text-[var(--ink)] active:bg-[var(--desk)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--spot)] print:hidden";

// One popover shell spec for the switcher menu and the template deck: card
// face, hairline border, 8px corners, panel shadow, mount animation, and the
// same header row (tracked chrome-label plus a 36px close button).
export const popoverShell =
  "popover-in rounded-lg border border-[var(--hairline)] bg-[var(--card)] shadow-[var(--shadow-panel)] print:hidden";
export const popoverHeader = "flex items-center justify-between gap-2 px-4 pt-3 pb-2";
export const popoverLabel = "text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--ink-soft)]";
export const popoverClose =
  "relative w-9 h-9 inline-flex items-center justify-center rounded-md text-[var(--ink-soft)] hover:bg-[var(--desk)] hover:text-[var(--ink)] cursor-pointer transition duration-200 before:absolute before:-inset-0.5 before:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--spot)]";

// Undo window for destructive mutations: long enough to reach the status
// region, short enough that the stamp returns to its persistence voice.
// The undo-drain keyframes in index.css animate over this same 8s — keep
// the two durations in sync.
export const UNDO_WINDOW_MS = 8000;

// Hand bytes to the user's disk via a blob URL; revoke after the click's
// navigation has started (a synchronous revoke races some browsers).
export const downloadBlob = (content, filename) => {
  const url = URL.createObjectURL(new Blob([content], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

// Guidance line under the save stamp (conflict / not-saved / corrupt).
export const statusGuidance =
  "max-w-[8.5rem] sm:max-w-[16rem] xl:max-w-[22rem] text-right text-[10px] leading-tight text-[var(--muted)] lg:text-xs lg:leading-snug lg:text-[rgba(245,241,232,0.8)]";
