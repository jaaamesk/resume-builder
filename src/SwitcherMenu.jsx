import { useEffect, useRef, useState } from "react";
import { relativeTime } from "./data.js";
import { GLYPHS, GlyphIcon, popoverHeader, popoverLabel, popoverClose, popoverShell } from "./chrome.jsx";

export default function SwitcherMenu({ resumes, activeId, onSwitch, onRename, onDuplicate, onDelete, onNew, onClose, startRenamingId, onRenamingStart }) {
  const [renaming, setRenaming] = useState(null); // { id, value }
  const rowRefs = useRef(new Map());
  const renameInputRef = useRef(null);
  const newListRef = useRef(null);
  const pendingFocus = useRef(null); // row id to focus once the menu re-renders
  // Row overflow menu (F6): the id of the row whose labeled action menu is
  // open, and the fixed anchor measured from its "…" button on open — the
  // row list scrolls, so a position:relative submenu inside it would clip;
  // a fixed panel sits outside that scroll container entirely.
  const [actionsId, setActionsId] = useState(null);
  const [actionsPos, setActionsPos] = useState(null);
  const actionsBtnRefs = useRef(new Map());
  const renamingRef = useRef(null); // mirror of `renaming` for the unmount commit
  const onRenameRef = useRef(onRename);
  onRenameRef.current = onRename;
  renamingRef.current = renaming;

  function focusRow(resume) {
    const el = (resume && rowRefs.current.get(resume.id)) || newListRef.current;
    if (el) el.focus();
  }

  // Open (or toggle shut) a row's overflow menu, anchoring it just below the
  // pressed "…" button, right-aligned with it and floored 8px from the
  // viewport edge so a row near the right edge never pushes it off-screen.
  const openRowActions = (id, el) => {
    if (actionsId === id) {
      setActionsId(null);
      return;
    }
    const r = el.getBoundingClientRect();
    setActionsPos({ top: r.bottom + 4, right: Math.max(8, window.innerWidth - r.right) });
    setActionsId(id);
  };

  // Menu rows run the existing per-row handlers with their semantics as
  // visible text. Focus returns to the row's "…" button (still mounted when
  // this runs), and whatever the action opens next — the rename input's
  // autoFocus, the confirm's safe-button focus — takes over from there.
  const pressRowAction = (r, fn) => {
    setActionsId(null);
    actionsBtnRefs.current.get(r.id)?.focus();
    fn();
  };

  // Opened from the trigger: move focus onto the active resume's row.
  useEffect(() => {
    // A rename already open (a fresh resume asked for one) owns the focus.
    if (!renamingRef.current) focusRow(resumes.find((r) => r.id === activeId) || resumes[0]);
    // Mount-only: the menu is rendered while open, so mounting is opening.
  }, []);

  // A freshly created resume asks for its name inline (F15): open the existing
  // rename input on the new row with the default name selected. Escape in the
  // input leaves the default name; the prop is consumed once either way.
  useEffect(() => {
    if (!startRenamingId) return;
    const target = resumes.find((r) => r.id === startRenamingId);
    if (target) setRenaming({ id: startRenamingId, value: target.name });
    onRenamingStart?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startRenamingId]);

  // An outside click unmounts the menu during pointerdown, before the rename
  // input's blur could commit, and removing a focused element fires no blur.
  // Commit a still-pending rename from the unmount cleanup instead; Enter and
  // blur commit first and clear the mirror, so this never double-commits.
  useEffect(
    () => () => {
      const pending = renamingRef.current;
      if (!pending) return;
      const name = pending.value.trim();
      if (name) onRenameRef.current(pending.id, name);
    },
    []
  );

  const commitRename = () => {
    if (!renaming) return;
    const name = renaming.value.trim();
    if (!name) {
      // An empty name can't stick: visibly restore the current one instead of
      // reverting silently (F8) and keep the row in edit so the fix is local.
      const prev = resumes.find((r) => r.id === renaming.id);
      setRenaming({ id: renaming.id, value: prev ? prev.name : "" });
      renameInputRef.current?.focus();
      return;
    }
    onRename(renaming.id, name);
    pendingFocus.current = renaming.id;
    setRenaming(null);
  };

  // While renaming, the row's switch button is replaced by the input and
  // unmounts; a confirmed delete removes its buttons entirely. After either,
  // hand keyboard focus back to a row so it never drops to <body>.
  useEffect(() => {
    if (!pendingFocus.current) return;
    const target = resumes.find((r) => r.id === pendingFocus.current);
    pendingFocus.current = null;
    focusRow(target || resumes[0]);
  }, [resumes, renaming]);

  // A confirmed delete unmounts the focused row and focus falls to <body>;
  // hand it to the active row (or the first). Cancelling the confirm leaves
  // the row mounted and the id list unchanged, so this only fires on real
  // removals. A duplicate inserts a row under the pressed button, which
  // stays mounted — the menu must not steal its focus.
  const prevRowIds = useRef(resumes.map((r) => r.id));
  useEffect(() => {
    const prev = prevRowIds.current;
    const next = resumes.map((r) => r.id);
    prevRowIds.current = next;
    if (prev.length === next.length && prev.every((id, i) => id === next[i])) return;
    const ae = document.activeElement;
    if (!ae || ae === document.body) focusRow(resumes.find((r) => r.id === activeId) || resumes[0]);
  }, [resumes]);

  return (
    <div
      id="resume-switcher"
      role="dialog"
      aria-label="Saved resumes"
      className={`${popoverShell} overflow-hidden fixed right-3 top-[calc(var(--bar-h,64px)+8px)] z-50 w-[min(400px,calc(100vw-2rem))]`}
      onPointerDown={(e) => {
        // A press anywhere else in the menu (another row, header, footer)
        // dismisses an open row menu first.
        if (actionsId && !(e.target.closest && e.target.closest("[data-row-actions]"))) setActionsId(null);
      }}
    >
      <div className={popoverHeader}>
        <span className={popoverLabel}>Resumes</span>
        <button type="button" aria-label="Close resume switcher" onClick={onClose} className={popoverClose}>
          <GlyphIcon path={GLYPHS.x} />
        </button>
      </div>
      <ul
        className="max-h-[60vh] overflow-y-auto px-2 pb-2"
        onScroll={() => actionsId && setActionsId(null)}
      >
        {resumes.map((r) => {
          const isActive = r.id === activeId;
          const isRenaming = renaming && renaming.id === r.id;
          const contentName = r.data.name.trim();
          return (
            <li key={r.id} className="flex items-center gap-1">
              {isRenaming ? (
                <div className="flex-1 flex items-center py-1.5">
                  <input
                    autoFocus
                    ref={renameInputRef}
                    aria-label="Resume name"
                    value={renaming.value}
                    onChange={(e) => setRenaming({ id: r.id, value: e.target.value })}
                    onFocus={(e) => e.target.select()}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        commitRename();
                      }
                      if (e.key === "Escape") {
                        e.preventDefault();
                        e.stopPropagation();
                        pendingFocus.current = renaming.id;
                        setRenaming(null);
                      }
                    }}
                    onBlur={commitRename}
                    className="h-9 flex-1 rounded-md border border-[var(--hairline)] bg-white px-2.5 text-sm text-[var(--ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--spot)]"
                  />
                </div>
              ) : (
                <button
                  type="button"
                  ref={(el) => {
                    if (el) rowRefs.current.set(r.id, el);
                    else rowRefs.current.delete(r.id);
                  }}
                  onClick={() => onSwitch(r.id)}
                  className="flex-1 min-w-0 flex items-center gap-2.5 rounded-md px-2 py-2 text-left cursor-pointer transition duration-200 hover:bg-[var(--desk)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--spot)]"
                >
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${isActive ? "" : "opacity-0"}`}
                    style={{ backgroundColor: "var(--spot)" }}
                    aria-hidden="true"
                  />
                  <span className="min-w-0">
                    <span
                      title={r.name}
                      className={`block truncate text-sm font-medium ${isActive ? "text-[var(--spot-text)]" : "text-[var(--ink)]"}`}
                    >
                      {r.name}
                    </span>
                    {/* The hero name appears as subtext when it diverges from
                        the document name, so the switcher row and the page
                        agree on who the resume belongs to. */}
                    <span className="block truncate text-[11px] text-[var(--ink-soft)]">
                      {contentName && contentName !== r.name ? `${contentName} · ` : ""}
                      {relativeTime(r.updatedAt)}
                    </span>
                  </span>
                </button>
              )}
              {!isRenaming && (
                // Row actions live behind a single "…" overflow button
                // (F6): a labeled menu — Rename, Duplicate, Delete — so the
                // fastest route to "two resumes for two job types" is
                // visible as text, and the name keeps the whole row (F5).
                <div className="shrink-0" data-row-actions>
                  <button
                    type="button"
                    ref={(el) => {
                      if (el) actionsBtnRefs.current.set(r.id, el);
                      else actionsBtnRefs.current.delete(r.id);
                    }}
                    aria-haspopup="true"
                    aria-expanded={actionsId === r.id}
                    aria-label={`More actions for ${r.name}`}
                    title="More actions"
                    onClick={(e) => openRowActions(r.id, e.currentTarget)}
                    className="relative w-9 h-9 shrink-0 inline-flex items-center justify-center rounded-md text-[var(--ink-soft)] hover:bg-[var(--desk)] hover:text-[var(--ink)] cursor-pointer transition duration-200 before:absolute before:-inset-0.5 before:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--spot)]"
                  >
                    <GlyphIcon path={GLYPHS.more} />
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {/* The row menu itself: the popover shell at menu scale, fixed to the
          pressed button's rect so the scrolling row list can't clip it.
          Escape is the innermost close (it never reaches the window handler
          that would shut the whole menu), returning focus to the "…"; the
          rows keep the glyphs — the pencil renames, the two sheets copy,
          the trash deletes — now beside their words. */}
      {actionsId &&
        (() => {
          const r = resumes.find((x) => x.id === actionsId);
          if (!r || !actionsPos) return null;
          const itemClass =
            "w-full inline-flex items-center gap-2 rounded-md px-2.5 py-2 text-sm cursor-pointer transition duration-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--spot)]";
          return (
            <div
              role="menu"
              aria-label={`Actions for ${r.name}`}
              data-row-actions
              style={actionsPos}
              onKeyDown={(e) => {
                if (e.key !== "Escape") return;
                e.preventDefault();
                e.stopPropagation();
                setActionsId(null);
                actionsBtnRefs.current.get(r.id)?.focus();
              }}
              className="popover-in fixed z-10 w-36 rounded-lg border border-[var(--hairline)] bg-[var(--card)] p-1 shadow-[var(--shadow-panel)]"
            >
              <button
                type="button"
                role="menuitem"
                autoFocus
                onClick={() => pressRowAction(r, () => setRenaming({ id: r.id, value: r.name }))}
                className={`${itemClass} text-[var(--ink)] hover:bg-[var(--desk)]`}
              >
                <GlyphIcon path={GLYPHS.pencil} />
                Rename
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => pressRowAction(r, () => onDuplicate(r.id))}
                className={`${itemClass} text-[var(--ink)] hover:bg-[var(--desk)]`}
              >
                <GlyphIcon path={GLYPHS.copy} />
                Duplicate
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => pressRowAction(r, () => onDelete(r.id))}
                className={`${itemClass} text-[var(--danger)] hover:bg-[rgba(220,38,38,0.08)]`}
              >
                <GlyphIcon path={GLYPHS.trash} />
                Delete
              </button>
            </div>
          );
        })()}
      <div className="border-t border-[var(--hairline)] p-2">
        <button
          type="button"
          ref={newListRef}
          onClick={onNew}
          className="w-full inline-flex items-center gap-2 rounded-md px-2.5 py-2.5 text-sm font-medium text-[var(--ink)] hover:bg-[var(--desk)] cursor-pointer transition duration-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--spot)]"
        >
          <GlyphIcon path={GLYPHS.plus} />
          New resume
        </button>
      </div>
    </div>
  );
}
