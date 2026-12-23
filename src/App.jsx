import { useEffect, useRef, useState } from "react";
import {
  copyResume,
  createResume,
  defaultMarginFor,
  emptyResume,
  getCorruptArchive,
  hasContent,
  hashOverrides,
  legibleAccentText,
  loadStore,
  parseStorePayload,
  relativeTime,
  sampleResume,
  saveStore,
  STORAGE_KEY,
} from "./data.js";
import Editor from "./Editor.jsx";
import Preview, { PAPER_SIZES, TemplateDeck, TEMPLATES } from "./Preview.jsx";

// Swatches chosen so white on-accent text clears WCAG AA (≥4.5:1);
// #047857 replaces emerald-600, which fails at 3.77:1.
const ACCENT_SWATCHES = ["#2563EB", "#047857", "#DC2626", "#7C3AED", "#1E3A5F", "#0F172A"];

// Chrome text that carries the accent clears WCAG AA on card stock through
// the shared legibleAccentText rule (data.js): the accent itself when it
// already reads on card, otherwise the accent darkened toward ink in 5% steps
// until it does. Non-text spot uses (dots, rings, grid dashes, selection) keep
// the raw accent.
const CARD_STOCK = "#fffef9";

// The first "Saved" is earned by a demonstrated write (F4): before the
// stamp can read Saved, probe persistence once by writing the loaded store
// back under its own timestamp. A tab that cannot write (private mode,
// quota) opens in the Not-saved + Retry state instead of claiming a save
// that never happened. The probe writes the store as loaded — the URL-hash
// view overrides below stay unpersisted until a real edit, as before.
const loadedStore = loadStore();
// F8: a stored payload loadStore could not read was quarantined under a
// timestamped key before the fresh store replaced it. The status region
// stays in the honest "corrupt" state — never Saved — until the first
// successful real save cycle (an edit's autosave, or Retry) restores the
// normal stamp; there is no timer, the truth lasts as long as it matters.
const corruptArchive = getCorruptArchive();
const probeSavedAt = Date.now();
const writableAtLoad = saveStore(loadedStore, probeSavedAt);

const initial = (() => {
  // URL hash (#tpl=…&scale=…&accent=…&paper=…) overrides the active
  // resume's view settings, so a shared link restores the whole view (F20).
  const h = hashOverrides();
  if (h.templateId || h.scale || h.accent || h.paper) {
    const validTpl = TEMPLATES.some((t) => t.id === h.templateId);
    return {
      ...loadedStore,
      resumes: loadedStore.resumes.map((r) =>
        r.id === loadedStore.activeId
          ? {
              ...r,
              ...(validTpl ? { templateId: h.templateId } : {}),
              ...(h.scale ? { scale: h.scale } : {}),
              ...(h.accent ? { accent: h.accent } : {}),
              ...(h.paper ? { paper: h.paper } : {}),
            }
          : r
      ),
    };
  }
  return loadedStore;
})();

function PrinterIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0110.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0l.229 2.523a1.125 1.125 0 01-1.12 1.227H7.231c-.662 0-1.18-.568-1.12-1.227L6.34 18m11.318 0h1.091A2.25 2.25 0 0021 15.75V9.456c0-1.081-.768-2.015-1.837-2.175a48.055 48.055 0 00-1.913-.247M6.34 18H5.25A2.25 2.25 0 013 15.75V9.456c0-1.081.768-2.015 1.837-2.175a48.041 48.041 0 011.913-.247m10.5 0a48.536 48.536 0 00-10.5 0m10.5 0V3.375c0-.621-.504-1.125-1.125-1.125h-8.25c-.621 0-1.125.504-1.125 1.125v3.659M18 10.5h.008v.008H18V10.5z"
      />
    </svg>
  );
}

function GlyphIcon({ path, className = "w-4 h-4" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d={path} />
    </svg>
  );
}

const GLYPHS = {
  chevronDown: "M19.5 8.25l-7.5 7.5-7.5-7.5",
  chevronLeft: "M15.75 19.5l-7.5-7.5 7.5-7.5",
  plus: "M12 4.5v15m7.5-7.5h-15",
  pencil:
    "M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.862 4.487zm0 0L19.5 7.125",
  x: "M6 18L18 6M6 6l12 12",
  trash:
    "M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0",
  // Two sheets, one behind: the duplicate glyph, drawn in the same 2px
  // round-stroke line as the rest of the set (no unicode stand-ins).
  copy:
    "M11 9h8a2 2 0 012 2v8a2 2 0 01-2 2h-8a2 2 0 01-2-2v-8a2 2 0 012-2zM5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1",
  // Three round dots: the row overflow affordance (F6). Stroked r-0.75
  // circles read as solid dots at the set's 2px stroke.
  more:
    "M6.75 12a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm6 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm6 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z",
  questionMark:
    "M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z",
};

// One chrome control spec, expressed once: desk-level chips and collapsed
// triggers share height, radius, hairline, type, shadow, hover/press, and
// focus treatment (40px chips on the control rhythm, 6px corners,
// chrome-label type, chip shadow, ink hover, desk press wash, spot focus
// outline).
const chipClass =
  "inline-flex items-center justify-center gap-1.5 h-10 rounded-md border border-[var(--hairline)] bg-[var(--card)] px-3.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--ink-soft)] shadow-[var(--shadow-chip)] transition duration-200 hover:text-[var(--ink)] active:bg-[var(--desk)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--spot)] print:hidden";

// One popover shell spec for the switcher menu and the template deck: card
// face, hairline border, 8px corners, panel shadow, mount animation, and the
// same header row (tracked chrome-label plus a 36px close button).
const popoverShell =
  "popover-in rounded-lg border border-[var(--hairline)] bg-[var(--card)] shadow-[var(--shadow-panel)] print:hidden";
