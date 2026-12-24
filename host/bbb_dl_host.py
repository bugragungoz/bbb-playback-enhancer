"""Native messaging host: lets the browser extension run bbb-dl.

The browser starts this script, exchanges JSON messages with it (4-byte length prefix) and closes
stdin when a download is cancelled. `--register` writes the host manifest and the registry entries.
"""

import json
import os
import re
import shutil
import signal
import struct
import subprocess
import sys
import threading
import time
from pathlib import Path

HOST_NAME = "com.bbbtool.downloader"
EXTENSION_ID = "plonjiengjoabdenajgflnaoabepnhaa"  # fixed by "key" in extension/manifest.json
OUTPUT_DIR = r"C:\croxz"
BROWSERS = (r"BraveSoftware\Brave-Browser", r"Google\Chrome", r"Microsoft\Edge")

PRESETS = {
    "1080p": ("1920", "1080", "medium", "20"),
    "720p": ("1280", "720", "medium", "22"),
    "480p": ("854", "480", "fast", "24"),
}

ANSI = re.compile(r"\x1b\[[0-9;]*[A-Za-z]")
FRAMES = re.compile(r"^Done:\s*(\d+)\s*/\s*(\d+) Frames")
ENCODING = re.compile(r"^Frame:.*?FPS:\s*(\S+).*?Time:\s*([\d:]+)")
RECEIVED = re.compile(r"^(\S+) got (.+ / .+)$")
DURATION = re.compile(r"^Recording duration: ([\d:]+)")
DATE = re.compile(r"^Recording date: (\S+)")
RESULT = re.compile(r"^All done! Final video: (.+)$")
NOISE = re.compile(
    r"^(Downloading \S+\.\w+\.\.\.|Successfully downloaded|Command finished|Initialization takes"
    r"|(Output d|D)irectory for|.* could not be downloaded|.* is already present)"
)
PHASES = {
    "Downloading meta information": "Reading the recording",
    "Downloading webcams / deskshare": "Downloading audio and video",
    "Downloading slides": "Downloading slides",
    "Start capturing frames": "Capturing slides",
    "Start creating slideshow": "Encoding slides",
    "Resizing screen share": "Resizing the screen share",
    "Start adding screen share": "Adding the screen share",
    "Mux final slideshow": "Adding the audio",
}


def send(message: dict) -> None:
    data = json.dumps(message).encode()
    try:
        sys.stdout.buffer.write(struct.pack("<I", len(data)) + data)
        sys.stdout.buffer.flush()
    except OSError:
        pass  # the browser is gone; main() sees the closed stdin and stops the download


def read() -> dict | None:
    header = sys.stdin.buffer.read(4)
    if len(header) < 4:
        return None
    return json.loads(sys.stdin.buffer.read(struct.unpack("<I", header)[0]))


def seconds(clock: str) -> int:
    total = 0
    for part in clock.split(":"):
        total = total * 60 + int(part)
    return total


def find_ffmpeg() -> str | None:
    """The folder with ffmpeg and ffprobe. A browser that was open during setup has the old PATH."""
    found = shutil.which("ffmpeg")
    if found and shutil.which("ffprobe"):
        return str(Path(found).parent)
    winget = Path(os.environ.get("LOCALAPPDATA", "")) / "Microsoft/WinGet/Packages"
    for exe in winget.glob("Gyan.FFmpeg*/*/bin/ffmpeg.exe"):
        return str(exe.parent)
    return None


