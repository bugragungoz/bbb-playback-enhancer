@echo off
setlocal
title BBB Playback Enhancer setup

python -c "import sys; sys.exit(sys.version_info < (3, 10))" >nul 2>&1
if errorlevel 1 (
    echo Error: Python 3.10 or newer was not found.
    echo Install it from https://www.python.org/downloads/ with "Add python.exe to PATH" checked.
    goto failed
)

echo [1/4] Installing bbb-dl
python -m pip install --upgrade bbb-dl
if errorlevel 1 goto failed

echo [2/4] Installing the browser that bbb-dl uses
python -m playwright install chromium
if errorlevel 1 goto failed

echo [3/4] Checking ffmpeg
python -c "import sys; sys.path.insert(0, sys.argv[1]); import bbb_dl_host; sys.exit(not bbb_dl_host.find_ffmpeg())" "%~dp0."
if errorlevel 1 (
    winget install --id Gyan.FFmpeg --exact --accept-source-agreements --accept-package-agreements
    if errorlevel 1 (
        echo Error: ffmpeg could not be installed. Get it from https://ffmpeg.org/download.html
        goto failed
    )
)

echo [4/4] Registering the download helper
python "%~dp0bbb_dl_host.py" --register
if errorlevel 1 goto failed

echo.
echo Setup is complete. Recordings are saved to C:\croxz
pause
exit /b 0

:failed
echo.
echo Setup did not finish.
pause
exit /b 1
