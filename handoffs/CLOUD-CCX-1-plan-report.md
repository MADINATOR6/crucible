# CLOUD-CCX-1 plan (Codex, read-only)

Codex CLI 0.179.0, gpt-6.3-astra, effort high, `codex exec --sandbox read-only` in a cloud container on 2026-12-20, outside ccx (ccx does not run on Linux yet). Brief: `tasks/CLOUD-CCX-1-plan.md`. 82,618 tokens. Not yet critiqued in full; Claude checked three claims (ccx-core.ps1:531, ccx-ops.ps1:276, policy.json:237-244).

Status: READY_FOR_CLAUDE_REVIEW

## Goal

Make the ccx control plane usable on Linux PowerShell 7.5.4 while preserving Windows PowerShell 5.1 behaviour, state compatibility, routing, verification and approval enforcement.

**Recommendation:** Port the control plane first. Keep agent dispatch and Windows-specific integrations for a second task. Linux must be able to complete tasks whose applicable verification stages it can actually run.

Class: complex. Risk: high. Owner: Claude.

## Approach

### 1. Establish the compatibility boundary

Detect the PowerShell edition and operating system once in `scripts/ccx-core.ps1:1-12`. Keep Windows PowerShell 5.1 as the unchanged default implementation.

I reproduced the current failure on Linux:

- PowerShell version `7.5.4`.
- `pwsh -NoProfile -File scripts/ccx.ps1 health` returned exit 1 with `Invalid CCX policy or unavailable configuration.`
- Loading `System.Web.Extensions` failed.
- All 39 PowerShell scripts passed PowerShell 7 syntax parsing.

The immediate blocker is runtime compatibility at `scripts/ccx-core.ps1:2-5`. The generic error at `scripts/ccx.ps1:44-48` deliberately protects sensitive configuration errors. Preserve that protection.

### 2. Introduce one JSON compatibility adapter

Keep `$script:CcxJson` and its existing `Serialize` and `DeserializeObject` interface. This avoids rewriting consumers throughout the control plane.

| Runtime | Implementation |
|---|---|
| Windows PowerShell 5.1 | Retain the existing `JavaScriptSerializer`, maximum length and UTF-8 encoding unchanged. |
| Linux PowerShell 7.5+ | Use a small adapter around `ConvertFrom-Json -AsHashtable -DateKind String -NoEnumerate` and `ConvertTo-Json -InputObject … -Depth 100 -Compress`. Treat serialization depth warnings as errors. |

I tested the proposed Linux adapter in memory against the repository policy and synthetic state. It preserved case-sensitive `ContainsKey`, timestamp strings, nulls, booleans, empty arrays and single-element arrays.

Preserve:

- Policy validation and dictionary access at `scripts/ccx-core.ps1:74-163`.
- Recursive redaction at `scripts/ccx-core.ps1:174-193`.
- State validation, locking, atomic replacement and backup at `scripts/ccx-core.ps1:231-278`.
- JSON output and protected errors at `scripts/ccx-core.ps1:1233-1241` and `scripts/ccx.ps1:37-49`.

**Windows byte-compatibility check:** Add a regression case to `scripts/test-ccx.ps1`, which already creates an independent legacy serializer at lines 12-14 and isolates state at lines 301-310. Serialize the same fixed, ordered synthetic fixture with the legacy serializer and production serializer. Compare the complete UTF-8 byte arrays, including escaping, ordering and BOM absence. Exercise the actual locked writer with deterministic timestamps and compare the resulting state and backup bytes.

Also test valid and invalid policy fixtures, nested dictionaries, date-looking strings, Unicode, JSONL records, numeric budgets, redaction and malformed state recovery.

Byte identity is required on Windows. Linux requires equivalent data and policy semantics. The two serializers may produce different escaping on Linux.

### 3. Port Git, environment and path handling

