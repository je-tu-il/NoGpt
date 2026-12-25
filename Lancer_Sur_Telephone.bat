@echo off
chcp 65001 >nul
title NoGpt - acces telephone
cd /d "%~dp0"
python web_app.py --telephone
pause
