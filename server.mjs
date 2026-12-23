// One-command local server. Zero dependencies — Node.js built-ins only.
//
//   node server.mjs        (or: npm start, or double-click start.*)
//
// First run installs dependencies and builds the app if needed. Then it
// serves the built app on 127.0.0.1 only (never exposed to the network)
// and opens it in your default browser.
//
// Closing the last tab stops the server: the page pings every few seconds
// and sends a goodbye beacon on pagehide; if no ping arrives shortly after
// a goodbye (or none for 2 minutes), the server exits. Ctrl+C also stops it.

import { createServer } from "node:http";
import { execFile, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from "node:fs";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL(".", import.meta.url)));
const dist = join(root, "dist");
const noOpen = process.argv.includes("--no-open") || process.env.NO_OPEN === "1";

const run = (cmd, args, label) =>
  new Promise((resolvePromise, reject) => {
    console.log(`\n${label}…`);
    const child = spawn(cmd, args, { cwd: root, stdio: "inherit", shell: process.platform === "win32" });
    child.on("exit", (code) => (code === 0 ? resolvePromise() : reject(new Error(`${label} failed (exit ${code})`))));
    child.on("error", reject);
  });

async function ensureBuilt() {
  if (!existsSync(join(root, "node_modules", ".bin", process.platform === "win32" ? "vite.cmd" : "vite"))) {
    await run("npm", ["install"], "First run: installing dependencies (one time only)");
  }
  const index = join(dist, "index.html");
  const builtAt = existsSync(index) ? statSync(index).mtimeMs : 0;
  const newer = (p) => {
    try {
      return statSync(p).mtimeMs > builtAt;
    } catch {
      return false;
    }
  };
  let srcFiles = [];
  try {
    srcFiles = readdirSync(join(root, "src"), { recursive: true });
  } catch {
    // No src/ yet: the build below will surface the real error.
  }
  const stale =
    builtAt === 0 ||
    srcFiles.some((f) => newer(join(root, "src", f))) ||
    ["index.html", "vite.config.js", "package.json"].some((f) => newer(join(root, f)));
  if (stale) await run("npm", ["run", "build"], "Building the app");
}

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

// Injected only into the HTML served here (never written to dist/), so the
// same build works unchanged on GitHub Pages. Pings keep the server alive;
// pagehide tells it the tab went away.
const HEARTBEAT = `<script>
(function () {
  var ping = function () { fetch("/__ping", { cache: "no-store" }).catch(function () {}); };
  ping();
  setInterval(ping, 5000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) ping(); });
  window.addEventListener("pagehide", function () {
    if (navigator.sendBeacon) navigator.sendBeacon("/__bye");
    else fetch("/__bye", { method: "POST", keepalive: true }).catch(function () {});
  });
  // A tab left open across a rebuild would otherwise run stale code forever
  // (and keep the server alive with its pings). Poll the build stamp and
  // refresh once when the served app changes.
  var lastV = null;
  setInterval(function () {
    fetch("/__version", { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (lastV === null) lastV = j.v;
        else if (j.v !== lastV) location.reload();
      })
      .catch(function () {});
  }, 30000);
})();
</script>`;

let lastPing = 0;
let shutdownTimer = null;
let server;

function scheduleShutdown(delayMs) {
  if (shutdownTimer) return;
  shutdownTimer = setTimeout(() => {
    shutdownTimer = null;
    if (Date.now() - lastPing < delayMs) return; // a tab came back (reload / second tab)
    console.log("\nTab closed — stopping the server.");
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 1000).unref();
  }, delayMs);
  shutdownTimer.unref();
}

function openBrowser(url) {
  const [cmd, args] =
    process.platform === "darwin"
      ? ["open", [url]]
      : process.platform === "win32"
        ? ["cmd", ["/c", "start", "", url]]
        : ["xdg-open", [url]];
  execFile(cmd, args, { detached: true, stdio: "ignore" }, () => {}).unref();
}

