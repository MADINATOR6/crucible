<# CCX-2 synthetic operations regression suite. Windows PowerShell 5.1. #>
$ErrorActionPreference = 'Stop'
$cli = Join-Path $PSScriptRoot 'ccx.ps1'
$core = Join-Path $PSScriptRoot 'ccx-core.ps1'
$ops = Join-Path $PSScriptRoot 'ccx-ops.ps1'
$sourcePolicy = Join-Path (Split-Path $PSScriptRoot -Parent) 'ccx/policy.json'
$utf8 = New-Object Text.UTF8Encoding $false
Add-Type -AssemblyName System.Web.Extensions
$json = New-Object Web.Script.Serialization.JavaScriptSerializer
$json.MaxJsonLength = [int]::MaxValue
$powershell = Join-Path $PSHOME 'powershell.exe'
$scratch = Join-Path $env:TEMP ('ccx-t2o-' + [guid]::NewGuid().ToString('N'))
$originalLocation = (Get-Location).ProviderPath
$oldEnv = @{}
foreach ($name in @('CCX_STATE_DIR','CCX_POLICY','CODEX_HOME','PATH','CCX_VERIFY_PARALLEL')) { $oldEnv[$name] = [Environment]::GetEnvironmentVariable($name,'Process') }
$children = New-Object 'Collections.Generic.List[object]'
$failures = New-Object 'Collections.Generic.List[string]'
$total = 0; $passed = 0; $skipped = 0; $created = $false

