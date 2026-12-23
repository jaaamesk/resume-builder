@echo off
REM Windows: double-click this file. It opens Resume Builder in your browser.
REM Close the tab to stop it. Requires a one-time free Node.js install:
REM https://nodejs.org (choose LTS).
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is needed first (free, one-time install).
  echo Download the LTS version from https://nodejs.org, then double-click this again.
  pause
  exit /b 1
)

node server.mjs
pause
