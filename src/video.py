import webbrowser

DEFAULT_URL = "https://www.youtube.com/watch?v=qRrElw4TSB4"


class VideoPlayer:
    def __init__(self, url=DEFAULT_URL):
        self.url = url or DEFAULT_URL

    def play(self):
        try:
            webbrowser.open(self.url)
            print(f"[ClaudeClap] Abriendo video: {self.url}")
        except Exception as e:
            print(f"[ClaudeClap] Error al abrir el video: {e}")
