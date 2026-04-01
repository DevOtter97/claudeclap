import time
import numpy as np
from unittest.mock import MagicMock
from src.detector import ClapDetector


def make_detector(callback=None):
    return ClapDetector(threshold=0.3, min_gap_ms=100, max_gap_ms=1500, on_double_clap=callback)


def make_audio_chunk(amplitude):
    return np.full((1024, 1), amplitude, dtype="float32")


def test_single_clap_does_not_trigger():
    cb = MagicMock()
    det = make_detector(cb)

    det._audio_callback(make_audio_chunk(0.8), 1024, None, None)
    time.sleep(0.05)

    cb.assert_not_called()


def test_double_clap_triggers_callback():
    cb = MagicMock()
    det = make_detector(cb)

    det._audio_callback(make_audio_chunk(0.8), 1024, None, None)
    time.sleep(0.4)
    det._audio_callback(make_audio_chunk(0.8), 1024, None, None)
    time.sleep(0.1)

    cb.assert_called_once()


def test_below_threshold_ignored():
    cb = MagicMock()
    det = make_detector(cb)

    det._audio_callback(make_audio_chunk(0.1), 1024, None, None)
    time.sleep(0.4)
    det._audio_callback(make_audio_chunk(0.1), 1024, None, None)
    time.sleep(0.1)

    cb.assert_not_called()


def test_claps_too_fast_ignored():
    cb = MagicMock()
    det = make_detector(cb)

    det._audio_callback(make_audio_chunk(0.8), 1024, None, None)
    time.sleep(0.02)  # 20ms < min_gap (100ms)
    det._audio_callback(make_audio_chunk(0.8), 1024, None, None)
    time.sleep(0.1)

    cb.assert_not_called()


def test_claps_too_slow_ignored():
    cb = MagicMock()
    det = make_detector(cb)

    det._audio_callback(make_audio_chunk(0.8), 1024, None, None)
    time.sleep(2.0)  # > max_gap (1500ms)
    det._audio_callback(make_audio_chunk(0.8), 1024, None, None)
    time.sleep(0.1)

    cb.assert_not_called()
