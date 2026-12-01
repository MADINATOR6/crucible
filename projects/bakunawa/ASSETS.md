# Bakunawa: third-party assets and credits

All three models were approved by the user in chat on 2026-12-01 and downloaded by Claude from Sketchfab (user's signed-in account) as GLB. Files live in gitignored `media-out/blender/bakunawa/assets/` and are never committed.

| Asset | Creator | Licence | Source | File | Used for |
| --- | --- | --- | --- | --- | --- |
| Philippine traditional huts, 16 houses | budots.media.philippines | CC BY 4.0 | https://sketchfab.com/3d-models/philippine-traditional-huts-16-houses-74f81317c2b747f184a0917308f3ce37 | `huts/philippine_traditional_huts_16_houses.glb` (11.0 MB, 1K textures) | village houses: bahay-kubo, Mangyan, Subanon and Samal types only |
| Palm Trees | YadroGames | CC BY 4.0 | https://sketchfab.com/3d-models/palm-trees-55690379305145488e20afb05fc687e6 | `palms/palm_trees.glb` (1.7 MB, 1K textures) | coconut palms, scaled ~3x |
| Low-poly Man | Razvan Savescu | CC BY 4.0 | https://sketchfab.com/3d-models/low-poly-man-7b93db2d46d847f191cf5e841b322856 | `villager/low-poly_man.glb` (0.9 MB; Idle, Idle2, Run, Walk) | all villagers, recoloured from T-shirt/jeans to earth-brown cloth; arm poses scripted |

| Mount Mayon Volcano in the Philippines | Nate Loper (arizonaguide) | CC BY 4.0 | https://sketchfab.com/3d-models/mount-mayon-volcano-in-the-philippines-e561d9e171a04f60819ce27bafa6ee2f | `islands/mount_mayon_volcano_in_the_philippines.glb` (6.2 MB, 1K texture) | distant volcano island, left of frame, scaled to ~520 m and darkened for night |
| Kauai Island, Hawaii - Pacific Ocean | Nate Loper (arizonaguide) | CC BY 4.0 | https://sketchfab.com/3d-models/kauai-island-hawaii-pacific-ocean-a108514634fe439b9bade0456bfd5bd8 | `islands/kauai_island_hawaii_-_pacific_ocean.glb` (1.9 MB, 2K texture) | two unnamed ridged islands (Hawaiian terrain used as a generic shape, heights exaggerated 2.4-3x); the film does not present it as a Philippine place |

The two island models were downloaded on 2026-12-01 under the user's chat instruction to "grab some models ... through sketchfab, do whats best".

Credit line for the film description: *3D models: "Philippine traditional huts, 16 houses" by budots.media.philippines, "Palm Trees" by YadroGames, "Low-poly Man" by Razvan Savescu, "Mount Mayon Volcano in the Philippines" and "Kauai Island, Hawaii - Pacific Ocean" by Nate Loper, all CC BY 4.0, via Sketchfab. Modified (recoloured, rescaled, re-posed).*

## Safety checks

- Each file has the binary glTF magic header (`glTF`); a GLB holds mesh, image and animation data only.
- Imported into a factory-settings Blender first (`scripts/inspect_glb.py`): 0 text blocks, 0 drivers, no linked libraries.
- Windows Defender command-line scan (`MpCmdRun -Scan -ScanType 3`) failed in this shell with `hr = 0x80004005`; NOT RUN. The user may scan `media-out/blender/bakunawa/assets/` from Windows Security.

## Considered and not used

- Philippine Boat Banca (trubigl2010): a modern painted bangka with a tarp roof and a resort name on the hull; wrong period. The scripted paraw stays.
- The 16-hut pack's Cordillera highland houses (Ifugao, Bontoc, Kalinga, Kankanaey, Isneg, Gaddang) and other non-coastal types: wrong place for a Visayan beach.
- Mortar (Korea Heritage Service): a Korean mortar, not a Visayan lusung.
