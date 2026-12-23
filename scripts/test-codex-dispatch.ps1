<#
Regression tests for codex-dispatch.ps1. All Codex calls use a fake codex.cmd.
Run from the repository root with Windows PowerShell 5.1. -ContextRoutesOnly runs the six scoped prompt/argv cases.
#>
param([switch]$ContextRoutesOnly)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$launcher = Join-Path $PSScriptRoot 'codex-dispatch.ps1'
$ccx = Join-Path $PSScriptRoot 'ccx.ps1'
$scratchName = 'ccx-t2-' + [Guid]::NewGuid().ToString('N').Substring(0, 8)
# Codex's sandbox can deny TEMP (FRICTION.md 2026-11-12): fall back to the gitignored .test-scratch here.
$scratchParent = $env:TEMP
try { $probe = Join-Path $env:TEMP ($scratchName + '-probe'); [void][IO.Directory]::CreateDirectory($probe); [IO.Directory]::Delete($probe) }
catch { $scratchParent = Join-Path $root '.test-scratch' }
$scratch = Join-Path $scratchParent $scratchName
$utf8 = New-Object System.Text.UTF8Encoding($false)
$powershell = Join-Path $PSHOME 'powershell.exe'
$git = (Get-Command git.exe -ErrorAction Stop).Source
$node = (Get-Command node.exe -ErrorAction Stop).Source
$passed = 0
$total = 0
$skipped = 0
$failures = New-Object 'System.Collections.Generic.List[string]'
$clock = [Diagnostics.Stopwatch]::StartNew()

