import { useEffect, useRef, useState } from "react";
import { UNDO_WINDOW_MS } from "../chrome.jsx";

// In-world confirm for destructive paths and the transient undo offer that
// follows a committed destruction; neither is ever persisted. The confirm
// is non-modal: Escape and click-away cancel, focus enters on the safe
// action and returns to the trigger on close.
export function useConfirm(setStore) {
  const [confirmState, setConfirmState] = useState(null);
  const [undoOffer, setUndoOffer] = useState(null);
  const undoRef = useRef(null);
  const undoTimerRef = useRef(0);
  const confirmRef = useRef(null);
  const confirmCancelRef = useRef(null);
  const confirmReturnFocusRef = useRef(null);
  const confirmSkipRestoreRef = useRef(false);
  const confirmReassertRef = useRef(0);
  const prevConfirmOpenRef = useRef(false);

  const openConfirm = (spec) => {
    confirmReturnFocusRef.current = document.activeElement;
    setConfirmState(spec);
  };
  const cancelConfirm = () => setConfirmState(null);
  const runConfirm = () => {
    const spec = confirmState;
    setConfirmState(null);
    if (spec) spec.onConfirm();
  };

  // Undo is surgical (F2): each destructive action carries a restore that
  // reverts only what it removed — a row, a document, the data under a reset
  // or sample swap — so undoing never discards edits made to the rest of the
  // store since the destruction. Payloads live in memory only, expire with the
  // offer window, and a newer destructive action replaces the pending one.
  const destructiveSet = (label, apply, restore) => {
    undoRef.current = restore;
    window.clearTimeout(undoTimerRef.current);
    setUndoOffer(label);
    undoTimerRef.current = window.setTimeout(() => {
      undoRef.current = null;
      setUndoOffer(null);
    }, UNDO_WINDOW_MS);
    setStore(apply);
  };

  const undoLastDestruction = () => {
    const restore = undoRef.current;
    if (!restore) return;
    window.clearTimeout(undoTimerRef.current);
    undoRef.current = null;
    setUndoOffer(null);
    // Restoring re-triggers autosave, which re-stamps.
    setStore(restore);
  };

  // Confirm focus management: focus enters on the safe action (Enter must not
  // confirm by accident) and returns to the trigger on close, unless the close
  // came from a click on another control that should keep focus.
  useEffect(() => {
    const was = prevConfirmOpenRef.current;
    const now = !!confirmState;
    prevConfirmOpenRef.current = now;
    if (!was && now) {
      confirmCancelRef.current?.focus();
    } else if (was && !now) {
      const el = confirmReturnFocusRef.current;
      if (!confirmSkipRestoreRef.current && el && document.contains(el)) el.focus();
      confirmSkipRestoreRef.current = false;
    }
  }, [confirmState]);

  // Click-away cancels the confirm. A click on another control keeps focus
  // there; a click on bare desk returns it to the trigger like the popovers —
  // scheduled behind the browser's default mousedown focus (the nearest
  // focusable ancestor lands after this handler), mirroring the popovers'
  // setTimeout(0) re-assert, so the synchronous effect restore never loses
  // that race.
  useEffect(() => {
    if (!confirmState) return undefined;
    const onPointerDown = (e) => {
      if (confirmRef.current && confirmRef.current.contains(e.target)) return;
      const control =
        e.target.closest && e.target.closest("input, textarea, select, button, a[href], [contenteditable]");
      confirmSkipRestoreRef.current = true;
      setConfirmState(null);
      if (!control) {
        const el = confirmReturnFocusRef.current;
        window.clearTimeout(confirmReassertRef.current);
        confirmReassertRef.current = window.setTimeout(
          () => el && document.contains(el) && el.focus(),
          0
        );
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [confirmState]);

  return {
    confirmState,
    undoOffer,
    openConfirm,
    cancelConfirm,
    runConfirm,
    destructiveSet,
    undoLastDestruction,
    confirmRef,
    confirmCancelRef,
  };
}