const popoverHeader = "flex items-center justify-between gap-2 px-4 pt-3 pb-2";
const popoverLabel = "text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--ink-soft)]";
const popoverClose =
  "relative w-9 h-9 inline-flex items-center justify-center rounded-md text-[var(--ink-soft)] hover:bg-[var(--desk)] hover:text-[var(--ink)] cursor-pointer transition duration-200 before:absolute before:-inset-0.5 before:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--spot)]";

// Undo window for destructive mutations: long enough to reach the status
// region, short enough that the stamp returns to its persistence voice.
// The undo-drain keyframes in index.css animate over this same 8s — keep
// the two durations in sync.
const UNDO_WINDOW_MS = 8000;

// Confirm titles name the row the way the editor labels it.
const ROW_WHAT = {
  skills: (i) => `skill ${i + 1}`,
  experience: (i) => `position ${i + 1}`,
  education: (i) => `education entry ${i + 1}`,
};

const insertAt = (arr, i, val) => [...arr.slice(0, i), val, ...arr.slice(i)];

function SwitcherMenu({ resumes, activeId, onSwitch, onRename, onDuplicate, onDelete, onNew, onClose, startRenamingId, onRenamingStart }) {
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

export default function App() {
  const [store, setStore] = useState(initial);
  const active = store.resumes.find((r) => r.id === store.activeId) || store.resumes[0];
  const { data, templateId, accent, scale, margin, paper } = active;

  // "conflict" is the cross-tab stamp: another tab saved newer work this
  // tab must not clobber, and the guidance line offers a Reload (F2).
  // "corrupt" (F8) is the load-time stamp: the stored payload could not be
  // read, so it was quarantined and the guidance offers a download of the
  // preserved copy; the stamp must never claim Saved while it is showing.
  const [saveStatus, setSaveStatus] = useState(() =>
    corruptArchive ? "corrupt" : writableAtLoad ? "saved" : "unsaved"
  );
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [deckOpen, setDeckOpen] = useState(false);
  const [marginGrid, setMarginGrid] = useState(false);
  const [editorOpen, setEditorOpen] = useState(() => window.matchMedia("(min-width: 1152px)").matches);
  // The ATS note popover beside Download PDF, and the post-print stamp the
  // status region carries for one window after a print pass (F14).
  const [atsOpen, setAtsOpen] = useState(false);
  const [printStamp, setPrintStamp] = useState(false);
  // In-world confirm for destructive paths and the transient undo offer that
  // follows a committed destruction; neither is ever persisted.
  const [confirmState, setConfirmState] = useState(null);
  const [undoOffer, setUndoOffer] = useState(null);
  // A freshly created resume opens its rename input inline (F15).
  const [renamingOnCreate, setRenamingOnCreate] = useState(null);
  // Persistence bookkeeping for the write fence and cross-tab reconciliation
  // (F2): the store content this tab last persisted or adopted, its live
  // mirror for the storage-event listener, and the Date.now() timestamp of
  // this tab's last successful write (null until one lands).
  const savedStoreRef = useRef(initial);
  const storeRef = useRef(store);
  storeRef.current = store;
  const lastWriteAt = useRef(writableAtLoad ? probeSavedAt : null);
  const deckTriggerRef = useRef(null);
  const deckCloseRef = useRef(null);
  const switcherTriggerRef = useRef(null);
  const atsTriggerRef = useRef(null);
  const atsCloseRef = useRef(null);
  const prevPopOpen = useRef({ deck: false, switcher: false, ats: false });
  const printStampTimer = useRef(0);
  const reassertFocusRef = useRef(0);
  // Restore function for the pending undo offer; in memory only, never persisted.
  const undoRef = useRef(null);
  const undoTimerRef = useRef(0);
  const confirmRef = useRef(null);
  const confirmCancelRef = useRef(null);
  const confirmReturnFocusRef = useRef(null);
  const confirmSkipRestoreRef = useRef(false);
  const confirmReassertRef = useRef(0);
  const prevConfirmOpenRef = useRef(false);
  const editorReopenRef = useRef(null);
  const editorReopenMobileRef = useRef(null);
  const collapseByUserRef = useRef(false);
  const prevEditorOpenRef = useRef(editorOpen);
  const deskRef = useRef(null);
  // Auto-hide state for the desk float (the template-deck trigger): hidden
  // while the desk scrolls, pinned while a pointer rests in its zone or
  // focus sits inside it.
  const [chromeHidden, setChromeHidden] = useState(false);
  const chromePin = useRef({ pointer: false, focus: false });
  const chromeIdle = useRef(0);
  const lastScrollAt = useRef(0);
  // The bar is content-driven: expanded stamp states (conflict guidance +
  // action buttons, a long undo offer) grow it past its 64px floor. Fixed
  // overlays anchored under the bar derive their top offsets from --bar-h,
  // measured here, so nothing ever overlaps or hides behind a grown bar.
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

  // The desk float yields to the page while the desk scrolls: it fades out
  // on scroll, returns after ~700ms of idle, and stays visible whenever a
  // pointer rests in its zone or keyboard focus sits inside it (focus
  // always reveals, even mid-scroll). Hiding is opacity + pointer-events
  // only — nothing reflows, the wheel still reaches the desk, and the
  // prefers-reduced-motion rule in index.css makes the fade instant.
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

  // Popover focus management: focus moves into a popover when it opens and
  // back to its trigger when it closes by any path (Escape, outside click,
  // trigger toggle, or a selection that closes it).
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

  // One persistence path behind every stamp transition. The Date.now() write
  // fence keeps two open tabs from clobbering each other (F2): a write
  // proceeds only while the persisted payload is no newer than this tab's
  // own last write, so a tab that fell behind — a foreign save it has not
  // adopted — stamps "Changed in another tab" instead of overwriting the
  // fresher store.
  const commitSave = (target) => {
    // Baseline for the fence: this tab's last write, or the load-time probe
    // when no write has landed (a Not-saved session whose Retry lands after
    // storage recovers must still respect a payload written since load).
    const myLatest = lastWriteAt.current !== null ? lastWriteAt.current : probeSavedAt;
    const persisted = parseStorePayload(localStorage.getItem(STORAGE_KEY));
    const persistedAt = persisted && persisted.savedAt;
    if (persistedAt !== null && persistedAt > myLatest) {
      setSaveStatus("conflict");
      return false;
    }
    const savedAt = Date.now();
    const ok = saveStore(target, savedAt);
    if (ok) {
      lastWriteAt.current = savedAt;
      savedStoreRef.current = target;
      setSaveStatus("saved");
    } else {
      setSaveStatus("unsaved");
    }
    return ok;
  };

  // Debounced autosave with a visible save state; the stamp never claims a
  // save that hasn't happened yet, and a failed write stamps Not saved with
  // guidance instead of Saved. savedStoreRef covers the never-edited session
  // the old initial-store guard did: an adopted foreign payload is already
  // persisted, so adopting never re-triggers a write.
  useEffect(() => {
    if (store === savedStoreRef.current) return;
    setSaveStatus("saving");
    const t = setTimeout(() => commitSave(store), 400);
    return () => clearTimeout(t);
  }, [store]);

  // Two open tabs must not silently overwrite each other (F2): a storage
  // event is always another tab's write — our own writes never fire the
  // event in our own tab. With no unsaved local edits it is safe to adopt
  // the foreign payload into state; with local edits the write fence would
  // refuse our next save, so the stamp offers a Reload instead of clobbering
  // the newer work. An unparseable or absent value is treated as a foreign
  // change too — it is never auto-overwritten from here.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== STORAGE_KEY) return;
      const foreign = parseStorePayload(e.newValue);
      const foreignAt = foreign && foreign.savedAt;
      if (foreignAt !== null && lastWriteAt.current !== null && foreignAt <= lastWriteAt.current) return;
      if (foreign && storeRef.current === savedStoreRef.current) {
        setStore(foreign.store);
        savedStoreRef.current = foreign.store;
        if (foreignAt !== null) lastWriteAt.current = foreignAt;
      } else {
        setSaveStatus("conflict");
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // URL hash mirrors the active resume's view settings — template, text
  // size, accent, and paper — so a shared link restores the whole view (F20).
  useEffect(() => {
    history.replaceState(null, "", `#tpl=${templateId}&scale=${scale}&accent=${encodeURIComponent(accent)}&paper=${paper}`);
  }, [templateId, scale, accent, paper]);

  // The Not-saved stamp is not a dead end (F4): Retry re-runs the write
  // immediately; the guidance line says where the work still lives meanwhile.
  const retrySave = () => commitSave(store);

  // F8: hand the quarantined raw payload back to the user's disk, blob-down
  // downloaded unchanged with a .json suffix so it opens as text. No network.
  const downloadCorruptCopy = () => {
    if (!corruptArchive) return;
    const blob = new Blob([corruptArchive.raw], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "resume-builder-damaged-data.json";
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // The honest escape hatch from the persistence trade (F3): the whole store
  // as one plain-JSON file. The disclosure in the editor names whole-store
  // loss (clearing site data takes every resume), so the backup covers every
  // document and its look settings, not just the one on screen. The blob
  // never leaves the machine — no request is made; it is the same bytes
  // localStorage already holds, handed to the user's own disk.
  const downloadBackup = () => {
    const blob = new Blob([JSON.stringify(store, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `resume-builder-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    // Revoke after the click's navigation has started; the file is small and
    // a synchronous revoke races some browsers' fetch of the blob.
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // The one-way backup becomes two-way (F22): a previously downloaded
  // backup file is read, validated against the store shape, and — behind
  // the same confirm + destructiveSet/undo machinery Reset uses — replaces
  // the whole store. Nothing is fetched or uploaded; the file is read
  // locally and only ever compared to shape.
  const restoreBackup = async (file) => {
    let incoming = null;
    try {
      incoming = parseStorePayload(await file.text());
    } catch {
      incoming = null;
    }
    if (!incoming) {
      // Malformed JSON or the wrong shape: an in-world message on the
      // confirm shell (dismisses on its safe button), never an alert.
      openConfirm({
        kicker: "Restore backup",
        title: "That file isn't a backup",
        body: "Nothing there could be read as a Resume Builder backup — choose the JSON file that Download backup wrote.",
        confirmLabel: null,
        cancelLabel: "Close",
      });
      return;
    }
    const count = incoming.store.resumes.length;
    openConfirm({
      kicker: "Restore backup",
      title: `Restore ${count} resume${count === 1 ? "" : "s"}?`,
      body: "Restoring replaces every resume in this browser with the ones from the backup file. You can undo for a few seconds after.",
      confirmLabel: "Restore",
      onConfirm: () => {
        // Replace-all destroys the whole store, so the surgical undo
        // restores the whole store as it stood at the confirm.
        const prevStore = storeRef.current;
        destructiveSet("Replaced", () => incoming.store, () => prevStore);
      },
    });
  };

  // The export moment ends in a stamp, not silence (F14): one afterprint pass
  // replaces the stamp with "Print dialog closed" plus one guidance line for
  // the same window as the undo offer, then it expires back to the save
  // stamp. It never fires on ordinary load (the event only follows a print
  // pass) and never moves focus. The undo offer keeps priority while it is
  // open — a destruction still in its window matters more.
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

  // Collapse hands focus to the chip that replaces the panel, so keyboard and
  // screen-reader users are never stranded on <body>. Only a deliberate
  // collapse does this; the breakpoint effect that collapses on resize leaves
  // focus alone, and expand keeps its existing behavior.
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

  // The editor panel follows the 1152px breakpoint: crossing to mobile
  // collapses the floating card into the sheet state, crossing back to
  // desktop restores the open panel.
  useEffect(() => {
    const mql = window.matchMedia("(min-width: 1152px)");
    const onChange = (e) => setEditorOpen(e.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  // Escape closes the popovers; the confirm swallows it first as the
  // innermost surface.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (confirmState) {
        setConfirmState(null);
        return;
      }
      setSwitcherOpen(false);
      setDeckOpen(false);
      setAtsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirmState]);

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

  // Popovers are non-modal: there is no backdrop element, so wheel and other
  // pointer events reach the desk scroll region while a popover is open.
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

  const updateActive = (fn) =>
    setStore((s) => ({
      ...s,
      resumes: s.resumes.map((r) => (r.id === s.activeId ? { ...r, ...fn(r), updatedAt: Date.now() } : r)),
    }));
  const setData = (updater) => updateActive((r) => ({ data: updater(r.data) }));
  const setField = (k, v) => setData((d) => ({ ...d, [k]: v }));
  const updateList = (listKey, i, k, v) =>
    setData((d) => ({
      ...d,
      [listKey]: d[listKey].map((item, j) => (j === i ? { ...item, [k]: v } : item)),
    }));
  const addToList = (listKey, item) => setData((d) => ({ ...d, [listKey]: [...d[listKey], item] }));
  const removeFromList = (listKey, i) => {
    const resumeId = active.id;
    const apply = (s) => ({
      ...s,
      resumes: s.resumes.map((r) =>
        r.id === s.activeId
          ? { ...r, data: { ...r.data, [listKey]: r.data[listKey].filter((_, j) => j !== i) }, updatedAt: Date.now() }
          : r
      ),
    });
    // A row that holds content asks first; an empty row just goes.
    const item = active.data[listKey][i];
    if (item && hasContent(item)) {
      openConfirm({
        kicker: "Remove entry",
        title: `Remove this ${ROW_WHAT[listKey](i)}?`,
        body: "You can undo for a few seconds after.",
        confirmLabel: "Remove",
        onConfirm: () =>
          destructiveSet("Removed", apply, (s) => ({
            ...s,
            resumes: s.resumes.map((r) =>
              r.id === resumeId
                ? {
                    ...r,
                    data: {
                      ...r.data,
                      [listKey]: insertAt(r.data[listKey], Math.min(i, r.data[listKey].length), item),
                    },
                    updatedAt: Date.now(),
                  }
                : r
            ),
          })),
      });
      return;
    }
    setStore(apply);
  };
  // A move reorders real content, so it goes through the destructive-set
  // path (F19): "Moved — Undo" in the status region, like every other
  // committed change. The swap is self-inverse, so the restore is the
  // same swap; plain appends (addToList) stay non-destructive.
  const moveInList = (listKey, i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= active.data[listKey].length) return;
    const resumeId = active.id;
    const swap = (d) => {
      const copy = [...d[listKey]];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return { ...d, [listKey]: copy };
    };
    const apply = (r) => ({ ...r, data: swap(r.data), updatedAt: Date.now() });
    destructiveSet(
      "Moved",
      (s) => ({ ...s, resumes: s.resumes.map((r) => (r.id === s.activeId ? apply(r) : r)) }),
      (s) => ({ ...s, resumes: s.resumes.map((r) => (r.id === resumeId ? apply(r) : r)) })
    );
  };
  const setSetting = (k, v) => updateActive((r) => ({ [k]: v }));

  // Switching templates adopts the new template's default margin only while
  // the margin still equals the previous template's default; a customized
  // margin survives the switch.
  const chooseTemplate = (id) =>
    updateActive((r) => ({
      templateId: id,
      margin: r.margin === defaultMarginFor(r.templateId) ? defaultMarginFor(id) : r.margin,
    }));

  const switchTo = (id) => {
    setStore((s) => ({ ...s, activeId: id }));
    setSwitcherOpen(false);
  };

  const renameResume = (id, name) =>
    setStore((s) => ({
      ...s,
      resumes: s.resumes.map((r) => (r.id === id ? { ...r, name, updatedAt: Date.now() } : r)),
    }));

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

  const deleteResume = (id) => {
    const idx = store.resumes.findIndex((r) => r.id === id);
    const target = store.resumes[idx];
    if (!target) return;
    const wasActive = store.activeId === id;
    const isLast = store.resumes.length === 1;
    openConfirm({
      kicker: "Delete resume",
      title: `Delete "${target.name}"?`,
      body: isLast
        ? "This is your only resume — an empty one takes its place. You can undo for a few seconds after."
        : "It leaves this browser once the undo window closes.",
      confirmLabel: "Delete",
      onConfirm: () =>
        destructiveSet(
          "Deleted",
          (s) => {
            const at = s.resumes.findIndex((r) => r.id === id);
            const resumes = s.resumes.filter((r) => r.id !== id);
            if (resumes.length === 0) {
              const fresh = createResume(emptyResume);
              return { resumes: [fresh], activeId: fresh.id };
            }
            const activeId = s.activeId === id ? resumes[Math.min(at, resumes.length - 1)].id : s.activeId;
            return { resumes, activeId };
          },
          (s) => {
            if (isLast) {
              // The placeholder sheet is only a stand-in: undoing the
              // last-resume delete hands the store's single slot back to the
              // deleted document.
              return {
                resumes: s.resumes.length <= 1 ? [target] : insertAt(s.resumes, Math.min(idx, s.resumes.length), target),
                activeId: target.id,
              };
            }
            return {
              resumes: insertAt(s.resumes, Math.min(idx, s.resumes.length), target),
              activeId: wasActive ? target.id : s.activeId,
            };
          }
        ),
    });
  };

  // A new resume no longer vanishes behind a closed menu (F15): the menu
  // stays open and the new row's rename input opens with the default name
  // selected, so the sheet is never silently "My Resume". Escape in the input
  // leaves the default name; the menu closes by its usual paths.
  const newResume = () => {
    const fresh = createResume(emptyResume);
    setStore((s) => ({ ...s, resumes: [...s.resumes, fresh], activeId: fresh.id }));
    setRenamingOnCreate(fresh.id);
  };

  // Duplicating leaves you where you are (F15): the copy is inserted right
  // below its original with its data and look settings, the selection stays
  // put, and the new row in the open menu is the confirmation.
  const duplicate = (id) =>
    setStore((s) => {
      const at = s.resumes.findIndex((r) => r.id === id);
      if (at < 0) return s;
      return { ...s, resumes: insertAt(s.resumes, at + 1, copyResume(s.resumes[at], s.resumes)) };
    });

  // Sample loading is silent only when there is nothing to lose; a filled
  // resume must confirm in-world first, naming it.
  const loadSample = () => {
    if (!hasContent(data)) {
      setData(() => sampleResume);
      return;
    }
    openConfirm({
      kicker: "Load sample",
      title: "Replace your current content?",
      body: `Loading the sample overwrites "${active.name}". You can undo for a few seconds after.`,
      confirmLabel: "Load sample",
      onConfirm: () => {
        const resumeId = active.id;
        const prevData = data;
        destructiveSet(
          "Replaced",
          (s) => ({
            ...s,
            resumes: s.resumes.map((r) => (r.id === s.activeId ? { ...r, data: sampleResume, updatedAt: Date.now() } : r)),
          }),
          (s) => ({
            ...s,
            resumes: s.resumes.map((r) => (r.id === resumeId ? { ...r, data: prevData, updatedAt: Date.now() } : r)),
          })
        );
      },
    });
  };
  const reset = () => {
    openConfirm({
      kicker: "Reset data",
      title: "Reset all resume data?",
      body: `Every field in "${active.name}" returns to blank. You can undo for a few seconds after.`,
      confirmLabel: "Reset",
      onConfirm: () => {
        const resumeId = active.id;
        const prevData = data;
        destructiveSet(
          "Cleared", // names the action the confirm named it (was: "Deleted")
          (s) => ({
            ...s,
            resumes: s.resumes.map((r) => (r.id === s.activeId ? { ...r, data: emptyResume, updatedAt: Date.now() } : r)),
          }),
          (s) => ({
            ...s,
            resumes: s.resumes.map((r) => (r.id === resumeId ? { ...r, data: prevData, updatedAt: Date.now() } : r)),
          })
        );
      },
    });
  };

  // One popover at a time (F1): the triggers own mutual exclusion, so the
  // keyboard path — Enter on a second trigger, with no pointerdown to close
  // the first — can never stack two surfaces in the same top-right anchor.
  const openOnly = (which) => {
    setDeckOpen(which === "deck");
    setSwitcherOpen(which === "switcher");
    setAtsOpen(which === "ats");
  };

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

  const paperInfo = PAPER_SIZES[paper] || PAPER_SIZES.a4;

  return (
    <div
      className="h-screen flex flex-col overflow-hidden"
      data-editor-open={editorOpen ? "true" : "false"}
      style={{
        "--spot": accent,
        "--spot-text": legibleAccentText(accent, CARD_STOCK),
        "--bar-h": `${barH}px`,
      }}
    >
      {/* @page size follows the paper selection; the static A4 rule in
          index.css is the fallback if this never renders. */}
      <style>{`@media print { @page { size: ${paper === "letter" ? "letter" : "A4"}; margin: 0; } }`}</style>

      {/* The gap tightens one step at ≥640px (12px is an observed desk step)
          so the ATS note chip fits beside Download PDF without squeezing the
          switcher trigger below its content floor. */}
      {/* The bar's floor is 64px, not its ceiling: an expanded stamp state
          keeps its guidance and action buttons fully inside the ink ground
          (min-h-16 + py-2), while the collapsed Saved state still measures
          exactly 64px. Fixed overlays below track the live height through
          --bar-h (see the ResizeObserver above). */}
      <header ref={barRef} className="min-h-16 shrink-0 py-2 bg-[var(--ink)] flex items-center gap-2 sm:gap-3 px-3 sm:px-7 print:hidden">
        {/* The app's single level-1 heading (F21): the lockup was a div, so
            the only h1 on the page lived inside the résumé document. Same
            classes, same pixels — preflight already normalizes headings. The
            résumé's own name headings drop to aria-level 2 in templates.jsx,
            keeping their h1 tag and the print outline untouched. */}
        <h1 className="shrink-0 border border-[rgba(245,241,232,0.4)] px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[11px] sm:text-[13px] font-bold uppercase tracking-[0.2em] sm:tracking-[0.24em] text-[#f5f1e8] select-none">
          Resume Builder
        </h1>
        <div className="hidden md:block text-[11px] uppercase tracking-[0.14em] text-[var(--muted)] truncate">
          Identity print · {paperInfo.label}
        </div>
        <div className="flex-1" />
        <button
          type="button"
          ref={switcherTriggerRef}
          onClick={() => (switcherOpen ? setSwitcherOpen(false) : openOnly("switcher"))}
          aria-expanded={switcherOpen}
          aria-controls="resume-switcher"
          aria-label={`Switch resume. Current: ${active.name}`}
          title={`Switch resume (current: ${active.name})`}
          className="min-w-0 shrink inline-flex items-center gap-2 h-11 rounded-md border border-[rgba(245,241,232,0.25)] bg-[rgba(245,241,232,0.08)] px-3 text-sm font-medium text-[#f5f1e8] cursor-pointer transition duration-200 hover:bg-[rgba(245,241,232,0.14)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5f1e8]"
        >
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: "var(--spot)", boxShadow: "0 0 0 2px rgba(245,241,232,0.35)" }}
            aria-hidden="true"
          />
          {/* The resume name holds from 420px up (F11): below that the bar is
              at capacity, so the trigger falls back to dot + chevron and its
              aria-label and title still name the current resume. */}
          <span className="hidden min-[420px]:inline truncate max-w-[9rem] lg:max-w-[14rem]">{active.name}</span>
          <GlyphIcon path={GLYPHS.chevronDown} className="w-4 h-4 shrink-0" />
        </button>
        {/* Quiet status, not a control: a state dot plus tracked desk type on
            the chrome-label step. No box, no hover, no pointer — the world
            stamps its own state, it does not ask to be pressed. States: Saved,
            Saving…, Not saved with one guidance line when the storage write
            failed, or Changed in another tab with a Reload action when a
            second tab saved newer work this tab's write fence won't clobber
            (F2). A committed destruction temporarily replaces the
            stamp with an undo offer, and one afterprint pass replaces it with
            the post-print stamp ("Print dialog closed" + one guidance line
            — neutral copy, since afterprint fires on cancelled passes too).
            Each window expires back to the stamp. One polite live region
            carries all of it; the undo offer keeps priority while open. */}
        <div role="status" aria-live="polite" className="min-w-0 flex flex-col items-end gap-0.5 px-1">
          {undoOffer ? (
            <span className="flex flex-wrap items-center justify-end gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#f5f1e8]">
              <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[rgba(245,241,232,0.9)]" />
              {undoOffer}
              {/* The offer visibly drains across its 8s window (F17) — the
                  undo-drain animation in index.css fades it over exactly
                  UNDO_WINDOW_MS; reduced motion strips the animation and
                  leaves the offer static until it expires. */}
              <button
                type="button"
                onClick={undoLastDestruction}
                className="undo-drain inline-flex h-10 items-center -my-2 px-1.5 -mr-1.5 underline underline-offset-4 decoration-[rgba(245,241,232,0.4)] hover:decoration-[#f5f1e8] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5f1e8]"
              >
                Undo
              </button>
            </span>
          ) : printStamp ? (
            <>
              <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#f5f1e8]">
                <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[rgba(245,241,232,0.45)]" />
                Print dialog closed
              </span>
              {/* The highest-stakes sentences in the app are not wallpaper
                  (F11): at desktop widths the guidance reads 12px in a
                  strong desk tone (rgba(245,241,232,0.8) on ink ≈ 10:1) up
                  to 22rem. Below 1024px the bar is at capacity, so the
                  whisper keeps its old compact form rather than overflowing
                  the 64px bar with wrapped lines. */}
              <span className="max-w-[8.5rem] sm:max-w-[16rem] xl:max-w-[22rem] text-right text-[10px] leading-tight text-[var(--muted)] lg:text-xs lg:leading-snug lg:text-[rgba(245,241,232,0.8)]">
                Choose “Save as PDF” with headers and footers off — the text stays selectable.
              </span>
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#f5f1e8]">
                <span
                  aria-hidden="true"
                  className={`w-1.5 h-1.5 rounded-full transition duration-200 ${
                    saveStatus === "saving"
                      ? "bg-[rgba(245,241,232,0.9)]"
                      : saveStatus === "unsaved" || saveStatus === "conflict" || saveStatus === "corrupt"
                        ? "bg-[var(--danger)]"
                        : "bg-[rgba(245,241,232,0.45)]"
                  }`}
                />
                {saveStatus === "saving"
                  ? "Saving…"
                  : saveStatus === "unsaved" || saveStatus === "corrupt"
                    ? "Not saved"
                    : saveStatus === "conflict"
                      ? "Changed in another tab"
                      : "Saved"}
              </span>
              {saveStatus === "conflict"
                ? <span className="max-w-[8.5rem] sm:max-w-[16rem] xl:max-w-[22rem] text-right text-[10px] leading-tight text-[var(--muted)] lg:text-xs lg:leading-snug lg:text-[rgba(245,241,232,0.8)]">
                    Newer work was saved in another tab. Reload shows it — anything typed here and not saved is lost.{" "}
                    {/* Reload is honest about its cost (F3): the escape
                        before it hands this tab's in-memory work to the
                        user's own disk in the same backup format Restore
                        reads back, so the fenced tab is never the only
                        way out. */}
                    <button
                      type="button"
                      onClick={downloadBackup}
                      className="inline-flex h-10 items-center -my-2 px-2 -mr-2 underline underline-offset-2 decoration-[rgba(245,241,232,0.55)] hover:text-[#f5f1e8] hover:decoration-[#f5f1e8] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#f5f1e8]"
                    >
                      Download this tab's work
                    </button>{" · "}
                    <button
                      type="button"
                      onClick={() => window.location.reload()}
                      className="inline-flex h-10 items-center -my-2 px-2 -mr-2 underline underline-offset-2 decoration-[rgba(245,241,232,0.55)] hover:text-[#f5f1e8] hover:decoration-[#f5f1e8] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#f5f1e8]"
                    >
                      Reload
                    </button>
                  </span>
                : saveStatus === "unsaved"
                ? <span className="max-w-[8.5rem] sm:max-w-[16rem] xl:max-w-[22rem] text-right text-[10px] leading-tight text-[var(--muted)] lg:text-xs lg:leading-snug lg:text-[rgba(245,241,232,0.8)]">
                    Storage unavailable — your work is safe in this tab.{" "}
                    <button
                      type="button"
                      onClick={retrySave}
                      className="inline-flex h-10 items-center -my-2 px-2 -mr-2 underline underline-offset-2 decoration-[rgba(245,241,232,0.55)] hover:text-[#f5f1e8] hover:decoration-[#f5f1e8] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#f5f1e8]"
                    >
                      Retry
                    </button>
                  </span>
                : saveStatus === "corrupt"
                ? <span className="max-w-[8.5rem] sm:max-w-[16rem] xl:max-w-[22rem] text-right text-[10px] leading-tight text-[var(--muted)] lg:text-xs lg:leading-snug lg:text-[rgba(245,241,232,0.8)]">
                    Couldn't read your saved data — kept a copy of the damaged file.{" "}
                    {/* The quarantined payload is handed back as-is (F8),
                        same underlined text-action anatomy as Retry/Reload. */}
                    <button
                      type="button"
                      onClick={downloadCorruptCopy}
                      className="inline-flex h-10 items-center -my-2 px-2 -mr-2 underline underline-offset-2 decoration-[rgba(245,241,232,0.55)] hover:text-[#f5f1e8] hover:decoration-[#f5f1e8] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#f5f1e8]"
                    >
                      Download it
                    </button>
                  </span>
                : null}
            </>
          )}
        </div>
        {/* The ATS note chip sits beside the export button it explains, in the
            same ghost-on-ink spec as the switcher trigger. Below 640px the bar
            is at capacity (the lockup, stamp, and icon-only export leave ~12px
            of slack), so the chip yields there; the print-moment stamp still
            carries the selectable-text guidance on every width. */}
        <button
          type="button"
          ref={atsTriggerRef}
          onClick={() => (atsOpen ? setAtsOpen(false) : openOnly("ats"))}
          aria-expanded={atsOpen}
          aria-controls="ats-note"
          aria-label="What's ATS-safe about the export?"
          title="What's ATS-safe?"
          className="max-sm:hidden shrink-0 inline-flex items-center justify-center w-11 h-11 rounded-md border border-[rgba(245,241,232,0.25)] bg-[rgba(245,241,232,0.08)] text-[#f5f1e8] cursor-pointer transition duration-200 hover:bg-[rgba(245,241,232,0.14)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5f1e8]"
        >
          <GlyphIcon path={GLYPHS.questionMark} className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          aria-label="Download PDF"
          className="shrink-0 inline-flex items-center justify-center gap-2 h-11 rounded-md bg-[#f5f1e8] px-3 sm:px-4 text-[13px] font-bold tracking-[0.06em] text-[var(--ink)] cursor-pointer transition duration-200 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5f1e8]"
        >
          <PrinterIcon />
          <span className="hidden sm:inline text-sm font-medium">Download PDF</span>
        </button>
      </header>

      {/* Desk: a scrolling column. The template-deck trigger floats over it
          at the top-left (below) and fades while it scrolls; it is NOT
          docked into the column flow — see the Do-list. tabIndex
          makes the scroll region keyboard-reachable (axe:
          scrollable-region-focusable). */}
      <div className="flex flex-1 min-h-0 flex-col">
        <div
          ref={deskRef}
          className="desk-scroll flex-1 min-h-0 overflow-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--spot)]"
          tabIndex={0}
          aria-label="Page preview, scrollable"
        >
          <div className="desk-content min-h-full">
            <Preview
              data={data}
              accent={accent}
              templateId={templateId}
              scale={scale}
              margin={margin}
              paper={paper}
              marginGrid={marginGrid}
            />
          </div>
        </div>

      </div>

      {/* Templates: collapsed trigger top-left, live specimens in a popover.
          The trigger is the desk's only float and joins the auto-hide (F1)
          so the reading path under it stays clear; it stays visible while
          its own popover is open. */}
      <button
        type="button"
        ref={deckTriggerRef}
        onClick={() => (deckOpen ? setDeckOpen(false) : openOnly("deck"))}
        aria-expanded={deckOpen}
        aria-controls="template-deck"
        onFocus={chromeFocusOn}
        onBlur={chromeFocusOff}
        className={`fixed left-4 sm:left-7 top-[calc(var(--bar-h,64px)+16px)] z-30 ${chipClass} px-4 cursor-pointer transition-opacity duration-200 ${
          deckOpen ? "text-[var(--ink)] opacity-100" : chromeHidden ? "opacity-0 pointer-events-none" : "opacity-100"
        }`}
      >
        Templates · <span className="font-bold text-[var(--spot-text)]">{TEMPLATES.length}</span>
        <GlyphIcon
          path={GLYPHS.chevronDown}
          className={`w-3.5 h-3.5 transition-transform duration-200 ${deckOpen ? "rotate-180" : ""}`}
        />
      </button>
      {deckOpen && (
        <>
          <div
            id="template-deck"
            role="dialog"
            aria-label="Template picker"
            onKeyDown={(e) => {
              // Number keys 1–9/0 apply the nth specimen from anywhere in the
              // open deck, header included (F16). The roving stop follows the
              // selection, so Tab lands on the newly applied specimen.
              const tag = e.target.tagName;
              if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
              if (!/^[0-9]$/.test(e.key)) return;
              const idx = e.key === "0" ? 9 : Number(e.key) - 1;
              if (idx >= TEMPLATES.length) return;
              e.preventDefault();
              chooseTemplate(TEMPLATES[idx].id);
            }}
            className={`${popoverShell} overflow-y-auto fixed left-4 sm:left-7 top-[calc(var(--bar-h,64px)+64px)] z-50 w-[316px] max-w-[calc(100vw-2rem)] max-h-[calc(100vh-var(--bar-h,64px)-152px)] pb-4`}
          >
            <div className={popoverHeader}>
              <span className={popoverLabel}>Templates</span>
              <button
                type="button"
                ref={deckCloseRef}
                aria-label="Close template picker"
                onClick={() => setDeckOpen(false)}
                className={popoverClose}
              >
                <GlyphIcon path={GLYPHS.x} />
              </button>
            </div>
            {/* The deck's accelerators get one quiet discoverability line (F11). */}
            <p className="px-4 pb-2 text-[10px] leading-snug text-[var(--ink-soft)]">
              Click a specimen to apply it · number keys 1–9 (0 for the tenth) work anywhere in here
            </p>
            <div className="px-4">
              <TemplateDeck
                data={data}
                accent={accent}
                templateId={templateId}
                scale={scale}
                margin={margin}
                paper={paper}
                accentSwatches={ACCENT_SWATCHES}
                onSelect={chooseTemplate}
                onAccent={(c) => setSetting("accent", c)}
              />
            </div>
          </div>
        </>
      )}

      {/* Editor panel: floating card on ≥1152px; below that a bottom sheet at
          ~60% of the viewport so the page stays visible and scrollable above
          it (F12). Card stock, hairline, and the panel shadow carry over; the
          top corners round and a grab bar marks the sheet edge, with the
          editor's own header row (and its collapse chip) as the close affordance. */}
      <section
        aria-label="Editor panel"
        data-closed={editorOpen ? "false" : "true"}
        className="editor-panel fixed z-40 flex flex-col bg-[var(--card)] border border-[var(--hairline)] border-b-0 shadow-[var(--shadow-panel)] inset-x-0 bottom-0 h-[60vh] rounded-t-[10px] editor:inset-x-auto editor:right-6 editor:top-[calc(var(--bar-h,64px)+24px)] editor:bottom-6 editor:h-auto editor:w-[356px] editor:rounded-[10px] editor:border-b overflow-hidden print:hidden"
      >
        <div aria-hidden="true" className="editor:hidden shrink-0 flex justify-center pt-2">
          <span className="h-1 w-10 rounded-full bg-[var(--hairline)]" />
        </div>
        <Editor
          resume={data}
          setField={setField}
          updateList={updateList}
          addToList={addToList}
          removeFromList={removeFromList}
          moveInList={moveInList}
          paper={paper}
          onPaper={(v) => setSetting("paper", v)}
          margin={margin}
          onMargin={(v) => setSetting("margin", v)}
          marginGrid={marginGrid}
          onToggleMarginGrid={() => setMarginGrid((g) => !g)}
          scale={scale}
          onScale={(v) => setSetting("scale", v)}
          onLoadSample={loadSample}
          onReset={reset}
          onBackup={downloadBackup}
          onRestoreFile={restoreBackup}
          onToggle={() => {
            collapseByUserRef.current = true;
            setEditorOpen(false);
          }}
        />
      </section>

      {/* Reopen affordances while the editor is collapsed; collapse hands
          focus to the chip that replaces the panel. */}
      {!editorOpen && (
        <>
          <button
            type="button"
            ref={editorReopenRef}
            onClick={() => setEditorOpen(true)}
            className={`max-editor:hidden fixed right-6 top-[calc(var(--bar-h,64px)+24px)] z-30 ${chipClass} px-4 cursor-pointer`}
          >
            Editor
            <GlyphIcon path={GLYPHS.chevronLeft} className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            ref={editorReopenMobileRef}
            onClick={() => setEditorOpen(true)}
            aria-expanded={false}
            className={`editor:hidden fixed top-[calc(var(--bar-h,64px)+16px)] right-4 sm:right-7 z-30 ${chipClass} px-4 cursor-pointer`}
          >
            Editor
            <GlyphIcon path={GLYPHS.chevronDown} className="w-3.5 h-3.5 -rotate-90" />
          </button>
        </>
      )}

      {/* In-world confirm for the destructive paths: the popover shell spec
          with a danger action. Non-modal like every surface here — no
          backdrop; Escape and click-away cancel; focus enters on the safe
          action and returns to the trigger on close. */}
      {confirmState && (
        <div
          id="destructive-confirm"
          ref={confirmRef}
          role="alertdialog"
          aria-modal="false"
          aria-labelledby="destructive-confirm-title"
          aria-describedby="destructive-confirm-body"
          className={`${popoverShell} fixed left-1/2 top-1/2 z-[60] w-[min(380px,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2`}
        >
          <div className={popoverHeader}>
            <span className={popoverLabel}>{confirmState.kicker}</span>
            <button type="button" aria-label="Close confirm" onClick={cancelConfirm} className={popoverClose}>
              <GlyphIcon path={GLYPHS.x} />
            </button>
          </div>
          <div className="px-4 pb-4">
            <p id="destructive-confirm-title" className="text-sm font-semibold text-[var(--ink)]">
              {confirmState.title}
            </p>
            <p id="destructive-confirm-body" className="mt-1 text-sm leading-relaxed text-[var(--ink-soft)]">
              {confirmState.body}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                ref={confirmCancelRef}
                onClick={cancelConfirm}
                className="h-9 rounded-md px-3 text-sm font-medium text-[var(--ink-soft)] hover:bg-[var(--desk)] hover:text-[var(--ink)] cursor-pointer transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--spot)]"
              >
                {confirmState.cancelLabel || "Cancel"}
              </button>
              {/* The danger action belongs to a real confirmation only; an
                  informational confirm (a backup file that couldn't be read)
                  dismisses on the safe button alone. */}
              {confirmState.confirmLabel ? (
                <button
                  type="button"
                  onClick={runConfirm}
                  className="h-9 rounded-md bg-[var(--danger)] px-3 text-sm font-medium text-white hover:bg-[#b91c1c] cursor-pointer transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--spot)]"
                >
                  {confirmState.confirmLabel}
                </button>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* The ATS note: the world's popover shell beside the export button.
          Plain sentences about what the PDF is and how to export it; the
          mechanism notes (stacks, bands, caps) stay in DESIGN.md. */}
      {atsOpen && (
        <div
          id="ats-note"
          role="dialog"
          aria-label="What's ATS-safe?"
          className={`${popoverShell} fixed right-3 top-[calc(var(--bar-h,64px)+8px)] z-50 w-[min(320px,calc(100vw-1.5rem))]`}
        >
          <div className={popoverHeader}>
            <span className={popoverLabel}>ATS-safe export</span>
            <button type="button" ref={atsCloseRef} aria-label="Close ATS note" onClick={() => setAtsOpen(false)} className={popoverClose}>
              <GlyphIcon path={GLYPHS.x} />
            </button>
          </div>
          <div className="px-4 pb-4 space-y-2 text-sm leading-relaxed text-[var(--ink-soft)]">
            <p>The PDF is real, selectable text — applicant tracking systems can read and search it.</p>
            <p>In the print dialog, choose Save as PDF and leave headers and footers off.</p>
            <p>Templates use system-safe font stacks, so nothing needs to be downloaded or embedded.</p>
            <p>One accent color, no images, tables, or text boxes: the sheet stays parseable.</p>
            <p>Dates are yours to write — 01/2023, Jan 2023, or “Present”. The sheet prints what you type.</p>
          </div>
        </div>
      )}

      {switcherOpen && (
        <>
          <SwitcherMenu
            resumes={store.resumes}
            activeId={store.activeId}
            onSwitch={switchTo}
            onRename={renameResume}
            onDuplicate={duplicate}
            onDelete={deleteResume}
            onNew={newResume}
            onClose={() => setSwitcherOpen(false)}
            startRenamingId={renamingOnCreate}
            onRenamingStart={() => setRenamingOnCreate(null)}
          />
        </>
      )}
    </div>
  );
}