| Area | Required change |
|---|---|
| Git | Resolve `git.exe` on Windows and `git` on Linux in both Git runners. Preserve environment isolation, fsmonitor protection and exit handling. `scripts/ccx-core.ps1:25-50`, `scripts/ccx-ops.ps1:484-489`. |
| Arguments | Use native process argument lists on Linux. Preserve existing Windows quoting. `scripts/ccx-core.ps1:21-34`. |
| Home | Honour `CODEX_HOME` first, then the platform home directory. `scripts/ccx-core.ps1:1061-1074`, `scripts/ccx-ops.ps1:771-788`. |
| Temporary files | Use the platform temporary directory on Linux, including cleanup containment checks. `scripts/ccx-ops.ps1:669-709,869-889`. |
| Paths | Centralize filesystem comparisons and checkout baseline keys. Use ordinal case-sensitive comparisons on Linux and retain Windows behaviour. `scripts/ccx-core.ps1:492-512,562-572,1360-1369,1462`, `scripts/ccx-ops.ps1:419-424,506-507`. |

There is a second correctness issue beyond the serializer. The current path collection uses case-insensitive `Sort-Object -Unique` at `scripts/ccx-core.ps1:531,543,550` and `scripts/ccx-ops.ps1:388`. I confirmed under this PowerShell installation that it collapses `A.md` and `a.md`. That can omit a file from verification.

Fix Linux path collection, baseline membership and ownership checks together. Preserve conservative privacy exclusions, protected-access checks and cross-platform path restrictions. Reject ambiguous Linux filenames that would be reinterpreted during separator normalization. Test symlinks and case-only differences.

### 4. Make routing and health platform-aware

Leave `ccx/policy.json` unchanged. Its Windows command names remain the existing contract.

Resolve the known executable names at the point of use.

| Tool | Windows | Linux |
|---|---|---|
| Git | `git.exe` | `git` |
| Codex | `codex.cmd` | `codex` |
| Antigravity | `agy.exe` | `agy` |
| Claude | Existing Windows lookup | `claude` |
| PowerShell | `powershell.exe` | `pwsh` |

Use application-only PATH resolution. Do not hardcode `/root` or blindly strip extensions from arbitrary configured commands.

Apply the resolver to provider availability, deterministic command output, approval instructions and health probes at `scripts/ccx-core.ps1:889-906,939,1229` and `scripts/ccx-ops.ps1:718-828`.

Run Linux health subprocesses directly, with redirected and closed stdin. Preserve timeouts and use the .NET process-tree termination capability on Linux in place of `taskkill.exe` at `scripts/ccx-ops.ps1:221-271`.

Health must distinguish missing tools, unavailable login, missing catalog and actual control-plane failure. Retain the existing authentication and redaction rules.

### 5. Preserve verification integrity

This is the main acceptance risk.

The six built-in stages are defined at `ccx/policy.json:229-234`. The eight external test stages at lines 237-244 currently name Windows PowerShell commands. Both sequential and parallel command runners use `cmd.exe` at `scripts/ccx-ops.ps1:273-277,303-309`.

On Linux:

1. Run applicable built-in stages normally.
2. Preserve existing applicability checks and legitimate null-command skips.
3. Return an explicit **FAIL** for an applicable Windows-only command stage. Identify the stage and required Windows runner.
4. Apply the same rule to parallel verification, including `CCX_VERIFY_PARALLEL`, and `health -Full`.
5. Preserve verification fingerprints, recorded failures and completion requirements.

`Invoke-CcxVerify` records full verification at `scripts/ccx-ops.ps1:455-470`. `task done` checks full PASS, current fingerprint and required reviews at `scripts/ccx-core.ps1:1572-1600`.

A Linux documentation task with no applicable Windows-only tests can finish normally. A change to ccx itself requires Windows verification before acceptance. Never turn an unavailable applicable test into `SKIP`, `N/A` or PASS.

### 6. Define command support

