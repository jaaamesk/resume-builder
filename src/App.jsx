import { useEffect, useState } from "react";
import {
  getCorruptArchive,
  hashOverrides,
  legibleAccentText,
  loadStore,
  parseStorePayload,
  saveStore,
} from "./data.js";
import {
  ACCENT_SWATCHES,
  CARD_STOCK,
  GLYPHS,
  GlyphIcon,
  PrinterIcon,
  chipClass,
  popoverClose,
  popoverHeader,
  popoverLabel,
  popoverShell,
  statusGuidance,
} from "./chrome.jsx";
import Editor from "./Editor.jsx";
import Preview, { PAPER_SIZES, TemplateDeck, TEMPLATES } from "./Preview.jsx";
import SwitcherMenu from "./SwitcherMenu.jsx";
import { useConfirm } from "./hooks/useConfirm.js";
import { useDeskChrome } from "./hooks/useDeskChrome.js";
import { useBarHeight } from "./hooks/useBarHeight.js";
import { useEditorPanel } from "./hooks/useEditorPanel.js";
import { usePersistence } from "./hooks/usePersistence.js";
import { usePopovers } from "./hooks/usePopovers.js";
import { usePrintStamp } from "./hooks/usePrintStamp.js";
import { useResumeActions } from "./hooks/useResumeActions.js";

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

