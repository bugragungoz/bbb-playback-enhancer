> [!WARNING]
> Version 2.0 was tested with a sample recording on the real BigBlueButton player, in Chromium on
> Linux. Not tested yet: a live BigBlueButton server, a download started from the browser on Windows,
> Brave and Edge. If something fails there, please
> [open an issue](https://github.com/bugragungoz/bbb-playback-enhancer/issues) with the text under **Log**.

<p align="center"><img src="docs/icon.svg" width="96" alt=""></p>

<h1 align="center">BBB Playback Enhancer</h1>
<p align="center"><b>Watch BigBlueButton recordings in a plain player and save them as MP4.</b></p>
<p align="center"><b>English</b> | <a href="README.tr.md">Türkçe</a></p>
<p align="center"><a href="https://github.com/bugragungoz/bbb-playback-enhancer/releases/latest/download/bbb-playback-enhancer.zip"><b>Download</b></a> · <a href="docs/MANUAL.md">User manual</a> · <a href="CHANGELOG.md">Changes</a></p>

![A recording with the control bar and the speed menu open](docs/screenshot-player.png)

This browser extension changes the page where a BigBlueButton recording plays: the slides fill the
window and one bar holds the controls. It works on addresses that contain `/playback/presentation/`.
The player runs on any system; downloads need Windows. Recordings that ask for a login can be played
but not downloaded.

## Features

- **Stage:** slides or the screen share fill the window; webcams and chat are hidden.
- **Speed:** 0.25x to 16x, from the bar or the keyboard.
- **Keyboard:** play, skip 10 seconds, volume, speed, mute and fullscreen each have a key.
- **Download:** saves slides, screen share and sound as MP4 in 1080p, 720p or 480p, without webcams.
- **Queue:** takes several links or a `.txt` file; one failed recording does not stop the others.
- **Background:** a download goes on when you close the extension window.
- **Themes:** 33 dark and light themes for the player and the extension window.

![Starting a recording, skipping ahead, choosing 1.5x and jumping to the screen share](docs/demo-player.gif)

| Download queue | Settings, with the Nord theme |
|---|---|
| ![Three links, the quality choice and the progress of the second recording](docs/screenshot-download.png) | ![The theme setting](docs/screenshot-settings.png) |

## Installation

1. [Download](https://github.com/bugragungoz/bbb-playback-enhancer/releases/latest/download/bbb-playback-enhancer.zip)
   the ZIP and unpack it to a folder that will stay there.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Choose **Load unpacked** and select the folder you unpacked, the one with `manifest.json` in it. The
   player works now. If you downloaded the source code instead, select its `extension` folder.
4. For downloads, install [Python 3.10 or newer](https://www.python.org/downloads/) with **Add
   python.exe to PATH** checked.
5. Run `host\bbb_dl_setup.bat`. It installs [bbb-dl](https://github.com/C0D3D3V/bbb-dl), the browser it
   uses and ffmpeg. It does not ask for administrator rights.

Videos are saved to `C:\croxz`. If you move the folder, load the extension and run the setup
again.

## How it was made

The code, tests and texts were written by AI, with Claude Code, at Buğra Güngöz's request.
Downloads are made by [bbb-dl](https://github.com/C0D3D3V/bbb-dl) by C0D3D3V, which uses
[ffmpeg](https://ffmpeg.org) and [Playwright](https://playwright.dev). Thanks to them and to
[BigBlueButton](https://bigbluebutton.org), which this project is not affiliated with.

## License

[MIT](LICENSE)