| Command | Linux step 1 |
|---|---|
| `task add/start/show/list/update/review/done` | Supported, including ownership, review and completion guards. |
| `task budget/escalate/learn/forget` | Retain shared state operations and smoke-test them. |
| `route` | Supported, including provider availability and fallback decisions. |
| `verify` | Supported under the verification rules above. |
| `status` | Supported, including runtime processing and worktree discovery. |
| `health` | Supported, with truthful results for unavailable prerequisites. |
| `health -Full` | Reports unavailable Windows-only suites as failures. |
| `gate`, `approve`, `deny` | Supported with existing approval provenance. L5 still requires an interactive console. |
| `event`, `ack`, `stats`, `tick`, `runtime`, `memory` | Retain and test shared implementations. |
| `worktree list` | Supported because status already needs it. |
| `worktree add/prune` | Windows-only initially. |
| `merge-check` | Windows-only initially. |
| `doctor` | Windows-only initially, pending a separate platform audit. |
| Agent dispatch and Obsidian launch/stop | Windows-only initially. |

Return an explicit unsupported-platform error before side effects for deferred commands. The command resolver and handlers are at `scripts/ccx.ps1:25-36` and `scripts/ccx-ops.ps1:541-650,926-1042`.

### 7. Add Linux lifecycle coverage

Create one isolated synthetic Linux regression suite, following the existing fixture isolation pattern at `scripts/test-ccx.ps1:301-310`.

Use a temporary Git repository with a named branch, disposable state, synthetic policy/catalog and fake provider executables. Exercise actual CLI processes across separate invocations so serialization, locks and persistence are tested.

Include positive and negative cases for verification, gates, ownership, review eligibility, changed fingerprints, case-sensitive paths, concurrent writers, malformed state, timeouts and missing providers. No real provider calls or credentials.

### 8. Defer dispatch to CLOUD-CCX-2

Changing executable names alone would leave dispatch unsafe or broken. The launcher also assumes Windows capture paths, Git, process-tree termination, command-shell execution and provider launch conventions.

Evidence: `scripts/codex-dispatch.ps1:23,73,106-118,203-207,321-323,488-511,568-581`.

The follow-up should reuse the resolver, introduce direct Linux subprocess execution, and independently prove sandbox enforcement, cancellation, timeout handling, protected-path checks and quota accounting.

## Write allowlist

Checked against HEAD `e3f5701` on `claude/kind-carson-52cd6z`.

| Path | Git state | Purpose |
|---|---|---|
| `scripts/ccx-core.ps1` | Existing, clean | JSON, Git, paths, environment, routing and gate compatibility |
| `scripts/ccx-ops.ps1` | Existing, clean | Verification, process management, health and command guards |
| `scripts/ccx.ps1` | Existing, clean | Platform-specific command availability and help |
| `scripts/test-ccx.ps1` | Existing, clean | Windows byte-compatibility and policy regression cases |
| `scripts/test-ccx-linux.ps1` | New | Isolated Linux lifecycle suite |
| `tasks/CLOUD-CCX-1.md` | New | Claude's reviewed implementation specification |

`tasks/CLOUD-CCX-1-plan.md` is already untracked. Preserve it unchanged.

UNKNOWN — live ccx ownership conflicts.  
CHECKED — Git status and tracked paths. The current Linux ccx cannot load.  
NEEDED — Claude checks registration and ownership using working Windows ccx before implementation.

## Out of scope

- Changes to `ccx/policy.json`, routing rules, model selection, budgets or approval requirements.
- Linux agent dispatch, scheduled tasks, Obsidian background launching and OneDrive synchronization.
- Porting every Windows test harness.
- Shared live state synchronization between the PC and cloud. State currently belongs to the Git common directory at `scripts/ccx-core.ps1:66-72`.
- New dependencies, credential migration, provider calls or sandbox changes.
- Modifications to `AGENTS.md` or `CLAUDE.md`.

## Done When

