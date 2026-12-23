import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { DEFAULT_SECTION_ORDER, hasContent, sampleResume } from "./data.js";
import {
  Classic,
  Modern,
  DarkSidebar,
  Minimalist,
  Executive,
  Creative,
  Tech,
  Academic,
  Compact,
  Split,
} from "./templates.jsx";

// bleed: full-bleed/sidebar designs paint their color field across every
// sheet and band their pages like padding-based templates do; the field still
// bleeds to the paper edge while their text follows the margin preset (capped
// per column, see bandTextInset in templates.jsx). Padding-based templates
// paginate on per-sheet margin bands carried as sheet padding.
// Deck order is the deck's reading order (F12): the ten specimens are
// grouped by their real page architecture — "one" stacks a single flow
// below the header, "two" splits the sheet into a persistent column, and
// "distinctive" leads with a full-bleed field (colored header, dark ground)
// instead of a header rule. Digit shortcuts (1–9, 0) and the roving stop
// follow this order, so the keys match what the eye walks.
export const TEMPLATES = [
  { id: "classic", name: "Classic Serif", desc: "Standard, professional ATS-friendly layout", Component: Classic, group: "one" },
  { id: "minimalist", name: "Minimalist", desc: "Lots of whitespace, extremely clean", Component: Minimalist, group: "one" },
  { id: "executive", name: "Executive", desc: "Dense, optimized for 10+ years experience", Component: Executive, group: "one" },
  { id: "academic", name: "Academic", desc: "LaTeX style, great for publications", Component: Academic, group: "one" },
  { id: "compact", name: "Compact", desc: "Squeezes maximum data onto one page", Component: Compact, group: "one" },
  { id: "modern", name: "Modern Sans", desc: "Clean lines, bold headers, two-column flow", Component: Modern, group: "two" },
  { id: "dark", name: "Dark Sidebar", desc: "Eye-catching colored sidebar for skills", Component: DarkSidebar, bleed: true, group: "two" },
  { id: "split", name: "50/50 Split", desc: "Perfectly balanced two-column design", Component: Split, bleed: true, group: "two" },
  { id: "creative", name: "Creative", desc: "Bold colors, unique header structure", Component: Creative, bleed: true, group: "distinctive" },
  { id: "tech", name: "Tech / Dev", desc: "Monospaced fonts, dark accents", Component: Tech, bleed: true, group: "distinctive" },
];

// Subheads chunk the specimen grid so the most taste-dependent choice in
// the app reads as three short lists instead of ten tiles at once (F12).
const DECK_GROUPS = [
  { key: "one", label: "One column" },
  { key: "two", label: "Two column" },
  { key: "distinctive", label: "Distinctive" },
];

// Flat TEMPLATES indices per deck group, in render order — the coordinate
// map for the group-aware arrow roving in TemplateDeck.
const DECK_GRID = DECK_GROUPS.map((g) =>
  TEMPLATES.flatMap((t, i) => (t.group === g.key ? [i] : [])),
);

// Page geometry in CSS px at 96dpi. --page-h feeds template min-heights and
// the page-count estimate; --print-page-width feeds the print @page width
// (App injects the matching @page size rule).
export const PAPER_SIZES = {
  a4: { label: "A4", w: 794, h: 1123, printWidth: "210mm" },
  letter: { label: "US Letter", w: 816, h: 1056, printWidth: "8.5in" },
};

const SPECIMEN_W = 132;

function sizeScale(scale) {
  return Math.max(85, Math.min(110, Number(scale) || 100)) / 100;
}

// Desk gap between page cards at scale 1. It lives inside the scaled wrap,
// so it shrinks with fit like everything else on the sheet.
const PAGE_GAP = 28;

