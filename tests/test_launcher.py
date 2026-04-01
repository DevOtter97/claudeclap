from unittest.mock import patch, MagicMock
from src.launcher import AppLauncher


def test_launch_calls_popen_when_found():
    launcher = AppLauncher(app="claude", app_path="")
    with patch("src.launcher.shutil.which", return_value="claude"), \
         patch("src.launcher.subprocess.Popen") as mock_popen:
        launcher.launch()
        mock_popen.assert_called_once_with(["claude"], shell=True)


def test_launch_uses_custom_path():
    import tempfile, os
    with tempfile.NamedTemporaryFile(suffix=".exe", delete=False) as f:
        path = f.name
    try:
        launcher = AppLauncher(app="custom", app_path=path)
        with patch("src.launcher.subprocess.Popen") as mock_popen:
            launcher.launch()
            mock_popen.assert_called_once_with([path], shell=True)
    finally:
        os.unlink(path)


def test_launch_prints_error_when_not_found():
    launcher = AppLauncher(app="claude", app_path="")
    with patch("src.launcher.shutil.which", return_value=None), \
         patch("src.launcher.os.path.isfile", return_value=False), \
         patch("builtins.print") as mock_print:
        launcher.launch()
        assert any("No se encontro" in str(c) for c in mock_print.call_args_list)
