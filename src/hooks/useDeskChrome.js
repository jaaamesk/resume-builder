import { useEffect, useRef, useState } from "react";

// The desk float (the template-deck trigger) yields to the page while the
// desk scrolls: it fades out on scroll, returns after ~700ms of idle, and
// stays visible whenever a pointer rests in its zone or keyboard focus
// sits inside it. Hiding is opacity + pointer-events only — nothing
// reflows, the wheel still reaches the desk, and the
// prefers-reduced-motion rule in index.css makes the fade instant.
export function useDeskChrome({ deckOpen, deckTriggerRef }) {
  const [chromeHidden, setChromeHidden] = useState(false);
  const chromePin = useRef({ pointer: false, focus: false });
  const chromeIdle = useRef(0);
  const lastScrollAt = useRef(0);
  const deskRef = useRef(null);

  useEffect(() => {
    const desk = deskRef.current;
    if (!desk) return undefined;
    const hideSoon = () => {
      window.clearTimeout(chromeIdle.current);
      chromeIdle.current = window.setTimeout(() => setChromeHidden(false), 700);
    };
    const onScroll = () => {
      lastScrollAt.current = Date.now();
      if (chromePin.current.pointer || chromePin.current.focus) return;
      setChromeHidden(true);
      hideSoon();
    };
    desk.addEventListener("scroll", onScroll, { passive: true });
    // The hidden float is pointer-events:none, so "pointer entered the
    // zone" is answered from window-level moves against its live rect.
    const inZone = (x, y) => {
      const pad = 12;
      const els = [];
      if (!deckOpen) els.push(deckTriggerRef.current);
      return els.some((el) => {
        if (!el) return false;
        const r = el.getBoundingClientRect();
        return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
      });
    };
    const onMove = (e) => {
      const inside = inZone(e.clientX, e.clientY);
      if (inside && !chromePin.current.pointer) {
        chromePin.current.pointer = true;
        window.clearTimeout(chromeIdle.current);
        setChromeHidden(false);
      } else if (!inside && chromePin.current.pointer) {
        chromePin.current.pointer = false;
        if (Date.now() - lastScrollAt.current < 700) {
          setChromeHidden(true);
          hideSoon();
        }
      }
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      desk.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
      window.clearTimeout(chromeIdle.current);
    };
  }, [deckOpen]);

  // Focus inside the float's zone reveals it and holds it visible while
  // focus stays inside; blur hands the zone back to the scroll-driven
  // behavior.
  const chromeFocusOn = () => {
    chromePin.current.focus = true;
    window.clearTimeout(chromeIdle.current);
    setChromeHidden(false);
  };
  const chromeFocusOff = () => {
    chromePin.current.focus = false;
  };

  return { chromeHidden, chromeFocusOn, chromeFocusOff, deskRef };
}
