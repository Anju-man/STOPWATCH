// Simple PWA stopwatch with persistence (localStorage) and visibility handling.
const display = document.getElementById('display');
const startBtn = document.getElementById('start');
const pauseBtn = document.getElementById('pause');
const lapBtn = document.getElementById('lap');
const resetBtn = document.getElementById('reset');
const lapsEl = document.getElementById('laps');

let rafId = null;
let running = false;
let startTimestamp = 0;
let elapsedBefore = 0;
let laps = [];

function format(ms) {
  const hours = Math.floor(ms / 3600000);
  const minutes = Math.floor((ms % 3600000) / 60000);
  const seconds = Math.floor((ms % 60000) / 1000);
  const millis = Math.floor(ms % 1000);
  return `${String(hours).padStart(2,'0')}:${String(minutes).padStart(2,'0')}:${String(seconds).padStart(2,'0')}.${String(millis).padStart(3,'0')}`;
}

function saveState() {
  const state = { running, startTimestamp, elapsedBefore, laps };
  localStorage.setItem('stopwatch-state', JSON.stringify(state));
}

function loadState() {
  try {
    const raw = localStorage.getItem('stopwatch-state');
    if (!raw) return;
    const s = JSON.parse(raw);
    running = !!s.running;
    startTimestamp = s.startTimestamp || 0;
    elapsedBefore = s.elapsedBefore || 0;
    laps = Array.isArray(s.laps) ? s.laps : [];
  } catch (e) { console.warn('Failed to load state', e); }
}

function renderLaps() {
  lapsEl.innerHTML = '';
  for (let i = laps.length - 1; i >= 0; i--) {
    const li = document.createElement('li');
    li.textContent = `${laps.length - i}. ${format(laps[i])}`;
    lapsEl.appendChild(li);
  }
}

function updateButtons() {
  startBtn.disabled = running;
  pauseBtn.disabled = !running;
  lapBtn.disabled = !running;
  resetBtn.disabled = !running && (elapsedBefore === 0 && laps.length === 0);
}

function getElapsed() {
  if (running) {
    return elapsedBefore + (Date.now() - startTimestamp);
  } else {
    return elapsedBefore;
  }
}

function tick() {
  display.textContent = format(getElapsed());
  rafId = requestAnimationFrame(tick);
}

startBtn.addEventListener('click', () => {
  if (running) return;
  running = true;
  startTimestamp = Date.now();
  saveState();
  updateButtons();
  cancelAnimationFrame(rafId);
  rafId = requestAnimationFrame(tick);
});

pauseBtn.addEventListener('click', () => {
  if (!running) return;
  running = false;
  elapsedBefore = elapsedBefore + (Date.now() - startTimestamp);
  startTimestamp = 0;
  saveState();
  updateButtons();
  cancelAnimationFrame(rafId);
  display.textContent = format(getElapsed());
});

resetBtn.addEventListener('click', () => {
  running = false;
  startTimestamp = 0;
  elapsedBefore = 0;
  laps = [];
  saveState();
  updateButtons();
  cancelAnimationFrame(rafId);
  display.textContent = format(0);
  renderLaps();
});

lapBtn.addEventListener('click', () => {
  const elapsed = getElapsed();
  laps.push(elapsed);
  saveState();
  renderLaps();
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    if (running) { cancelAnimationFrame(rafId); rafId = requestAnimationFrame(tick); }
    else { display.textContent = format(getElapsed()); }
  } else {
    cancelAnimationFrame(rafId);
  }
});

loadState();
renderLaps();
updateButtons();
display.textContent = format(getElapsed());
if (running) rafId = requestAnimationFrame(tick);

// Register service worker (relative path)
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(err => {
    console.warn('SW registration failed', err);
  });
}
