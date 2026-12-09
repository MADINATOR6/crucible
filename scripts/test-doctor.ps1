<# DOCTOR-PV: ccx doctor flags planted leftovers and never writes. Windows PowerShell 5.1, synthetic repos only. #>
$ErrorActionPreference = 'Stop'
$cli = Join-Path $PSScriptRoot 'ccx.ps1'
$core = Join-Path $PSScriptRoot 'ccx-core.ps1'
$sourcePolicy = Join-Path (Split-Path $PSScriptRoot -Parent) 'ccx/policy.json'
$utf8 = New-Object Text.UTF8Encoding $false
$scratch = Join-Path $env:TEMP ('ccx-doc-' + [guid]::NewGuid().ToString('N'))
$oldEnv = @{}; foreach ($name in @('CCX_STATE_DIR','CCX_POLICY')) { $oldEnv[$name] = [Environment]::GetEnvironmentVariable($name,'Process') }
$originalLocation = (Get-Location).ProviderPath
$failures = New-Object 'Collections.Generic.List[string]'
$total = 0; $passed = 0
. $core

function Assert([bool]$Condition, [string]$Message) { if (-not $Condition) { throw $Message } }
function Run([string]$File, [string]$Arguments) {
  $info = New-Object Diagnostics.ProcessStartInfo
  $info.FileName = $File; $info.Arguments = $Arguments; $info.WorkingDirectory = $script:repo
  $info.UseShellExecute = $false; $info.CreateNoWindow = $true
  $info.RedirectStandardOutput = $true; $info.RedirectStandardError = $true
  foreach ($n in @('GIT_DIR','GIT_WORK_TREE','GIT_INDEX_FILE')) { [void]$info.EnvironmentVariables.Remove($n) }
  $p = New-Object Diagnostics.Process; $p.StartInfo = $info; [void]$p.Start()
  $out = $p.StandardOutput.ReadToEndAsync(); $err = $p.StandardError.ReadToEndAsync()
  Assert ($p.WaitForExit(120000)) "timeout: $File $Arguments"
  return @{ Code=$p.ExitCode; Out=$out.Result; Err=$err.Result }
}
function Git([string]$Arguments) { $r = Run 'git.exe' $Arguments; Assert ($r.Code -eq 0) "git $Arguments failed: $($r.Err)"; $r.Out }
function Ccx([string]$Arguments) { Run (Join-Path $PSHOME 'powershell.exe') ("-NoProfile -ExecutionPolicy Bypass -File `"$cli`" " + $Arguments) }
function Doctor {
  $r = Ccx 'doctor -Json'
  try { $report = $r.Out | ConvertFrom-Json } catch { throw "doctor printed no JSON (exit $($r.Code)): $($r.Out) $($r.Err)" }
  $report | Add-Member -NotePropertyName code -NotePropertyValue $r.Code
  return $report
}
function Check($Report, [string]$Name) { @($Report.checks | Where-Object { $_.name -eq $Name })[0] }
function Old([int]$Hours) { [DateTime]::UtcNow.AddHours(-$Hours).ToString('yyyy-MM-ddTHH:mm:ssZ') }
function Hash([string]$Path) { (Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash }
function Fixture {
  $script:repo = Join-Path $scratch ('case-' + $script:total)
  [void][IO.Directory]::CreateDirectory($script:repo)
  $env:CCX_STATE_DIR = Join-Path $scratch ('state-' + $script:total)
  $env:CCX_POLICY = Join-Path $scratch ('policy-' + $script:total + '.json')
  [IO.File]::Copy($sourcePolicy, $env:CCX_POLICY)
  Set-Location -LiteralPath $script:repo
  $null = Git 'init -q'
  $null = Git 'config user.name fixture'; $null = Git 'config user.email fixture@example.test'
  [IO.File]::WriteAllText((Join-Path $repo '.gitignore'), ".ccx-worktrees/`n", $utf8)
  [IO.File]::WriteAllText((Join-Path $repo 'a.txt'), 'a', $utf8)
  $null = Git 'add .gitignore a.txt'; $null = Git '-c core.hooksPath=NUL commit -qm fixture'
}
function Case([string]$Name, [scriptblock]$Body) {
  $script:total++
  try { Fixture; & $Body; $script:passed++; Write-Output "PASS $Name" }
  catch { $m = ($_.Exception.Message -replace '\s+',' ').Trim(); $script:failures.Add("${Name}: $m"); Write-Output "FAIL ${Name}: $m" }
  finally { Set-Location -LiteralPath $originalLocation }
}
function Add-Task([string]$Id) { $r = Ccx "task add -Id $Id -Title Fixture -Type implement -Class normal -Risk low -Owner claude -Owns $($Id.ToLowerInvariant()).txt"; Assert ($r.Code -eq 0) "task add $Id failed: $($r.Out)" }

$sw = [Diagnostics.Stopwatch]::StartNew()
try {
  Case 'a clean repo is safe to run a task' {
    $d = Doctor
    Assert ($d.code -eq 0 -and $d.verdict -eq 'safe to run a task') "verdict: $($d.verdict) exit $($d.code)"
    foreach ($n in 'base-checkout','worktrees','approvals','notifications','claims','branches','git-writable') { Assert ((Check $d $n).result -eq 'PASS') "$n not PASS: $((Check $d $n).detail)" }
  }

  Case 'planted leftovers are each flagged, with a fix line, and nothing is written' {
    # An unmerged agent branch with no task.
    $null = Git 'checkout -q -b codex/old'
    [IO.File]::WriteAllText((Join-Path $repo 'b.txt'), 'b', $utf8); $null = Git 'add b.txt'; $null = Git '-c core.hooksPath=NUL commit -qm side'
    $null = Git 'checkout -q -'
    # A finished, clean, merged ccx worktree.
    Add-Task 'T1'
    $wt = Join-Path $repo '.ccx-worktrees\claude-T1'
    $null = Git "worktree add -q -b claude/t1 `"$wt`""
    # An idle blocked task, a stale approval and an old notification.
    Add-Task 'T2'
    Invoke-CcxLocked { param($s)
      $s.tasks.T1.status = 'done'; $s.tasks.T1.worktree = $wt; $s.tasks.T1.branch = 'claude/t1'; $s.tasks.T1.worktreeCreatedBy = 'ccx'
      $s.tasks.T2.status = 'blocked'
      $s.approvals['A-9001'] = @{ id='A-9001'; status='pending'; action='push'; level='L4'; requested=(Old 72); target='x'; taskId='' }
      $s.notifications = @(@($s.notifications) + @(@{ id='N-9001'; at=(Old 240); level='warn'; text='old'; key='old'; ack=$false; taskId='' }))
    } | Out-Null
    # Invoke-CcxLocked stamps 'updated' only on the state; age the blocked task afterwards, in the same way.
    Invoke-CcxLocked { param($s) $s.tasks.T2.updated = (Old 72) } | Out-Null
    foreach ($i in 1..3) { [IO.File]::WriteAllText((Join-Path $repo "loose$i.txt"), 'x', $utf8) }
    $stateFile = Join-Path $env:CCX_STATE_DIR 'state.json'; $index = Join-Path $repo '.git\index'
    $before = @((Hash $stateFile), (Hash $index), (Get-Item $index).LastWriteTimeUtc.Ticks)
    $d = Doctor
    $after = @((Hash $stateFile), (Hash $index), (Get-Item $index).LastWriteTimeUtc.Ticks)
    Assert ($before[0] -eq $after[0]) 'doctor changed state.json'
    Assert ($before[1] -eq $after[1] -and $before[2] -eq $after[2]) 'doctor touched the git index'
    Assert ($d.code -eq 0 -and $d.verdict -eq 'safe to run a task') "warnings alone must stay safe: $($d.verdict)"
    $expect = @{ 'base-checkout'='3 uncommitted'; 'worktree-prune'='1 finished'; 'approvals'='A-9001'; 'notifications'='1 unread'; 'claims'='T2'; 'branches'='codex/old' }
    foreach ($n in $expect.Keys) {
      $c = Check $d $n
      Assert ($c -and $c.result -eq 'WARN') "$n not flagged: $($c.result) $($c.detail)"
      Assert ($c.detail -match [regex]::Escape($expect[$n])) "$n detail: $($c.detail)"
      Assert ([bool][string]$c.fix) "$n has no fix line"
    }
    Assert ((Check $d 'branches').detail -notmatch 'claude/t1') 'a merged branch was flagged'
  }

  Case 'a planned task keeps its unmerged branch out of the branches warning' {
    Add-Task 'T4'
    $null = Git 'checkout -q -b claude/t4'
    [IO.File]::WriteAllText((Join-Path $repo 't4.txt'), 'x', $utf8); $null = Git 'add t4.txt'; $null = Git '-c core.hooksPath=NUL commit -qm t4'
    $null = Git 'checkout -q -'
    Invoke-CcxLocked { param($s) $s.tasks.T4.branch = 'claude/t4' } | Out-Null
    $c = Check (Doctor) 'branches'
    Assert ($c.result -eq 'PASS') "planned task's branch flagged: $($c.detail)"
  }

  Case 'deny rules that do not stop creating files in .git itself are not a FAIL' {
    $gitDir = Join-Path $repo '.git'
    $me = [Security.Principal.WindowsIdentity]::GetCurrent().User
    $acl = Get-Acl -LiteralPath $gitDir
    $inherit = [Security.AccessControl.InheritanceFlags]::ContainerInherit
    $deny = [Security.AccessControl.AccessControlType]::Deny
    # Codex review, DOCTOR-PV: a WriteAttributes deny, and a CreateFiles deny on child folders only.
    $acl.AddAccessRule((New-Object Security.AccessControl.FileSystemAccessRule($me, 'WriteAttributes', $inherit, 'InheritOnly', $deny)))
    $acl.AddAccessRule((New-Object Security.AccessControl.FileSystemAccessRule($me, 'CreateFiles', $inherit, 'InheritOnly', $deny)))
    $acl.AddAccessRule((New-Object Security.AccessControl.FileSystemAccessRule($me, 'WriteAttributes', 'None', 'None', $deny)))
    Set-Acl -LiteralPath $gitDir -AclObject $acl
    $c = Check (Doctor) 'git-writable'
    Assert ($c.result -ne 'FAIL') "git-writable FAIL on a deny that leaves index.lock creatable: $($c.detail)"
  }

  Case 'an explicit grant on .git beats an inherited deny, as Windows decides it' {
    $me = [Security.Principal.WindowsIdentity]::GetCurrent().User
    $gitDir = Join-Path $repo '.git'
    # Codex review 5, DOCTOR-PV: inherited CreateFiles deny from the parent, explicit CreateFiles grant on .git.
    $parent = Get-Acl -LiteralPath $repo
    $parent.AddAccessRule((New-Object Security.AccessControl.FileSystemAccessRule($me, 'CreateFiles', 'ContainerInherit', 'None', 'Deny')))
    Set-Acl -LiteralPath $repo -AclObject $parent
    $acl = Get-Acl -LiteralPath $gitDir
    $acl.AddAccessRule((New-Object Security.AccessControl.FileSystemAccessRule($me, 'CreateFiles', 'None', 'None', 'Allow')))
    Set-Acl -LiteralPath $gitDir -AclObject $acl
    $rules = @((Get-Acl -LiteralPath $gitDir).GetAccessRules($true, $true, [Security.Principal.SecurityIdentifier]) | Where-Object { $_.IdentityReference -eq $me -and ($_.FileSystemRights -band 'CreateFiles') })
    Assert (@($rules | Where-Object { $_.IsInherited -and $_.AccessControlType -eq 'Deny' }).Count) 'fixture: no inherited deny on .git'
    $c = Check (Doctor) 'git-writable'
    Assert ($c.result -eq 'PASS') "git-writable $($c.result) when an explicit grant wins: $($c.detail)"
    # The same deny made explicit on .git still fails.
    $acl = Get-Acl -LiteralPath $gitDir
    $acl.AddAccessRule((New-Object Security.AccessControl.FileSystemAccessRule($me, 'CreateFiles', 'None', 'None', 'Deny')))
    Set-Acl -LiteralPath $gitDir -AclObject $acl
    $c = Check (Doctor) 'git-writable'
    Assert ($c.result -eq 'FAIL') "git-writable $($c.result) on an explicit deny: $($c.detail)"
  }

  Case 'the nearest inherited rule decides: a parent grant beats a grandparent deny' {
    $me = [Security.Principal.WindowsIdentity]::GetCurrent().User
    # Codex review 6, DOCTOR-PV: grandparent denies CreateFiles, parent grants it, both inherited by .git.
    $outer = Join-Path $repo 'outer'; $mid = Join-Path $outer 'mid'; $inner = Join-Path $mid 'r'
    [void][IO.Directory]::CreateDirectory($inner)
    $script:repo = $inner; Set-Location -LiteralPath $inner
    $null = Git 'init -q'; $null = Git 'config user.name fixture'; $null = Git 'config user.email fixture@example.test'
    [IO.File]::WriteAllText((Join-Path $inner 'a.txt'), 'a', $utf8); $null = Git 'add a.txt'; $null = Git '-c core.hooksPath=NUL commit -qm fixture'
    $acl = Get-Acl -LiteralPath $outer
    $acl.AddAccessRule((New-Object Security.AccessControl.FileSystemAccessRule($me, 'CreateFiles', 'ContainerInherit', 'None', 'Deny')))
    Set-Acl -LiteralPath $outer -AclObject $acl
    $acl = Get-Acl -LiteralPath $mid
    $acl.AddAccessRule((New-Object Security.AccessControl.FileSystemAccessRule($me, 'CreateFiles', 'ContainerInherit', 'None', 'Allow')))
    Set-Acl -LiteralPath $mid -AclObject $acl
    $rules = @((Get-Acl -LiteralPath (Join-Path $inner '.git')).GetAccessRules($false, $true, [Security.Principal.SecurityIdentifier]) | Where-Object { $_.IdentityReference -eq $me -and ($_.FileSystemRights -band 'CreateFiles') })
    Assert ($rules.Count -ge 2 -and $rules[0].AccessControlType -eq 'Allow') "fixture: expected the parent's grant first, got $(@($rules | ForEach-Object { $_.AccessControlType }) -join ',')"
    $c = Check (Doctor) 'git-writable'
    Assert ($c.result -eq 'PASS') "git-writable $($c.result) when the parent's grant wins: $($c.detail)"
  }

  Case 'many loose files or a live task without its worktree says clean up first' {
    Add-Task 'T3'
    $wt = Join-Path $repo '.ccx-worktrees\claude-T3'
    $null = Git "worktree add -q -b claude/t3 `"$wt`""
    Invoke-CcxLocked { param($s) $s.tasks.T3.status = 'active'; $s.tasks.T3.worktree = $wt; $s.tasks.T3.branch = 'claude/t3'; $s.tasks.T3.worktreeCreatedBy = 'ccx' } | Out-Null
    # Pruned from Git too: only the task record still knows the worktree (Codex review, DOCTOR-PV).
    [IO.Directory]::Delete($wt, $true); $null = Git 'worktree prune'
    # In one new folder, which git status --untracked-files=normal would count as a single entry.
    $sub = Join-Path $repo 'new-folder'; [void][IO.Directory]::CreateDirectory($sub)
    foreach ($i in 1..25) { [IO.File]::WriteAllText((Join-Path $sub "loose$i.txt"), 'x', $utf8) }
    $d = Doctor
    Assert ($d.code -eq 1 -and $d.verdict -like 'clean up first: *') "verdict: $($d.verdict) exit $($d.code)"
    Assert ((Check $d 'base-checkout').result -eq 'FAIL' -and (Check $d 'base-checkout').detail -match '^25 ') "loose files not counted one by one: $((Check $d 'base-checkout').detail)"
    Assert ((Check $d 'worktree-missing').result -eq 'FAIL' -and (Check $d 'worktree-missing').detail -match 'T3') 'missing live worktree not FAIL'
    $text = Ccx 'doctor'
    Assert ($text.Code -eq 1 -and ($text.Out -split "`r?`n")[0] -like 'clean up first: *') "first text line: $(($text.Out -split "`r?`n")[0])"
    Assert ($text.Out -match '(?m)^  do: ') 'text output has no do: lines'
  }

  Case 'doctor never offers to prune a worktree an unfinished task still uses (WORKTREE-MATCH-1)' {
    Add-Task 'T1'
    Add-Task 'T2'
    $wt = Join-Path $repo '.ccx-worktrees\claude-T1'
    $null = Git "worktree add -q -b claude/t1 `"$wt`""
    foreach ($liveStatus in @('planned','active','verifying','blocked')) {
      Invoke-CcxLocked { param($s)
        $s.tasks.T1.status = 'done'; $s.tasks.T1.worktree = $wt; $s.tasks.T1.branch = 'claude/t1'; $s.tasks.T1.worktreeCreatedBy = 'ccx'
        $s.tasks.T2.status = $liveStatus; $s.tasks.T2.worktree = $wt; $s.tasks.T2.worktreeCreatedBy = $null
      } | Out-Null
      $d = Doctor
      Assert (-not (Check $d 'worktree-prune')) "doctor offered worktree-prune while T2 was $liveStatus"
      Assert ((Check $d 'worktrees').result -eq 'PASS') "worktrees not PASS while T2 was ${liveStatus}: $((Check $d 'worktrees').detail)"
    }
    # When all tasks at that path are finished, doctor still flags worktree-prune as before.
    Invoke-CcxLocked { param($s) $s.tasks.T2.status = 'done' } | Out-Null
    $d = Doctor
    $p = Check $d 'worktree-prune'
    Assert ($p -and $p.result -eq 'WARN' -and $p.detail -match '1 finished') "finished-only worktree not offered for prune: $($p.detail)"
  }
} finally {
  Set-Location -LiteralPath $originalLocation
  foreach ($name in $oldEnv.Keys) { [Environment]::SetEnvironmentVariable($name, $oldEnv[$name], 'Process') }
  if ([IO.Directory]::Exists($scratch)) { Remove-Item -LiteralPath $scratch -Recurse -Force -ErrorAction SilentlyContinue }
}
Write-Output "$passed/$total passed in $([int]$sw.Elapsed.TotalSeconds)s"
if ($failures.Count) { $failures | ForEach-Object { Write-Output "FAILED $_" }; exit 1 }
exit 0
