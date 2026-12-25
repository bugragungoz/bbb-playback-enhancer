// Runs the download queue. The job lives in chrome.storage.session, so the popup can close and
// reopen at any time and only has to render what is stored there.

const HOST = 'com.bbbtool.downloader';
const MAX_LOG = 300;

let job = null;
let port = null;

const restored = chrome.storage.session.get('job').then(({ job: saved }) => {
  job = saved ?? null;
  // An open port keeps this worker alive, so an active job found at startup has lost its helper.
  if (job?.active) finish('The browser stopped the download. Start it again to continue.');
});

const save = () => chrome.storage.session.set({ job });

function log(text) {
  job.log.push(text);
  if (job.log.length > MAX_LOG) job.log.shift();
}

function finish(error) {
  port?.disconnect();
  port = null;
  const total = job.urls.length;
  const saved = job.results.filter((r) => r.ok).length;
  job.active = false;
  job.ok = !error && saved === total;
  job.phase = job.ok ? 'Done' : 'Stopped';
  if (error) job.message = error;
  else if (total === 1) job.message = job.results[0].text;
  else if (job.ok) job.message = `${total} recordings saved.`;
  else {
    job.phase = 'Done with errors';
    job.message = `${saved} of ${total} recordings saved. Failed:\n${job.results
      .filter((r) => !r.ok)
      .map((r) => `${r.url}\n${r.text}`)
      .join('\n')}`;
  }
  if (job.ok) job.pct = 100;
  save();
}

function next() {
  const index = job.results.length;
  if (index === job.urls.length) return finish();
  const url = job.urls[index];
  Object.assign(job, { phase: 'Starting', pct: 0, detail: '' });
  save();

  // One helper process per recording. Listeners ignore ports that are no longer current.
  const current = chrome.runtime.connectNative(HOST);
  port = current;
  current.onMessage.addListener((msg) => {
    if (port !== current) return;
    if (msg.type === 'phase') Object.assign(job, { phase: msg.text, pct: 0, detail: '' });
    else if (msg.type === 'progress') Object.assign(job, { pct: msg.pct ?? job.pct, detail: msg.text });
    else if (msg.type === 'log') log(msg.text);
    else if (msg.type === 'done') {
      port = null;
      current.disconnect();
      log(msg.text);
      job.results.push({ url, ok: msg.ok, text: msg.text });
      return next();
    }
    save();
  });
  current.onDisconnect.addListener(() => {
    const reason = chrome.runtime.lastError?.message ?? '';
    if (port !== current) return;
    port = null;
    finish(
      /not found|forbidden/i.test(reason)
        ? 'The download helper is not installed. Run host\\bbb_dl_setup.bat, then try again.'
        : `The download helper stopped. Start the download again. ${reason}`,
    );
  });
  current.postMessage({ action: 'download', url, preset: job.preset });
}

const actions = {
  start({ urls, preset }) {
    if (job?.active || !urls?.length) return;
    job = { active: true, ok: false, urls, preset, results: [], phase: '', pct: 0, detail: '', log: [], message: '' };
    next();
  },
  cancel() {
    if (job?.active) finish('You cancelled the download.');
  },
  async openDownload() {
    await chrome.storage.session.set({ tab: 'download' });
    try {
      await chrome.action.openPopup();
      return true;
    } catch {
      return false; // Chromium before 127, or no focused window
    }
  },
};

chrome.runtime.onMessage.addListener((msg, _sender, respond) => {
  const action = Object.hasOwn(actions, msg.action) && actions[msg.action];
  if (!action) return;
  restored.then(() => action(msg)).then((result) => respond({ ok: result !== false }));
  return true;
});
