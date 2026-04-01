// Load ASCII banner + version + config from main process
Promise.all([
  window.electronAPI.getBanner(),
  window.electronAPI.getConfig(),
]).then(([{ ascii, version }, { workspace }]) => {
  document.getElementById('bannerAscii').textContent = ascii;
  document.getElementById('bannerVersion').textContent = `v${version}`;
  document.getElementById('workspaceInput').value = workspace;
});

const toggleBtn      = document.getElementById('toggleBtn');
const statusText     = document.getElementById('statusText');
const dot            = document.getElementById('dot');
const closeBtn       = document.getElementById('closeBtn');
const workspaceInput = document.getElementById('workspaceInput');
const levelBar       = document.getElementById('levelBar');

const THRESHOLD   = 0.15;   // lowered — was 0.25
const MIN_GAP_MS  = 100;
const MAX_GAP_MS  = 1500;
const DEBOUNCE_MS = 50;
const COOLDOWN_MS = 5000;

let active    = false;
let audioCtx  = null;
let stream    = null;
let processor = null;
let source    = null;
let silentGain = null;

let clapTimes       = [];
let lastClapTime    = 0;
let lastTriggerTime = 0;

// Voice recognition
let recognition = null;

const bannerAscii = document.getElementById('bannerAscii');

function setActive(val) {
  active = val;
  toggleBtn.textContent = val ? 'Desactivar' : 'Activar';
  toggleBtn.classList.toggle('active', val);
  dot.classList.toggle('active', val);
  statusText.textContent = val ? 'Escuchando...' : 'En reposo';
  statusText.classList.toggle('active', val);
  bannerAscii.classList.toggle('active-banner', val);
  if (!val) levelBar.style.width = '0%';
}

function canTrigger() {
  return Date.now() - lastTriggerTime >= COOLDOWN_MS;
}

function triggerClaudeClap(source = 'clap') {
  lastTriggerTime = Date.now();
  toggleBtn.classList.add('fire');
  setTimeout(() => toggleBtn.classList.remove('fire'), 400);
  statusText.textContent = source === 'voice' ? '¡Voz detectada!' : '¡Arrancando!';
  const openVideo  = document.getElementById('ytToggle').checked;
  const openClaude = document.getElementById('claudeToggle').checked;
  const autoAccept = document.getElementById('autoAcceptToggle').checked;
  window.electronAPI.doubleClap(openVideo, openClaude, autoAccept);
  setTimeout(() => { if (active) statusText.textContent = 'Escuchando...'; }, 2000);
}

function onClap() {
  const now = Date.now();
  if (now - lastClapTime < DEBOUNCE_MS) return;
  lastClapTime = now;

  clapTimes = clapTimes.filter(t => now - t <= MAX_GAP_MS + 100);
  clapTimes.push(now);

  if (clapTimes.length >= 2) {
    const diff = clapTimes[clapTimes.length - 1] - clapTimes[clapTimes.length - 2];
    if (diff >= MIN_GAP_MS && diff <= MAX_GAP_MS) {
      clapTimes = [];
      if (canTrigger()) triggerClaudeClap('clap');
    }
  }
}

async function startListening() {
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    audioCtx = new AudioContext();
    // Force resume — Chromium may start AudioContext in suspended state
    await audioCtx.resume();

    source    = audioCtx.createMediaStreamSource(stream);
    processor = audioCtx.createScriptProcessor(2048, 1, 1);
    // Silent gain node — processor must connect to destination to fire,
    // but we don't want to output audio to speakers
    silentGain = audioCtx.createGain();
    silentGain.gain.value = 0;

    processor.onaudioprocess = (e) => {
      if (!active) return;
      const data = e.inputBuffer.getChannelData(0);
      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
      const rms = Math.sqrt(sum / data.length);

      // Update level meter
      levelBar.style.width = Math.min(100, (rms / 0.4) * 100) + '%';
      levelBar.classList.toggle('peak', rms >= THRESHOLD);

      if (rms >= THRESHOLD) onClap();
    };

    source.connect(processor);
    processor.connect(silentGain);
    silentGain.connect(audioCtx.destination);
  } catch {
    statusText.textContent = 'Sin acceso al micrófono';
    setActive(false);
  }
}

function stopListening() {
  if (processor)  { processor.disconnect();  processor = null; }
  if (silentGain) { silentGain.disconnect(); silentGain = null; }
  if (source)     { source.disconnect();     source = null; }
  if (stream)     { stream.getTracks().forEach(t => t.stop()); stream = null; }
  if (audioCtx)   { audioCtx.close();        audioCtx = null; }
}

// ── Voice recognition ─────────────────────────────────────────────────────

function startVoiceRecognition() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return;

  recognition = new SR();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = 'es-ES';

  recognition.onresult = (event) => {
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const text = event.results[i][0].transcript.toLowerCase();
      // Catch "claude", "clod", "claud", "cloud" (common misrecognitions)
      if (/clau[d]?[e]?|clod|cloud claude/.test(text)) {
        if (canTrigger()) triggerClaudeClap('voice');
        break;
      }
    }
  };

  recognition.onerror = (e) => {
    if (e.error === 'not-allowed') {
      document.getElementById('voiceToggle').checked = false;
    }
  };

  // Auto-restart on end while still active
  recognition.onend = () => {
    if (active && document.getElementById('voiceToggle').checked) {
      try { recognition.start(); } catch {}
    }
  };

  try { recognition.start(); } catch {}
}

function stopVoiceRecognition() {
  if (recognition) { try { recognition.stop(); } catch {} recognition = null; }
}

document.getElementById('voiceToggle').addEventListener('change', (e) => {
  if (!active) return;
  if (e.target.checked) startVoiceRecognition();
  else stopVoiceRecognition();
});

// ── Main toggle ───────────────────────────────────────────────────────────

toggleBtn.addEventListener('click', async () => {
  if (!active) {
    setActive(true);
    await startListening();
    if (document.getElementById('voiceToggle').checked) startVoiceRecognition();
  } else {
    setActive(false);
    stopListening();
    stopVoiceRecognition();
  }
});

// ── Workspace input ───────────────────────────────────────────────────────

workspaceInput.addEventListener('blur', () => {
  window.electronAPI.setWorkspace(workspaceInput.value);
});
workspaceInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') workspaceInput.blur();
});

closeBtn.addEventListener('click', () => {
  stopListening();
  stopVoiceRecognition();
  window.electronAPI.closeApp();
});
