@echo off
cd /d "%~dp0"
node --test tests/test_engine.js
exit /b %errorlevel%
