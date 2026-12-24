<p align="center"><img src="docs/icon.svg" width="96" alt=""></p>

<h1 align="center">BBB Playback Enhancer</h1>
<p align="center">A cleaner player and one-click MP4 downloads for BigBlueButton recordings.</p>
<p align="center"><b>English</b> | <a href="README.tr.md">Türkçe</a> | <a href="CHANGELOG.md">Changelog</a></p>

![A recording with the control bar and the speed menu open](docs/player.png)

## Features

<img src="docs/popup.png" width="300" align="right" alt="Download queue in the popup">

- **Player:** slides or screen share fill the window, with one bar for seeking, volume, speed
  (0.25x to 16x) and fullscreen.
- **Download:** saves recordings as MP4 (slides, screen share and audio) in 1080p, 720p or 480p.
  Paste several links or load a `.txt` file to queue them.
- **Background work:** closing the popup does not stop a download, and one failed recording does not
  stop the queue.

<br clear="right">

## Install

The player works in Chrome, Brave and Edge on any system. Downloads need Windows and
[Python 3.10+](https://www.python.org/downloads/).

1. Download this repository (**Code** > **Download ZIP**) and unpack it to a permanent folder.
2. Open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and select the
   `extension` folder.
3. For downloads, run `host\bbb_dl_setup.bat`. It installs
   [bbb-dl](https://github.com/C0D3D3V/bbb-dl), its browser and ffmpeg, then registers the download
   helper for your user account. No administrator rights needed.

Videos are saved to `C:\croxz`. If you move the folder, run the setup again.

## Shortcuts

| Key | Action |
|---|---|
| `Space` / `K` | Play / pause |
| `Left` / `Right` | Back / forward 10 s |
| `Up` / `Down` | Volume |
| `<` / `>` | Slower / faster |
| `0` - `9` | Jump to 0 - 90 % |
| `M` | Mute |
| `F` or double-click | Fullscreen |

## Limits

- Webcams and chat are hidden in the player, and webcams are left out of downloads.
- Works on addresses that contain `/playback/presentation/`. Recordings that require a login can be
  played but not downloaded.

## Development

`extension/` is plain JavaScript without a build step; `host/` is one Python file.

```bash
python -m unittest discover tests
npm install --no-save playwright && node tests/extension.mjs   # Linux
```

## License

[MIT](LICENSE). Downloads are made by [bbb-dl](https://github.com/C0D3D3V/bbb-dl) by C0D3D3V. Built
with Claude Code. Not affiliated with BigBlueButton.
