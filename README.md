# Resume Builder

Build a clean, job-ready resume in your browser. No account, no sign-up,
no upload — your resume never leaves your computer.

## Try it

**[jaaamesk.github.io/resume-builder](https://jaaamesk.github.io/resume-builder/)**

Open it, type, download your PDF. Nothing to install.

## Run it yourself

Clone the repo, install [Node.js](https://nodejs.org) (free, LTS) once, then:

| System | Do this |
|---|---|
| macOS | Double-click **`start.command`** |
| Windows | Double-click **`start.bat`** |
| Linux | Run `./start.sh` |
| Any (terminal) | Run `npm start` |

Your browser opens automatically. Close the tab to stop it.

## How it works

- **Edit on the left, watch it typeset on the right.** Every keystroke
  updates the preview, and you can drag sections, skills, positions, and
  education entries into any order.
- **10 templates** — Classic, Modern, Dark Sidebar, Minimalist, Executive,
  Creative, Tech/Dev, Academic, Compact, and 50/50 Split. A4 or US Letter,
  adjustable text size, margins, and accent colour.
- **Autosaves as you type.** Resumes live in your browser's storage, so
  closing the tab and coming back tomorrow keeps everything. Running it
  locally also mirrors the store to `data/resumes.json` on your machine.
- **Download PDF** opens the print dialog — save as PDF with headers/footers
  off. The output is real, selectable text that applicant tracking systems
  (ATS) can read.
- **Multiple resumes** — switch between them from the top bar, and use
  **Download backup** / **Restore backup** to keep a JSON copy you control.

## AI agents

An MCP server (`npm run mcp`) lets an AI agent read and edit your resumes
directly — list, get, create, update, and delete, over the same
`data/resumes.json` the local server uses. Point your MCP client at
`mcp-server.mjs`:

```json
{
  "mcpServers": {
    "resume-builder": {
      "command": "node",
      "args": ["/path/to/ResumeBuilder/mcp-server.mjs"]
    }
  }
}
```

## Privacy

Everything stays on your machine. The hosted version keeps resumes in your
browser only; the local version also writes `data/resumes.json` (git-ignored)
and the server binds to `127.0.0.1` only. Nothing is ever uploaded.

## License

MIT — see [LICENSE](LICENSE). Use it, change it, share it.
