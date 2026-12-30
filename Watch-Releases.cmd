@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>&1
if errorlevel 1 goto usepython
py -3 tools\build.py --watch
goto finish
:usepython
python tools\build.py --watch
:finish
if errorlevel 1 (
  echo Check the message above. Local preview updates need Python 3.10 or later.
  pause
)