- [ ] Linux health loads the real policy and returns individual diagnostic results instead of the bootstrap error.
- [ ] A synthetic Linux task completes add → start → route → show → full verify → independent review → done across separate processes.
- [ ] Missing reviews, self-review, protected-access review, stale fingerprints and partial verification prevent completion.
- [ ] Applicable Windows-only verification stages fail explicitly on Linux, including parallel execution.
- [ ] Linux routing detects installed `agy` and honours missing-provider and quota behaviour.
- [ ] Approval levels, exact targets, single-use approvals, expiry and interactive requirements remain enforced.
- [ ] Case-distinct files are both verified. Symlink escapes and protected paths are refused.
- [ ] Concurrent writers preserve valid state, backups and lock behaviour.
- [ ] Windows serialization passes the independent byte-for-byte comparison and existing policy tests.
- [ ] All applicable Windows regression suites pass without weakened assertions.
- [ ] Claude reviews the risky diff, Codex independently verifies it, and ccx records the required acceptance evidence.

## Verify

### Linux

Existing command from `tasks/CLOUD-CCX-1-plan.md:14`:

```powershell
pwsh -NoProfile -File scripts/ccx.ps1 health
```

**Current result — FAIL**, exit 1, reproduced before implementation.

NEEDED — Claude implements and runs the new Linux regression suite, records its successful invocation and checks every Linux Done When item. No existing Linux lifecycle suite was found.

### Windows PowerShell 5.1

Run from PowerShell on the PC. These commands come directly from `ccx/policy.json:237-240,243`.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\test-ccx.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\test-ccx-ops.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\test-doctor.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\test-codex-dispatch.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\test-crucible.ps1
```

| Suite | Evidence required |
|---|---|
| `tests-ccx` | State bytes, policy, routing, approvals, ownership, fingerprints and reviews |
| `tests-ccx-ops` | Verification stages, health, runtime, worktrees and process handling |
| `tests-doctor` | Existing diagnostic behaviour |
| `tests-dispatch` | Launcher compatibility with the modified shared core |
| `tests-crucible` | Obsidian bridge and Windows background-launch compatibility |

None of these five suites can run unchanged in this Linux environment. Their Windows dependencies are visible at `scripts/test-ccx.ps1:10-14`, `scripts/test-ccx-ops.ps1:8-12`, `scripts/test-doctor.ps1:26-27`, `scripts/test-codex-dispatch.ps1:16-17,65` and `scripts/test-crucible.ps1:17-19,58`.

Final task verification, from `AGENTS.md:176-181` and `HANDOFF.md:125`:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\ccx.ps1 verify -TaskId CLOUD-CCX-1
```

NEEDED — Claude runs this against the registered task and implementation checkout on Windows. Record actual stage outcomes, independent verifier findings and review before `task done`.

## Stop conditions

- Any allowlist file belongs to another active task.
- Windows state bytes differ for the deterministic fixture.
- A failed or unavailable required verification stage can produce accepted completion.
- Linux locking, replacement or backup tests show lost or corrupted state.
- The port requires weakening privacy, approval, review or sandbox enforcement.
- The selected PowerShell version lacks the required JSON capabilities. Do not silently enable timestamp conversion.
- Windows regression evidence is unavailable. Keep the draft PR pending.
- A second focused verification attempt fails. Follow repository failure handling.

Claude owns implementation on a `claude/` branch and the requested draft PR. Push and PR actions retain their separate L4 gates under `ccx/policy.json:160-161`.

## Risks

1. **False verification success — high.** Missing Windows tests must remain visible failures.
2. **State corruption — high.** Serializer changes can alter timestamps, arrays, numbers and dictionary behaviour.
3. **Ownership leakage — high.** Case folding can collapse distinct Linux paths and checkout baselines.
4. **Windows regression — high.** Both dispatch and the Obsidian bridge consume the shared core at `scripts/codex-dispatch.ps1:216-217` and `scripts/crucible.ps1:24`.
5. **Version compatibility — medium.** The proposed JSON adapter targets the installed PowerShell 7.5.4. Earlier PowerShell 7 versions remain unverified.
6. **Device separation — medium.** Independent cloud and PC checkouts have independent ccx state. Moving a branch does not transfer verification records.

**Untested:** All post-implementation acceptance criteria. Claude owns Linux execution and Windows regression evidence. Codex owns independent verification and review. This planning run changed no files.
