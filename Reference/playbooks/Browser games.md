# Browser games: prove the loop

**Use for:** an interactive game. Describe the player action, feedback, objective, fail/end condition and restart in one sentence. Browser delivery alone does not make an app a game.

- Make inputs discoverable. Check keyboard and touch if both are claimed. No “stuck steering” after switching focus, pausing or restarting.
- Make a win, a loss and a score repeatable: scripted inputs, or a fixed start number for everything random. Separate decorative effects from the rules.
- **Check:** play from first input through one end condition; pause/resume if offered, restart twice, and verify state, score, timers and controls reset cleanly. Report what was tested on which device. Then `node scripts/page-check.mjs <folder>`, and for a game that guests will see [showpiece](<../../.claude/skills/showpiece/SKILL.md>), section 7.
