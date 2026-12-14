<#
.SYNOPSIS
  Turns the Crucible team connector on or off for ChatGPT Dots and Claude Duet.

.DESCRIPTION
  on      Starts tools/crucible-mcp (status, briefs, suggest_brief into Inbox/, read-only workspace files)
          on 127.0.0.1:8790 and publishes it with Tailscale Funnel at https://<this pc>.ts.net/crucible.
          The secret connector address is copied to the clipboard, never printed.
  always  Keeps it on permanently: a per-user scheduled task (\Crucible\Team connector) starts it at
          every Windows sign-in, waits for Tailscale, and restarts the server within seconds if it stops.
          Same address and token, so nothing needs re-adding in ChatGPT or Claude.
  off     Removes the Funnel path, stops the server and disables the sign-in task (until `always` again).
  status  Shows the sign-in task, the server and the Funnel path.
  serve   Used by the sign-in task only.

  Only the /crucible path is added; existing Funnel entries are left alone. With `on` the server stops
  by itself after -Hours (default 12, max 24). Suggestions never start work: they wait in Inbox/.
#>
param(
  [Parameter(Mandatory = $true, Position = 0)][ValidateSet('on', 'off', 'status', 'always', 'serve')][string]$Action,
  [ValidateRange(1, 24)][int]$Hours = 12,
  [string]$Allow = 'general,projects'
)
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$server = Join-Path $repo 'tools\crucible-mcp\server.js'
$tailscale = 'C:\Program Files\Tailscale\tailscale.exe'
$port = 8790
$mount = '/crucible'
$dataDir = Join-Path $env:LOCALAPPDATA 'Crucible\crucible-mcp'
$tokenPath = Join-Path $dataDir 'token'
$logPath = Join-Path $dataDir 'server.log'

function Get-ServerProcess {
  Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
    Where-Object { $_.CommandLine -and $_.CommandLine.Contains('crucible-mcp\server.js') -and -not $_.CommandLine.Contains('--init') }
}
function Get-PublicHost {
  $st = (& $tailscale status --json | Out-String) | ConvertFrom-Json
  if ($st.BackendState -ne 'Running') { throw 'Tailscale is not connected. Open Tailscale and sign in first.' }
  return $st.Self.DNSName.TrimEnd('.')
}
function Test-Health([string]$url) {
  try { return (Invoke-RestMethod -Uri $url -TimeoutSec 10).ok -eq $true } catch { return $false }
}
function Stop-Connector {
  Get-CimInstance Win32_Process -Filter "Name='powershell.exe'" |
    Where-Object { $_.CommandLine -and $_.CommandLine.Contains('team-connector.ps1') -and $_.CommandLine -match '\bserve\b' -and $_.ProcessId -ne $PID } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  foreach ($x in @(Get-ServerProcess)) { if ($x) { Stop-Process -Id $x.ProcessId -Force -ErrorAction SilentlyContinue } }
}
$taskPath = '\Crucible\'
$taskName = 'Team connector'

if (-not (Test-Path $tailscale)) { throw "Tailscale not found at $tailscale" }

