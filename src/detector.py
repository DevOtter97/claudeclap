import time
import threading
import numpy as np
import sounddevice as sd


class ClapDetector:
    """Detects a double clap via microphone using RMS amplitude peaks."""

    def __init__(self, threshold=0.3, min_gap_ms=100, max_gap_ms=1500, on_double_clap=None):
        self.threshold = threshold
        self.min_gap = min_gap_ms / 1000
        self.max_gap = max_gap_ms / 1000
        self.on_double_clap = on_double_clap

        self._clap_times = []
        self._last_clap_time = 0
        self._lock = threading.Lock()
        self._stream = None

    def _audio_callback(self, indata, frames, time_info, status):
        rms = np.sqrt(np.mean(indata ** 2))
        if rms < self.threshold:
            return

        now = time.time()
        with self._lock:
            gap = now - self._last_clap_time
            if gap < 0.05:
                return

            self._last_clap_time = now
            self._clap_times.append(now)

            # Keep only recent claps
            self._clap_times = [t for t in self._clap_times if now - t <= self.max_gap + 0.1]

            if len(self._clap_times) >= 2:
                diff = self._clap_times[-1] - self._clap_times[-2]
                if self.min_gap <= diff <= self.max_gap:
                    self._clap_times.clear()
                    if self.on_double_clap:
                        threading.Thread(target=self.on_double_clap, daemon=True).start()

    def start(self):
        self._stream = sd.InputStream(
            channels=1,
            samplerate=44100,
            blocksize=1024,
            dtype="float32",
            callback=self._audio_callback,
        )
        self._stream.start()

    def stop(self):
        if self._stream:
            self._stream.stop()
            self._stream.close()
            self._stream = None
