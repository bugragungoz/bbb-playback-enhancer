"""The host as the browser runs it, with a stand-in for bbb-dl. Run: python -m unittest discover tests"""

import json
import os
import struct
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(ROOT / "host"))
import bbb_dl_host  # noqa: E402


class HostTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        self.addCleanup(temp.cleanup)
        self.folder = Path(temp.name) / "Buğra Güngöz"  # letters outside the console code page
        self.out = self.folder / "out"
        self.out.mkdir(parents=True)
        for name in ("ffmpeg", "ffprobe"):
            tool = self.folder / (name + (".exe" if os.name == "nt" else ""))
            tool.touch(mode=0o755)
        source = (ROOT / "host/bbb_dl_host.py").read_text(encoding="utf-8")
        script = self.folder / "bbb_dl_host.py"
        script.write_text(source.replace(r'r"C:\croxz"', repr(str(self.out))), encoding="utf-8")
        self.manifest = json.loads(bbb_dl_host.write_manifest(self.folder).read_text(encoding="utf-8"))
        command = [self.manifest["path"]] if os.name == "nt" else [sys.executable, str(script)]
        env = {
            **os.environ,
            "PATH": f"{self.folder}{os.pathsep}{os.environ['PATH']}",
            "PYTHONPATH": str(ROOT / "tests/fake"),
        }
        self.host = subprocess.Popen(command, stdin=subprocess.PIPE, stdout=subprocess.PIPE, env=env)
        self.addCleanup(self.close)

    def close(self):
        self.host.stdin.close()
        self.host.wait(15)
        self.host.stdout.close()

    def download(self, name):
        url = f"https://bbb.example/playback/presentation/2.3/{name}"
        data = json.dumps({"action": "download", "url": url, "preset": "720p"}).encode()
        self.host.stdin.write(struct.pack("<I", len(data)) + data)
        self.host.stdin.flush()

    def messages(self):
        while header := self.host.stdout.read(4):
            message = json.loads(self.host.stdout.read(struct.unpack("<I", header)[0]))
            yield message
            if message["type"] == "done":
                return

    def test_download(self):
        self.download("cafe")
        messages = list(self.messages())
        self.assertIn({"type": "phase", "text": "Capturing slides"}, messages)
        self.assertEqual([m["pct"] for m in messages if m["type"] == "progress"], [25, 50])
        self.assertIn({"type": "log", "text": "Recording title: Güç Elektroniği"}, messages)
        self.assertTrue(messages[-1]["ok"], messages[-1])
        self.assertIn("Güç Elektroniği.mp4", messages[-1]["text"])

    def test_failure_reports_the_error_of_bbb_dl(self):
        self.download("bad")
        done = list(self.messages())[-1]
        self.assertFalse(done["ok"])
        self.assertIn("metadata.xml is essential", done["text"])

    def test_cancel_stops_every_process_and_removes_the_partial_file(self):
        self.download("dead")
        beat = self.out / "beat"
        deadline = time.monotonic() + 15
        while not beat.exists() and time.monotonic() < deadline:
            time.sleep(0.1)
        self.close()
        size = beat.stat().st_size
        time.sleep(0.5)
        self.assertEqual(beat.stat().st_size, size)
        self.assertEqual(list(self.out.glob("*.mp4")), [])


if __name__ == "__main__":
    unittest.main()
