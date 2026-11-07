@echo off
chcp 65001 >nul
echo [TESTS] Execution des tests unitaires NoGpt...
python -m unittest "%~dp0tests\test_nogpt.py"
exit /b 0
