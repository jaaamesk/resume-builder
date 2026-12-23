import { useEffect, useRef, useState } from "react";

// The three popovers (template deck, resume switcher, ATS note) are
// non-modal: no backdrop, so wheel and pointer events reach the desk
// scroll region while one is open. One at a time (F1): the triggers own
// mutual exclusion, so the keyboard path — Enter on a second trigger,
// with no pointerdown to close the first — can never stack two surfaces
// in the same top-right anchor. Focus moves into a popover when it opens
// and back to its trigger when it closes by any path.
export function usePopovers(confirmRef) {
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [deckOpen, setDeckOpen] = useState(false);
  const [atsOpen, setAtsOpen] = useState(false);
  const deckTriggerRef = useRef(null);
  const deckCloseRef = useRef(null);
  const switcherTriggerRef = useRef(null);
  const atsTriggerRef = useRef(null);
  const atsCloseRef = useRef(null);
  const prevPopOpen = useRef({ deck: false, switcher: false, ats: false });
  const reassertFocusRef = useRef(0);

  const openOnly = (which) => {
    setDeckOpen(which === "deck");
    setSwitcherOpen(which === "switcher");
    setAtsOpen(which === "ats");
  };

  useEffect(() => {
    if (deckOpen !== prevPopOpen.current.deck) {
      if (deckOpen) deckCloseRef.current?.focus();
      else deckTriggerRef.current?.focus();
    }
    if (switcherOpen !== prevPopOpen.current.switcher) {
      if (!switcherOpen) switcherTriggerRef.current?.focus();
      // Opening focuses the first row inside SwitcherMenu on mount.
    }
    if (atsOpen !== prevPopOpen.current.ats) {
      if (atsOpen) atsCloseRef.current?.focus();
      else atsTriggerRef.current?.focus();
    }
    prevPopOpen.current = { deck: deckOpen, switcher: switcherOpen, ats: atsOpen };
  }, [deckOpen, switcherOpen, atsOpen]);

  // Click-away is a document-level pointerdown that ignores hits inside the
  // open popover and inside its trigger (the trigger keeps toggling via its
  // own click handler, so a trigger press never double-fires).
  useEffect(() => {
    if (!deckOpen && !switcherOpen && !atsOpen) return undefined;
    const onPointerDown = (e) => {
      // The confirm is the innermost surface: a pointerdown on it must not
      // close the popover it was opened from (it stays open under the menu).
      if (confirmRef.current && confirmRef.current.contains(e.target)) return;
      const inside = (el, triggerRef) =>
        (el && el.contains(e.target)) || (triggerRef.current && triggerRef.current.contains(e.target));
      const closeDeck = deckOpen && !inside(document.getElementById("template-deck"), deckTriggerRef);
      const closeSwitcher = switcherOpen && !inside(document.getElementById("resume-switcher"), switcherTriggerRef);
      const closeAts = atsOpen && !inside(document.getElementById("ats-note"), atsTriggerRef);
      if (closeDeck) setDeckOpen(false);
      if (closeSwitcher) setSwitcherOpen(false);
      if (closeAts) setAtsOpen(false);
      if (!closeDeck && !closeSwitcher && !closeAts) return;
      // A real outside click also moves focus by browser default: mousedown
      // focuses the nearest focusable ancestor (the desk scroll region, or an
      // editor control). The close effect's trigger focus lands before that
      // default, so re-assert the trigger afterwards — unless the click
      // targeted a control the user should keep focused.
      const control = e.target.closest && e.target.closest("input, textarea, select, button, a[href], [contenteditable]");
      if (control) return;
      const ref = closeSwitcher ? switcherTriggerRef : closeAts ? atsTriggerRef : deckTriggerRef;
      // The timer lives in a ref: closing the popover re-runs this effect, and
      // a per-effect cleanup would clear the re-assert it just scheduled.
      window.clearTimeout(reassertFocusRef.current);
      reassertFocusRef.current = window.setTimeout(() => ref.current && ref.current.focus(), 0);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [deckOpen, switcherOpen, atsOpen]);

  return {
    deckOpen,
    switcherOpen,
    atsOpen,
    setDeckOpen,
    setSwitcherOpen,
    setAtsOpen,
    openOnly,
    deckTriggerRef,
    deckCloseRef,
    switcherTriggerRef,
    atsTriggerRef,
    atsCloseRef,
  };
}
