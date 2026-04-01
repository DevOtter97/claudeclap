# Changelog

## [1.9.3] - 2026-04-01

### Added
- Toggle **Auto-aceptar prompts**: cuando está desactivado, Claude Code arranca sin inyectar Enters automáticos para que el usuario pueda configurar lo que quiera.
- Input de **Workspace**: campo de texto editable que muestra y guarda la ruta del workspace. Se persiste en `config.json` y se recuerda en el siguiente arranque.

### Changed
- Timings del auto-accept reducidos: 3000ms → 1500ms (primer Enter) y 2000ms → 800ms (segundo Enter).
- Ventana redimensionada de 270px a 340px de alto para acomodar los nuevos controles.
- `generateLauncher(workspace, autoAccept)` refactorizada como función reutilizable; se regenera en cada double-clap con los valores actuales.

## [1.9.2] - 2026-04-01

### Changed
- Removed `--dangerously-skip-permissions` flag — Claude Code now runs normally without bypass mode.
- Simplified auto-Enter sequence to two Enters (workspace trust + MCP prompt) without bypass warning handling.

### Fixed
- Taskbar icon now shows correctly from startup: replaced async SVG→PNG offscreen render with synchronous pure-Node.js PNG generator. Icon passed to `BrowserWindow` constructor directly.
- Added `app.setAppUserModelId()` for correct Windows taskbar behavior.

## [1.9.1] - 2026-04-01

### Fixed
- Auto-accept trust prompt via `WriteConsoleInput` Windows API. Enter is now injected directly into the console input buffer 3 seconds after Claude Code launches — no window focus required. Previous approach (`WScript.Shell.AppActivate`) returned `False` and never worked.

---

## [1.9.0] - 2026-03-31

### Added
- Custom SVG icon (two clapping hands on dark background) converted to PNG via an offscreen `BrowserWindow` + `capturePage()` and applied to both the window and the app.
- Toggle to enable/disable opening Claude Code on clap.

### Fixed
- Wired `buildAndSetIcon()` in `app.whenReady()` — previously written but never called.
- Removed stale `APP_ICON` / `buildIcon()` (green circle) references.

---

## [1.8.0] - 2026-03-31

### Added
- PowerShell launcher (`_claudeclap.ps1` + `_claudeclap.bat`) spawned in a new visible window via `cmd /c start`.
- Auto-Enter simulation using `Register-ObjectEvent` + `WScript.Shell.SendKeys` to bypass Claude Code workspace trust prompt (later replaced in 1.9.1).
- Toggle to enable/disable opening the YouTube video on clap.
- SVG logo in titlebar (hand path element, replaces emoji).

### Fixed
- Duplicate YouTube video: old hardcoded URL (`fdwonvLzrHo`) was still firing alongside the correct one (`qRrElw4TSB4`). Removed all references to the old URL.
- Clap cooldown: added 5-second cooldown in both renderer (`lastTriggerTime`) and main process (`TRIGGER_COOLDOWN_MS`) to prevent multiple simultaneous triggers.

---

## [1.7.0] - 2026-03-31

### Added
- Figlet ASCII banner in the app footer (`<pre id="bannerAscii">`), loaded via `get-banner` IPC at startup.
- Version label next to banner, styled at 14px bold.
- `bannerAscii` glows green when listening is active (`active-banner` CSS class).
- `postinstall.js`: prints figlet banner + version + usage hint after `npm install`.

---

## [1.6.0] - 2026-03-31

### Added
- `claudeclap s` and `claudeclap start` as aliases for launching the app (in addition to plain `claudeclap`).
- `cli.js` prints figlet banner in terminal before spawning Electron.

---

## [1.5.0] - 2026-03-31

### Changed
- Improved UI contrast: background changed from `#0a0a0a` to `#111318`, titlebar to `#0c0e13`.
- Window size increased to 420×270.
- Inactive button border changed from near-black to `#374151` for visibility.
- Green accent color standardized to `#4ade80`.

---

## [1.4.0] - 2026-03-31

### Added
- `config.json` support: `app_path`, `workspace`, `youtube_url`, `threshold` are all configurable.
- `resolveClaude()`: auto-detects `claude.exe` across common Windows paths (`LOCALAPPDATA`, `~/.local/bin`, `where claude`).

---

## [1.3.0] - 2026-03-31

### Added
- Electron frameless window (`frame: false`, `alwaysOnTop: true`, `resizable: false`).
- Draggable titlebar (`-webkit-app-region: drag`).
- Close button via `close-app` IPC.
- `contextIsolation: true` + `preload.js` exposing `electronAPI` to the renderer.

---

## [1.2.0] - 2026-03-31

### Added
- Web Audio API clap detection in the renderer: `getUserMedia` → `ScriptProcessorNode` → RMS amplitude threshold (`THRESHOLD = 0.25`).
- Double-clap logic: two consecutive peaks within 100–1500ms window triggers the action.
- Debounce (50ms) to avoid counting one clap as multiple events.
- Activate/Deactivate toggle; status dot + text update live.

---

## [1.1.0] - 2026-03-30

### Added
- Opens Claude Code in a new PowerShell window (detached, not blocking the main process).
- Opens YouTube video via `shell.openExternal`.
- Workspace auto-initialized with `git init` at `~/ClaudeWorkspace` so Claude skips the project scan warning.

---

## [1.0.0] - 2026-03-30

### Added
- Initial release: Electron app that detects two claps via microphone and opens Claude Code + a YouTube video.
- Python prototype (`src/detector.py`, `src/launcher.py`, `src/video.py`) with 10 passing unit tests (kept but superseded by Electron).
