// MCP server for Resume Builder: typed tools over the same file store the
// browser syncs through /api/resumes (data/resumes.json). Stdio transport,
// so any MCP client (pi, Claude Code, ...) can launch it locally:
//
//   npm run mcp        (node mcp-server.mjs)
//
// The file is the single source of truth for agents; the browser mirrors
// it on save and refetches on focus, so edits made here appear in the tab
// without a reload. Writes are atomic (tmp + rename) and stamped with
// savedAt, the same fence the app uses to decide which copy is fresher.

import { mkdirSync, readFileSync, renameSync, writeFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { createResume, emptyResume, parseStorePayload, SECTION_IDS } from "./src/data.js";

const root = resolve(fileURLToPath(new URL(".", import.meta.url)));
const storeFile = join(root, "data", "resumes.json");

function readStore() {
  if (!existsSync(storeFile)) {
    const entry = createResume(emptyResume);
    return { resumes: [entry], activeId: entry.id };
  }
  const parsed = parseStorePayload(readFileSync(storeFile, "utf8"));
  if (!parsed) throw new Error("data/resumes.json is corrupt — fix or delete it, then retry.");
  return parsed.store;
}

function writeStore(store) {
  mkdirSync(join(root, "data"), { recursive: true });
  const payload = { ...store, savedAt: Date.now() };
  writeFileSync(`${storeFile}.tmp`, JSON.stringify(payload));
  renameSync(`${storeFile}.tmp`, storeFile);
  return payload;
}

function mutate(fn) {
  const store = readStore();
  const next = fn(store);
  if (next === false) throw new Error("no such resume");
  writeStore(next);
  return next;
}

const find = (store, id) => store.resumes.find((r) => r.id === id);
const text = (value) => ({ content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value, null, 2) }] });

const server = new McpServer({ name: "resume-builder", version: "1.0.0" });

server.registerTool(
  "list_resumes",
  {
    title: "List resumes",
    description: "List all resumes in the store: id, name, template, and last-updated time. Use get_resume for full content.",
  },
  async () => {
    const store = readStore();
    return text(
      store.resumes.map((r) => ({
        id: r.id,
        name: r.name,
        templateId: r.templateId,
        active: r.id === store.activeId,
        updatedAt: new Date(r.updatedAt).toISOString(),
      }))
    );
  }
);

server.registerTool(
  "get_resume",
  {
    title: "Get resume",
    description: "Fetch one resume in full (data plus look settings). Omit id for the active resume.",
    inputSchema: { id: z.string().optional() },
  },
  async ({ id }) => {
    const store = readStore();
    const resume = id ? find(store, id) : find(store, store.activeId);
    if (!resume) throw new Error(`no resume with id ${id}`);
    return text(resume);
  }
);

server.registerTool(
  "create_resume",
  {
    title: "Create resume",
    description: "Create a new resume from optional initial data and make it active. Data follows the app's resume shape (name, title, email, phone, location, website, summary, skills[], experience[], education[]).",
    inputSchema: {
      name: z.string().optional(),
      data: z.record(z.string(), z.unknown()).optional(),
    },
  },
  async ({ name, data }) => {
    const entry = createResume(data || emptyResume);
    if (name) entry.name = name;
    const next = mutate((store) => ({ ...store, resumes: [...store.resumes, entry], activeId: entry.id }));
    return text({ id: entry.id, name: entry.name, active: next.activeId === entry.id });
  }
);

const resumeDataSchema = z.object({
  name: z.string().optional(),
  title: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  location: z.string().optional(),
  website: z.string().optional(),
  summary: z.string().optional(),
  skills: z.array(z.object({ label: z.string(), items: z.string() })).optional(),
  experience: z
    .array(
      z.object({
        title: z.string(),
        company: z.string(),
        start: z.string(),
        end: z.string(),
        bullets: z.array(z.string()),
      })
    )
    .optional(),
  education: z
    .array(
      z.object({
        school: z.string(),
        degree: z.string(),
        field: z.string(),
        start: z.string(),
        end: z.string(),
        detail: z.string(),
      })
    )
    .optional(),
});

server.registerTool(
  "update_resume",
  {
    title: "Update resume",
    description:
      "Patch a resume. data fields are replaced wholesale per key (send the full skills/experience/education arrays); look settings (templateId, accent, scale, margin, paper, sectionOrder) patch individually. Omit id for the active resume.",
    inputSchema: {
      id: z.string().optional(),
      data: resumeDataSchema.partial().optional(),
      templateId: z.string().optional(),
      accent: z.string().regex(/^#[0-9a-f]{6}$/i).optional(),
      scale: z.number().min(85).max(110).optional(),
      margin: z.union([z.literal(48), z.literal(72), z.literal(96)]).optional(),
      paper: z.union([z.literal("a4"), z.literal("letter")]).optional(),
      sectionOrder: z.array(z.enum(SECTION_IDS)).optional(),
      name: z.string().optional(),
    },
  },
  async (args) => {
    const { id, data, name, ...settings } = args;
    mutate((store) => {
      const target = id ? find(store, id) : find(store, store.activeId);
      if (!target) return false;
      const patched = {
        ...target,
        ...(name ? { name } : {}),
        ...(data ? { data: { ...target.data, ...data } } : {}),
        ...Object.fromEntries(Object.entries(settings).filter(([, v]) => v !== undefined)),
        updatedAt: Date.now(),
      };
      return { ...store, resumes: store.resumes.map((r) => (r.id === patched.id ? patched : r)) };
    });
    return text({ ok: true, id: id || "(active)" });
  }
);

server.registerTool(
  "delete_resume",
  {
    title: "Delete resume",
    description: "Delete a resume. Deleting the last one leaves a fresh blank resume in its place, matching the app.",
    inputSchema: { id: z.string() },
  },
  async ({ id }) => {
    const next = mutate((store) => {
      if (!find(store, id)) return false;
      const resumes = store.resumes.filter((r) => r.id !== id);
      if (resumes.length === 0) {
        const fresh = createResume(emptyResume);
        return { resumes: [fresh], activeId: fresh.id };
      }
      return { ...store, resumes, activeId: store.activeId === id ? resumes[0].id : store.activeId };
    });
    return text({ ok: true, activeId: next.activeId });
  }
);

server.registerTool(
  "set_active_resume",
  {
    title: "Set active resume",
    description: "Make a resume the active one shown in the browser.",
    inputSchema: { id: z.string() },
  },
  async ({ id }) => {
    mutate((store) => (find(store, id) ? { ...store, activeId: id } : false));
    return text({ ok: true, activeId: id });
  }
);

await server.connect(new StdioServerTransport());
