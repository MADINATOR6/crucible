# TRIAL-AGY-OPUS: parallel `ccx verify` test stages

Status: READY_FOR_CLAUDE_REVIEW. Read-only research at start HEAD c73cf79; no code changed. Evidence is current file reads unless marked historical.

## How verify runs today
- One `foreach` over `policy.verify.stages` in policy order; each command stage blocks until it finishes (`scripts/ccx-ops.ps1:311-363`, call at :361).
- A command stage is `cmd.exe /d /s /c <command>` via `Invoke-CcxProcess` with the stage's `timeoutMinutes` (`ccx-ops.ps1:260`). That waits synchronously (`:236`), kills the process tree on timeout (`:237-251`) and inherits the parent environment minus `GIT_*` (`:228-230`).
- The log is written under the state lock (`Invoke-CcxLocked`, `ccx-ops.ps1:269-274`; the lock is `state.lock` with `FileShare.None`, `scripts/ccx-core.ps1:238`). Pruning keeps `logsMax` 20 (`ccx/policy.json:248`).
- Owned files are fingerprinted before the stages (`ccx-ops.ps1:309`) and checked after (`:364-366`). The result list keeps stage order because it is appended in loop order (`:310`, `:367-382`).
- Seven command stages (`ccx/policy.json:240-246`). `when` globs pick which ones run. A `ccx/policy.json` change selects tests-ccx, tests-ccx-ops, tests-dispatch and tests-crucible. An `AGENTS.md` change adds tests-external-tools.

## 1. Test stages and shared resources

