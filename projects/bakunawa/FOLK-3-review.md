# FOLK-3 review brief (Codex, read-only)

Check `projects/bakunawa/REPORT.md` against the files it describes. Never edit files.

1. Every path in the "Where things are" table exists (`media-out/...` is gitignored but on disk).
2. `media-out/blender/bakunawa/edit/bakunawa_60s.mp4`: probe it (ffprobe) and confirm the stated specs (1920x1080, 24 fps, 1440 frames, 60.000 s, AAC 48 kHz). If your sandbox cannot start ffprobe, say BLOCKED with the error.
3. The folklore choices section matches `projects/bakunawa/research.md` and `projects/bakunawa/shotplan.md` (no claim the report makes that those files do not support).
4. `media-out/blender/bakunawa/scripts/04_shots.py`: the swallow frames (395, 455, 480, 505, 530, 555, 868) and release frame (1078) match the bass-pulse and shimmer times in `media-out/blender/bakunawa/edit/make_film.ps1` (frame/24).
5. The diff Claude made to `make_film.ps1` (`Find-Tool`, `Select-Object -First 1`) fixes the two-copies-on-PATH case without breaking the single-copy case.

Reply in the Report format with Changes none and one Checks line per item.
