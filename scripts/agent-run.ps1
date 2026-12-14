<#
Run one headless agent (agy, codex or claude) outside ccx, for ad-hoc work such as a build in another repository's
worktree, with the stall guard codex-dispatch.ps1 has (STALL-GUARD-1). Every agent streams progress, so a run that
prints nothing for -IdleMinutes (20; 0 turns it off) is stuck on a hung command or a wait with no end: it is
stopped, its edits are kept, and the script exits 5. -MaxHours (4) is the hard ceiling.
  agent-run.ps1 -Agent agy -WorkDir <dir> -PromptFile <brief.md> -Out <file> [-AgentArgs '--model gemini-4-neon-xhigh --mode accept-edits ...']
Out gets the raw stream, Out.err stderr, Out.report.md the agent's final answer (agy and claude; codex: pass -o).
The brief is passed unchanged, quotes included (standard Windows argument escaping).
Tasks registered in ccx go through codex-dispatch.ps1 instead.
#>
param(
  [Parameter(Mandatory)] [ValidateSet('agy', 'codex', 'claude')] [string]$Agent,
  [Parameter(Mandatory)] [string]$WorkDir,
  [Parameter(Mandatory)] [string]$PromptFile,
  [Parameter(Mandatory)] [string]$Out,
  [ValidateRange(0, 10080)] [double]$IdleMinutes = 20,
  [ValidateRange(0.01, 168)] [double]$MaxHours = 4,
  # The agent's own flags, space-separated: '--model gemini-4-neon-xhigh --mode accept-edits --settings <file>'.
  [string]$AgentArgs = '',
  [string]$Exe  # tests only: a stand-in for the agent's executable
)
$ErrorActionPreference = 'Stop'
$utf8 = New-Object Text.UTF8Encoding $false
$prompt = [IO.File]::ReadAllText((Resolve-Path -LiteralPath $PromptFile).Path)
# Windows argument rules: backslashes before a quote double, the quote gets a backslash; trailing ones double too.
# Windows argument rules: backslashes before a quote double and the quote gets one; trailing backslashes double.
function Quote([string]$s) { '"' + (($s -replace '(\\*)"', '$1$1\"') -replace '(\\+)$', '$1$1') + '"' }

switch ($Agent) {
  'agy' {
    $file = if ($Exe) { $Exe } else { Join-Path $env:USERPROFILE '.local\agy\bin\agy.exe' }
    $argv = @('-p', (Quote $prompt), '--output-format', 'stream-json', '--print-timeout', '0')
  }
  'claude' {
    $file = if ($Exe) { $Exe } else { (Get-Command claude.exe -CommandType Application | Select-Object -First 1).Source }
    $argv = @('-p', (Quote $prompt), '--output-format', 'stream-json', '--verbose')
  }
  'codex' {
    $file = if ($Exe) { $Exe } else { (Get-Command codex.cmd -CommandType Application | Select-Object -First 1).Source }
    $argv = @('exec', '--json')  # the brief goes in on stdin ('-')
  }
}
$argv += @($AgentArgs.Trim() -split '\s+' | Where-Object { $_ })  # ponytail: no spaces inside one flag value
if ($Agent -eq 'codex') { $argv += '-' }

$info = New-Object Diagnostics.ProcessStartInfo
$info.FileName = $file
$info.Arguments = $argv -join ' '
$info.WorkingDirectory = (Resolve-Path -LiteralPath $WorkDir).Path
$info.UseShellExecute = $false
$info.CreateNoWindow = $true
$info.RedirectStandardInput = $true
$info.RedirectStandardOutput = $true
$info.RedirectStandardError = $true
if ($Agent -eq 'claude') { foreach ($n in @('CLAUDECODE', 'CLAUDE_CODE_ENTRYPOINT', 'CLAUDE_CODE_SSE_PORT')) { [void]$info.EnvironmentVariables.Remove($n) } }
$outStream = New-Object IO.FileStream($Out, 'Create', 'Write', 'Read', 1)
$errStream = New-Object IO.FileStream(($Out + '.err'), 'Create', 'Write', 'Read', 1)
$process = [Diagnostics.Process]::Start($info)
try {
  $copyOut = $process.StandardOutput.BaseStream.CopyToAsync($outStream)
  $copyErr = $process.StandardError.BaseStream.CopyToAsync($errStream)
  # The brief goes in asynchronously, so an agent that never reads stdin cannot block the watchdog below.
  $stdin = $process.StandardInput.BaseStream; $sendIn = $null
  if ($Agent -eq 'codex') { $bytes = $utf8.GetBytes($prompt); $sendIn = $stdin.WriteAsync($bytes, 0, $bytes.Length) } else { $stdin.Close() }
  $deadline = [DateTime]::UtcNow.AddHours($MaxHours)
  $lastBytes = -1L; $lastActivity = [DateTime]::UtcNow; $stopped = $null
  while (-not $process.WaitForExit(500)) {
    $now = [DateTime]::UtcNow
    if ($sendIn -and $sendIn.IsCompleted) { try { $stdin.Close() } catch { }; $sendIn = $null }
    $size = (New-Object IO.FileInfo($Out)).Length + (New-Object IO.FileInfo($Out + '.err')).Length
    if ($size -ne $lastBytes) { $lastBytes = $size; $lastActivity = $now }
    if ($now -ge $deadline) { $stopped = "TIMEOUT after $MaxHours h" }
    elseif ($IdleMinutes -gt 0 -and ($now - $lastActivity).TotalMinutes -ge $IdleMinutes) {
      $stopped = "STALLED: no output for $IdleMinutes min (a hung command or a wait with no end)"
    }
    if ($stopped) {
      & (Join-Path ([Environment]::SystemDirectory) 'taskkill.exe') /T /F /PID $process.Id *> $null
      if (-not $process.WaitForExit(10000)) { $stopped += "; the kill failed, PID $($process.Id) is still running: end it by hand" }
      break
    }
  }
  # A grandchild can keep the pipes open after the agent ends; never wait on them for more than 30 s.
  [void][Threading.Tasks.Task]::WaitAll(@($copyOut, $copyErr), 30000)
} finally { $outStream.Dispose(); $errStream.Dispose() }

# The final answer: agy {"event":"result","result":{response}}, claude {"type":"result","result":"..."}.
$lines = @([IO.File]::ReadAllLines($Out, $utf8))
for ($i = $lines.Count - 1; $i -ge 0; $i--) {
  try { $o = $lines[$i] | ConvertFrom-Json -ErrorAction Stop } catch { continue }
  $answer = if ($o.event -eq 'result') { $o.result.response } elseif ($o.type -eq 'result') { $o.result } else { $null }
  if ($answer) { [IO.File]::WriteAllText($Out + '.report.md', [string]$answer, $utf8); break }
}
if ($stopped) { Write-Output "$stopped; stopped. Its edits are kept: review them."; exit 5 }
Write-Output "exit $($process.ExitCode)"
exit $process.ExitCode