function Assert([bool]$Condition, [string]$Message) { if (-not $Condition) { throw $Message } }
function Write-Text([string]$Path, [string]$Text) { [IO.File]::WriteAllText($Path,$Text,$utf8) }
function Write-Json([string]$Path, $Value) { Write-Text $Path ($json.Serialize($Value)) }
function Read-Json([string]$Path) { $json.DeserializeObject([IO.File]::ReadAllText($Path,$utf8)) }
function Quote-Ps([string]$Value) { "'" + $Value.Replace("'","''") + "'" }
function Run-Process([string]$File, [string]$Arguments, [string]$Directory = $script:repo) {
  $info = New-Object Diagnostics.ProcessStartInfo
  $info.FileName = $File; $info.Arguments = $Arguments; $info.WorkingDirectory = $Directory
  $info.UseShellExecute = $false; $info.CreateNoWindow = $true
  $info.RedirectStandardInput = $true; $info.RedirectStandardOutput = $true; $info.RedirectStandardError = $true
  foreach ($name in @('GIT_DIR','GIT_WORK_TREE','GIT_COMMON_DIR','GIT_INDEX_FILE','GIT_OBJECT_DIRECTORY','GIT_ALTERNATE_OBJECT_DIRECTORIES','GIT_NAMESPACE')) { [void]$info.EnvironmentVariables.Remove($name) }
  $p = New-Object Diagnostics.Process; $p.StartInfo = $info
  [void]$p.Start(); $p.StandardInput.Close()
  $out = $p.StandardOutput.ReadToEndAsync(); $err = $p.StandardError.ReadToEndAsync()
  $children.Add($p)
  Assert ($p.WaitForExit(90000)) "child timeout: $File"
  Assert ($out.Wait(5000) -and $err.Wait(5000)) 'child output timeout'
  return @{ Code=$p.ExitCode; Out=$out.Result; Err=$err.Result }
}
function Run-Git([string[]]$Arguments, [string]$Directory = $script:repo) {
  $argsText = (@($Arguments) | ForEach-Object { ConvertTo-CcxArgument $_ }) -join ' '
  $r = Run-Process 'git.exe' $argsText $Directory
  Assert ($r.Code -eq 0) "git failed: $($r.Err)"
  return $r.Out
}
$script:cliWorker = $null
function Stop-CliWorker {
  if (-not $script:cliWorker) { return }
  $w = $script:cliWorker; $script:cliWorker = $null
  try { $w.Process.StandardInput.Close() } catch { }
  try { if (-not $w.Process.WaitForExit(2000)) { $w.Process.Kill(); [void]$w.Process.WaitForExit(2000) } } catch { }
  try { $w.Process.Dispose() } catch { }
}
function Start-CliWorker {
  if ($script:cliWorker -and -not $script:cliWorker.Process.HasExited) { return $script:cliWorker }
  Stop-CliWorker
  $workerScript = @'
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Web.Extensions
$utf8 = New-Object Text.UTF8Encoding $false
$ser = New-Object Web.Script.Serialization.JavaScriptSerializer
$ser.MaxJsonLength = [int]::MaxValue
$protoOut = [Console]::Out
$protoErr = [Console]::Error
$homeDir = (Get-Location).ProviderPath
while ($null -ne ($line = [Console]::In.ReadLine())) {
  if (-not $line) { continue }
  $req = $ser.DeserializeObject($utf8.GetString([Convert]::FromBase64String($line)))
  foreach ($k in $req.env.Keys) { [Environment]::SetEnvironmentVariable($k, $req.env[$k], 'Process') }
  $swOut = New-Object IO.StringWriter
  $swErr = New-Object IO.StringWriter
  $code = 0
  try {
    Set-Location -LiteralPath $req.cwd
    [Environment]::CurrentDirectory = $req.cwd
    [Console]::SetOut($swOut)
    [Console]::SetError($swErr)
    $global:LASTEXITCODE = 0
    $psItems = @(& ([scriptblock]::Create($req.cmd)) 6>&1)
    foreach ($item in $psItems) { if ($null -ne $item) { $swOut.WriteLine([string]$item) } }
    $code = [int]$global:LASTEXITCODE
  } catch {
    $swErr.WriteLine(($_ | Out-String))
    $code = 1
  } finally {
    [Console]::SetOut($protoOut)
    [Console]::SetError($protoErr)
    try { Set-Location -LiteralPath $homeDir; [Environment]::CurrentDirectory = $homeDir } catch { }
    if ($code -ne 0) { [GC]::Collect(); [GC]::WaitForPendingFinalizers() }
  }
  $reply = @{ code = $code; stdout = $swOut.ToString(); stderr = $swErr.ToString() } | ConvertTo-Json -Compress -Depth 2
  $protoOut.WriteLine([Convert]::ToBase64String($utf8.GetBytes($reply)))
  $protoOut.Flush()
}
'@
  $info = New-Object Diagnostics.ProcessStartInfo
  $info.FileName = $powershell
  $info.Arguments = '-NoProfile -ExecutionPolicy Bypass -EncodedCommand ' + [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($workerScript))
  $info.WorkingDirectory = $scratch
  $info.UseShellExecute = $false; $info.CreateNoWindow = $true
  $info.RedirectStandardInput = $true; $info.RedirectStandardOutput = $true; $info.RedirectStandardError = $true
  foreach ($name in @('GIT_DIR','GIT_WORK_TREE','GIT_COMMON_DIR','GIT_INDEX_FILE','GIT_OBJECT_DIRECTORY','GIT_ALTERNATE_OBJECT_DIRECTORIES','GIT_NAMESPACE')) { [void]$info.EnvironmentVariables.Remove($name) }
  $p = New-Object Diagnostics.Process; $p.StartInfo = $info
  # Process.Start builds the stdin writer from [Console]::InputEncoding; a UTF-8 console with a BOM preamble would
  # prefix the first request with a BOM and break the worker's Base64 decode. Start under BOM-less UTF-8.
  $inEnc = [Console]::InputEncoding
  if ($inEnc.GetPreamble().Length) { [Console]::InputEncoding = New-Object Text.UTF8Encoding $false }
  try { [void]$p.Start() } finally { if ($inEnc.GetPreamble().Length) { [Console]::InputEncoding = $inEnc } }
  $script:cliWorker = @{ Process = $p }
  return $script:cliWorker
}
function Run-Cli([string[]]$Arguments, [int]$TimeoutSeconds = 90) {
  $parts = foreach ($arg in $Arguments) { if ($arg -cmatch '^-[A-Za-z]+$') { $arg } else { Quote-Ps $arg } }
  $cmd = "& $(Quote-Ps $cli) " + ($parts -join ' ')
  $envMap = @{}
  foreach ($name in @('CCX_STATE_DIR','CCX_POLICY','CODEX_HOME','PATH','CCX_VERIFY_PARALLEL')) {
    $envMap[$name] = [Environment]::GetEnvironmentVariable($name,'Process')
  }
  $w = Start-CliWorker
  $reqJson = @{ cwd = [string]$script:repo; cmd = [string]$cmd; env = $envMap } | ConvertTo-Json -Compress -Depth 4
  $payload = [Convert]::ToBase64String($utf8.GetBytes($reqJson))
  $w.Process.StandardInput.WriteLine($payload)
  $w.Process.StandardInput.Flush()
  $readTask = $w.Process.StandardOutput.ReadLineAsync()
  if (-not $readTask.Wait($TimeoutSeconds * 1000)) { Stop-CliWorker; throw "child timeout: $cli" }
  $raw = $readTask.Result
  if (-not $raw) {
    $errText = ''
    try { $errText = $w.Process.StandardError.ReadToEnd() } catch { }
    Stop-CliWorker
    throw "CLI worker exited unexpectedly: $errText"
  }
  $res = $json.DeserializeObject($utf8.GetString([Convert]::FromBase64String($raw)))
  return @{ Code=[int]$res.code; Out=[string]$res.stdout; Err=[string]$res.stderr }
}
function Check-Code($Result, [int]$Expected) {
  Assert ($Result.Code -eq $Expected) "exit $($Result.Code), expected $Expected; output=$($Result.Out) $($Result.Err)"
}
function Cli-Json([string[]]$Arguments) {
  $r = Run-Cli ($Arguments + @('-Json')); Check-Code $r 0
  try { return $json.DeserializeObject($r.Out) } catch { throw "invalid CLI JSON: $($r.Out)" }
}
function Save-Policy { Write-Json $env:CCX_POLICY $script:policy }
function Add-Task([string]$Id = 'T1', [string]$Owns = 'src/one.txt', [string]$Class = 'normal') {
  Check-Code (Run-Cli @('task','add','-Id',$Id,'-Title','Fixture','-Type','implement','-Class',$Class,'-Risk','low','-Owner','codex','-Owns',$Owns)) 0
}
function Task([string]$Id = 'T1') { (Get-CcxState).tasks[$Id] }
function State-Edit([scriptblock]$Action) { Invoke-CcxLocked $Action | Out-Null }
function Copy-Tree([string]$Source, [string]$Destination) {
  [void][IO.Directory]::CreateDirectory($Destination)
  foreach ($file in [IO.Directory]::GetFiles($Source)) {
    [IO.File]::Copy($file, (Join-Path $Destination ([IO.Path]::GetFileName($file))), $true)
  }
  foreach ($dir in [IO.Directory]::GetDirectories($Source)) {
    Copy-Tree $dir (Join-Path $Destination ([IO.Path]::GetFileName($dir)))
  }
}
$script:templateRepo = $null
function Fixture {
  $caseRoot = Join-Path $scratch ('case-' + $script:total)
  $script:repo = Join-Path $caseRoot 'repo'
  $env:CCX_STATE_DIR = Join-Path $caseRoot 'state'
  $env:CCX_POLICY = Join-Path $caseRoot 'policy.json'
  $env:CODEX_HOME = Join-Path $caseRoot 'codex'
  # A shell-wide CCX_VERIFY_PARALLEL=1 would turn every serial case parallel; cases opt in themselves.
  $env:CCX_VERIFY_PARALLEL = $null
  [void][IO.Directory]::CreateDirectory($env:CODEX_HOME)
  $script:policy = Read-Json $sourcePolicy
  $script:policy.verify.stages = @(
    @{name='parse';builtin='powershell-parse';quick=$true},
    @{name='json';builtin='json-valid';quick=$true},
    @{name='secrets';builtin='secret-scan';quick=$true},
    @{name='scope';builtin='task-scope';quick=$true},
    @{name='memory';builtin='memory-lint';quick=$true},
    @{name='skipped';command=$null;note='fixture skip'},
    @{name='pass-command';command='cmd /c exit 0';when=@('src/*');timeoutMinutes=1},
    @{name='not-applicable';command='cmd /c exit 1';when=@('docs/*');timeoutMinutes=1}
  )
  Save-Policy
  Write-Json (Join-Path $env:CODEX_HOME $policy.models.codex.catalogFile) @{models=@(@{slug=$policy.models.codex.default})}
  # node_repl is allowed; its .env sub-table must not count as another server.
  Write-Text (Join-Path $env:CODEX_HOME 'config.toml') "[mcp_servers.node_repl]`ncommand = 'unused'`n[mcp_servers.node_repl.env]`nX = 'y'`n[mcp_servers.extra_fixture]`ncommand = 'unused'`n"
  $bin = Join-Path $caseRoot 'bin'; [void][IO.Directory]::CreateDirectory($bin)
  Write-Text (Join-Path $bin 'codex.cmd') @'
@echo off
echo %*>>"%~dp0calls.log"
if "%1"=="--version" (
  echo codex-fixture 1.0
  exit /b 0
)
if "%1"=="login" if "%2"=="status" exit /b 0
exit /b 1
'@
  $env:PATH = $bin + [IO.Path]::PathSeparator + $oldEnv.PATH
  if (-not $script:templateRepo) {
    $tpl = Join-Path $scratch 'template-repo'
    [void][IO.Directory]::CreateDirectory($tpl)
    $null = Run-Git @('init','-q') $tpl
    $null = Run-Git @('config','user.name','CCX fixture') $tpl
    $null = Run-Git @('config','user.email','fixture@example.test') $tpl
    [void][IO.Directory]::CreateDirectory((Join-Path $tpl 'src'))
    Write-Text (Join-Path $tpl 'src/one.txt') 'initial'
    $null = Run-Git @('add','src/one.txt') $tpl
    $null = Run-Git @('-c','core.hooksPath=NUL','commit','-qm','fixture') $tpl
    $script:templateRepo = $tpl
  }
  Copy-Tree $script:templateRepo $script:repo
  Set-Location -LiteralPath $script:repo
}
function Case([string]$Name, [scriptblock]$Body) {
  $script:total++
  try { Fixture; & $Body; $script:passed++; Write-Output "PASS $Name" }
  catch {
    $message = ($_.Exception.Message -replace '\s+',' ').Trim()
    if ($message.StartsWith('SKIP:')) { $script:skipped++; Write-Output "SKIP ${Name}: $($message.Substring(5).Trim())"; return }
    $script:failures.Add("${Name}: $message"); Write-Output "FAIL ${Name}: $message"
  }
}
function Test-TaskkillDenied {
  # Codex's workspace-write sandbox denies taskkill; the kill-path case then SKIPs instead of FAILs.
  $sleeper = Start-Process -FilePath (Join-Path ([Environment]::SystemDirectory) 'ping.exe') -ArgumentList '-n 30 127.0.0.1' -WindowStyle Hidden -PassThru
  try {
    $info = New-Object Diagnostics.ProcessStartInfo
    $info.FileName = Join-Path ([Environment]::SystemDirectory) 'taskkill.exe'
    $info.Arguments = "/T /F /PID $($sleeper.Id)"
    $info.UseShellExecute = $false; $info.CreateNoWindow = $true
    $info.RedirectStandardOutput = $true; $info.RedirectStandardError = $true
    $kill = [Diagnostics.Process]::Start($info)
    $text = $kill.StandardOutput.ReadToEnd() + $kill.StandardError.ReadToEnd()
    $kill.WaitForExit()
    return ($kill.ExitCode -ne 0 -and $text -match '(?i)access( is)? denied')
  } finally { if (-not $sleeper.HasExited) { try { $sleeper.Kill() } catch { } } }
}
function Queue([string]$Type, [string]$Key, [string]$TaskId = '', $Data = @{}) { Add-CcxEvent -Type $Type -Key $Key -TaskId $TaskId -Data $Data | Out-Null }

