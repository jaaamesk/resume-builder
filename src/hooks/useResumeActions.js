import {
  copyResume,
  createResume,
  DEFAULT_SECTION_ORDER,
  defaultMarginFor,
  emptyResume,
  hasContent,
  sampleResume,
} from "../data.js";

// Confirm titles name the row the way the editor labels it.
const ROW_WHAT = {
  skills: (i) => `skill ${i + 1}`,
  experience: (i) => `position ${i + 1}`,
  education: (i) => `education entry ${i + 1}`,
};

const insertAt = (arr, i, val) => [...arr.slice(0, i), val, ...arr.slice(i)];

// Map one resume in a store, stamping updatedAt. The id is captured by the
// caller (not read from s.activeId at apply time), so a confirm opened on
// one resume can never act on another the user switched to meanwhile.
const mapResume = (store, id, fn) => ({
  ...store,
  resumes: store.resumes.map((r) => (r.id === id ? { ...r, ...fn(r), updatedAt: Date.now() } : r)),
});

// All resume-data actions. Returns fresh closures each render (as before
// the extraction): they read the current `active` snapshot, so the caller
// must re-render — which it does on every store change.
export function useResumeActions(store, setStore, { openConfirm, destructiveSet, setSwitcherOpen, setRenamingOnCreate }) {
  const active = store.resumes.find((r) => r.id === store.activeId) || store.resumes[0];
  const { data } = active;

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
    const apply = (s) =>
      mapResume(s, resumeId, (r) => ({ data: { ...r.data, [listKey]: r.data[listKey].filter((_, j) => j !== i) } }));
    // A row that holds content asks first; an empty row just goes.
    const item = active.data[listKey][i];
    if (item && hasContent(item)) {
      openConfirm({
        kicker: "Remove entry",
        title: `Remove this ${ROW_WHAT[listKey](i)}?`,
        body: "You can undo for a few seconds after.",
        confirmLabel: "Remove",
        onConfirm: () =>
          destructiveSet("Removed", apply, (s) =>
            mapResume(s, resumeId, (r) => ({
              data: { ...r.data, [listKey]: insertAt(r.data[listKey], Math.min(i, r.data[listKey].length), item) },
            }))
          ),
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
    destructiveSet(
      "Moved",
      (s) => mapResume(s, resumeId, (r) => ({ data: swap(r.data) })),
      (s) => mapResume(s, resumeId, (r) => ({ data: swap(r.data) }))
    );
  };
  // Drag-drop reorder: move the item at `from` to immediately before (or
  // after) the item at `target`. Like moveInList, a move reorders real
  // content, so it goes through the destructive-set path ("Moved — Undo").
  const reorderList = (listKey, from, target, before) => {
    const prev = active.data[listKey];
    if (from === target || from < 0 || target < 0 || from >= prev.length || target >= prev.length) return;
    const copy = [...prev];
    const [item] = copy.splice(from, 1);
    // After removal the target element sits one slot earlier when the
    // dragged item came from above it.
    const at = target - (from < target ? 1 : 0);
    copy.splice(before ? at : at + 1, 0, item);
    const resumeId = active.id;
    destructiveSet(
      "Moved",
      (s) => mapResume(s, resumeId, (r) => ({ data: { ...r.data, [listKey]: copy } })),
      (s) => mapResume(s, resumeId, (r) => ({ data: { ...r.data, [listKey]: prev } }))
    );
  };
  const setSetting = (k, v) => updateActive((r) => ({ [k]: v }));

  // Drag-to-reorder on the preview: move `draggedId` so it lands immediately
  // before (or after) `targetId` in the full order list. Zones in column
  // templates filter the order themselves, so a single flat list is enough.
  const reorderSections = (draggedId, targetId, before) => {
    if (draggedId === targetId) return;
    const order = active.sectionOrder || DEFAULT_SECTION_ORDER;
    const rest = order.filter((id) => id !== draggedId);
    const at = rest.indexOf(targetId);
    if (at < 0) return;
    const pos = before ? at : at + 1;
    setSetting("sectionOrder", [...rest.slice(0, pos), draggedId, ...rest.slice(pos)]);
  };

  // Section order is a layout preference, not content: immediate, no
  // confirm or undo (like template and margin changes).
  const moveSection = (id, dir) => {
    const order = active.sectionOrder || DEFAULT_SECTION_ORDER;
    const i = order.indexOf(id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= order.length) return;
    const next = [...order];
    [next[i], next[j]] = [next[j], next[i]];
    setSetting("sectionOrder", next);
  };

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
  // Capture the target at confirm-open time: the apply must hit the resume
  // named in the confirm, even if the user switches resumes meanwhile.
  const replaceData = (nextData, label) => {
    const resumeId = active.id;
    const prevData = data;
    destructiveSet(
      label,
      (s) => mapResume(s, resumeId, () => ({ data: nextData })),
      (s) => mapResume(s, resumeId, () => ({ data: prevData }))
    );
  };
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
      onConfirm: () => replaceData(sampleResume, "Replaced"),
    });
  };
  const reset = () => {
    openConfirm({
      kicker: "Reset data",
      title: "Reset all resume data?",
      body: `Every field in "${active.name}" returns to blank. You can undo for a few seconds after.`,
      confirmLabel: "Reset",
      onConfirm: () => replaceData(emptyResume, "Cleared"), // names the action the confirm named it (was: "Deleted")
    });
  };

  return {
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
  };
}
