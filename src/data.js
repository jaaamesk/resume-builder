export const STORAGE_KEY = "resume-builder:v2";
const LEGACY_KEY = "resume-builder:v1";

const DEFAULT_ACCENT = "#1e3a5f";
const PAPERS = ["a4", "letter"];
const MARGIN_CHOICES = [48, 72, 96];

// Per-template default margins: the narrow-band designs (Dark Sidebar, Tech /
// Dev, 50/50 Split) start tight at 0.5", everything else at 0.75". A resume
// adopts a new template's default only while its margin still equals the
// previous template's default (App's chooseTemplate); saved and migrated
// resumes keep whatever was stored.
const DEFAULT_MARGINS = { dark: 48, tech: 48, split: 48 };
export const defaultMarginFor = (templateId) =>
  Object.prototype.hasOwnProperty.call(DEFAULT_MARGINS, templateId) ? DEFAULT_MARGINS[templateId] : 72;

// WCAG contrast helpers, shared by the chrome and page text-color rules so
// the darkening math lives in one place. Luminance uses the sRGB linearization
// from the WCAG definition; contrast is the standard (L1+0.05)/(L2+0.05).
const srgbLinear = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const hexChannels = (hex) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || "");
  return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : null;
};
const relLuminance = (channels) =>
  0.2126 * srgbLinear(channels[0] / 255) + 0.7152 * srgbLinear(channels[1] / 255) + 0.0722 * srgbLinear(channels[2] / 255);