switch ($Action) {
  'serve' {
    # Runs under the sign-in task. Loops forever: a crash or stop of the server restarts it in 10 s.
    New-Item -ItemType Directory -Force $dataDir | Out-Null
    if ((Test-Path $logPath) -and (Get-Item $logPath).Length -gt 5MB) { Move-Item -Force $logPath "$logPath.old" }
    $node = (Get-Command node -ErrorAction SilentlyContinue).Source
    if (-not $node) { $node = Join-Path $env:ProgramFiles 'nodejs\node.exe' }
    if (-not (Test-Path $tokenPath)) { & $node $server --init | Out-Null }
    while ($true) {
      try {
        $hostName = Get-PublicHost
        & $tailscale funnel --bg --https=443 --set-path $mount "http://127.0.0.1:$port" 2>&1 | Out-Null
        if (-not (Test-Health "http://127.0.0.1:$port/healthz")) {
          # cmd does the redirect: PowerShell 5.1 would turn the server's stderr log lines into errors.
          $nodeArgs = @($server, '--public-host', $hostName, '--path-token', '--always', '--allow', $Allow, '--port', $port, '--repo', $repo)
          $cmd = '"' + $node + '" ' + (($nodeArgs | ForEach-Object { '"' + $_ + '"' }) -join ' ') + " 2>> `"$logPath`""
          $proc = Start-Process -FilePath 'cmd.exe' -ArgumentList '/d', '/c', "`"$cmd`"" -WindowStyle Hidden -WorkingDirectory $repo -PassThru -Wait
          Add-Content -Path $logPath -Value "$(Get-Date -Format o) server exited ($($proc.ExitCode)); restarting in 10 s"
        }
      } catch {
        Add-Content -Path $logPath -Value "$(Get-Date -Format o) waiting: $($_.Exception.Message)"
      }
      Start-Sleep -Seconds 10
    }
  }
  'always' {
    $ps = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
    $taskAction = New-ScheduledTaskAction -Execute $ps -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$PSCommandPath`" serve -Allow $Allow" -WorkingDirectory $repo
    $trigger = New-ScheduledTaskTrigger -AtLogOn -User "$env:USERDOMAIN\$env:USERNAME"
    $principal = New-ScheduledTaskPrincipal -UserId "$env:USERDOMAIN\$env:USERNAME" -LogonType Interactive -RunLevel Limited
    $settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable `
      -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) -MultipleInstances IgnoreNew
    Register-ScheduledTask -TaskPath $taskPath -TaskName $taskName -Action $taskAction -Trigger $trigger -Principal $principal -Settings $settings -Force | Out-Null
    Enable-ScheduledTask -TaskPath $taskPath -TaskName $taskName | Out-Null
    Stop-Connector  # replace any temporary `on` server with the permanent one
    Start-ScheduledTask -TaskPath $taskPath -TaskName $taskName
    $deadline = (Get-Date).AddSeconds(30)
    while (-not (Test-Health "http://127.0.0.1:$port/healthz") -and (Get-Date) -lt $deadline) { Start-Sleep -Milliseconds 500 }
    if (-not (Test-Health "http://127.0.0.1:$port/healthz")) { throw "The connector did not come up. See $logPath" }
    'Team connector is now always on: it starts at every sign-in and restarts itself if it stops.'
    'Same address and token as before, so ChatGPT and Claude need nothing new.'
    'Turn it off with: scripts\team-connector.ps1 off'
  }
  'status' {
    $p = Get-ServerProcess
    $t = Get-ScheduledTask -TaskPath $taskPath -TaskName $taskName -ErrorAction SilentlyContinue
    $hostName = Get-PublicHost
    $local = Test-Health "http://127.0.0.1:$port/healthz"
    $public = Test-Health "https://$hostName$mount/healthz"
    "Always on      : $(if ($t -and $t.State -ne 'Disabled') { "yes (task $($t.State))" } else { 'no' })"
    "Server process : $(if ($p) { "running (pid $($p.ProcessId -join ','))" } else { 'not running' })"
    "Local health   : $(if ($local) { 'ok' } else { 'no answer' })"
    "Public address : https://$hostName$mount  ($(if ($public) { 'reachable' } else { 'not reachable' }))"
  }
  'off' {
    if (Get-ScheduledTask -TaskPath $taskPath -TaskName $taskName -ErrorAction SilentlyContinue) {
      Disable-ScheduledTask -TaskPath $taskPath -TaskName $taskName | Out-Null
      Stop-ScheduledTask -TaskPath $taskPath -TaskName $taskName -ErrorAction SilentlyContinue
    }
    Stop-Connector
    & $tailscale funnel --https=443 --set-path $mount off 2>&1 | Out-Null
    'Team connector is off (also at sign-in). Dots and Duet can no longer reach Crucible. Back on: scripts\team-connector.ps1 always'
  }
  'on' {
    if (-not (Test-Path $tokenPath)) { & node $server --init | Out-Null }
    $hostName = Get-PublicHost
    if (-not (Get-ServerProcess)) {
      New-Item -ItemType Directory -Force $dataDir | Out-Null
      $nodeArgs = @($server, '--public-host', $hostName, '--path-token', '--hours', $Hours, '--allow', $Allow, '--port', $port, '--repo', $repo)
      $cmd = "node " + (($nodeArgs | ForEach-Object { '"' + $_ + '"' }) -join ' ') + " 2>> `"$logPath`""
      Start-Process -FilePath 'cmd.exe' -ArgumentList '/d', '/c', $cmd -WindowStyle Hidden -WorkingDirectory $repo
      $deadline = (Get-Date).AddSeconds(15)
      while (-not (Test-Health "http://127.0.0.1:$port/healthz") -and (Get-Date) -lt $deadline) { Start-Sleep -Milliseconds 500 }
      if (-not (Test-Health "http://127.0.0.1:$port/healthz")) { throw "The connector did not start. See $logPath" }
    }
    & $tailscale funnel --bg --https=443 --set-path $mount "http://127.0.0.1:$port" 2>&1 | Out-Null
    # This PC often cannot reach its own Funnel address (no hairpin), so a failed self-check is only a note.
    if (-not (Test-Health "https://$hostName$mount/healthz")) { "Note: this PC cannot check its own public address; test https://$hostName$mount/healthz from your phone (it should say ok)." }
    $token = (Get-Content -Raw $tokenPath).Trim()
    Set-Clipboard -Value "https://$hostName$mount/mcp/$token"
    $token = $null
    "Team connector is on for $Hours h at https://$hostName$mount (workspaces: $Allow)."
    'The full connector address (it contains the secret) is on your clipboard.'
    'ChatGPT: Settings > Apps & Connectors > Create > paste it as the MCP server URL, authentication: none.'
    'Claude:  Settings > Connectors > Add custom connector > paste the same address.'
    'Turn it off with: scripts\team-connector.ps1 off'
  }
}
