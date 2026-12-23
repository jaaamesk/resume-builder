#!/bin/sh
# Double-click (macOS: use start.command) or run ./start.sh
# One command: opens Resume Builder in your browser. Close the tab to stop it.
cd "$(dirname "$0")" || exit 1

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is needed first (free, one-time install)."
  echo "Download the LTS version from https://nodejs.org and run this again."
  exit 1
fi

exec node server.mjs
