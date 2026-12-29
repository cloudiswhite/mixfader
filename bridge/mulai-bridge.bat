@echo off
title MixFader Bridge
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js belum terpasang. Unduh versi LTS dari https://nodejs.org lalu jalankan file ini lagi.
  pause
  exit /b 1
)
node "%~dp0mixfader-bridge.js" --buka %*
pause
