@echo off
chcp 65001 >nul
title NoGpt - Detecteur Heuristique IA
python "%~dp0nogpt_analyzer.py"
pause