function handler(req, res) {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/__ping") {
    lastPing = Date.now();
    if (shutdownTimer) { clearTimeout(shutdownTimer); shutdownTimer = null; }
    res.writeHead(204).end();
    return;
  }
  if (url.pathname === "/__version") {
    let v = 0;
    try { v = statSync(join(dist, "index.html")).mtimeMs; } catch {}
    res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    res.end(JSON.stringify({ v }));
    return;
  }
  // File-backed store shared with the MCP server: the browser syncs its
  // localStorage working copy here, and agents edit the same file. Binds
  // only on 127.0.0.1 (see listen), so this stays a local-only surface.
  if (url.pathname === "/api/resumes") {
    const storeFile = join(root, "data", "resumes.json");
    if (req.method === "GET") {
      if (!existsSync(storeFile)) { res.writeHead(404).end(); return; }
      res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      res.end(readFileSync(storeFile));
      return;
    }
    if (req.method === "PUT") {
      let body = "";
      req.on("data", (chunk) => (body += chunk));
      req.on("end", () => {
        let parsed;
        try {
          parsed = JSON.parse(body);
        } catch {
          res.writeHead(400).end("invalid JSON");
          return;
        }
        if (!parsed || !Array.isArray(parsed.resumes) || parsed.resumes.length === 0 || typeof parsed.activeId !== "string") {
          res.writeHead(422).end("expected { resumes: [...], activeId }");
          return;
        }
        try {
          mkdirSync(join(root, "data"), { recursive: true });
          // Atomic: a crash mid-write never leaves a torn store behind.
          writeFileSync(`${storeFile}.tmp`, JSON.stringify(parsed));
          renameSync(`${storeFile}.tmp`, storeFile);
        } catch {
          res.writeHead(500).end("write failed");
          return;
        }
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true }));
      });
      return;
    }
    res.writeHead(405).end();
    return;
  }
  if (url.pathname === "/__bye") {
    // Grace period: a reload or another open tab will ping and cancel this.
    scheduleShutdown(2500);
    res.writeHead(204).end();
    return;
  }

  try {
    const rel = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, "");
    let file = join(dist, rel === sep ? "index.html" : rel);
    if (!file.startsWith(dist + sep) && file !== dist) { res.writeHead(403).end(); return; }
    if (!existsSync(file) || statSync(file).isDirectory()) file = join(dist, "index.html"); // SPA fallback
    let body = readFileSync(file);
    if (extname(file) === ".html") {
      const html = body.toString("utf8");
      if (!html.includes("</body>")) console.warn("Warning: built HTML has no </body>; tab-close shutdown is disabled.");
      body = Buffer.from(html.replace("</body>", `${HEARTBEAT}</body>`));
      res.writeHead(200, { "Content-Type": TYPES[".html"], "Cache-Control": "no-cache" });
    } else {
      res.writeHead(200, {
        "Content-Type": TYPES[extname(file)] || "application/octet-stream",
        "Cache-Control": "public, max-age=3600",
      });
    }
    res.end(req.method === "HEAD" ? undefined : body);
  } catch {
    res.writeHead(404).end("Not found");
  }
}

function listen(port) {
  return new Promise((resolvePromise, reject) => {
    server = createServer(handler);
    server.once("error", (err) => (err.code === "EADDRINUSE" && port < 4183 ? resolvePromise(listen(port + 1)) : reject(err)));
    server.listen(port, "127.0.0.1", () => resolvePromise(port));
  });
}

await ensureBuilt();
const port = await listen(4173);
if (port !== 4173) {
  console.log(`\nWarning: port 4173 is already in use — another Resume Builder instance is running.`);
  console.log(`This server is on ${port}. Open that URL, or close the other instance; otherwise`);
  console.log(`your browser tab pings the wrong server and neither stops when you close it.`);
}
const url = `http://127.0.0.1:${port}/`;
console.log(`\nResume Builder is running at ${url}`);
console.log("Close the browser tab to stop it, or press Ctrl+C here.");
if (!noOpen) openBrowser(url);

// Backstop: if pings stop entirely (beacon blocked, tab backgrounded), exit
// after 2 minutes of silence — but only once a tab has pinged at least once.
setInterval(() => { if (lastPing && Date.now() - lastPing > 120_000) scheduleShutdown(0); }, 15_000).unref();

// server.close() waits on keep-alive sockets, so force-exit if it hangs.
const stop = () => {
  console.log("\nStopping.");
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1000).unref();
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