// Print splits pages at `print:break-inside-avoid` item boundaries; mirror
// that here so on-screen page N holds the content printed on page N. The
// measured flow (padding-free content) is walked as segments: break-avoid
// items are atomic and move whole to the next sheet when they would cross a
// boundary; the space around them is splittable and cuts at the usable edge.
// An item taller than a usable sheet splits (print ignores avoid when the box
// cannot fit a page). usableFor(sheet) supplies that sheet's usable height —
// bleed sheets band their top only on page 1, printable sheets band both
// edges. The measuring flow lives inside the fit-scaled wrap, so every rect
// delta is fit-scaled; multiplying by 1/fit puts them back in unscaled sheet
// space before they meet usable heights (same correction RegionGuides makes).
function computeBreaks(flow, usableFor, fit) {
  const flowRect = flow.getBoundingClientRect();
  const s = 1 / fit;
  // The template root carries a min-height for the sheet, and bleed roots are
  // flex rows whose columns stretch to that min-height even when empty, so
  // block heights overstate the content. The content ends at the last leaf
  // text box (empty or near-empty documents then end at ~0 and stay one
  // sheet); avoid items carry their own rects below and extend it.
  let contentEnd = 0;
  flow.querySelectorAll("*").forEach((el) => {
    if (el.children.length || !el.textContent.trim()) return;
    const r = el.getBoundingClientRect();
    if (r.height <= 0) return;
    contentEnd = Math.max(contentEnd, (r.bottom - flowRect.top) * s);
  });
  const flowEnd = Math.max(contentEnd, 1);
  const avoids = [];
  flow.querySelectorAll("*").forEach((el) => {
    if (!el.classList.contains("print:break-inside-avoid")) return;
    const r = el.getBoundingClientRect();
    if (r.height <= 0) return;
    const item = { top: (r.top - flowRect.top) * s, height: r.height * s };
    const prev = avoids[avoids.length - 1];
    // An avoid nested inside another avoid is already kept whole by the outer.
    if (prev && item.top < prev.top + prev.height) return;
    avoids.push(item);
  });

  const segments = [];
  let cursor = 0;
  for (const item of avoids) {
    if (item.top > cursor) segments.push({ top: cursor, height: item.top - cursor, avoid: false });
    segments.push({ top: item.top, height: item.height, avoid: true });
    cursor = item.top + item.height;
  }
  if (cursor < flowEnd) {
    segments.push({ top: cursor, height: flowEnd - cursor, avoid: false });
  }

  const breaks = [0];
  let pageTop = 0;
  let sheet = 0;
  for (const seg of segments) {
    // A segment can cross several sheets (a long splittable gap, or an
    // avoid taller than one sheet), so cut repeatedly until it fits.
    while (seg.top + seg.height > pageTop + usableFor(sheet)) {
      const usable = usableFor(sheet);
      const next = seg.avoid && seg.height <= usable && seg.top > pageTop ? seg.top : pageTop + usable;
      if (next <= pageTop) break; // safety: never spin on a zero-height sheet
      pageTop = next;
      sheet += 1;
      if (pageTop > breaks[breaks.length - 1]) breaks.push(pageTop);
    }
  }
  if (flowEnd > breaks[breaks.length - 1]) breaks.push(flowEnd);
  return breaks;
}

// Edge-to-edge template field painted behind the windowed content of every
// bleed sheet: the sheet shows the template's color field across its full
// height on every page, so bands and grounds reach the paper edge and no bare
// card stock peeks through where a sheet's content ends. Creative's field is
// the paper itself; its full-bleed header lives in the flow on page 1.
function BleedField({ tplId, accent }) {
  if (tplId === "tech") return <div className="absolute inset-0 bg-slate-900" aria-hidden="true" />;
  if (tplId === "dark")
    return (
      <div className="absolute inset-0 flex" aria-hidden="true">
        <div className="w-1/3" style={{ backgroundColor: accent }} />
        <div className="w-2/3 bg-white" />
      </div>
    );
  if (tplId === "split")
    return (
      <div className="absolute inset-0 flex" aria-hidden="true">
        <div className="w-1/2" style={{ backgroundColor: "#1e293b" }} />
        <div className="w-1/2 bg-white" />
      </div>
    );
  return null;
}

