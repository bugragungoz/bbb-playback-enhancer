// The extension in Chromium, together with the real host and a stand-in for bbb-dl (Linux only).
// Run: npm install --no-save playwright && node tests/extension.mjs [folder]

import assert from 'node:assert/strict';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = join(import.meta.dirname, '..');
const extension = resolve(process.argv[2] ?? join(root, 'extension'));
const id = /EXTENSION_ID = "(\w+)"/.exec(readFileSync(join(root, 'host/bbb_dl_host.py'), 'utf8'))[1];

// 60 s of silence, 8 kHz, 8 bit
const wav = Buffer.alloc(44 + 480000, 128);
wav.write('RIFF');
wav.writeUInt32LE(36 + 480000, 4);
wav.write('WAVEfmt ', 8);
wav.writeUInt32LE(16, 16);
[1, 1].forEach((v, i) => wav.writeUInt16LE(v, 20 + i * 2));
[8000, 8000].forEach((v, i) => wav.writeUInt32LE(v, 24 + i * 4));
[1, 8].forEach((v, i) => wav.writeUInt16LE(v, 32 + i * 2));
wav.write('data', 36);
wav.writeUInt32LE(480000, 40);

const server = createServer((request, response) => {
  if (request.url !== '/audio.wav') {
    response.setHeader('content-type', 'text/html');
    return response.end(readFileSync(join(root, 'tests/player.html')));
  }
  const from = Number(/bytes=(\d+)/.exec(request.headers.range)?.[1] ?? 0);
  response.writeHead(206, {
    'content-type': 'audio/wav',
    'accept-ranges': 'bytes',
    'content-range': `bytes ${from}-${wav.length - 1}/${wav.length}`,
  });
  response.end(wav.subarray(from));
});
await new Promise((done) => server.listen(0, done));
const recording = (name) => `http://localhost:${server.address().port}/playback/presentation/2.3/${name}`;

const profile = mkdtempSync(join(tmpdir(), 'bbbe-'));
const launcher = join(profile, 'host.sh');
for (const tool of ['ffmpeg', 'ffprobe']) writeFileSync(join(profile, tool), '', { mode: 0o755 });
writeFileSync(
  launcher,
  `#!/bin/sh
export PATH="${profile}:$PATH" PYTHONPATH="${root}/tests/fake:${root}/host" PYTHONDONTWRITEBYTECODE=1
exec python3 -c "import bbb_dl_host as host; host.OUTPUT_DIR = '${profile}/out'; host.main()"
`,
);
chmodSync(launcher, 0o755);

const context = await chromium.launchPersistentContext(profile, {
  channel: 'chromium',
  args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
});

try {
  const page = await context.newPage();
  const video = (key) => page.evaluate((k) => document.querySelector('#webcams video')[k], key);
  const press = async (key) => {
    await page.keyboard.press(key);
    await page.waitForTimeout(150);
  };

  await page.goto(recording('cafe'));
  assert.equal(await page.locator('.bbbe').count(), 0, 'the page is untouched while BBB loads');
  await page.waitForSelector('.bbbe-bar');
  await page.waitForFunction(() => document.querySelector('[data-el="end"]').textContent === '1:00');
  assert.notEqual(await page.title(), 'xss', 'the recording title is shown as text');
  assert.equal(await page.isVisible('#screenshare'), false, 'BBB decides what is on stage');
  assert.equal(await page.isVisible('.application'), false);

  await press('Space');
  assert.equal(await video('paused'), false);
  await press('Space');
  await press('5');
  assert.equal(await video('currentTime'), 30);
  await press('ArrowRight');
  assert.equal(await video('currentTime'), 40);
  await press('Control+0');
  assert.equal(await video('currentTime'), 40, 'browser shortcuts are left alone');
  await page.click('[data-act="rates"]');
  await page.click('[data-rate="2"]');
  await press('Shift+>');
  assert.equal(await video('playbackRate'), 2.5);
  console.log('player ok');

  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${id}/popup.html`);
  await popup.click('#tab-settings');
  for (const { id: theme, colors } of JSON.parse(readFileSync(join(extension, 'themes.json'), 'utf8'))) {
    await popup.selectOption('#theme', theme);
    await page.waitForFunction((t) => document.body.dataset.theme === t, theme);
    const probe = () => getComputedStyle(document.body).getPropertyValue('--accent');
    assert.equal(await page.evaluate(probe), colors.accent, `${theme} reaches the player`);
    assert.equal(await popup.evaluate(probe), colors.accent, `${theme} reaches the popup`);
  }
  await popup.selectOption('#theme', 'nord');
  await popup.click('#tab-download');
  await popup.click('#preset [value="480p"]');
  await popup.reload();
  assert.equal(await popup.inputValue('#theme'), 'nord', 'the theme is remembered');
  assert.equal(await popup.textContent('#preset [aria-pressed="true"]'), '480p', 'the quality is remembered');
  await page.reload();
  await page.waitForSelector('.bbbe[data-theme="nord"]');
  console.log('settings ok');

  await popup.click('#tab-download');
  const download = async (...names) => {
    await popup.fill('#urls', names.map((name) => `${recording(name)}?t=5s`).join('\n'));
    await popup.click('#start');
  };
  const message = async (text) => {
    await popup.locator('#message', { hasText: text }).waitFor({ timeout: 10000 });
  };

  await download('cafe');
  await message('host\\bbb_dl_setup.bat');

  mkdirSync(join(profile, 'NativeMessagingHosts'), { recursive: true });
  writeFileSync(
    join(profile, 'NativeMessagingHosts/com.bbbtool.downloader.json'),
    JSON.stringify({
      name: 'com.bbbtool.downloader',
      description: 'test',
      path: launcher,
      type: 'stdio',
      allowed_origins: [`chrome-extension://${id}/`],
    }),
  );
  await download('bad', 'cafe');
  await message('1 of 2 recordings saved');
  await download('dead');
  await popup.locator('#phase', { hasText: 'Adding the audio' }).waitFor();
  await popup.reload();
  assert.equal(await popup.textContent('#pct'), '50%', 'the job survives closing the popup');
  await popup.click('#cancel');
  await message('You cancelled the download.');
  console.log('downloads ok');
} finally {
  await context.close();
  server.close();
  rmSync(profile, { recursive: true, force: true });
}
