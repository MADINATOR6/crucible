<#
CCX-1 synthetic regression suite. Run with Windows PowerShell 5.1.
Every fixture, state store and catalog stays inside this run's private temp root.
#>
$ErrorActionPreference = 'Stop'
$cli = Join-Path $PSScriptRoot 'ccx.ps1'
$core = Join-Path $PSScriptRoot 'ccx-core.ps1'
$sourcePolicy = Join-Path (Split-Path $PSScriptRoot -Parent) 'ccx/policy.json'
$utf8 = New-Object Text.UTF8Encoding $false
$powershell = Join-Path $PSHOME 'powershell.exe'
$git = (Get-Command git.exe -ErrorAction Stop).Source
Add-Type -AssemblyName System.Web.Extensions
$json = New-Object Web.Script.Serialization.JavaScriptSerializer
$json.MaxJsonLength = [int]::MaxValue
# Codex's sandbox can deny TEMP (FRICTION.md 2026-11-12): fall back to the gitignored .test-scratch here.
$scratchParent = $env:TEMP
try { $probe = Join-Path $env:TEMP ('ccx-probe-' + [guid]::NewGuid().ToString('N')); [void][IO.Directory]::CreateDirectory($probe); [IO.Directory]::Delete($probe) }
catch { $scratchParent = Join-Path (Split-Path $PSScriptRoot -Parent) '.test-scratch' }
$scratch = Join-Path $scratchParent ('ccx-t1-' + [guid]::NewGuid().ToString('N'))
$originalLocation = Get-Location
$oldEnv = @{}
foreach ($name in @('CCX_STATE_DIR', 'CCX_POLICY', 'CODEX_HOME')) {
  $oldEnv[$name] = [Environment]::GetEnvironmentVariable($name, 'Process')
}
$passed = 0
$total = 0
$failures = New-Object 'Collections.Generic.List[string]'
$children = New-Object 'Collections.Generic.List[object]'
$clock = [Diagnostics.Stopwatch]::StartNew()
$createdScratch = $false

