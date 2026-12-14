<#
.SYNOPSIS
  Turns the Crucible team connector on or off for ChatGPT Dots and Claude Duet.

.DESCRIPTION
  on      Starts tools/crucible-mcp (status, briefs, suggest_brief into Inbox/, read-only workspace files)
          on 127.0.0.1:8790 and publishes it with Tailscale Funnel at https://<this pc>.ts.net/crucible.
          The secret connector address is copied to the clipboard, never printed.
  off     Removes the Funnel path and stops the server.
  status  Shows whether the server and the Funnel path are up.

  Only the /crucible path is added; existing Funnel entries are left alone. The server stops by
  itself after -Hours (default 12, max 24). Suggestions never start work: they wait in Inbox/.
#>
param(
  [Parameter(Mandatory = $true, Position = 0)][ValidateSet('on', 'off', 'status')][string]$Action,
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

if (-not (Test-Path $tailscale)) { throw "Tailscale not found at $tailscale" }

switch ($Action) {
  'status' {
    $p = Get-ServerProcess
    $hostName = Get-PublicHost
    $local = Test-Health "http://127.0.0.1:$port/healthz"
    $public = Test-Health "https://$hostName$mount/healthz"
    "Server process : $(if ($p) { "running (pid $($p.ProcessId -join ','))" } else { 'not running' })"
    "Local health   : $(if ($local) { 'ok' } else { 'no answer' })"
    "Public address : https://$hostName$mount  ($(if ($public) { 'reachable' } else { 'not reachable' }))"
  }
  'off' {
    & $tailscale funnel --https=443 --set-path $mount off 2>&1 | Out-Null
    $p = Get-ServerProcess
    foreach ($x in @($p)) { if ($x) { Stop-Process -Id $x.ProcessId -Force } }
    'Team connector is off. Dots and Duet can no longer reach Crucible.'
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
