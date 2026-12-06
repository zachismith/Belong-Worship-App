@echo off
rem Double-click once to add a Belong icon to your Desktop and Start menu.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0launcher\Install-Shortcut.ps1"
if errorlevel 1 pause