function Write-Utf8File([string]$Path, [string]$Value) {
  [IO.File]::WriteAllText($Path, $Value, $utf8)
}
function Read-Json([string]$Path) { return $json.DeserializeObject([IO.File]::ReadAllText($Path)) }
function Write-Json([string]$Path, $Value) { Write-Utf8File $Path ($json.Serialize($Value)) }
function Assert([bool]$Condition, [string]$Reason) { if (-not $Condition) { throw $Reason } }
function Quote-Ps([string]$Value) { return "'" + $Value.Replace("'", "''") + "'" }
function Check-Code($Result, [int]$Expected) {
  Assert ($Result.Code -eq $Expected) "exit $($Result.Code), expected $Expected; stdout=$($Result.Stdout); stderr=$($Result.Stderr)"
}
function Start-Child([string]$Command, [string[]]$FileArguments) {
  $info = New-Object Diagnostics.ProcessStartInfo
  $info.FileName = $powershell
  if ($FileArguments) {
    $quoted = (@($cli) + $FileArguments | ForEach-Object { '"' + $_.Replace('"', '\"') + '"' }) -join ' '
    $info.Arguments = '-NoProfile -ExecutionPolicy Bypass -File ' + $quoted
  } else {
    # Process WorkingDirectory alone does not set PS location for paths containing brackets.
    $Command = "Set-Location -LiteralPath $(Quote-Ps $script:repo); " + $Command
    $info.Arguments = '-NoProfile -ExecutionPolicy Bypass -EncodedCommand ' + [Convert]::ToBase64String([Text.Encoding]::Unicode.GetBytes($Command))
  }
  $info.WorkingDirectory = $script:repo
  $info.UseShellExecute = $false
  $info.CreateNoWindow = $true
  $info.RedirectStandardInput = $true
  $info.RedirectStandardOutput = $true
  $info.RedirectStandardError = $true
  foreach ($name in @('CCX_STATE_DIR', 'CCX_POLICY', 'CODEX_HOME')) {
    $info.EnvironmentVariables[$name] = [Environment]::GetEnvironmentVariable($name, 'Process')
  }
  $process = New-Object Diagnostics.Process
  $process.StartInfo = $info
  [void]$process.Start()
  $process.StandardInput.Close()
  $out = $process.StandardOutput.ReadToEndAsync()
  $err = $process.StandardError.ReadToEndAsync()
  $child = @{ Process = $process; Out = $out; Err = $err }
  $children.Add($child)
  return $child
}
function Finish-Child($Child, [int]$TimeoutSeconds = 30) {
  $p = $Child.Process
  if (-not $p.WaitForExit($TimeoutSeconds * 1000)) { throw "child exceeded ${TimeoutSeconds}s" }
  Assert ($Child.Out.Wait(5000) -and $Child.Err.Wait(5000)) 'child capture pipes did not close'
  return @{ Code = $p.ExitCode; Stdout = $Child.Out.Result; Stderr = $Child.Err.Result }
}
function Start-Cli([string[]]$Arguments) {
  # Invoke the CLI exactly as a script, preserving comma-separated values and odd paths.
  $parts = foreach ($arg in $Arguments) {
    if ($arg -cmatch '^-[A-Za-z]+$') { $arg } else { Quote-Ps $arg }
  }
  return Start-Child ("& $(Quote-Ps $cli) " + ($parts -join ' ') + '; exit $LASTEXITCODE')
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
  $info.UseShellExecute = $false
  $info.CreateNoWindow = $true
  $info.RedirectStandardInput = $true
  $info.RedirectStandardOutput = $true
  $info.RedirectStandardError = $true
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
  $script:cliWorker = @{ Process = $p }
  return $script:cliWorker
}
function Run-Cli([string[]]$Arguments, [int]$TimeoutSeconds = 30) {
  $parts = foreach ($arg in $Arguments) {
    if ($arg -cmatch '^-[A-Za-z]+$') { $arg } else { Quote-Ps $arg }
  }
  $cmd = "& $(Quote-Ps $cli) " + ($parts -join ' ')
  $envMap = @{}
  foreach ($name in @('CCX_STATE_DIR', 'CCX_POLICY', 'CODEX_HOME', 'PATH', 'CCX_TEST_CLOUD_KEY')) {
    $envMap[$name] = [Environment]::GetEnvironmentVariable($name, 'Process')
  }
  $w = Start-CliWorker
  $reqJson = @{ cwd = [string]$script:repo; cmd = [string]$cmd; env = $envMap } | ConvertTo-Json -Compress -Depth 4
  $payload = [Convert]::ToBase64String($utf8.GetBytes($reqJson))
  $w.Process.StandardInput.WriteLine($payload)
  $w.Process.StandardInput.Flush()
  $readTask = $w.Process.StandardOutput.ReadLineAsync()
  if (-not $readTask.Wait($TimeoutSeconds * 1000)) {
    Stop-CliWorker
    throw "CLI worker exceeded ${TimeoutSeconds}s"
  }
  $raw = $readTask.Result
  if (-not $raw) {
    $errText = ''
    try { $errText = $w.Process.StandardError.ReadToEnd() } catch { }
    Stop-CliWorker
    throw "CLI worker exited unexpectedly: $errText"
  }
  $res = $json.DeserializeObject($utf8.GetString([Convert]::FromBase64String($raw)))
  return @{ Code = [int]$res.code; Stdout = [string]$res.stdout; Stderr = [string]$res.stderr }
}
function Cli-Json([string[]]$Arguments) {
  $r = Run-Cli ($Arguments + @('-Json'))
  Check-Code $r 0
  try { return $json.DeserializeObject($r.Stdout) } catch { throw "CLI did not print one JSON document: $($r.Stdout)" }
}
function Run-Git([string[]]$Arguments) {
  $info = New-Object Diagnostics.ProcessStartInfo
  $info.FileName = $git
  $info.Arguments = ($Arguments | ForEach-Object { '"' + $_.Replace('"', '\"') + '"' }) -join ' '
  $info.WorkingDirectory = $script:repo
  $info.UseShellExecute = $false
  $info.CreateNoWindow = $true
  $info.RedirectStandardOutput = $true
  $info.RedirectStandardError = $true
  foreach ($key in @('GIT_DIR', 'GIT_WORK_TREE', 'GIT_COMMON_DIR', 'GIT_INDEX_FILE', 'GIT_OBJECT_DIRECTORY', 'GIT_ALTERNATE_OBJECT_DIRECTORIES', 'GIT_NAMESPACE')) {
    [void]$info.EnvironmentVariables.Remove($key)
  }
  $p = New-Object Diagnostics.Process
  $p.StartInfo = $info
  try {
    [void]$p.Start()
    $out = $p.StandardOutput.ReadToEndAsync()
    $err = $p.StandardError.ReadToEndAsync()
    Assert ($p.WaitForExit(15000)) 'git fixture command timed out'
    $null = $out.Result
    Assert ($p.ExitCode -eq 0) ("git fixture command failed: " + $err.Result)
  } finally { if (-not $p.HasExited) { $p.Kill() }; $p.Dispose() }
}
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
function New-Fixture([switch]$PlainPath) {
  $fixture = Join-Path $scratch ('case-' + $script:total)
  $script:repo = Join-Path $fixture "repo & (test) [1]'s"
  if ($PlainPath) { $script:repo = Join-Path $fixture 'repo-file' }
  $env:CCX_STATE_DIR = Join-Path $fixture 'state'
  $env:CCX_POLICY = Join-Path $fixture 'policy.json'
  $env:CODEX_HOME = Join-Path $fixture 'catalog'
  [void][IO.Directory]::CreateDirectory($env:CODEX_HOME)
  $script:policy = Read-Json $sourcePolicy
  # Synthetic providers: a real Ollama install or API key on this machine never changes a route.
  $script:policy.providers = @{
    fakelocal = @{ kind='local'; enabled=$true; command='ccx-fake-local'; codexFlags=@('--oss','--local-provider','ollama'); model='fake-local'; use=@('routine') }
    fakecloud = @{ kind='cloud'; enabled=$true; envKey='CCX_TEST_CLOUD_KEY'; codexFlags=@('-c','model_provider=fakecloud'); model='fake-cloud'; use=@('fallback') }
  }
  # These cases test Codex's routing mechanics through implement/refactor/docs; since GEMINI-PRIMARY those types
  # default to Gemini, which this fixture has no provider for. Keep them on Codex here; the real Gemini default
  # is checked against the repo policy in its own case ('Gemini-led types add a non-owner review ...').
  foreach ($type in 'implement','refactor','docs') { $script:policy.taskTypes[$type].agent = 'codex' }
  Write-Json $env:CCX_POLICY $script:policy
  Write-Json (Join-Path $env:CODEX_HOME $script:policy.models.codex.catalogFile) @{ models = @(@{ slug = $script:policy.models.codex.default }) }
  if (-not $script:templateRepo) {
    $tpl = Join-Path $scratch 'template-repo'
    [void][IO.Directory]::CreateDirectory($tpl)
    $savedRepo = $script:repo
    $script:repo = $tpl
    Run-Git @('init', '-q')
    Run-Git @('config', 'user.name', 'CCX synthetic test')
    Run-Git @('config', 'user.email', 'ccx@example.test')
    [void][IO.Directory]::CreateDirectory((Join-Path $tpl 'src'))
    Write-Utf8File (Join-Path $tpl 'src/one.txt') 'fixture'
    Write-Utf8File (Join-Path $tpl '.gitignore') "ignored/`n"
    Run-Git @('add', 'src/one.txt', '.gitignore')
    Run-Git @('-c', 'core.hooksPath=NUL', 'commit', '-qm', 'synthetic fixture')
    $script:repo = $savedRepo
    $script:templateRepo = $tpl
  }
  Copy-Tree $script:templateRepo $script:repo
  Set-Location -LiteralPath $script:repo
}
function Case([string]$Name, [scriptblock]$Body, [switch]$PlainPath) {
  $script:total++
  try {
    New-Fixture -PlainPath:$PlainPath
    & $Body
    $script:passed++
    Write-Output "PASS $Name"
  } catch {
    $message = ($_.Exception.Message -replace '\s+', ' ').Trim()
    $script:failures.Add("FAIL ${Name}: $message")
    Write-Output "FAIL ${Name}: $message"
  }
}
function Add-Task([string]$Id = 'T1', [string]$Owns = 'src/', [string]$Class = 'normal', [string]$Risk = 'low') {
  Check-Code (Run-Cli @('task', 'add', '-Id', $Id, '-Title', 'Synthetic task', '-Type', 'implement', '-Class', $Class, '-Risk', $Risk, '-Owner', 'codex', '-Owns', $Owns)) 0
}
function Get-TestTask([string]$Id = 'T1') { return (Get-CcxState).tasks[$Id] }
function Set-Verification([string]$Id = 'T1', [string]$Fingerprint = '', [bool]$Full = $true) {
  $task = Get-TestTask $Id
  if (-not $Fingerprint) { $Fingerprint = Get-CcxFingerprint -Task $task -Root $script:repo }
  $value = @{ status = 'PASS'; at = [DateTime]::UtcNow.ToString('yyyy-MM-ddTHH:mm:ssZ'); fingerprint = $Fingerprint; full = $Full; stages = @(@{name='parse';result='PASS'}) }
  Invoke-CcxLocked { param($state) $state.tasks[$Id].verification = $value } | Out-Null
}
function Pending-Id([string]$Action, [string]$Target = '') {
  $r = Run-Cli @('gate', '-Action', $Action, '-Target', $Target)
  Check-Code $r 10
  Assert ($r.Stdout -match 'A-\d{4}') 'approval identifier missing'
  return $Matches[0]
}
function Remove-Scratch {
  if (-not $createdScratch) { return }
  $actual = [IO.Path]::GetFullPath($scratch).TrimEnd('\')
  $parent = [IO.Path]::GetFullPath($scratchParent).TrimEnd('\')
  Assert ((Split-Path $actual -Parent) -ieq $parent) 'scratch escaped its parent (TEMP or .test-scratch)'
  Assert ((Split-Path $actual -Leaf) -cmatch '^ccx-t1-[0-9a-f]{32}$') 'scratch name is not owned by this run'
  if (Test-Path -LiteralPath $actual) { Remove-Item -LiteralPath $actual -Recurse -Force }
}

try {
  Assert (-not (Test-Path -LiteralPath $scratch)) 'random scratch directory already exists'
  [void][IO.Directory]::CreateDirectory($scratch)
  $createdScratch = $true
  # Dot-source only after isolating every location used by the library.
  $env:CCX_STATE_DIR = Join-Path $scratch 'bootstrap-state'
  $env:CCX_POLICY = Join-Path $scratch 'bootstrap-policy.json'
  $env:CODEX_HOME = Join-Path $scratch 'bootstrap-catalog'
  Write-Utf8File $env:CCX_POLICY ([IO.File]::ReadAllText($sourcePolicy))
  . $core

  Case 'help, unknown command, JSON, task schema and comma-separated fields' {
    $help = Run-Cli @('help')
    Check-Code $help 0
    Assert ($help.Stdout.Contains('verify, status, health') -and $help.Stdout.Trim().EndsWith('merge-check.')) 'help omits workflow commands'
    Check-Code (Run-Cli @('not-a-command')) 2
    Add-Task 'T1' 'src/one.txt,src/two.txt'
    $task = Get-TestTask
    Assert (@($task.owns).Count -eq 2) 'Owns was not split on comma'
    foreach ($name in @('id','title','type','class','risk','owner','parent','dependsOn','owns','taskFile','status','worktree','branch','baselineDirty','created','updated','checkpoints','dispatches','modelEscalations','reviewCycles','tokens','budget','lastDispatch','verification','reviews','merge')) {
      Assert ($task.ContainsKey($name)) "task schema missing $name"
    }
    $null = Cli-Json @('task', 'show', '-Id', 'T1')
    $null = Cli-Json @('task', 'list')
    Check-Code (Run-Cli @('task', 'add', '-Id', 'T1', '-Title', 'Duplicate', '-Type', 'implement', '-Class', 'normal', '-Risk', 'low', '-Owner', 'codex', '-Owns', 'other/')) 2
  }
  Case 'task add normalizes existing folders only' {
    [void][IO.Directory]::CreateDirectory((Join-Path $repo 'folder[1]'))
    Write-Utf8File (Join-Path $repo 'file.txt') 'synthetic file'
    $r = Run-Cli @('task','add','-Id','T1','-Title','Folders','-Type','implement','-Class','normal','-Risk','low','-Owner','codex','-Owns','folder[1],missing,file.txt')
    Check-Code $r 0
    Assert ($r.Stdout.Contains("Owns: treated folder 'folder[1]' as 'folder[1]/'")) 'folder normalization message missing'
    $task = Get-TestTask
    Assert ($task.owns -contains 'folder[1]/') 'existing directory lacks slash'
    Assert ($task.owns -contains 'missing' -and $task.owns -contains 'file.txt') 'missing path or file changed'
    Assert (Test-CcxPathOwned -Path 'folder[1]/child.txt' -Owns $task.owns) 'directory child is not owned'
    Assert (-not (Test-CcxPathOwned -Path 'missing/child.txt' -Owns $task.owns)) 'missing path unexpectedly owns descendants'
  }
  # PS 5.1 -File startup cannot establish a location containing brackets.
  Case -PlainPath 'real File invocation splits comma arguments and escalates complex attempt two' {
    $r = Finish-Child (Start-Child -FileArguments @('route','-Type','implement','-Class','complex','-Attempt','2','-Json'))
    Check-Code $r 0
    $route = $json.DeserializeObject($r.Stdout)
    Assert ($route.model -eq $policy.models.codex.default) 'File route ignored policy model'
    Assert ($route.effort -eq $policy.classes.complex.effort.codex.max) 'complex attempt two did not reach class effort maximum'
    Assert ($route.escalation.from -eq $policy.classes.complex.effort.codex.base -and $route.escalation.to -eq $route.effort) 'complex attempt two escalation metadata missing'
    $r = Finish-Child (Start-Child -FileArguments @('task','add','-Id','FILE1','-Title','File argument fixture','-Type','implement','-Class','normal','-Risk','low','-Owner','codex','-Owns','src/one.txt,src/two.txt,src/item[1].txt','-DependsOn','DEP1,DEP2','-Json'))
    Check-Code $r 0
    $task = $json.DeserializeObject($r.Stdout)
    Assert (@($task.owns).Count -eq 3 -and $task.owns -contains 'src/one.txt' -and $task.owns -contains 'src/two.txt' -and $task.owns -contains 'src/item[1].txt') 'File Owns comma splitting or literal bracket path failed'
    Assert (@($task.dependsOn).Count -eq 2 -and $task.dependsOn -contains 'DEP1' -and $task.dependsOn -contains 'DEP2') 'File DependsOn comma splitting failed'
  }
  Case 'owned paths reject absolute, drive-relative, traversal and blank elements' {
    $i = 0
    foreach ($path in @('C:/escape.txt','C:escape.txt','/escape.txt','../escape.txt','src/../escape.txt','src/one.txt,','\\server\share\x')) {
      $i++
      Check-Code (Run-Cli @('task','add','-Id',"BAD$i",'-Title','Bad path','-Type','implement','-Class','normal','-Risk','low','-Owner','codex','-Owns',$path)) 2
    }
    Check-Code (Run-Cli @('task','add','-Id','bad/id','-Title','Bad ID','-Type','implement','-Class','normal','-Risk','low','-Owner','codex','-Owns','src/')) 2
  }
  Case 'five concurrent mutations preserve checkpoints and atomic backup' {
    Add-Task
    $jobs = @()
    foreach ($i in 1..5) { $jobs += Start-Cli @('task','update','-Id','T1','-Note',"concurrent-$i") }
    foreach ($job in $jobs) { Check-Code (Finish-Child $job) 0 }
    $notes = @((Get-TestTask).checkpoints | ForEach-Object { $_.note })
    foreach ($i in 1..5) { Assert ($notes -contains "concurrent-$i") "checkpoint $i lost" }
    Assert (Test-Path -LiteralPath (Join-Path $env:CCX_STATE_DIR 'state.json.bak')) 'atomic backup absent'
    $null = Read-Json (Join-Path $env:CCX_STATE_DIR 'state.json.bak')
    Assert (@(Get-ChildItem -LiteralPath $env:CCX_STATE_DIR -Filter 'state.json.tmp-*').Count -eq 0) 'temporary state file leaked'
  }
  Case 'lock timeout is bounded and leaves state intact' {
    Add-Task
    $policy.state.lockTimeoutSeconds = 0.2
    Write-Json $env:CCX_POLICY $policy
    $before = [IO.File]::ReadAllText((Join-Path $env:CCX_STATE_DIR 'state.json'))
    $lock = [IO.File]::Open((Join-Path $env:CCX_STATE_DIR 'state.lock'), 'OpenOrCreate', 'ReadWrite', 'None')
    try {
      $r = Run-Cli @('task','update','-Id','T1','-Note','must not land')
      Check-Code $r 1
      Assert (($r.Stdout + $r.Stderr) -match 'LOCK TIMEOUT') 'lock timeout message missing'
    } finally { $lock.Dispose() }
    Assert ([IO.File]::ReadAllText((Join-Path $env:CCX_STATE_DIR 'state.json')) -ceq $before) 'timed-out writer changed state'
  }
  Case 'overlap refusal includes paths; sibling non-overlap and baseline dirty work' {
    Write-Utf8File (Join-Path $repo 'unrelated.txt') 'pre-existing change'
    Add-Task 'T1' 'src/'
    Add-Task 'T2' 'SRC/one.txt'
    Add-Task 'T3' 'src-other/'
    Check-Code (Run-Cli @('task','start','-Id','T1')) 0
    $r = Run-Cli @('task','start','-Id','T2')
    Check-Code $r 7
    Assert ($r.Stdout -match 'T1' -and $r.Stdout -match '(?i)src') 'overlap diagnostic omitted owner or path'
    Check-Code (Run-Cli @('task','start','-Id','T3')) 0
    Assert ((Get-TestTask).baselineDirty -contains 'unrelated.txt') 'baseline omitted pre-existing change'
    Assert (@(Test-CcxScope -Task (Get-TestTask) -Root $repo).Count -eq 0) 'baseline dirty change blamed on task'
    Write-Utf8File (Join-Path $repo 'later.txt') 'new out-of-scope change'
    Assert (@(Test-CcxScope -Task (Get-TestTask) -Root $repo).Count -gt 0) 'new out-of-scope change missed'
    # CCX-4 F3: restarting must not launder the stray change into baselineDirty.
    Check-Code (Run-Cli @('task','start','-Id','T1')) 0
    Assert (@(Test-CcxScope -Task (Get-TestTask) -Root $repo) -contains 'later.txt') 'restart laundered a stray change into the baseline'
    # CCX-4b F3 residuals: naming the same root explicitly, or a reset to planned, must not re-baseline either.
    Check-Code (Run-Cli @('task','start','-Id','T1','-Worktree',$repo)) 0
    Assert (@(Test-CcxScope -Task (Get-TestTask) -Root $repo) -contains 'later.txt') 'explicit same worktree laundered a stray change'
    Check-Code (Run-Cli @('task','update','-Id','T1','-Status','planned')) 0
    Check-Code (Run-Cli @('task','start','-Id','T1')) 0
    Assert (@(Test-CcxScope -Task (Get-TestTask) -Root $repo) -contains 'later.txt') 'reset to planned laundered a stray change'
    # CCX-4c: a legacy task (no per-worktree baselines) reset to planned keeps its old baseline too.
    Invoke-CcxLocked { param($state) $state.tasks.T1.Remove('baselines') | Out-Null; $state.tasks.T1.status = 'planned' } | Out-Null
    Check-Code (Run-Cli @('task','start','-Id','T1')) 0
    Assert (@(Test-CcxScope -Task (Get-TestTask) -Root $repo) -contains 'later.txt') 'legacy task reset to planned re-baselined'
    $verifyRoute = Cli-Json @('route','-Type','verify','-Class','complex','-Risk','high')
    Assert (@($verifyRoute.verification) -notcontains 'independent-verifier') 'verify tasks must not need a verifier of their own'
    Assert (Test-CcxPathOverlap -A 'Src/' -B 'src/one.txt') 'directory overlap is not case insensitive'
    Assert (-not (Test-CcxPathOverlap -A 'src/' -B 'src-other/a.txt')) 'sibling incorrectly overlaps'
  }
  Case 'AGY-PARITY-1 task review refuses Codex and Claude on their own access files' {
    Add-Task 'T1' '.codex/config.toml'
    $r = Run-Cli @('task','review','-Id','T1','-Result','pass','-By','codex','-Kind','verifier')
    Check-Code $r 2
    Assert ($r.Stdout -match "Codex may not review or verify this task: .*decides Codex's") "Codex reviewed its own config: $($r.Stdout)"
    Add-Task 'T2' '.claude/settings.json'
    $r = Run-Cli @('task','review','-Id','T2','-Result','pass','-By','claude','-Kind','verifier')
    Check-Code $r 2
    Assert ($r.Stdout -match "Claude may not review or verify this task: .*decides Claude's") "Claude reviewed its own settings: $($r.Stdout)"
  }
  Case 'review author rule, verifier exception, review cap and budget extension' {
    Add-Task
    $r = Run-Cli @('task','review','-Id','T1','-Result','pass','-By','codex')
    Check-Code $r 2
    Assert ($r.Stdout -match 'author cannot review own work') 'author diagnostic missing'
    Check-Code (Run-Cli @('task','review','-Id','T1','-Result','pass','-By','codex','-Kind','verifier')) 0
    Check-Code (Run-Cli @('task','review','-Id','T1','-Result','changes','-By','claude')) 0
    $r = Run-Cli @('task','review','-Id','T1','-Result','changes','-By','claude')
    Check-Code $r 8
    Assert ($r.Stdout -match 'REVIEW CAP REACHED') 'review cap message missing'
    Assert ((Get-TestTask).reviewCycles -eq 2) 'capped review was not recorded'
    Assert (@((Get-CcxState).notifications | Where-Object { $_.level -eq 'action' }).Count -gt 0) 'cap notification missing'
    Check-Code (Run-Cli @('task','budget','-Id','T1','-Add','maxReviewCycles=2,maxDispatches=1','-Reason','Synthetic extension')) 0
    $route = Cli-Json @('route','-TaskId','T1')
    $classBudget = $policy.classes.normal.budget
    Assert ($route.budget.maxReviewCycles -eq $classBudget.maxReviewCycles + 2 -and $route.budget.maxDispatches -eq $classBudget.maxDispatches + 1) 'budget did not add to class limits'
  }
  Case 'done requires full current verification and review; terminal update refused' {
    Add-Task
    Check-Code (Run-Cli @('task','done','-Id','T1')) 8
    Set-Verification -Fingerprint 'stale'
    Check-Code (Run-Cli @('task','done','-Id','T1')) 8
    Set-Verification -Full $false
    Check-Code (Run-Cli @('task','done','-Id','T1')) 8
    Set-Verification
    Check-Code (Run-Cli @('task','done','-Id','T1')) 8
    Check-Code (Run-Cli @('task','review','-Id','T1','-Result','pass','-By','claude')) 0
    Check-Code (Run-Cli @('task','update','-Id','T1','-Status','done')) 2
    Check-Code (Run-Cli @('task','done','-Id','T1')) 0
    Assert ((Get-TestTask).status -eq 'done') 'done did not persist'
    Check-Code (Run-Cli @('task','update','-Id','T1','-Status','active')) 2
    $records = @([IO.File]::ReadAllLines((Join-Path $env:CCX_STATE_DIR 'telemetry.jsonl')) | ForEach-Object { $json.DeserializeObject($_) })
    Assert (@($records | Where-Object { $_.kind -eq 'task-done' -and $_.accepted -and $_.firstTry }).Count -eq 1) 'accepted first-try telemetry missing'
  }
  Case 'GR-C1 a Gemini review counts on a safe Claude- or Codex-owned task' {
    Add-Task
    Check-Code (Run-Cli @('task','start','-Id','T1')) 0
    Assert ([bool](Get-TestTask).reviewBase) 'task start recorded no reviewBase'
    # Codex narrow check: only a first start records it; a restarted task that lacks one (an older task) keeps none.
    Add-Task 'R1' 'docs/'
    Check-Code (Run-Cli @('task','start','-Id','R1')) 0
    Invoke-CcxLocked { param($state) $state.tasks.R1.Remove('reviewBase') | Out-Null } | Out-Null
    Check-Code (Run-Cli @('task','start','-Id','R1')) 0
    Assert (-not (Get-TestTask 'R1').reviewBase) 'a restart recorded a new start commit'
    # Codex verifier: returning to planned is not a first start, and a task older than the started mark stays unrecorded.
    Add-Task 'R2' 'notes/'
    Check-Code (Run-Cli @('task','start','-Id','R2')) 0
    Invoke-CcxLocked { param($state) $state.tasks.R2.Remove('reviewBase') | Out-Null } | Out-Null
    Check-Code (Run-Cli @('task','update','-Id','R2','-Status','planned')) 0
    Check-Code (Run-Cli @('task','start','-Id','R2')) 0
    Assert (-not (Get-TestTask 'R2').reviewBase) 'a task reset to planned recorded a new start commit'
    Add-Task 'R3' 'misc/'
    Invoke-CcxLocked { param($state) $state.tasks.R3.Remove('started') | Out-Null } | Out-Null
    Check-Code (Run-Cli @('task','start','-Id','R3')) 0
    Assert (-not (Get-TestTask 'R3').reviewBase) 'a task older than the started mark recorded a start commit'
    Add-Task 'R4' 'extra/'
    Check-Code (Run-Cli @('task','update','-Id','R4','-Status','active')) 0
    Check-Code (Run-Cli @('task','start','-Id','R4')) 0
    Assert (-not (Get-TestTask 'R4').reviewBase) 'a task activated by task update recorded a later start commit'
    # A task blocked without a start (the block-task event) and reset to planned is not on its first start either.
    Add-Task 'R5' 'more/'
    Invoke-CcxLocked { param($state) $state.tasks.R5.status = 'blocked' } | Out-Null
    Check-Code (Run-Cli @('task','update','-Id','R5','-Status','planned')) 0
    Check-Code (Run-Cli @('task','start','-Id','R5')) 0
    Assert (-not (Get-TestTask 'R5').reviewBase) 'a blocked task reset to planned recorded a later start commit'
    Set-Verification
    Check-Code (Run-Cli @('task','review','-Id','T1','-Result','pass','-By','gemini')) 0
    Check-Code (Run-Cli @('task','done','-Id','T1')) 0
  }
  Case 'GR-C2 Gemini may not review its own or Gemini-implemented work; stale Gemini rows do not count' {
    Check-Code (Run-Cli @('task','add','-Id','G1','-Title','Gemini task','-Type','docs','-Class','normal','-Risk','low','-Owner','gemini','-Owns','docs/')) 0
    foreach ($kind in 'review','verifier') {
      $r = Run-Cli @('task','review','-Id','G1','-Result','pass','-By','gemini','-Kind',$kind)
      Check-Code $r 2
      # A plain review hits the older author rule first; a verifier row reaches the Gemini guard.
      Assert ($r.Stdout -match 'author cannot review own work|Gemini may not review or verify this task: Gemini owns this task') "own-task $kind not refused"
    }
    Add-Task 'T2'
    Invoke-CcxLocked { param($state) $state.tasks.T2.lastDispatch = @{ n=1; role='implement'; provider='gemini' } } | Out-Null
    $r = Run-Cli @('task','review','-Id','T2','-Result','pass','-By','gemini','-Kind','verifier')
    Check-Code $r 2
    Assert ($r.Stdout -match 'Gemini implemented part of this task') 'Gemini-implemented subject not refused'
    # A Gemini row recorded before the task became Gemini's (here: an owner handoff) does not satisfy done.
    Add-Task 'T3' 'docs/'
    Check-Code (Run-Cli @('task','start','-Id','T3')) 0
    Check-Code (Run-Cli @('task','review','-Id','T3','-Result','pass','-By','gemini')) 0
    Check-Code (Run-Cli @('task','update','-Id','T3','-Owner','gemini')) 0
    Set-Verification -Id 'T3'
    $r = Run-Cli @('task','done','-Id','T3')
    Check-Code $r 8
    Assert ($r.Stdout -match 'cross-model-review') 'a stale Gemini review satisfied done'
  }
  Case 'GR-C3 protected owns are found by file, parent folder and case; unrelated paths stay eligible' {
    # AGY-PARITY-1: Gemini's own access is its config, the code that sets its sandbox and routing, and this rule.
    foreach ($owns in @('Scripts/Codex-Dispatch.ps1', 'scripts/', 'ccx/policy.json', '.agents/plugins/crucible-tools/mcp_config.json', 'GEMINI.md', 'scripts/ccx-core.ps1',
        '.gemini/settings.json', '.agy/rules.md', '.geminiignore', '.claude/skills/fable-judge/SKILL.md',
        # HARDEN-1: agy's other customization folder names and its ignore file.
        '.agent/rules/x.md', '_agents/hooks.json', '_agent/plugins/p/mcp_config.json', '.antigravityignore')) {
      $block = Get-CcxGeminiReviewBlock @{ owner = 'claude'; owns = @($owns) }
      Assert ($block -match 'decides Gemini') "protected owns not detected: $owns"
    }
    $head = (& $git -C $repo rev-parse HEAD).Trim()
    $mb = (& $git -C $repo rev-parse --abbrev-ref HEAD).Trim()
    # AGY-PARITY-1: shared wiring is reviewable by any non-author, Gemini included.
    foreach ($owns in @('src/app.js', 'scripts/test-ccx.ps1', 'handoffs/report.md', 'agency/', 'agents.md', 'HANDOFF.md', 'scripts/crucible.ps1',
        'scripts/ccx.ps1', 'Scripts/CCX-Ops.ps1', 'ccx/ARCHITECTURE.md', '.obsidian/plugins/crucible/main.js', 'reference/review checklist.md')) {
      Assert ($null -eq (Get-CcxGeminiReviewBlock @{ owner = 'codex'; owns = @($owns); reviewBase = $head; addHead = $head; addBranch = $mb })) "unrelated owns blocked: $owns"
    }
    # Codex review (GEMINI-REVIEWER-3): with no recorded start nothing proves what changed, so Gemini is refused.
    Assert ((Get-CcxGeminiReviewBlock @{ owner = 'codex'; owns = @('src/') }) -match 'no start commit') 'a task with no recorded start passed'
    # Codex review (GEMINI-REVIEWER-2): the Gemini-implemented mark is sticky, so a trimmed run history cannot clear it.
    Assert ((Get-CcxGeminiReviewBlock @{ owner = 'codex'; owns = @('src/'); geminiImplemented = $true }) -match 'Gemini implemented') 'sticky Gemini-implemented mark ignored'
    # AGY-PARITY-1: the same rule for Codex and Claude, each on its own access only.
    $range = @{ reviewBase = $head; addHead = $head; addBranch = $mb }
    Assert ((Get-CcxReviewBlock -Agent 'codex' -Task (@{ owner = 'claude'; owns = @('.codex/config.toml') } + $range)) -match "decides Codex's") 'Codex may review its own config'
    Assert ((Get-CcxReviewBlock -Agent 'claude' -Task (@{ owner = 'codex'; owns = @('.claude/settings.json') } + $range)) -match "decides Claude's") 'Claude may review its own settings'
    Assert ((Get-CcxReviewBlock -Agent 'claude' -Task (@{ owner = 'codex'; owns = @('.mcp.json') } + $range)) -match "decides Claude's") 'Claude may review its MCP config'
    Assert ($null -eq (Get-CcxReviewBlock -Agent 'codex' -Task (@{ owner = 'claude'; owns = @('GEMINI.md', 'scripts/codex-dispatch.ps1', '.claude/settings.json') } + $range))) "Codex refused another agent's access files"
    Assert ($null -eq (Get-CcxReviewBlock -Agent 'claude' -Task (@{ owner = 'codex'; owns = @('scripts/crucible.ps1', '.codex/config.toml') } + $range))) "Claude refused another agent's access files"
    # Claude and Codex review never-started tasks: an unknown range falls back to the owns check; Gemini fails closed.
    Assert ($null -eq (Get-CcxReviewBlock -Agent 'codex' -Task @{ owner = 'claude'; owns = @('src/'); started = $false })) 'Codex refused a never-started task'
    Assert ((Get-CcxReviewBlock -Agent 'claude' -Task @{ owner = 'codex'; owns = @('.claude/agents/x.md'); started = $false }) -match "decides Claude's") 'owns check skipped on a never-started task'
    # ccx-reviewer: a task started without a recorded start commit (task update -Status active), or one with no
    # started mark at all, does not take the owns-only shortcut.
    Assert ((Get-CcxReviewBlock -Agent 'codex' -Task @{ owner = 'claude'; owns = @('src/'); started = $true; addHead = $head; addBranch = $mb }) -match 'review range is unknown') 'a started task without reviewBase took the owns-only shortcut'
    Assert ((Get-CcxReviewBlock -Agent 'claude' -Task @{ owner = 'codex'; owns = @('src/') }) -match 'review range is unknown') 'a task without a started mark took the owns-only shortcut'
    # Security review: only a never-started task falls back; a started task whose range is lost blocks every agent.
    Assert ((Get-CcxReviewBlock -Agent 'codex' -Task @{ owner = 'claude'; owns = @('src/'); branch = 'no-such-branch'; reviewBase = $head; addHead = $head; addBranch = $mb }) -match 'review range is unknown') 'Codex passed a task whose branch is gone'
    Assert ((Get-CcxReviewBlock -Agent 'claude' -Task @{ owner = 'codex'; owns = @('src/'); reviewBase = $head }) -match 'review range is unknown') 'Claude passed a started task with no base branch'
  }
  Case 'GR-C4 a protected file committed on a task branch blocks Gemini though the task owns something else (Codex review)' {
    # A protected file already on the base branch, for the rename case below.
    Write-Utf8File (Join-Path $repo '.geminiignore') 'rules'
    Run-Git @('add', '.geminiignore'); Run-Git @('-c', 'core.hooksPath=NUL', 'commit', '-qm', 'base rules')
    $wt = Join-Path $scratch ('gr-c4-' + [Guid]::NewGuid().ToString('N').Substring(0, 6))
    Run-Git @('worktree', 'add', '-b', 'gr-c4', $wt, 'HEAD')
    $start = (& $git -C $repo rev-parse HEAD).Trim()
    $mb = (& $git -C $repo rev-parse --abbrev-ref HEAD).Trim()
    try {
      [void][IO.Directory]::CreateDirectory((Join-Path $wt 'docs'))
      Write-Utf8File (Join-Path $wt 'docs\note.md') 'safe'
      & $git -C $wt add -- 'docs/note.md' | Out-Null; & $git -C $wt -c user.name=t -c user.email=t@t commit -q -m safe | Out-Null
      Assert ($null -eq (Get-CcxGeminiReviewBlock @{ owner = 'codex'; owns = @('docs/'); worktree = $wt; branch = 'gr-c4'; reviewBase = $start; addHead = $start; addBranch = $mb })) 'a safe committed change blocked Gemini'
      Write-Utf8File (Join-Path $wt 'GEMINI.md') 'pointer'
      & $git -C $wt add -- 'GEMINI.md' | Out-Null; & $git -C $wt -c user.name=t -c user.email=t@t commit -q -m protected | Out-Null
      $block = Get-CcxGeminiReviewBlock @{ owner = 'codex'; owns = @('docs/'); worktree = $wt; branch = 'gr-c4'; reviewBase = $start; addHead = $start; addBranch = $mb }
      Assert ($block -match 'touches GEMINI.md') "a committed protected change was missed: $block"
      # Security review: the worktree's HEAD is the agent's to move; moving it back does not hide the branch's
      # commits, and a worktree task with no recorded branch is refused.
      & $git -C $wt checkout -q --detach $start | Out-Null
      Assert ((Get-CcxGeminiReviewBlock @{ owner = 'codex'; owns = @('docs/'); worktree = $wt; branch = 'gr-c4'; reviewBase = $start; addHead = $start; addBranch = $mb }) -match 'touches GEMINI.md') 'moving the worktree HEAD hid the branch commits'
      Assert ((Get-CcxGeminiReviewBlock @{ owner = 'codex'; owns = @('docs/'); worktree = $wt; reviewBase = $start; addHead = $start; addBranch = $mb }) -match 'no recorded branch') 'a worktree task without a branch passed'
      & $git -C $wt checkout -q gr-c4 | Out-Null
      # Security reviews: the recorded branch counts even when the worktree is gone; main moving past the branch
      # (here: merging it) does not empty the range; a rename cannot hide a protected path; unknown ranges block.
      # Independent verifier: a recorded worktree that is missing (moved, deleted) refuses Gemini; only prune clears it,
      # and a pruned task keeps its branch range.
      Assert ((Get-CcxGeminiReviewBlock @{ owner = 'codex'; owns = @('docs/'); branch = 'gr-c4'; worktree = (Join-Path $scratch 'gone'); reviewBase = $start; addHead = $start; addBranch = $mb }) -match 'worktree .* is missing') 'a missing worktree passed'
      Assert ((Get-CcxGeminiReviewBlock @{ owner = 'codex'; owns = @('docs/'); branch = 'gr-c4'; reviewBase = $start; addHead = $start; addBranch = $mb }) -match 'touches GEMINI.md') 'branch range ignored after the worktree was pruned'
      Run-Git @('-c', 'core.hooksPath=NUL', 'merge', '-q', '--no-edit', 'gr-c4')
      Assert ((Get-CcxGeminiReviewBlock @{ owner = 'codex'; owns = @('docs/'); branch = 'gr-c4'; reviewBase = $start; addHead = $start; addBranch = $mb }) -match 'touches GEMINI.md') 'merging the branch into main emptied the review range'
      Assert ((Get-CcxGeminiReviewBlock @{ owner = 'codex'; owns = @('docs/'); worktree = $wt }) -match 'no start commit') 'a worktree task without a recorded start passed'
      # Rename a protected file that exists on the base branch: --no-renames lists the old name too.
      & $git -C $wt rm -q --cached GEMINI.md | Out-Null; [IO.File]::Delete((Join-Path $wt 'GEMINI.md'))
      & $git -C $wt -c user.name=t -c user.email=t@t commit -q -m 'drop GEMINI.md' | Out-Null
      & $git -C $wt mv .geminiignore docs/moved.md | Out-Null; & $git -C $wt -c user.name=t -c user.email=t@t commit -q -m rename | Out-Null
      Assert ((Get-CcxGeminiReviewBlock @{ owner = 'codex'; owns = @('docs/'); worktree = $wt; branch = 'gr-c4'; reviewBase = $start; addHead = $start; addBranch = $mb }) -match 'touches (\.geminiignore|GEMINI\.md)') 'a renamed protected path was missed'
      $renameOnly = Get-CcxGeminiReviewBlock @{ owner = 'codex'; owns = @('docs/'); worktree = $wt; branch = 'gr-c4'; reviewBase = (& $git -C $wt rev-parse HEAD~1).Trim(); addHead = $start; addBranch = $mb }
      Assert ($renameOnly -match 'touches \.geminiignore') "a rename alone hid the protected path: $renameOnly"
      Assert ((Get-CcxGeminiReviewBlock @{ owner = 'codex'; owns = @('docs/'); worktree = (Join-Path $scratch 'gone'); reviewBase = $start; addHead = $start; addBranch = $mb }) -match 'review range is unknown') 'a missing worktree passed'
      Assert ((Get-CcxGeminiReviewBlock @{ owner = 'codex'; owns = @('docs/'); branch = 'no-such-branch'; reviewBase = $start; addHead = $start; addBranch = $mb }) -match 'review range is unknown') 'an unknown branch passed'
      # Codex verifier: a task without a worktree also checks main's uncommitted edits when a branch is recorded.
      $mainHead = (& $git -C $repo rev-parse HEAD).Trim()
      Run-Git @('branch', '-f', 'gr-c4-main', $mainHead)
      Assert ($null -eq (Get-CcxGeminiReviewBlock @{ owner = 'codex'; owns = @('docs/'); branch = 'gr-c4-main'; reviewBase = $mainHead; addHead = $mainHead; addBranch = $mb })) 'a clean main checkout blocked Gemini'
      Write-Utf8File (Join-Path $repo 'GEMINI.md') 'edited'
      $mainBlock = Get-CcxGeminiReviewBlock @{ owner = 'codex'; owns = @('docs/'); branch = 'gr-c4-main'; reviewBase = $mainHead; addHead = $mainHead; addBranch = $mb }
      & $git -C $repo checkout -q -- GEMINI.md | Out-Null
      Assert ($mainBlock -match 'touches GEMINI.md') "an uncommitted protected edit in main was missed: $mainBlock"
    } finally { & $git -C $repo worktree remove --force $wt 2>$null | Out-Null }
  }
  Case 'GR-C5 work committed between task add and the first start stays in range; re-pointing drops the start (independent verifier)' {
    Add-Task 'P1' 'docs/'
    Write-Utf8File (Join-Path $repo 'GEMINI.md') 'committed before the first start'
    Run-Git @('add', 'GEMINI.md'); Run-Git @('-c', 'core.hooksPath=NUL', 'commit', '-qm', 'protected work before start')
    Check-Code (Run-Cli @('task','start','-Id','P1')) 0
    Assert ((Get-CcxGeminiReviewBlock (Get-TestTask 'P1')) -match 'touches GEMINI.md') 'a commit between task add and the first start fell out of range'
    Check-Code (Run-Cli @('task','review','-Id','P1','-Result','pass','-By','gemini')) 2
    # A task whose branch sits at its start (made from an old base, or rewound after a merge) still sees a protected
    # commit on main, and so it does after the main checkout switches away from its branch (independent verifier).
    $p1 = Get-TestTask 'P1'
    $p1Base = [string]$p1.addHead
    Assert ([bool]$p1.addBranch) 'task add recorded no base branch'
    Run-Git @('branch', '-f', 'gr-c5', $p1Base)
    $wtBlock = Get-CcxGeminiReviewBlock @{ owner = 'codex'; owns = @('docs/'); branch = 'gr-c5'; reviewBase = $p1Base; addHead = $p1Base; addBranch = $p1.addBranch }
    Assert ($wtBlock -match 'touches GEMINI.md') "a task branch at its start hid a protected commit on main: $wtBlock"
    Run-Git @('checkout', '-q', '--detach', $p1Base)
    try {
      $awayBlock = Get-CcxGeminiReviewBlock @{ owner = 'codex'; owns = @('docs/'); reviewBase = $p1Base; addHead = $p1Base; addBranch = $p1.addBranch }
    } finally { Run-Git @('checkout', '-q', [string]$p1.addBranch) }
    Assert ($awayBlock -match 'touches GEMINI.md') "switching the main checkout away hid a protected commit: $awayBlock"
    # A task registered with main detached has no base branch, so Gemini is refused.
    Assert ((Get-CcxGeminiReviewBlock @{ owner = 'codex'; owns = @('docs/'); reviewBase = $p1Base; addHead = $p1Base }) -match 'base branch at task add is unknown') 'a task with no base branch passed'
    # A worktree task branched before addHead: a revert on main of a protected change made before task add (main
    # back to the branch's start) still shows, since main is diffed from addHead.
    $protected = (& $git -C $repo rev-parse HEAD).Trim()
    Run-Git @('-c', 'core.hooksPath=NUL', 'revert', '--no-edit', $protected)
    $revertBlock = Get-CcxGeminiReviewBlock @{ owner = 'codex'; owns = @('docs/'); branch = 'gr-c5'; reviewBase = $p1Base; addHead = $protected; addBranch = $p1.addBranch }
    Assert ($revertBlock -match 'touches GEMINI.md') "a revert on main of a protected change was missed: $revertBlock"
    Add-Task 'P2' 'extra2/'
    Check-Code (Run-Cli @('task','start','-Id','P2')) 0
    Assert ([bool](Get-TestTask 'P2').reviewBase) 'P2 start recorded no reviewBase'
    Check-Code (Run-Cli @('task','update','-Id','P2','-Branch','elsewhere')) 0
    Assert (-not (Get-TestTask 'P2').reviewBase) 're-pointing a started task kept its review start'
  }
  Case 'work a dispatched Claude model wrote needs another model, even routine and after a handoff (AGY-LANES-2, Codex review)' {
    Check-Code (Run-Cli @('task','add','-Id','CB1','-Title','Backup work','-Type','debug','-Class','routine','-Risk','low','-Owner','claude','-Owns','cb1/')) 0
    Check-Code (Run-Cli @('task','start','-Id','CB1')) 0
    Invoke-CcxLocked { param($state) $state.tasks.CB1.claudeImplemented = $true } | Out-Null
    Set-Verification 'CB1'
    $r = Run-Cli @('task','done','-Id','CB1')
    Check-Code $r 8
    Assert ($r.Stdout -match 'cross-model-review') 'routine Claude-implemented work closed with no other model'
    Check-Code (Run-Cli @('task','review','-Id','CB1','-Kind','verifier','-Result','pass','-By','claude')) 2
    Check-Code (Run-Cli @('task','update','-Id','CB1','-Owner','codex')) 0
    Check-Code (Run-Cli @('task','review','-Id','CB1','-Result','pass','-By','claude')) 2
    Check-Code (Run-Cli @('task','update','-Id','CB1','-Owner','claude')) 0
    Check-Code (Run-Cli @('task','review','-Id','CB1','-Result','pass','-By','codex')) 0
    Set-Verification 'CB1'
    Check-Code (Run-Cli @('task','done','-Id','CB1')) 0
    # Codex review 2: a task older than the mark is read from its run history (headless Claude, or a claude-* model).
    Check-Code (Run-Cli @('task','add','-Id','CB3','-Title','Older backup work','-Type','debug','-Class','routine','-Risk','low','-Owner','claude','-Owns','cb3/')) 0
    Check-Code (Run-Cli @('task','start','-Id','CB3')) 0
    Invoke-CcxLocked { param($state) $state.tasks.CB3.lastDispatch = @{ role = 'implement'; provider = 'gemini'; model = 'claude-opus-5-5-high'; exit = 0 } } | Out-Null
    Set-Verification 'CB3'
    Check-Code (Run-Cli @('task','done','-Id','CB3')) 8
    Check-Code (Run-Cli @('task','update','-Id','CB3','-Owner','codex')) 0
    Check-Code (Run-Cli @('task','review','-Id','CB3','-Result','pass','-By','claude')) 2
    Check-Code (Run-Cli @('task','review','-Id','CB3','-Kind','verifier','-Result','pass','-By','claude')) 2
    # While Claude is at its limit, a Claude-owned verification task waits; no Claude model stands in to verify.
    Check-Code (Run-Cli @('task','add','-Id','CB2','-Title','Verify','-Type','verify','-Class','normal','-Risk','low','-Owner','claude','-Owns','cb2/')) 0
    Invoke-CcxLocked { param($state) $state.providerLimits = @{ claude = [DateTime]::UtcNow.AddHours(2).ToString('yyyy-MM-ddTHH:mm:ssZ') } } | Out-Null
    $route = Cli-Json @('route','-TaskId','CB2','-Type','verify')
    Assert ($route.route -eq 'defer' -and (@($route.reasons) -join ' ') -match 'may not stand in') "a Claude model stood in to verify: $($route.route)"
  }
  Case 'media types validate credit caps and owned ledger folders and route gates' {
    $base = @('task','add','-Id','M1','-Title','Synthetic media','-Type','media-generate','-Class','normal','-Risk','low','-Owner','codex','-Owns','media-out/higgsfield/demo/')
    foreach ($cap in @($null,'0','-1','NaN','Infinity','text')) {
      $arguments = $base
      if ($null -ne $cap) { $arguments += @('-CreditCap',$cap) }
      $r = Run-Cli $arguments
      Check-Code $r 2
      Assert ($r.Stdout -match 'CreditCap') 'cap refusal missing'
    }
    $badOwns = @($base); $badOwns[-1] = 'src/'
    Check-Code (Run-Cli ($badOwns + @('-CreditCap','60'))) 2
    $badOwns[-1] = 'media-out/higgsfield/'
    Check-Code (Run-Cli ($badOwns + @('-CreditCap','60'))) 2
    Check-Code (Run-Cli ($base + @('-CreditCap','60'))) 0
    $r = Cli-Json @('route','-TaskId','M1')
    Assert ($r.gates.Count -eq 1 -and $r.gates[0] -eq 'paid-action' -and $r.creditCap -eq 60 -and $r.permissionLevel -eq 'L4' -and $r.codexRole -eq 'implement') 'media generation route wrong'
    $base[3] = 'M2'; $base[7] = 'implement'
    Check-Code (Run-Cli ($base + @('-CreditCap','60'))) 2
    $base[7] = 'media-edit'
    Check-Code (Run-Cli $base) 0
    $r = Cli-Json @('route','-TaskId','M2')
    Assert ($r.gates.Count -eq 0 -and $null -eq $r.creditCap -and $r.permissionLevel -eq 'L2') 'media edit route wrong'
  }
  Case 'media completion requires paid approval and a readable ledger within cap' {
    Check-Code (Run-Cli @('task','add','-Id','M1','-Title','Synthetic media','-Type','media-generate','-Class','normal','-Risk','low','-Owner','codex','-Owns','media-out/higgsfield/demo/','-CreditCap','60')) 0
    $folder = Join-Path $repo 'media-out/higgsfield/demo'
    [void][IO.Directory]::CreateDirectory($folder)
    $ledger = Join-Path $folder 'log.jsonl'
    Write-Utf8File $ledger ('{"task":"M1","credits":61}' + "`n" + '{"task":"other","credits":500}' + "`n" + '{"credits":500}')
    Set-Verification 'M1'
    Check-Code (Run-Cli @('task','review','-Id','M1','-Result','pass','-By','claude')) 0
    $r = Run-Cli @('task','done','-Id','M1')
    Check-Code $r 8
    Assert ($r.Stdout -match 'paid-action approval') 'missing approval not reported'
    $id = Pending-Id 'paid-action' 'M1'
    Check-Code (Run-Cli @('approve','-Id',$id,'-Chat','-Quote','Approve synthetic media M1')) 0
    $r = Run-Cli @('task','done','-Id','M1')
    Check-Code $r 8
    Assert ($r.Stdout -match 'ledger total 61 exceeds credit cap 60' -and $r.Stdout -notmatch 'paid-action approval') 'ledger cap refusal wrong'
    Write-Utf8File $ledger 'invalid json'
    Set-Verification 'M1'
    $r = Run-Cli @('task','done','-Id','M1')
    Check-Code $r 8
    Assert ($r.Stdout -match 'readable ledger') 'unreadable ledger accepted'
    Write-Utf8File $ledger ('{"task":"M1","credits":30}' + "`n" + '{"task":"M1","credits":30}' + "`n" + '{"task":"m1","credits":500}' + "`n" + '{"task":"other","credits":500}' + "`n" + '{"credits":500}')
    Set-Verification 'M1'
    Check-Code (Run-Cli @('task','done','-Id','M1')) 0
  }
  Case 'critical completion requires independent verifier and human approval' {
    Add-Task 'T1' 'src/' 'critical'
    Set-Verification
    Check-Code (Run-Cli @('task','review','-Id','T1','-Result','pass','-By','claude')) 0
    Check-Code (Run-Cli @('task','done','-Id','T1')) 8
    Check-Code (Run-Cli @('task','review','-Id','T1','-Result','pass','-By','codex','-Kind','verifier')) 0
    Check-Code (Run-Cli @('task','done','-Id','T1')) 8
    $id = Pending-Id 'task-accept' 'T1'
    Check-Code (Run-Cli @('approve','-Id',$id,'-Chat','-Quote','Approve synthetic task T1')) 0
    Check-Code (Run-Cli @('task','done','-Id','T1')) 0
  }
  Case 'tool routing, normal model, high risk and routine ambiguity' {
    $r = Cli-Json @('route','-Type','git-state')
    Assert ($r.route -eq 'tool' -and -not $r.llmRequired -and $r.agent -eq 'none') 'tool used an LLM'
    $r = Cli-Json @('route','-Type','implement','-Class','normal')
    Assert ($r.model -eq $policy.models.codex.default -and $r.effort -eq $policy.classes.normal.effort.codex.base) 'normal route differs from policy'
    $r = Cli-Json @('route','-Type','implement','-Class','routine','-Risk','high')
    Assert ($r.class -eq $policy.risk.high.minClass -and $r.verification -contains 'independent-verifier') 'high-risk class or verification missing'
    $r = Cli-Json @('route','-Type','implement','-Class','routine','-Ambiguous')
    Assert ([array]::IndexOf($policy.effortLadder,$r.effort) -le [array]::IndexOf($policy.effortLadder,'medium')) 'routine ambiguity exceeded medium'
  }
  Case 'max effort requires two failures and retry caps escalate then surface' {
    foreach ($attempt in 1..3) {
      $r = Cli-Json @('route','-Type','architecture','-Class','exceptional','-Attempt',([string]$attempt))
      if ($attempt -lt 3) { Assert ($r.effort -ne 'max') 'max effort arrived before two failures' }
      else { Assert ($r.effort -eq 'max') 'max effort unavailable after two failures' }
    }
    Add-Task
    $r = Cli-Json @('route','-TaskId','T1','-Attempt','4')
    Assert ($r.route -eq 'premium' -and $r.agent -eq 'claude') 'retry cap did not escalate to lead'
    Invoke-CcxLocked { param($state) $state.tasks.T1.modelEscalations = 1 } | Out-Null
    $r = Cli-Json @('route','-TaskId','T1','-Attempt','4')
    Assert ($r.route -eq 'surface') 'exhausted escalation cap did not surface'
  }
  Case 'Codex unavailability defers and cross-model review validates author' {
    Invoke-CcxLocked { param($state) $state.agents.codex.unavailableUntil = [DateTime]::UtcNow.AddHours(1).ToString('yyyy-MM-ddTHH:mm:ssZ') } | Out-Null
    Assert ((Cli-Json @('route','-Type','implement')).route -eq 'defer') 'unavailable Codex did not defer'
    # HARDEN-1: a stop outranks the wait; a delegated task overlapping its lead session surfaces even while Codex is out.
    Check-Code (Run-Cli @('task','add','-Id','ROOT','-Title','Session','-Type','implement','-Class','normal','-Risk','low','-Owner','claude','-Owns','root.txt')) 0
    Check-Code (Run-Cli @('task','add','-Id','KID','-Title','Overlap','-Type','implement','-Class','normal','-Risk','low','-Owner','codex','-Owns','root.txt,kid.md','-TaskFile','kid.md','-Parent','ROOT','-Key','harden')) 0
    $kidRoute = Cli-Json @('route','-TaskId','KID','-Type','implement')
    Assert ($kidRoute.route -eq 'surface') "a Codex-out defer hid a session overlap: $($kidRoute.route)"
    # Codex review: a saved stop lesson (keyed by provider openai) still surfaces while Codex is out.
    Check-Code (Run-Cli @('task','add','-Id','KID2','-Title','Lesson','-Type','implement','-Class','normal','-Risk','low','-Owner','codex','-Owns','kid2.md','-TaskFile','kid2.md','-Parent','ROOT','-Key','harden')) 0
    Check-Code (Run-Cli @('task','learn','-Id','KID2','-Kind','tool-unavailable','-Target','browser','-Note','Inspected tool list','-Reason','Synthetic browser absence')) 0
    $lessonRoute = Cli-Json @('route','-TaskId','KID2','-Type','implement')
    Assert ($lessonRoute.route -eq 'surface') "a Codex-out defer hid a saved stop lesson: $($lessonRoute.route)"
    Check-Code (Run-Cli @('route','-Type','review')) 2
    $r = Cli-Json @('route','-Type','review','-AuthoredBy','codex')
    Assert ($r.agent -eq 'claude') 'cross-model review chose the author'
    Check-Code (Run-Cli @('route','-Type','made-up')) 2
  }
  Case 'providers: cloud fallback when Codex is out, local on first routine attempt only' {
    $oldPath = $env:PATH
    try {
      Invoke-CcxLocked { param($state) $state.agents.codex.unavailableUntil = [DateTime]::UtcNow.AddHours(1).ToString('yyyy-MM-ddTHH:mm:ssZ') } | Out-Null
      $env:CCX_TEST_CLOUD_KEY = 'x'
      $r = Cli-Json @('route','-Type','implement')
      Assert ($r.route -ne 'defer' -and $r.provider -eq 'fakecloud' -and $r.model -eq 'fake-cloud') 'cloud fallback not used while Codex is out'
      Invoke-CcxLocked { param($state) $state.providerLimits = @{ fakecloud = [DateTime]::UtcNow.AddHours(1).ToString('yyyy-MM-ddTHH:mm:ssZ') } } | Out-Null
      Assert ((Cli-Json @('route','-Type','implement')).route -eq 'defer') 'provider at its own limit was not skipped'
      Invoke-CcxLocked { param($state) $state.providerLimits = @{ fakecloud = [DateTime]::UtcNow.AddHours(-1).ToString('yyyy-MM-ddTHH:mm:ssZ') } } | Out-Null
      Assert ((Cli-Json @('route','-Type','implement')).provider -eq 'fakecloud') 'expired provider limit still skipped'
      Remove-Item Env:CCX_TEST_CLOUD_KEY
      Invoke-CcxLocked { param($state) $state.agents.codex.unavailableUntil = $null } | Out-Null
      $bin = Join-Path $scratch 'fakebin'
      [void][IO.Directory]::CreateDirectory($bin)
      Write-Utf8File (Join-Path $bin 'ccx-fake-local.cmd') '@exit /b 0'
      $env:PATH = $bin + ';' + $oldPath
      $r = Cli-Json @('route','-Type','implement','-Class','routine')
      Assert ($r.provider -eq 'fakelocal' -and $r.model -eq 'fake-local') 'local provider not used for first routine attempt'
      $r = Cli-Json @('route','-Type','implement','-Class','routine','-Attempt','2')
      Assert ($r.provider -eq 'openai') 'retry did not return to OpenAI'
      Assert ((Cli-Json @('route','-Type','implement','-Class','normal')).provider -eq 'openai') 'local provider used beyond routine work'
      # Installed but its local server does not answer (port 9 is closed): not ready.
      $policy.providers.fakelocal.probeUrl = 'http://127.0.0.1:9/api/version'
      Write-Json $env:CCX_POLICY $policy
      Assert ((Cli-Json @('route','-Type','implement','-Class','routine')).provider -eq 'openai') 'unanswering local server still routed'
    } finally { $env:PATH = $oldPath; Remove-Item Env:CCX_TEST_CLOUD_KEY -ErrorAction SilentlyContinue }
  }
  Case 'Mythos fallback and available test policy' {
    $r = Cli-Json @('route','-Type','implement','-Class','exceptional','-RequestMythos')
    Assert ($r.agent -eq 'claude' -and $r.effort -eq 'max') 'unavailable Mythos fallback differs'
    $policy.models.mythos.available = $true
    $policy.models.mythos.agent = 'synthetic-mythos'
    $policy.models.mythos.model = 'synthetic-model'
    Write-Json $env:CCX_POLICY $policy
    $r = Cli-Json @('route','-Type','implement','-Class','exceptional','-RequestMythos')
    Assert ($r.route -eq 'mythos' -and $r.permissionLevel -eq 'L0' -and $r.model -eq 'synthetic-model') 'available Mythos was not constrained by policy'
  }
  Case 'catalog fallback, missing catalog and unreadable catalog' {
    $catalog = Join-Path $env:CODEX_HOME $policy.models.codex.catalogFile
    $classModel = $policy.classes.normal.codexModel
    Write-Json $catalog @{ models = @(@{slug=$classModel}, @{slug=$policy.models.codex.default}) }
    Assert ((Cli-Json @('route','-Type','implement')).model -eq $classModel) 'class model ignored'
    Assert ((Cli-Json @('route','-Type','implement','-Class','complex')).model -eq $policy.models.codex.default) 'complex work did not use the default model'
    $last = @($policy.models.codex.fallbacks)[-1]
    Write-Json $catalog @{ models = @(@{slug=$last}) }
    Assert ((Cli-Json @('route','-Type','implement')).model -eq $last) 'catalog fallback ignored'
    Remove-Item -LiteralPath $catalog
    Assert ((Cli-Json @('route','-Type','implement')).model -eq $classModel) 'missing catalog did not retain the preferred model'
    Write-Utf8File $catalog '{bad json'
    Assert ((Cli-Json @('route','-Type','implement')).model -eq $classModel) 'invalid catalog did not retain the preferred model'
  }
  Case 'adaptive downgrade follows successful done samples' {
    foreach ($i in 1..$policy.adaptive.minSamples) {
      Write-CcxTelemetry -Record @{kind='task-done';type='implement';agent='codex';effort='medium';accepted=$true;firstTry=$true;tokens=@{input=100;cached=20;output=10}} | Out-Null
    }
    $r = Cli-Json @('route','-Type','implement','-Class','normal')
    Assert ($r.effort -eq 'low') 'successful telemetry did not downgrade effort'
    Assert (($r.reasons -join ' ') -match '3|100|1\.0') 'adaptive reason lacks sample evidence'
  }
  Case 'adaptive upgrade follows failed dispatches and explicit escalation wins' {
    foreach ($i in 1..$policy.adaptive.minSamples) {
      # Usage-limit exits must never count as model failures.
      Write-CcxTelemetry -Record @{kind='dispatch';type='implement';agent='codex';effort='medium';exit=4;status='NONE';tokens=@{input=0;cached=0;output=0}} | Out-Null
    }
    Assert ((Cli-Json @('route','-Type','implement','-Class','normal')).effort -eq 'medium') 'usage-limit exits upgraded effort'
    foreach ($i in 1..$policy.adaptive.minSamples) {
      Write-CcxTelemetry -Record @{kind='dispatch';type='implement';agent='codex';effort='medium';exit=1;exitCode=1;status='FAILED';tokens=@{input=100;cached=20;output=10}} | Out-Null
    }
    Assert ((Cli-Json @('route','-Type','implement','-Class','normal')).effort -eq 'high') 'failed telemetry did not upgrade effort'
    Assert ((Cli-Json @('route','-Type','implement','-Class','normal','-Attempt','2')).effort -eq 'high') 'adaptive routing exceeded class maximum'
    $stats = @(Cli-Json @('stats') | Where-Object { $_.type -eq 'implement' -and $_.agent -eq 'codex' -and $_.effort -eq 'medium' })
    Assert ($stats.Count -eq 1) 'synthetic stats group missing or duplicated'
    Assert ($stats[0].dispatches -eq $policy.adaptive.minSamples) 'stats dispatch count differs from synthetic records'
    Assert ($stats[0].failures -eq $policy.adaptive.minSamples) 'stats failure count differs from synthetic records'
    Assert ($stats[0].meanEffectiveTokens -eq 90) 'stats effective tokens did not subtract cached input'
  }
  Case 'L2 allowed and L3 audited' {
    Check-Code (Run-Cli @('gate','-Action','test')) 0
    Check-Code (Run-Cli @('gate','-Action','local-commit','-Target','synthetic')) 0
    $history = [IO.File]::ReadAllText((Join-Path $env:CCX_STATE_DIR 'history.jsonl'))
    Assert ($history -match 'local-commit') 'L3 audit absent'
  }
  Case 'L4 approval dedup, chat provenance and single use' {
    $id = Pending-Id 'push' 'synthetic-origin'
    Assert ((Pending-Id 'push' 'synthetic-origin') -eq $id) 'pending approval not reused'
    Assert (@((Get-CcxState).notifications | Where-Object { -not $_.ack }).Count -eq 1) 'approval notification duplicated'
    Check-Code (Run-Cli @('approve','-Id',$id,'-Chat','-Quote','I approve this synthetic push')) 0
    $approval = (Get-CcxState).approvals[$id]
    Assert ($approval.provenance -eq 'chat' -and $approval.expires) 'approval provenance or expiry missing'
    $r = Run-Cli @('gate','-Action','push','-Target','synthetic-origin')
    Check-Code $r 0
    Assert ($r.Stdout -match "APPROVED $id") 'consumed approval message missing'
    Assert ((Get-CcxState).approvals[$id].status -eq 'used') 'approval not consumed'
    Assert ((Pending-Id 'push' 'synthetic-origin') -ne $id) 'used approval reused'
    Check-Code (Run-Cli @('approve','-Id',$id,'-Chat','-Quote','repeat')) 11
  }
  Case 'L5 chat refusal, redirected console refusal, missing quote and denial' {
    $id = Pending-Id 'force-push' 'synthetic-origin'
    $r = Run-Cli @('approve','-Id',$id,'-Chat','-Quote','Synthetic request')
    Check-Code $r 12
    Assert ($r.Stdout -match 'L5 needs interactive approval') 'L5 refusal message missing'
    Check-Code (Run-Cli @('approve','-Id',$id)) 12
    $l4 = Pending-Id 'publish' 'synthetic-page'
    $r = Run-Cli @('approve','-Id',$l4,'-Chat')
    Assert ($r.Code -ne 0) 'chat approval accepted without a quote'
    Check-Code (Run-Cli @('deny','-Id',$l4)) 0
    Assert ((Get-CcxState).approvals[$l4].status -eq 'denied') 'deny did not persist'
    Check-Code (Run-Cli @('approve','-Id',$l4,'-Chat','-Quote','late')) 11
    Check-Code (Run-Cli @('approve','-Id','A-9999','-Chat','-Quote','missing')) 11
  }
  Case 'unknown action fails closed and expired approval cannot authorize' {
    $id = Pending-Id 'unknown-action' 'synthetic-target'
    Assert ((Get-CcxState).approvals[$id].level -eq 'L4') 'unknown action did not fail closed'
    Check-Code (Run-Cli @('approve','-Id',$id,'-Chat','-Quote','Synthetic approval')) 0
    Invoke-CcxLocked { param($state) $state.approvals[$id].expires = [DateTime]::UtcNow.AddMinutes(-1).ToString('yyyy-MM-ddTHH:mm:ssZ') } | Out-Null
    Assert ((Pending-Id 'unknown-action' 'synthetic-target') -ne $id) 'expired approval authorized action'
    Assert ((Get-CcxState).approvals[$id].status -eq 'expired') 'expired approval not marked'
  }
  Case 'event dedup window, JSON object validation and notification acknowledgement' {
    $one = Cli-Json @('event','add','-Type','user','-Key','same','-Data','{"value":1}')
    $two = Cli-Json @('event','add','-Type','user','-Key','same','-Data','{"value":2}')
    Assert ($one.id -eq $two.id -and $two.duplicate) 'event dedup failed'
    Assert (@((Get-CcxState).eventQueue).Count -eq 1) 'dedup appended an event'
    Check-Code (Run-Cli @('event','add','-Type','user','-Data','[1,2]')) 2
    $policy.runtime.dedupWindowMinutes = 0
    Write-Json $env:CCX_POLICY $policy
    $three = Cli-Json @('event','add','-Type','user','-Key','same')
    Assert ($three.id -ne $one.id) 'expired event key did not permit new event'
    Invoke-CcxLocked {
      param($state)
      Add-CcxNotification -State $state -Level info -Text 'first' -Key 'notice' | Out-Null
      Add-CcxNotification -State $state -Level info -Text 'second' -Key 'notice' | Out-Null
    } | Out-Null
    Assert (@((Get-CcxState).notifications).Count -eq 1) 'unread notification not deduplicated'
    Check-Code (Run-Cli @('ack','-Id','all')) 0
    Assert (@((Get-CcxState).notifications | Where-Object { -not $_.ack }).Count -eq 0) 'ack left unread notification'
  }
  Case 'all secret patterns redact, metadata-only scanning and truncation' {
    $samples = @(
      ('-----BEGIN ' + 'PRIVATE KEY-----'),
      ('AK' + 'IA' + ('A' * 16)),
      ('gh' + 'p_' + ('a' * 36)),
      ('github' + '_pat_' + ('a' * 40)),
      ('sk' + '-ant-' + ('a' * 24)),
      ('s' + 'k-' + ('a' * 24)),
      ('xo' + 'xb-' + ('a' * 16)),
      ('AI' + 'za' + ('a' * 35)),
      ('ey' + 'J' + ('a' * 12) + '.ey' + 'J' + ('b' * 12) + '.' + ('c' * 12)),
      ('pass' + 'word=' + ('a' * 12))
    )
    for ($i = 0; $i -lt $samples.Count; $i++) {
      Assert ((Protect-CcxText $samples[$i]) -eq '[REDACTED]') "redaction pattern $i failed"
      $hits = @(Find-CcxSecrets -Text $samples[$i])
      Assert ($hits.Count -gt 0 -and $hits[0].patternIndex -eq $i -and $hits[0].line -eq 1) "secret metadata $i incorrect"
      Assert (($json.Serialize($hits)) -notlike ('*' + $samples[$i] + '*')) "scanner exposed pattern $i"
    }
    # CCX-4 F1: the whole PEM block goes, body included, terminated or cut off.
    $body = 'MIIEpAIBAAKCAQEA' + ('Q' * 40)
    $pem = 'before ' + '-----BEGIN ' + 'RSA PRIVATE KEY-----' + "`n$body`n" + '-----END ' + 'RSA PRIVATE KEY-----' + ' after'
    $red = Protect-CcxText $pem -Full
    Assert ($red -notmatch [regex]::Escape($body) -and $red -match '^before \[REDACTED\] after$') 'PEM key body leaked'
    Assert ((Protect-CcxText ('-----BEGIN ' + 'PRIVATE KEY-----' + "`n$body") -Full) -notmatch [regex]::Escape($body)) 'unterminated PEM body leaked'
    $cut = Protect-CcxText ('z' * ($policy.redaction.maxFieldChars + 100))
    Assert ($cut.Length -le $policy.redaction.maxFieldChars -and $cut.EndsWith('...')) 'truncation missing or over limit'
    Add-Task
    Check-Code (Run-Cli @('task','update','-Id','T1','-Note',$samples[1])) 0
    Write-CcxTelemetry -Record @{kind='synthetic';nested=@{value=$samples[2]}} | Out-Null
    Add-CcxHistory -Record @{kind='synthetic';note=$samples[3]} | Out-Null
    Add-CcxEvent -Type 'user' -Data @{note=$samples[4]} | Out-Null
    foreach ($file in @(Get-ChildItem -LiteralPath $env:CCX_STATE_DIR -File | Where-Object { $_.Name -match '\.(json|jsonl|bak)$' })) {
      $content = [IO.File]::ReadAllText($file.FullName)
      foreach ($sample in $samples) { Assert (-not $content.Contains($sample)) "secret persisted in $($file.Name)" }
    }
  }
  Case 'telemetry/history rotation and bounded state lists' {
    $policy.telemetry.maxBytes = 180
    $policy.state.historyMaxBytes = 180
    $policy.state.checkpointsMax = 2
    $policy.state.routingLogMax = 2
    Write-Json $env:CCX_POLICY $policy
    foreach ($i in 1..5) {
      Write-CcxTelemetry -Record @{kind='synthetic';note=('x' * 100);number=$i} | Out-Null
      Add-CcxHistory -Record @{kind='synthetic';note=('x' * 100);number=$i} | Out-Null
    }
    foreach ($name in @('telemetry.1.jsonl','history.1.jsonl')) {
      Assert (Test-Path -LiteralPath (Join-Path $env:CCX_STATE_DIR $name)) "$name rotation absent"
      foreach ($line in [IO.File]::ReadAllLines((Join-Path $env:CCX_STATE_DIR $name))) { $null = $json.DeserializeObject($line) }
    }
    Add-Task
    foreach ($i in 1..3) {
      Check-Code (Run-Cli @('task','update','-Id','T1','-Note',"bounded-$i")) 0
      $null = Cli-Json @('route','-Type','implement')
    }
    Assert (@((Get-TestTask).checkpoints).Count -eq 2) 'checkpoint bound ignored'
    Assert (@((Get-CcxState).routingLog).Count -eq 2) 'routing log bound ignored'
    Assert ((Get-TestTask).checkpoints[-1].note -eq 'bounded-3') 'oldest instead of newest checkpoint retained'
  }
  Case 'fingerprint tracks owned files, missing files and stays stable across commit' {
    Add-Task 'T1' 'src/,missing.txt'
    $task = Get-TestTask
    $first = Get-CcxFingerprint -Task $task -Root $repo
    Write-Utf8File (Join-Path $repo 'src/new.txt') 'new'
    $second = Get-CcxFingerprint -Task $task -Root $repo
    Assert ($first -ne $second) 'new owned file did not alter fingerprint'
    Run-Git @('add','src/new.txt')
    Run-Git @('-c','core.hooksPath=NUL','commit','-qm','commit owned content')
    Assert ((Get-CcxFingerprint -Task $task -Root $repo) -eq $second) 'commit changed content fingerprint'
    Write-Utf8File (Join-Path $repo 'unowned.txt') 'unowned'
    Assert ((Get-CcxFingerprint -Task $task -Root $repo) -eq $second) 'unowned content changed fingerprint'
    Write-Utf8File (Join-Path $repo 'missing.txt') 'now exists'
    Assert ((Get-CcxFingerprint -Task $task -Root $repo) -ne $second) 'owned missing marker not tracked'
  }
  Case 'rename records both paths and quick checks catch parse, JSON, secrets and scope' {
    Add-Task
    Check-Code (Run-Cli @('task','start','-Id','T1')) 0
    Run-Git @('mv','src/one.txt','src/renamed.txt')
    $changed = @(Get-CcxChangedPaths -Root $repo)
    Assert ($changed -contains 'src/one.txt' -and $changed -contains 'src/renamed.txt') 'rename lost a path'
    Write-Utf8File (Join-Path $repo 'src/broken.ps1') 'function Broken {'
    Write-Utf8File (Join-Path $repo 'src/broken.json') '{ broken'
    Write-Utf8File (Join-Path $repo 'src/sample.txt') ('gh' + 'p_' + ('a' * 36))
    Write-Utf8File (Join-Path $repo 'outside.txt') 'scope violation'
    $check = Invoke-CcxQuickChecks -Task (Get-TestTask) -Root $repo
    Assert (-not $check.pass) 'bad files passed quick checks'
    foreach ($name in @('parse','json','secrets','scope')) {
      Assert (@($check.stages | Where-Object { $_.name -eq $name -and $_.result -eq 'FAIL' }).Count -eq 1) "$name failure missing"
    }
    Write-Utf8File (Join-Path $repo 'src/broken.ps1') 'function Fixed { return 1 }'
    Write-Utf8File (Join-Path $repo 'src/broken.json') '{}'
    Write-Utf8File (Join-Path $repo 'src/sample.txt') 'safe fixture'
    Remove-Item -LiteralPath (Join-Path $repo 'outside.txt')
    Assert ((Invoke-CcxQuickChecks -Task (Get-TestTask) -Root $repo).pass) 'repaired quick checks still fail'
  }
  Case 'invalid policy refuses unknown effort, action level and nonnumeric budget' {
    # AGY-LANES-2 (Codex review): model slugs must be plain strings; per-job maps name real classes and never verify/review.
    foreach ($mutation in @('effort','level','budget','gate','ledger','ledger-path','slug-bool','slug-number','slug-array','slug-newline','slug-class','slug-verify','slug-backup')) {
      $bad = Read-Json $sourcePolicy
      switch ($mutation) {
        'effort' { $bad.classes.normal.effort.codex.base = 'invalid' }
        'level' { $bad.permissions.actions.read = 'invalid' }
        'budget' { $bad.classes.normal.budget.maxDispatches = 'invalid' }
        'gate' { $bad.taskTypes['media-generate'].gates = @('unknown-action') }
        'ledger' { $bad.taskTypes['media-generate'].ledger = 'media-out/higgsfield' }
        'ledger-path' { $bad.taskTypes['media-generate'].ledger = '../outside/' }
        'slug-bool' { $bad.taskTypes['source-research'].geminiModels = @{ complex = $true } }
        'slug-number' { $bad.classes.normal.geminiModel = 4 }
        'slug-array' { $bad.taskTypes['source-research'].geminiModels = @{ complex = @('gemini-4-neon-high') } }
        'slug-newline' { $bad.classes.normal.geminiModel = "gemini-4-neon-medium`n" }
        'slug-class' { $bad.taskTypes['source-research'].geminiModels = @{ huge = 'gemini-4-neon-high' } }
        'slug-verify' { $bad.taskTypes['verify'].geminiModels = @{ complex = 'claude-opus-5-5-high' } }
        'slug-backup' { $bad.models.claude.headless.antigravityModel = 'gemini-4-neon-high' }
      }
      Write-Json $env:CCX_POLICY $bad
      $r = Run-Cli @('route','-Type','implement')
      Check-Code $r 1
      Assert (($r.Stdout + $r.Stderr) -match '(?i)policy|effort|level|budget|invalid') "policy failure diagnostic missing ($mutation)"
    }
  }
  Case 'routing still returns JSON when telemetry storage cannot be created' {
    $unwritable = Join-Path (Split-Path $env:CCX_POLICY -Parent) 'not-a-directory'
    Write-Utf8File $unwritable 'blocks directory creation'
    $env:CCX_STATE_DIR = Join-Path $unwritable 'state'
    $r = Run-Cli @('route','-Type','implement','-Json')
    Check-Code $r 0
    $decision = $json.DeserializeObject($r.Stdout)
    Assert ($decision.route -eq 'worker') 'route failed when log unavailable'
    Assert ($r.Stderr -match '(?i)warn|log|writ') 'failed log write produced no warning'
  }
  Case 'privacy excludes, named defaults, owner routing and escalation' {
    $policy.privacy.excludePaths = @('private-data/')
    Write-Json $env:CCX_POLICY $policy
    Check-Code (Run-Cli @('task','add','-Id','P1','-Title','Private','-Type','implement','-Class','normal','-Risk','low','-Owner','codex','-Owns','private-data/notes.txt')) 2
    Check-Code (Run-Cli @('task','add','-Id','P2','-Title','Private dir','-Type','implement','-Class','normal','-Risk','low','-Owner','codex','-Owns','Private-Data/')) 2
    [void][IO.Directory]::CreateDirectory((Join-Path $repo 'private-data'))
    Write-Utf8File (Join-Path $repo 'private-data/notes.txt') 'private'
    Write-Utf8File (Join-Path $repo 'visible.txt') 'visible'
    $changed = @(Get-CcxChangedPaths -Root $repo)
    Assert ($changed -contains 'visible.txt') 'visible change missing'
    Assert (@($changed | Where-Object { $_ -like 'private-data*' }).Count -eq 0) 'excluded path was listed'
    $r = Cli-Json @('route','-Type','implement')
    Assert ($r.class -eq $policy.defaults.class -and $r.risk -eq $policy.defaults.risk) 'named defaults not applied'
    Check-Code (Run-Cli @('task','add','-Id','C1','-Title','Claude work','-Type','implement','-Class','normal','-Risk','low','-Owner','claude','-Owns','src/c1.txt')) 0
    $r = Cli-Json @('route','-TaskId','C1')
    Assert ($r.agent -eq 'claude' -and $r.model -eq $policy.models.claude.lead -and -not $r.codexRole) 'task owner did not choose the agent'
    $started = Start-CcxTask -Id 'C1'
    Assert ($started.status -eq 'active' -and (Get-TestTask 'C1').baselineDirty -contains 'visible.txt') 'Start-CcxTask did not start the task with its baseline'
    Add-Task 'E1' 'src/e1.txt' 'normal'
    Invoke-CcxLocked { param($state) $state.tasks.E1.dispatches = 3 } | Out-Null
    Assert ((Cli-Json @('route','-TaskId','E1')).route -eq 'premium') 'retry cap did not escalate'
    Check-Code (Run-Cli @('task','escalate','-Id','E1')) 2
    Check-Code (Run-Cli @('task','escalate','-Id','E1','-Reason','Codex failed three times')) 0
    $task = Get-TestTask 'E1'
    Assert ($task.owner -eq 'claude' -and $task.modelEscalations -eq 1 -and $task.attemptBase -eq 3) 'escalation not recorded'
    $r = Cli-Json @('route','-TaskId','E1')
    Assert ($r.route -eq 'worker' -and $r.agent -eq 'claude' -and $r.attempt -eq 1 -and $r.effort -eq $policy.classes.normal.effort.claude.max) 'escalated task routed wrongly'
    $r = Run-Cli @('task','escalate','-Id','E1','-Reason','Second escalation')
    Check-Code $r 8
    Assert ($r.Stdout -match 'ESCALATION CAP REACHED') 'escalation cap message missing'
  }
  Case 'an earlier owner whose turn changed the files may not review after a takeover; one that changed nothing may' {
    foreach ($id in 'TK1','TK2') {
      Check-Code (Run-Cli @('task','add','-Id',$id,'-Title','Takeover','-Type','implement','-Class','normal','-Risk','low','-Owner','codex','-Owns',"$($id.ToLowerInvariant())/")) 0
    }
    Check-Code (Run-Cli @('task','start','-Id','TK2')) 0 # TK1 is never started, as in a chat.
    # TK1: Codex wrote, then hit its limit. TK2: Codex hit its limit before it wrote anything.
    [void][IO.Directory]::CreateDirectory((Join-Path $repo 'tk1')); [IO.File]::WriteAllText((Join-Path $repo 'tk1/a.txt'), 'half')
    foreach ($id in 'TK1','TK2') { Check-Code (Run-Cli @('task','update','-Id',$id,'-Owner','claude')) 0 }
    $r = Run-Cli @('task','review','-Id','TK1','-Result','pass','-By','codex')
    Check-Code $r 2
    Assert ($r.Stdout -match 'files changed while codex owned it') 'the earlier author was not named'
    Check-Code (Run-Cli @('task','review','-Id','TK1','-Result','pass','-By','codex','-Kind','verifier')) 2
    Check-Code (Run-Cli @('task','review','-Id','TK2','-Result','pass','-By','codex')) 0
    # Handing it back does not wash the mark off, and a row that slipped in does not close the task.
    [IO.File]::WriteAllText((Join-Path $repo 'tk1/a.txt'), 'whole')
    Check-Code (Run-Cli @('task','update','-Id','TK1','-Owner','gemini')) 0
    Assert (((Get-TestTask 'TK1').authors -join ',') -eq 'codex,claude') 'the authors were not kept'
    Invoke-CcxLocked { param($state) $state.tasks.TK1.reviews = @(@{ by='codex'; kind='review'; result='pass' }) } | Out-Null
    Set-Verification 'TK1'
    $r = Run-Cli @('task','done','-Id','TK1')
    Check-Code $r 8
    Assert ($r.Stdout -match 'cross-model-review') 'an author''s review closed the task'
    # The launcher asks the same guard, so it does not start a review by Antigravity that ccx would refuse afterwards.
    [IO.File]::WriteAllText((Join-Path $repo 'tk1/a.txt'), 'more')
    Check-Code (Run-Cli @('task','update','-Id','TK1','-Owner','claude')) 0
    Assert ((Get-CcxGeminiReviewBlock (Get-TestTask 'TK1')) -match 'part of this task') 'Gemini could be sent to review what it wrote as an earlier owner'
  }
  Case 'an owner whose run is still going at the handover is an author, whatever the files say yet (Codex review)' {
    foreach ($id in 'TK9','TK10','TK11') { Check-Code (Run-Cli @('task','add','-Id',$id,'-Title','Takeover','-Type','implement','-Class','normal','-Risk','low','-Owner','codex','-Owns',"$($id.ToLowerInvariant())/")) 0 }
    Invoke-CcxLocked { param($state)
      $state.tasks.TK9.writing = @{ run1 = 'codex' } # A read-only check that started during the write run has replaced lastDispatch.
      $state.tasks.TK9.lastDispatch = @{ role='verify'; provider='openai'; startedAt=(Get-CcxNow) }
      $state.tasks.TK10.lastDispatch = @{ role='implement'; provider='openai'; startedAt=(Get-CcxNow); endedAt=(Get-CcxNow); exit=4 }
      $state.tasks.TK11.lastDispatch = @{ role='implement'; provider='openai'; startedAt=(Get-CcxNow) } # Started by a version without marks.
    } | Out-Null
    foreach ($id in 'TK9','TK10','TK11') { Check-Code (Run-Cli @('task','update','-Id',$id,'-Owner','claude')) 0 }
    Assert (((Get-TestTask 'TK11').authors -join ',') -eq 'codex') 'a write run that started before there were marks was forgotten'
    Check-Code (Run-Cli @('task','review','-Id','TK9','-Result','pass','-By','codex')) 2
    Check-Code (Run-Cli @('task','update','-Id','TK9','-Owner','gemini')) 0
    Assert (((Get-TestTask 'TK9').authors -join ',') -eq 'codex') 'an owner in between counts for a run it did not start'
    Check-Code (Run-Cli @('task','review','-Id','TK10','-Result','pass','-By','codex')) 0
  }
  Case 'work before the start and in a folder Git ignores has an author too; only when all three wrote may the user stand in for the verifier' {
    Check-Code (Run-Cli @('task','add','-Id','TK4','-Title','Takeover','-Type','implement','-Class','normal','-Risk','low','-Owner','claude','-Owns','tk4/')) 0
    [void][IO.Directory]::CreateDirectory((Join-Path $repo 'tk4')); [IO.File]::WriteAllText((Join-Path $repo 'tk4/a.txt'), 'one')
    Check-Code (Run-Cli @('task','start','-Id','TK4')) 0
    Check-Code (Run-Cli @('task','update','-Id','TK4','-Owner','codex')) 0
    Check-Code (Run-Cli @('task','review','-Id','TK4','-Result','pass','-By','claude')) 2
    foreach ($id in 'TK5','TK6') { Check-Code (Run-Cli @('task','add','-Id',$id,'-Title','Takeover','-Type','docs','-Class','normal','-Risk','low','-Owner','codex','-Owns',"ignored/$($id.ToLowerInvariant())/")) 0 }
    [void][IO.Directory]::CreateDirectory((Join-Path $repo 'ignored/tk5')); [IO.File]::WriteAllText((Join-Path $repo 'ignored/tk5/film.txt'), 'film')
    foreach ($id in 'TK5','TK6') { Check-Code (Run-Cli @('task','update','-Id',$id,'-Owner','claude')) 0 }
    Check-Code (Run-Cli @('task','review','-Id','TK5','-Result','pass','-By','codex')) 2
    Check-Code (Run-Cli @('task','review','-Id','TK6','-Result','pass','-By','codex')) 0

    Check-Code (Run-Cli @('task','add','-Id','TK8','-Title','Takeover','-Type','implement','-Class','complex','-Risk','low','-Owner','codex','-Owns','tk8/')) 0
    Check-Code (Run-Cli @('task','start','-Id','TK8')) 0
    [void][IO.Directory]::CreateDirectory((Join-Path $repo 'tk8'))
    foreach ($next in 'claude','gemini') { [IO.File]::WriteAllText((Join-Path $repo 'tk8/a.txt'), $next); Check-Code (Run-Cli @('task','update','-Id','TK8','-Owner',$next)) 0
      if ($next -eq 'claude') {
        $id = Pending-Id 'task-accept' 'TK8'
        Check-Code (Run-Cli @('approve','-Id',$id,'-Chat','-Quote','Approve synthetic task TK8')) 0
        Set-Verification 'TK8'
        $r = Run-Cli @('task','done','-Id','TK8'); Check-Code $r 8
        Assert ($r.Stdout -match 'independent-verifier') 'the user stood in although Gemini was free to verify'
      } }
    Set-Verification 'TK8'
    Check-Code (Run-Cli @('task','done','-Id','TK8')) 8 # That yes was for the files as Claude left them.
    $id = Pending-Id 'task-accept' 'TK8'
    Check-Code (Run-Cli @('approve','-Id',$id,'-Chat','-Quote','Approve synthetic task TK8 again')) 0
    Check-Code (Run-Cli @('task','done','-Id','TK8')) 0
  }
  Case 'human task-accept stands in for an unavailable cross-model review' {
    Add-Task
    Set-Verification
    Check-Code (Run-Cli @('task','done','-Id','T1')) 8
    $id = Pending-Id 'task-accept' 'T1'
    Check-Code (Run-Cli @('approve','-Id',$id,'-Chat','-Quote','Let Claude finish it as codex hit its limits')) 0
    Check-Code (Run-Cli @('task','done','-Id','T1')) 0
  }
  Case 'a task-accept ends when the files change: before the yes, after it, after its use, and one from before fingerprints (ACCEPT-1)' {
    Add-Task
    $file = Join-Path $script:repo 'src/accept.txt'
    Write-Utf8File $file 'one'
    $first = Pending-Id 'task-accept' 'T1'
    Assert ((Pending-Id 'task-accept' 'T1') -eq $first) 'asking twice for the same files made a second question'
    Write-Utf8File $file 'two'
    $second = Pending-Id 'task-accept' 'T1'
    Assert ($second -ne $first) 'the question for the old files was used for the new ones'
    Check-Code (Run-Cli @('approve','-Id',$first,'-Chat','-Quote','Approve synthetic task T1')) 11
    Check-Code (Run-Cli @('approve','-Id',$second,'-Chat','-Quote','Approve synthetic task T1')) 0
    Write-Utf8File $file 'three'
    Set-Verification
    $r = Run-Cli @('task','done','-Id','T1'); Check-Code $r 8
    Assert ($r.Stdout -match 'cross-model-review' -and $r.Stdout -match 'yes was for older files') 'an old yes counted for new files, or the reason is missing'
    Write-Utf8File $file 'two'
    Check-Code (Run-Cli @('gate','-Action','task-accept','-Target','T1')) 0 # The very files the yes was for: it is used now.
    Write-Utf8File $file 'four'
    Set-Verification
    Check-Code (Run-Cli @('task','done','-Id','T1')) 8
    $third = Pending-Id 'task-accept' 'T1'
    Check-Code (Run-Cli @('approve','-Id',$third,'-Chat','-Quote','Approve synthetic task T1')) 0
    Invoke-CcxLocked { param($state) $state.approvals[$third].Remove('fingerprint') | Out-Null } | Out-Null
    Check-Code (Run-Cli @('task','done','-Id','T1')) 8
    $fourth = Pending-Id 'task-accept' 'T1'
    Check-Code (Run-Cli @('approve','-Id',$fourth,'-Chat','-Quote','Approve synthetic task T1')) 0
    Write-Utf8File (Join-Path $script:repo 'elsewhere.txt') 'not a file of this task'
    Check-Code (Run-Cli @('task','done','-Id','T1')) 0
    Check-Code (Run-Cli @('gate','-Action','task-accept','-Target','NOPE')) 2
  }
  Case 'a task-accept sees ignored folders by content, inside a normal folder too, and approve refuses files nobody was shown (ACCEPT-1)' {
    [IO.File]::AppendAllText((Join-Path $script:repo '.git/info/exclude'), "__pycache__/`nnode_modules/`n")
    $write = { param($path, $text) $full = Join-Path $script:repo $path; [void][IO.Directory]::CreateDirectory((Split-Path $full)); Write-Utf8File $full $text }
    # Task, what it owns, the file that changes with its old size and time, and whether the yes must end.
    foreach ($job in @('T1','ignored/t1/','ignored/t1/film.mp4',8), @('T2','ignored/t2/','ignored/t2/node_modules/a.js',8), @('T3','part3/','part3/ignored/film.mp4',8), @('T4','part4/','part4/__pycache__/a.pyc',0)) {
      & $write ($job[1] + 'notes.txt') 'notes'
      & $write $job[2] 'version one'
      Add-Task $job[0] $job[1]
      $id = Pending-Id 'task-accept' $job[0]
      Check-Code (Run-Cli @('approve','-Id',$id,'-Chat','-Quote','Approve synthetic film')) 0
      $full = Join-Path $script:repo $job[2]; $date = [IO.File]::GetLastWriteTimeUtc($full)
      & $write $job[2] 'version two'; [IO.File]::SetLastWriteTimeUtc($full, $date)
      Set-Verification $job[0]
      if (-not $job[3]) { Check-Code (Run-Cli @('gate','-Action','task-accept','-Target',$job[0])) 0 } # Used by the gate, a yes still counts for the same files.
      $r = Run-Cli @('task','done','-Id',$job[0])
      Assert ($r.Code -eq $job[3]) "$($job[2]): exit $($r.Code), expected $($job[3]): $($r.Stdout)"
    }
    # A push approval is not about a task's files: it outlives a change and works once.
    $push = Pending-Id 'push' 'synthetic-branch'
    Check-Code (Run-Cli @('approve','-Id',$push,'-Chat','-Quote','Approve synthetic push')) 0
    & $write 'part4/notes.txt' 'changed after the yes to the push'
    Check-Code (Run-Cli @('gate','-Action','push','-Target','synthetic-branch')) 0
    Check-Code (Run-Cli @('gate','-Action','push','-Target','synthetic-branch')) 10
    # No new question in between: approve itself must refuse, and the same question counts again for the files it showed.
    & $write 'part5/a.txt' 'shown'
    Add-Task 'T5' 'part5/'
    $asked = Pending-Id 'task-accept' 'T5'
    & $write 'part5/a.txt' 'not shown'
    Check-Code (Run-Cli @('approve','-Id',$asked,'-Chat','-Quote','Approve synthetic task T5')) 11
    & $write 'part5/a.txt' 'shown'
    Check-Code (Run-Cli @('approve','-Id',$asked,'-Chat','-Quote','Approve synthetic task T5')) 0
  }
  Case 'a task-accept refuses a Git repository inside an owned folder (ACCEPT-1)' {
    Add-Task 'T1' 'src/'
    $inner = Join-Path $script:repo 'src/inner'; [void][IO.Directory]::CreateDirectory($inner)
    & $git -C $inner init -q | Out-Null; Write-Utf8File (Join-Path $inner 'a.txt') 'x'
    $r = Run-Cli @('gate','-Action','task-accept','-Target','T1'); Check-Code $r 2
    Assert (($r.Stdout + $r.Stderr) -match 'repository inside') 'the refusal does not name its reason'
    # A folder that takes the place of a tracked file is no repository: its files count, and nothing is refused.
    $task = @{ owns = @('swap/') }; $item = Join-Path $script:repo 'swap/item'
    [void][IO.Directory]::CreateDirectory((Split-Path $item)); Write-Utf8File $item 'a file'; & $git -C $script:repo add swap | Out-Null
    $before = Get-CcxFingerprint -Task $task -Root $script:repo
    [IO.File]::Delete($item); [void][IO.Directory]::CreateDirectory($item); Write-Utf8File (Join-Path $item 'a.txt') 'one'
    $one = Get-CcxFingerprint -Task $task -Root $script:repo; Write-Utf8File (Join-Path $item 'a.txt') 'two'
    Assert ($before -ne $one -and $one -ne (Get-CcxFingerprint -Task $task -Root $script:repo)) 'a folder in the place of a file is not seen'
    # A submodule is one entry in Git's index: files in its folder are unseen, with or without its .git marker.
    $task = @{ owns = @('sub/') }; $module = Join-Path $script:repo 'sub/module'; [void][IO.Directory]::CreateDirectory($module)
    & $git -C $script:repo update-index --add --cacheinfo "160000,$('1' * 40),sub/module" | Out-Null
    $null = Get-CcxFingerprint -Task $task -Root $script:repo # Empty, not fetched yet: nothing to miss.
    Write-Utf8File (Join-Path $module 'a.txt') 'unseen'
    $refused = try { $null = Get-CcxFingerprint -Task $task -Root $script:repo; $false } catch { $_.Exception.Message -match 'repository inside' }
    Assert $refused 'files in a submodule folder went unseen'
  }
  Case 'a task-accept sees a new film in a folder Git ignores, and a deletion counts once, not again at its commit (ACCEPT-1)' {
    Add-Task 'T1' 'ignored/film/'
    [void][IO.Directory]::CreateDirectory((Join-Path $script:repo 'ignored/film'))
    Write-Utf8File (Join-Path $script:repo 'ignored/film/a.mp4') 'one'
    $id = Pending-Id 'task-accept' 'T1'
    Check-Code (Run-Cli @('approve','-Id',$id,'-Chat','-Quote','Approve synthetic film')) 0
    Set-Verification
    Write-Utf8File (Join-Path $script:repo 'ignored/film/a.mp4') 'a new render'
    Check-Code (Run-Cli @('task','done','-Id','T1')) 8
    $id = Pending-Id 'task-accept' 'T1'
    Check-Code (Run-Cli @('approve','-Id',$id,'-Chat','-Quote','Approve synthetic film again')) 0
    Check-Code (Run-Cli @('task','done','-Id','T1')) 0
    $task = @{ owns = @('src/') }; $gone = Join-Path $script:repo 'src/gone.txt'
    Write-Utf8File $gone 'x'; & $git -C $script:repo add src/gone.txt | Out-Null; $with = Get-CcxFingerprint -Task $task -Root $script:repo
    [IO.File]::Delete($gone); $deleted = Get-CcxFingerprint -Task $task -Root $script:repo
    & $git -C $script:repo add -A src | Out-Null; $staged = Get-CcxFingerprint -Task $task -Root $script:repo
    Assert ($with -ne $deleted -and $deleted -eq $staged) 'a deletion is not seen, or counts again when it is staged'
  }
  Case 'verify scope names a missing baseline instead of listing unrelated files (CRU-AUDIT-F3b)' {
    # Older registrations had a baselines map with no entry for this checkout.
    Add-Task
    Add-Task 'T2' 'docs/'
    Invoke-CcxLocked { param($state)
      foreach ($id in 'T1','T2') { $state.tasks[$id].baselines = @{} }
    } | Out-Null
    Write-Utf8File (Join-Path $script:repo 'unrelated-dirty.txt') 'another task owns this'
    Check-Code (Run-Cli @('task','update','-Id','T1','-Status','active')) 0
    Assert (@((Get-TestTask).baselineDirty).Count -eq 0) 'fixture: update should not have taken a baseline'
    $r = Run-Cli @('verify','-TaskId','T1','-Stage','scope')
    Check-Code $r 1
    Assert ($r.Stdout -match 'ccx task start -Id T1') "missing-baseline hint absent: $($r.Stdout)"
    Assert ($r.Stdout -notmatch 'unrelated-dirty') 'scope listed an unrelated file instead of naming the missing baseline'
    Check-Code (Run-Cli @('task','start','-Id','T1')) 0
    Assert (@((Get-TestTask).baselineDirty) -contains 'unrelated-dirty.txt') 'task start did not baseline the unrelated file'
    Check-Code (Run-Cli @('verify','-TaskId','T1','-Stage','scope')) 0
    # A planned task that was never started gets the same hint.
    $planned = Run-Cli @('verify','-TaskId','T2','-Stage','scope')
    Check-Code $planned 1
    Assert ($planned.Stdout -match 'ccx task start -Id T2') 'planned task did not get the hint'
  }
  Case 'Gemini-led types add a non-owner review on every class, never remove one (GEMINI-PRIMARY)' {
    $p = $json.DeserializeObject([IO.File]::ReadAllText($sourcePolicy))  # the repo's real policy
    foreach ($type in 'implement','refactor','docs') {
      Assert ($p.taskTypes[$type].agent -eq 'gemini') "$type does not default to gemini"
      $routine = @(Get-CcxVerification $p 'routine' 'low' $type)
      $complex = @(Get-CcxVerification $p 'complex' 'low' $type)
      $critical = @(Get-CcxVerification $p 'critical' 'low' $type)
      Assert ($routine -contains 'cross-model-review' -and $routine -contains 'deterministic') "$type routine lacks a non-owner review: $($routine -join ',')"
      Assert ($complex -contains 'independent-verifier' -and $complex -contains 'cross-model-review') "$type complex lost a requirement: $($complex -join ',')"
      Assert ($critical -contains 'human-approval') "$type critical lost human approval: $($critical -join ',')"
    }
    # The existing replace meaning of a type's own list is unchanged, and other types gain nothing.
    Assert ((@(Get-CcxVerification $p 'complex' 'low' 'verify') -join ',') -eq 'deterministic,cross-model-review') 'verify type list changed'
    Assert ((@(Get-CcxVerification $p 'routine' 'low' 'source-research') -join ',') -eq 'deterministic') 'routine source-research gained a requirement'
  }
  Case 'a baseline taken in another checkout exempts nothing here (Gemini review 1.1)' {
    Add-Task
    $here = [IO.Path]::GetFullPath($repo).TrimEnd('\','/').ToLowerInvariant()
    Invoke-CcxLocked { param($state)
      # Started elsewhere, where leak.txt was already dirty; this checkout's own baseline is empty.
      $state.tasks.T1.baselines = @{ $here = @(); 'c:\elsewhere\other-checkout' = @('leak.txt') }
      $state.tasks.T1.baselineDirty = @('leak.txt')
    } | Out-Null
    Write-Utf8File (Join-Path $repo 'leak.txt') 'dirtied here after task add'
    Assert (@(Test-CcxScope -Task (Get-TestTask) -Root $repo) -contains 'leak.txt') 'another checkout''s baseline laundered leak.txt'
    [IO.File]::Delete((Join-Path $repo 'leak.txt'))
  }
  Case 'Registration fixes the scope baseline before first dispatch' {
    Write-Utf8File (Join-Path $repo 'before-add.txt') 'already dirty'
    Add-Task
    Assert ((Get-TestTask).status -eq 'planned') 'registration started the task'
    $scope = @('verify','-TaskId','T1','-Stage','scope')
    $r = Run-Cli $scope
    Assert ($r.Code -eq 0 -and $r.Stdout -match 'PASS scope') "pre-add dirt failed direct scope verify: $($r.Stdout) $($r.Stderr)"

    Write-Utf8File (Join-Path $repo 'after-add.txt') 'dirtied before the first start'
    foreach ($phase in 'planned','started','restarted') {
      if ($phase -ne 'planned') { Check-Code (Run-Cli @('task','start','-Id','T1')) 0 }
      $r = Run-Cli $scope
      Check-Code $r 1
      $stage = @((Get-TestTask).verification.stages | Where-Object { $_.name -eq 'scope' })
      Assert ($stage.Count -eq 1 -and $stage[0].result -eq 'FAIL' -and
        @($stage[0].details).Count -eq 1 -and $stage[0].details[0] -eq 'after-add.txt') "${phase}: expected scope to name only after-add.txt: $($r.Stdout)"
    }
    [IO.File]::Delete((Join-Path $repo 'after-add.txt'))
    $r = Run-Cli $scope
    Check-Code $r 0
    Assert ($r.Stdout -match 'PASS scope') 'pre-add dirt failed scope after restart'

  }
  Case 'Legacy registration without a baselines map names the missing baseline' {
    Add-Task 'LEGACY' 'docs/'
    Invoke-CcxLocked { param($state)
      $state.tasks.LEGACY.Remove('baselines')
      $state.tasks.LEGACY.baselineDirty = @()
    } | Out-Null
    Write-Utf8File (Join-Path $repo 'unrelated.txt') 'unrelated legacy dirt'
    $legacy = Run-Cli @('verify','-TaskId','LEGACY','-Stage','scope')
    Check-Code $legacy 1
    Assert ($legacy.Stdout -match 'ccx task start -Id LEGACY' -and $legacy.Stdout -notmatch 'unrelated\.txt') "missing legacy baseline diagnostic: $($legacy.Stdout)"
  }
  Case 'stale scan ignores the missing worktree of a finished task' {
    # A done or abandoned task keeps its old worktree path; once that folder is removed, every tick
    # used to raise a "worktree is missing" warning nobody can act on. Open tasks are still flagged.
    . (Join-Path (Split-Path $core) 'ccx-ops.ps1')
    Add-Task
    Add-Task 'T2' 'docs/'
    Add-Task 'T3' 'lib/'
    $gone = Join-Path $script:repo 'removed-worktree'
    Invoke-CcxLocked { param($state)
      foreach ($id in 'T1','T2','T3') { $state.tasks[$id].worktree = $gone }
      $state.tasks.T1.status = 'done'; $state.tasks.T2.status = 'abandoned'; $state.tasks.T3.status = 'blocked'
    } | Out-Null
    Invoke-CcxLocked { param($state) Invoke-CcxStaleScan $state } | Out-Null
    $flagged = @((Get-CcxState).notifications | Where-Object { $_.text -match 'worktree is missing' } | ForEach-Object { $_.taskId })
    Assert (-not ($flagged -contains 'T1' -or $flagged -contains 'T2')) "finished task flagged: $($flagged -join ',')"
    Assert ($flagged -contains 'T3') 'open task with a missing worktree was not flagged'
  }
  Case 'source files parse and use UTF-8 without BOM' {
    foreach ($path in @($cli,$core,$PSCommandPath)) {
      $tokens = $null; $errors = $null
      $null = [Management.Automation.Language.Parser]::ParseFile($path,[ref]$tokens,[ref]$errors)
      Assert ($errors.Count -eq 0) "parse errors in $path"
      $bytes = [IO.File]::ReadAllBytes($path)
      Assert (-not ($bytes.Length -ge 3 -and $bytes[0] -eq 239 -and $bytes[1] -eq 187 -and $bytes[2] -eq 191)) "UTF-8 BOM in $path"
      $strict = New-Object Text.UTF8Encoding($false,$true)
      $null = $strict.GetString($bytes)
    }
  }
} finally {
  Stop-CliWorker
  Set-Location -LiteralPath $originalLocation.Path
  foreach ($child in $children) {
    try { if (-not $child.Process.HasExited) { $child.Process.Kill(); [void]$child.Process.WaitForExit(2000) } } catch { }
    $child.Process.Dispose()
  }
  foreach ($name in $oldEnv.Keys) { [Environment]::SetEnvironmentVariable($name,$oldEnv[$name],'Process') }
  Remove-Scratch
}
$clock.Stop()
Write-Output "$passed/$total passed in $([math]::Round($clock.Elapsed.TotalSeconds))s"
if ($passed -ne $total) { exit 1 }
exit 0
