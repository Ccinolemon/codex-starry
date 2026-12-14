@echo off
setlocal
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -STA -ExecutionPolicy RemoteSigned -File "%~dp0StarryNative\Open-Starry.ps1"
if errorlevel 1 (
  echo Codex Starry could not start. See README.md for troubleshooting.
  pause
  exit /b 1
)
