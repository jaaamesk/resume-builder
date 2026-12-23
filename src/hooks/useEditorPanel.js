import { useEffect, useRef, useState } from "react";

// The editor panel follows the 1152px breakpoint: crossing to mobile
// collapses the floating card into the sheet state, crossing back to
// desktop restores the open panel. A deliberate collapse hands focus to
// the chip that replaces the panel, so keyboard and screen-reader users
// are never stranded on <body>; the breakpoint effect leaves focus alone.
export function useEditorPanel() {
  const [editorOpen, setEditorOpen] = useState(() => window.matchMedia("(min-width: 1152px)").matches);
  const editorReopenRef = useRef(null);
  const editorReopenMobileRef = useRef(null);
  const collapseByUserRef = useRef(false);
  const prevEditorOpenRef = useRef(editorOpen);

  const requestCollapse = () => {
    collapseByUserRef.current = true;
    setEditorOpen(false);
  };

  useEffect(() => {
    const was = prevEditorOpenRef.current;
    prevEditorOpenRef.current = editorOpen;
    if (was && !editorOpen && collapseByUserRef.current) {
      collapseByUserRef.current = false;
      const el = window.matchMedia("(min-width: 1152px)").matches
        ? editorReopenRef.current
        : editorReopenMobileRef.current;
      if (el) el.focus();
    }
  }, [editorOpen]);

  useEffect(() => {
    const mql = window.matchMedia("(min-width: 1152px)");
    const onChange = (e) => setEditorOpen(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  return { editorOpen, setEditorOpen, editorReopenRef, editorReopenMobileRef, requestCollapse };
}
