# Bakunawa: third-party assets and credits

All three models were approved by the user in chat on 2026-12-01 and downloaded by Claude from Sketchfab (user's signed-in account) as GLB. Files live in gitignored `media-out/blender/bakunawa/assets/` and are never committed.

| Asset | Creator | Licence | Source | File | Used for |
| --- | --- | --- | --- | --- | --- |
| Philippine traditional huts, 16 houses | budots.media.philippines | CC BY 4.0 | https://sketchfab.com/3d-models/philippine-traditional-huts-16-houses-74f81317c2b747f184a0917308f3ce37 | `huts/philippine_traditional_huts_16_houses.glb` (11.0 MB, 1K textures) | village houses: bahay-kubo, Mangyan, Subanon and Samal types only |
| Palm Trees | YadroGames | CC BY 4.0 | https://sketchfab.com/3d-models/palm-trees-55690379305145488e20afb05fc687e6 | `palms/palm_trees.glb` (1.7 MB, 1K textures) | coconut palms, scaled ~3x |
| Low-poly Man | Razvan Savescu | CC BY 4.0 | https://sketchfab.com/3d-models/low-poly-man-7b93db2d46d847f191cf5e841b322856 | `villager/low-poly_man.glb` (0.9 MB; Idle, Idle2, Run, Walk) | all villagers, recoloured from T-shirt/jeans to earth-brown cloth; arm poses scripted |

Credit line for the film description: *3D models: "Philippine traditional huts, 16 houses" by budots.media.philippines, "Palm Trees" by YadroGames, "Low-poly Man" by Razvan Savescu, all CC BY 4.0, via Sketchfab. Modified (recoloured, rescaled, re-posed).*

## Safety checks

- Each file has the binary glTF magic header (`glTF`); a GLB holds mesh, image and animation data only.
- Imported into a factory-settings Blender first (`scripts/inspect_glb.py`): 0 text blocks, 0 drivers, no linked libraries.
- Windows Defender command-line scan (`MpCmdRun -Scan -ScanType 3`) failed in this shell with `hr = 0x80004005`; NOT RUN. The user may scan `media-out/blender/bakunawa/assets/` from Windows Security.

## Considered and not used

- Philippine Boat Banca (trubigl2010): a modern painted bangka with a tarp roof and a resort name on the hull; wrong period. The scripted paraw stays.
- The 16-hut pack's Cordillera highland houses (Ifugao, Bontoc, Kalinga, Kankanaey, Isneg, Gaddang) and other non-coastal types: wrong place for a Visayan beach.
- Mortar (Korea Heritage Service): a Korean mortar, not a Visayan lusung.
