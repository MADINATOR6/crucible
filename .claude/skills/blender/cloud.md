# Cloud GPU (Google Colab)

Part of the [Blender guide](SKILL.md), Rendering. An option, not the default: for a scene that does not fit into the laptop's memory, or a render estimated at hours. The user decides each time, because the file goes to Google and the render uses Colab units (about 200 a month in the user's Google AI Pro plan). Not for painting film pictures: too slow and often wrong (Team map, Measured, 27 December 2026). Never render through somebody else's notebook whose code nobody here has read.

**What it brings** (measured 6 December 2026, one 1920x1080 frame, 512 samples, glass): laptop 58.0 s, rented T4 card 46.1 s. So the T4 buys memory (15 GB instead of 4), hardly speed. It costs 1.32 units an hour and was free at once on every try; the faster L4 (2.73 units an hour), A100 and G4 were refused on 6 and 27 December.

1. **Once:** the user installs and signs in from their own terminal: `uv tool install google-colab-cli`, then `colab usage`, which prints the sign-in link. The agent's own shell may not see that installation.
2. **Make the file complete.** *Automatically Pack Resources* packs pictures but **not linked libraries**: make those local. `audit` lists them. Bake simulations into the file; caches on disk are not taken along. Only Cycles is tested.
3. **Render one test frame on the laptop** and note its seconds.
4. **Quote:** `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\blender-cloud.ps1 -Blend <file> -Out media-out/blender/<project>/frames -Gpu T4 -SecondsPerFrame <s> -MaxUnits <cap> -QuoteOnly`. Without `-Gpu T4` the quote also counts the dearer L4 and can stop with `OVER CAP`.
5. **Record the user's yes** to the units; `blender-cloud.ps1` does not check it, so you must. `ccx` is `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\ccx.ps1`.
   - `ccx gate -Action paid-action -Target "colab <project> frames <a-b> cap <cap>" -Reason "<quote> units"` asks for the approval: exit 10 and a number `A-...`. That is not yet a yes.
   - `ccx approve -Id <A-n> -Chat -Quote "<the user's words with the cap>"`.
   - The same `gate` line again. Only `APPROVED` (exit 0) allows this one render.
   - Then the command of step 4 without `-QuoteOnly`, with the same cap. It uploads, renders single PNG frames, fetches each as it is done, stops the rented machine and checks the frames. A second run renders only what is missing, and refuses if the file or the settings changed.
6. **Exit 5, or the connection was lost:** run `colab sessions` and `colab stop -s <name>` at once. Blender stops at the cap by itself, the rented machine does not.
7. **Read the log** for `Cannot find`, `Error` and `Warning` before you trust the frames. In a tutorial we studied a library was missing from the render and nobody noticed.