const contrastFromChannels = (a, b) => {
  const [hi, lo] = [relLuminance(a), relLuminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
// Readable variant of an accent for TEXT on a light ground: the accent as-is
// when it already clears 4.5:1 on the ground, otherwise mixed toward ink in
// 5% steps until it does. Grounds here are near-white and ink near-black, so
// contrast rises monotonically as the mix darkens and the first hit wins.
// Returns the accent string when it passes, else rgb(r, g, b).
const INK_FOR_MIX = [25, 23, 19]; // #191713
export const legibleAccentText = (accent, groundHex) => {
  const accentChannels = hexChannels(accent);
  const ground = hexChannels(groundHex);
  if (!accentChannels || !ground) return accent;
  if (contrastFromChannels(accentChannels, ground) >= 4.5) return accent;
  for (let step = 1; step <= 20; step++) {
    const t = step * 0.05;
    const rgb = accentChannels.map((c, i) => Math.round(c + (INK_FOR_MIX[i] - c) * t));
    if (contrastFromChannels(rgb, ground) >= 4.5) return `rgb(${rgb.join(", ")})`;
  }
  return `rgb(${INK_FOR_MIX.join(", ")})`;
};

export const sampleResume = {
  name: "Alex Mitchell",
  title: "Lead Software Engineer",
  email: "alex.mitchell@example.com",
  phone: "+1 (555) 123-4567",
  location: "San Francisco, CA, US",
  website: "alexmitchell.dev",
  summary:
    "Visionary software engineer with over 13 years of experience architecting highly scalable, local-first web applications. Deeply passionate about open-source ecosystems, data privacy, and redefining how users interact with browser-based tools. Proven track record of leading cross-functional teams to deliver enterprise-grade products from conception to millions of active users.",
  skills: [
    { label: "Frontend Architecture", items: "React, Next.js, TypeScript, Tailwind CSS, Redux, Zustand" },
    { label: "Backend & Systems", items: "Node.js, PostgreSQL, Redis, Docker, GraphQL, REST APIs" },
    { label: "Leadership", items: "Agile/Scrum, Product Strategy, Mentoring, Open Source" },
  ],
  experience: [
    {
      title: "Lead Engineer",
      company: "Acme Corp",
      start: "01/2023",
      end: "Present",
      bullets: [
        "Architected and launched a suite of 40+ local-first, privacy-focused productivity tools.",
        "Scaled application infrastructure to smoothly handle 100k+ Monthly Active Users.",
        "Designed the proprietary client-side PDF rendering engine using WebAssembly.",
        "Established company culture, managed product roadmap, and led community growth initiatives.",
      ],
    },
    {
      title: "Senior Staff Frontend Engineer",
      company: "TechNova Solutions",
      start: "03/2018",
      end: "12/2022",
      bullets: [
        "Spearheaded the migration of a legacy monolithic application to a modern React micro-frontend architecture.",
        "Improved Core Web Vitals (LCP and CLS) by 45%, directly contributing to a 15% increase in user retention.",
        "Mentored a team of 8 junior and mid-level engineers, establishing robust code-review guidelines.",
        "Authored the internal UI component library used across 12 different enterprise products.",
      ],
    },
    {
      title: "Senior Full Stack Developer",
      company: "Innovate Digital",
      start: "06/2013",
      end: "02/2018",
      bullets: [
        "Developed robust RESTful APIs using Node.js and PostgreSQL handling 5M+ daily requests.",
        "Implemented real-time collaboration features using WebSockets and Redis.",
        "Reduced server hosting costs by 30% through Docker containerization and AWS ECS optimization.",
      ],
    },
    {
      title: "Web Developer",
      company: "Global Web Agency",
      start: "05/2010",
      end: "05/2013",
      bullets: [
        "Built custom e-commerce and CMS platforms for Fortune 500 clients.",
        "Led the transition from jQuery to early SPA frameworks (AngularJS).",
        "Optimized database queries for massive inventory systems.",
      ],
    },
  ],
  education: [
    {
      school: "National Technical University",
      degree: "Master of Science",
      field: "Computer Science",
      start: "09/2008",
      end: "05/2010",
      detail: "Graduated with Honors",
    },
    {
      school: "State Engineering College",
      degree: "Bachelor of Science",
      field: "Software Engineering",
      start: "09/2004",
      end: "05/2008",
      detail: "3.9 GPA",
    },
  ],
};

export const emptyResume = {
  name: "",
  title: "",
  email: "",
  phone: "",
  location: "",
  website: "",
  summary: "",
  skills: [],
  experience: [],
  education: [],
};

export function hashOverrides() {
  const out = {};
  try {
    const h = new URLSearchParams(window.location.hash.slice(1));
    const tpl = h.get("tpl");
    if (tpl) out.templateId = tpl;
    const sc = parseInt(h.get("scale"), 10);
    if (Number.isFinite(sc) && sc >= 85 && sc <= 110) out.scale = sc;
    // Accent and paper complete the shareable view (#tpl=…&scale=…&accent=…&paper=…).
    // The accent is accepted only in the #rrggbb form the picker writes; old
    // links without the new params keep parsing exactly as before.
    const ac = h.get("accent");
    if (ac && /^#[0-9a-f]{6}$/i.test(ac)) out.accent = ac;
    const pp = h.get("paper");
    if (PAPERS.includes(pp)) out.paper = pp;
  } catch {
    // Bad hash: ignore.
  }
  return out;
}

// Storage is user-editable; coerce any shape back to well-formed resume data
// so a corrupted value can't crash the editor.
function normalizeResume(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  const str = (v) => (typeof v === "string" ? v : "");
  const arr = (v) => (Array.isArray(v) ? v : []);
  return {
    name: str(r.name),
    title: str(r.title),
    email: str(r.email),
    phone: str(r.phone),
    location: str(r.location),
    website: str(r.website),
    summary: str(r.summary),
    skills: arr(r.skills).map((s) => ({ label: str(s && s.label), items: str(s && s.items) })),
    experience: arr(r.experience).map((j) => ({
      title: str(j && j.title),
      company: str(j && j.company),
      start: str(j && j.start),
      end: str(j && j.end),
      bullets: arr(j && j.bullets).map((b) => (typeof b === "string" ? b : "")),
    })),
    education: arr(r.education).map((e) => ({
      school: str(e && e.school),
      degree: str(e && e.degree),
      field: str(e && e.field),
      start: str(e && e.start),
      end: str(e && e.end),
      detail: str(e && e.detail),
    })),
  };
}

function newId() {
  return `r-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function defaultResumeName(data) {
  const n = data && typeof data.name === "string" ? data.name.trim() : "";
  return n || "My Resume";
}

export function relativeTime(ts) {
  const diff = Date.now() - Number(ts);
  if (!Number.isFinite(diff) || diff < 45000) return "just now";
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} d ago`;
  return new Date(ts).toLocaleDateString();
}

// Section order: the sequence sections render in. Templates render in
// this order within each layout zone (single-flow templates get the full
// reorder; column templates reorder within their column).
export const SECTION_IDS = ["summary", "skills", "experience", "education"];
export const DEFAULT_SECTION_ORDER = [...SECTION_IDS];
export const SECTION_LABELS = {
  summary: "Summary",
  skills: "Skills",
  experience: "Employment",
  education: "Education",
};

function normalizeSectionOrder(raw) {
  const seen = new Set();
  const order = [];
  if (Array.isArray(raw)) {
    for (const id of raw) {
      if (SECTION_IDS.includes(id) && !seen.has(id)) {
        seen.add(id);
        order.push(id);
      }
    }
  }
  for (const id of SECTION_IDS) if (!seen.has(id)) order.push(id);
  return order;
}

function normalizeSettings(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  const str = (v, d) => (typeof v === "string" && v ? v : d);
  return {
    templateId: str(r.templateId, "classic"),
    // Only #rrggbb accents are understood by the contrast helpers; anything
    // else (hand-edited storage) falls back so the AA guarantee still holds.
    accent: /^#[0-9a-f]{6}$/i.test(r.accent) ? r.accent : DEFAULT_ACCENT,
    scale: Number.isFinite(r.scale) && r.scale >= 85 && r.scale <= 110 ? r.scale : 100,
    margin: MARGIN_CHOICES.includes(r.margin) ? r.margin : 96,
    paper: PAPERS.includes(r.paper) ? r.paper : "a4",
    sectionOrder: normalizeSectionOrder(r.sectionOrder),
  };
}

// A saved resume is one document: its data plus the page/look settings that
// belong to it (template, accent, text scale, margins, paper).
export function createResume(data = emptyResume) {
  const normalized = normalizeResume(data);
  return {
    id: newId(),
    name: defaultResumeName(normalized),
    data: normalized,
    // A new resume starts at its template's default margin (classic = 0.75").
    ...normalizeSettings({ margin: defaultMarginFor("classic") }),
    updatedAt: Date.now(),
  };
}

// A duplicate is a new document wearing the old one's clothes: fresh id and
// timestamp, data through createResume's normalization, the look settings
// copied over, and a unique "<name> copy" label so switcher rows never
// collide.
export function copyResume(entry, siblings) {
  const copy = createResume(entry.data);
  const taken = new Set(siblings.map((r) => r.name));
  let name = `${entry.name} copy`;
  for (let n = 2; taken.has(name); n += 1) name = `${entry.name} copy ${n}`;
  return {
    ...copy,
    name,
    templateId: entry.templateId,
    accent: entry.accent,
    scale: entry.scale,
    margin: entry.margin,
    paper: entry.paper,
    sectionOrder: entry.sectionOrder || DEFAULT_SECTION_ORDER,
  };
}

function normalizeStoreEntry(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  const str = (v, d) => (typeof v === "string" && v.trim() ? v : d);
  return {
    id: str(r.id, newId()),
    name: str(r.name, "My Resume"),
    data: normalizeResume(r.data),
    ...normalizeSettings(r),
    updatedAt: Number.isFinite(r.updatedAt) ? r.updatedAt : Date.now(),
  };
}

// Reports whether the write landed. Storage is user-editable and can be
// unavailable (private mode, quota, cleared data); the caller must be able
// to tell the difference instead of stamping Saved on a swallowed failure.
// The payload carries the timestamp it represents (savedAt) so a stale tab
// can be fenced out instead of clobbering a fresher one; loadStore's
// normalization ignores the field, so the in-memory store never carries it.
function writeStore(store, savedAt = Date.now()) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...store, savedAt }));
    return true;
  } catch {
    return false;
  }
}

