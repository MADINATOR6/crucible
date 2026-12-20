"""Start MoneyPrinterTurbo's cli.py for mpt.ps1, with two repairs. MoneyPrinterTurbo's own files stay unchanged.

1. Certificates: edge_tts (the free voice) trusts only the list inside the certifi package, so an antivirus
   that scans HTTPS with its own root (Avast, 2026-12-20) breaks it. This adds the roots Windows trusts.
   Certificate and host name checks stay on.
2. Captions for your own narration (--custom-audio-file): upstream skips them with only a log line, because
   just its Whisper provider can time a finished recording. This selects Whisper for that run, with the
   English model already on this PC. Model downloads (gigabytes) are forbidden in every run.

Usage: python mpt-launch.py <path to cli.py> <cli.py args...>
"""
import os
import runpy
import ssl
import sys

_create = ssl.create_default_context


def create_default_context(purpose=ssl.Purpose.SERVER_AUTH, **kwargs):
    context = _create(purpose, **kwargs)
    context.load_default_certs(purpose)
    return context


def main():
    ssl.create_default_context = create_default_context
    cli = os.path.abspath(sys.argv[1])
    sys.argv = sys.argv[1:]
    sys.path[0] = os.path.dirname(cli)
    os.environ["HF_HUB_OFFLINE"] = "1"
    if any(arg.split("=", 1)[0] == "--custom-audio-file" for arg in sys.argv[1:]):
        from app.config import config  # cli.py gets this same module, so the change lasts for this run only

        config.app["subtitle_provider"] = "whisper"
        config.whisper["model_size"] = "small.en"
    runpy.run_path(cli, run_name="__main__")


if __name__ == "__main__":
    main()
