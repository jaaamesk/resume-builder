import { useCallback, useEffect, useRef, useState } from "react";

// Pointer-driven reordering for editor lists (skills, positions, education
// entries, section order). HTML5 drag-and-drop is avoided for the same
// reasons as the preview drag (see useSectionDrag): the drag target is not
// the node grabbed, and it is unreliable on touch. Pointer events give full
// control; the handle carries touch-action: none so a touch drag does not
// scroll the panel.
//
// Items are identified by index (stable for the duration of a drag, since
// nothing commits until drop). Slot geometry is captured once at drag start
// and hit-tested against those rects, so the push animation never feeds
// back into its own target. While the pointer hovers a slot, the items
// between the dragged item's slot and that slot slide by the dragged
// item's height, opening a visible gap where it will land.
function computeShifts(d) {
  const shifts = {};
  if (d.over == null || d.over === d.from) return shifts;
  const ins = d.before ? d.over : d.over + 1;
  const h = d.slots[d.from].height;
  d.slots.forEach((s, i) => {
    if (i === d.from) return;
    let sh = 0;
    if (ins > d.from && i > d.from && i < ins) sh = -h;
    else if (ins < d.from && i >= ins && i < d.from) sh = h;
    if (sh) shifts[i] = sh;
  });
  return shifts;
}

// onReorder(from, target, before): move the item at `from` to immediately
// before (or after) the item at `target`, in pre-drag coordinates.
export function useListDrag(onReorder) {
  const [drag, setDrag] = useState(null); // { from, over, before, dx, dy, shifts } | null
  const dragRef = useRef(null);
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
      if (commit && d && d.over != null && d.over !== d.from) onReorder(d.from, d.over, d.before);
    },
    [onReorder]
  );

  const startDrag = useCallback(
    (from, e) => {
      e.preventDefault();
      const list = e.currentTarget.closest("[data-drag-list]");
      if (!list) return;
      const slots = [...list.querySelectorAll("[data-drag-slot]")].map((el) => {
        const r = el.getBoundingClientRect();
        return { top: r.top, height: r.height };
      });
      if (!slots[from]) return;
      dragRef.current = { from, over: null, before: false, startX: e.clientX, startY: e.clientY, slots, shifts: {} };
      setDrag({ from, over: null, before: false, dx: 0, dy: 0, shifts: {} });

      // First slot whose vertical midpoint is below the cursor is the
      // insertion point; below all of them means "after the last".
      const hitTest = (y) => {
        for (let i = 0; i < slots.length; i++) {
          if (y < slots[i].top + slots[i].height / 2) return { over: i, before: true };
        }
        return { over: slots.length - 1, before: false };
      };

      const onMove = (ev) => {
        const d = dragRef.current;
        if (!d) return;
        const t = hitTest(ev.clientY);
        d.over = t.over;
        d.before = t.before;
        d.dx = ev.clientX - d.startX;
        d.dy = ev.clientY - d.startY;
        d.shifts = computeShifts(d);
        setDrag((s) => (s ? { ...s, dx: d.dx, dy: d.dy, over: d.over, before: d.before, shifts: d.shifts } : s));
      };
      const onUp = () => finish(true);
      const onCancel = () => finish(false);
      const onKey = (ev) => {
        if (ev.key === "Escape") finish(false);
      };
      const onBlur = () => finish(false);

      // Attached synchronously in the pointerdown, so a fast drag cannot
      // fire its first pointermove before the listeners exist.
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

  useEffect(
    () => () => {
      if (cleanupRef.current) cleanupRef.current();
    },
    []
  );

  return { drag, startDrag };
}

// Inline style for a slot during a drag: the dragged item follows the
// pointer; the others ease into the opened gap.
export function dragSlotStyle(drag, i) {
  if (!drag) return undefined;
  if (drag.from === i) {
    // Drag ghost: translucent, so the held card reads as a copy over the
    // list, matching the preview's section ghost.
    return {
      transform: `translate(${drag.dx}px, ${drag.dy}px)`,
      zIndex: 10,
      opacity: 0.85,
      boxShadow: "0 12px 28px -10px rgb(0 0 0 / 0.3)",
      cursor: "grabbing",
    };
  }
  const sh = drag.shifts[i];
  return sh ? { transform: `translateY(${sh}px)`, transition: "transform 160ms ease" } : undefined;
}

// Whether this slot should show the drop line for the current drag.
export function dragIsTarget(drag, i) {
  return !!drag && drag.over === i && drag.over !== drag.from;
}
