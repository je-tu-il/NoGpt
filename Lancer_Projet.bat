@echo off
chcp 65001 >nul
title NoGpt
cd /d "%~dp0"
python web_app.py %*
pause
