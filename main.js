const { app, BrowserWindow, ipcMain, shell, session, nativeImage } = require('electron');
const zlib = require('zlib');
const figlet = require('figlet');
const { spawn, spawnSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');

// Config
const configPath = path.join(__dirname, 'config.json');
const config = fs.existsSync(configPath) ? JSON.parse(fs.readFileSync(configPath, 'utf8')) : {};

function saveConfig(updates) {
  const current = fs.existsSync(configPath) ? JSON.parse(fs.readFileSync(configPath, 'utf8')) : {};
  fs.writeFileSync(configPath, JSON.stringify({ ...current, ...updates }, null, 2), 'utf8');
}

function resolveClaude(customPath) {
  if (customPath && fs.existsSync(customPath)) return customPath;
  const { execSync } = require('child_process');
  const candidates = [
    path.join(process.env.LOCALAPPDATA || '', 'Programs', 'claude', 'claude.exe'),
    path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Claude', 'claude.exe'),
    path.join(os.homedir(), '.local', 'bin', 'claude'),
    '/usr/local/bin/claude',
  ];
  for (const c of candidates) if (fs.existsSync(c)) return c;
  try {
    const found = execSync(
      process.platform === 'win32' ? 'where claude' : 'which claude',
      { encoding: 'utf8' }
    ).trim().split('\n')[0];
    if (found) return found;
  } catch {}
  return 'claude';
}

const CLAUDE_PATH = resolveClaude(config.app_path);
const YOUTUBE_URL = config.youtube_url || 'https://www.youtube.com/watch?v=qRrElw4TSB4';

let currentWorkspace = config.workspace || path.join(os.homedir(), 'ClaudeWorkspace');

function ensureWorkspace(ws) {
  if (!fs.existsSync(path.join(ws, '.git'))) {
    fs.mkdirSync(ws, { recursive: true });
    spawnSync('git', ['init'], { cwd: ws, stdio: 'ignore' });
  }
}

ensureWorkspace(currentWorkspace);

// Generate PS1 + BAT launcher in the given workspace.
// autoAccept=true injects Enters to bypass trust/MCP prompts automatically.
function generateLauncher(workspace, autoAccept) {
  const ps1Path = path.join(workspace, '_claudeclap.ps1');
  const batPath = path.join(workspace, '_claudeclap.bat');

  const ps1 = `Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using System.Threading;

public class ConInput {
    [DllImport("kernel32.dll", SetLastError=true)]
    public static extern IntPtr GetStdHandle(int nStdHandle);

    [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)]
    public struct KEY_EVENT_RECORD {
        public bool bKeyDown;
        public ushort wRepeatCount;
        public ushort wVirtualKeyCode;
        public ushort wVirtualScanCode;
        public char UnicodeChar;
        public uint dwControlKeyState;
    }

    [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)]
    public struct INPUT_RECORD {
        public ushort EventType;
        public KEY_EVENT_RECORD KeyEvent;
    }

    [DllImport("kernel32.dll", CharSet=CharSet.Unicode, SetLastError=true)]
    public static extern bool WriteConsoleInput(IntPtr hConsoleInput, INPUT_RECORD[] lpBuffer, uint nLength, out uint lpNumberOfEventsWritten);

    static void Send(IntPtr h, ushort vk, ushort scan, char ch, uint ctrl) {
        var recs = new INPUT_RECORD[2];
        recs[0].EventType = 1; recs[0].KeyEvent.bKeyDown = true;
        recs[0].KeyEvent.wRepeatCount = 1; recs[0].KeyEvent.wVirtualKeyCode = vk;
        recs[0].KeyEvent.wVirtualScanCode = scan; recs[0].KeyEvent.UnicodeChar = ch;
        recs[0].KeyEvent.dwControlKeyState = ctrl;
        recs[1].EventType = 1; recs[1].KeyEvent.bKeyDown = false;
        recs[1].KeyEvent.wRepeatCount = 1; recs[1].KeyEvent.wVirtualKeyCode = vk;
        recs[1].KeyEvent.wVirtualScanCode = scan; recs[1].KeyEvent.UnicodeChar = ch;
        recs[1].KeyEvent.dwControlKeyState = ctrl;
        uint w; WriteConsoleInput(h, recs, 2, out w);
    }

    public static void ScheduleSequence() {
        ThreadPool.QueueUserWorkItem(state => {
            var h = GetStdHandle(-10);
            Thread.Sleep(1500);
            Send(h, 0x0D, 0x1C, '\\r', 0);
            Thread.Sleep(800);
            Send(h, 0x0D, 0x1C, '\\r', 0);
        });
    }
}
'@

${autoAccept ? '[ConInput]::ScheduleSequence()' : '# auto-accept disabled — prompts handled manually'}
& '${CLAUDE_PATH.replace(/'/g, "''")}' `;

  fs.writeFileSync(ps1Path, ps1, 'utf8');
  fs.writeFileSync(
    batPath,
    `@echo off\r\ncd /d "${workspace}"\r\npowershell -NoExit -ExecutionPolicy Bypass -File "${ps1Path}"\r\n`,
    'utf8'
  );
  return batPath;
}

generateLauncher(currentWorkspace, true);

// Pure-Node.js 64x64 PNG icon: two clapping hands (green on dark background)
function buildIconSync() {
  const W = 64, H = 64;
  const BG = [0x11, 0x13, 0x18];
  const GR = [0x4a, 0xde, 0x80];

  function isGreen(x, y) {
    const lh = (
      (x >= 8  && x < 12 && y >= 14 && y < 30) ||
      (x >= 13 && x < 17 && y >= 12 && y < 30) ||
      (x >= 18 && x < 22 && y >= 14 && y < 30) ||
      (x >= 23 && x < 27 && y >= 17 && y < 30) ||
      (x >= 8  && x < 28 && y >= 28 && y < 36)
    );
    const rx = 63 - x;
    const rh = (
      (rx >= 8  && rx < 12 && y >= 14 && y < 30) ||
      (rx >= 13 && rx < 17 && y >= 12 && y < 30) ||
      (rx >= 18 && rx < 22 && y >= 14 && y < 30) ||
      (rx >= 23 && rx < 27 && y >= 17 && y < 30) ||
      (rx >= 8  && rx < 28 && y >= 28 && y < 36)
    );
    return lh || rh;
  }

  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    for (let x = 0; x < W; x++) {
      const i = y * (1 + W * 3) + 1 + x * 3;
      const c = isGreen(x, y) ? GR : BG;
      raw[i] = c[0]; raw[i + 1] = c[1]; raw[i + 2] = c[2];
    }
  }

  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let j = 0; j < 8; j++) c = (c & 1) ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      t[i] = c;
    }
    return t;
  })();
  const crc32 = buf => {
    let c = 0xFFFFFFFF;
    for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  };
  const chunk = (type, data) => {
    const t = Buffer.from(type, 'ascii');
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])));
    return Buffer.concat([len, t, data, crc]);
  };

  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2;
  const idat = chunk('IDAT', zlib.deflateSync(raw));
  return Buffer.concat([sig, chunk('IHDR', ihdr), idat, chunk('IEND', Buffer.alloc(0))]);
}