| Stage (policy.json line) | Scratch / state | Env and other shared resources | Parallel-safe? |
| --- | --- | --- | --- |
| tests-ccx (:240) | `TEMP\ccx-t1-<guid32>`; falls back to `<checkout>\.test-scratch` (`test-ccx.ps1:16-19`); deletes only its own name (`:176-180`) | Per case, sets its own `CCX_STATE_DIR`, `CCX_POLICY` and `CODEX_HOME` (`:119-121`) plus a fresh `git init` repo (`:135-143`); passes them to its children (`:59-61`). Reads `ccx/policy.json` only (`:8`). Port 9 is a client probe meant to fail, not a listener (`:621`) | Yes. Caveat: 30 s cap per CLI child (`:72-74`); five concurrent children against a 10 s lock (`:243-249`, `policy.json:195`) |
| tests-ccx-ops (:241) | `TEMP\ccx-t2o-<guid>` (`test-ccx-ops.ps1:12`) | Own state, policy and `CODEX_HOME` per case (`:68-70`); fake `codex.cmd` first on its own PATH (`:87-98`); restores the env it saved (`:15`); its own `git init` (`:99-106`) | Yes. Caveat: a 15 s nested stage timeout assumes PowerShell starts in about 4-5 s (`:260-266`); 90 s child cap (`:35`) |
| tests-dispatch (:242) | `TEMP\ccx-t2-<8 hex>`, `.test-scratch` fallback (`test-codex-dispatch.ps1:9-14`), own-path delete (`:154-157`) | Own state, policy and `CODEX_HOME` (`:230-234`); children get PATH reduced to System32, git and a fake bin (`:76-79`), with provider keys removed (`:83`); captures go to a scratch `-CaptureDir` (`:392`) | Yes. Caveat: 25 s cap per launcher child (`:50`, `:117`) |
| tests-crucible (:245) | `TEMP\crucible-t-<8 hex>`, `.test-scratch` fallback (`test-crucible.ps1:12-15`), own-path delete (`:498-502`) | Children get their own `CCX_STATE_DIR`, `CCX_POLICY`, `USERPROFILE`, `LOCALAPPDATA` and PATH (`:32-38`). `CRUCIBLE_INLINE=1` (`:35`) keeps `crucible.ps1` from registering real `\Crucible\` scheduled tasks (`crucible.ps1:254-262` against `:270-274`). Copies the policy, read-only (`:80-82`) | Yes. Caveat: `< 20 s` assertion (`:140`), sleeper timing 1 s, 2 s and 10 s (`:148-153`), 180 s child cap (`:43`) |
| tests-external-tools (:246) | `GetTempPath()\crucible-tools-<guid>` (`test-external-tools.ps1:5-7`) | `Push-Location` to the real checkout (`:46`); reads `AGENTS.md` and `CLAUDE.md` (`:218-219`); runs the inventory against the real repo root (`:174`), `generate.ps1` with `GENERATE_NO_DOTENV` (`:207-211`) and a Python self-check (`:213`). Env changes stay in its own process (`:232`) | Yes (read-only on the checkout). Possible exception: the Python step may write `__pycache__` (Untested) |
| tests-mirror (:243) | `TEMP\ccx-t3-<8 hex>` (`test-sync-mirror.ps1:8-9`) | Children get a fake `OneDrive` and `TEMP` and `GIT_CONFIG_GLOBAL` pointed at scratch (`:48-57`); 60 s cap (`:66`) | Yes |
| tests-higgsfield (:244) | `GetTempPath()\hf-test-<guid>` (`test-higgsfield.ps1:4`); the project dir is passed in (`:14`) | none | Yes |

Results:
- No two stages share a writable path, a state dir, a git repo, a port, a scheduled task or a global config write. Every env change is per process.
- The real checkout is only read, except the gitignored `.test-scratch/<unique>` fallback (`.gitignore:39`), which none of the builtins or the fingerprint reads.
- The only shared resource is the host: CPU, disk and antivirus, which can delay child start-up. That is the caveat column.

## 2. Smallest design (PowerShell 5.1, no new dependency)
1. **Split `Invoke-CcxProcess`** (`ccx-ops.ps1:221-255`) into:
   - `Start-CcxProcess`: lines 224-235. Returns `@{process; stdout; stderr; deadline=UtcNow+timeout}`.
   - `Stop-CcxProcessTree`: the taskkill block at 238-250.
   - `Invoke-CcxProcess` keeps its signature (start, wait, kill, collect) for its other callers (`:397`, `:632`, `:649`, `:792`).
2. **Split `Invoke-CcxCommandStage`** (`:257-279`):
   - Start part: the SKIP at 259 and the start at 260.
   - Finish part: lines 261-278 unchanged (redaction, locked log write, PASS/FAIL, last 15 lines).
3. **Change the `Invoke-CcxVerify` loop** (`:311-363`):
   - Builtins still run in place, first; they are quick and in-process.
   - A command stage marked `"parallel": true` reserves its slot with `$checks += $null` and is queued with its index.
   - After the loop, a poll loop runs until every queued stage is done:
     - Start queued stages while fewer than `verify.maxParallel` are running.
     - A stage whose process has exited is done.
     - A stage past its own `deadline` gets `Stop-CcxProcessTree` and is marked timed out.
     - Sleep 250 ms between rounds.
   - Then, **in index order**, run each finish part and write its result into `$checks[$i]`. Logs are written one at a time, so the state lock is not contested.
   - A start failure fills its slot as FAIL, as `:362` does today.
   - The fingerprint (`:364`), the verdict and the telemetry (`:367-381`) are unchanged.
4. **Policy changes**:
   - Add `"parallel": true` to the seven stages (`policy.json:240-246`).
   - Add `"maxParallel": 4` beside `logsMax` (`:248`), validated as a positive integer next to the state limits (`ccx-core.ps1:146-148`).
   - A stage without the flag keeps today's inline serial path.
5. **Check (Ponytail rule)**: add one case to `test-ccx-ops.ps1` beside the timeout case (`:255-269`):
   - Two parallel 8 s sleep stages: both PASS, results in policy order, two logs, elapsed < 14 s.
   - One parallel stage times out and a fast one passes: the timeout does not mark the fast stage.
6. **Ownership**: `ccx/` and `scripts/ccx-ops.ps1` are Gemini-protected paths (AGENTS.md:139-140), so Claude or Codex implements this and Gemini cannot review it.

Rejected alternatives:
- `Start-Job` or runspaces: each job is another PowerShell start of about 4.3 s (historical, `FRICTION.md:24`) and adds serialization, while the work is already external processes.
- Waiting on stages in order with `WaitForExit(remaining)`: that hides late timeouts (R1).

## 3. Risks
**A parallel run could pass where a serial run fails:**
- R1. Late timeout classification. If the collector waits on stages in order, a stage that overran its deadline but exited before the collector reached it would read as PASS. The design enforces each deadline in the poll loop, independent of order.
- R2. Hidden order dependence: a later stage that relied on an earlier stage's side effects. None found: each suite builds its own fixtures and sets its own exit code (`test-crucible.ps1:506`, `test-external-tools.ps1:243-244`, `test-ccx.ps1:1019`).
- R3. A stage that edits owned files. Caught in both modes by the fingerprint check (`ccx-ops.ps1:309`, `:364`).

**A parallel run could fail where a serial run passes (flakes from contention):**
- R4. Hard wall-clock caps inside the suites, listed in the table: 15 s nested timeout (`test-ccx-ops.ps1:262`), 20 s assertion (`test-crucible.ps1:140`), 25 s (`test-codex-dispatch.ps1:50`), 30 s (`test-ccx.ps1:72`), 10 s lock (`test-ccx.ps1:243-249`). This host reports 16 logical processors (`[Environment]::ProcessorCount`, current). Each suite runs mostly one child at a time, so CPU should not saturate at `maxParallel` 4. Disk and antivirus cost per `powershell.exe` start is unmeasured.
- R5. A verify run in another worktree adds load. It does not share state: tests override `CCX_STATE_DIR` per process.
- R6. A real failure reads differently: the 15-line tail is per stage, so it is unchanged, but log timestamps reflect collection time.

## 4. Wall-clock estimate
- Serial time is the sum of the suites; parallel time is the longest suite plus contention.
- Per-suite timings were not observable: the verify logs under `.git/ccx/logs` were access denied in this sandbox.
- Proxy: process-spawning call sites per suite (static grep, loops not expanded):

| Suite | Call sites |
| --- | --- |
| dispatch | 241 |
| ccx | 123 |
| ccx-ops | 71 |
| crucible | 48 |
| external-tools | 14 |

- If time is roughly proportional to call sites, dispatch is about half of the historical 17 minutes (`HANDOFF-REPORT.md:56`, historical), so about 8 minutes.
- Adding 10-25% contention gives **about 9-10 minutes**, with a range of 8-12 minutes. 12 minutes applies if tests-ccx is the longest, since it alone was about 700 s for 28 cases in September (`FRICTION.md:24`, historical).
- That is about a 40-50% saving. Going much further would need sharding `test-codex-dispatch.ps1` itself, which is out of scope.

## Untested
- No runtime check. The design is not implemented and no suite was run in parallel or serially: this shell is read-only, so writing tests are NOT RUN.
- Per-suite durations: NEEDED is the latest `verify-*-tests-*.log` lines `N/N passed in Ns` from the state dir's `logs/`, supplied by Claude or the user.
- Whether all 111 `Run-Launcher` calls without an inline `-CaptureDir` pass the scratch one through `$common`. Sampled at `test-codex-dispatch.ps1:392-417`, not proven for all.
- Whether `.claude/skills/generate/test_generate.py` or `check-external-tools.ps1` write into the checkout, for example `__pycache__`.
- Disk and antivirus contention, and real flake rates under parallel load.

Next owner: claude - collect per-suite timings, then implement and test the design (Gemini may not author or review `ccx/` or `ccx-ops.ps1` changes).