// Per-region margin guides for bleed templates. Their color bands and dark
// grounds bleed to the paper edge, so one sheet-wide rectangle would cross
// band text; instead every .margin-region (band text column, white column,
// header text block) gets a dashed rectangle over its content box, measured
// in sheet-local unscaled px. Guides stay inspectable chrome: pointer-events
// none, aria-hidden, and the .margin-grid print rule keeps them off paper.
function RegionGuides({ fit, data, templateId, margin, paper, breaksKey }) {
  const ref = useRef(null);
  const [rects, setRects] = useState([]);
  useLayoutEffect(() => {
    const measure = () => {
      const overlay = ref.current;
      if (!overlay) return;
      const sheet = overlay.closest(".page-sheet");
      if (!sheet) return;
      const sr = sheet.getBoundingClientRect();
      const next = [];
      sheet.querySelectorAll(".margin-region").forEach((el) => {
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        const pl = parseFloat(cs.paddingLeft) || 0;
        const pt = parseFloat(cs.paddingTop) || 0;
        const pr = parseFloat(cs.paddingRight) || 0;
        const pb = parseFloat(cs.paddingBottom) || 0;
        // Client rects are fit-scaled; padding is not. Position converts to
        // sheet-local px by dividing the sheet-relative offset, then adds the
        // unscaled padding; size divides only the scaled span.
        const box = {
          left: (r.left - sr.left) / fit + pl,
          top: (r.top - sr.top) / fit + pt,
          width: r.width / fit - pl - pr,
          height: r.height / fit - pt - pb,
        };
        if (box.width > 1 && box.height > 1) next.push(box);
      });
      setRects((prev) =>
        prev.length === next.length &&
        prev.every(
          (b, i) => b.left === next[i].left && b.top === next[i].top && b.width === next[i].width && b.height === next[i].height
        )
          ? prev
          : next
      );
    };
    measure();
    const sheet = ref.current && ref.current.closest(".page-sheet");
    const ro = new ResizeObserver(measure);
    if (sheet) ro.observe(sheet);
    return () => ro.disconnect();
  }, [fit, data, templateId, margin, paper, breaksKey]);
  return (
    <div ref={ref} className="margin-grid absolute inset-0 z-10 pointer-events-none" aria-hidden="true">
      {rects.map((b, i) => (
        <div
          key={i}
          className="margin-grid-rect absolute"
          style={{ left: b.left, top: b.top, width: b.width, height: b.height }}
        />
      ))}
    </div>
  );
}