const { version } = require('./package.json');
const ASCII_BANNER = figlet.textSync('CLAUDECLAP', { font: 'Small' });

let win;
let lastTrigger = 0;
const TRIGGER_COOLDOWN_MS = 5000;

app.whenReady().then(() => {
  const allowed = new Set(['media', 'speech', 'microphone']);
  session.defaultSession.setPermissionRequestHandler((wc, permission, cb) => cb(allowed.has(permission)));
  session.defaultSession.setPermissionCheckHandler((wc, permission) => allowed.has(permission));

  app.setAppUserModelId('com.sergioramosv.claudeclap');

  const iconPng = buildIconSync();
  const icon = nativeImage.createFromBuffer(iconPng);

  win = new BrowserWindow({
    width: 420,
    height: 390,
    frame: false,
    alwaysOnTop: true,
    resizable: false,
    transparent: false,
    skipTaskbar: false,
    icon,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.center();
});

ipcMain.on('double-clap', (event, { openVideo, openClaude, autoAccept }) => {
  const now = Date.now();
  if (now - lastTrigger < TRIGGER_COOLDOWN_MS) return;
  lastTrigger = now;

  if (openClaude) {
    const batPath = generateLauncher(currentWorkspace, autoAccept);
    spawn('cmd', ['/c', 'start', 'Claude Code', batPath], {
      detached: true,
      stdio: 'ignore',
      shell: false,
    }).unref();
  }

  if (openVideo) shell.openExternal(YOUTUBE_URL);
});

ipcMain.handle('get-config', () => ({ workspace: currentWorkspace }));

ipcMain.on('set-workspace', (event, ws) => {
  if (!ws || !ws.trim()) return;
  currentWorkspace = ws.trim();
  ensureWorkspace(currentWorkspace);
  saveConfig({ workspace: currentWorkspace });
});

ipcMain.handle('get-banner', () => ({ ascii: ASCII_BANNER, version }));
ipcMain.on('close-app', () => app.quit());
app.on('window-all-closed', () => app.quit());