// Parses a raw store payload (a localStorage value or a storage event's
// newValue) into a normalized { store, savedAt } — the same coercion rules
// as loadStore, plus the write timestamp. Null for absent, unparseable, or
// empty-resumes values, and savedAt is null for pre-timestamp payloads.
export function parseStorePayload(raw) {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    const resumes = Array.isArray(parsed && parsed.resumes) ? parsed.resumes.map(normalizeStoreEntry) : [];
    if (resumes.length === 0) return null;
    const activeId = resumes.some((r) => r.id === parsed.activeId) ? parsed.activeId : resumes[0].id;
    return {
      store: { resumes, activeId },
      savedAt: Number.isFinite(parsed.savedAt) ? parsed.savedAt : null,
    };
  } catch {
    return null;
  }
}

// "Has content" guards the destructive paths: a resume with no content can
// take a sample load silently, and a list row only needs a confirm when it
// holds something. Blank strings and empty lists count as nothing.
export function hasContent(value) {
  if (typeof value === "string") return value.trim() !== "";
  if (Array.isArray(value)) return value.some(hasContent);
  if (value && typeof value === "object") return Object.values(value).some(hasContent);
  return false;
}

// F8 (data-safety): when loadStore finds a value under STORAGE_KEY that it
// cannot read as a store, it quarantines the raw text under a timestamped
// key before anything is written over it, and records the event here. App
// reads it once at startup to stamp the status region honestly and offer a
// download of the preserved copy — a damaged file is never silently
// overwritten by the fresh-install path.
let lastCorruptArchive = null; // { key, raw } | null
export function getCorruptArchive() {
  return lastCorruptArchive;
}

