import { useEffect, useRef, useState } from "react";

// The bar is content-driven: expanded stamp states (conflict guidance +
// action buttons, a long undo offer) grow it past its 64px floor. Fixed
// overlays anchored under the bar derive their top offsets from --bar-h,
// measured here, so nothing ever overlaps or hides behind a grown bar.
export function useBarHeight() {
  const barRef = useRef(null);
  const [barH, setBarH] = useState(64);
  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return undefined;
    const ro = new ResizeObserver(() => {
      const h = Math.round(bar.getBoundingClientRect().height);
      setBarH((prev) => (prev === h ? prev : h));
    });
    ro.observe(bar);
    return () => ro.disconnect();
  }, []);
  return { barRef, barH };
}
