const RATES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5, 6, 8, 10, 16];
// The links bbb-dl accepts; anything after the recording id (such as ?t=5m) is dropped
const RECORDING = /^https?:\/\/[^/\s]+\/playback\/presentation\/[\d.]+\/(?:playback\.html\?\S*?meetingId=)?[0-9a-f-]+/;

const $ = (id) => document.getElementById(id);
const session = chrome.storage.session;
const settings = chrome.storage.local;

function formatTime(seconds) {
  const s = Math.floor(seconds || 0);
  const pad = (n) => String(n).padStart(2, '0');
  const h = Math.floor(s / 3600);
  const m = Math.floor(s / 60) % 60;
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
}

// ---- Tabs ----

function show(name) {
  for (const id of ['player', 'download', 'settings']) {
    $(id).hidden = id !== name;
    $(`tab-${id}`).setAttribute('aria-selected', id === name);
  }
}

$('tab-player').onclick = () => show('player');
$('tab-download').onclick = () => show('download');
$('tab-settings').onclick = () => show('settings');

// ---- Player ----

let tabId;

async function send(command, value) {
  // Fails on pages without the content script
  const state = await chrome.tabs.sendMessage(tabId, { command, value }).catch(() => null);
  $('controls').hidden = !state?.ready;
  $('empty').hidden = Boolean(state?.ready);
  if (!state?.ready) return state;
  $('title').textContent = state.title;
  $('now').textContent = formatTime(state.time);
  $('end').textContent = formatTime(state.duration);
  $('seek').max = state.duration;
  $('seek').value = state.time;
  $('play').textContent = state.paused ? 'Play' : 'Pause';
  if (document.activeElement !== $('rate')) $('rate').value = state.rate;
  return state;
}

for (const rate of RATES) $('rate').add(new Option(`${rate}x`, rate));
$('play').onclick = () => send('toggle');
$('back').onclick = () => send('skip', -10);
$('forward').onclick = () => send('skip', 10);
$('seek').oninput = (e) => send('seek', Number(e.target.value));
$('rate').onchange = (e) => {
  e.target.blur();
  send('rate', Number(e.target.value));
};

// ---- Download ----

function setPreset(preset) {
  for (const b of $('preset').children) b.setAttribute('aria-pressed', b.value === preset);
}

$('preset').onclick = (e) => {
  if (!e.target.value) return;
  setPreset(e.target.value);
  settings.set({ preset: e.target.value });
};

const saveDraft = () => session.set({ draft: $('urls').value });

function showError(text) {
  $('error').textContent = text;
  $('error').hidden = !text;
}

function renderJob(job) {
  $('start').hidden = Boolean(job?.active);
  $('cancel').hidden = !job?.active;
  $('job').hidden = !job;
  if (!job) return;
  const { length: total } = job.urls;
  const position = job.active && total > 1 ? `${job.results.length + 1} of ${total}: ` : '';
  $('phase').textContent = position + job.phase;
  $('pct').textContent = `${job.pct}%`;
  $('bar').value = job.pct;
  $('detail').textContent = job.active ? job.detail : '';
  $('message').textContent = job.message;
  $('message').className = job.ok ? 'ok' : 'warn';
  $('log').textContent = job.log.join('\n');
  $('log').scrollTop = $('log').scrollHeight;
}

$('urls').oninput = saveDraft;
$('file-button').onclick = () => $('file').click();
$('file').onchange = async (e) => {
  const text = await e.target.files[0].text();
  $('urls').value = `${$('urls').value}\n${text}`.split(/[\s,;]+/).filter(Boolean).join('\n');
  e.target.value = '';
  saveDraft();
};

$('start').onclick = async () => {
  const lines = $('urls').value.split(/[\s,;]+/).filter(Boolean);
  const bad = lines.filter((line) => !RECORDING.test(line));
  if (!lines.length) return showError('There is no link to download. Paste at least one recording link.');
  if (bad.length) return showError(`This is not a BigBlueButton recording link: ${bad[0]}\nCopy the address from the page where the recording plays.`);
  showError('');
  const urls = [...new Set(lines.map((line) => line.match(RECORDING)[0]))];
  await chrome.runtime.sendMessage({ action: 'start', urls, preset: $('preset').querySelector('[aria-pressed="true"]').value });
  session.remove('draft');
};
$('cancel').onclick = () => chrome.runtime.sendMessage({ action: 'cancel' });

session.onChanged.addListener((changes) => {
  if (changes.job) renderJob(changes.job.newValue);
});

// ---- Settings ----

async function loadSettings() {
  const [saved, themes] = await Promise.all([
    settings.get({ theme: 'bugra', preset: '720p' }),
    fetch('themes.json').then((response) => response.json()),
  ]);
  for (const { id, name } of themes) $('theme').add(new Option(name, id));
  $('theme').value = saved.theme;
  document.documentElement.dataset.theme = saved.theme;
  setPreset(saved.preset);
}

$('theme').onchange = (e) => {
  document.documentElement.dataset.theme = e.target.value;
  settings.set({ theme: e.target.value });
};
$('version').textContent = `Version ${chrome.runtime.getManifest().version}`;

// ---- Start ----

(async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  tabId = tab?.id;
  const [state, saved] = await Promise.all([send('state'), session.get(['job', 'draft', 'tab']), loadSettings()]);
  session.remove('tab');
  $('urls').value = saved.draft || state?.url || '';
  renderJob(saved.job);
  show(saved.tab === 'download' || saved.job?.active || !state?.ready ? 'download' : 'player');
  setInterval(() => send('state'), 500);
})();
