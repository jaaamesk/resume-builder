import { useEffect, useRef, useState } from "react";
import { parseStorePayload, saveStore, STORAGE_KEY } from "../data.js";
import { downloadBlob } from "../chrome.jsx";

// One persistence path behind every stamp transition. The Date.now() write
// fence keeps two open tabs from clobbering each other (F2): a write
// proceeds only while the persisted payload is no newer than this tab's
// own last write, so a tab that fell behind — a foreign save it has not
// adopted — stamps "Changed in another tab" instead of overwriting the
// fresher store. The first "Saved" is earned by a demonstrated write (F4):
// the load-time probe (module level, in App) already wrote the store as
// loaded, and `writableAtLoad` seeds the initial stamp from it.
// The server-owned file store (data/resumes.json, served at /api/resumes).
// Static hosting has no such endpoint, so every call here degrades to a
// no-op and localStorage stays the only copy — the file layer is purely
// additive. parseStorePayload coerces whatever comes back, same as storage.
const fetchServerStore = async () => {
  try {
    const r = await fetch("/api/resumes", { cache: "no-store" });
    if (!r.ok) return null;
    return parseStorePayload(await r.text());
  } catch {
    return null;
  }
};

export function usePersistence(store, setStore, { initial, corruptArchive, writableAtLoad, probeSavedAt }) {
  const [saveStatus, setSaveStatus] = useState(() =>
    corruptArchive ? "corrupt" : writableAtLoad ? "saved" : "unsaved"
  );
  // Persistence bookkeeping for the write fence and cross-tab
  // reconciliation (F2): the store content this tab last persisted or
  // adopted, its live mirror for the storage-event listener, and the
  // Date.now() timestamp of this tab's last successful write (null until
  // one lands). savedStoreRef starts as the exact `initial` object, so
  // the autosave guard below recognizes the never-edited session.
  const savedStoreRef = useRef(initial);
  const storeRef = useRef(store);
  storeRef.current = store;
  const lastWriteAt = useRef(writableAtLoad ? probeSavedAt : null);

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
      // Mirror to the file store so agents editing via MCP see the same
      // bytes. Fire-and-forget: localStorage already landed, and a missing
      // server (static hosting) must never block the save stamp.
      fetch("/api/resumes", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...target, savedAt }),
      }).catch(() => {});
    } else {
      setSaveStatus("unsaved");
    }
    return ok;
  };

  // Adopt a fresher server-side store (written by an agent via MCP, or by
  // another tab through the API) — only when this tab has no unsaved local
  // edits, mirroring the storage-event rule above.
  const adoptServerStore = (foreign) => {
    const foreignAt = foreign && foreign.savedAt;
    if (!foreign || foreignAt === null) return;
    if (lastWriteAt.current !== null && foreignAt <= lastWriteAt.current) return;
    if (storeRef.current !== savedStoreRef.current) {
      setSaveStatus("conflict");
      return;
    }
    setStore(foreign.store);
    savedStoreRef.current = foreign.store;
    lastWriteAt.current = foreignAt;
  };

  // Pull the file store once at mount and again whenever the tab regains
  // focus, so agent edits land without a manual reload.
  useEffect(() => {
    fetchServerStore().then(adoptServerStore);
    const onFocus = () => fetchServerStore().then(adoptServerStore);
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
    // adoptServerStore reads only refs, so this runs once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  // The Not-saved stamp is not a dead end (F4): Retry re-runs the write
  // immediately; the guidance line says where the work still lives meanwhile.
  const retrySave = () => commitSave(store);

  // F8: hand the quarantined raw payload back to the user's disk, blob-down
  // downloaded unchanged with a .json suffix so it opens as text. No network.
  const downloadCorruptCopy = () => {
    if (corruptArchive) downloadBlob(corruptArchive.raw, "resume-builder-damaged-data.json");
  };

  // The honest escape hatch from the persistence trade (F3): the whole store
  // as one plain-JSON file. The disclosure in the editor names whole-store
  // loss (clearing site data takes every resume), so the backup covers every
  // document and its look settings, not just the one on screen. The blob
  // never leaves the machine — no request is made; it is the same bytes
  // localStorage already holds, handed to the user's own disk.
  const downloadBackup = () =>
    downloadBlob(JSON.stringify(store, null, 2), `resume-builder-backup-${new Date().toISOString().slice(0, 10)}.json`);

  return { saveStatus, commitSave, retrySave, downloadBackup, downloadCorruptCopy, storeRef };
}