export default function Preview({
  data,
  accent,
  templateId,
  scale = 100,
  margin = 96,
  paper = "a4",
  marginGrid = false,
  order = DEFAULT_SECTION_ORDER,
}) {
  const containerRef = useRef(null);
  const measureRef = useRef(null);
  const [fit, setFit] = useState(1);
  const [breaks, setBreaks] = useState(null);
  // Screen-only duplicate-flow hiding (see the sheet comments below): the
  // print pass must see the printable DOM exactly as it always did, so the
  // attribute is stripped synchronously on beforeprint and restored on
  // afterprint. Direct DOM work, no React state in the print path, so the
  // print snapshot can never race a re-render.
  useEffect(() => {
    const dupClips = () => document.querySelectorAll("#resume-page .page-clip[data-dup]");
    const hide = () => dupClips().forEach((el) => el.setAttribute("aria-hidden", "true"));
    const show = () => dupClips().forEach((el) => el.removeAttribute("aria-hidden"));
    window.addEventListener("beforeprint", show);
    window.addEventListener("afterprint", hide);
    return () => {
      window.removeEventListener("beforeprint", show);
      window.removeEventListener("afterprint", hide);
    };
  }, []);
  const z = sizeScale(scale);
  const page = PAPER_SIZES[paper] || PAPER_SIZES.a4;
  const tplDef = TEMPLATES.find((t) => t.id === templateId) || TEMPLATES[0];
  // A resume with nothing in it yet is a silent white sheet (F10): sheet 1
  // carries one quiet screen-only watermark line. It unmounts the moment any
  // content lands, and print:hidden keeps it out of the print pass entirely —
  // the printable DOM and the exported PDF never see it.
  const isEmpty = !hasContent(data);
  // Full-bleed/sidebar templates window the whole page and keep flush page
  // continuation (their color bands are the margin); padding-based templates
  // carry the paper margin as per-sheet bands, so the usable sheet is the
  // guide rectangle and the content window is exactly that inset.
  const bleed = !!tplDef.bleed;
  const inset = bleed ? 0 : margin;
  const usableW = page.w - inset * 2;
  const usableH = page.h - inset * 2;
  // Per-sheet usable height for break computation. Bleed sheets band their
  // bottom on every page and their top only from page 2 on (page 1's top is
  // the bleeding field itself); printable sheets band both edges.
  const usableFor = (k) => (bleed ? page.h - (k === 0 ? 0 : margin) - margin : usableH);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      // Below 640px the sheet keeps full size and the desk pans it sideways
      // (F6): fit-to-width at ~43% renders the hero unreadable on the one
      // surface where people proof the document.
      const minFit = el.clientWidth < 640 ? 1 : 0.1;
      setFit(Math.max(minFit, Math.min(1, (el.clientWidth - 48) / page.w)));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [page.w]);

  // Measure the laid-out flow and recompute breaks before paint, so cards
  // never flash at the previous pagination. The ResizeObserver catches late
  // layout shifts the dependency list cannot know about.
  useLayoutEffect(() => {
    const flow = measureRef.current;
    if (!flow) return;
    const run = () => {
      // The print-media pass hides the measuring flow (display: none), which
      // zeroes every rect; recomputing there would collapse the breaks mid-
      // print. Keep the screen-measured breaks when the flow has no box.
      const box = flow.getBoundingClientRect();
      if (box.width === 0 || box.height === 0) return;
      const next = computeBreaks(flow, usableFor, fit);
      setBreaks((prev) =>
        prev && prev.length === next.length && prev.every((v, i) => v === next[i]) ? prev : next
      );
    };
    run();
    const ro = new ResizeObserver(run);
    ro.observe(flow);
    return () => ro.disconnect();
  }, [data, templateId, margin, paper, fit]);

  const Template = tplDef.Component;

  // One card per printed page; until measurement lands, a single full page.
  const starts = breaks ? breaks.slice(0, -1) : [0];
  const cards = starts.length;
  const totalH = cards * page.h + (cards - 1) * PAGE_GAP;

  // --page-margin needs an explicit px unit: React never appends units
  // to custom properties, and a bare number makes the padding invalid.
  const pageVars = {
    "--page-h": `${page.h}px`,
    "--print-page-width": page.printWidth,
    "--page-margin": `${margin}px`,
    "--ts": z,
    "--paper-bg": "var(--card)",
  };

  const marginGuides = (
    <div className="margin-grid absolute inset-0 z-10 pointer-events-none" aria-hidden="true">
      <div className="margin-grid-rect absolute" style={{ inset: `${margin}px` }} />
      <div className="margin-grid-line-v absolute top-0 bottom-0" style={{ left: "50%" }} />
      <div className="margin-grid-line-h absolute left-0 right-0" style={{ top: "50%" }} />
    </div>
  );

  // <main> so template <header> elements inside the page don't register as
  // extra banner landmarks in the app shell.
  return (
    <main className="min-w-0">
      <div ref={containerRef} className="flex justify-start px-6 pt-20 pb-10 sm:justify-center">
        <div id="resume-size-wrap" style={{ width: page.w * fit, height: totalH * fit }}>
          <div
            id="resume-scale-wrap"
            className="relative"
            style={{ width: page.w, transform: `scale(${fit})`, transformOrigin: "top left" }}
          >
            {/* Sheets: one card per printed page, on screen and in print — the
                same stack is what prints. Padding-based templates carry the
                paper margin as sheet bands; bleed templates paint their color
                field across the full sheet and window each segment inside
                per-page bands. Guide rectangle, content window, and printed
                page agree on every sheet. */}
            <div
              id="resume-page"
              className="paginated resume-sheets flex flex-col gap-7 print:gap-0"
              style={{ width: page.w, ...pageVars }}
            >
              {bleed
                ? starts.map((start, k) => {
                    // Page 1's top band is the bleeding field itself (header,
                    // sidebar, and ground reach the paper edge, and the
                    // template's own text padding is the visual top band);
                    // every later sheet bands its top like any other page.
                    const bandTop = k === 0 ? 0 : margin;
                    const segH = breaks
                      ? Math.min(page.h - bandTop - margin, breaks[k + 1] - start)
                      : page.h - bandTop - margin;
                    return (
                      <div key={k} className="relative">
                        <div
                          className="page-sheet desk-page relative overflow-hidden print:break-inside-avoid"
                          style={{ width: page.w, height: page.h, ...pageVars }}
                        >
                          <BleedField tplId={templateId} accent={accent} />
                          {/* Every sheet carries the full flow, windowed to its
                              segment; only sheet 1 stays in the accessibility
                              tree on screen so screen readers and find-in-page
                              meet the resume once. The beforeprint/afterprint
                              pair strips and restores the attribute around the
                              print pass, keeping the printable DOM untouched. */}
                          <div
                            className="page-clip absolute overflow-hidden"
                            aria-hidden={k > 0 || undefined}
                            data-dup={k > 0 ? "" : undefined}
                            style={{ left: 0, top: bandTop, width: page.w, height: segH }}
                          >
                            <div style={{ position: "absolute", left: 0, top: -start, width: page.w }}>
                              <Template
                                data={data}
                                accent={accent}
                                margin={margin}
                                pageW={page.w}
                                order={order}
                                asideLabel={`Resume sidebar, page ${k + 1}`}
                              />
                            </div>
                          </div>
                          {isEmpty && k === 0 && (
                            <div
                              aria-hidden="true"
                              className={`print:hidden pointer-events-none absolute inset-0 z-20 flex items-center justify-center ${
                                // Split's left half is a dark field: the line sits
                                // in the white column, clear of the boundary.
                                templateId === "split" ? "pl-[50%]" : ""
                              }`}
                            >
                              <span
                                className={`px-6 text-center text-[13px] ${
                                  // Tech's ground is slate-900 across the whole
                                  // sheet; muted is the desk world's on-dark
                                  // secondary (4.7:1+ on ink grounds).
                                  templateId === "tech" ? "text-[var(--muted)]" : "text-[#6f6b66]"
                                }`}
                              >
                                Your resume typesets here as you fill the editor.
                              </span>
                            </div>
                          )}
                          {marginGrid && (
                            <RegionGuides
                              fit={fit}
                              data={data}
                              templateId={templateId}
                              margin={margin}
                              paper={paper}
                              breaksKey={breaks ? breaks.join(",") : ""}
                            />
                          )}
                        </div>
                        {cards > 1 && (
                          <div
                            aria-hidden="true"
                            className="print:hidden absolute left-0 top-full mt-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--ink-soft)]"
                          >
                            Page {k + 1} of {cards}
                          </div>
                        )}
                      </div>
                    );
                  })
                : starts.map((start, k) => {
                    // This sheet's content segment: from its break to the next
                    // break. The usable-height clip below pads the rest with blank
                    // paper, so a sheet never repeats flow belonging to the next.
                    const segH = breaks ? Math.min(usableH, breaks[k + 1] - start) : usableH;
                    return (
                      <div key={k} className="relative">
                        <div
                          className="page-sheet desk-page relative overflow-hidden print:break-inside-avoid"
                          style={{ width: page.w, height: page.h, padding: `${inset}px`, ...pageVars }}
                        >
                          <div className="page-clip relative overflow-hidden" aria-hidden={k > 0 || undefined} data-dup={k > 0 ? "" : undefined} style={{ height: usableH }}>
                            <div className="page-clip relative overflow-hidden" style={{ height: segH }}>
                              <div style={{ position: "absolute", left: 0, top: -start, width: usableW }}>
                                <Template data={data} accent={accent} order={order} />
                              </div>
                            </div>
                          </div>
                          {isEmpty && k === 0 && (
                            <div aria-hidden="true" className="print:hidden pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                              <span className="px-6 text-center text-[13px] text-[#6f6b66]">
                                Your resume typesets here as you fill the editor.
                              </span>
                            </div>
                          )}
                          {marginGrid && marginGuides}
                        </div>
                        {cards > 1 && (
                          <div
                            aria-hidden="true"
                            className="print:hidden absolute left-0 top-full mt-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--ink-soft)]"
                          >
                            Page {k + 1} of {cards}
                          </div>
                        )}
                      </div>
                    );
                  })}
            </div>

            {/* Measuring flow: hidden padding-free copy of the content used
                only to compute break positions; never painted, never printed. */}
            <div
              ref={measureRef}
              aria-hidden="true"
              className="paginated page-sheet print:hidden"
              style={{ position: "absolute", left: -10000, top: 0, width: usableW, visibility: "hidden", ...pageVars }}
            >
              <Template data={data} accent={accent} margin={margin} pageW={page.w} order={order} />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

// Live template specimens for the deck popover: the real template components,
// rendered at the current paper size, data, accent, text scale, and margins.
export function TemplateDeck({
  data,
  accent,
  templateId,
  scale = 100,
  margin = 96,
  paper = "a4",
  order = DEFAULT_SECTION_ORDER,
  accentSwatches = [],
  onSelect,
  onAccent,
}) {
  const z = sizeScale(scale);
  const page = PAPER_SIZES[paper] || PAPER_SIZES.a4;
  const k = SPECIMEN_W / page.w;
  // Ghost specimens (F3-deck): a fresh install or a blank New resume would
  // show ten near-identical empty rectangles — the picker would look broken.
  // While the active document holds no content, every specimen renders the
  // sample resume through the same specimen path, so the ten templates are
  // visually distinguishable; the marker keeps that honest. The moment real
  // content lands, the specimens switch back to live data by themselves.
  const ghost = !hasContent(data);

  // Keyboard model (F16): the specimen grid is one roving tab stop — arrow
  // keys walk the ring and Enter/Space apply through the buttons' native
  // activation. Number keys 1–9/0 are routed by the deck popover itself (they
  // must work from its header too); the roving stop follows the selection,
  // so every apply path lands the ring on the new template. Escape closing
  // stays with the popover's own handling; no chrome is added for any of it.
  const [roving, setRoving] = useState(() => {
    const i = TEMPLATES.findIndex((t) => t.id === templateId);
    return i < 0 ? 0 : i;
  });
  const specimenRefs = useRef([]);
  // The roving stop follows the selection, so Tab always lands on the
  // template currently in use (clicks, arrows, and digit keys all move it).
  useEffect(() => {
    const i = TEMPLATES.findIndex((t) => t.id === templateId);
    if (i >= 0) setRoving(i);
  }, [templateId]);

  const moveRoving = (i) => {
    const next = Math.max(0, Math.min(TEMPLATES.length - 1, i));
    setRoving(next);
    specimenRefs.current[next]?.focus();
  };

  const onDeckKeyDown = (e) => {
    const tag = e.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (!(e.target.closest && e.target.closest("[data-specimen-grid]"))) return;
    const left = e.key === "ArrowLeft";
    const right = e.key === "ArrowRight";
    const down = e.key === "ArrowDown";
    const up = e.key === "ArrowUp";
    if (!left && !right && !down && !up) return;
    e.preventDefault();

    // Group-aware roving (F1): each DECK_GROUPS entry renders its own 2-col
    // grid, so the arrows follow the eye inside the focused specimen's group
    // instead of arithmetic over the flat order. Left/Right step one column
    // and clamp at the group edge; Up/Down step one row, and past a group's
    // last/first row land in the adjacent group at its first/last row in the
    // same column — clamped to a real item, so a short row catches the ring
    // (Compact ↓ → Modern, Modern ↑ → Compact, 50/50 Split ↓ → Creative).
    let g = 0;
    let row = 0;
    let col = 0;
    for (let gi = 0; gi < DECK_GRID.length; gi++) {
      const at = DECK_GRID[gi].indexOf(roving);
      if (at >= 0) {
        g = gi;
        row = Math.floor(at / 2);
        col = at % 2;
        break;
      }
    }
    if (left) col -= 1;
    else if (right) col += 1;
    else {
      row += down ? 1 : -1;
      const rows = Math.ceil(DECK_GRID[g].length / 2);
      if (row < 0 || row >= rows) {
        const ng = g + (down ? 1 : -1);
        if (DECK_GRID[ng]) {
          g = ng;
          row = down ? 0 : Math.ceil(DECK_GRID[ng].length / 2) - 1;
        } else {
          row = Math.max(0, Math.min(rows - 1, row));
        }
      }
    }
    const lane = DECK_GRID[g].slice(row * 2, row * 2 + 2);
    moveRoving(lane[Math.max(0, Math.min(lane.length - 1, col))]);
  };

  return (
    <div onKeyDown={onDeckKeyDown}>
      {/* Accent first (F5): the world's spot ink sits above the specimen grid
          on one compact chip-spec row, so the picker is on the deck's first
          fold instead of below 1200px of specimens. */}
      <div className="mb-4">
        <span id="accent-label" className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--ink-soft)] mb-1.5">
          Accent
        </span>
        <div
          role="group"
          aria-labelledby="accent-label"
          className="flex items-center gap-1.5 rounded-md border border-[var(--hairline)] bg-white px-2 py-1.5"
        >
          {accentSwatches.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Set accent color ${c}`}
              title={c}
              onClick={() => onAccent(c)}
              className={`w-8 h-8 inline-flex items-center justify-center rounded-full cursor-pointer transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] ${
                accent.toLowerCase() === c.toLowerCase()
                  ? "ring-2 ring-[var(--ink)] ring-offset-2 ring-offset-[var(--card)]"
                  : "hover:bg-[var(--desk)]"
              }`}
            >
              <span className="w-5 h-5 rounded-full border border-black/10" style={{ backgroundColor: c }} />
            </button>
          ))}
          <input
            id="accent-custom"
            type="color"
            value={accent}
            onChange={(e) => onAccent(e.target.value)}
            aria-label="Custom accent color"
            title="Custom accent color. Light accents are auto-darkened for legibility on paper — hue preserved."
            className="w-8 h-8 rounded-md border border-[var(--hairline)] bg-white p-0.5 cursor-pointer"
          />
        </div>
      </div>
      {/* In-world marker for the ghosted specimens, in the deck's quiet
          discoverability-line idiom (a 10px whisper under the header row). */}
      {ghost && (
        <p className="-mt-2 mb-4 text-[10px] leading-snug text-[var(--ink-soft)]">
          Sample preview — your page appears as you type
        </p>
      )}
      {DECK_GROUPS.map((group) => {
        const items = TEMPLATES.map((t, i) => ({ t, i })).filter(({ t }) => t.group === group.key);
        return (
          <div key={group.key} className="mb-4 last:mb-0">
            <span className="block text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--ink-soft)] mb-1.5">
              {group.label}
            </span>
            <div className="grid grid-cols-2 gap-3" data-specimen-grid>
              {items.map(({ t, i }) => {
                const selected = t.id === templateId;
                return (
                  <div key={t.id} className="text-center">
                    <button
                      type="button"
                      title={t.desc}
                      aria-label={`Use ${t.name} template — ${t.desc}${ghost ? " (sample preview)" : ""}`}
                      aria-pressed={selected}
                      tabIndex={roving === i ? 0 : -1}
                      ref={(el) => {
                        specimenRefs.current[i] = el;
                      }}
                      onClick={() => onSelect(t.id)}
                      className={`block cursor-pointer overflow-hidden rounded-md bg-white transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--spot)] ${
                        selected
                          ? "ring-2 ring-[var(--spot)]"
                          : "ring-1 ring-[var(--hairline)] hover:ring-2 hover:ring-[var(--ink-soft)]"
                      }`}
                      style={{ width: SPECIMEN_W, height: page.h * k }}
                    >
                      <div
                        className="tpl-thumb pointer-events-none"
                        aria-hidden="true"
                        style={{
                          width: page.w,
                          height: page.h,
                          transform: `scale(${k})`,
                          transformOrigin: "top left",
                          "--ts": z,
                          "--page-h": `${page.h}px`,
                          "--page-margin": `${margin}px`,
                          "--paper-bg": "var(--card)",
                        }}
                      >
                        <t.Component data={ghost ? sampleResume : data} accent={accent} margin={margin} pageW={page.w} order={order} />
                      </div>
                    </button>
                    <div
                      className={`mt-1.5 text-[11px] leading-tight ${
                        selected ? "font-semibold text-[var(--spot-text)]" : "text-[var(--ink-soft)]"
                      }`}
                    >
                      {t.name}
                    </div>
                    {/* The description is part of the choice, so it is on screen
                        and in the accessible name (F23) — never only a hover
                        tooltip; the title attribute stays as a bonus. */}
                    <div className="mt-0.5 text-[10px] leading-snug text-[var(--ink-soft)]">
                      {t.desc}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

    </div>
  );
}