class Download:
    def __init__(self, url: str, preset: str):
        self.url = url
        self.preset = preset
        self.process = None
        self.cancelled = False
        self.duration = 0
        self.last_sent = 0.0
        self.error = ""
        self.result = ""
        self.date = ""

    def run(self) -> None:
        try:
            ok, text = self.download()
        except Exception as error:
            ok, text = False, f"The download failed: {error}"
        if not self.cancelled:
            send({"type": "done", "ok": ok, "text": text})

    def download(self) -> tuple[bool, str]:
        if not re.match(r"https?://", self.url):
            return False, "This is not a web address. Paste the link of a recording."
        ffmpeg = find_ffmpeg()
        if not ffmpeg:
            return False, "ffmpeg was not found. Run host\\bbb_dl_setup.bat again."
        width, height, speed, crf = PRESETS.get(self.preset, PRESETS["720p"])
        os.makedirs(OUTPUT_DIR, exist_ok=True)
        before = set(Path(OUTPUT_DIR).glob("*.mp4"))
        # Run the package with this interpreter: no search for bbb-dl.exe. Without UTF-8 mode a title
        # outside the Windows code page crashes bbb-dl; without -u progress arrives in large blocks.
        command = [
            sys.executable, "-u", "-X", "utf8", "-c", "from bbb_dl.main import main; main()",
            "--skip-webcam", "--skip-cursor", "--ffmpeg-location", ffmpeg,
            "--force-width", width, "--force-height", height, "--preset", speed, "--crf", crf,
            "--output-dir", OUTPUT_DIR, self.url,
        ]  # fmt: skip
        self.process = subprocess.Popen(
            command,
            stdin=subprocess.DEVNULL,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            encoding="utf-8",
            errors="replace",
            start_new_session=os.name != "nt",
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
        if self.cancelled:  # cancelled while the process was starting
            self.kill()
        for line in self.process.stdout:
            self.handle(ANSI.sub("", line).strip())
        code = self.process.wait()
        if code == 0:
            return True, f"Saved: {self.result}" if self.result else f"Already downloaded, see {OUTPUT_DIR}"
        # bbb-dl takes any existing file for a finished video, so a half-written one must not stay
        if self.date:
            for partial in set(Path(OUTPUT_DIR).glob(f"{self.date}_*.mp4")) - before:
                partial.unlink()
        return False, self.error or f"bbb-dl stopped with code {code}. The log shows its last messages."

    def handle(self, line: str) -> None:
        if not line:
            return
        if match := FRAMES.match(line):
            done, total = int(match[1]), int(match[2])
            self.progress(done / max(total, 1), f"Frame {done} of {total}")
        elif match := ENCODING.match(line):
            share = seconds(match[2]) / self.duration if self.duration else None
            self.progress(share, f"{match[2]} encoded, {match[1]} fps")
        elif match := RECEIVED.match(line):
            self.progress(None, f"{match[1]}: {match[2]}")
        elif phase := next((text for key, text in PHASES.items() if line.startswith(key) and "finished" not in line), None):
            self.last_sent = 0.0
            send({"type": "phase", "text": phase})
        elif match := RESULT.match(line):
            self.result = match[1]
        elif not NOISE.match(line):
            if match := DURATION.match(line):
                self.duration = seconds(match[1])
            if match := DATE.match(line):
                self.date = match[1]
            if line.startswith("Error"):
                self.error = line.removeprefix("Error: ")
            if "Executable doesn't exist" in line:
                self.error = "The browser that bbb-dl uses is missing. Run host\\bbb_dl_setup.bat again."
            if "No module named 'bbb_dl'" in line:
                self.error = "bbb-dl is not installed. Run host\\bbb_dl_setup.bat again."
            send({"type": "log", "text": line[:300]})

    def progress(self, share: float | None, text: str) -> None:
        now = time.monotonic()
        if now - self.last_sent < 0.25 and (share is None or share < 1):
            return
        self.last_sent = now
        message = {"type": "progress", "text": text}
        if share is not None:
            message["pct"] = min(100, round(share * 100))
        send(message)

    def cancel(self) -> None:
        self.cancelled = True
        self.kill()

    def kill(self) -> None:
        """Stop bbb-dl together with the ffmpeg and Chromium processes it started."""
        if not self.process or self.process.poll() is not None:
            return
        if os.name == "nt":
            subprocess.run(
                ["taskkill", "/F", "/T", "/PID", str(self.process.pid)],
                stdin=subprocess.DEVNULL,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                creationflags=subprocess.CREATE_NO_WINDOW,
            )
        else:
            os.killpg(self.process.pid, signal.SIGKILL)


def write_manifest(folder: Path) -> Path:
    """Write the launcher and the host manifest next to this script."""
    launcher = folder / "bbb_dl_host_run.bat"
    # chcp: cmd reads batch files in the console code page, and user names may hold any letter
    lines = ["@echo off", "chcp 65001 >nul", f'"{sys.executable}" "%~dp0bbb_dl_host.py"', ""]
    launcher.write_bytes("\r\n".join(lines).encode())
    manifest = folder / f"{HOST_NAME}.json"
    content = {
        "name": HOST_NAME,
        "description": "Runs bbb-dl for BBB Playback Enhancer",
        "path": str(launcher),
        "type": "stdio",
        "allowed_origins": [f"chrome-extension://{EXTENSION_ID}/"],
    }
    manifest.write_text(json.dumps(content, indent=2), encoding="utf-8")
    return manifest


def register() -> None:
    import winreg

    manifest = write_manifest(Path(__file__).resolve().parent)
    for browser in BROWSERS:
        key = rf"Software\{browser}\NativeMessagingHosts\{HOST_NAME}"
        winreg.SetValue(winreg.HKEY_CURRENT_USER, key, winreg.REG_SZ, str(manifest))
    print(f"Registered {manifest}")


def main() -> None:
    if "--register" in sys.argv:
        return register()
    download = worker = None
    while message := read():
        if message.get("action") == "download" and not download:
            download = Download(message.get("url", ""), message.get("preset", ""))
            worker = threading.Thread(target=download.run, daemon=True)
            worker.start()
    if download:
        download.cancel()
        worker.join(timeout=10)


if __name__ == "__main__":
    main()
