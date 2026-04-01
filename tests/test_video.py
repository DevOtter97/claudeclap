from unittest.mock import patch
from src.video import VideoPlayer, DEFAULT_URL


def test_play_opens_default_url():
    player = VideoPlayer()
    with patch("src.video.webbrowser.open") as mock_open:
        player.play()
        mock_open.assert_called_once_with(DEFAULT_URL)


def test_play_opens_custom_url():
    custom = "https://www.youtube.com/watch?v=custom123"
    player = VideoPlayer(url=custom)
    with patch("src.video.webbrowser.open") as mock_open:
        player.play()
        mock_open.assert_called_once_with(custom)
