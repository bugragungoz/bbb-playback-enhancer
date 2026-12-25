// Replaces the BigBlueButton playback layout with a full-window stage and one control bar.
// BBB keeps slides, chat and screen share in sync with its webcam video (which also carries the
// audio), so that <video> element is the only thing controlled here.

(() => {
  const RATES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5, 6, 8, 10, 16];
  const SKIP = 10;
  const HIDE_AFTER = 3000;
  const DOUBLE_CLICK = 250;

  let video = null;
  let bar = null;
  let hideTimer;
  let clickTimer;
  let toastTimer;

  // ---- Player ----

  const findVideo = () => document.querySelector('#webcams video') ?? document.querySelector('video');

  function duration() {
    if (!video) return 0;
    if (Number.isFinite(video.duration)) return video.duration;
    // WebM files without a length in the header report Infinity
    return video.seekable.length ? video.seekable.end(video.seekable.length - 1) : 0;
  }

  const play = () => video.play().catch(() => {});
  const toggle = () => (video.paused ? play() : video.pause());
  const seek = (time) => (video.currentTime = Math.max(0, Math.min(time, duration())));

  function skip(seconds) {
    seek(video.currentTime + seconds);
    toast(`${seconds > 0 ? '+' : '-'}${Math.abs(seconds)} s`, 600);
  }

  function setVolume(volume) {
    video.volume = Math.max(0, Math.min(1, volume));
    video.muted = false;
  }

  function setRate(rate) {
    video.playbackRate = rate;
  }

  function stepRate(direction) {
    const now = video.playbackRate;
    const rate = direction > 0 ? RATES.find((r) => r > now) : RATES.findLast((r) => r < now);
    if (!rate) return;
    setRate(rate);
    toast(`${rate}x`, 600);
  }

  const toggleFullscreen = () =>
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {});

  function formatTime(seconds) {
    const s = Math.floor(seconds || 0);
    const pad = (n) => String(n).padStart(2, '0');
    const h = Math.floor(s / 3600);
    const m = Math.floor(s / 60) % 60;
    return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
  }

  const title = () =>
    document.querySelector('.top-bar .title')?.textContent.trim() || document.title.trim() || 'Recording';

  // ---- Control bar ----

  const icon = (name, path) =>
    `<svg data-icon="${name}" viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;

  const BAR = `
    <div class="bbbe-seek">
      <input type="range" data-el="seek" min="0" max="0" step="any" value="0" aria-label="Seek">
      <output data-el="tip" hidden></output>
    </div>
    <div class="bbbe-row">
      <button data-act="play" class="bbbe-play">
        ${icon('play', '<path d="M8 5.5v13l10.5-6.5z"/>')}${icon('pause', '<path d="M8.5 5.5v13M15.5 5.5v13"/>')}
      </button>
      <button data-act="back" title="Back 10 s (Left arrow)" aria-label="Back 10 seconds">
        ${icon('back', '<path d="M4 5v5h5M4.6 10a8 8 0 1 1-.4 4"/>')}
      </button>
      <button data-act="forward" title="Forward 10 s (Right arrow)" aria-label="Forward 10 seconds">
        ${icon('forward', '<path d="M20 5v5h-5M19.4 10a8 8 0 1 0 .4 4"/>')}
      </button>
      <button data-act="mute">
        ${icon('sound', '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>')}
        ${icon('muted', '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"/>')}
      </button>
      <input type="range" data-el="volume" min="0" max="1" step="0.05" aria-label="Volume">
      <span class="bbbe-time"><span data-el="now">0:00</span> / <span data-el="end">0:00</span></span>
      <span class="bbbe-title" data-el="title"></span>
      <button data-act="rates" class="bbbe-rate" title="Speed (&lt; and &gt;)" aria-haspopup="true" aria-expanded="false" data-el="rate">1x</button>
      <button data-act="fullscreen" title="Fullscreen (F)" aria-label="Fullscreen">
        ${icon('fullscreen', '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>')}
      </button>
      <button data-act="download" title="Download recording" aria-label="Download recording">
        ${icon('download', '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>')}
      </button>
    </div>
    <div class="bbbe-menu" data-el="menu" role="group" aria-label="Speed" hidden>
      ${RATES.map((r) => `<button data-rate="${r}">${r}x</button>`).join('')}
    </div>`;

  const el = (name) => bar.querySelector(`[data-el="${name}"]`);
  const fill = (input, share) => input.style.setProperty('--fill', `${share * 100}%`);

  const buttons = {
    play: toggle,
    back: () => skip(-SKIP),
    forward: () => skip(SKIP),
    mute: () => (video.muted = !video.muted),
    fullscreen: toggleFullscreen,
    rates: () => openMenu(el('menu').hidden),
    async download() {
      const reply = await chrome.runtime.sendMessage({ action: 'openDownload' }).catch(() => null);
      if (!reply?.ok) toast('This browser did not open the download window. Click the extension icon in the toolbar.', 5000);
    },
  };

  function openMenu(open) {
    el('menu').hidden = !open;
    el('rate').setAttribute('aria-expanded', open);
  }

  function createBar() {
    bar = document.createElement('div');
    bar.className = 'bbbe-bar';
    bar.innerHTML = BAR;
    document.body.append(bar);

    // Keep focus on the page after a mouse click, so Space still means play / pause
    bar.addEventListener('mousedown', (e) => e.target.closest('button') && e.preventDefault());
    bar.addEventListener('click', (e) => {
      const button = e.target.closest('button');
      if (button?.dataset.act) buttons[button.dataset.act]();
      if (button?.dataset.rate) {
        setRate(Number(button.dataset.rate));
        openMenu(false);
      }
    });

    const seekBar = el('seek');
    const tip = el('tip');
    seekBar.addEventListener('input', () => seek(Number(seekBar.value)));
    seekBar.addEventListener('pointermove', (e) => {
      const box = seekBar.getBoundingClientRect();
      const share = Math.max(0, Math.min(1, (e.clientX - box.left) / box.width));
      tip.textContent = formatTime(share * duration());
      tip.style.left = `${share * 100}%`;
      tip.hidden = false;
    });
    seekBar.addEventListener('pointerleave', () => (tip.hidden = true));
    el('volume').addEventListener('input', (e) => setVolume(Number(e.target.value)));

    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onStageClick);
    document.addEventListener('dblclick', onStageDoubleClick);
    document.addEventListener('mousemove', wakeBar);
    document.addEventListener('fullscreenchange', wakeBar);
  }

  function label(act, name, key) {
    const button = bar.querySelector(`[data-act="${act}"]`);
    button.title = `${name} (${key})`;
    button.setAttribute('aria-label', name);
  }

  function render() {
    const end = duration();
    const now = video.currentTime;
    const volume = video.muted ? 0 : video.volume;
    bar.dataset.paused = video.paused;
    bar.dataset.muted = volume === 0;
    label('play', video.paused ? 'Play' : 'Pause', 'Space');
    label('mute', volume ? 'Mute' : 'Unmute', 'M');
    el('now').textContent = formatTime(now);
    el('end').textContent = formatTime(end);
    el('seek').max = end;
    el('seek').value = now;
    el('seek').setAttribute('aria-valuetext', formatTime(now));
    fill(el('seek'), end ? now / end : 0);
    el('volume').value = volume;
    fill(el('volume'), volume);
    el('rate').textContent = `${video.playbackRate}x`;
    el('title').textContent = title();
    for (const b of el('menu').children) b.setAttribute('aria-pressed', Number(b.dataset.rate) === video.playbackRate);
  }

  function toast(text, ms) {
    let box = document.querySelector('.bbbe-toast');
    if (!box) {
      box = document.createElement('div');
      box.className = 'bbbe-toast';
      box.setAttribute('role', 'status');
      document.body.append(box);
    }
    box.textContent = text;
    box.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (box.hidden = true), ms);
  }

  // The bar hides only in fullscreen, while playing, after the mouse has rested
  function wakeBar() {
    document.body.classList.remove('bbbe-idle');
    clearTimeout(hideTimer);
    if (!document.fullscreenElement) return;
    hideTimer = setTimeout(() => {
      if (document.fullscreenElement && !video.paused && !bar.matches(':hover')) document.body.classList.add('bbbe-idle');
    }, HIDE_AFTER);
  }

  // ---- Input ----

  const onStage = (e) => e.target.closest?.('.top-content, .media, .presentation-wrapper, .screenshare-wrapper');

  function onStageClick(e) {
    if (!e.target.closest?.('[data-act="rates"], .bbbe-menu')) openMenu(false);
    if (!onStage(e)) return;
    clearTimeout(clickTimer);
    if (e.detail === 1) clickTimer = setTimeout(toggle, DOUBLE_CLICK);
  }

  function onStageDoubleClick(e) {
    if (!onStage(e)) return;
    clearTimeout(clickTimer);
    toggleFullscreen();
  }

  const KEYS = {
    ' ': toggle,
    k: toggle,
    arrowleft: () => skip(-SKIP),
    arrowright: () => skip(SKIP),
    arrowup: () => setVolume(video.volume + 0.1),
    arrowdown: () => setVolume(video.volume - 0.1),
    m: buttons.mute,
    f: toggleFullscreen,
    '<': () => stepRate(-1),
    ',': () => stepRate(-1),
    '>': () => stepRate(1),
    '.': () => stepRate(1),
    escape: () => openMenu(false),
  };

  function onKey(e) {
    if (e.ctrlKey || e.altKey || e.metaKey || e.defaultPrevented) return;
    const target = e.target;
    if (target.isContentEditable || target.matches?.('textarea, select, input:not([type="range"])')) return;
    if (e.key === ' ' && target.closest?.('button')) return; // the focused button handles it
    const digit = /^[0-9]$/.test(e.key);
    const action = digit ? () => seek((duration() * e.key) / 10) : KEYS[e.key.toLowerCase()];
    if (!action) return;
    e.preventDefault();
    action();
    wakeBar();
  }

  // ---- Popup ----

  const commands = {
    state: () => {},
    toggle,
    skip,
    seek,
    rate: setRate,
  };

  chrome.runtime.onMessage.addListener((msg, _sender, respond) => {
    const state = { url: location.href, ready: Boolean(video) };
    if (video && Object.hasOwn(commands, msg.command)) {
      commands[msg.command](msg.value);
      Object.assign(state, {
        title: title(),
        paused: video.paused,
        time: video.currentTime,
        duration: duration(),
        rate: video.playbackRate,
      });
    }
    respond(state);
  });

  // ---- Start ----

  // The player appears only after BBB has loaded its data, which can take any amount of time, and
  // React may replace the element later. The page is left alone until there is a video to control.
  function attach() {
    if (video?.isConnected) return;
    const found = findVideo();
    if (!found) return;
    video = found;
    if (!bar) createBar();
    document.body.classList.add('bbbe');
    document.body.dataset.theme = theme;
    for (const event of ['play', 'pause', 'timeupdate', 'seeking', 'durationchange', 'volumechange', 'ratechange']) {
      video.addEventListener(event, render);
    }
    render();
  }

  let theme = 'bugra';
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes.theme) return;
    theme = changes.theme.newValue;
    if (bar) document.body.dataset.theme = theme;
  });
  chrome.storage.local.get({ theme }).then((saved) => {
    theme = saved.theme;
    attach();
    setInterval(attach, 500);
  });
})();