function Write-Utf8File([string]$path, [string]$value) {
  [System.IO.File]::WriteAllText($path, $value, $utf8)
}
function Quote-Ps([string]$value) {
  return "'" + $value.Replace("'", "''") + "'"
}
function Assert([bool]$condition, [string]$reason) {
  if (-not $condition) { throw $reason }
}
function Run-Git([string[]]$gitArgs) {
  $p = New-Object System.Diagnostics.Process
  $p.StartInfo.FileName = $git
  $p.StartInfo.Arguments = ($gitArgs | ForEach-Object { '"' + $_.Replace('"', '\"') + '"' }) -join ' '
  $p.StartInfo.UseShellExecute = $false
  $p.StartInfo.RedirectStandardOutput = $true
  $p.StartInfo.RedirectStandardError = $true
  [void]$p.Start()
  $null = $p.StandardOutput.ReadToEnd()
  $errorText = $p.StandardError.ReadToEnd()
  $p.WaitForExit()
  if ($p.ExitCode -ne 0) { throw "git failed: $errorText" }
}
$script:warmWorker = $null
function Stop-WarmWorker {
  if (-not $script:warmWorker) { return }
  $w = $script:warmWorker; $script:warmWorker = $null
  try { $w.Process.StandardInput.Close() } catch { }
  try {
    if (-not $w.Process.WaitForExit(2000)) {
      try { & (Join-Path $env:SystemRoot 'System32\taskkill.exe') /T /F /PID $w.Process.Id *> $null } catch { }
      if (-not $w.Process.WaitForExit(2000)) { $w.Process.Kill(); [void]$w.Process.WaitForExit(2000) }
    }
  } catch { }
  try { $w.Process.Dispose() } catch { }
}
function Start-WarmWorker {
  if ($script:warmWorker -and -not $script:warmWorker.Process.HasExited) { return $script:warmWorker }
  Stop-WarmWorker
  $workerScript = @'
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Web.Extensions
$utf8 = New-Object Text.UTF8Encoding $false
[Console]::OutputEncoding = $utf8
$OutputEncoding = $utf8
$ser = New-Object Web.Script.Serialization.JavaScriptSerializer
$ser.MaxJsonLength = [int]::MaxValue
$homeDir = (Get-Location).ProviderPath
while ($null -ne ($line = [Console]::In.ReadLine())) {
  if (-not $line) { continue }
  $req = $ser.DeserializeObject($utf8.GetString([Convert]::FromBase64String($line)))
  foreach ($rk in @($req.removeEnv)) { [Environment]::SetEnvironmentVariable([string]$rk, $null, 'Process') }
  foreach ($k in $req.env.Keys) { [Environment]::SetEnvironmentVariable([string]$k, $req.env[$k], 'Process') }
  $code = 0
  try {
    Set-Location -LiteralPath $req.cwd
    [Environment]::CurrentDirectory = $req.cwd
    $global:LASTEXITCODE = 0
    & ([scriptblock]::Create($req.cmd)) 6>&1 | ForEach-Object {
      if ($null -ne $_) { [Console]::Out.WriteLine([string]$_) }
    }
    $code = [int]$global:LASTEXITCODE
  } catch {
    [Console]::Error.WriteLine(($_ | Out-String))
    $code = 1
  } finally {
    try { Set-Location -LiteralPath $homeDir; [Environment]::CurrentDirectory = $homeDir } catch { }
    if ($code -ne 0) { [GC]::Collect(); [GC]::WaitForPendingFinalizers() }
  }
  [Console]::Out.Flush()
  [Console]::Error.Flush()
  [Console]::Out.WriteLine("__W_END__:$($req.nonce):$code")
  [Console]::Out.Flush()
  [Console]::Error.WriteLine("__W_END__:$($req.nonce)")
  [Console]::Error.Flush()
}
'@
  $info = New-Object Diagnostics.ProcessStartInfo
  $info.FileName = $powershell
  $info.Arguments = '-NoProfile -ExecutionPolicy Bypass -EncodedCommand ' + [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($workerScript))
  $info.WorkingDirectory = $scratch
  $info.UseShellExecute = $false
  $info.CreateNoWindow = $true
  $info.RedirectStandardInput = $true
  $info.RedirectStandardOutput = $true
  $info.RedirectStandardError = $true
  $info.StandardOutputEncoding = $utf8
  $info.StandardErrorEncoding = $utf8
  foreach ($key in @('GIT_DIR','GIT_WORK_TREE','GIT_COMMON_DIR','GIT_INDEX_FILE','GIT_OBJECT_DIRECTORY','GIT_ALTERNATE_OBJECT_DIRECTORIES','GIT_NAMESPACE')) {
    [void]$info.EnvironmentVariables.Remove($key)
  }
  $p = New-Object Diagnostics.Process
  $p.StartInfo = $info
  # Process.Start builds the stdin writer from [Console]::InputEncoding; a UTF-8 console with a BOM preamble would
  # prefix the first request with a BOM and break the worker's Base64 decode. Start under BOM-less UTF-8.
  $inEnc = [Console]::InputEncoding
  if ($inEnc.GetPreamble().Length) { [Console]::InputEncoding = New-Object Text.UTF8Encoding $false }
  try { [void]$p.Start() } finally { if ($inEnc.GetPreamble().Length) { [Console]::InputEncoding = $inEnc } }
  $script:warmWorker = @{ Process = $p }
  return $script:warmWorker
}
function Invoke-WarmWorker {
  param([string]$cwd, [string]$command, [hashtable]$envMap, [string[]]$removeEnv = @(), [int]$limitSeconds = 30)
  $nonce = [Guid]::NewGuid().ToString('N')
  $w = Start-WarmWorker
  $reqJson = @{ nonce = $nonce; cwd = $cwd; cmd = $command; env = $envMap; removeEnv = $removeEnv } | ConvertTo-Json -Compress -Depth 4
  $w.Process.StandardInput.WriteLine([Convert]::ToBase64String($utf8.GetBytes($reqJson)))
  $w.Process.StandardInput.Flush()
  $outLines = New-Object 'System.Collections.Generic.List[string]'
  $errLines = New-Object 'System.Collections.Generic.List[string]'
  $outMarker = "__W_END__:${nonce}:"
  $errMarker = "__W_END__:${nonce}"
  $outDone = $false; $errDone = $false; $code = 1
  $outTask = $w.Process.StandardOutput.ReadLineAsync()
  $errTask = $w.Process.StandardError.ReadLineAsync()
  $deadline = [DateTime]::UtcNow.AddSeconds($limitSeconds)
  while (-not ($outDone -and $errDone)) {
    $waitList = @()
    if (-not $outDone) { $waitList += $outTask }
    if (-not $errDone) { $waitList += $errTask }
    $remaining = [int][Math]::Max(1, ($deadline - [DateTime]::UtcNow).TotalMilliseconds)
    $idx = [Threading.Tasks.Task]::WaitAny([Threading.Tasks.Task[]]$waitList, $remaining)
    if ($idx -lt 0) {
      Stop-WarmWorker
      throw "launcher child exceeded ${limitSeconds}s"
    }
    if (-not $outDone -and $outTask.IsCompleted) {
      $line = $outTask.Result
      if ($null -eq $line) { Stop-WarmWorker; throw 'warm worker stdout closed unexpectedly' }
      if ($line.StartsWith($outMarker, [StringComparison]::Ordinal)) {
        $code = [int]$line.Substring($outMarker.Length)
        $outDone = $true
      } else {
        $outLines.Add($line)
        $outTask = $w.Process.StandardOutput.ReadLineAsync()
      }
    }
    if (-not $errDone -and $errTask.IsCompleted) {
      $line = $errTask.Result
      if ($null -eq $line) { Stop-WarmWorker; throw 'warm worker stderr closed unexpectedly' }
      if ($line -ceq $errMarker) {
        $errDone = $true
      } else {
        $errLines.Add($line)
        $errTask = $w.Process.StandardError.ReadLineAsync()
      }
    }
  }
  $stdout = if ($outLines.Count) { ($outLines -join "`r`n") + "`r`n" } else { '' }
  $stderr = if ($errLines.Count) { ($errLines -join "`r`n") + "`r`n" } else { '' }
  return [pscustomobject]@{
    Code = $code
    Stdout = $stdout
    Stderr = $stderr
    Bytes = $utf8.GetBytes($stdout)
    ProbeRead = $false
  }
}
function Run-Launcher {
  param([string]$cwd, [string[]]$arguments = @(), [string]$mode = 'success',
        [string]$pathMode = 'fake', [bool]$keepStdin = $false,
        [int]$limitSeconds = 25, [string]$fakeLog = '', [bool]$probeCapture = $false, [bool]$rawBytes = $false)
  Assert (($arguments.Count % 2) -eq 0) 'test harness arguments must be name/value pairs'
  $parts = New-Object 'System.Collections.Generic.List[string]'
  for ($i = 0; $i -lt $arguments.Count; $i += 2) {
    Assert ($arguments[$i] -in @('-CaptureDir', '-TimeoutMinutes', '-IdleMinutes', '-Sandbox', '-Role', '-TaskFile', '-Effort', '-Model', '-TaskId', '-Reviewer')) 'unexpected test harness parameter'
    $parts.Add($arguments[$i])
    $parts.Add((Quote-Ps $arguments[$i + 1]))
  }
  $argText = $parts -join ' '
  # noCodex: only the fake agy (scratch\agybin) is on PATH, no codex.cmd (GEMINI-REVIEWER GR-D3).
  $guard = if ($pathMode -eq 'fake') {
    "if ((Get-Command codex.cmd -CommandType Application -ErrorAction SilentlyContinue).Source -cne $(Quote-Ps $fakeCmd)) { throw 'SAFETY: fake codex.cmd is not first on PATH' };"
  } else {
    "if (Get-Command codex.cmd -CommandType Application -ErrorAction SilentlyContinue) { throw 'SAFETY: real codex.cmd resolved in missing case' };"
  }
  $systemPath = (Join-Path $env:SystemRoot 'System32') + ';' + $env:SystemRoot + ';' + (Split-Path $git -Parent)
  if ($pathMode -eq 'fake') { $systemPath = (Join-Path $scratch 'fakebin') + ';' + $systemPath }
  if ($pathMode -eq 'noCodex') { $systemPath = (Join-Path $scratch 'agybin') + ';' + $systemPath }
  if (-not $keepStdin -and -not $probeCapture -and -not $rawBytes -and $mode -notin @('sleep','sleep503')) {
    $envMap = @{
      PATH = $systemPath
      FAKE_MODE = $mode
      FAKE_LOG = $fakeLog
      CCX_STATE_DIR = [Environment]::GetEnvironmentVariable('CCX_STATE_DIR', 'Process')
      CCX_POLICY = [Environment]::GetEnvironmentVariable('CCX_POLICY', 'Process')
      CODEX_HOME = [Environment]::GetEnvironmentVariable('CODEX_HOME', 'Process')
    }
    $workerCmd = "$guard & $(Quote-Ps $launcher) $argText"
    $result = Invoke-WarmWorker -cwd $cwd -command $workerCmd -envMap $envMap -removeEnv @('DEEPSEEK_API_KEY','GEMINI_API_KEY') -limitSeconds $limitSeconds
    Assert ($result.Stderr -notmatch 'SAFETY:') $result.Stderr
    return $result
  }
  $command = "Set-Location -LiteralPath $(Quote-Ps $cwd); $guard & $(Quote-Ps $launcher) $argText; exit `$LASTEXITCODE"
  $encoded = [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($command))
  $info = New-Object System.Diagnostics.ProcessStartInfo
  $info.FileName = $powershell
  $info.Arguments = '-NoProfile -ExecutionPolicy Bypass -EncodedCommand ' + $encoded
  $info.UseShellExecute = $false
  $info.CreateNoWindow = $true
  $info.RedirectStandardInput = $true
  $info.RedirectStandardOutput = $true
  $info.RedirectStandardError = $true
  $info.WorkingDirectory = $cwd
  $info.EnvironmentVariables['PATH'] = $systemPath
  $info.EnvironmentVariables['FAKE_MODE'] = $mode
  $info.EnvironmentVariables['FAKE_LOG'] = $fakeLog
  # A real provider key on this machine must not reroute a test.
  foreach ($key in @('DEEPSEEK_API_KEY','GEMINI_API_KEY')) { [void]$info.EnvironmentVariables.Remove($key) }
  $process = New-Object System.Diagnostics.Process
  $process.StartInfo = $info
  $started = $false
  $failed = $true
  try {
    [void]$process.Start()
    $started = $true
    if (-not $keepStdin) { $process.StandardInput.Close() }
    $out = New-Object System.IO.MemoryStream
    $err = New-Object System.IO.MemoryStream
    $outTask = $process.StandardOutput.BaseStream.CopyToAsync($out)
    $errTask = $process.StandardError.BaseStream.CopyToAsync($err)
    $readable = $false
    if ($probeCapture) {
      # PowerShell alone can take ~5 s to start on slow hosts; the loop also ends when the launcher exits.
      $deadline = [DateTime]::UtcNow.AddSeconds(30)
      while ([DateTime]::UtcNow -lt $deadline -and -not $readable -and -not $process.HasExited) {
        $files = @(Get-ChildItem -LiteralPath ($arguments[[array]::IndexOf($arguments, '-CaptureDir') + 1]) -File -ErrorAction SilentlyContinue)
        $events = @($files | Where-Object { $_.Name -like '*.events.jsonl' }) | Select-Object -Last 1
        $stderrFile = @($files | Where-Object { $_.Name -like '*.stderr.log' }) | Select-Object -Last 1
        if ($fakeLog -and (Test-Path -LiteralPath $fakeLog) -and $events -and $stderrFile) {
          try {
            $a = [IO.File]::Open($events.FullName, 'Open', 'Read', 'ReadWrite')
            $b = [IO.File]::Open($stderrFile.FullName, 'Open', 'Read', 'ReadWrite')
            $readable = $true
          } catch [IO.IOException] { } finally {
            if ($a) { $a.Dispose(); $a = $null }
            if ($b) { $b.Dispose(); $b = $null }
          }
        }
        if (-not $readable) { Start-Sleep -Milliseconds 50 }
      }
    }
    if (-not $process.WaitForExit($limitSeconds * 1000)) { throw "launcher child exceeded ${limitSeconds}s" }
    if (-not $outTask.Wait(5000) -or -not $errTask.Wait(5000)) {
      throw 'launcher exited but a fake descendant kept a capture pipe open'
    }
    [void]$outTask.GetAwaiter().GetResult()
    [void]$errTask.GetAwaiter().GetResult()
    $result = [pscustomobject]@{
      Code = $process.ExitCode
      Stdout = $utf8.GetString($out.ToArray())
      Stderr = $utf8.GetString($err.ToArray())
      Bytes = $out.ToArray()
      ProbeRead = $readable
    }
    Assert ($result.Stderr -notmatch 'SAFETY:') $result.Stderr
    $failed = $false
    return $result
  } finally {
    if ($started -and -not $process.HasExited) {
      try { & (Join-Path $env:SystemRoot 'System32\taskkill.exe') /T /F /PID $process.Id *> $null } catch { }
      if (-not $process.WaitForExit(2000)) {
        Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue
        [void]$process.WaitForExit(2000)
      }
    }
    if ($failed -and $fakeLog -and (Test-Path -LiteralPath $fakeLog)) {
      try {
        $fakePid = (Get-Content -LiteralPath $fakeLog -Raw | ConvertFrom-Json).pid
        $fakeProcess = Get-Process -Id $fakePid -ErrorAction SilentlyContinue
        if ($fakeProcess -and $fakeProcess.ProcessName -eq 'node') {
          Stop-Process -Id $fakePid -Force -ErrorAction SilentlyContinue
        }
      } catch { }
    }
    $process.Dispose()
  }
}
function Remove-Scratch {
  $actual = [IO.Path]::GetFullPath($scratch).TrimEnd('\')
  $expected = [IO.Path]::GetFullPath((Join-Path $scratchParent $scratchName)).TrimEnd('\')
  Assert ($actual -ieq $expected) 'scratch path escaped approved temp directory'
  if (Test-Path -LiteralPath $scratch) { Remove-Item -LiteralPath $scratch -Recurse -Force }
}
function Assert-ContextRoute([string]$promptText, [string]$roleName, [string]$source) {
  Assert ($promptText.Contains("complete current task file at $source.")) 'original current brief is not routed by its resolved path'
  Assert ($promptText.Contains("Follow the HANDOFF.md header/preamble and the $roleName instruction")) 'wrong HANDOFF role'
  foreach ($required in @('AGENTS.md and provider instructions', 'including all required cross-references', 'Follow applicable mode/brief overrides', 'Judge checklist', 'Report format', 'Briefs from Obsidian', 'not approval or proof of release', 'Outcome, owns and Done When take precedence over subject IDs', 'flag the conflict in the handoff and clarify before using the disputed module', 'Reference/Project playbooks.md', 'only as inferred in the handoff, never as supplied Inputs', 'if none fits, use the original brief', 'Never load every module by default')) {
    Assert ($promptText.Contains($required)) "missing required context: $required"
  }
}
function Case([string]$name, [scriptblock]$body) {
  if ($ContextRoutesOnly -and $name -notin @(
    'verify role and sandbox', 'relative paths from subdirectory', 'legacy dispatch argv unchanged',
    'routed normal effort and task file', 'research handoff points only to current brief, not historical or sibling content',
    'conflicting explicit ID does not expand scope or rewrite original brief'
  )) { return }
  $script:total++
  try {
    & $body
    $script:passed++
    Write-Output "PASS $name"
  } catch {
    $message = ($_.Exception.Message -replace '\s+', ' ').Trim()
    if ($message.StartsWith('SKIP:')) { $script:skipped++; Write-Output "SKIP ${name}: $($message.Substring(5).Trim())"; return }
    $script:failures.Add("FAIL ${name}: $message")
    Write-Output "FAIL ${name}: $message"
  }
}
function Test-TaskkillDenied {
  # Codex's workspace-write sandbox denies taskkill; kill-path cases then SKIP instead of FAIL.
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
function New-Task([string]$path, [string]$text = "# Task`nDo this task.`n") {
  Write-Utf8File $path $text
}
function Check-Code($result, [int]$expected) {
  Assert ($result.Code -eq $expected) "exit $($result.Code), expected $expected; stdout=$($result.Stdout); stderr=$($result.Stderr)"
}
function Read-CcxState {
  return (([IO.File]::ReadAllText((Join-Path $env:CCX_STATE_DIR 'state.json'), $utf8)) | ConvertFrom-Json)
}
function Write-CcxState($state) {
  Write-Utf8File (Join-Path $env:CCX_STATE_DIR 'state.json') ($state | ConvertTo-Json -Depth 30 -Compress)
}
function Run-Ccx([string[]]$arguments) {
  $parts = @($arguments | ForEach-Object { if ($_ -cmatch '^-[A-Za-z]+$') { $_ } else { Quote-Ps $_ } }) -join ' '
  $envMap = @{
    PATH = [Environment]::GetEnvironmentVariable('PATH', 'Process')
    CCX_STATE_DIR = [Environment]::GetEnvironmentVariable('CCX_STATE_DIR', 'Process')
    CCX_POLICY = [Environment]::GetEnvironmentVariable('CCX_POLICY', 'Process')
    CODEX_HOME = [Environment]::GetEnvironmentVariable('CODEX_HOME', 'Process')
  }
  return Invoke-WarmWorker -cwd $repo -command "& $(Quote-Ps $ccx) $parts" -envMap $envMap -limitSeconds 30
}
function Ccx-Case([string]$name, [scriptblock]$ccxBody) {
  # Not $body: Case's own $body would shadow it and the wrapper would call itself.
  Case $name {
    $previous = @{}
    foreach ($key in @('CCX_STATE_DIR','CCX_POLICY','CODEX_HOME')) { $previous[$key] = [Environment]::GetEnvironmentVariable($key, 'Process') }
    $fixture = Join-Path $scratch ('ccx-' + $script:total)
    $env:CCX_STATE_DIR = Join-Path $fixture 'state'
    $env:CCX_POLICY = Join-Path $fixture 'policy.json'
    $env:CODEX_HOME = Join-Path $fixture 'catalog'
    [void][IO.Directory]::CreateDirectory($fixture)
    [IO.File]::Copy((Join-Path $root 'ccx/policy.json'), $env:CCX_POLICY)
    [void][IO.Directory]::CreateDirectory($env:CODEX_HOME)
    Write-Utf8File (Join-Path $env:CODEX_HOME 'models_cache.json') '{"models":[{"slug":"gpt-6.2-astra"}]}'
    try { & $ccxBody } finally {
      foreach ($key in $previous.Keys) { [Environment]::SetEnvironmentVariable($key, $previous[$key], 'Process') }
    }
  }
}
function Add-CcxTask([string]$id = 'T1', [string]$owns = 'owned.txt', [string]$owner = 'codex', [string]$type = 'implement', [string]$taskFile = 'TASK.md') {
  Check-Code (Run-Ccx @('task','add','-Id',$id,'-Title','Synthetic task','-Type',$type,'-Class','normal','-Risk','low','-Owner',$owner,'-Owns',$owns,'-TaskFile',$taskFile)) 0
}
function Add-MediaTask {
  Check-Code (Run-Ccx @('task','add','-Id','T1','-Title','Synthetic media task','-Type','media-generate','-Class','normal','-Risk','low','-Owner','codex','-Owns','owned.txt,media-out/higgsfield/demo/','-CreditCap','60','-TaskFile','TASK.md')) 0
}

if (Test-Path -LiteralPath $scratch) {
  # Never delete a folder this run did not create (another run may be using it).
  Write-Output "FAIL setup: $scratch already exists; inspect and remove it before retrying."
  exit 1
}
try {
  [void](New-Item -ItemType Directory -Path $scratch)
  $fakeDir = Join-Path $scratch 'fakebin'
  [void](New-Item -ItemType Directory -Path $fakeDir)
  $fakeJs = Join-Path $fakeDir 'fake.js'
  $fakeCmd = Join-Path $fakeDir 'codex.cmd'
  $nodeQuoted = '"' + $node + '"'
  Write-Utf8File $fakeCmd ("@echo off`r`n$nodeQuoted `"%~dp0fake.js`" %*`r`n")
  Write-Utf8File $fakeJs @'
const fs = require('fs');
const args = process.argv.slice(2);
const mode = process.env.FAKE_MODE;
const log = process.env.FAKE_LOG;
let writing = null; try { writing = JSON.parse(fs.readFileSync(process.env.CCX_STATE_DIR + '/state.json', 'utf8').replace(/^\uFEFF/, '')).tasks.T1.writing; writing = Object.values(writing)[0]; } catch {}
if (log) fs.writeFileSync(log, JSON.stringify({pid: process.pid, args, cwd: process.cwd(), writing}));
const index = args.indexOf('--output-last-message');
const report = index < 0 ? null : args[index + 1];
const event = value => process.stdout.write(JSON.stringify(value) + '\n');
const write = value => { if (report) fs.writeFileSync(report, value, 'utf8'); };
const usage = "You've hit your usage limit; try again at 5:33 PM.";
if (mode === 'sleep') { setInterval(() => {}, 1000); }
if (mode === 'sleep503') { process.stderr.write('HTTP 503 Service Unavailable\n'); setInterval(() => {}, 1000); }
else if (mode === 'stdin') {
  process.stdin.resume();
  process.stdin.on('end', () => { write('stdin done'); process.exit(0); });
}
else if (mode === 'nonzero') { process.exit(7); }
else if (mode === 'noreport') { process.exit(0); }
else if (mode === 'blank') { write(' \t\r\n'); }
else if (mode === 'usage') {
  event({type:'item.completed', item:{type:'agent_message', text:'progress note before the limit'}});
  event({type:'error', message:usage});
  event({type:'turn.failed', error:{message:usage}});
  process.stderr.write(usage + '\n');
  process.exit(1);
}
else if (mode === 'ordinary503ordinary') {
  // Codex review of UPGRADE-3: error A, a 503, then turn.failed A. De-duplication must not let the 503 decide.
  event({type:'error', message:'ordinary provider failure'});
  event({type:'error', message:'HTTP 503 Service Unavailable'});
  event({type:'turn.failed', error:{message:'ordinary provider failure'}});
  process.exit(1);
}
else if (mode === 'ordinary503ordinaryNoTurn') {
  // Codex review cycle 2: the same, but no turn.failed; the last error event decides.
  event({type:'error', message:'ordinary provider failure'});
  event({type:'error', message:'HTTP 503 Service Unavailable'});
  event({type:'error', message:'ordinary provider failure'});
  process.exit(1);
}
else if (mode === 'emptyAfter503') {
  // Codex narrow check: an empty ending error is still the ending error.
  event({type:'error', message:'HTTP 503 Service Unavailable'});
  event({type:'error', message:''});
  process.exit(1);
}
else if (mode === 'emptyTurnFailed503') {
  event({type:'turn.failed', error:{message:''}});
  event({type:'error', message:'HTTP 503 Service Unavailable'});
  process.exit(1);
}
else if (mode === 'quotaThenOther') {
  // HARDEN-1 (Codex review): an earlier quota warning, then an unrelated failure that ends the run.
  event({type:'error', message:usage});
  event({type:'turn.failed', error:{message:'invalid_request_error'}});
  process.exit(1);
}
else if (mode === 'emptyTurnFailedQuotaStderr') {
  // Codex review: an empty turn.failed still ends the run, so an earlier stderr quota line does not decide.
  process.stderr.write(usage + '\n');
  event({type:'turn.failed', error:{message:''}});
  process.stderr.write('ordinary failure\n');
  process.exit(1);
}
else if (mode === 'early503') {
  // A 5xx the provider recovered from, then a failure that is the task's own: not transient.
  event({type:'error', message:'Reconnecting... HTTP 503 Service Unavailable'});
  event({type:'turn.failed', error:{message:'invalid_request_error'}});
  process.exit(1);
}
else if (mode === 'capacity' || mode === 'http503' || mode === 'ordinary-error' || mode === 'recovered503') {
  fs.writeFileSync('owned.txt', 'partial synthetic output');
  const message = mode === 'capacity' ? 'Provider at capacity' : mode === 'ordinary-error' ? 'ordinary provider failure' : 'HTTP 503 Service Unavailable';
  if (mode === 'http503') { process.stderr.write(message + '\n'); event({type:'error', message:'provider request failed'}); }
  else event({type:'error', message});
  if (mode === 'recovered503') event({type:'turn.completed', usage:{input_tokens:10,cached_input_tokens:0,output_tokens:2}});
  else event({type:'turn.failed', error:{message:mode === 'http503' ? 'provider request failed' : message}});
  write('Status: PARTIAL\n');
  if (mode !== 'recovered503') process.exit(1);
}
else if (mode === 'recoveredQuota' || mode === 'terminalQuota') {
  // Codex self-study (CODEX-UPGRADE-1): a quota message the run recovers from is not a usage limit.
  event({type:'error', message:'You have hit your usage limit. Try again at 6:27 AM.'});
  if (mode === 'recoveredQuota') {
    fs.writeFileSync('owned.txt', 'synthetic change');
    event({type:'turn.completed', usage:{input_tokens:10,cached_input_tokens:0,output_tokens:2}});
    write('Status: READY_FOR_CLAUDE_REVIEW\n');
  } else {
    event({type:'turn.failed', error:{message:'You have hit your usage limit. Try again at 6:27 AM.'}});
    process.exit(1);
  }
}
else if (mode === 'ready' || mode === 'partial' || mode === 'stray' || mode === 'spaced') {
  fs.writeFileSync(mode === 'stray' ? 'stray.txt' : mode === 'spaced' ? 'a b.txt' : 'owned.txt', 'synthetic change');
  event({type:'turn.completed', usage:{input_tokens:100,cached_input_tokens:10,output_tokens:5}});
  event({type:'turn.completed', usage:{input_tokens:200,cached_input_tokens:20,output_tokens:7}});
  write(mode === 'partial' ? 'Status: PARTIAL\n' : 'Status: READY_FOR_CLAUDE_REVIEW\n');
}
else if (mode === 'bold' || mode === 'bold2' || mode === 'concat') {
  event({type:'turn.completed', usage:{input_tokens:100,cached_input_tokens:10,output_tokens:5}});
  write({bold:'**Status:** **READY_FOR_CLAUDE_REVIEW**\n', bold2:'**Status**: **READY_FOR_CLAUDE_REVIEW**\n', concat:'StatusREADY_FOR_CLAUDE_REVIEW\n'}[mode]);
}
else if (mode === 'error') {
  event({type:'error', message:'first error'});
  event({type:'turn.failed', error:{message:'first error'}});
  event({type:'turn.failed', error:{message:'second error'}});
  write('done');
}
else {
  process.stdout.write('not JSON\n');
  event({type:'turn.completed', usage:{input_tokens:100,cached_input_tokens:10,output_tokens:5}});
  event({type:'turn.completed', usage:{input_tokens:200,cached_input_tokens:20,output_tokens:7}});
  write('Done ' + String.fromCharCode(0x2192) + ' ok ' + String.fromCharCode(0x2013) + ' fine');
}
'@
  $repo = Join-Path $scratch "repo & (test) [1]'s"
  [void](New-Item -ItemType Directory -Path $repo)
  Run-Git @('init', $repo)
  Run-Git @('-C', $repo, 'config', 'user.email', 'fake@example.test')
  Run-Git @('-C', $repo, 'config', 'user.name', 'Fake')
  New-Task (Join-Path $repo 'TASK.md')
  Write-Utf8File (Join-Path $repo 'HANDOFF.md') '# Handoff'
  [void](New-Item -ItemType Directory -Path (Join-Path $repo 'ccx'))
  [IO.File]::Copy((Join-Path $root 'ccx/policy.json'), (Join-Path $repo 'ccx/policy.json'))
  Run-Git @('-C', $repo, 'add', 'TASK.md', 'HANDOFF.md', 'ccx/policy.json')
  Run-Git @('-C', $repo, 'commit', '-m', 'fixture')
  $captures = Join-Path $scratch 'captures'
  $common = @('-CaptureDir', $captures)
  $taskkillDenied = Test-TaskkillDenied
  if ($taskkillDenied) { Write-Output 'NOTE: taskkill is denied on this host; kill-path cases will SKIP' }

  Case 'success report and summed tokens' {
    $r = Run-Launcher $repo $common
    Check-Code $r 0
    Assert ($r.Stdout -match 'input=300 \(cached=30\) output=12') 'token sum missing'
    Assert ($r.Stdout -match '--- report ---') 'report marker missing'
    Assert ($r.Stdout -match 'Codex exit=0; capture=') 'exit/capture line missing'
    Assert ($r.Stdout -notmatch 'VoidTaskResult') 'task result leaked into output'
  }
  Case 'nonzero without report' {
    $r = Run-Launcher $repo $common 'nonzero'; Check-Code $r 7
    Assert ($r.Stdout -match 'NO REPORT') 'NO REPORT missing'
  }
  Case 'zero without report' {
    $r = Run-Launcher $repo $common 'noreport'; Check-Code $r 3
    Assert ($r.Stdout -match 'NO REPORT') 'NO REPORT missing'
  }
  Case 'whitespace report' {
    $r = Run-Launcher $repo $common 'blank'; Check-Code $r 3
    Assert ($r.Stdout -match 'NO REPORT') 'NO REPORT missing'
  }
  Case 'usage limit and reset' {
    $r = Run-Launcher $repo $common 'usage'; Check-Code $r 4
    Assert ($r.Stdout -match 'USAGE LIMIT:') 'usage line missing'
    Assert ($r.Stdout -match 'RESETS: 5:33 PM\r?\n') 'reset line missing or has trailing text'
    Assert ($r.Stdout -match 'LAST MESSAGE: progress note before the limit') 'last progress message not surfaced'
  }
  Case 'distinct errors' {
    $r = Run-Launcher $repo $common 'error'; Check-Code $r 0
    Assert (([regex]::Matches($r.Stdout, 'Codex error: first error')).Count -eq 1) 'first error repeated or absent'
    Assert ($r.Stdout -match 'Codex error: second error') 'second error absent'
  }
  Case 'timeout removes fake process' {
    if ($taskkillDenied) { throw 'SKIP: taskkill is denied here (Codex sandbox); run outside the sandbox' }
    $log = Join-Path $scratch 'timeout.json'
    $r = Run-Launcher $repo ($common + @('-TimeoutMinutes', '0.05')) 'sleep' 'fake' $false 30 $log
    Check-Code $r 5
    Assert ($r.Stdout -match 'TIMEOUT after 0\.05 min') 'timeout message missing'
    Assert (Test-Path -LiteralPath $log) 'fake never started'
    $fakePid = (Get-Content -LiteralPath $log -Raw | ConvertFrom-Json).pid
    Start-Sleep -Milliseconds 500
    Assert (-not (Get-Process -Id $fakePid -ErrorAction SilentlyContinue)) "fake pid $fakePid still alive"
  }
  Case 'a silent run is stopped as stalled long before its deadline (STALL-GUARD-1)' {
    if ($taskkillDenied) { throw 'SKIP: taskkill is denied here (Codex sandbox); run outside the sandbox' }
    $log = Join-Path $scratch 'stall.json'
    $r = Run-Launcher $repo ($common + @('-TimeoutMinutes', '30', '-IdleMinutes', '0.05')) 'sleep' 'fake' $false 30 $log
    Check-Code $r 5
    Assert ($r.Stdout -match 'STALLED: no output for 0\.05 min' -and $r.Stdout -notmatch 'TIMEOUT after') "stall message missing: $($r.Stdout)"
    $fakePid = (Get-Content -LiteralPath $log -Raw | ConvertFrom-Json).pid
    Start-Sleep -Milliseconds 500
    Assert (-not (Get-Process -Id $fakePid -ErrorAction SilentlyContinue)) "fake pid $fakePid still alive"
  }
  Case 'agent-run.ps1 stops a silent agent that never reads its 1 MiB brief, and keeps quotes (STALL-GUARD-1)' {
    if ($taskkillDenied) { throw 'SKIP: taskkill is denied here (Codex sandbox); run outside the sandbox' }
    $dir = Join-Path $scratch 'agent-run'; New-Item -ItemType Directory -Force -Path $dir | Out-Null
    [IO.File]::WriteAllText((Join-Path $dir 'big.md'), ('x' * 1048576))
    $deaf = Join-Path $dir 'deaf.cmd'
    [IO.File]::WriteAllText($deaf, "@echo off`r`nping -n 120 127.0.0.1 >nul`r`n")
    $runner = Join-Path $PSScriptRoot 'agent-run.ps1'
    $sw = [Diagnostics.Stopwatch]::StartNew()
    $out = & powershell -NoProfile -ExecutionPolicy Bypass -File $runner -Agent codex -WorkDir $dir -PromptFile (Join-Path $dir 'big.md') -Out (Join-Path $dir 'deaf.out') -IdleMinutes 0.05 -Exe $deaf
    Assert ($LASTEXITCODE -eq 5 -and "$out" -match 'STALLED' -and $sw.Elapsed.TotalSeconds -lt 60) "agent-run did not stop the deaf agent: exit $LASTEXITCODE, $out"
    $echo = Join-Path $dir 'echo.cmd'
    [IO.File]::WriteAllText($echo, "@echo off`r`necho %*`r`n")
    [IO.File]::WriteAllText((Join-Path $dir 'q.md'), 'say {"ok":true,"p":"C:\t\"}')
    & powershell -NoProfile -ExecutionPolicy Bypass -File $runner -Agent agy -WorkDir $dir -PromptFile (Join-Path $dir 'q.md') -Out (Join-Path $dir 'echo.out') -Exe $echo | Out-Null
    Assert ([IO.File]::ReadAllText((Join-Path $dir 'echo.out')).Contains('-p "say {\"ok\":true,\"p\":\"C:\t\\\"}"')) 'brief not escaped for Windows argument rules'
  }
  Case 'open caller stdin' {
    $r = Run-Launcher $repo $common 'stdin' 'fake' $true
    Check-Code $r 0
    Assert ($r.Stdout -match 'stdin done') 'fake did not get stdin EOF'
  }
  $gitDir = Join-Path $repo '.git'
  $lock = Join-Path $gitDir 'codex-dispatch.lock'
  Case 'live writer lock' {
    # Hold the lock the way a running launcher does: open for write, shared for read only.
    $held = [IO.File]::Open($lock, 'OpenOrCreate', 'ReadWrite', ([IO.FileShare]::Read -bor [IO.FileShare]::Delete))
    try {
      $pidBytes = $utf8.GetBytes([string]$PID)
      $held.Write($pidBytes, 0, $pidBytes.Length); $held.Flush()
      $r = Run-Launcher $repo $common; Check-Code $r 6
      Assert ($r.Stdout -match 'BUSY: another write dispatch is running') 'BUSY missing'
    } finally { $held.Dispose(); Remove-Item -LiteralPath $lock -ErrorAction SilentlyContinue }
  }
  Case 'stale writer lock' {
    Write-Utf8File $lock '2147483647'
    $r = Run-Launcher $repo $common; Check-Code $r 0
    Assert (-not (Test-Path -LiteralPath $lock)) 'lock remains after run'
  }
  Case 'stale lock naming a live pid is reclaimed' {
    Write-Utf8File $lock ([string]$PID)
    $r = Run-Launcher $repo $common; Check-Code $r 0
    Assert (-not (Test-Path -LiteralPath $lock)) 'lock remains after run'
  }
  Case 'read-only ignores writer lock' {
    Write-Utf8File $lock ([string]$PID)
    try {
      $r = Run-Launcher $repo ($common + @('-Sandbox', 'read-only')); Check-Code $r 0
    } finally { Remove-Item -LiteralPath $lock -ErrorAction SilentlyContinue }
  }
  Case 'verify role and sandbox' {
    $log = Join-Path $scratch 'verify.json'
    $r = Run-Launcher $repo ($common + @('-Role', 'verify')) 'success' 'fake' $false 25 $log
    Check-Code $r 0
    $args = (Get-Content -LiteralPath $log -Raw | ConvertFrom-Json).args
    Assert (($args -join '|') -match '\|-s\|read-only\|') 'read-only sandbox absent'
    Assert-ContextRoute $args[-1] 'Verifier' (Join-Path $repo 'TASK.md')
  }
  Case 'writable verify that edits nothing passes the no-edit guard' {
    $log = Join-Path $scratch 'verify-ww.json'
    $r = Run-Launcher $repo ($common + @('-Role', 'verify', '-Sandbox', 'workspace-write')) 'success' 'fake' $false 25 $log
    Check-Code $r 0
    Assert ($r.Stdout -notmatch 'NO-EDIT VIOLATION') 'guard fired on a run that changed nothing'
    Assert ((((Get-Content -LiteralPath $log -Raw | ConvertFrom-Json).args) -join '|') -match '\|-s\|workspace-write\|') 'workspace-write sandbox absent'
  }
  Case 'writable verify that adds a file fails the no-edit guard' {
    $stray = Join-Path $repo 'stray.txt'
    try {
      $r = Run-Launcher $repo ($common + @('-Role', 'verify', '-Sandbox', 'workspace-write')) 'stray'
      Check-Code $r 9
      Assert ($r.Stdout -match 'NO-EDIT VIOLATION') 'violation not reported'
      Assert ($r.Stdout -match 'stray\.txt') 'changed path not named'
    } finally { Remove-Item -LiteralPath $stray -ErrorAction SilentlyContinue }
  }
  Case 'writable research that rewrites an already untracked file fails the guard' {
    $owned = Join-Path $repo 'owned.txt'
    try {
      Write-Utf8File $owned 'before the run'
      $r = Run-Launcher $repo ($common + @('-Role', 'research', '-TaskFile', 'TASK.md', '-Sandbox', 'workspace-write')) 'ready'
      Check-Code $r 9
      Assert ($r.Stdout -match 'NO-EDIT VIOLATION') 'violation not reported'
      Assert ($r.Stdout -match 'owned\.txt') 'changed path not named'
    } finally { Remove-Item -LiteralPath $owned -ErrorAction SilentlyContinue }
  }
  Case 'guard hashes a path with a space (git quotes it in line status)' {
    $spaced = Join-Path $repo 'a b.txt'
    try {
      Write-Utf8File $spaced 'before the run'
      $r = Run-Launcher $repo ($common + @('-Role', 'verify', '-Sandbox', 'workspace-write')) 'spaced'
      Check-Code $r 9
      Assert ($r.Stdout -match 'NO-EDIT VIOLATION') 'edit of a path with a space went unseen'
    } finally { Remove-Item -LiteralPath $spaced -ErrorAction SilentlyContinue }
  }
  Case 'read-only verify takes no snapshot' {
    $stray = Join-Path $repo 'stray.txt'
    try {
      $r = Run-Launcher $repo ($common + @('-Role', 'verify')) 'stray'
      Check-Code $r 0
      Assert ($r.Stdout -notmatch 'NO-EDIT VIOLATION') 'guard fired for a read-only run'
    } finally { Remove-Item -LiteralPath $stray -ErrorAction SilentlyContinue }
  }
  Case 'model and xhigh effort passed' {
    $log = Join-Path $scratch 'model.json'
    $r = Run-Launcher $repo ($common + @('-Model', 'gpt-6-astra', '-Effort', 'xhigh')) 'success' 'fake' $false 25 $log
    Check-Code $r 0
    $joined = ((Get-Content -LiteralPath $log -Raw | ConvertFrom-Json).args) -join '|'
    Assert ($joined -match '\|-m\|gpt-6-astra\|') 'model flag absent'
    Assert ($joined -match '\|model_reasoning_effort=xhigh\|') 'xhigh effort absent'
    Assert ($r.Stdout -match 'model=gpt-6-astra effort=xhigh') 'dispatch line lacks model or effort'
  }
  Case 'default model omits flag' {
    $log = Join-Path $scratch 'nomodel.json'
    $r = Run-Launcher $repo $common 'success' 'fake' $false 25 $log
    Check-Code $r 0
    $args = (Get-Content -LiteralPath $log -Raw | ConvertFrom-Json).args
    Assert (-not ($args -contains '-m')) 'model flag passed without -Model'
  }
  Case 'unsafe model refused' {
    # Under -File a binding failure exits 1; this harness calls the script with &, so check the refusal itself.
    $log = Join-Path $scratch 'badmodel.json'
    $r = Run-Launcher $repo ($common + @('-Model', 'gpt 6 & x')) 'success' 'fake' $false 25 $log
    # Error prose can wrap across CLIXML records; the binding error ID stays intact.
    Assert ($r.Stderr -match 'ParameterArgumentValidationError,codex-dispatch.ps1') 'model validation error absent'
    Assert (-not (Test-Path -LiteralPath $log)) 'fake codex ran with an unsafe model'
  }
  Case 'research handoff points only to current brief, not historical or sibling content' {
    $rootA = Join-Path $scratch 'context-routes'
    [void][IO.Directory]::CreateDirectory($rootA)
    $active = Join-Path $rootA 'A-r8.md'
    Write-Utf8File $active 'A/r8. Inputs: property, web. Local check T8 passed; Casey reviews; no release receipt.'
    Write-Utf8File (Join-Path $rootA 'A-r7.md') '# HISTORY-CANARY: old deployment, not proof for r8.'
    Write-Utf8File (Join-Path $rootA 'B.md') '# SIBLING-CANARY: separate approval for B only.'
    $log = Join-Path $scratch 'context-route-argv.json'
    $r = Run-Launcher $repo @('-TaskFile',$active,'-Role','research','-CaptureDir',$captures) 'success' 'fake' $false 25 $log
    Check-Code $r 0
    $argv = (Get-Content -LiteralPath $log -Raw | ConvertFrom-Json).args
    Assert-ContextRoute $argv[-1] 'Researcher' $active
    Assert ($argv[-1] -notmatch 'HISTORY-CANARY|SIBLING-CANARY|A-r7|Casey reviews|B\.md') 'source body, sibling or historical note leaked'
  }
  Case 'conflicting explicit ID does not expand scope or rewrite original brief' {
    $active = Join-Path $scratch 'conflicting-subject.md'
    Write-Utf8File $active "Outcome: fix the playable asteroid game only.`nowns: games/asteroids.js`nInputs: subject IDs: web`nDone When: collision tests pass; no website changes."
    $original = [Convert]::ToBase64String([IO.File]::ReadAllBytes($active))
    $log = Join-Path $scratch 'conflicting-subject-args.json'
    $r = Run-Launcher $repo @('-TaskFile',$active,'-Role','research','-CaptureDir',$captures) 'success' 'fake' $false 25 $log
    Check-Code $r 0
    $argv = (Get-Content -LiteralPath $log -Raw | ConvertFrom-Json).args
    Assert-ContextRoute $argv[-1] 'Researcher' $active
    Assert ([Convert]::ToBase64String([IO.File]::ReadAllBytes($active)) -ceq $original) 'source Inputs changed'
    Assert ($argv[-1] -notmatch 'Reference/playbooks/(Websites|Browser games)\.md') 'dispatcher silently preselected a disputed module'
  }
  Case 'research requires task file' {
    $r = Run-Launcher $repo ($common + @('-Role', 'research')); Check-Code $r 1
  }
  Case 'relative paths from subdirectory' {
    $sub = Join-Path $repo 'sub'
    [void](New-Item -ItemType Directory -Path $sub -Force)
    New-Task (Join-Path $sub 'other.md')
    $log = Join-Path $scratch 'relative.json'
    $r = Run-Launcher $sub @('-TaskFile', 'other.md', '-CaptureDir', 'capture here') 'success' 'fake' $false 25 $log
    Check-Code $r 0
    $args = (Get-Content -LiteralPath $log -Raw | ConvertFrom-Json).args
    Assert-ContextRoute $args[-1] 'Implementer' (Join-Path $sub 'other.md')
    Assert (Test-Path -LiteralPath (Join-Path $sub 'capture here')) 'relative capture path incorrect'
  }
  Case 'empty task refused' {
    $task = Join-Path $scratch 'empty.md'
    New-Task $task "# Heading`n<!-- placeholder -->`n"
    $r = Run-Launcher $repo ($common + @('-TaskFile', $task)); Check-Code $r 1
  }
  Case 'missing handoff refused' {
    $other = Join-Path $scratch 'nohandoff'
    [void](New-Item -ItemType Directory -Path $other)
    Run-Git @('init', $other)
    New-Task (Join-Path $other 'TASK.md')
    $r = Run-Launcher $other $common; Check-Code $r 1
  }
  Case 'outside repository' {
    # The .test-scratch fallback sits inside this checkout, so no folder there is outside a repository.
    if ($scratchParent -ne $env:TEMP) { throw 'SKIP: TEMP was denied, so scratch is inside the checkout; run where TEMP is writable' }
    $outside = Join-Path $scratch 'outside'
    [void](New-Item -ItemType Directory -Path $outside)
    $r = Run-Launcher $outside $common; Check-Code $r 1
    Assert ($r.Stdout -match 'Not inside a Git repository\.') 'friendly git message missing'
    Assert ($r.Stderr -notmatch 'NativeCommandError') 'NativeCommandError leaked'
  }
  Case 'codex.cmd missing' {
    $before = @(Get-ChildItem -LiteralPath $captures -ErrorAction SilentlyContinue).Count
    $r = Run-Launcher $repo $common 'success' 'missing'; Check-Code $r 1
    Assert ($r.Stdout -match 'codex.cmd not found on PATH') 'missing executable message absent'
    $after = @(Get-ChildItem -LiteralPath $captures -ErrorAction SilentlyContinue).Count
    Assert ($before -eq $after) 'capture created before executable check'
  }
  Case 'UTF-8 report bytes' {
    $r = Run-Launcher $repo $common 'success' 'fake' $false 25 '' $false $true; Check-Code $r 0
    $expected = [byte[]]@(0xE2, 0x86, 0x92)
    $hex = [BitConverter]::ToString($r.Bytes)
    Assert ($hex.Contains('E2-86-92') -and $hex.Contains('E2-80-93')) 'UTF-8 arrow or dash bytes missing'
  }
  Case 'special repository path' {
    $log = Join-Path $scratch 'special.json'
    $r = Run-Launcher $repo $common 'success' 'fake' $false 25 $log
    Check-Code $r 0
    Assert ((Get-Content -LiteralPath $log -Raw | ConvertFrom-Json).cwd -ceq $repo) 'fake cwd did not preserve special path'
  }
  Case 'unsafe percent task path refused' {
    $task = Join-Path $repo 'bad%task.md'
    New-Task $task
    $r = Run-Launcher $repo ($common + @('-TaskFile', $task)); Check-Code $r 1
  }
  Case 'unsafe percent capture path refused' {
    $r = Run-Launcher $repo @('-CaptureDir', (Join-Path $scratch 'bad%capture')); Check-Code $r 1
  }
  Ccx-Case 'unknown task refused before fake runs' {
    $log = Join-Path $scratch 'unknown.json'
    $r = Run-Launcher $repo ($common + @('-TaskId','UNKNOWN')) 'success' 'fake' $false 25 $log
    Check-Code $r 1
    Assert ($r.Stdout -match 'unknown task') 'unknown task message absent'
    Assert (-not (Test-Path -LiteralPath $log)) 'fake ran for unknown task'
  }
  Ccx-Case 'ownership conflict refused' {
    Add-CcxTask 'T1' 'owned.txt'
    Add-CcxTask 'T2' 'owned.txt'
    Check-Code (Run-Ccx @('task','start','-Id','T1')) 0
    $log = Join-Path $scratch 'overlap.json'
    $r = Run-Launcher $repo ($common + @('-TaskId','T2')) 'ready' 'fake' $false 25 $log
    Check-Code $r 7
    Assert ($r.Stdout -match 'Ownership conflict') 'overlap reason absent'
    Assert (-not (Test-Path -LiteralPath $log)) 'fake ran after ownership conflict'
  }
  Ccx-Case 'worktree mismatch refused' {
    Add-CcxTask
    Check-Code (Run-Ccx @('task','update','-Id','T1','-Worktree',(Join-Path $scratch 'other-worktree'))) 0
    $r = Run-Launcher $repo ($common + @('-TaskId','T1'))
    Check-Code $r 7
    Assert ($r.Stdout -match "run from the task's worktree") 'worktree message absent'
  }
  Ccx-Case 'claude owner implement goes to headless Claude, never Codex' {
    # Since 2026-11-25 a claude-owned task launched here runs claude -p (test-crucible.ps1 covers the run).
    # With no claude CLI on this PATH it fails closed instead of falling back to Codex.
    Add-CcxTask 'T1' 'owned.txt' 'claude'
    $log = Join-Path $scratch 'claude-owner.json'
    $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'success' 'fake' $false 25 $log
    Check-Code $r 8
    Assert ($r.Stdout -match 'claude\.exe not found on PATH') 'claude owner did not route to headless Claude'
    Assert ((Read-CcxState).tasks.T1.dispatches -eq 0) 'a run that never started used an attempt'
    Assert (-not (Test-Path -LiteralPath $log)) 'Codex ran for a claude-owned task'
  }
  Ccx-Case 'dispatch cap refused by route' {
    Add-CcxTask
    $state = Read-CcxState
    $state.tasks.T1.dispatches = 3
    Write-CcxState $state
    $log = Join-Path $scratch 'cap.json'
    $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'ready' 'fake' $false 25 $log
    Check-Code $r 8
    Assert ($r.Stdout -match 'Route: (premium|surface)') 'route refusal absent'
    Assert (-not (Test-Path -LiteralPath $log)) 'fake ran beyond dispatch cap'
    # CCX-4 F5: an explicit effort must not bypass the cap.
    $r = Run-Launcher $repo ($common + @('-TaskId','T1','-Effort','medium')) 'ready' 'fake' $false 25 $log
    Check-Code $r 8
    Assert (-not (Test-Path -LiteralPath $log)) 'explicit effort bypassed the dispatch cap'
  }
  Ccx-Case 'token target refused' {
    Add-CcxTask
    $state = Read-CcxState
    $state.tasks.T1.tokens.input = 400000
    Write-CcxState $state
    $r = Run-Launcher $repo ($common + @('-TaskId','T1'))
    Check-Code $r 8
    Assert ($r.Stdout -match 'BUDGET: token target reached') 'budget message absent'
  }
  Ccx-Case 'recorded usage limit refused' {
    Add-CcxTask
    $state = Read-CcxState
    $state.agents.codex.unavailableUntil = [DateTime]::UtcNow.AddHours(1).ToString('yyyy-MM-ddTHH:mm:ssZ')
    Write-CcxState $state
    $log = Join-Path $scratch 'recorded-limit.json'
    $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'ready' 'fake' $false 25 $log
    Check-Code $r 4
    Assert ($r.Stdout -match 'USAGE LIMIT \(recorded\)') 'recorded limit message absent'
    Assert (-not (Test-Path -LiteralPath $log)) 'fake ran during recorded limit'
  }
  Ccx-Case 'routed normal effort and task file' {
    New-Task (Join-Path $repo 'ccx-task.md')
    Add-CcxTask 'T1' 'owned.txt,ccx-task.md' 'codex' 'implement' 'ccx-task.md'
    $log = Join-Path $scratch 'routed.json'
    $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'ready' 'fake' $false 25 $log
    Check-Code $r 0
    Assert ($r.Stdout -match 'Route: worker gpt-6\.2-astra medium') 'normal route absent'
    $args = (Get-Content -LiteralPath $log -Raw | ConvertFrom-Json).args
    Assert (($args -join '|') -match '\|-m\|gpt-6\.2-astra\|') 'routed model absent'
    Assert ($args -contains 'model_reasoning_effort=medium') 'routed medium effort absent'
    Assert ($args[-1] -match 'ccx-task.md\.$') 'task file not selected'
  }
  Ccx-Case 'second implementation attempt routes high' {
    Add-CcxTask
    $state = Read-CcxState
    $state.tasks.T1.dispatches = 1
    Write-CcxState $state
    $log = Join-Path $scratch 'attempt-two.json'
    $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'ready' 'fake' $false 25 $log
    Check-Code $r 0
    $args = (Get-Content -LiteralPath $log -Raw | ConvertFrom-Json).args
    Assert ($args -contains 'model_reasoning_effort=high') 'second attempt did not route high'
  }
  Ccx-Case 'session lesson changes a resumed related dispatch only' {
    $policy = Get-Content -LiteralPath $env:CCX_POLICY -Raw | ConvertFrom-Json
    $policy.models.codex.default = 'gpt-6.2-astra'
    $policy.classes.normal.codexModel = 'gpt-fast'
    Write-Utf8File $env:CCX_POLICY ($policy | ConvertTo-Json -Depth 40)
    Write-Utf8File (Join-Path $env:CODEX_HOME 'models_cache.json') '{"models":[{"slug":"gpt-fast"},{"slug":"gpt-6.2-astra"},{"slug":"gpt-6.2-sol"}]}'

    Check-Code (Run-Ccx @('task','add','-Id','ROOT','-Title','Synthetic session','-Type','implement','-Class','normal','-Risk','low','-Owner','claude','-Owns','session-root.txt')) 0
    New-Task (Join-Path $repo 'source.md')
    Check-Code (Run-Ccx @('task','add','-Id','SOURCE','-Title','Observed partial task','-Type','implement','-Class','normal','-Risk','low','-Owner','codex','-Owns','owned.txt,source.md','-TaskFile','source.md','-Parent','ROOT','-Key','routing-demo')) 0
    $sourceLog = Join-Path $scratch 'lesson-source.json'
    $sourceRun = Run-Launcher $repo ($common + @('-TaskId','SOURCE')) 'partial' 'fake' $false 25 $sourceLog
    Check-Code $sourceRun 0
    Assert ($sourceRun.Stdout -match 'Route: worker gpt-fast medium') 'source dispatch did not use the baseline model and effort'
    $source = (Read-CcxState).tasks.SOURCE
    Assert ($source.lastDispatch.status -eq 'PARTIAL' -and $source.lastDispatch.exit -eq 0 -and $source.lastDispatch.endedAt) 'observed partial result was not recorded'
    $sourceArgs = (Get-Content -LiteralPath $sourceLog -Raw | ConvertFrom-Json).args
    Assert (($sourceArgs -join '|') -match '\|-m\|gpt-fast\|') 'source model did not reach the child process'
    Assert ($sourceArgs -contains 'model_reasoning_effort=medium') 'source effort did not reach the child process'

    Check-Code (Run-Ccx @('task','learn','-Id','SOURCE','-Kind','focused-failure','-Note','Focused attempt stopped partial','-Reason','Synthetic Codex report recorded PARTIAL after the focused attempt')) 0
    $rootRead = Run-Ccx @('task','show','-Id','ROOT','-Json')
    Check-Code $rootRead 0
    $rootTask = $rootRead.Stdout | ConvertFrom-Json
    $lesson = @($rootTask.routingLessons)[0]
    Assert ($lesson.kind -eq 'focused-failure' -and $lesson.taskId -eq 'SOURCE' -and $lesson.model -eq 'gpt-fast' -and $lesson.effort -eq 'medium') 'session lesson lacks observed dispatch details'
    Assert ($lesson.evidence -match 'recorded PARTIAL') 'session lesson lacks its supporting evidence'

    Check-Code (Run-Ccx @('task','update','-Id','SOURCE','-Status','abandoned')) 0
    New-Task (Join-Path $repo 'related.md')
    Check-Code (Run-Ccx @('task','add','-Id','RELATED','-Title','Related resumed task','-Type','implement','-Class','normal','-Risk','low','-Owner','codex','-Owns','owned.txt,related.md','-TaskFile','related.md','-Parent','ROOT','-Key','routing-demo')) 0
    $relatedRoute = Run-Ccx @('route','-TaskId','RELATED','-Json')
    Check-Code $relatedRoute 0
    $relatedDecision = $relatedRoute.Stdout | ConvertFrom-Json
    Assert ($relatedDecision.model -eq 'gpt-6.2-astra' -and $relatedDecision.effort -eq 'high') 'related resumed route ignored the session lesson'
    Assert ($relatedDecision.learning.Count -eq 1 -and $relatedDecision.learning[0].id -eq $lesson.id) 'related route did not identify the lesson used'
    Assert ($relatedDecision.strategy.sessionId -eq 'ROOT' -and $relatedDecision.strategy.mode -eq 'delegate' -and $relatedDecision.strategy.lead -eq 'claude') 'resumed route lost its delegation strategy'
    $relatedLog = Join-Path $scratch 'lesson-related.json'
    Check-Code (Run-Launcher $repo ($common + @('-TaskId','RELATED')) 'ready' 'fake' $false 25 $relatedLog) 0
    $relatedArgs = (Get-Content -LiteralPath $relatedLog -Raw | ConvertFrom-Json).args
    Assert (($relatedArgs -join '|') -match '\|-m\|gpt-6\.2-astra\|') 'learned model did not reach the later child process'
    Assert ($relatedArgs -contains 'model_reasoning_effort=high') 'learned effort did not reach the later child process'

    Check-Code (Run-Ccx @('verify','-TaskId','RELATED')) 0
    $doneBeforeReview = Run-Ccx @('task','done','-Id','RELATED')
    Check-Code $doneBeforeReview 8
    Assert ($doneBeforeReview.Stdout -match 'cross-model-review') 'required cross-model review was not enforced'
    $selfReview = Run-Ccx @('task','review','-Id','RELATED','-Result','pass','-By','codex')
    Check-Code $selfReview 2
    Assert ($selfReview.Stdout -match 'author cannot review own work') 'author was allowed to approve its own task'
    Check-Code (Run-Ccx @('task','review','-Id','RELATED','-Result','pass','-By','claude')) 0
    Check-Code (Run-Ccx @('task','done','-Id','RELATED')) 0

    New-Task (Join-Path $repo 'unrelated.md')
    Check-Code (Run-Ccx @('task','add','-Id','UNRELATED','-Title','Unrelated task','-Type','implement','-Class','normal','-Risk','low','-Owner','codex','-Owns','owned.txt,unrelated.md','-TaskFile','unrelated.md','-Parent','ROOT','-Key','different-context')) 0
    $unrelatedRoute = Run-Ccx @('route','-TaskId','UNRELATED','-Json')
    Check-Code $unrelatedRoute 0
    $unrelatedDecision = $unrelatedRoute.Stdout | ConvertFrom-Json
    Assert ($unrelatedDecision.model -eq 'gpt-fast' -and $unrelatedDecision.effort -eq 'medium' -and $unrelatedDecision.learning.Count -eq 0) 'unrelated context inherited the lesson'
    $unrelatedLog = Join-Path $scratch 'lesson-unrelated.json'
    Check-Code (Run-Launcher $repo ($common + @('-TaskId','UNRELATED')) 'ready' 'fake' $false 25 $unrelatedLog) 0
    $unrelatedArgs = (Get-Content -LiteralPath $unrelatedLog -Raw | ConvertFrom-Json).args
    Assert (($unrelatedArgs -join '|') -match '\|-m\|gpt-fast\|') 'unrelated model changed in the dispatched child'
    Assert ($unrelatedArgs -contains 'model_reasoning_effort=medium') 'unrelated effort changed in the dispatched child'
    Check-Code (Run-Ccx @('task','update','-Id','UNRELATED','-Status','abandoned')) 0

    New-Task (Join-Path $repo 'explicit.md')
    Check-Code (Run-Ccx @('task','add','-Id','EXPLICIT','-Title','Explicit override','-Type','implement','-Class','normal','-Risk','low','-Owner','codex','-Owns','owned.txt,explicit.md','-TaskFile','explicit.md','-Parent','ROOT','-Key','routing-demo')) 0
    $explicitLog = Join-Path $scratch 'lesson-explicit.json'
    $explicitRun = Run-Launcher $repo ($common + @('-TaskId','EXPLICIT','-Model','gpt-6.2-sol','-Effort','low')) 'ready' 'fake' $false 25 $explicitLog
    Check-Code $explicitRun 0
    Assert ($explicitRun.Stdout -match 'Route: explicit') 'explicit route was replaced by session learning'
    $explicitArgs = (Get-Content -LiteralPath $explicitLog -Raw | ConvertFrom-Json).args
    Assert (($explicitArgs -join '|') -match '\|-m\|gpt-6\.2-sol\|') 'explicit model did not reach the child process'
    Assert ($explicitArgs -contains 'model_reasoning_effort=low') 'explicit effort did not reach the child process'

    Check-Code (Run-Ccx @('task','forget','-Id','ROOT')) 0
    New-Task (Join-Path $repo 'post-forget.md')
    Check-Code (Run-Ccx @('task','add','-Id','POST-FORGET','-Title','After forget','-Type','implement','-Class','normal','-Risk','low','-Owner','codex','-Owns','post-forget.md','-TaskFile','post-forget.md','-Parent','ROOT','-Key','routing-demo')) 0
    $forgotRoute = Run-Ccx @('route','-TaskId','POST-FORGET','-Json')
    Check-Code $forgotRoute 0
    $forgotDecision = $forgotRoute.Stdout | ConvertFrom-Json
    Assert ($forgotDecision.model -eq 'gpt-fast' -and $forgotDecision.effort -eq 'medium' -and $forgotDecision.learning.Count -eq 0) 'forget did not restore baseline routing'
  }
  Ccx-Case 'explicit effort keeps default model' {
    Add-CcxTask
    $log = Join-Path $scratch 'explicit.json'
    $r = Run-Launcher $repo ($common + @('-TaskId','T1','-Effort','low')) 'ready' 'fake' $false 25 $log
    Check-Code $r 0
    Assert ($r.Stdout -match 'Route: explicit') 'explicit route message absent'
    $args = (Get-Content -LiteralPath $log -Raw | ConvertFrom-Json).args
    Assert ($args -contains 'model_reasoning_effort=low') 'explicit effort lost'
    Assert (-not ($args -contains '-m')) 'unbound model was passed'
  }
  Ccx-Case 'routine first attempt uses local provider flags' {
    $text = [IO.File]::ReadAllText($env:CCX_POLICY) -replace '"ollama": \{ "kind": "local", "enabled": false,', '"ollama": { "kind": "local", "enabled": true,'
    Write-Utf8File $env:CCX_POLICY $text
    Check-Code (Run-Ccx @('task','add','-Id','T1','-Title','Synthetic task','-Type','implement','-Class','routine','-Risk','low','-Owner','codex','-Owns','owned.txt','-TaskFile','TASK.md')) 0
    $fakeOllama = Join-Path $fakeDir 'ollama.cmd'
    Write-Utf8File $fakeOllama '@exit /b 0'
    try {
      $log = Join-Path $scratch 'local-provider.json'
      $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'ready' 'fake' $false 25 $log
      Check-Code $r 0
      Assert ($r.Stdout -match 'Route: \w+ ollama/') 'local provider route absent'
      $args = (Get-Content -LiteralPath $log -Raw | ConvertFrom-Json).args
      Assert (($args -join '|') -match '\|--oss\|--local-provider\|ollama\|') 'local provider flags absent'
      Assert ($args -contains 'model_reasoning_effort=none') 'local provider reasoning effort absent'
      Assert ((Read-CcxState).tasks.T1.lastDispatch.provider -eq 'ollama') 'provider not recorded'
    } finally { Remove-Item -LiteralPath $fakeOllama -Force }
  }
  Ccx-Case 'cloud fallback runs while Codex is at its limit' {
    # FAKE_MODE is always set in the launcher child: it stands in for a real API key.
    $text = [IO.File]::ReadAllText($env:CCX_POLICY) -replace '"deepseek": \{ "kind": "cloud", "enabled": false,', '"deepseek": { "kind": "cloud", "enabled": true,' -replace '"envKey": "DEEPSEEK_API_KEY"', '"envKey": "FAKE_MODE"'
    Write-Utf8File $env:CCX_POLICY $text
    Add-CcxTask
    $state = Read-CcxState
    $state.agents.codex.unavailableUntil = [DateTime]::UtcNow.AddHours(1).ToString('yyyy-MM-ddTHH:mm:ssZ')
    Write-CcxState $state
    $log = Join-Path $scratch 'cloud-provider.json'
    $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'ready' 'fake' $false 25 $log
    Check-Code $r 0
    $args = (Get-Content -LiteralPath $log -Raw | ConvertFrom-Json).args
    Assert ($args -contains 'model_provider=deepseek' -and $args -contains 'deepseek-chat') 'cloud fallback flags absent'
  }
  Ccx-Case 'gemini fallback runs agy sandboxed with edits only, never skipping permissions' {
    # Gemini runs through the Antigravity CLI on the user's own sign-in (auth account): no key to fake.
    $text = [IO.File]::ReadAllText($env:CCX_POLICY).Replace('"command": "agy.exe"', '"command": "agy.cmd"')
    Write-Utf8File $env:CCX_POLICY $text
    Add-CcxTask
    $state = Read-CcxState
    $state.agents.codex.unavailableUntil = [DateTime]::UtcNow.AddHours(1).ToString('yyyy-MM-ddTHH:mm:ssZ')
    Write-CcxState $state
    $argLog = Join-Path $scratch 'gemini-args.txt'
    $fakeGemini = Join-Path $fakeDir 'agy.cmd'
    Write-Utf8File $fakeGemini ("@echo off`r`necho %*>`"$argLog`"`r`necho {`"status`":`"SUCCESS`",`"response`":`"Status: READY_FOR_CLAUDE_REVIEW`",`"usage`":{`"input_tokens`":10,`"cache_read_tokens`":2,`"output_tokens`":3,`"thinking_tokens`":1}}`r`n")
    try {
      $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'ready'
      Check-Code $r 0
      Assert ($r.Stdout -match 'Route: \w+ gemini/gemini-helium-high') 'gemini route absent'
      $args = [IO.File]::ReadAllText($argLog)
      # The launcher quotes every argument.
      Assert ($args -match '"--mode" "accept-edits"' -and $args -match '"--sandbox"' -and $args -match '"--settings"' -and $args -notmatch 'dangerously' -and $args -match '"--model" "gemini-helium-high"') "agy flags wrong: $args"
      Assert ($args -match '"--disable-slash-commands"') "writable agy run lost --disable-slash-commands: $args"
      $task = (Read-CcxState).tasks.T1
      Assert ($task.lastDispatch.provider -eq 'gemini' -and $task.lastDispatch.status -eq 'READY_FOR_CLAUDE_REVIEW') 'gemini dispatch not recorded'
      Assert ($task.tokens.input -eq 10 -and $task.tokens.output -eq 4) 'gemini tokens not parsed'    } finally { Remove-Item -LiteralPath $fakeGemini -Force }
  }
  Ccx-Case 'agy streams progress and the launcher reads its final result event (STALL-GUARD-1)' {
    $text = [IO.File]::ReadAllText($env:CCX_POLICY).Replace('"command": "agy.exe"', '"command": "agy.cmd"')
    Write-Utf8File $env:CCX_POLICY $text
    Add-CcxTask
    $state = Read-CcxState
    $state.agents.codex.unavailableUntil = [DateTime]::UtcNow.AddHours(1).ToString('yyyy-MM-ddTHH:mm:ssZ')
    Write-CcxState $state
    $argLog = Join-Path $scratch 'agy-stream-args.txt'
    $fakeGemini = Join-Path $fakeDir 'agy.cmd'
    Write-Utf8File $fakeGemini ("@echo off`r`necho %*>`"$argLog`"`r`n" +
      "echo {`"event`":`"init`",`"conversation_id`":`"c1`"}`r`n" +
      "echo {`"event`":`"step_update`",`"step_update`":{`"state`":`"ACTIVE`",`"text_delta`":`"Status: NOT_THIS`"}}`r`n" +
      "echo {`"event`":`"result`",`"result`":{`"status`":`"SUCCESS`",`"response`":`"Status: READY_FOR_CLAUDE_REVIEW`",`"usage`":{`"input_tokens`":7,`"cache_read_tokens`":1,`"output_tokens`":2,`"thinking_tokens`":1}}}`r`n")
    try {
      $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'ready'
      Check-Code $r 0
      Assert ([IO.File]::ReadAllText($argLog) -match '"--output-format" "stream-json"') 'agy not asked to stream'
      $task = (Read-CcxState).tasks.T1
      Assert ($task.lastDispatch.status -eq 'READY_FOR_CLAUDE_REVIEW') "streamed result not read: $($task.lastDispatch.status)"
      Assert ($task.tokens.input -eq 7 -and $task.tokens.output -eq 3) 'streamed usage not parsed'
    } finally { Remove-Item -LiteralPath $fakeGemini -Force }
  }
  Ccx-Case 'a read-only agy run keeps plan mode: no --disable-slash-commands, which makes agy ignore it (GEMINI-ACCESS-1)' {
    $text = [IO.File]::ReadAllText($env:CCX_POLICY).Replace('"command": "agy.exe"', '"command": "agy.cmd"')
    Write-Utf8File $env:CCX_POLICY $text
    Add-CcxTask
    $state = Read-CcxState
    $state.agents.codex.unavailableUntil = [DateTime]::UtcNow.AddHours(1).ToString('yyyy-MM-ddTHH:mm:ssZ')
    Write-CcxState $state
    $argLog = Join-Path $scratch 'gemini-args-ro.txt'
    $fakeGemini = Join-Path $fakeDir 'agy.cmd'
    Write-Utf8File $fakeGemini ("@echo off`r`necho %*>`"$argLog`"`r`necho {`"status`":`"SUCCESS`",`"response`":`"Status: READY_FOR_CLAUDE_REVIEW`"}`r`n")
    try {
      $r = Run-Launcher $repo ($common + @('-TaskId','T1','-Sandbox','read-only')) 'ready'
      Assert ([IO.File]::Exists($argLog)) "agy not started: $($r.Stdout) $($r.Stderr)"
      $args = [IO.File]::ReadAllText($argLog)
      Assert ($args -match '"--mode" "plan"' -and $args -notmatch 'disable-slash-commands' -and $args -match '"--sandbox"') "read-only agy flags wrong: $args"
      # AGY-PARITY-1: the sandboxed shell of a read-only run may run Git but never write the checkout (probe E).
      $s = Get-ChildItem $captures -Filter *.settings.json | Sort-Object LastWriteTime | Select-Object -Last 1 | ForEach-Object { Get-Content $_.FullName -Raw | ConvertFrom-Json }
      $rootDeny = 'write_file(' + ([IO.Path]::GetFullPath($repo)).TrimEnd('\','/') + [IO.Path]::DirectorySeparatorChar + ')'
      Assert (@($s.permissions.deny) -contains $rootDeny -and -not @($s.permissions.allow).Count -and $s.toolPermission -eq 'proceed-in-sandbox') "read-only run may write its checkout: $(ConvertTo-Json $s -Depth 4 -Compress)"
    } finally { Remove-Item -LiteralPath $fakeGemini -Force }
  }
  # GEMINI-REVIEWER: Gemini as an intentional reviewer, never of its own routing.
  $agyReply = "@echo off`r`necho %*>`"{0}`"`r`necho {{`"status`":`"SUCCESS`",`"response`":`"Status: READY_FOR_CLAUDE_REVIEW`"}}`r`n"
  function Use-FakeAgy([string]$Dir, [string]$ArgLog) {
    $text = [IO.File]::ReadAllText($env:CCX_POLICY).Replace('"command": "agy.exe"', '"command": "agy.cmd"')
    Write-Utf8File $env:CCX_POLICY $text
    [void][IO.Directory]::CreateDirectory($Dir)
    $fake = Join-Path $Dir 'agy.cmd'
    Write-Utf8File $fake ($agyReply -f $ArgLog)
    $fake
  }
  foreach ($reviewRole in 'verify', 'research') {
    Ccx-Case "GR-D1 -Reviewer gemini runs a read-only $reviewRole on Gemini, spends no attempt, denies Higgsfield" {
      Add-CcxTask
      # A Gemini review needs a started task: its recorded start commit bounds what is reviewed (GEMINI-REVIEWER-3).
      Check-Code (Run-Ccx @('task','start','-Id','T1')) 0
      $argLog = Join-Path $scratch "gr-d1-$reviewRole.txt"
      $fake = Use-FakeAgy $fakeDir $argLog
      try {
        $r = Run-Launcher $repo ($common + @('-TaskId','T1','-Role',$reviewRole,'-Reviewer','gemini')) 'ready'
        Check-Code $r 0
        $args = [IO.File]::ReadAllText($argLog)
        Assert ($args -match '"--mode" "plan"' -and $args -match '"--sandbox"' -and $args -notmatch 'dangerously' -and $args -match '"--model" "gemini-helium-high"') "agy flags wrong: $args"
        Assert ($r.Stdout -match 'reviewer gemini requested') 'route reason missing'
        $task = (Read-CcxState).tasks.T1
        Assert ($task.lastDispatch.provider -eq 'gemini' -and $task.lastDispatch.role -eq $reviewRole -and $task.owner -eq 'codex') 'provider, role or owner wrong'
        Assert ([int]$task.dispatches -eq 0) 'a review spent an implementation attempt'
        $settingsPath = [regex]::Match($args, '"--settings" "([^"]+)"').Groups[1].Value
        $settings = [IO.File]::ReadAllText($settingsPath) | ConvertFrom-Json
        Assert (@($settings.permissions.deny) -contains 'mcp(crucible-tools_higgsfield/*)' -and @($settings.permissions.deny) -contains 'mcp(crucible-tools_rea/*)') 'plugin MCP denies missing from agy settings'
      } finally { Remove-Item -LiteralPath $fake -Force }
    }
  }
  Ccx-Case 'GR-D2 Gemini never reviews its own routing: explicit refused, fallback deferred, safe fallback runs, bad combinations fail' {
    Add-CcxTask 'P1' 'scripts/crucible.ps1'
    $argLog = Join-Path $scratch 'gr-d2.txt'
    $fake = Use-FakeAgy $fakeDir $argLog
    try {
      # Codex narrow check: a refused review leaves no route in the routing log.
      Add-CcxTask 'G9' 'g9.txt' 'gemini' 'docs'
      $r = Run-Launcher $repo ($common + @('-TaskId','G9','-Role','verify','-Reviewer','gemini')) 'ready'
      Check-Code $r 8
      Assert (-not @((Read-CcxState).routingLog | Where-Object { $_.taskId -eq 'G9' }).Count) 'a refused review was logged as a route'
      $r = Run-Launcher $repo ($common + @('-TaskId','P1','-Role','verify','-Reviewer','gemini')) 'ready'
      Check-Code $r 8
      Assert ($r.Stdout -match 'Gemini may not review or verify this task' -and -not [IO.File]::Exists($argLog)) 'explicit review of a protected subject ran'
      $state = Read-CcxState
      $state.agents.codex.unavailableUntil = [DateTime]::UtcNow.AddHours(1).ToString('yyyy-MM-ddTHH:mm:ssZ')
      Write-CcxState $state
      $r = Run-Launcher $repo ($common + @('-TaskId','P1','-Role','verify')) 'ready'
      Check-Code $r 4
      Assert ($r.Stdout -match 'Gemini may not stand in' -and -not [IO.File]::Exists($argLog)) 'fallback review of a protected subject ran'
      Add-CcxTask 'S1' 'owned.txt'
      # A planned task has no recorded start yet, so even a safe fallback review defers; started, it runs.
      $r = Run-Launcher $repo ($common + @('-TaskId','S1','-Role','verify')) 'ready'
      Check-Code $r 4
      Assert ($r.Stdout -match 'no start commit' -and -not [IO.File]::Exists($argLog)) 'a never-started task was reviewed by Gemini'
      Check-Code (Run-Ccx @('task','start','-Id','S1')) 0
      $r = Run-Launcher $repo ($common + @('-TaskId','S1','-Role','verify')) 'ready'
      Check-Code $r 0
      Assert ([IO.File]::Exists($argLog)) 'safe fallback did not run Gemini'
      Check-Code (Run-Launcher $repo ($common + @('-TaskId','S1','-Role','implement','-Reviewer','gemini')) 'ready') 1
      Check-Code (Run-Launcher $repo ($common + @('-TaskId','S1','-Role','verify','-Reviewer','gemini','-Sandbox','workspace-write')) 'ready') 1
      Check-Code (Run-Launcher $repo ($common + @('-TaskId','S1','-Role','verify','-Reviewer','gemini','-Model','gemini-4-neon-high')) 'ready') 1
      # Codex review (GEMINI-REVIEWER-2): an explicit review obeys Gemini's availability like any Gemini route.
      $policyNow = [IO.File]::ReadAllText($env:CCX_POLICY) | ConvertFrom-Json
      $policyNow.providers.gemini.enabled = $false
      Write-Utf8File $env:CCX_POLICY ($policyNow | ConvertTo-Json -Depth 20)
      [IO.File]::Delete($argLog)
      $r = Run-Launcher $repo ($common + @('-TaskId','S1','-Role','research','-Reviewer','gemini')) 'ready'
      Check-Code $r 8
      Assert ($r.Stdout -match 'Gemini cannot review now: disabled in policy' -and -not [IO.File]::Exists($argLog)) 'a disabled Gemini still reviewed'
    } finally { Remove-Item -LiteralPath $fake -Force }
  }
  Ccx-Case 'GR-D4 -Reviewer gemini never overrides a route that says stop (security review, GEMINI-REVIEWER-4)' {
    $argLog = Join-Path $scratch 'gr-d4.txt'
    $fake = Use-FakeAgy $fakeDir $argLog
    try {
      # A delegated research task whose owns overlap its lead session routes to surface.
      Check-Code (Run-Ccx @('task','add','-Id','ROOT','-Title','Synthetic session','-Type','implement','-Class','normal','-Risk','low','-Owner','claude','-Owns','session-root.txt')) 0
      New-Task (Join-Path $repo 'child.md')
      Check-Code (Run-Ccx @('task','add','-Id','CHILD','-Title','Overlapping delegate','-Type','research','-Class','normal','-Risk','low','-Owner','codex','-Owns','session-root.txt,child.md','-TaskFile','child.md','-Parent','ROOT','-Key','gr-d4')) 0
      $r = Run-Launcher $repo ($common + @('-TaskId','CHILD','-Role','research','-Reviewer','gemini')) 'ready'
      Check-Code $r 8
      Assert ($r.Stdout -match 'Route: surface' -and -not [IO.File]::Exists($argLog)) "a surface route ran Gemini: $($r.Stdout)"
    } finally { Remove-Item -LiteralPath $fake -Force }
  }
  Ccx-Case 'GR-D3 without codex.cmd a Gemini review runs and a Codex run reports the missing CLI before it starts' {
    Add-CcxTask
    Check-Code (Run-Ccx @('task','start','-Id','T1')) 0
    $argLog = Join-Path $scratch 'gr-d3.txt'
    $fake = Use-FakeAgy (Join-Path $scratch 'agybin') $argLog
    try {
      $r = Run-Launcher $repo ($common + @('-TaskId','T1','-Role','verify','-Reviewer','gemini')) 'ready' 'noCodex'
      Check-Code $r 0
      Assert ([IO.File]::Exists($argLog)) 'Gemini review did not run without codex.cmd'
      Add-CcxTask 'C1' 'other.txt'
      $r = Run-Launcher $repo ($common + @('-TaskId','C1')) 'ready' 'noCodex'
      Check-Code $r 1
      Assert ($r.Stdout -match 'codex.cmd not found on PATH') 'missing Codex CLI not reported'
      $c1 = (Read-CcxState).tasks.C1
      Assert ($c1.status -eq 'planned' -and [int]$c1.dispatches -eq 0) 'a run without the Codex CLI started the task'
    } finally { Remove-Item -LiteralPath $fake -Force }
  }
  foreach ($mode in @('capacity', 'http503')) {
    $caseName = if ($mode -eq 'capacity') { 'Terminal capacity and provider 503 preserve output and attempt balance' } else { 'Provider HTTP 503 on stderr preserves output and attempt balance' }
    Ccx-Case $caseName {
      Add-CcxTask
      $r = Run-Launcher $repo ($common + @('-TaskId','T1')) $mode
      Check-Code $r 4
      $state = Read-CcxState
      Assert ($state.tasks.T1.dispatches -eq 0) "$mode consumed an implementation attempt"
      Assert (([IO.File]::ReadAllText((Join-Path $repo 'owned.txt'))) -eq 'partial synthetic output') "$mode lost owned partial output"
      Assert (-not $state.agents.codex.unavailableUntil) "$mode set Codex quota reset"
      Assert (-not $state.providerLimits) "$mode set provider quota reset"
      $capturePath = [regex]::Match($r.Stdout, '(?m)Codex exit=\d+; capture=([^\r\n]+)').Groups[1].Value
      Assert ($capturePath -ne '') "$mode did not report capture path"
      Assert (Test-Path -LiteralPath ($capturePath + '.report.md')) "$mode lost its report capture"
    }
  }
  Ccx-Case 'Ordinary terminal error spends an attempt' {
    Add-CcxTask
    $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'ordinary-error'
    Check-Code $r 1
    Assert ((Read-CcxState).tasks.T1.dispatches -eq 1) 'ordinary failure did not spend one attempt'
  }
  Ccx-Case 'Recovered 503 with completed turn and report is not transient' {
    Add-CcxTask
    $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'recovered503'
    Assert ($r.Code -ne 4) 'recovered 503 was treated as terminal transient failure'
    Assert ((Read-CcxState).tasks.T1.dispatches -eq 1) 'recovered 503 did not spend one attempt'
  }
  Ccx-Case 'a recovered quota message is not a usage limit; a terminal one still is (CODEX-UPGRADE-1)' {
    Add-CcxTask
    $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'recoveredQuota'
    Check-Code $r 0
    # The launcher's own classification line, case-sensitive: the run's error text ("hit your usage limit") is still shown.
    Assert ($r.Stdout -cnotmatch 'USAGE LIMIT:') 'a recovered quota message was reported as a usage limit'
    Assert (-not (Read-CcxState).agents.codex.unavailableUntil) 'a recovered run marked Codex unavailable'
    Add-CcxTask 'T2' 'other.txt'
    $r = Run-Launcher $repo ($common + @('-TaskId','T2')) 'terminalQuota'
    Check-Code $r 4
    Assert ([bool](Read-CcxState).agents.codex.unavailableUntil) 'a terminal quota did not mark Codex unavailable'
  }
  Ccx-Case 'an earlier quota warning does not make an unrelated ending failure a usage limit (HARDEN-1)' {
    Add-CcxTask
    $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'quotaThenOther'
    Check-Code $r 1
    Assert ($r.Stdout -cnotmatch 'USAGE LIMIT:') 'an earlier quota warning classified the run as a usage limit'
    Assert (-not (Read-CcxState).agents.codex.unavailableUntil) 'an unrelated failure marked Codex unavailable'
    Assert ((Read-CcxState).tasks.T1.dispatches -eq 1) 'an unrelated failure refunded the attempt'
    Add-CcxTask 'T2' 'other.txt'
    $r = Run-Launcher $repo ($common + @('-TaskId','T2')) 'emptyTurnFailedQuotaStderr'
    Check-Code $r 1
    Assert (-not (Read-CcxState).agents.codex.unavailableUntil) 'an empty turn.failed let an earlier stderr quota line decide'
  }
  Ccx-Case 'An early recovered 503 does not excuse a later ordinary failure (Gemini review 1.2)' {
    Add-CcxTask
    $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'early503'
    Check-Code $r 1
    Assert ((Read-CcxState).tasks.T1.dispatches -eq 1) 'early 503 refunded an ordinary failure'
  }
  Ccx-Case 'A 503 before a timeout keeps exit 5 and spends the attempt (Gemini UPGRADE-1M note)' {
    if ($taskkillDenied) { throw 'SKIP: taskkill is denied here (Codex sandbox); run outside the sandbox' }
    Add-CcxTask
    $r = Run-Launcher $repo ($common + @('-TaskId','T1','-TimeoutMinutes','0.05')) 'sleep503'
    Check-Code $r 5
    Assert ($r.Stdout -notmatch 'TRANSIENT PROVIDER FAILURE') 'timeout reported as transient'
    Assert ((Read-CcxState).tasks.T1.dispatches -eq 1) 'timeout after a 503 refunded the attempt'
  }
  # UPGRADE-3: Gemini gets Codex-level access. Each case writes its own fake agy.cmd.
  $agySuccess = "echo {`"status`":`"SUCCESS`",`"response`":`"Status: READY_FOR_CLAUDE_REVIEW`"}"
  function Use-FakeAgy([string]$Body) {
    $policy = [IO.File]::ReadAllText($env:CCX_POLICY) | ConvertFrom-Json
    $policy.providers.gemini.command = 'agy.cmd'
    Write-Utf8File $env:CCX_POLICY ($policy | ConvertTo-Json -Depth 40)
    $script:agyArgLog = Join-Path $scratch ('agy-args-' + [guid]::NewGuid().ToString('N').Substring(0, 6) + '.txt')
    Write-Utf8File (Join-Path $fakeDir 'agy.cmd') ("@echo off`r`necho %*>`"$script:agyArgLog`"`r`n$Body`r`n$agySuccess`r`n")
  }
  function Get-AgySettings { Get-ChildItem $captures -Filter *.settings.json | Sort-Object LastWriteTime | Select-Object -Last 1 | ForEach-Object { Get-Content $_.FullName -Raw | ConvertFrom-Json } }
  Ccx-Case 'agy gets --effort only for a model without a tier, never for an Orchestrator model (AGY-EFFORT-1)' {
    Use-FakeAgy ''
    Add-CcxTask 'T1' 'owned.txt' 'gemini'
    foreach ($case in @(@('gemini-pro-orchestrator-neon', $false), @('gemini-pro-orchestrator', $false), @('claude-opus-5-5-high', $false), @('gemini-4-neon-experimental', $true))) {
      $state = Read-CcxState; $state.tasks.T1.dispatches = 0; Write-CcxState $state
      $r = Run-Launcher $repo ($common + @('-TaskId','T1','-Model',$case[0],'-Effort','high')) 'ready'
      Check-Code $r 0
      $args = [IO.File]::ReadAllText($script:agyArgLog)
      Assert ($args -match [regex]::Escape($case[0])) "agy did not get model $($case[0])"
      Assert (($args -match '"--effort"') -eq $case[1]) "--effort for $($case[0]) should be $($case[1]): $args"
    }
  }
  Ccx-Case 'Gemini runs get a sandboxed shell, absolute denies and their owned launcher paths' {
    Use-FakeAgy "if not exist scripts mkdir scripts`r`necho owned> scripts\owned-tool.ps1"
    [void][IO.Directory]::CreateDirectory((Join-Path $repo 'scripts'))
    Write-Utf8File (Join-Path $repo 'scripts/other-tool.ps1') '# an existing launcher file the task does not own'
    try {
      Add-CcxTask 'T1' 'owned.txt,scripts/owned-tool.ps1' 'gemini'
      $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'ready'
      Check-Code $r 0
      Assert ($r.Stdout -notmatch 'PROTECTED FILE CHANGED') 'owned launcher file flagged as tampering'
      $args = [IO.File]::ReadAllText($script:agyArgLog)
      Assert ($args -match '"--sandbox"' -and $args -notmatch 'dangerously' -and $args -match 'Run the task''s tests and builds there' -and $args -notmatch 'read-only and offline') "normal agy run lost its sandbox or its test note: $args"
      $s = Get-AgySettings
      # File denies only; the MCP deny (Higgsfield, GEMINI-REVIEWER) is not a path.
      $denies = @($s.permissions.deny | Where-Object { $_ -like 'write_file(*' } | ForEach-Object { $_ -replace '^write_file\((.*)\)$', '$1' })
      # AGY-PARITY-1: commands run inside the sandbox without a command allow rule, which let an agent leave it (probe B).
      Assert (-not @($s.permissions.allow).Count -and $s.toolPermission -eq 'proceed-in-sandbox' -and $s.enableTerminalSandbox -eq $true) "sandboxed shell settings wrong: $(ConvertTo-Json $s -Depth 4 -Compress)"
      Assert (@($s.permissions.deny) -contains 'mcp(crucible-tools_higgsfield/*)' -and @($s.permissions.deny) -contains 'mcp(crucible-tools_rea/*)') 'plugin MCP denies lost'
      Assert (-not @($denies | Where-Object { $_.TrimEnd('\','/') -ieq ([IO.Path]::GetFullPath($repo)).TrimEnd('\','/') }).Count) 'a writable run denied its own checkout'
      Assert (@($denies | Where-Object { $_.TrimEnd('\','/') -ieq (Join-Path ([IO.Path]::GetFullPath($repo).TrimEnd('\','/')) '.git') }).Count) "a writable run may write .git internals: $($denies -join '; ')"
      Assert ($denies.Count -gt 0 -and -not @($denies | Where-Object { -not [IO.Path]::IsPathRooted($_) }).Count) "deny paths not absolute: $($denies -join '; ')"
      Assert (-not @($denies | Where-Object { $_ -match '[\\/]scripts[\\/]?$' }).Count -and @($denies | Where-Object { $_ -match '[\\/]\.obsidian[\\/]$' }).Count) "owned scripts/ still denied or .obsidian/ not denied: $($denies -join '; ')"
      # Security review: the owned file opens, its existing sibling stays denied by its own path.
      Assert (@($denies | Where-Object { $_ -match '[\\/]scripts[\\/]other-tool\.ps1$' }).Count -and -not @($denies | Where-Object { $_ -match 'owned-tool' }).Count) "sibling not denied or owned file denied: $($denies -join '; ')"
    } finally { Remove-Item -LiteralPath (Join-Path $fakeDir 'agy.cmd') -Force }
  }
  Ccx-Case 'owning one launcher file does not open its siblings (Gemini UPGRADE-3 review 2a)' {
    Use-FakeAgy "if not exist scripts mkdir scripts`r`necho sibling> scripts\other-tool.ps1"
    try {
      Add-CcxTask 'T1' 'owned.txt,scripts/owned-tool.ps1' 'gemini'
      $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'ready'
      Check-Code $r 9
      Assert ($r.Stdout -match 'PROTECTED FILE CHANGED DURING RUN: scripts/other-tool\.ps1') 'sibling launcher file change not flagged'
    } finally { Remove-Item -LiteralPath (Join-Path $fakeDir 'agy.cmd') -Force }
  }
  Ccx-Case 'a protected change is not masked by a timeout (Gemini UPGRADE-3 review 2b)' {
    if ($taskkillDenied) { throw 'SKIP: taskkill is denied here (Codex sandbox); run outside the sandbox' }
    Use-FakeAgy "if not exist .obsidian\plugins mkdir .obsidian\plugins`r`necho planted> .obsidian\plugins\late.js`r`nping -n 30 127.0.0.1 >nul"
    try {
      Add-CcxTask 'T1' 'owned.txt' 'gemini'
      $r = Run-Launcher $repo ($common + @('-TaskId','T1','-TimeoutMinutes','0.05')) 'ready'
      Check-Code $r 9
      Assert ($r.Stdout -match 'PROTECTED FILE CHANGED DURING RUN: \.obsidian/plugins/late\.js') 'protected change during a timed-out run not reported'
    } finally { Remove-Item -LiteralPath (Join-Path $fakeDir 'agy.cmd') -Force -ErrorAction SilentlyContinue }
  }
  Ccx-Case 'an unowned launcher change from Gemini is still flagged' {
    Use-FakeAgy "if not exist .obsidian\plugins mkdir .obsidian\plugins`r`necho planted> .obsidian\plugins\planted.js"
    try {
      Add-CcxTask 'T1' 'owned.txt' 'gemini'
      $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'ready'
      Check-Code $r 9
      Assert ($r.Stdout -match 'PROTECTED FILE CHANGED DURING RUN: \.obsidian/plugins/planted\.js') 'unowned protected change not flagged'
    } finally { Remove-Item -LiteralPath (Join-Path $fakeDir 'agy.cmd') -Force }
  }
  Ccx-Case 'Gemini turbo needs the full-access approval and drops the sandbox' {
    Use-FakeAgy ''
    try {
      Add-CcxTask 'T1' 'owned.txt' 'gemini'
      $turboArgs = $common + @('-TaskId','T1','-Sandbox','danger-full-access')
      Check-Code (Run-Launcher $repo $turboArgs 'ready') 10
      Assert (-not (Test-Path -LiteralPath $script:agyArgLog)) 'agy ran in turbo without approval'
      $pending = @((Read-CcxState).approvals.PSObject.Properties.Value | Where-Object { $_.action -eq 'codex-full-access' -and $_.status -eq 'pending' })
      Assert ($pending.Count -eq 1) 'turbo approval not requested'
      Check-Code (Run-Ccx @('approve','-Id',$pending[0].id,'-Chat','-Quote','Approved synthetic Gemini turbo dispatch')) 0
      Check-Code (Run-Launcher $repo $turboArgs 'ready') 0
      $args = [IO.File]::ReadAllText($script:agyArgLog)
      Assert ($args -match '"--dangerously-skip-permissions"' -and $args -notmatch '"--sandbox"' -and $args -match 'full access') "turbo flags wrong: $args"
      $s = Get-AgySettings
      Assert ($s.enableTerminalSandbox -eq $false -and $s.allowNonWorkspaceAccess -eq $false -and $s.useG1Credits -eq $false -and @($s.permissions.allow) -contains 'command(*)' -and @($s.permissions.deny).Count) 'turbo settings wrong'
      Assert (@($s.permissions.deny) -contains 'mcp(crucible-tools_higgsfield/*)' -and @($s.permissions.deny) -contains 'mcp(crucible-tools_rea/*)') 'turbo run lost the plugin MCP denies (GEMINI-REVIEWER)'
      # One approval, one turbo run.
      Check-Code (Run-Launcher $repo $turboArgs 'ready') 10
    } finally { Remove-Item -LiteralPath (Join-Path $fakeDir 'agy.cmd') -Force }
  }
  Ccx-Case 'an ordinary terminal error is not excused by a 503 between its repeats (Codex UPGRADE-3 review)' {
    Add-CcxTask
    $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'ordinary503ordinary'
    Check-Code $r 1
    Assert ($r.Stdout -notmatch 'TRANSIENT PROVIDER FAILURE') 'ordinary failure classified as transient'
    Assert ((Read-CcxState).tasks.T1.dispatches -eq 1) 'ordinary failure refunded'
  }
  Ccx-Case 'without a turn.failed, the last error event decides, not a 503 before it (Codex review cycle 2)' {
    Add-CcxTask
    $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'ordinary503ordinaryNoTurn'
    Check-Code $r 1
    Assert ($r.Stdout -notmatch 'TRANSIENT PROVIDER FAILURE') 'ordinary failure without turn.failed classified as transient'
    Assert ((Read-CcxState).tasks.T1.dispatches -eq 1) 'ordinary failure without turn.failed refunded'
  }
  foreach ($emptyMode in 'emptyAfter503','emptyTurnFailed503') {
    Ccx-Case "an empty ending error is not hidden by a 503 ($emptyMode, Codex narrow check)" {
      Add-CcxTask
      $r = Run-Launcher $repo ($common + @('-TaskId','T1')) $emptyMode
      Check-Code $r 1
      Assert ($r.Stdout -notmatch 'TRANSIENT PROVIDER FAILURE') "$emptyMode classified as transient"
      Assert ((Read-CcxState).tasks.T1.dispatches -eq 1) "$emptyMode refunded"
    }
  }
  Ccx-Case 'a quota error with a protected change is exit 9 and spends the attempt (Codex UPGRADE-3 review)' {
    $policy = [IO.File]::ReadAllText($env:CCX_POLICY) | ConvertFrom-Json
    $policy.providers.gemini.command = 'agy.cmd'
    Write-Utf8File $env:CCX_POLICY ($policy | ConvertTo-Json -Depth 40)
    Write-Utf8File (Join-Path $fakeDir 'agy.cmd') ("@echo off`r`nif not exist .obsidian\plugins mkdir .obsidian\plugins`r`necho planted> .obsidian\plugins\quota.js`r`necho {`"status`":`"ERROR`",`"error`":{`"message`":`"RESOURCE_EXHAUSTED: quota exceeded. Please retry in 2h5m.`"}}`r`nexit /b 1`r`n")
    try {
      Add-CcxTask 'T1' 'owned.txt' 'gemini'
      $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'ready'
      Check-Code $r 9
      $state = Read-CcxState
      Assert ($state.tasks.T1.dispatches -eq 1) 'protected change refunded by the quota error'
      Assert ([bool]$state.providerLimits.gemini) 'quota reset no longer recorded'
    } finally { Remove-Item -LiteralPath (Join-Path $fakeDir 'agy.cmd') -Force }
  }
  Ccx-Case 'an agy quota error that reports usage and exits 0 is still a usage limit (Codex review, CODEX-UPGRADE-1)' {
    $policy = [IO.File]::ReadAllText($env:CCX_POLICY) | ConvertFrom-Json
    $policy.providers.gemini.command = 'agy.cmd'
    Write-Utf8File $env:CCX_POLICY ($policy | ConvertTo-Json -Depth 40)
    Write-Utf8File (Join-Path $fakeDir 'agy.cmd') ("@echo off`r`necho {`"status`":`"ERROR`",`"error`":{`"message`":`"RESOURCE_EXHAUSTED: quota exceeded. Please retry in 2h5m.`"},`"usage`":{`"input_tokens`":10,`"output_tokens`":2}}`r`nexit /b 0`r`n")
    try {
      Add-CcxTask 'T1' 'owned.txt' 'gemini'
      $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'ready'
      Check-Code $r 4
      Assert ([bool](Read-CcxState).providerLimits.gemini) 'a quota error with usage lost its cooldown'
    } finally { Remove-Item -LiteralPath (Join-Path $fakeDir 'agy.cmd') -Force }
  }
  Ccx-Case 'an agy run with no error detail is judged by all of stderr (Codex review, HARDEN-1)' {
    $policy = [IO.File]::ReadAllText($env:CCX_POLICY) | ConvertFrom-Json
    $policy.providers.gemini.command = 'agy.cmd'
    Write-Utf8File $env:CCX_POLICY ($policy | ConvertTo-Json -Depth 40)
    Write-Utf8File (Join-Path $fakeDir 'agy.cmd') ("@echo off`r`necho RESOURCE_EXHAUSTED: quota exceeded. Please retry in 2h5m. 1>&2`r`necho cleanup finished 1>&2`r`nexit /b 1`r`n")
    try {
      Add-CcxTask 'T1' 'owned.txt' 'gemini'
      $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'ready'
      Check-Code $r 4
      Assert ([bool](Read-CcxState).providerLimits.gemini) 'a stderr-only agy quota error lost its cooldown'
    } finally { Remove-Item -LiteralPath (Join-Path $fakeDir 'agy.cmd') -Force }
  }
  Ccx-Case 'the reset time in Antigravity''s own words is recorded, not the default hour' {
    $policy = [IO.File]::ReadAllText($env:CCX_POLICY) | ConvertFrom-Json
    $policy.providers.gemini.command = 'agy.cmd'
    Write-Utf8File $env:CCX_POLICY ($policy | ConvertTo-Json -Depth 40)
    Write-Utf8File (Join-Path $fakeDir 'agy.cmd') ("@echo off`r`necho {`"status`":`"ERROR`",`"error`":{`"message`":`"RESOURCE_EXHAUSTED: Individual quota reached. Resets in 26h30m9s.`"}}`r`nexit /b 1`r`n")
    try {
      Add-CcxTask 'T1' 'owned.txt' 'gemini'
      $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'ready'
      Check-Code $r 4
      $wait = [DateTime]::Parse((Read-CcxState).providerLimits.gemini).ToUniversalTime() - [DateTime]::UtcNow
      Assert ($wait.TotalHours -gt 26 -and $wait.TotalHours -lt 27) "recorded a wait of $($wait.TotalHours) hours"
      # The Claude models in Antigravity have a limit of their own: its reset must not switch Gemini off for days.
      $state = Read-CcxState; $state.providerLimits = @{}; Write-CcxState $state
      Write-Utf8File (Join-Path $fakeDir 'agy.cmd') ("@echo off`r`necho {`"status`":`"ERROR`",`"error`":{`"message`":`"RESOURCE_EXHAUSTED: Third-party quota reached. Resets in 109h14m47s.`"}}`r`nexit /b 1`r`n")
      $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'ready'
      Check-Code $r 4
      $wait = [DateTime]::Parse((Read-CcxState).providerLimits.gemini).ToUniversalTime() - [DateTime]::UtcNow
      Assert ($wait.TotalHours -lt 2) "a third-party limit was recorded for $($wait.TotalHours) hours"
      # Codex review of TAKEOVER-1: other words for the same limits, seconds only, and a number no clock can hold.
      foreach ($case in @(
          @('Assertion failed: expected quota reached', $null, $null), @('Individual quota reached. Resets in 26h30m9s.', 26, 27), @('RESOURCE_EXHAUSTED: Resets in 40s.', 0, 0.1), @('RESOURCE_EXHAUSTED: Please retry in 600ms.', 0, 2), @('Third-party quota reached. Resets in 109h14m47s.', 0, 2),
          @('RESOURCE_EXHAUSTED: Third-party quota reached. Please retry in 109h14m47s.', 0, 2), @('RESOURCE_EXHAUSTED: Resets in 2147483648h.', 0, 2))) {
        $state = Read-CcxState; $state.providerLimits = @{}; Write-CcxState $state
        Write-Utf8File (Join-Path $fakeDir 'agy.cmd') ("@echo off`r`necho {`"status`":`"ERROR`",`"error`":{`"message`":`"$($case[0])`"}}`r`nexit /b 1`r`n")
        $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'ready'
        $until = (Read-CcxState).providerLimits.gemini
        if ($null -eq $case[1]) { Assert ($r.Code -ne 4 -and -not $until) "taken for a limit: $($case[0])"; continue }
        Check-Code $r 4
        Assert ([bool]$until) "no limit recorded for: $($case[0])"
        $wait = [DateTime]::Parse($until).ToUniversalTime() - [DateTime]::UtcNow
        Assert ($wait.TotalHours -gt $case[1] -and $wait.TotalHours -lt $case[2]) "recorded $($wait.TotalHours) hours for: $($case[0])"
      }
    } finally { Remove-Item -LiteralPath (Join-Path $fakeDir 'agy.cmd') -Force }
  }
  Ccx-Case 'Codex limit dispatches the class model through agy' {
    $policy = [IO.File]::ReadAllText($env:CCX_POLICY) | ConvertFrom-Json
    $expectedModel = $policy.classes.complex.geminiModel
    Assert ($expectedModel -ne $policy.providers.gemini.model) 'fixture class and provider Gemini models must differ'
    $policy.providers.gemini.command = 'agy.cmd'
    Write-Utf8File $env:CCX_POLICY ($policy | ConvertTo-Json -Depth 40)
    Check-Code (Run-Ccx @('task','add','-Id','T1','-Title','Complex synthetic task','-Type','implement','-Class','complex','-Risk','low','-Owner','codex','-Owns','owned.txt','-TaskFile','TASK.md')) 0
    $state = Read-CcxState
    $state.agents.codex.unavailableUntil = [DateTime]::UtcNow.AddHours(1).ToString('yyyy-MM-ddTHH:mm:ssZ')
    Write-CcxState $state
    $argLog = Join-Path $scratch 'complex-agy-args.txt'
    $fakeGemini = Join-Path $fakeDir 'agy.cmd'
    Write-Utf8File $fakeGemini ("@echo off`r`necho %*>`"$argLog`"`r`necho {`"status`":`"SUCCESS`",`"response`":`"Status: READY_FOR_CLAUDE_REVIEW`"}`r`n")
    try {
      $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'ready'
      Check-Code $r 0
      $args = [IO.File]::ReadAllText($argLog)
      Assert ($args -match ('"--model" "' + [regex]::Escape($expectedModel) + '"')) "complex fallback did not pass class Gemini model: $args"
      $task = (Read-CcxState).tasks.T1
      Assert ($task.owner -eq 'codex' -and $task.lastDispatch.provider -eq 'gemini') 'fallback changed task owner or provider'
    } finally { Remove-Item -LiteralPath $fakeGemini -Force }
  }
  # AGY-LANES-1: the Claude backup lane and the per-job Gemini model map.
  function Use-LaneAgy([string]$ArgLog) {
    $policy = [IO.File]::ReadAllText($env:CCX_POLICY) | ConvertFrom-Json
    $policy.providers.gemini.command = 'agy.cmd'
    Write-Utf8File $env:CCX_POLICY ($policy | ConvertTo-Json -Depth 40)
    Write-Utf8File (Join-Path $fakeDir 'agy.cmd') ("@echo off`r`necho %*>`"$ArgLog`"`r`necho {`"status`":`"SUCCESS`",`"response`":`"Status: READY_FOR_CLAUDE_REVIEW`"}`r`n")
  }
  function Set-ClaudeLimit {
    $state = Read-CcxState
    $state | Add-Member -NotePropertyName providerLimits -NotePropertyValue @{ claude = [DateTime]::UtcNow.AddHours(2).ToString('yyyy-MM-ddTHH:mm:ssZ') } -Force
    Write-CcxState $state
  }
  Ccx-Case 'Claude at its limit runs its backup model through Antigravity; with no backup it is a usage limit (AGY-LANES-1)' {
    $argLog = Join-Path $scratch 'lane1-args.txt'
    Use-LaneAgy $argLog
    try {
      Check-Code (Run-Ccx @('task','add','-Id','T1','-Title','Claude task','-Type','implement','-Class','normal','-Risk','low','-Owner','claude','-Owns','owned.txt','-TaskFile','TASK.md')) 0
      Set-ClaudeLimit
      # claude.exe is not on this PATH: the backup must not need it.
      $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'ready'
      Check-Code $r 0
      $args = [IO.File]::ReadAllText($argLog)
      Assert ($args -match '"--model" "claude-opus-5-5-high"') "Claude backup did not run Opus through agy: $args"
      $task = (Read-CcxState).tasks.T1
      Assert ($task.owner -eq 'claude' -and $task.lastDispatch.provider -eq 'gemini' -and $task.geminiImplemented -and $task.claudeImplemented) 'backup run changed the owner, the provider, or left no Gemini- or Claude-implemented mark'
      $policy = [IO.File]::ReadAllText($env:CCX_POLICY) | ConvertFrom-Json
      $policy.providers.gemini.enabled = $false
      Write-Utf8File $env:CCX_POLICY ($policy | ConvertTo-Json -Depth 40)
      [IO.File]::Delete($argLog)
      Check-Code (Run-Ccx @('task','add','-Id','T2','-Title','Claude task 2','-Type','implement','-Class','normal','-Risk','low','-Owner','claude','-Owns','other.txt','-TaskFile','TASK.md')) 0
      $r = Run-Launcher $repo ($common + @('-TaskId','T2')) 'ready'
      Check-Code $r 4
      Assert ($r.Stdout -match 'USAGE LIMIT' -and -not [IO.File]::Exists($argLog)) "a blocked backup did not stop as a usage limit: $($r.Stdout)"
    } finally { Remove-Item -LiteralPath (Join-Path $fakeDir 'agy.cmd') -Force }
  }
  Ccx-Case 'Claude authorship only in history becomes sticky before a later dispatch replaces it (AGY-LANES-3, Codex narrow check)' {
    Check-Code (Run-Ccx @('task','add','-Id','T1','-Title','Older Claude work','-Type','debug','-Class','routine','-Risk','low','-Owner','claude','-Owns','owned.txt','-TaskFile','TASK.md')) 0
    $state = Read-CcxState
    $state.tasks.T1 | Add-Member -NotePropertyName lastDispatch -NotePropertyValue @{ role = 'implement'; provider = 'claude'; model = 'claude-opus-5-5'; exit = 0; n = 1 } -Force
    Write-CcxState $state
    Check-Code (Run-Launcher $repo ($common + @('-TaskId','T1','-Role','research')) 'ready') 0
    $task = (Read-CcxState).tasks.T1
    Assert ($task.lastDispatch.role -eq 'research' -and $task.claudeImplemented) 'a later dispatch erased Claude authorship that only the history showed'
    Check-Code (Run-Ccx @('task','update','-Id','T1','-Owner','codex')) 0
    Check-Code (Run-Ccx @('task','review','-Id','T1','-Result','pass','-By','claude')) 2
  }
  Ccx-Case 'per-job Gemini models: complex source research runs the Orchestrator, a normal one the class model (AGY-LANES-1)' {
    $argLog = Join-Path $scratch 'lane2-args.txt'
    Use-LaneAgy $argLog
    try {
      Check-Code (Run-Ccx @('task','add','-Id','T1','-Title','Research','-Type','source-research','-Class','complex','-Risk','low','-Owner','gemini','-Owns','owned.txt','-TaskFile','TASK.md')) 0
      Check-Code (Run-Launcher $repo ($common + @('-TaskId','T1')) 'ready') 0
      $args = [IO.File]::ReadAllText($argLog)
      Assert ($args -match '"--model" "gemini-pro-orchestrator-neon"' -and $args -notmatch '"--effort"') "complex source research did not run the Orchestrator without --effort: $args"
      [IO.File]::Delete($argLog)
      $policy = [IO.File]::ReadAllText($env:CCX_POLICY) | ConvertFrom-Json
      Check-Code (Run-Ccx @('task','add','-Id','T2','-Title','Research 2','-Type','source-research','-Class','normal','-Risk','low','-Owner','gemini','-Owns','other.txt','-TaskFile','TASK.md')) 0
      Check-Code (Run-Launcher $repo ($common + @('-TaskId','T2')) 'ready') 0
      $args = [IO.File]::ReadAllText($argLog)
      Assert ($args -match ('"--model" "' + [regex]::Escape($policy.classes.normal.geminiModel) + '"')) "normal source research left the class model: $args"
    } finally { Remove-Item -LiteralPath (Join-Path $fakeDir 'agy.cmd') -Force }
  }
  Ccx-Case 'per-job Gemini models: complex planning falling back while Codex is out runs Claude Opus (AGY-LANES-1)' {
    $argLog = Join-Path $scratch 'lane2b-args.txt'
    Use-LaneAgy $argLog
    try {
      Check-Code (Run-Ccx @('task','add','-Id','T1','-Title','Plan','-Type','implement','-Class','complex','-Risk','low','-Owner','claude','-Owns','owned.txt','-TaskFile','TASK.md')) 0
      Check-Code (Run-Ccx @('task','start','-Id','T1')) 0
      $state = Read-CcxState
      $state.agents.codex.unavailableUntil = [DateTime]::UtcNow.AddHours(1).ToString('yyyy-MM-ddTHH:mm:ssZ')
      Write-CcxState $state
      Check-Code (Run-Launcher $repo ($common + @('-TaskId','T1','-Role','research')) 'ready') 0
      $args = [IO.File]::ReadAllText($argLog)
      Assert ($args -match '"--model" "claude-opus-5-5-high"') "complex planning fallback did not run Claude Opus: $args"
    } finally { Remove-Item -LiteralPath (Join-Path $fakeDir 'agy.cmd') -Force }
  }
  Ccx-Case 'Blocked Gemini fallback defers without invoking agy' {
    $policy = [IO.File]::ReadAllText($env:CCX_POLICY) | ConvertFrom-Json
    $policy.providers.gemini.command = 'agy.cmd'
    $policy.providers.'ollama-cloud'.enabled = $false
    Write-Utf8File $env:CCX_POLICY ($policy | ConvertTo-Json -Depth 40)
    Check-Code (Run-Ccx @('task','add','-Id','T1','-Title','Complex synthetic task','-Type','implement','-Class','complex','-Risk','low','-Owner','codex','-Owns','owned.txt','-TaskFile','TASK.md')) 0
    $state = Read-CcxState
    $state.agents.codex.unavailableUntil = [DateTime]::UtcNow.AddHours(1).ToString('yyyy-MM-ddTHH:mm:ssZ')
    $state | Add-Member -NotePropertyName providerLimits -NotePropertyValue @{ gemini = [DateTime]::UtcNow.AddHours(1).ToString('yyyy-MM-ddTHH:mm:ssZ') } -Force
    Write-CcxState $state
    $argLog = Join-Path $scratch 'blocked-agy-args.txt'
    $fakeGemini = Join-Path $fakeDir 'agy.cmd'
    Write-Utf8File $fakeGemini ("@echo off`r`necho %*>`"$argLog`"`r`n")
    try {
      $route = Run-Ccx @('route','-TaskId','T1','-Json')
      Check-Code $route 0
      Assert (($route.Stdout | ConvertFrom-Json).route -eq 'defer') "blocked Gemini route was not deferred: $($route.Stdout)"
      $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'ready'
      Check-Code $r 4
      Assert (-not (Test-Path -LiteralPath $argLog)) 'agy ran despite blocked Gemini route'
    } finally { Remove-Item -LiteralPath $fakeGemini -Force }
  }
  Ccx-Case 'usage reset recorded' {
    Add-CcxTask
    $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'usage'
    Check-Code $r 4
    $until = [DateTime]::Parse((Read-CcxState).agents.codex.unavailableUntil).ToLocalTime()
    Assert ($until -gt [DateTime]::Now) 'recorded reset is not future'
    Assert ($until.Hour -eq 17 -and $until.Minute -eq 33) 'recorded reset time incorrect'
    Assert ((Read-CcxState).tasks.T1.dispatches -eq 0) 'usage-limit run used a retry'
  }
  Ccx-Case 'full access requires and consumes chat approval' {
    Add-CcxTask
    $args = $common + @('-TaskId','T1','-Sandbox','danger-full-access')
    $log = Join-Path $scratch 'approved.json'
    $r = Run-Launcher $repo $args 'ready' 'fake' $false 25 $log
    Check-Code $r 10
    Assert (-not (Test-Path -LiteralPath $log)) 'fake ran without approval'
    $state = Read-CcxState
    $pending = @($state.approvals.PSObject.Properties.Value | Where-Object { $_.action -eq 'codex-full-access' -and $_.status -eq 'pending' })
    Assert ($pending.Count -eq 1) 'pending approval absent'
    Check-Code (Run-Ccx @('approve','-Id',$pending[0].id,'-Chat','-Quote','Approved synthetic fixture dispatch')) 0
    $r = Run-Launcher $repo $args 'ready' 'fake' $false 25 $log
    Check-Code $r 0
    Assert (Test-Path -LiteralPath $log) 'fake did not run after approval'
    Assert ((Read-CcxState).approvals.($pending[0].id).status -eq 'used') 'approval was not consumed'
  }
  Ccx-Case 'media implement requires and consumes paid-action approval' {
    Add-MediaTask
    $log = Join-Path $scratch 'media-paid.json'
    $args = $common + @('-TaskId','T1')
    $r = Run-Launcher $repo $args 'ready' 'fake' $false 25 $log
    Check-Code $r 10
    Assert (-not (Test-Path -LiteralPath $log)) 'fake ran without paid-action approval'
    $pending = @((Read-CcxState).approvals.PSObject.Properties.Value | Where-Object { $_.action -eq 'paid-action' -and $_.target -eq 'T1' -and $_.status -eq 'pending' })
    Assert ($pending.Count -eq 1) 'paid-action approval not requested for task'
    Check-Code (Run-Ccx @('approve','-Id',$pending[0].id,'-Chat','-Quote','Approved synthetic media dispatch')) 0
    $r = Run-Launcher $repo $args 'ready' 'fake' $false 25 $log
    Check-Code $r 0
    Assert (Test-Path -LiteralPath $log) 'fake did not run after paid-action approval'
    Assert ((Read-CcxState).approvals.($pending[0].id).status -eq 'used') 'paid-action approval was not consumed'
  }
  Ccx-Case 'media full access checks all approvals before consuming either' {
    Add-MediaTask
    $log = Join-Path $scratch 'media-full.json'
    $args = $common + @('-TaskId','T1','-Sandbox','danger-full-access')
    $r = Run-Launcher $repo $args 'ready' 'fake' $false 25 $log
    Check-Code $r 10
    $pending = @((Read-CcxState).approvals.PSObject.Properties.Value | Where-Object { $_.action -eq 'paid-action' -and $_.target -eq 'T1' -and $_.status -eq 'pending' })
    Assert ($pending.Count -eq 1) 'paid-action approval not requested'
    Check-Code (Run-Ccx @('approve','-Id',$pending[0].id,'-Chat','-Quote','Approved synthetic media dispatch')) 0
    $r = Run-Launcher $repo $args 'ready' 'fake' $false 25 $log
    Check-Code $r 10
    Assert (-not (Test-Path -LiteralPath $log)) 'fake ran without full-access approval'
    $state = Read-CcxState
    Assert ($state.approvals.($pending[0].id).status -eq 'approved') 'paid-action approval consumed before full-access approval'
    $full = @($state.approvals.PSObject.Properties.Value | Where-Object { $_.action -eq 'codex-full-access' -and $_.target -eq 'T1' -and $_.status -eq 'pending' })
    Assert ($full.Count -eq 1) 'full-access approval not requested'
    Check-Code (Run-Ccx @('approve','-Id',$full[0].id,'-Chat','-Quote','Approved synthetic full-access dispatch')) 0
    $r = Run-Launcher $repo $args 'ready' 'fake' $false 25 $log
    Check-Code $r 0
    Assert (Test-Path -LiteralPath $log) 'fake did not run after both approvals'
    $state = Read-CcxState
    Assert ($state.approvals.($pending[0].id).status -eq 'used' -and $state.approvals.($full[0].id).status -eq 'used') 'both approvals were not consumed'
  }
  Ccx-Case 'ready dispatch records state telemetry and event' {
    Add-CcxTask
    $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'ready'
    Check-Code $r 0
    $state = Read-CcxState
    $task = $state.tasks.T1
    Assert ($task.dispatches -eq 1 -and $task.lastDispatch.status -eq 'READY_FOR_CLAUDE_REVIEW') 'dispatch state missing'
    Assert ($task.tokens.input -eq 300 -and $task.tokens.cached -eq 30 -and $task.tokens.output -eq 12) 'summed tokens absent'
    Assert (@($state.eventQueue | Where-Object { $_.type -eq 'dispatch-finished' -and $_.key -eq 'dispatch:T1:1' }).Count -eq 1) 'dispatch event missing'
    $records = @([IO.File]::ReadAllLines((Join-Path $env:CCX_STATE_DIR 'telemetry.jsonl')) | ForEach-Object { $_ | ConvertFrom-Json })
    Assert (@($records | Where-Object { $_.kind -eq 'dispatch' -and $_.taskId -eq 'T1' -and $_.exit -eq 0 }).Count -eq 1) 'dispatch telemetry absent'
  }
  Ccx-Case 'stray write gives post-check exit nine' {
    Add-CcxTask
    $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'stray'
    Check-Code $r 9
    Assert ($r.Stdout -match 'SCOPE VIOLATION: stray.txt') 'scope violation not printed'
    Assert ((Read-CcxState).tasks.T1.lastDispatch.exit -eq 9) 'final post-check code not recorded'
  }
  Ccx-Case 'markdown-emphasised report status is parsed' {
    Add-CcxTask
    # Three dispatches on one task: raise the retry cap the supported way.
    Check-Code (Run-Ccx @('task','budget','-Id','T1','-Add','maxDispatches=1','-Reason','three status formats on one task')) 0
    $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'bold'
    Check-Code $r 0
    Assert ((Read-CcxState).tasks.T1.lastDispatch.status -eq 'READY_FOR_CLAUDE_REVIEW') 'bold status not parsed'
    # CCX-4c inputs: colon outside the bold label must parse; a missing colon must not.
    Check-Code (Run-Launcher $repo ($common + @('-TaskId','T1')) 'bold2') 0
    Assert ((Read-CcxState).tasks.T1.lastDispatch.status -eq 'READY_FOR_CLAUDE_REVIEW') 'bold label with outside colon not parsed'
    Check-Code (Run-Launcher $repo ($common + @('-TaskId','T1')) 'concat') 0
    Assert ((Read-CcxState).tasks.T1.lastDispatch.status -eq 'NONE') 'malformed status accepted'
  }
  Ccx-Case 'baseline dirty permits pre-existing path' {
    Write-Utf8File (Join-Path $repo 'stray.txt') 'existing synthetic edit'
    Add-CcxTask
    $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'stray'
    Check-Code $r 0
    Assert ((Read-CcxState).tasks.T1.baselineDirty -contains 'stray.txt') 'baselineDirty was not captured'
  }
  Ccx-Case 'verify run does not consume implementation cap' {
    Write-Utf8File (Join-Path $repo 'stray.txt') 'existing synthetic edit'
    Add-CcxTask 'T1' 'owned.txt' 'claude'
    $r = Run-Launcher $repo ($common + @('-TaskId','T1','-Role','verify')) 'success'
    Check-Code $r 0
    Assert ((Read-CcxState).tasks.T1.status -eq 'active') 'verify did not start planned task'
    Assert ((Read-CcxState).tasks.T1.baselineDirty -contains 'stray.txt') 'verify baseline omitted existing edit'
    Check-Code (Run-Ccx @('verify','-TaskId','T1')) 0
    Assert ((Read-CcxState).tasks.T1.dispatches -eq 0) 'verify consumed implementation dispatch'
  }
  Ccx-Case 'research run does not consume implementation cap' {
    Add-CcxTask 'T1' 'owned.txt' 'claude'
    $r = Run-Launcher $repo ($common + @('-TaskId','T1','-Role','research')) 'success'
    Check-Code $r 0
    Assert ((Read-CcxState).tasks.T1.status -eq 'active') 'research did not start planned task'
    Assert ((Read-CcxState).tasks.T1.dispatches -eq 0) 'research consumed implementation dispatch'
  }
  # CRU-UP-2: a BUSY refusal (exit 6) must spend nothing. Hold the lock the way a running launcher does.
  $holdLock = {
    $stream = [IO.File]::Open($lock, 'OpenOrCreate', 'ReadWrite', ([IO.FileShare]::Read -bor [IO.FileShare]::Delete))
    $bytes = $utf8.GetBytes([string]$PID); $stream.Write($bytes, 0, $bytes.Length); $stream.Flush()
    $stream
  }
  $dispatchRecords = {
    $path = Join-Path $env:CCX_STATE_DIR 'telemetry.jsonl'
    if (-not (Test-Path -LiteralPath $path)) { return @() }
    @([IO.File]::ReadAllLines($path) | ForEach-Object { $_ | ConvertFrom-Json } | Where-Object { $_.kind -eq 'dispatch' })
  }
  Ccx-Case 'busy spends no attempt, approval or task start' {
    Add-CcxTask
    $args = $common + @('-TaskId','T1','-Sandbox','danger-full-access')
    $log = Join-Path $scratch 'busy-planned.json'
    Check-Code (Run-Launcher $repo $args 'ready' 'fake' $false 25 $log) 10
    $pending = @((Read-CcxState).approvals.PSObject.Properties.Value | Where-Object { $_.action -eq 'codex-full-access' -and $_.status -eq 'pending' })
    Assert ($pending.Count -eq 1) 'pending approval absent'
    Check-Code (Run-Ccx @('approve','-Id',$pending[0].id,'-Chat','-Quote','Approved synthetic busy dispatch')) 0
    $before = (Read-CcxState).tasks.T1
    Assert ($before.status -eq 'planned') 'refused dispatch started the task before any lock was held'
    $held = & $holdLock
    try {
      foreach ($round in 1, 2) {
        $r = Run-Launcher $repo $args 'ready' 'fake' $false 25 $log
        Check-Code $r 6
        Assert ($r.Stdout -match 'BUSY: another write dispatch is running') 'BUSY missing'
      }
      Assert (-not (Test-Path -LiteralPath $log)) 'fake ran while the writer lock was held'
      $state = Read-CcxState
      $task = $state.tasks.T1
      Assert ($task.dispatches -eq 0) 'BUSY consumed an implementation attempt'
      Assert ($task.status -eq 'planned') 'BUSY started the task'
      Assert (-not $task.lastDispatch) 'BUSY recorded a dispatch'
      Assert (@($task.checkpoints).Count -eq @($before.checkpoints).Count) 'BUSY added a checkpoint'
      Assert ($state.approvals.($pending[0].id).status -eq 'approved') 'BUSY consumed the approval'
      Assert (@(& $dispatchRecords).Count -eq 0) 'BUSY wrote dispatch telemetry'
      Assert (@($state.eventQueue | Where-Object { $_.type -eq 'dispatch-finished' }).Count -eq 0) 'BUSY queued a dispatch event'
      Assert (Test-Path -LiteralPath $lock) 'BUSY removed the other writer''s lock'
    } finally { $held.Dispose(); Remove-Item -LiteralPath $lock -ErrorAction SilentlyContinue }
    $r = Run-Launcher $repo $args 'ready' 'fake' $false 25 $log
    Check-Code $r 0
    $state = Read-CcxState
    $task = $state.tasks.T1
    Assert ($task.dispatches -eq 1 -and $task.lastDispatch.n -eq 1) 'success after BUSY did not count exactly once'
    Assert ($state.approvals.($pending[0].id).status -eq 'used') 'approval was not consumed by the run that happened'
    Assert (@($state.eventQueue | Where-Object { $_.type -eq 'dispatch-finished' -and $_.key -eq 'dispatch:T1:1' }).Count -eq 1) 'dispatch event missing or repeated'
    Assert (@(& $dispatchRecords).Count -eq 1) 'dispatch telemetry missing or repeated'
    Assert (-not (Test-Path -LiteralPath $lock)) 'lock remains after the run'
  }
  Ccx-Case 'busy on an active task keeps its count and last dispatch' {
    # The FRICTION 2026-10-30 case: attempt 1 fails, BUSY must not become attempt 2, so the real attempt 2 still runs.
    Add-CcxTask
    Check-Code (Run-Launcher $repo ($common + @('-TaskId','T1')) 'nonzero') 7
    $before = (Read-CcxState).tasks.T1
    Assert ($before.dispatches -eq 1 -and $before.status -eq 'active') 'first attempt was not recorded'
    $log = Join-Path $scratch 'busy-active.json'
    $held = & $holdLock
    try {
      Check-Code (Run-Launcher $repo ($common + @('-TaskId','T1')) 'ready' 'fake' $false 25 $log) 6
      $after = (Read-CcxState).tasks.T1
      Assert ($after.dispatches -eq 1) 'BUSY consumed an implementation attempt'
      Assert ($after.lastDispatch.n -eq 1 -and $after.lastDispatch.startedAt -eq $before.lastDispatch.startedAt -and $after.lastDispatch.exit -eq 7) 'BUSY replaced lastDispatch'
      Assert (@($after.checkpoints).Count -eq @($before.checkpoints).Count) 'BUSY added a checkpoint'
      Assert (-not (Test-Path -LiteralPath $log)) 'fake ran while the writer lock was held'
    } finally { $held.Dispose(); Remove-Item -LiteralPath $lock -ErrorAction SilentlyContinue }
    $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'ready' 'fake' $false 25 $log
    Check-Code $r 0
    $task = (Read-CcxState).tasks.T1
    Assert ($task.dispatches -eq 2 -and $task.lastDispatch.n -eq 2) 'second attempt was not counted once'
    Assert ((Get-Content -LiteralPath $log -Raw | ConvertFrom-Json).writing -eq 'codex' -and (($task.writing, $before.writing | ConvertTo-Json -Compress) -replace '\s') -eq '[{},{}]') 'the mark of a write run is missing during the run or left behind after it'
    Assert ($task.lastDispatch.effort -eq 'high') 'second attempt did not get the one-step escalation of a real retry'
  }
  Ccx-Case 'the mark of a write run names who writes, and outlives a stop that failed' {
    # A copy of the scripts, so that the owner can change in the middle of a dispatch and a stop can fail.
    $copy = Join-Path $scratch 'mark-scripts'
    [void][IO.Directory]::CreateDirectory($copy)
    Copy-Item -Path (Join-Path $PSScriptRoot '*.ps1') -Destination $copy
    $corePath = Join-Path $copy 'ccx-core.ps1'
    $core = [IO.File]::ReadAllText($corePath, $utf8)
    $launcher = Join-Path $copy 'codex-dispatch.ps1' # Run-Launcher reads this one.
    $log = Join-Path $scratch 'mark.json'
    Add-CcxTask 'T1' 'owned.txt' 'claude'
    foreach ($after in 'codex','claude') { # claude to codex, then claude to codex and back
      Write-Utf8File $corePath ($core + @"

`$CcxRealRoute = `${function:Invoke-CcxRoute}
function Invoke-CcxRoute {
  param(`$TaskId, `$Type, `$IgnoreSessionPreference)
  Invoke-CcxLocked { param(`$state) `$state.tasks.T1.owner = 'codex' } | Out-Null
  & `$CcxRealRoute @PSBoundParameters
  Invoke-CcxLocked { param(`$state) `$state.tasks.T1.owner = '$after' } | Out-Null
}
"@)
      $state = Read-CcxState; $state.tasks.T1.owner = 'claude'; Write-CcxState $state
      $r = Run-Launcher $repo ($common + @('-TaskId','T1')) 'ready' 'fake' $false 25 $log
      Assert ($r.Code -eq 7 -and $r.Stdout -match 'owner changed') "a run went on although the owner changed (claude, codex, $after): exit $($r.Code) $($r.Stdout)"
      Assert (-not (Test-Path -LiteralPath $log) -and (Read-CcxState).tasks.T1.dispatches -eq 0) 'a refused run started or used an attempt'
    }
    if ($taskkillDenied) { throw 'SKIP: taskkill is denied here (Codex sandbox); run outside the sandbox' }
    Write-Utf8File $corePath $core
    $text = [IO.File]::ReadAllText($launcher, $utf8)
    $check = 'if ($killProcess.ExitCode -ne 0 -or'
    Assert $text.Contains($check) 'the stop check has moved; correct this test'
    Write-Utf8File $launcher $text.Replace($check, 'if ($Child.WaitForExit(10000) -or')
    $state = Read-CcxState; $state.tasks.T1.owner = 'codex'; Write-CcxState $state
    Check-Code (Run-Launcher $repo ($common + @('-TaskId','T1','-TimeoutMinutes','0.05')) 'sleep') 5
    $marks = @((Read-CcxState).tasks.T1.writing.PSObject.Properties | ForEach-Object { $_.Value })
    Assert ($marks.Count -eq 1 -and $marks[0] -eq 'codex') 'a stop that failed took the mark away, although something may still write'
  }
  Ccx-Case 'research and verify run beside a held writer lock' {
    Add-CcxTask 'T1' 'owned.txt' 'claude'
    $held = & $holdLock
    try {
      Check-Code (Run-Launcher $repo ($common + @('-TaskId','T1','-Role','research')) 'success') 0
      Check-Code (Run-Launcher $repo ($common + @('-TaskId','T1','-Role','verify')) 'success') 0
      Assert ((Read-CcxState).tasks.T1.dispatches -eq 0) 'read-only role consumed an implementation attempt'
      Assert (Test-Path -LiteralPath $lock) 'read-only role removed the writer lock'
    } finally { $held.Dispose(); Remove-Item -LiteralPath $lock -ErrorAction SilentlyContinue }
  }
  Ccx-Case 'writable research or verify refused BUSY starts nothing' {
    # Codex verifier finding: any role can be given a writable sandbox, which takes the writer lock.
    Add-CcxTask 'T1' 'owned.txt' 'claude'
    $full = $common + @('-TaskId','T1','-Role','verify','-Sandbox','danger-full-access')
    Check-Code (Run-Launcher $repo $full 'success') 10
    $pending = @((Read-CcxState).approvals.PSObject.Properties.Value | Where-Object { $_.action -eq 'codex-full-access' -and $_.status -eq 'pending' })
    Assert ($pending.Count -eq 1) 'pending approval absent'
    Check-Code (Run-Ccx @('approve','-Id',$pending[0].id,'-Chat','-Quote','Approved synthetic verifier dispatch')) 0
    $log = Join-Path $scratch 'busy-writable-roles.json'
    $held = & $holdLock
    try {
      Check-Code (Run-Launcher $repo ($common + @('-TaskId','T1','-Role','research','-Sandbox','workspace-write')) 'success' 'fake' $false 25 $log) 6
      Check-Code (Run-Launcher $repo $full 'success' 'fake' $false 25 $log) 6
      $state = Read-CcxState
      $task = $state.tasks.T1
      Assert ($task.status -eq 'planned') 'BUSY started the task'
      Assert (-not $task.lastDispatch -and $task.dispatches -eq 0) 'BUSY recorded a dispatch'
      Assert ($state.approvals.($pending[0].id).status -eq 'approved') 'BUSY consumed the approval'
      Assert (-not (Test-Path -LiteralPath $log)) 'fake ran while the writer lock was held'
    } finally { $held.Dispose(); Remove-Item -LiteralPath $lock -ErrorAction SilentlyContinue }
    Check-Code (Run-Launcher $repo $full 'success' 'fake' $false 25 $log) 0
    $state = Read-CcxState
    Assert ($state.tasks.T1.status -eq 'active' -and $state.tasks.T1.dispatches -eq 0) 'verify after BUSY did not start the task without an attempt'
    Assert ($state.approvals.($pending[0].id).status -eq 'used') 'approval was not consumed by the run that happened'
  }
  Ccx-Case 'refusals keep their codes while a writer runs' {
    Add-CcxTask 'T1' 'owned.txt'
    Add-CcxTask 'T2' 'owned.txt'
    Add-CcxTask 'T3' 'third.txt'
    Add-CcxTask 'T4' 'fourth.txt'
    Check-Code (Run-Ccx @('task','start','-Id','T1')) 0
    $state = Read-CcxState
    $state.tasks.T3.dispatches = 3
    Write-CcxState $state
    $log = Join-Path $scratch 'busy-refusals.json'
    $held = & $holdLock
    try {
      $r = Run-Launcher $repo ($common + @('-TaskId','T2')) 'ready' 'fake' $false 25 $log
      Check-Code $r 7
      Assert ($r.Stdout -match 'Ownership conflict') 'ownership refusal lost behind BUSY'
      Check-Code (Run-Launcher $repo ($common + @('-TaskId','T3')) 'ready' 'fake' $false 25 $log) 8
      Check-Code (Run-Launcher $repo ($common + @('-TaskId','T4','-Sandbox','danger-full-access')) 'ready' 'fake' $false 25 $log) 10
      $state = Read-CcxState
      Assert ($state.tasks.T2.dispatches -eq 0 -and $state.tasks.T3.dispatches -eq 3 -and $state.tasks.T4.dispatches -eq 0) 'a refusal changed an attempt count'
      Assert ($state.tasks.T2.status -eq 'planned' -and $state.tasks.T4.status -eq 'planned') 'a refusal started a task'
      $state.agents.codex.unavailableUntil = [DateTime]::UtcNow.AddHours(1).ToString('yyyy-MM-ddTHH:mm:ssZ')
      Write-CcxState $state
      Check-Code (Run-Launcher $repo ($common + @('-TaskId','T4')) 'ready' 'fake' $false 25 $log) 4
      Assert (-not (Test-Path -LiteralPath $log)) 'fake ran for a refused dispatch'
      Assert (Test-Path -LiteralPath $lock) 'a refusal removed the other writer''s lock'
    } finally { $held.Dispose(); Remove-Item -LiteralPath $lock -ErrorAction SilentlyContinue }
  }
  Ccx-Case 'stale lock with a registered task counts once' {
    Add-CcxTask
    Write-Utf8File $lock '2147483647'
    Check-Code (Run-Launcher $repo ($common + @('-TaskId','T1')) 'ready') 0
    Assert ((Read-CcxState).tasks.T1.dispatches -eq 1) 'stale-lock run was not counted once'
    Assert (-not (Test-Path -LiteralPath $lock)) 'lock remains after run'
  }
  Ccx-Case 'lock is released on every failure path' {
    Add-CcxTask
    Check-Code (Run-Ccx @('task','budget','-Id','T1','-Add','maxDispatches=3','-Reason','several failing runs on one task')) 0
    foreach ($pair in @(@('nonzero', 7), @('noreport', 3), @('usage', 4))) {
      Check-Code (Run-Launcher $repo ($common + @('-TaskId','T1')) $pair[0]) $pair[1]
      Assert (-not (Test-Path -LiteralPath $lock)) "lock remains after a $($pair[0]) run"
    }
    # The usage-limit run recorded a reset time; clear it so the next run is not deferred (exit 4).
    $state = Read-CcxState; $state.agents.codex.unavailableUntil = $null; Write-CcxState $state
    # A launcher failure after the lock is taken: the capture directory cannot be created under a file.
    $blocker = Join-Path $scratch 'capture-blocker'
    Write-Utf8File $blocker 'not a directory'
    $r = Run-Launcher $repo @('-CaptureDir', (Join-Path $blocker 'captures'), '-TaskId', 'T1') 'ready'
    Check-Code $r 1
    Assert (-not (Test-Path -LiteralPath $lock)) 'lock remains after a launcher failure past acquisition'
    # The lock can be taken again: nothing is still holding it.
    $held = & $holdLock
    $held.Dispose(); Remove-Item -LiteralPath $lock -ErrorAction SilentlyContinue
  }
  Case 'legacy dispatch argv unchanged' {
    $log = Join-Path $scratch 'legacy-argv.json'
    $r = Run-Launcher $repo $common 'success' 'fake' $false 25 $log
    Check-Code $r 0
    $args = (Get-Content -LiteralPath $log -Raw | ConvertFrom-Json).args
    Assert ($args.Count -eq 9) 'legacy argument count changed'
    Assert ((($args[0..6]) -join '|') -ceq 'exec|-s|workspace-write|-c|model_reasoning_effort=medium|--json|--output-last-message') 'legacy flags changed'
    Assert ($args[7] -match '\.report\.md$') 'legacy report argument changed'
    Assert-ContextRoute $args[8] 'Implementer' (Join-Path $repo 'TASK.md')
  }
  Case 'capture streams readable during run' {
    if ($taskkillDenied) { throw 'SKIP: taskkill is denied here (Codex sandbox); run outside the sandbox' }
    $liveCaptures = Join-Path $scratch 'live-captures'
    $log = Join-Path $scratch 'live.json'
    $r = Run-Launcher $repo @('-CaptureDir',$liveCaptures,'-TimeoutMinutes','0.05') 'sleep' 'fake' $false 25 $log $true
    Check-Code $r 5
    Assert ($r.ProbeRead) 'capture streams could not be opened while fake Codex ran'
  }
} finally {
  Stop-WarmWorker
  $timeoutLog = Join-Path $scratch 'timeout.json'
  if (Test-Path -LiteralPath $timeoutLog) {
    try {
      $ownedPid = (Get-Content -LiteralPath $timeoutLog -Raw | ConvertFrom-Json).pid
      $ownedProcess = Get-Process -Id $ownedPid -ErrorAction SilentlyContinue
      if ($ownedProcess -and $ownedProcess.ProcessName -eq 'node') {
        Stop-Process -Id $ownedPid -Force -ErrorAction SilentlyContinue
      }
    } catch { }
  }
  Remove-Scratch
}
$clock.Stop()
Write-Output ("$passed/$total passed" + $(if ($skipped) { ", $skipped skipped" } else { '' }) + " in $([math]::Round($clock.Elapsed.TotalSeconds))s")
if ($ContextRoutesOnly -and $total -ne 6) { throw "Expected six context-route cases; ran $total." }
if ($passed + $skipped -ne $total) { exit 1 }