// Storage can be unavailable (sandboxed iframe, disabled cookies); a throw
// is treated as "absent" so the app still opens on a fresh store.
function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

// Copies an unreadable v2 value to a quarantine key before anything writes
// over it. Best effort: if the archive write fails, the raw text stays in
// memory for the app's "Download it" action.
function quarantineCorrupt(raw) {
  const corruptKey = `resume-builder:v2:corrupt-${new Date().toISOString()}`;
  try {
    localStorage.setItem(corruptKey, raw);
  } catch {
    // Keep the in-memory copy below either way.
  }
  lastCorruptArchive = { key: corruptKey, raw };
}

// Migrate the legacy single-resume store (resume-builder:v1). Returns the
// migrated store, or null to fall through to a fresh install.
function migrateLegacy() {
  try {
    const raw = readStorage(LEGACY_KEY);
    const s = raw ? JSON.parse(raw) : null;
    if (!s || !s.resume) return null;
    const entry = {
      id: newId(),
      name: defaultResumeName(s.resume),
      data: normalizeResume(s.resume),
      ...normalizeSettings(s),
      updatedAt: Date.now(),
    };
    const store = { resumes: [entry], activeId: entry.id };
    // Only retire the legacy key once the v2 write landed.
    if (writeStore(store)) {
      try {
        localStorage.removeItem(LEGACY_KEY);
      } catch {
        // Harmless: migration simply runs again next load.
      }
    }
    return store;
  } catch {
    return null; // Corrupt v1 store: fall through to fresh.
  }
}

export function loadStore() {
  // Multi-document store (resume-builder:v2). An absent, corrupt, or
  // empty-resumes value falls through to migration/fresh.
  const raw = readStorage(STORAGE_KEY);
  const found = parseStorePayload(raw);
  if (found) return found.store;
  if (raw) quarantineCorrupt(raw);
  const migrated = migrateLegacy();
  if (migrated) return migrated;
  // Fresh install: a brand-new store opens on one blank resume (F3), not a
  // stranger's identity — the visitor meets the hero watermark and their own
  // empty sheet, with Load sample waiting as a one-click demonstration in the
  // editor. The resume takes createResume's default name ("My Resume").
  const entry = createResume(emptyResume);
  const store = { resumes: [entry], activeId: entry.id };
  writeStore(store);
  return store;
}

export function saveStore(store, savedAt = Date.now()) {
  return writeStore(store, savedAt);
}