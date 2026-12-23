import { useCallback, useEffect, useRef, useState } from "react";

// Pointer-driven section reordering for the preview. HTML5 drag-and-drop is
// deliberately avoided: its dragstart target is the draggable element (not the
// node grabbed), which fights text selection on the résumé and cannot be
// trusted across the sheet's clipped windows. Pointer events give full
// control, work with touch, and are testable with real pointer input.
//
// The window listeners are attached synchronously inside startDrag (during the
// pointerdown event), not in an effect after a re-render — a fast drag would
// otherwise fire its pointermove before the effect ran and the drop would land
// with no target. The live drag data lives in a ref so the pointerup handler
// always reads the latest target; React state mirrors it for rendering.
// Uniform push model: while the pointer hovers a target slot, the sections
// between the dragged section's original slot and that target slide by the
// dragged section's height, opening a visible gap where it will land. Direction
// follows travel; on drop the real reorder makes the simulated layout actual.
function computeShifts(d) {
  const shifts = {};
  if (!d.overId) return shifts;
  const f0 = d.slots.findIndex((s) => s.id === d.id);
  const anchor = d.slots.findIndex((s) => s.id === d.overId);
  if (f0 < 0 || anchor < 0) return shifts;
  const ins = d.overBefore ? anchor : anchor + 1;
  const h = d.slots[f0].height;
  d.slots.forEach((s, f) => {
    if (f === f0) return;
    let sh = 0;
    if (ins > f0 && f > f0 && f < ins) sh = -h;
    else if (ins < f0 && f >= ins && f < f0) sh = h;
    if (sh) shifts[s.id] = sh;
  });
  return shifts;
}

export function useSectionDrag({ onReorder }) {
  const [drag, setDrag] = useState(null); // { id, overId, overBefore, dx, dy, shifts } | null
  const dragRef = useRef(null); // { id, overId, overBefore, startX, startY, slots, shifts } | null
  const cleanupRef = useRef(null);

  const finish = useCallback(
    (commit) => {
      const d = dragRef.current;
      if (cleanupRef.current) {
        cleanupRef.current();
        cleanupRef.current = null;
      }
      dragRef.current = null;
      setDrag(null);
      if (commit && d && d.overId && d.overId !== d.id) onReorder(d.id, d.overId, d.overBefore);
    },
    [onReorder]
  );

  const startDrag = useCallback(
    (id, e) => {
      e.preventDefault();
      // Slot geometry is captured once at drag start. Transform offsets never
      // reflow the document, so these rects stay valid for the whole drag — and
      // hit-testing against them instead of live rects keeps the push animation
      // from feeding back into its own target (a shifted section moving the
      // cursor's insertion point and toggling the shift every frame). Slots
      // are scoped to the dragged section's own parent: every sheet renders
      // a full copy of the flow, and column templates render both zones, so
      // a global query would mix duplicate (and hidden) sections into the
      // hit test. Direct children only keeps the drag inside its sheet and
      // its column.
      const wrapper = e.currentTarget.closest("[data-section-id]");
      const slots = wrapper
        ? [...wrapper.parentElement.querySelectorAll(":scope > [data-section-id]")].map((el) => {
            const r = el.getBoundingClientRect();
            return { id: el.dataset.sectionId, top: r.top, height: r.height, left: r.left, width: r.width };
          })
        : [];
      const slot = slots.find((s) => s.id === id);
      if (!slot) return;
      // Viewport rect of the dragged section at grab time: the portal ghost
      // positions itself from this plus the pointer delta, in screen px. The
      // background is captured from the nearest painted ancestor (paper tint
      // on light templates, accent/dark ground on band templates) so the
      // ghost keeps the section's own colors instead of falling back to
      // white outside the page.
      let bg = null;
      for (let el = wrapper.parentElement; el && !bg; el = el.parentElement) {
        const c = getComputedStyle(el).backgroundColor;
        if (c && c !== "transparent" && c !== "rgba(0, 0, 0, 0)") bg = c;
      }
      // The ghost portals outside the template root, so it inherits the app
      // font and loses the template's accent/scale variables. Capture the
      // computed values so the ghost typesets exactly like the page.
      const cs = getComputedStyle(wrapper);
      const vars = {};
      for (const name of ["--accent", "--accent-on-paper", "--accent-on-dark", "--on-accent", "--ts"]) {
        const v = cs.getPropertyValue(name).trim();
        if (v) vars[name] = v;
      }
      const rect = { left: slot.left, top: slot.top, width: slot.width, height: slot.height, bg, fontFamily: cs.fontFamily, vars };
      dragRef.current = { id, overId: null, overBefore: false, startX: e.clientX, startY: e.clientY, slots, shifts: {} };
      setDrag({ id, overId: null, overBefore: false, dx: 0, dy: 0, shifts: {}, rect });

      // First section whose vertical midpoint is below the cursor is the
      // insertion point; below all of them means "after the last".
      const hitTest = (y) => {
        for (const s of slots) {
          if (y < s.top + s.height / 2) return { id: s.id, before: true };
        }
        const last = slots[slots.length - 1];
        return last ? { id: last.id, before: false } : null;
      };

      const onMove = (ev) => {
        const d = dragRef.current;
        if (!d) return;
        const t = hitTest(ev.clientY);
        d.overId = t && t.id !== d.id ? t.id : null;
        d.overBefore = t ? t.before : false;
        d.dx = ev.clientX - d.startX;
        d.dy = ev.clientY - d.startY;
        d.shifts = computeShifts(d);
        setDrag((s) =>
          s
            ? { ...s, dx: d.dx, dy: d.dy, overId: d.overId, overBefore: d.overBefore, shifts: d.shifts }
            : s
        );
      };
      const onUp = () => finish(true);
      const onCancel = () => finish(false);
      const onKey = (ev) => {
        if (ev.key === "Escape") finish(false);
      };
      // A drag abandoned outside the window (blur) must not stay stuck.
      const onBlur = () => finish(false);

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onCancel);
      window.addEventListener("keydown", onKey);
      window.addEventListener("blur", onBlur);
      cleanupRef.current = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onCancel);
        window.removeEventListener("keydown", onKey);
        window.removeEventListener("blur", onBlur);
      };
    },
    [finish]
  );

  // Drop any in-flight drag if the component unmounts mid-drag.
  useEffect(
    () => () => {
      if (cleanupRef.current) cleanupRef.current();
    },
    []
  );

  return { drag, startDrag };
}
