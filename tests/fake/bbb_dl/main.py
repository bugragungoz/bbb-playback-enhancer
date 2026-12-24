"""Stands in for bbb-dl: prints the lines of version 1.0.13. The end of the URL picks the outcome."""

import subprocess
import sys
import time
from pathlib import Path


def main():
    url = sys.argv[-1]
    out = Path(sys.argv[sys.argv.index("--output-dir") + 1])
    video = out / "2026-01-02T03-04-05_Güç Elektroniği.mp4"
    print("\033[1;37mDownloading meta information\033[0m")
    if url.endswith("bad"):
        print("\033[1;31mError: metadata.xml is essential. Abort! Please try again later!\033[0m")
        sys.exit(1)
    print("\033[1;37mRecording title: Güç Elektroniği\033[0m")
    print("\033[1;37mRecording date: 2026-01-02T03-04-05\033[0m")
    print("\033[1;37mRecording duration: 1:40\033[0m")
    print("\033[1;37mStart capturing frames...\033[0m")
    print("\r\033[KDone: 00001 / 00004 Frames | 000 / 001 Parts /", end="")
    print("\n\033[1;37mMux final slideshow\033[0m")
    video.write_text("partial")
    print("\r\033[KFrame: 900 FPS: 30 Size: 1 Time: 50 Bitrate: 1 Speed: 2x /", end="")
    print()
    if url.endswith("dead"):  # keeps running, with a child process that leaves a trace
        beat = "import sys, time\nwhile True: open(sys.argv[1], 'a').write('.'); time.sleep(0.1)"
        subprocess.Popen([sys.executable, "-c", beat, str(out / "beat")])
        time.sleep(60)
    print(f"\033[1;32mAll done! Final video: {video}\033[0m")
