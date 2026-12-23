import { useEffect, useRef, useState } from "react";
import { UNDO_WINDOW_MS } from "../chrome.jsx";

// The export moment ends in a stamp, not silence (F14): one afterprint pass
// replaces the stamp with "Print dialog closed" plus one guidance line for
// the same window as the undo offer, then it expires back to the save
// stamp. It never fires on ordinary load (the event only follows a print
// pass) and never moves focus. The undo offer keeps priority while it is
// open — a destruction still in its window matters more.
export function usePrintStamp() {
  const [printStamp, setPrintStamp] = useState(false);
  const printStampTimer = useRef(0);
  useEffect(() => {
    const onAfterPrint = () => {
      setPrintStamp(true);
      window.clearTimeout(printStampTimer.current);
      printStampTimer.current = window.setTimeout(() => setPrintStamp(false), UNDO_WINDOW_MS);
    };
    window.addEventListener("afterprint", onAfterPrint);
    return () => {
      window.removeEventListener("afterprint", onAfterPrint);
      window.clearTimeout(printStampTimer.current);
    };
  }, []);
  return { printStamp };
}
