#!/bin/sh
# macOS: double-click this file. It opens Resume Builder in your browser.
# Close the tab to stop it. Requires a one-time free Node.js install:
# https://nodejs.org (choose LTS).
cd "$(dirname "$0")" || exit 1

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is needed first (free, one-time install)."
  echo "Download the LTS version from https://nodejs.org, then double-click this again."
  read -r _ </dev/tty
  exit 1
fi

node server.mjs
read -r _ </dev/tty
