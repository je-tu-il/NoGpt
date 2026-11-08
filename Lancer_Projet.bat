@echo off
chcp 65001 >nul
title NoGpt - Analyseur Stylometrique IA
cd /d "%~dp0"
echo [*] Lancement de l'interface NoGpt...
python web_app.py
pause
