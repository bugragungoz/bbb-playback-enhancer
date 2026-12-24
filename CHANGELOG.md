# Changelog

## 2.0.0 (not released)

The extension moved to `extension/` and has a new, fixed ID. **Updating from 1.x:** remove the old
extension, load the `extension` folder and run `host\bbb_dl_setup.bat` once.

### Fixed

- Player: the control bar covered the bottom of screen shares, and layers that BigBlueButton hides
  were forced visible.
- Player: it gave up when a recording took more than 10 seconds to load, and hid the page even when
  there was no video.
- Player: browser shortcuts such as Ctrl+F and Ctrl+0 also triggered player actions.
- Player: a recording title could inject HTML into the page.
- Download: cancelling could leave bbb-dl, ffmpeg and Chromium running, and a half-written video that
  the next attempt took for a finished one.
- Download: progress arrived in blocks and the encoding percentage was wrong.
- Download: Turkish titles could crash bbb-dl on Windows.
- Download: one failed recording stopped the whole batch, and links typed into the popup were lost
  when it closed.
- Setup: ffmpeg was never installed, and the user PATH was overwritten and could be cut off.

### Changed

- Single and batch downloads share one tab and one queue.
- The setup no longer asks for the extension ID and also registers Microsoft Edge.
- New design with 33 themes and no web fonts. The theme and the video quality are remembered.
- Links from a `.txt` file are added to the list instead of replacing it.
- The extension no longer asks for the downloads permission or access to
  all sites beyond the player pages.
- Python 3.10 or newer is required.
