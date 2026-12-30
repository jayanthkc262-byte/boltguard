@echo off
cd /d "%~dp0"
echo BoltGuard AI - Keep this window open. Visit http://127.0.0.1:8765/
where py >nul 2>&1
if errorlevel 1 (
  python -m backend.server
) else (
  py -3.12 -m backend.server
)
if errorlevel 1 pause
