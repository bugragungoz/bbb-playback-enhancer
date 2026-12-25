# Development

- `extension/`: plain JavaScript, no build step. `themes.css` and `themes.json` are copied unchanged
  from the shared theme set; do not edit them here. Other CSS files use only their color names.
- `host/`: the native messaging helper in one Python file, and the Windows setup.
- The `key` in `manifest.json` fixes the extension ID that the helper accepts.

```bash
python -m unittest discover tests
npm install --no-save playwright && npx playwright install chromium
node tests/extension.mjs   # Linux; uses a stand-in for bbb-dl
```

## Release

`tools/package.sh` writes `bbb-playback-enhancer.zip` from the last commit: the extension at the top, so
the unpacked folder can be loaded as it is, and `host/` next to it. Attach it to the release under
that name; the README links to it.

## CI

CI runs both test suites, and on Windows also the setup script.

Pictures: `docs/screenshot-*.png` at 2x. `docs/demo-*.gif` at 1000 px and 10 fps, 10 to 15 s, under
2 MB. Use sample recordings only.
