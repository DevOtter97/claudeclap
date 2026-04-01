import argparse
import json
import os
import sys
import time

from src.detector import ClapDetector
from src.launcher import AppLauncher
from src.video import VideoPlayer
from src.greeter import Greeter, print_banner

DEFAULT_CONFIG = {
    "threshold": 0.3,
    "min_gap_ms": 100,
    "max_gap_ms": 1500,
    "app": "claude",
    "app_path": "",
    "youtube_url": "https://www.youtube.com/watch?v=qRrElw4TSB4",
    "message": "Hola Claude, vamos a empezar a trabajar",
}


def load_config(path="config.json"):
    config = DEFAULT_CONFIG.copy()
    if path and os.path.isfile(path):
        with open(path, "r", encoding="utf-8") as f:
            overrides = json.load(f)
        config.update(overrides)
    return config


def main():
    parser = argparse.ArgumentParser(
        description="ClaudeClap - Abre Claude Code con dos palmadas."
    )
    parser.add_argument("--config", default="config.json", help="Ruta al archivo de configuracion (default: config.json)")
    parser.add_argument("--threshold", type=float, help="Umbral de amplitud RMS para detectar palmada (0.0-1.0)")
    parser.add_argument("--app", choices=["claude", "codex", "custom"], help="App a abrir: claude, codex o custom")
    args = parser.parse_args()

    config = load_config(args.config)

    if args.threshold is not None:
        config["threshold"] = args.threshold
    if args.app is not None:
        config["app"] = args.app

    greeter = Greeter(message=config["message"])
    launcher = AppLauncher(app=config["app"], app_path=config["app_path"])
    video = VideoPlayer(url=config["youtube_url"])

    def on_double_clap():
        greeter.greet()
        launcher.launch()
        video.play()

    detector = ClapDetector(
        threshold=config["threshold"],
        min_gap_ms=config["min_gap_ms"],
        max_gap_ms=config["max_gap_ms"],
        on_double_clap=on_double_clap,
    )

    print_banner()
    print("  Escuchando palmadas... (Ctrl+C para salir)\n")

    detector.start()
    try:
        while True:
            time.sleep(0.1)
    except KeyboardInterrupt:
        print("\n  Hasta luego!")
    finally:
        detector.stop()


if __name__ == "__main__":
    main()