export default function App() {
  const [store, setStore] = useState(initial);
  const active = store.resumes.find((r) => r.id === store.activeId) || store.resumes[0];
  const { data, templateId, accent, scale, margin, paper, sectionOrder } = active;

  // A freshly created resume opens its rename input inline (F15).
  const [renamingOnCreate, setRenamingOnCreate] = useState(null);
  const [marginGrid, setMarginGrid] = useState(false);
  // Mobile preview size: fit-to-width by default, full-size (pan sideways)
  // on opt-in. Only consulted below 640px, where the desk would otherwise
  // floor the fit at 1.
  const [fitToScreen, setFitToScreen] = useState(true);
  // Mobile editor sheet height, in vh. The grab bar drags it between
  // SHEET_MIN and SHEET_MAX; --sheet-h carries it to the panel and to the
  // desk's bottom reservation below the 1152px breakpoint.
  const [sheetH, setSheetH] = useState(60);

  const {
    confirmState,
    undoOffer,
    openConfirm,
    cancelConfirm,
    runConfirm,
    destructiveSet,
    undoLastDestruction,
    confirmRef,
    confirmCancelRef,
  } = useConfirm(setStore);

  const {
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
  } = usePopovers(confirmRef);

  const {
    setField,
    updateList,
    addToList,
    removeFromList,
    moveInList,
    reorderList,
    moveSection,
    reorderSections,
    setSetting,
    chooseTemplate,
    switchTo,
    renameResume,
    deleteResume,
    newResume,
    duplicate,
    loadSample,
    reset,
  } = useResumeActions(store, setStore, {
    openConfirm,
    destructiveSet,
    setSwitcherOpen,
    setRenamingOnCreate,
  });

  const { saveStatus, retrySave, downloadBackup, downloadCorruptCopy, storeRef } = usePersistence(
    store,
    setStore,
    { initial, corruptArchive, writableAtLoad, probeSavedAt }
  );

  const { editorOpen, setEditorOpen, editorReopenRef, editorReopenMobileRef, requestCollapse } =
    useEditorPanel();
  const { chromeHidden, chromeFocusOn, chromeFocusOff, deskRef } = useDeskChrome({
    deckOpen,
    deckTriggerRef,
  });
  const { barRef, barH } = useBarHeight();
  const { printStamp } = usePrintStamp();

  // URL hash mirrors the active resume's view settings — template, text
  // size, accent, and paper — so a shared link restores the whole view (F20).
  useEffect(() => {
    history.replaceState(null, "", `#tpl=${templateId}&scale=${scale}&accent=${encodeURIComponent(accent)}&paper=${paper}`);
  }, [templateId, scale, accent, paper]);

  // Escape closes the popovers; the confirm swallows it first as the
  // innermost surface.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (confirmState) {
        cancelConfirm();
        return;
      }
      setSwitcherOpen(false);
      setDeckOpen(false);
      setAtsOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirmState]);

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

  const paperInfo = PAPER_SIZES[paper] || PAPER_SIZES.a4;

  const SHEET_MIN = 30;
  const SHEET_MAX = 85;
  const clampSheetH = (h) => Math.max(SHEET_MIN, Math.min(SHEET_MAX, h));
  const onSheetDragStart = (e) => {
    const startY = e.clientY;
    const startH = sheetH;
    const onMove = (ev) => setSheetH(clampSheetH(startH + ((startY - ev.clientY) / window.innerHeight) * 100));
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };
  const onSheetKey = (e) => {
    const step = e.shiftKey ? 10 : 5;
    const next = {
      ArrowUp: sheetH + step,
      ArrowDown: sheetH - step,
      PageUp: sheetH + 10,
      PageDown: sheetH - 10,
      Home: SHEET_MIN,
      End: SHEET_MAX,
    }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    setSheetH(clampSheetH(next));
  };

  return (
    <div
      className="h-screen flex flex-col overflow-hidden"
      data-editor-open={editorOpen ? "true" : "false"}
      style={{
        "--spot": accent,
        "--spot-text": legibleAccentText(accent, CARD_STOCK),
        "--bar-h": `${barH}px`,
        "--sheet-h": `${sheetH}vh`,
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
              <span className={statusGuidance}>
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
                ? <span className={statusGuidance}>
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
                ? <span className={statusGuidance}>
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
                ? <span className={statusGuidance}>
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
              order={sectionOrder}
              onReorderSections={reorderSections}
              fitToScreen={fitToScreen}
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
        className={`fixed left-4 max-[359px]:left-2 sm:left-7 top-[calc(var(--bar-h,64px)+16px)] z-30 ${chipClass} px-4 max-sm:h-9 max-sm:px-2.5 max-sm:text-[10px] cursor-pointer transition-opacity duration-200 ${
          deckOpen ? "text-[var(--ink)] opacity-100" : chromeHidden ? "opacity-0 pointer-events-none" : "opacity-100"
        }`}
      >
        Templates<span className="hidden sm:inline"> · <span className="font-bold text-[var(--spot-text)]">{TEMPLATES.length}</span></span>
        <GlyphIcon
          path={GLYPHS.chevronDown}
          className={`max-[359px]:hidden w-3.5 h-3.5 transition-transform duration-200 ${deckOpen ? "rotate-180" : ""}`}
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
                order={sectionOrder}
                accentSwatches={ACCENT_SWATCHES}
                onSelect={chooseTemplate}
                onAccent={(c) => setSetting("accent", c)}
              />
            </div>
          </div>
        </>
      )}

      {/* Mobile preview size, centered in the top float row between the
          Templates chip (left) and the Editor chip (right), all three 36px
          tall below 640px. It stays visible instead of joining the scroll
          auto-hide — it is a persistent mode, not a popover trigger. The
          open deck popover (z-50) starts below this row, so nothing
          overlaps. sm:hidden: at ≥640px the desk already fits the page to
          width. */}
      <div
        role="group"
        aria-label="Preview size"
        className="sm:hidden fixed left-1/2 -translate-x-1/2 top-[calc(var(--bar-h,64px)+16px)] z-30 inline-flex items-center gap-1 h-9 rounded-md border border-[var(--hairline)] bg-[var(--card)] p-1 shadow-[var(--shadow-chip)] print:hidden"
      >
        {[
          { label: "Fit", active: fitToScreen, onClick: () => setFitToScreen(true) },
          { label: "100%", active: !fitToScreen, onClick: () => setFitToScreen(false) },
        ].map((seg) => (
          <button
            key={seg.label}
            type="button"
            aria-pressed={seg.active}
            onClick={seg.onClick}
            className={`h-7 rounded px-2 text-[10px] font-semibold uppercase tracking-[0.18em] cursor-pointer transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--spot)] ${
              seg.active ? "bg-[var(--ink)] text-[var(--card)]" : "text-[var(--ink-soft)] hover:text-[var(--ink)]"
            }`}
          >
            {seg.label}
          </button>
        ))}
      </div>

      {/* Editor panel: floating card on ≥1152px; below that a bottom sheet at
          --sheet-h (60vh by default, dragged via the grab bar) so the page
          stays visible and scrollable above it (F12). Card stock, hairline,
          and the panel shadow carry over; the top corners round and the
          grab bar marks the sheet edge, with the editor's own header row
          (and its collapse chip) as the close affordance. */}
      <section
        aria-label="Editor panel"
        data-closed={editorOpen ? "false" : "true"}
        className="editor-panel fixed z-40 flex flex-col bg-[var(--card)] border border-[var(--hairline)] border-b-0 shadow-[var(--shadow-panel)] inset-x-0 bottom-0 h-[var(--sheet-h,60vh)] rounded-t-[10px] editor:inset-x-auto editor:right-6 editor:top-[calc(var(--bar-h,64px)+24px)] editor:bottom-6 editor:h-auto editor:w-[356px] editor:rounded-[10px] editor:border-b overflow-hidden print:hidden"
      >
        {/* Grab bar: drag (or arrow keys) to resize the sheet. A slider so
            the height is operable without a pointer; touch-none keeps a
            touch drag from scrolling the desk underneath. */}
        <div
          role="slider"
          tabIndex={0}
          aria-label="Editor height"
          aria-valuemin={SHEET_MIN}
          aria-valuemax={SHEET_MAX}
          aria-valuenow={Math.round(sheetH)}
          aria-valuetext={`${Math.round(sheetH)}% of the screen height`}
          onPointerDown={onSheetDragStart}
          onKeyDown={onSheetKey}
          className="editor:hidden shrink-0 flex justify-center py-2.5 cursor-ns-resize touch-none select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--spot)]"
        >
          <span aria-hidden="true" className="h-1 w-10 rounded-full bg-[var(--hairline)]" />
        </div>
        <Editor
          resume={data}
          setField={setField}
          updateList={updateList}
          addToList={addToList}
          removeFromList={removeFromList}
          moveInList={moveInList}
          reorderList={reorderList}
          sectionOrder={sectionOrder}
          onMoveSection={moveSection}
          onReorderSections={reorderSections}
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
          onToggle={requestCollapse}
        />
      </section>

      {/* Desktop reopen chip while the editor is collapsed; collapse hands
          focus to the chip that replaces the panel. */}
      {!editorOpen && (
        <button
          type="button"
          ref={editorReopenRef}
          onClick={() => setEditorOpen(true)}
          className={`max-editor:hidden fixed right-6 top-[calc(var(--bar-h,64px)+24px)] z-30 ${chipClass} px-4 cursor-pointer`}
        >
          Editor
          <GlyphIcon path={GLYPHS.chevronLeft} className="w-3.5 h-3.5" />
        </button>
      )}

      {/* Mobile Editor toggle: always visible below the editor breakpoint
          and the sheet's only open/close control (the sheet header carries
          no chevron on mobile). Chevron up while closed — tap to raise the
          sheet; chevron down while open — tap to drop it. */}
      <button
        type="button"
        ref={editorReopenMobileRef}
        onClick={() => setEditorOpen(!editorOpen)}
        aria-expanded={editorOpen}
        className={`editor:hidden fixed top-[calc(var(--bar-h,64px)+16px)] right-4 max-[359px]:right-2 sm:right-7 z-30 ${chipClass} px-4 max-sm:h-9 max-sm:px-2.5 max-sm:text-[10px] cursor-pointer`}
      >
        Editor
        <GlyphIcon path={editorOpen ? GLYPHS.chevronDown : GLYPHS.chevronUp} className="w-3.5 h-3.5" />
      </button>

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
