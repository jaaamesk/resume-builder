import { useEffect, useRef, useState } from "react";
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

export const TEMPLATES = [
  { id: "classic", name: "Classic Serif", desc: "Standard, professional ATS-friendly layout", Component: Classic },
  { id: "modern", name: "Modern Sans", desc: "Clean lines, bold headers, two-column flow", Component: Modern },
  { id: "dark", name: "Dark Sidebar", desc: "Eye-catching colored sidebar for skills", Component: DarkSidebar },
  { id: "minimalist", name: "Minimalist", desc: "Lots of whitespace, extremely clean", Component: Minimalist },
  { id: "executive", name: "Executive", desc: "Dense, optimized for 10+ years experience", Component: Executive },
  { id: "creative", name: "Creative", desc: "Bold colors, unique header structure", Component: Creative },
  { id: "tech", name: "Tech / Dev", desc: "Monospaced fonts, dark accents", Component: Tech },
  { id: "academic", name: "Academic", desc: "LaTeX style, great for publications", Component: Academic },
  { id: "compact", name: "Compact", desc: "Squeezes maximum data onto one page", Component: Compact },
  { id: "split", name: "50/50 Split", desc: "Perfectly balanced two-column design", Component: Split },
];

export const PAGE_W = 794;
export const PAGE_H = 1123;
const THUMB_W = 84;
const THUMB_SCALE = THUMB_W / PAGE_W;

export function sizeScale(scale) {
  return Math.max(85, Math.min(110, Number(scale) || 100)) / 100;
}

export default function Preview({ data, accent, templateId, scale = 100, margin = 96, onPagesChange }) {
  const containerRef = useRef(null);
  const pageRef = useRef(null);
  const [fit, setFit] = useState(1);
  const [pageCount, setPageCount] = useState(1);
  const z = sizeScale(scale);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => setFit(Math.max(0.1, Math.min(1, (el.clientWidth - 48) / PAGE_W)));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const measure = () => {
      if (!pageRef.current) return;
      const pages = Math.max(1, Math.ceil(pageRef.current.scrollHeight / PAGE_H));
      setPageCount(pages);
      if (onPagesChange) onPagesChange(pages);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (pageRef.current) ro.observe(pageRef.current);
    return () => ro.disconnect();
  }, [data, templateId, scale, margin, onPagesChange]);

  const Template = (TEMPLATES.find((t) => t.id === templateId) || TEMPLATES[0]).Component;

  return (
    <div ref={containerRef} className="flex-1 bg-[#F8FAFC] overflow-auto min-w-0">
      <div className="flex justify-center px-6 py-8 print:p-0">
        <div id="resume-size-wrap" style={{ width: PAGE_W * fit, height: PAGE_H * fit }}>
          <div
            id="resume-scale-wrap"
            className="relative"
            style={{ width: PAGE_W, transform: `scale(${fit})`, transformOrigin: "top left" }}
          >
            {/* --page-margin needs an explicit px unit: React never appends units
                to custom properties, and a bare number makes the padding invalid. */}
            <div
              id="resume-page"
              ref={pageRef}
              className="w-[794px] min-h-[1123px] bg-white shadow-lg overflow-hidden"
              style={{ "--ts": z, "--page-margin": `${margin}px` }}
            >
              <Template data={data} accent={accent} />
            </div>
            {Array.from({ length: pageCount - 1 }, (_, i) => (
              <div
                key={i}
                aria-hidden="true"
                className="absolute inset-x-0 print:hidden pointer-events-none"
                style={{ top: (i + 1) * PAGE_H }}
              >
                <div className="border-t-2 border-dashed border-slate-400/60" />
                <span className="absolute right-3 -top-3 text-[10px] font-semibold text-slate-500 bg-white px-1.5 py-px rounded shadow-sm">
                  Page {i + 2}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function TemplateThumbs({ data, accent, templateId, scale = 100, margin = 96, onSelect }) {
  const z = sizeScale(scale);
  const stripRef = useRef(null);
  const [overflowing, setOverflowing] = useState(false);

  useEffect(() => {
    const el = stripRef.current;
    if (!el) return;
    const update = () => setOverflowing(el.scrollWidth > el.clientWidth + 1);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div className="relative min-w-0">
      <div ref={stripRef} className="flex items-center gap-4 overflow-x-auto px-4 py-3">
      {TEMPLATES.map((t) => {
        const selected = t.id === templateId;
        return (
          <div key={t.id} className="shrink-0 text-center">
            <button
              type="button"
              title={t.desc}
              aria-label={`Use ${t.name} template`}
              aria-pressed={selected}
              onClick={() => onSelect(t.id)}
              className={`block w-[84px] h-[119px] overflow-hidden rounded-md bg-white cursor-pointer transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-ring)] ${
                selected
                  ? "ring-2 ring-[#2563EB]"
                  : "ring-1 ring-[var(--color-border)] hover:ring-2 hover:ring-[var(--color-border)]"
              }`}
            >
              <div
                className="tpl-thumb"
                style={{
                  width: PAGE_W,
                  height: PAGE_H,
                  transform: `scale(${THUMB_SCALE})`,
                  transformOrigin: "top left",
                  pointerEvents: "none",
                  "--ts": z,
                  "--page-margin": `${margin}px`,
                }}
              >
                <t.Component data={data} accent={accent} />
              </div>
            </button>
            <div
              className={`mt-1 text-[10px] leading-tight ${
                selected
                  ? "font-semibold text-[var(--color-primary)]"
                  : "text-[var(--color-muted-foreground)]"
              }`}
            >
              {t.name}
            </div>
          </div>
        );
      })}
      </div>
      {/* Fade masks the clipped thumbnail at the scroll edge, but only while
          content actually overflows (otherwise it would tint the last thumb). */}
      {overflowing && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white" />
      )}
    </div>
  );
}
