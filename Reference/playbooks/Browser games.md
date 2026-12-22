# Browser games: prove the loop

**Use for:** an interactive game. Describe the player action, feedback, objective, fail/end condition and restart in one sentence. Browser delivery alone does not make an app a game.

- Make inputs discoverable. Check keyboard and touch if both are claimed. Keep input state per run; avoid “stuck steering” after switching focus, pausing or restarting.
- Make it possible to exercise a known win/loss or score event using synthetic inputs or a reproducible test seed. Separate decorative effects from the rules.
- **Check:** play from first input through one end condition; pause/resume if offered, restart twice, and verify state, score, timers and controls reset cleanly. Report devices/modes actually tested and any untested ones. No external account is needed for a local synthetic test.
