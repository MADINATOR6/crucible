<#
CLOUD-CCX-1: ccx on Linux under PowerShell 7. Synthetic data only; every fixture, state store and catalog stays in
this run's own temp folder, and each ccx call is its own process so state really goes through the JSON files.
Run: pwsh -NoProfile -File scripts/test-ccx-linux.ps1   (exit 0 = all cases passed)
#>
$ErrorActionPreference = 'Stop'
if ([IO.Path]::DirectorySeparatorChar -eq '\') { Write-Output 'SKIP Linux-only suite; on Windows run scripts\test-ccx.ps1'; exit 0 }
$cli = Join-Path $PSScriptRoot 'ccx.ps1'
$sourcePolicy = Join-Path (Split-Path $PSScriptRoot -Parent) 'ccx/policy.json'
$pwsh = Join-Path $PSHOME 'pwsh'
$scratch = Join-Path ([IO.Path]::GetTempPath()) ('ccx-linux-' + [guid]::NewGuid().ToString('N'))
$utf8 = New-Object Text.UTF8Encoding $false
$saved = @{}; foreach ($n in 'CCX_STATE_DIR','CCX_POLICY','CODEX_HOME','CCX_VERIFY_PARALLEL') { $saved[$n] = [Environment]::GetEnvironmentVariable($n) }
$passed = 0; $total = 0; $failures = @()

function Assert([bool]$Condition, [string]$Reason) { if (-not $Condition) { throw $Reason } }
function Write-File([string]$Path, [string]$Text) { [void][IO.Directory]::CreateDirectory((Split-Path $Path -Parent)); [IO.File]::WriteAllText($Path, $Text, $utf8) }
function Run-Git([string[]]$GitArgs) { & git -C $script:repo @GitArgs 2>&1 | Out-Null; if ($LASTEXITCODE) { throw "git $($GitArgs -join ' ') failed" } }
function Run-Cli([string[]]$CliArgs, [int]$TimeoutSeconds = 120, [string]$Path) {
    $info = New-Object Diagnostics.ProcessStartInfo
    $info.FileName = $pwsh
    if ($Path) { $info.Environment['PATH'] = $Path }
    foreach ($a in @('-NoProfile', '-File', $cli) + $CliArgs) { $info.ArgumentList.Add($a) }
    $info.WorkingDirectory = $script:repo
    $info.UseShellExecute = $false; $info.RedirectStandardInput = $true; $info.RedirectStandardOutput = $true; $info.RedirectStandardError = $true
    $p = [Diagnostics.Process]::Start($info); $p.StandardInput.Close()
    $out = $p.StandardOutput.ReadToEndAsync(); $err = $p.StandardError.ReadToEndAsync()
    if (-not $p.WaitForExit($TimeoutSeconds * 1000)) { $p.Kill($true); throw "ccx $($CliArgs -join ' ') exceeded ${TimeoutSeconds}s" }
    return @{ Code = $p.ExitCode; Stdout = $out.Result; Stderr = $err.Result }
}
$core = Join-Path $PSScriptRoot 'ccx-core.ps1'
function Run-Core([string]$Code) {
    # Dot-sources ccx-core in a fresh process with this fixture's policy and state, for checks below the CLI.
    $file = Join-Path $scratch ('core-' + [guid]::NewGuid().ToString('N').Substring(0, 8) + '.ps1')
    [IO.File]::WriteAllText($file, (". '" + $core.Replace("'", "''") + "'`n" + $Code), $utf8)
    Push-Location $script:repo
    try { $lines = @(& $pwsh -NoProfile -File $file 2>&1 | ForEach-Object { "$_" }) } finally { Pop-Location }
    return ,$lines
}
function Check-Code($Result, [int]$Expected, [string]$What) {
    Assert ($Result.Code -eq $Expected) "$What exit $($Result.Code), expected $Expected; out=$(($Result.Stdout + $Result.Stderr).Trim())"
}
function New-Fixture {
    $script:repo = Join-Path $scratch ('repo-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
    [void][IO.Directory]::CreateDirectory($script:repo)
    $env:CCX_STATE_DIR = Join-Path $script:repo '.ccx-state'
    $env:CCX_POLICY = Join-Path $scratch 'policy.json'
    $env:CODEX_HOME = Join-Path $scratch 'codex-home'
    Remove-Item Env:CCX_VERIFY_PARALLEL -ErrorAction SilentlyContinue
    Run-Git @('init', '-q', '-b', 'main')
    Run-Git @('config', 'user.name', 'CCX synthetic test')
    Run-Git @('config', 'user.email', 'ccx@example.test')
    Write-File (Join-Path $script:repo 'docs/a.md') "synthetic`n"
    Write-File (Join-Path $script:repo '.gitignore') ".ccx-state/`n"
    Run-Git @('add', '-A'); Run-Git @('commit', '-qm', 'synthetic fixture')
}
function Case([string]$Name, [scriptblock]$Body) {
    $script:total++
    try { New-Fixture; & $Body; $script:passed++; Write-Output "PASS $Name" }
    catch { $m = ($_.Exception.Message -replace '\s+', ' ').Trim(); $script:failures += "FAIL ${Name}: $m"; Write-Output "FAIL ${Name}: $m" }
}
function Add-DocsTask([string]$Id = 'L1', [string]$Owns = 'docs/') {
    Check-Code (Run-Cli @('task', 'add', '-Id', $Id, '-Title', 'Synthetic docs task', '-Type', 'docs', '-Class', 'routine', '-Risk', 'low', '-Owner', 'claude', '-Owns', $Owns)) 0 'task add'
    Check-Code (Run-Cli @('task', 'start', '-Id', $Id)) 0 'task start'
}

try {
    [void][IO.Directory]::CreateDirectory($scratch)
    [void][IO.Directory]::CreateDirectory((Join-Path $scratch 'codex-home'))
    $policy = ConvertFrom-Json ([IO.File]::ReadAllText($sourcePolicy)) -AsHashtable
    [IO.File]::WriteAllText((Join-Path $scratch 'policy.json'), [IO.File]::ReadAllText($sourcePolicy), $utf8)
    [IO.File]::WriteAllText((Join-Path (Join-Path $scratch 'codex-home') $policy.models.codex.catalogFile), (ConvertTo-Json -Compress -Depth 5 @{ models = @(@{ slug = $policy.models.codex.default }) }), $utf8)

    Case 'policy loads and quick health runs' {
        $r = Run-Cli @('health', '-Quick')
        # The fixture has no Codex sign-in, so FAIL rows are expected: the exit code must say so, never 0 beside a FAIL.
        $hasFail = $r.Stdout -cmatch '(?m)^FAIL '
        Assert (($r.Code -ne 0) -eq $hasFail) "health exit $($r.Code) does not match its rows (FAIL present: $hasFail)"
        Assert ($r.Stdout -match 'PASS policy') "policy did not load: $($r.Stdout)"
        Assert ($r.Stdout -match 'PASS state-dir') "state store unusable: $($r.Stdout)"
    }

    Case 'docs task: add, start, verify, refused done, non-owner review, done (separate processes)' {
        Add-DocsTask
        Write-File (Join-Path $script:repo 'docs/a.md') "synthetic, changed`n"
        $v = Run-Cli @('verify', '-TaskId', 'L1')
        Check-Code $v 0 'verify'
        Check-Code (Run-Cli @('task', 'done', '-Id', 'L1')) 8 'done without review'
        Check-Code (Run-Cli @('task', 'review', '-Id', 'L1', '-Result', 'pass', '-By', 'claude')) 2 'owner reviewing its own task'
        Check-Code (Run-Cli @('task', 'review', '-Id', 'L1', '-Result', 'pass', '-By', 'codex')) 0 'non-owner review'
        Check-Code (Run-Cli @('task', 'done', '-Id', 'L1')) 0 'done'
        $show = Run-Cli @('task', 'show', '-Id', 'L1', '-Json')
        Assert ((ConvertFrom-Json $show.Stdout).status -eq 'done') "status after done: $($show.Stdout)"
    }

    Case 'a change after verify makes done refuse (stale fingerprint)' {
        Add-DocsTask
        Write-File (Join-Path $script:repo 'docs/a.md') "first change`n"
        Check-Code (Run-Cli @('verify', '-TaskId', 'L1')) 0 'verify'
        Check-Code (Run-Cli @('task', 'review', '-Id', 'L1', '-Result', 'pass', '-By', 'codex')) 0 'review'
        Write-File (Join-Path $script:repo 'docs/a.md') "changed again after verify`n"
        Check-Code (Run-Cli @('task', 'done', '-Id', 'L1')) 8 'done after a later change'
    }

    Case 'case-distinct files stay apart: docs/A.md is not owned by docs/a.md' {
        Add-DocsTask 'L1' 'docs/a.md'
        Write-File (Join-Path $script:repo 'docs/a.md') "owned change`n"
        Write-File (Join-Path $script:repo 'docs/A.md') "a different file on Linux`n"
        $v = Run-Cli @('verify', '-TaskId', 'L1')
        Assert ($v.Code -ne 0) 'verify passed although docs/A.md is outside the task'
        Assert ($v.Stdout -cmatch 'docs/A\.md') "scope failure does not name docs/A.md: $($v.Stdout)"
    }

    Case 'a dirty baseline file does not hide a case-distinct new file' {
        Write-File (Join-Path $script:repo 'outside/a.md') "dirty before the task`n"
        Add-DocsTask
        Write-File (Join-Path $script:repo 'outside/A.md') "new after task add`n"
        $v = Run-Cli @('verify', '-TaskId', 'L1')
        Assert ($v.Code -ne 0 -and $v.Stdout -cmatch 'outside/A\.md') "the baseline outside/a.md hid outside/A.md: $($v.Stdout)"
    }

    Case 'symmetry: CLAUDE.md beside a new agents.md is not a change to AGENTS.md' {
        Write-File (Join-Path $script:repo 'AGENTS.md') "synthetic`n"
        Write-File (Join-Path $script:repo 'CLAUDE.md') "synthetic`n"
        Run-Git @('add', '-A'); Run-Git @('commit', '-qm', 'instruction files')
        Write-File (Join-Path $script:repo 'CLAUDE.md') "synthetic, changed`n"
        Write-File (Join-Path $script:repo 'agents.md') "a different file on Linux`n"
        $v = Run-Cli @('verify', '-Stage', 'symmetry')
        Assert ($v.Code -ne 0 -and $v.Stdout -cmatch 'CLAUDE\.md changed without AGENTS\.md') "symmetry passed on agents.md: $($v.Stdout)"
    }

    Case 'a staged deletion of an owned script still runs its test stages' {
        Write-File (Join-Path $script:repo 'scripts/ccx-fixture.ps1') "# synthetic`n"
        Write-File (Join-Path $script:repo 'notes/keep.md') "synthetic`n"
        Run-Git @('add', '-A'); Run-Git @('commit', '-qm', 'owned files')
        Check-Code (Run-Cli @('task', 'add', '-Id', 'L3', '-Title', 'Synthetic deletion', '-Type', 'implement', '-Class', 'routine', '-Risk', 'low', '-Owner', 'claude', '-Owns', 'scripts/ccx-fixture.ps1,notes/keep.md')) 0 'task add'
        Check-Code (Run-Cli @('task', 'start', '-Id', 'L3')) 0 'task start'
        Run-Git @('rm', '-q', 'scripts/ccx-fixture.ps1')
        $v = Run-Cli @('verify', '-TaskId', 'L3')
        Assert ($v.Code -ne 0) "verify passed after deleting an owned script: $($v.Stdout)"
        Assert ($v.Stdout -cmatch 'FAIL tests-ccx needs Windows') "the deleted script's test stage did not apply: $($v.Stdout)"
        # Committing the deletion takes it out of git status as well: the diff since the task began still counts it.
        Run-Git @('commit', '-qm', 'delete the owned script')
        $v = Run-Cli @('verify', '-TaskId', 'L3')
        Assert ($v.Code -ne 0 -and $v.Stdout -cmatch 'FAIL tests-ccx needs Windows') "a committed deletion dropped the script's test stage: $($v.Stdout)"
    }

    Case 'a backslash in a Linux path is refused, never rewritten to another file' {
        Check-Code (Run-Cli @('task', 'add', '-Id', 'L4', '-Title', 'Synthetic', '-Type', 'docs', '-Class', 'routine', '-Risk', 'low', '-Owner', 'claude', '-Owns', 'docs\a.md')) 2 'task add with a backslash'
        Write-File (Join-Path $script:repo 'docs/sub/bad.json') '{"read":"the wrong file"}'
        # Join-Path turns \ into / on Linux, so the name is built by hand: docs/ holds a file called "sub\bad.json".
        [IO.File]::WriteAllText($script:repo + '/docs/sub\bad.json', '{"v":1,}', $utf8)
        Assert ([IO.File]::Exists($script:repo + '/docs/sub\bad.json')) 'fixture file with a backslash was not created'
        # Every command that lists the checkout's changes refuses it, task add (the baseline) first.
        $v = Run-Cli @('task', 'add', '-Id', 'L1', '-Title', 'Synthetic docs task', '-Type', 'docs', '-Class', 'routine', '-Risk', 'low', '-Owner', 'claude', '-Owns', 'docs/')
        Check-Code $v 2 'task add beside a file named with a backslash'
        Assert (($v.Stdout + $v.Stderr) -match 'backslash' -and ($v.Stdout + $v.Stderr).Contains('docs/sub\bad.json')) "no backslash message naming the file: $($v.Stdout)$($v.Stderr)"
    }

    Case 'a root file named docs\x.md is not counted as the owned docs/x.md' {
        Add-DocsTask
        # Created after task add, so it is the task's change and not part of the baseline.
        [IO.File]::WriteAllText($script:repo + '/docs\x.md', 'outside the owned folder', $utf8)
        $v = Run-Cli @('verify', '-TaskId', 'L1')
        $all = $v.Stdout + $v.Stderr
        Assert ($v.Code -eq 2 -and $all -match 'backslash' -and $all.Contains('docs\x.md')) "a root file docs\x.md was not refused by name: $all"
    }

    Case 'a file named tasks/.\B.md is not read as the brief tasks/B.md' {
        Write-File (Join-Path $script:repo 'tasks/B.md') "---`ncrucible: brief`n---`nsynthetic brief`n"
        Run-Git @('add', '-A'); Run-Git @('commit', '-qm', 'synthetic brief')
        Add-DocsTask
        [IO.File]::WriteAllText($script:repo + '/tasks/.\B.md', 'not a brief', $utf8)
        $v = Run-Cli @('verify', '-TaskId', 'L1')
        $all = $v.Stdout + $v.Stderr
        Assert ($v.Code -eq 2 -and $all -match 'backslash' -and $all.Contains('tasks/.\B.md')) "tasks/.\B.md was not refused by name: $all"
    }

    Case 'a dirty baseline file with a composed accent does not hide its decomposed twin' {
        $composed = 'outside/caf' + [string][char]0x00E9 + '.md'
        $decomposed = 'outside/cafe' + [string][char]0x0301 + '.md'
        Write-File (Join-Path $script:repo $composed) 'baseline'
        Add-DocsTask
        Write-File (Join-Path $script:repo $decomposed) 'new'
        Assert ([IO.Directory]::GetFiles((Join-Path $script:repo 'outside')).Count -eq 2) 'the two accent forms are not two files here'
        $v = Run-Cli @('verify', '-TaskId', 'L1')
        Assert ($v.Code -eq 1 -and $v.Stdout -cmatch '(?m)^FAIL scope') "the decomposed name passed scope: $($v.Stdout)$($v.Stderr)"
    }

    Case 'a checkout named through a link keeps its baseline' {
        Add-DocsTask
        Write-File (Join-Path $script:repo 'outside/late.md') 'outside the owned folder'
        $alias = Join-Path $scratch ('alias-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
        $null = New-Item -ItemType SymbolicLink -Path $alias -Target $script:repo
        Check-Code (Run-Cli @('task', 'start', '-Id', 'L1', '-Worktree', $alias)) 0 'restart through the link'
        $v = Run-Cli @('verify', '-TaskId', 'L1')
        Assert ($v.Code -eq 1 -and $v.Stdout -cmatch '(?m)^FAIL scope') "a restart through a link took a fresh baseline: $($v.Stdout)$($v.Stderr)"
    }

    Case 'strict JSON: a trailing comma fails the json stage and a NaN credit is refused' {
        Write-File (Join-Path $script:repo 'docs/bad.json') '{"v":1,}'
        Add-DocsTask
        $v = Run-Cli @('verify', '-TaskId', 'L1')
        Assert ($v.Code -ne 0 -and $v.Stdout -cmatch 'docs/bad\.json: invalid JSON') "a trailing comma passed: $($v.Stdout)"
        $parse = Run-Core "foreach (`$t in '{""credits"":NaN}', '{""a"":1} // c', '{""a"":1}') { try { `$null = `$script:CcxJson.DeserializeObject(`$t); 'ok' } catch { 'refused' } }"
        Assert (($parse -join ',') -ceq 'refused,refused,ok') "adapter accepted non-JSON: $($parse -join ',')"
        Check-Code (Run-Cli @('task', 'add', '-Id', 'L5', '-Title', 'Synthetic media', '-Type', 'media-generate', '-Class', 'routine', '-Risk', 'low', '-Owner', 'codex', '-Owns', 'media-out/higgsfield/p1/', '-CreditCap', '5')) 0 'media task add'
        Write-File (Join-Path $script:repo 'media-out/higgsfield/p1/log.jsonl') ('{"task":"L5","credits":"NaN"}' + "`n")
        $d = Run-Cli @('task', 'done', '-Id', 'L5')
        Check-Code $d 8 'done with a NaN credit'
        Assert (($d.Stdout + $d.Stderr) -match 'readable ledger') "a NaN credit was not refused: $($d.Stdout)$($d.Stderr)"
    }

    Case 'redaction keeps keys that differ only by case (two checkouts on Linux)' {
        $out = Run-Core "`$v = ConvertFrom-Json '{""baselines"":{""/tmp/W"":[""a""],""/tmp/w"":[""b""]}}' -AsHashtable; `$c = Protect-CcxValue -Value `$v -Policy (Get-CcxPolicy); `$c.baselines.Count; `$script:CcxJson.Serialize(`$c)"
        Assert ($out.Count -eq 2 -and $out[0] -eq '2') "case-distinct keys were merged or refused: $($out -join ' | ')"
        Assert ($out[1] -cmatch '"/tmp/W":\["a"\]' -and $out[1] -cmatch '"/tmp/w":\["b"\]') "serialised keys: $($out[1])"
    }

    Case 'a linked brief is never read as a brief' {
        $outsideBrief = Join-Path $scratch ('brief-' + [guid]::NewGuid().ToString('N').Substring(0, 8) + '.md')
        Write-File $outsideBrief "---`ncrucible: brief`n---`nsynthetic`n"
        Write-File (Join-Path $script:repo 'tasks/real.md') "---`ncrucible: brief`n---`nsynthetic`n"
        New-Item -ItemType SymbolicLink -Path (Join-Path $script:repo 'tasks/link.md') -Target $outsideBrief | Out-Null
        $out = Run-Core "Test-CcxBrief -Root '$($script:repo)' -Path 'tasks/real.md'; Test-CcxBrief -Root '$($script:repo)' -Path 'tasks/link.md'"
        Assert (($out -join ',') -ceq 'True,False') "brief detection through a link: $($out -join ',')"
    }

    foreach ($parallel in @($false, $true)) {
        $label = if ($parallel) { ' (parallel)' } else { '' }
        Case "a Windows-only test stage fails on Linux, never skips$label" {
            if ($parallel) { $env:CCX_VERIFY_PARALLEL = '1' }
            Check-Code (Run-Cli @('task', 'add', '-Id', 'L2', '-Title', 'Synthetic ccx change', '-Type', 'implement', '-Class', 'routine', '-Risk', 'low', '-Owner', 'claude', '-Owns', 'scripts/ccx-fixture.ps1')) 0 'task add'
            Check-Code (Run-Cli @('task', 'start', '-Id', 'L2')) 0 'task start'
            Write-File (Join-Path $script:repo 'scripts/ccx-fixture.ps1') "# synthetic`n"
            $v = Run-Cli @('verify', '-TaskId', 'L2')
            Assert ($v.Code -ne 0) "verify passed without running the Windows test stage: $($v.Stdout)"
            # Every command stage whose globs match the file, read from the policy, fails; none skips or passes.
            $stages = @($policy.verify.stages | Where-Object { $_.command -and (-not $_.when -or @($_.when | Where-Object { 'scripts/ccx-fixture.ps1' -like $_ }).Count) } | ForEach-Object { $_.name })
            Assert ($stages.Count -ge 3) "expected the ccx test stages to apply, found: $($stages -join ',')"
            foreach ($name in $stages) {
                Assert ($v.Stdout -cmatch "FAIL $([regex]::Escape($name)) needs Windows") "$name was not reported as a Windows-only failure: $($v.Stdout)"
            }
            Assert ($v.Stdout -notmatch 'SKIP tests-') 'a test stage was skipped'
        }
    }

    Case 'Windows-only commands refuse before doing anything' {
        Add-DocsTask
        $before = (& git -C $script:repo worktree list --porcelain) -join "`n"
        $w = Run-Cli @('worktree', 'add', '-TaskId', 'L1')
        Check-Code $w 2 'worktree add'
        Assert ($w.Stdout -match 'Windows only') "no Windows-only message: $($w.Stdout)"
        Assert ((& git -C $script:repo worktree list --porcelain) -join "`n" -eq $before) 'worktree add changed the worktree list'
        Check-Code (Run-Cli @('doctor')) 2 'doctor'
        Check-Code (Run-Cli @('merge-check', '-Branch', 'main')) 2 'merge-check'
        Check-Code (Run-Cli @('worktree', 'list')) 0 'worktree list'
    }

    Case 'a symlink in a task''s paths is refused, never followed' {
        New-Item -ItemType SymbolicLink -Path (Join-Path $script:repo 'docs/link.md') -Target '/etc/hostname' | Out-Null
        Add-DocsTask -Owns 'docs/link.md'
        $v = Run-Cli @('verify', '-TaskId', 'L1')
        Check-Code $v 2 'verify of an owned symlink'
        Assert (($v.Stdout + $v.Stderr) -match 'Reparse points') "no refusal message: $($v.Stdout)$($v.Stderr)"
        Write-File (Join-Path $script:repo 'notes/real.md') "synthetic`n"
        New-Item -ItemType SymbolicLink -Path (Join-Path $script:repo 'notes/link.md') -Target '/etc' | Out-Null
        Add-DocsTask -Id 'L2' -Owns 'notes/'
        $d = Run-Cli @('verify', '-TaskId', 'L2')
        Check-Code $d 2 'verify of a folder holding a symlink'
        Assert (($d.Stdout + $d.Stderr) -match 'Reparse points') "no refusal message: $($d.Stdout)$($d.Stderr)"
    }

    Case 'a Gemini job routes when agy is on PATH and defers with the reason when it is not' {
        Assert (-not (Test-Path '/usr/bin/agy') -and -not (Test-Path '/bin/agy')) 'agy sits in /usr/bin or /bin, so this case cannot hide it'
        $bin = Join-Path $scratch 'fake-bin'
        Write-File (Join-Path $bin 'agy') "#!/bin/sh`necho 1.6.1`n"
        & chmod +x (Join-Path $bin 'agy')
        $found = Run-Cli @('route', '-Type', 'source-research', '-Class', 'normal') -Path ($bin + ':/usr/bin:/bin')
        Check-Code $found 0 'route with agy'
        $r = ConvertFrom-Json $found.Stdout
        Assert ($r.route -eq 'worker' -and $r.provider -eq 'gemini') "expected a Gemini worker route: $($found.Stdout)"
        $missing = Run-Cli @('route', '-Type', 'source-research', '-Class', 'normal') -Path '/usr/bin:/bin'
        Check-Code $missing 0 'route without agy'
        $r = ConvertFrom-Json $missing.Stdout
        Assert ($r.route -eq 'defer' -and (@($r.reasons) -join ' ') -match 'agy not on PATH') "expected a defer naming agy: $($missing.Stdout)"
    }

    Case 'an L4 gate stays pending and a script cannot approve it' {
        $g = Run-Cli @('gate', '-Action', 'push', '-Target', 'origin/synthetic')
        Check-Code $g 10 'gate push'
        Assert ($g.Stdout -match 'A-\d{4}') "no approval id: $($g.Stdout)"
        Check-Code (Run-Cli @('approve', '-Id', $Matches[0])) 12 'approve without an interactive console'
        Check-Code (Run-Cli @('gate', '-Action', 'test')) 0 'L2 local test gate'
    }

    Case 'two writers at once keep the state file valid' {
        $jobs = foreach ($n in 1..4) { Start-ThreadJob -ArgumentList $n, $script:repo -ScriptBlock { param($n, $repo) Set-Location $repo; & $using:pwsh -NoProfile -File $using:cli event add -Type user -Key "parallel-$n" -Data '{"message":"synthetic"}' | Out-Null; $LASTEXITCODE } }
        $codes = @($jobs | Wait-Job -Timeout 120 | Receive-Job)
        Assert ($codes.Count -eq 4 -and -not @($codes | Where-Object { $_ -ne 0 }).Count) "event writers failed: $($codes -join ',')"
        $state = ConvertFrom-Json ([IO.File]::ReadAllText((Join-Path $env:CCX_STATE_DIR 'state.json'))) -AsHashtable
        Assert (@($state.eventQueue).Count -eq 4) "expected 4 queued events, found $(@($state.eventQueue).Count)"
        $keys = @($state.eventQueue | ForEach-Object { $_.key } | Sort-Object -Unique -CaseSensitive)
        Assert (($keys -join ',') -ceq 'parallel-1,parallel-2,parallel-3,parallel-4') "event keys: $($keys -join ',')"
        $ids = @($state.eventQueue | ForEach-Object { [string]$_.id } | Where-Object { $_ -cmatch '^E-[0-9a-f]{8}$' } | Sort-Object -Unique -CaseSensitive)
        Assert ($ids.Count -eq 4) "event ids are missing or repeated: $(@($state.eventQueue | ForEach-Object { $_.id }) -join ',')"
        $bak = Join-Path $env:CCX_STATE_DIR 'state.json.bak'
        Assert (Test-Path -LiteralPath $bak) 'no state.json.bak after four writes'
        $null = [System.Text.Json.JsonDocument]::Parse([IO.File]::ReadAllText($bak))
    }

    # SCAN-1: .NET's \b counts a letter such as e-acute as a word character and its (?i) follows the culture, where Turkish
    # lowercases I to a dotless i; the new patterns must catch a token glued to a letter and capital keys under tr-TR.
    Case 'SCAN-1: Google tokens and quoted keys redact after a letter and under Turkish culture' {
        . (Join-Path $PSScriptRoot 'ccx-core.ps1')
        $e = [string][char]0xE9
        Assert ((Protect-CcxText ($e + 'ya' + '29.' + ('a' * 24))) -ceq ($e + '[REDACTED]')) 'a token after a letter was missed'
        # Codex's review 6: an earlier pattern takes a piece out of the token; what is left on both sides goes too.
        foreach ($t in ('ya' + '29.'), ('1' + '//')) { foreach ($n in 5, 30) {
            Assert ((Protect-CcxText ($t + ('a' * $n) + '-AKIA' + ('B' * 16) + '-tail')) -ceq '[REDACTED]') "a piece of a token stayed ($n)"
        }
            # Review 7: the piece may stand at the token's start; 20 characters make a token, 19 do not.
            Assert ((Protect-CcxText ($t + 'AKIA' + ('B' * 16) + '-tail')) -ceq '[REDACTED]') 'the tail after a piece at the start stayed'
            Assert ((Protect-CcxText ($t + ('a' * 20))) -ceq '[REDACTED]') '20 characters were missed'
            Assert ((Protect-CcxText ($t + ('a' * 19))) -ceq ($t + ('a' * 19))) '19 characters were taken for a token'
        }
        # Packed data (base64) holds 1// by chance: with 64 of its characters and a + or / before it, it is no token.
        $packed = ('Ab9/' * 16) + '+1' + '//' + ('D' * 30)
        Assert ((Protect-CcxText $packed) -ceq $packed) 'packed data was taken for a token'
        Assert ((Protect-CcxText $packed.Substring(1)) -ceq ($packed.Substring(1, 64) + '[REDACTED]')) 'a token after a short run was missed'
        # Fix round 2 (Codex's review 2): .NET's \s lacks U+FEFF, which JavaScript's has, so the policy spells out the union of both;
        # and the quoted key runs before the bare tokens, so the key goes with its token.
        $k = '"pass' + 'word":'
        Assert ((Protect-CcxText ($k + '=' + ('n' * 10))) -ceq '[REDACTED]') 'a value after := was missed'
        Assert ((Protect-CcxText ($k + [string][char]0xFEFF + '"' + ('b' * 10) + '"')) -ceq '[REDACTED]') 'a value after U+FEFF was missed'
        Assert ((Protect-CcxText ('"access_' + 'token' + '": "' + 'ya' + '29.' + ('a' * 30) + '"')) -ceq '[REDACTED]') 'the quoted key did not run before the token'
        # Codex's review 4: a backtick inside a value is an ordinary character, and hides no escape after it.
        $bt = [string][char]96
        Assert ((Protect-CcxText ('{' + $k + '"abc' + $bt + 'defg"}')) -ceq '{[REDACTED]') 'a value with a backtick was missed'
        Assert ((Protect-CcxText ('{' + $k + '"' + $bt + '\"' + ('b' * 10) + '"}')) -ceq '{[REDACTED]') 'a backtick hid the escape after it'
        # Codex's review 10: a line that ends inside another field takes the line with that field's value along.
        foreach ($gap in ":`n", "`n:", " `r`n`t: `r`n") {
            Assert ((Protect-CcxText ('{' + $k + '"abcdefgh","client_' + 'secret"' + $gap + '"' + ('i' * 9) + "`"}`nnext")) -ceq "{[REDACTED]`nnext") 'a second value on the next line stayed'
        }
        # Codex's review 11: the file scan of the secrets stage reports a file that holds a quoted key and each bare token.
        $scan = Join-Path ([IO.Path]::GetTempPath()) ('ccx-scan-' + [guid]::NewGuid().ToString('N')); $null = New-Item -ItemType Directory -Path $scan
        try {
            [IO.File]::WriteAllText((Join-Path $scan 'key.json'), '{' + $k + '"abcdefgh"}')
            [IO.File]::WriteAllText((Join-Path $scan 'access.txt'), 'ya' + '29.' + ('a' * 24))
            [IO.File]::WriteAllText((Join-Path $scan 'refresh.txt'), '1' + '//' + ('a' * 24))
            [IO.File]::WriteAllText((Join-Path $scan 'clean.txt'), 'nothing here')
            $hits = @(Test-CcxSecretsInPaths -Root $scan -Paths @('key.json', 'access.txt', 'refresh.txt', 'clean.txt') | ForEach-Object { "$($_.path):$($_.line)" })
            Assert (($hits -join ' ') -ceq 'key.json:1 access.txt:1 refresh.txt:1') "the file scan reported: $($hits -join ' ')"
        } finally { Remove-Item -LiteralPath $scan -Recurse -Force }
        $compare = 'const a = "pass' + 'word" ===fieldName;'
        Assert ((Protect-CcxText $compare) -ceq $compare) 'a strict comparison was taken for a secret'
        $old = [Threading.Thread]::CurrentThread.CurrentCulture
        try {
            [Threading.Thread]::CurrentThread.CurrentCulture = [Globalization.CultureInfo]::GetCultureInfo('tr-TR')
            Assert ([Threading.Thread]::CurrentThread.CurrentCulture.Name -eq 'tr-TR') 'the culture did not change'
            Assert ((Protect-CcxText ('"API_' + 'KEY": "' + ('a' * 12) + '"')) -ceq '[REDACTED]') 'capital key missed under tr-TR'
            Assert (@(Find-CcxSecrets -Text ('"CLIENT_' + 'SECRET' + '": "' + ('b' * 12) + '"')).Count -eq 1) 'capital key not found under tr-TR'
            # Codex's review 3: under en-AU a case-blind .NET match folded a dotted capital I into i, so a value shaped like
            # [REDACTED:emaIl] with that letter passed as a marker. The keys are now spelled letter by letter with no
            # case-blind flag, so only the exact markers pass, under every culture.
            [Threading.Thread]::CurrentThread.CurrentCulture = [Globalization.CultureInfo]::GetCultureInfo('en-AU')
            $dotted = '"pass' + 'word": "[REDACTED:ema' + [string][char]0x130 + 'l]"'
            Assert ((Protect-CcxText $dotted) -ceq '[REDACTED]') 'a culture-folded marker passed as a marker under en-AU'
            $exact = '{"p' + 'wd": "[REDACTED:email]"}'
            Assert ((Protect-CcxText $exact) -ceq $exact) 'the exact marker was changed'
        } finally { [Threading.Thread]::CurrentThread.CurrentCulture = $old }
    }
} finally {
    foreach ($n in $saved.Keys) { [Environment]::SetEnvironmentVariable($n, $saved[$n]) }
    $full = [IO.Path]::GetFullPath($scratch)
    if ((Split-Path $full -Leaf) -cmatch '^ccx-linux-[0-9a-f]{32}$' -and (Test-Path -LiteralPath $full)) { Remove-Item -LiteralPath $full -Recurse -Force }
}
Write-Output "$passed/$total passed"
if ($failures.Count) { exit 1 }
exit 0
