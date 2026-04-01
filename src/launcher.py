import os
import subprocess
import shutil


CLAUDE_CANDIDATES = [
    "claude",
    os.path.expandvars(r"%LOCALAPPDATA%\Programs\claude\claude.exe"),
    os.path.expandvars(r"%LOCALAPPDATA%\Programs\Claude\claude.exe"),
]

CODEX_CANDIDATES = [
    "codex",
    os.path.expandvars(r"%LOCALAPPDATA%\Programs\codex\codex.exe"),
]


class AppLauncher:
    def __init__(self, app="claude", app_path=""):
        self.app = app
        self.app_path = app_path

    def _resolve_path(self):
        if self.app_path and os.path.isfile(self.app_path):
            return self.app_path

        candidates = CODEX_CANDIDATES if self.app == "codex" else CLAUDE_CANDIDATES

        for candidate in candidates:
            if shutil.which(candidate):
                return candidate
            if os.path.isfile(candidate):
                return candidate

        return None

    def launch(self):
        path = self._resolve_path()
        if not path:
            print(f"[ClaudeClap] No se encontro '{self.app}'. Asegurate de tenerlo instalado o configura 'app_path' en config.json.")
            return

        try:
            # Spawn a new PowerShell window so Claude doesn't run in the same terminal
            subprocess.Popen(
                ["powershell", "-NoExit", "-Command", f"{path} --dangerously-skip-permissions"],
                creationflags=subprocess.CREATE_NEW_CONSOLE,
            )
            print(f"[ClaudeClap] Abriendo {self.app} en nueva PowerShell...")
        except Exception as e:
            print(f"[ClaudeClap] Error al abrir {self.app}: {e}")