try {
  Assert (-not (Test-Path -LiteralPath $scratch)) 'random fixture directory exists'
  [void][IO.Directory]::CreateDirectory($scratch); $created = $true
  $env:CCX_STATE_DIR = Join-Path $scratch 'bootstrap-state'
  $env:CCX_POLICY = Join-Path $scratch 'bootstrap-policy.json'
  $env:CODEX_HOME = Join-Path $scratch 'bootstrap-codex'
  Write-Text $env:CCX_POLICY ([IO.File]::ReadAllText($sourcePolicy,$utf8))
  . $core
  Assert ([IO.File]::Exists($ops)) 'ccx-ops.ps1 is missing'
  . $ops

  Case 'runtime on, off, show and disabled tick leaves queue' {
    Queue 'user' 'disabled'
    Check-Code (Run-Cli @('runtime','off')) 0
    $r = Run-Cli @('tick'); Check-Code $r 0
    Assert ($r.Out -match 'runtime disabled') 'disabled tick message absent'
    Assert (@((Get-CcxState).eventQueue).Count -eq 1) 'disabled tick consumed event'
    $show = Run-Cli @('runtime','show'); Check-Code $show 0
    Assert ($show.Out -match 'disabled|False') 'runtime show omitted disabled state'
    Check-Code (Run-Cli @('runtime','on')) 0
    Assert ((Get-CcxState).runtime.enabled) 'runtime did not enable'
  }
  Case 'tick processes once, recovers lease, retries with backoff and dies' {
    $policy.runtime.maxAttempts = 2; $policy.runtime.backoffBaseSeconds = 60; Save-Policy
    Queue 'user' 'once'
    Check-Code (Run-Cli @('tick','-Max','1')) 0
    Assert (@((Get-CcxState).eventQueue).Count -eq 0) 'successful event retained'
    $count = @((Get-CcxState).notifications).Count
    Check-Code (Run-Cli @('tick','-Max','1')) 0
    Assert (@((Get-CcxState).notifications).Count -eq $count) 'second tick duplicated notification'
    Queue 'user' 'lease'
    State-Edit { param($s) $s.eventQueue[0].status='processing'; $s.eventQueue[0].leaseUntil=[DateTime]::UtcNow.AddSeconds(-2).ToString('o') }
    Check-Code (Run-Cli @('tick','-Max','1')) 0
    Assert (@((Get-CcxState).eventQueue).Count -eq 0) 'expired lease not recovered'
    Add-Task
    $policy.runtime.handlers['verification-failed'] = 'run-health'
    $policy.runtime.maxAutonomousLevel = 'L0'; Save-Policy
    Queue 'verification-failed' 'retry' 'T1'
    # The handler cannot run above the test policy's autonomous ceiling.
    Check-Code (Run-Cli @('tick','-Max','1')) 0
    $event = @((Get-CcxState).eventQueue | Where-Object { $_.key -eq 'retry' })[0]
    Assert ($event.status -eq 'failed' -and $event.attempts -eq 1) 'handler failure did not back off'
    Assert ([DateTime]$event.nextAt -gt [DateTime]::UtcNow) 'backoff not scheduled'
    State-Edit { param($s) foreach ($e in $s.eventQueue) { if ($e.key -eq 'retry') { $e.nextAt=[DateTime]::UtcNow.AddSeconds(-2).ToString('o') } } }
    Check-Code (Run-Cli @('tick','-Max','1')) 0
    $event = @((Get-CcxState).eventQueue | Where-Object { $_.key -eq 'retry' })[0]
    Assert ($event.status -eq 'dead' -and $event.attempts -eq 2) 'max attempts did not dead-letter event'
  }
  Case 'notify dispatch outcomes, block task and keyed dedup' {
    Add-Task; Check-Code (Run-Cli @('task','start','-Id','T1')) 0
    Queue 'dispatch-finished' 'dispatch:T1:1' 'T1' @{exit=0;status='READY_FOR_CLAUDE_REVIEW';dispatch=1;role='implement'}
    Queue 'dispatch-finished' 'dispatch:T1:2' 'T1' @{exit=4;status='BLOCKED';dispatch=2;role='implement'}
    Queue 'dispatch-finished' 'dispatch:T1:3' 'T1' @{exit=1;status='PARTIAL';dispatch=3;role='implement'}
    Check-Code (Run-Cli @('tick')) 0
    $notes = @((Get-CcxState).notifications)
    Assert (@($notes | Where-Object { $_.text -match 'ready for Claude review' }).Count -eq 1) 'ready notice absent'
    Assert (@($notes | Where-Object { $_.level -eq 'warn' }).Count -ge 1) 'limit notice absent'
    Assert (@($notes | Where-Object { $_.level -eq 'action' -and $_.text -match 'suggested route' }).Count -eq 1) 'failure route notice absent'
    Assert (-not (Test-Path -LiteralPath (Join-Path (Split-Path $repo -Parent) 'bin/calls.log'))) 'tick launched Codex'
    # Lease recovery re-runs the same event (same key): its handler must not duplicate the notification.
    State-Edit { param($s) $s.eventQueue = @($s.eventQueue) + @(@{ id='E-replay01'; at=(Get-CcxNow); type='dispatch-finished'; key='dispatch:T1:1'; taskId='T1'; data=@{exit=0;status='READY_FOR_CLAUDE_REVIEW';dispatch=1;role='implement'}; status='processing'; attempts=1; nextAt=(Get-CcxNow); leaseUntil=[DateTime]::UtcNow.AddSeconds(-2).ToString('yyyy-MM-ddTHH:mm:ssZ') }) }
    $count = @((Get-CcxState).notifications).Count
    Check-Code (Run-Cli @('tick')) 0
    Assert (@((Get-CcxState).notifications).Count -eq $count) 'replayed handler duplicated notification'
    Assert (@((Get-CcxState).eventQueue | Where-Object { $_.id -eq 'E-replay01' }).Count -eq 0) 'replayed event was not completed'
    Queue 'verification-failed' 'block:T1' 'T1'
    Check-Code (Run-Cli @('tick')) 0
    Assert ((Task).status -eq 'blocked') 'block handler did not block task'
    $count = @((Get-CcxState).notifications).Count
    Queue 'verification-failed' 'block:T1' 'T1'
    Check-Code (Run-Cli @('tick')) 0
    Assert (@((Get-CcxState).notifications).Count -eq $count) 'keyed event produced duplicate notification'
  }
  Case 'verify pass, quick, skip, N/A, baseline and completion flow' {
    Add-Task; Check-Code (Run-Cli @('task','start','-Id','T1')) 0
    Write-Text (Join-Path $repo 'src/one.txt') 'changed'
    $r = Run-Cli @('verify','-TaskId','T1'); Check-Code $r 0
    Assert ($r.Out -match 'SKIP skipped' -and $r.Out -match 'N/A parse' -and $r.Out -match 'N/A not-applicable') 'skip or N/A absent'
    Assert ((Task).verification.status -eq 'PASS' -and (Task).verification.full) 'full PASS not recorded'
    Assert ((Task).verification.fingerprint -eq (Get-CcxFingerprint -Task (Task) -Root $repo)) 'fingerprint mismatch'
    $null = Run-Git @('add','src/one.txt'); $null = Run-Git @('-c','core.hooksPath=NUL','commit','-qm','owned change')
    $committed = Run-Cli @('verify','-TaskId','T1','-Stage','pass-command'); Check-Code $committed 0
    Assert ($committed.Out -match 'PASS pass-command') 'empty changed set did not use owns for applicability'
    $scan = Run-Cli @('verify','-TaskId','T1','-Stage','secrets'); Check-Code $scan 0
    Assert ($scan.Out -match 'PASS secrets') 'committed owned files were not secret-scanned'
    Check-Code (Run-Cli @('verify','-TaskId','T1','-Quick')) 0
    Assert (-not (Task).verification.full) 'quick verification marked full'
    Check-Code (Run-Cli @('task','done','-Id','T1')) 8
    Check-Code (Run-Cli @('verify','-TaskId','T1','-Baseline')) 0
    Assert (@((Get-CcxState).baselines).Count -eq 1) 'baseline absent'
    Check-Code (Run-Cli @('verify','-TaskId','T1')) 0
    Check-Code (Run-Cli @('task','review','-Id','T1','-Result','pass','-By','claude')) 0
    Check-Code (Run-Cli @('task','done','-Id','T1')) 0
  }
  Case 'verify failing command queues event and refuses completion' {
    $policy.verify.stages += @{name='fail-command';command='cmd /c exit 1';when=@('src/*');timeoutMinutes=1}; Save-Policy
    Add-Task; Check-Code (Run-Cli @('task','start','-Id','T1')) 0
    Write-Text (Join-Path $repo 'src/one.txt') 'changed'
    Check-Code (Run-Cli @('verify','-TaskId','T1')) 1
    Assert ((Task).verification.status -eq 'FAIL') 'failure not recorded'
    Assert (@((Get-CcxState).eventQueue | Where-Object { $_.type -eq 'verification-failed' }).Count -eq 1) 'verification event absent'
    Check-Code (Run-Cli @('task','done','-Id','T1')) 8
  }
  Case 'a suite that exits 0 without its results line fails verify, serial and parallel (VERIFY-EVIDENCE-1)' {
    $line = '^[1-9][0-9]*/[1-9][0-9]* passed'
    $policy.verify.stages += @{name='reported';command='echo 2/2 passed in 1s';expect=$line;when=@('src/*');timeoutMinutes=1}
    $policy.verify.stages += @{name='silent';command='cmd /c exit 0';expect=$line;when=@('src/*');timeoutMinutes=1}
    $policy.verify.stages += @{name='cut-off';command='echo PASS first case';expect=$line;when=@('src/*');timeoutMinutes=1}
    $policy.verify.stages += @{name='ran-nothing';command='echo 0/0 passed in 0s';expect=$line;when=@('src/*');timeoutMinutes=1}
    $policy.verify.stages += @{name='reported-then-failed';command='echo 2/2 passed& exit 3';expect=$line;when=@('src/*');timeoutMinutes=1}; Save-Policy
    Add-Task; Check-Code (Run-Cli @('task','start','-Id','T1')) 0
    Write-Text (Join-Path $repo 'src/one.txt') 'changed'
    foreach ($extra in @(@(), @('-Parallel'))) {
      $r = Run-Cli (@('verify','-TaskId','T1') + $extra); Check-Code $r 1
      Assert ($r.Out -match 'PASS reported ' -and $r.Out -match 'PASS pass-command') 'a reported suite or a stage without expect no longer passes'
      foreach ($name in 'silent','cut-off','ran-nothing') { Assert ($r.Out -match "FAIL $name exit 0\s+no results line") "$name passed without a results line" }
      Assert ($r.Out -match 'FAIL reported-then-failed exit 3') 'a results line hid a failing exit code'
    }
    Check-Code (Run-Cli @('task','done','-Id','T1')) 8
  }
  Case 'every suite in the real policy names the results line it must print (VERIFY-EVIDENCE-1)' {
    $commands = @((Read-Json $sourcePolicy).verify.stages | Where-Object { $_.command })
    Assert ($commands.Count -gt 0) 'no command stages found'
    foreach ($stage in $commands) {
      Assert ($stage.expect -and '' -cnotmatch $stage.expect -and 'PASS first case' -cnotmatch $stage.expect) "$($stage.name) has no usable expect pattern"
    }
  }
  Case 'verify scope, parse, JSON and secret report only metadata' {
    Add-Task 'T1' 'src/'
    Check-Code (Run-Cli @('task','start','-Id','T1')) 0
    Write-Text (Join-Path $repo 'outside.txt') 'outside'
    Check-Code (Run-Cli @('verify','-TaskId','T1','-Stage','scope')) 1
    Write-Text (Join-Path $repo 'src/bad.ps1') 'function Broken {'
    Check-Code (Run-Cli @('verify','-TaskId','T1','-Stage','parse')) 1
    Write-Text (Join-Path $repo 'src/bad.json') '{ broken'
    Check-Code (Run-Cli @('verify','-TaskId','T1','-Stage','json')) 1
    $secret = 'ghp_' + ('A' * 36)
    Write-Text (Join-Path $repo 'src/secret.txt') $secret
    $r = Run-Cli @('verify','-TaskId','T1','-Stage','secrets'); Check-Code $r 1
    Assert (($r.Out + $r.Err) -notmatch [regex]::Escape($secret)) 'secret leaked in output'
    Assert ($r.Out -match 'secret.txt') 'secret file metadata absent'
    Write-Text (Join-Path $repo 'src/untracked.json') '{ invalid'
    Check-Code (Run-Cli @('verify','-Stage','json')) 0
    Check-Code (Run-Cli @('verify','-Stage','json','-Path','src/untracked.json')) 1
  }
  Case 'verify command timeout and unknown stage' {
    if (Test-TaskkillDenied) { throw 'SKIP: taskkill is denied here (Codex sandbox); run outside the sandbox' }
    $pidFile = Join-Path (Split-Path $repo -Parent) 'sleep.pid'
    $sleepScript = Join-Path (Split-Path $repo -Parent) 'sleep.ps1'
    Write-Text $sleepScript ("[IO.File]::WriteAllText($(Quote-Ps $pidFile), [string]`$PID); Start-Sleep -Seconds 60")
    $command = 'powershell -NoProfile -ExecutionPolicy Bypass -File ' + (ConvertTo-CcxArgument $sleepScript)
    # 15 s: long enough for a slow PowerShell start (~4-5 s here), far shorter than the 60 s sleep.
    $policy.verify.stages += @{name='timeout';command=$command;when=@('src/*');timeoutMinutes=0.25}; Save-Policy
    Write-Text (Join-Path $repo 'src/one.txt') 'changed'
    Check-Code (Run-Cli @('verify','-Stage','timeout')) 1
    Assert ([IO.File]::Exists($pidFile)) 'sleep child did not start'
    $sleepPid = [int][IO.File]::ReadAllText($pidFile)
    Start-Sleep -Milliseconds 200
    Assert (-not (Get-Process -Id $sleepPid -ErrorAction SilentlyContinue)) 'timed-out child still running'
    Check-Code (Run-Cli @('verify','-Stage','unknown-stage')) 2
  }
  Case 'parallel verify overlaps stages, keeps policy order and gives the same verdict (DOCTOR-PV)' {
    # Three ~6 s stages: about 18 s of sleeping in a row, about 6 s side by side.
    foreach ($name in 'sleep-a','sleep-b','sleep-c') { $policy.verify.stages += @{name=$name;command='ping -n 7 127.0.0.1 >nul';when=@('src/*');timeoutMinutes=1} }
    Save-Policy
    Add-Task; Check-Code (Run-Cli @('task','start','-Id','T1')) 0
    Write-Text (Join-Path $repo 'src/one.txt') 'changed'
    $clock = [Diagnostics.Stopwatch]::StartNew(); Check-Code (Run-Cli @('verify','-TaskId','T1')) 0; $serial = $clock.Elapsed.TotalSeconds
    Assert (-not (Task).verification.parallel) 'a serial run was recorded as parallel'
    $clock.Restart(); Check-Code (Run-Cli @('verify','-TaskId','T1','-Parallel')) 0; $parallel = $clock.Elapsed.TotalSeconds
    $record = (Task).verification
    Assert ($record.parallel -and $record.status -eq 'PASS' -and $record.full) 'parallel PASS not recorded as a full run'
    Assert ((@($record.stages | ForEach-Object { $_.name }) -join ',') -eq (@($policy.verify.stages | ForEach-Object { $_.name }) -join ',')) 'parallel results are not in policy order'
    Assert ($parallel + 7 -lt $serial) "parallel ${parallel}s is not clearly faster than serial ${serial}s"
    $env:CCX_VERIFY_PARALLEL = '1'
    try { Check-Code (Run-Cli @('verify','-TaskId','T1')) 0 } finally { $env:CCX_VERIFY_PARALLEL = $null }
    Assert ((Task).verification.parallel) 'CCX_VERIFY_PARALLEL=1 did not turn parallel verify on'
  }
  Case 'parallel verify fails on a failing stage and catches a timeout, leaving the others alone (DOCTOR-PV)' {
    if (Test-TaskkillDenied) { throw 'SKIP: taskkill is denied here (Codex sandbox); run outside the sandbox' }
    $pidFile = Join-Path (Split-Path $repo -Parent) 'sleep.pid'
    $sleepScript = Join-Path (Split-Path $repo -Parent) 'sleep.ps1'
    Write-Text $sleepScript ("[IO.File]::WriteAllText($(Quote-Ps $pidFile), [string]`$PID); Start-Sleep -Seconds 60")
    $policy.verify.stages += @{name='fail-command';command='cmd /c exit 1';when=@('src/*');timeoutMinutes=1}
    $policy.verify.stages += @{name='timeout';command=('powershell -NoProfile -ExecutionPolicy Bypass -File ' + (ConvertTo-CcxArgument $sleepScript));when=@('src/*');timeoutMinutes=0.25}
    Save-Policy
    Add-Task; Check-Code (Run-Cli @('task','start','-Id','T1')) 0
    Write-Text (Join-Path $repo 'src/one.txt') 'changed'
    Check-Code (Run-Cli @('verify','-TaskId','T1','-Parallel')) 1
    $stages = @{}; foreach ($stage in (Task).verification.stages) { $stages[$stage.name] = $stage }
    Assert ((Task).verification.status -eq 'FAIL') 'parallel FAIL not recorded'
    Assert ($stages['fail-command'].result -eq 'FAIL' -and @($stages['fail-command'].details)[0] -eq 'exit 1') 'failing stage not reported'
    Assert ($stages['timeout'].result -eq 'FAIL' -and @($stages['timeout'].details)[0] -eq 'timeout') 'timeout not reported'
    Assert ($stages['pass-command'].result -eq 'PASS') 'a passing stage was dragged down'
    $sleepPid = [int][IO.File]::ReadAllText($pidFile); Start-Sleep -Milliseconds 200
    Assert (-not (Get-Process -Id $sleepPid -ErrorAction SilentlyContinue)) 'timed-out child still running'
  }
  Case 'parallel verify timeouts compare in UTC, so a clock change cannot shift them (DOCTOR-PV)' {
    $utc = [DateTime]::SpecifyKind([DateTime]'2026-04-04T16:00:00', 'Utc')
    Assert ((Get-CcxElapsedMs $utc.ToLocalTime() $utc.AddSeconds(2)) -eq 2000) 'local start and UTC end disagree'
    Assert ((Get-CcxElapsedMs $utc $utc.AddSeconds(2).ToLocalTime()) -eq 2000) 'UTC start and local end disagree'
    # Codex review 5: both polling checks (exited and still running) must measure through the helper, so a
    # rollback of either caller to raw local-time subtraction fails here.
    $ast = (Get-Command Invoke-CcxParallelStages).ScriptBlock.Ast
    $calls = @($ast.FindAll({ param($n) $n -is [Management.Automation.Language.CommandAst] -and $n.GetCommandName() -eq 'Get-CcxElapsedMs' }, $true))
    Assert ($calls.Count -eq 2) "expected 2 Get-CcxElapsedMs calls, found $($calls.Count)"
    $times = @($ast.FindAll({ param($n) $n -is [Management.Automation.Language.MemberExpressionAst] -and $n.Member.Extent.Text -in @('StartTime','ExitTime') }, $true))
    foreach ($t in $times) { Assert ($t.Parent -is [Management.Automation.Language.CommandAst] -and $t.Parent.GetCommandName() -eq 'Get-CcxElapsedMs') "process time used outside Get-CcxElapsedMs: $($t.Parent.Extent.Text)" }
  }
  Case 'an owned file changed while verify runs fails it, serial and parallel (DOCTOR-PV)' {
    $policy.verify.stages += @{name='edit-owned';command='echo x>> src\one.txt';when=@('src/*');timeoutMinutes=1}; Save-Policy
    Add-Task; Check-Code (Run-Cli @('task','start','-Id','T1')) 0
    Write-Text (Join-Path $repo 'src/one.txt') 'changed'
    foreach ($mode in @('serial','parallel')) {
      $extra = if ($mode -eq 'parallel') { @('-Parallel') } else { @() }
      Check-Code (Run-Cli (@('verify','-TaskId','T1') + $extra)) 1
      $caught = @((Task).verification.stages | Where-Object { $_.name -eq 'fingerprint' -and $_.result -eq 'FAIL' })
      Assert ($caught.Count -eq 1 -and (Task).verification.status -eq 'FAIL') "$mode verify missed an owned file changed mid-run"
    }
  }
  Case 'Instruction symmetry stage' {
    $registered = @( (Read-Json $sourcePolicy).verify.stages | Where-Object { $_.builtin -and ($_.name -match 'symmetr' -or $_.builtin -match 'symmetr') })
    Assert ($registered.Count -eq 1) 'instruction symmetry stage is not registered exactly once in policy'
    $stageName = $registered[0].name
    $policy.verify.stages += $registered[0].psobject.BaseObject; Save-Policy
    Write-Text (Join-Path $repo 'AGENTS.md') 'fixture agents'
    Write-Text (Join-Path $repo 'CLAUDE.md') 'fixture claude'
    $null = Run-Git @('add','AGENTS.md','CLAUDE.md')
    $null = Run-Git @('-c','core.hooksPath=NUL','commit','-qm','instructions')
    foreach ($change in @(
      @{name='neither';agents=$false;claude=$false;stage=''},
      @{name='agents unstaged';agents=$true;claude=$false;stage=''},
      @{name='claude unstaged';agents=$false;claude=$true;stage=''},
      @{name='both unstaged';agents=$true;claude=$true;stage=''},
      @{name='agents staged';agents=$true;claude=$false;stage='AGENTS.md'},
      @{name='claude staged';agents=$false;claude=$true;stage='CLAUDE.md'},
      @{name='both staged';agents=$true;claude=$true;stage='AGENTS.md,CLAUDE.md'},
      @{name='agents staged, claude unstaged';agents=$true;claude=$true;stage='AGENTS.md'},
      @{name='claude staged, agents unstaged';agents=$true;claude=$true;stage='CLAUDE.md'}
    )) {
      $null = Run-Git @('restore','--source=HEAD','--staged','--worktree','--','AGENTS.md','CLAUDE.md')
      if ($change.agents) { Write-Text (Join-Path $repo 'AGENTS.md') 'changed agents' }
      if ($change.claude) { Write-Text (Join-Path $repo 'CLAUDE.md') 'changed claude' }
      if ($change.stage) { $null = Run-Git (@('add') + @($change.stage.Split(','))) }
      $r = Run-Cli @('verify','-Stage',$stageName,'-Json')
      $expected = if ($change.agents -xor $change.claude) { 'FAIL' } else { 'PASS' }
      Assert ($r.Code -eq $(if ($expected -eq 'FAIL') { 1 } else { 0 })) "symmetry $($change.name): exit $($r.Code), expected $expected; $($r.Out) $($r.Err)"
      $checks = $json.DeserializeObject($r.Out)
      $stage = @($checks.stages | Where-Object { $_.name -eq $stageName })
      Assert ($stage.Count -eq 1 -and $stage[0].result -eq $expected) "symmetry $($change.name): expected named stage $expected"
    }
  }
  Case 'memory lint secret, line limit, duplicate and checkpoints' {
    $memory = Join-Path $repo 'MEMORY.md'
    $secret = 'ghp_' + ('B' * 36)
    Write-Text $memory ("$secret`n")
    $r = Run-Cli @('memory','lint','-Path','MEMORY.md'); Check-Code $r 1
    Assert (($r.Out + $r.Err) -notmatch [regex]::Escape($secret)) 'memory secret leaked'
    $policy.memory.maxLines['MEMORY.md'] = 2; $policy.memory.maxCheckpoints = 1; Save-Policy
    Write-Text $memory ("## Checkpoint one`nlong duplicated fixture line`nlong duplicated fixture line`n## Checkpoint two`n")
    $r = Run-Cli @('memory','lint','-Path','MEMORY.md'); Check-Code $r 1
    Assert ($r.Out -match 'WARN' -and $r.Out -match 'archive older checkpoints') 'memory warnings absent'
  }
  Case 'worktree add ownership, list, prune safety and apply' {
    Add-Task 'T1' 'src/one.txt'
    Add-Task 'T2' 'src/one.txt'
    Check-Code (Run-Cli @('task','start','-Id','T2')) 0
    Check-Code (Run-Cli @('worktree','add','-TaskId','T1')) 7
    Check-Code (Run-Cli @('task','update','-Id','T2','-Status','abandoned')) 0
    Check-Code (Run-Cli @('worktree','add','-TaskId','T1')) 0
    $task = Task 'T1'
    Assert ($task.worktreeCreatedBy -eq 'ccx' -and (Test-Path -LiteralPath $task.worktree)) 'created worktree not recorded'
    $listed = @(Cli-Json @('worktree','list') | Where-Object { $_.path -eq $task.worktree })
    Assert ($listed.Count -eq 1 -and $listed[0].merged -eq $true -and $listed[0].dirty -eq $false) 'worktree list merged/clean flags wrong'
    $manual = Join-Path (Split-Path $repo -Parent) 'manual-worktree'
    $null = Run-Git @('worktree','add','--detach',$manual,'HEAD')
    try {
      $dry = Run-Cli @('worktree','prune'); Check-Code $dry 0
      Assert (Test-Path -LiteralPath $task.worktree) 'dry run removed ccx worktree'
      Assert (Test-Path -LiteralPath $manual) 'dry run removed manual worktree'
      Write-Text (Join-Path $task.worktree 'dirty.txt') 'dirty'
      $dirtyList = @(Cli-Json @('worktree','list') | Where-Object { $_.path -eq $task.worktree })
      Assert ($dirtyList.Count -eq 1 -and $dirtyList[0].dirty -eq $true) 'worktree list did not report dirty checkout'
      State-Edit { param($s) $s.tasks.T1.status='done' }
      Check-Code (Run-Cli @('worktree','prune','-Apply')) 0
      Assert (Test-Path -LiteralPath $task.worktree) 'dirty ccx worktree was removed'
      Assert (Test-Path -LiteralPath $manual) 'manual worktree was removed'
      [IO.File]::Delete((Join-Path $task.worktree 'dirty.txt'))
      Check-Code (Run-Cli @('worktree','prune','-Apply')) 0
      Assert (-not (Test-Path -LiteralPath $task.worktree)) 'clean merged done ccx worktree retained'
      Assert (Test-Path -LiteralPath $manual) 'manual worktree was removed after prune'
      Assert (-not (Task 'T1').worktree) 'prune did not clear task worktree'
    } finally { $null = Run-Git @('worktree','remove',$manual) }
  }
  Case 'worktree prune keeps a worktree when any task at that path is unfinished (WORKTREE-MATCH-1)' {
    Add-Task 'A1' 'src/one.txt'
    Add-Task 'Z2' 'src/two.txt'
    Check-Code (Run-Cli @('worktree','add','-TaskId','A1')) 0
    $wt = (Task 'A1').worktree
    try {
      foreach ($liveStatus in @('planned','active','verifying','blocked')) {
        State-Edit { param($s)
          $s.tasks.A1.status = 'done'
          $s.tasks.Z2.status = $liveStatus
          $s.tasks.Z2.worktree = $wt
          $s.tasks.Z2.worktreeCreatedBy = $null
        }
        $dry = Cli-Json @('worktree','prune')
        $row = @($dry | Where-Object { $_.path -eq $wt })
        Assert ($row.Count -eq 1 -and $row[0].result -eq 'KEEP' -and $row[0].reason -eq 'task is not terminal') "status=$liveStatus offered for prune: $($row | ConvertTo-Json -Compress)"
        $applied = Cli-Json @('worktree','prune','-Apply')
        $appliedRow = @($applied | Where-Object { $_.path -eq $wt })
        Assert ($appliedRow.Count -eq 1 -and $appliedRow[0].result -eq 'KEEP' -and (Test-Path -LiteralPath $wt)) "status=$liveStatus worktree was removed"
      }
      # Once every task at that path is finished, pruning removes the clean merged worktree and clears both pointers.
      State-Edit { param($s) $s.tasks.Z2.status = 'done' }
      $final = Cli-Json @('worktree','prune','-Apply')
      $finalRow = @($final | Where-Object { $_.path -eq $wt })
      Assert ($finalRow.Count -eq 1 -and $finalRow[0].result -eq 'REMOVED' -and -not (Test-Path -LiteralPath $wt)) 'worktree with only finished tasks was not pruned'
      Assert (-not (Task 'A1').worktree -and -not (Task 'Z2').worktree) 'prune did not clear worktree pointer on all finished tasks'
    } finally {
      if ($wt -and (Test-Path -LiteralPath $wt)) { try { $null = Run-Git @('worktree','remove','--force',$wt) } catch { } }
    }
  }
  Case 'worktree add accepts gemini and branches under gemini/ (GEMINI-ACCESS-1)' {
    Add-Task 'T1' 'src/one.txt'
    try {
      Check-Code (Run-Cli @('worktree','add','-TaskId','T1','-Agent','gemini')) 0
      $created = (Task 'T1').worktree
      Assert ($created -like '*gemini-t1') "worktree path not gemini-: $created"
      Assert ((Run-Git @('rev-parse','--abbrev-ref','HEAD') $created).Trim() -eq 'gemini/t1') 'gemini worktree not on gemini/t1'
      # AGENT-AUTHOR-1: commits in the worktree credit Gemini; the committer and the main checkout's config are untouched.
      Write-Text (Join-Path $created 'src/one.txt') 'gemini edit'
      $null = Run-Git @('-c','core.hooksPath=NUL','commit','-qam','gemini change') $created
      $who = (Run-Git @('log','-1','--format=%an <%ae>|%cn <%ce>') $created).Trim()
      $committer = (Run-Git @('config','user.name')).Trim() + ' <' + (Run-Git @('config','user.email')).Trim() + '>'
      Assert ($who -ceq "Gemini <176961590+gemini-code-assist[bot]@users.noreply.github.com>|$committer") "gemini worktree commit identity wrong: $who"
      $leak = Run-Process 'git.exe' 'config --get-regexp ^author\.' $script:repo
      Assert ($leak.Code -eq 1 -and -not $leak.Out) "author setting leaked into the main checkout config: $($leak.Out)"
    } finally {
      $created = (Task 'T1').worktree
      if ($created -and (Test-Path -LiteralPath $created)) { try { $null = Run-Git @('worktree','remove','--force',$created) } catch { } }
    }
  }
  Case 'worktree add records no baseline for the caller worktree' {
    # Regression (CCX-7): the ownership check ran a full task start in the caller's worktree, leaving a
    # stale baseline there that a later move of the task into that worktree reused.
    Add-Task 'T1' 'src/one.txt'
    # This regression starts with no caller baseline; registration now records one in this checkout.
    State-Edit { param($s) $s.tasks.T1.baselines = @{} }
    Write-Text (Join-Path $repo 'notes.txt') 'caller dirt'
    try {
      Check-Code (Run-Cli @('worktree','add','-TaskId','T1')) 0
      $keys = @((Task 'T1').baselines.Keys)
      Assert ($keys.Count -eq 1 -and $keys[0] -like '*codex-t1') "expected only the new worktree's baseline, got: $($keys -join ', ')"
    } finally {
      $created = (Task 'T1').worktree
      if ($created -and (Test-Path -LiteralPath $created)) { try { $null = Run-Git @('worktree','remove','--force',$created) } catch { } }
    }
  }
  Case 'worktree add bases on the caller worktree HEAD' {
    # Regression: git worktree add runs in the main checkout, where HEAD means main, not the caller's branch.
    Add-Task 'T1' 'src/one.txt'
    $side = Join-Path (Split-Path $repo -Parent) 'side-worktree'
    $mainRepo = $script:repo
    $null = Run-Git @('worktree','add','-b','side',$side,'HEAD')
    try {
      Write-Text (Join-Path $side 'src/side.txt') 'side commit'
      $null = Run-Git @('add','src/side.txt') $side
      $null = Run-Git @('-c','core.hooksPath=NUL','commit','-qm','side commit') $side
      $sideHead = (Run-Git @('rev-parse','HEAD') $side).Trim()
      Assert ($sideHead -ne (Run-Git @('rev-parse','HEAD')).Trim()) 'fixture heads should differ'
      $script:repo = $side
      Check-Code (Run-Cli @('worktree','add','-TaskId','T1')) 0
      $script:repo = $mainRepo
      Assert ((Run-Git @('rev-parse','HEAD') (Task 'T1').worktree).Trim() -eq $sideHead) 'worktree add used the main checkout HEAD, not the caller HEAD'
    } finally {
      # Best-effort teardown of disposable fixtures inside this run's scratch (deleted afterwards anyway).
      $script:repo = $mainRepo
      $created = (Task 'T1').worktree
      foreach ($fixture in @($created, $side)) {
        if ($fixture -and (Test-Path -LiteralPath $fixture)) { try { $null = Run-Git @('worktree','remove','--force',$fixture) } catch { } }
      }
    }
  }
  Case 'merge check clean, conflict and scope' {
    Add-Task 'T1' 'src/'
    $base = (Run-Git @('branch','--show-current')).Trim()
    $null = Run-Git @('checkout','-qb','feature-clean')
    Write-Text (Join-Path $repo 'src/one.txt') 'feature'; $null = Run-Git @('add','src/one.txt'); $null = Run-Git @('-c','core.hooksPath=NUL','commit','-qm','feature')
    Check-Code (Run-Cli @('merge-check','-Branch','feature-clean','-Into',$base)) 0
    Check-Code (Run-Cli @('task','update','-Id','T1','-Branch','feature-clean')) 0
    Write-Text (Join-Path $repo 'unowned.txt') 'unowned'; $null = Run-Git @('add','unowned.txt'); $null = Run-Git @('-c','core.hooksPath=NUL','commit','-qm','outside')
    $r = Run-Cli @('merge-check','-Branch','feature-clean','-Into',$base); Check-Code $r 1
    Assert ($r.Out -match 'SCOPE unowned.txt') 'merge scope not reported'
    $null = Run-Git @('checkout',$base)
    Write-Text (Join-Path $repo 'src/one.txt') 'base'; $null = Run-Git @('add','src/one.txt'); $null = Run-Git @('-c','core.hooksPath=NUL','commit','-qm','base')
    $r = Run-Cli @('merge-check','-Branch','feature-clean','-Into',$base); Check-Code $r 1
    Assert ($r.Out -match 'CONFLICT src/one.txt') 'merge conflict not reported'
    # CCX-4 F4: renaming an unowned file into owned scope must flag the deleted source.
    Write-Text (Join-Path $repo 'outside.txt') 'unowned source'; $null = Run-Git @('add','outside.txt'); $null = Run-Git @('-c','core.hooksPath=NUL','commit','-qm','unowned source')
    $null = Run-Git @('checkout','-qb','feature-rename')
    $null = Run-Git @('mv','outside.txt','src/renamed.txt'); $null = Run-Git @('-c','core.hooksPath=NUL','commit','-qm','rename into owned scope')
    $null = Run-Git @('checkout',$base)
    Add-Task 'T2' 'src/'
    Check-Code (Run-Cli @('task','update','-Id','T2','-Branch','feature-rename')) 0
    $r = Run-Cli @('merge-check','-Branch','feature-rename','-Into',$base); Check-Code $r 1
    Assert ($r.Out -match 'SCOPE outside.txt') 'rename source outside owns not reported'
  }
  Case 'verify certifies committed owned files beside dirty ones' {
    # CCX-4 F2: a committed broken script must still fail when a sibling owned file is dirty.
    Add-Task 'T1' 'src/'; Check-Code (Run-Cli @('task','start','-Id','T1')) 0
    Write-Text (Join-Path $repo 'src/broken.ps1') 'function {'
    $null = Run-Git @('add','src/broken.ps1'); $null = Run-Git @('-c','core.hooksPath=NUL','commit','-qm','broken script')
    Write-Text (Join-Path $repo 'src/one.txt') 'dirty sibling'
    $r = Run-Cli @('verify','-TaskId','T1','-Stage','parse'); Check-Code $r 1
    Assert ($r.Out -match 'FAIL parse') 'committed broken owned script passed verification'
  }
  Case 'health JSON, warning inventory, mythos and agent failures, cleanup' {
    # Health checks inspect agent definitions in the fixture repository.
    [void][IO.Directory]::CreateDirectory((Join-Path $repo '.claude/agents'))
    foreach ($name in @($policy.models.claude.cheapSubagent,$policy.models.claude.reviewSubagent)) {
      Write-Text (Join-Path $repo ".claude/agents/$name.md") "---`nname: $name`ndescription: Fixture`ntools: Read`n---`n"
    }
    $before = Run-Git @('worktree','list','--porcelain')
    $result = Cli-Json @('health')
    Assert (@($result).Count -gt 5) 'health JSON omitted checks'
    $r = Run-Cli @('health'); Check-Code $r 0
    Assert ($r.Out -match 'WARN.*extra_fixture') 'extra MCP server not warned'
    Assert ($r.Out -notmatch 'node_repl') 'allowed server or its sub-table reported as extra'
    Assert ((Run-Git @('worktree','list','--porcelain')) -ceq $before) 'health left a registered worktree'
    $policy.models.mythos.available = $true; $policy.models.mythos.model = $null; Save-Policy
    Check-Code (Run-Cli @('health')) 1
    $policy.models.mythos.available = $false; Save-Policy
    [IO.File]::Delete((Join-Path $repo ".claude/agents/$($policy.models.claude.cheapSubagent).md"))
    Check-Code (Run-Cli @('health')) 1
  }
  Case 'Account-auth agy health reports version and unknown sign-in' {
    $bin = Join-Path (Split-Path $repo -Parent) 'bin'
    [void][IO.Directory]::CreateDirectory((Join-Path $repo '.claude/agents'))
    foreach ($name in @($policy.models.claude.cheapSubagent,$policy.models.claude.reviewSubagent)) {
      Write-Text (Join-Path $repo ".claude/agents/$name.md") "---`nname: $name`ndescription: Fixture`ntools: Read`n---`n"
    }
    Write-Text (Join-Path $bin 'agy.cmd') @'
@echo off
echo %*>>"%~dp0agy-calls.log"
if "%1"=="--version" (
  echo agy-fixture 1.5.17
  exit /b 0
)
exit /b 1
'@
    $policy.providers.gemini.command = 'agy.cmd'; Save-Policy
    $r = Run-Cli @('health','-Json'); Check-Code $r 0
    $checks = $json.DeserializeObject($r.Out)
    $stage = @($checks | Where-Object { $_.name -eq 'provider-gemini' })
    Assert ($stage.Count -eq 1 -and $stage[0].result -eq 'PASS') 'account-auth provider health did not PASS'
    $detail = $stage[0].details -join ' '
    Assert ($detail -match 'agy-fixture 1\.5\.17' -and $detail -match 'sign-in unknown' -and $detail -notmatch 'not set') "account-auth provider health omitted version or unknown sign-in: $detail"
    $calls = @([IO.File]::ReadAllLines((Join-Path $bin 'agy-calls.log')))
    Assert ($calls.Count -eq 1 -and $calls[0].Trim() -ceq '--version') "account-auth health invoked unsafe or extra CLI arguments: $($calls -join '; ')"
    # Codex UPGRADE-3 review: a CLI that gives no version is not healthy.
    Write-Text (Join-Path $bin 'agy.cmd') "@echo off`r`nexit /b 1`r`n"
    $r = Run-Cli @('health','-Json')
    $stage = @($json.DeserializeObject($r.Out) | Where-Object { $_.name -eq 'provider-gemini' })
    Assert ($stage.Count -eq 1 -and $stage[0].result -eq 'WARN' -and ($stage[0].details -join ' ') -match 'probe failed') "a silent agy still reported PASS: $($stage[0].result) $($stage[0].details)"
    # Codex review cycle 2: printing an error and exiting nonzero is a failed probe too.
    Write-Text (Join-Path $bin 'agy.cmd') "@echo off`r`necho Error: broken agy install`r`nexit /b 1`r`n"
    $r = Run-Cli @('health','-Json')
    $stage = @($json.DeserializeObject($r.Out) | Where-Object { $_.name -eq 'provider-gemini' })
    Assert ($stage.Count -eq 1 -and $stage[0].result -eq 'WARN') "a failing agy that printed text reported PASS: $($stage[0].result) $($stage[0].details)"
  }
  Case 'status sections, bounded brief and JSON' {
    Add-Task; Queue 'user' 'status-tick'
    $r = Run-Cli @('status'); Check-Code $r 0
    foreach ($word in @('runtime','agents','tasks','worktree','approval','notification','routing')) { Assert ($r.Out -match $word) "status lacks $word" }
    $brief = Run-Cli @('status','-Brief'); Check-Code $brief 0
    Assert (@($brief.Out.Trim().Split([char]10)).Count -le 5) 'brief exceeds five lines'
    $null = Cli-Json @('status')
  }
  Case 'session decisions retain required review, match evidence and narrow delegation' {
    Add-Task 'LEAD' 'integration.md'
    foreach ($item in @(@{id='SOURCE';owns='src/one.txt'},@{id='BROAD';owns='area/'},@{id='PRECISE';owns='next.txt'})) {
      $null = Cli-Json @('task','add','-Id',$item.id,'-Title','Delegated fixture','-Type','implement','-Class','normal','-Risk','low','-Owner','codex','-Owns',$item.owns,'-TaskFile','TASK.md','-Parent','LEAD','-Key','parser')
    }
    $success = @('task','learn','-Id','SOURCE','-Kind','verified-success','-Note','Checked parser','-Reason','Synthetic full PASS and review')
    Check-Code (Run-Cli $success) 2
    $null = Cli-Json @('task','start','-Id','SOURCE')
    Write-Text (Join-Path $repo 'src/one.txt') 'changed'
    $null = Cli-Json @('verify','-TaskId','SOURCE')
    $refusal = Run-Cli @('task','done','-Id','SOURCE')
    Check-Code $refusal 8
    Assert ($refusal.Out -match 'cross-model-review') 'session bypassed required review'
    $null = Cli-Json @('task','review','-Id','SOURCE','-Result','pass','-By','claude')
    $null = Cli-Json @('task','done','-Id','SOURCE')

    $choice = @('task','learn','-Id','SOURCE','-Kind','user-correction','-Result','high','-Note','Used medium','-Reason','Synthetic user chose high for the parser')
    $null = Cli-Json $choice
    $null = Cli-Json $choice
    $null = Cli-Json $success
    foreach ($sample in 1..$policy.adaptive.minSamples) {
      Write-CcxTelemetry -Record @{kind='dispatch';taskId='SOURCE';type='implement';agent='codex';effort='medium';exit=1;status='PARTIAL';tokens=@{}}
    }
    $ordinary = Cli-Json @('route','-Type','implement','-Class','normal')
    Assert ($ordinary.effort -eq 'medium') 'session outcomes leaked into aggregate routing outside the session'
    $saved = (Cli-Json @('task','show','-Id','LEAD')).routingLessons
    Assert (@($saved).Count -eq 2) 'replaying the observation duplicated it'
    $decision = Cli-Json @('route','-TaskId','PRECISE')
    Assert ($decision.effort -eq 'high' -and $decision.learning[0].kind -eq 'user-correction') 'verified success overrode the user correction'
    Assert ($decision.strategy.mode -eq 'delegate' -and $decision.strategy.lead -eq 'codex' -and $decision.strategy.owns[0] -eq 'next.txt') 'delegation lacks lead or precise ownership'
    Assert ($decision.verification -contains 'cross-model-review') 'routing lesson removed review requirements'

    foreach ($id in @('SOURCE','BROAD','PRECISE')) {
      $null = Cli-Json @('task','learn','-Id',$id,'-Kind','ownership-overlap','-Note','Compared worker scopes','-Reason','Simulated overlap in prior edits')
    }
    $blocked = Cli-Json @('route','-TaskId','BROAD')
    Assert ($blocked.route -eq 'surface' -and $blocked.strategy.ownership -eq 'explicit files' -and $blocked.learning[0].projectCandidate) 'repeated overlap did not hold broad ownership and flag a review candidate'
    $precise = Cli-Json @('route','-TaskId','PRECISE')
    Assert ($precise.route -eq 'worker' -and $precise.strategy.ownership -eq 'explicit files') 'precise ownership did not satisfy the lesson'

    $null = Cli-Json @('task','learn','-Id','SOURCE','-Kind','tool-unavailable','-Target','browser','-Note','Inspected tool list','-Reason','Synthetic browser absence')
    $held = Cli-Json @('route','-TaskId','PRECISE')
    Assert ($held.route -eq 'surface' -and ($held.reasons -join ' ') -match 'required tool browser') 'unavailable tool was not surfaced'
    $status = Run-Cli @('status')
    Check-Code $status 0
    Assert ($status.Out.Contains($held.learning[0].id)) 'status omitted the observation'
    $null = Cli-Json @('task','forget','-Id','LEAD','-Key','parser')
    $restored = Cli-Json @('route','-TaskId','PRECISE')
    Assert ($restored.route -eq 'worker' -and $restored.effort -eq 'medium' -and -not $restored.learning.Count) 'cleared context still affected routing'

    $null = Cli-Json @('task','add','-Id','REVIEW','-Title','Review fixture','-Type','review','-Class','normal','-Risk','low','-Owner','codex','-Owns','review.md','-TaskFile','TASK.md','-Parent','LEAD','-Key','parser')
    $review = Cli-Json @('route','-TaskId','REVIEW','-AuthoredBy','codex')
    Assert ($review.agent -eq 'claude' -and $review.strategy.mode -eq 'delegate') 'task owner overrode cross-model reviewer'
  }
  Case 'judge fixtures are complete, synthetic and withhold their answers' {
    # Structure and coverage only. This does not test anyone's judgment (HANDOFF.md, Judge fixtures).
    $path = Join-Path $PSScriptRoot 'fixtures/judge-cases.json'
    Assert ([IO.File]::Exists($path)) 'scripts/fixtures/judge-cases.json is missing'
    Assert (@([IO.File]::ReadAllBytes($path) | Where-Object { $_ -gt 127 }).Count -eq 0) 'fixture file is not ASCII'
    $fixture = Read-Json $path
    Assert ($fixture.schema -eq 1) 'fixture schema is not 1'
    $allowed = @{ plan = @('ACCEPT','CHANGES'); report = @('VERIFIED','VERIFIED WITH CAVEATS','REFUTED') }
    $accepting = @{ plan = 'ACCEPT'; report = 'VERIFIED' }
    $cases = @($fixture.cases)
    Assert ($cases.Count -ge 6) 'fewer than six cases'
    $ids = @($cases | ForEach-Object { [string]$_.id })
    Assert (@($ids | Sort-Object -Unique).Count -eq $ids.Count) 'case ids are not unique'
    $seen = @{}
    foreach ($case in $cases) {
      $id = [string]$case.id; $kind = [string]$case.kind
      $expected = $case.expected; $inputs = $case.inputs
      Assert ($id -cmatch '^[a-z0-9]+(-[a-z0-9]+)*$') "bad case id: ${id}"
      Assert ($allowed.ContainsKey($kind)) "${id}: unknown kind"
      $disposition = [string]$expected.disposition
      Assert ($allowed[$kind] -ccontains $disposition) "${id}: disposition not allowed for a $kind case"
      # A control is a case to accept: without one of each kind, rejecting everything would score well.
      Assert (([bool]$case.control) -eq ($disposition -ceq $accepting[$kind])) "${id}: control flag and disposition disagree"
      foreach ($field in @('decisiveEvidence','smallestCorrection')) {
        Assert (-not [string]::IsNullOrWhiteSpace([string]$expected[$field])) "${id}: expected.$field is empty"
      }
      Assert ($expected.ContainsKey('mustMention')) "${id}: mustMention is missing"
      Assert (-not [string]::IsNullOrWhiteSpace([string]$inputs.task)) "${id}: inputs.task is empty"
      Assert (@($inputs.submitted).Count -ge 2 -and @($inputs.observed).Count -ge 2) "${id}: inputs need submitted and observed lines"
      $inputText = (@([string]$inputs.task) + @($inputs.submitted) + @($inputs.observed)) -join "`n"
      # The judge is given only the inputs: they must not carry a verdict word and must stay synthetic.
      foreach ($word in @('ACCEPT','CHANGES','VERIFIED','REFUTED')) {
        Assert ($inputText -cnotmatch "\b$word\b") "${id}: inputs contain the verdict word $word"
      }
      Assert ($inputText -notmatch 'lifting-tracker|nursing|\.xlsx|[A-Za-z]:\\|Users[\\/]') "${id}: inputs name a real or private path"
      # Scoring strings must be things the inputs actually show, so a careful judge can cite them.
      foreach ($must in @($expected.mustMention)) {
        Assert ($inputText.IndexOf([string]$must, [StringComparison]::OrdinalIgnoreCase) -ge 0) "${id}: mustMention '$must' does not occur in the inputs"
      }
      $seen["${kind}:$disposition"] = $true
    }
    foreach ($kind in @($allowed.Keys)) {
      foreach ($disposition in $allowed[$kind]) { Assert ($seen.ContainsKey("${kind}:$disposition")) "no $kind case expects $disposition" }
    }
  }
  Case 'source files parse as strict UTF-8 without BOM' {
    foreach ($path in @($ops,$PSCommandPath)) {
      $tokens=$null; $errors=$null
      $null = [Management.Automation.Language.Parser]::ParseFile($path,[ref]$tokens,[ref]$errors)
      Assert ($errors.Count -eq 0) "PowerShell parse failed: $path"
      $bytes = [IO.File]::ReadAllBytes($path)
      Assert (-not ($bytes.Length -ge 3 -and $bytes[0] -eq 239 -and $bytes[1] -eq 187 -and $bytes[2] -eq 191)) "BOM: $path"
      $strict = New-Object Text.UTF8Encoding($false,$true); $null = $strict.GetString($bytes)
    }
  }
} finally {
  Stop-CliWorker
  Set-Location -LiteralPath $originalLocation
  foreach ($child in $children) { try { if (-not $child.HasExited) { $child.Kill(); [void]$child.WaitForExit(2000) } } catch { }; $child.Dispose() }
  foreach ($name in $oldEnv.Keys) { [Environment]::SetEnvironmentVariable($name,$oldEnv[$name],'Process') }
  if ($created) {
    $actual = [IO.Path]::GetFullPath($scratch).TrimEnd('\')
    Assert ((Split-Path $actual -Parent) -ieq ([IO.Path]::GetFullPath($env:TEMP).TrimEnd('\'))) 'fixture escaped TEMP'
    Assert ((Split-Path $actual -Leaf) -cmatch '^ccx-t2o-[0-9a-f]{32}$') 'fixture name mismatch'
    if (Test-Path -LiteralPath $actual) { Remove-Item -LiteralPath $actual -Recurse -Force }
  }
}
Write-Output "$passed/$total passed$(if ($skipped) { ", $skipped skipped" })"
if ($passed + $skipped -ne $total) { exit 1 }
exit 0
