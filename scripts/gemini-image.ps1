<#
Headless image generation on the user's Google AI Pro plan through the Antigravity CLI (agy).
agy hands the job to its built-in image-generator subagent, which writes the image into
%USERPROFILE%\.gemini\antigravity-cli\brain\<conversation>\ and often finishes after agy returns,
so this script waits for the new conversation folder's image and copies it to -Out.

  scripts\gemini-image.ps1 -Prompt "<text>" | -PromptFile <file> -Out media-out\<...>.jpg [-Reference <img>...] [-TimeoutSec 600]

Several runs may go at the same time (four pictures took 110 s together, one takes about 70 s).

Exit codes: 0 written; 2 usage or refused; 3 no image appeared before the timeout; otherwise agy's exit code.
Override the agy path with CRUCIBLE_AGY_EXE. Never uses --dangerously-skip-permissions.
#>
[CmdletBinding()]
param(
    [string]$Prompt,
    [string]$PromptFile,
    [Parameter(Mandatory)][string]$Out,
    [string[]]$Reference = @(),
    [int]$TimeoutSec = 600
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot

function Stop-Usage([string]$Message) { [Console]::Error.WriteLine("gemini-image: $Message"); exit 2 }

# Same private-path rules as gemini-video.ps1 and gemini-api.ps1 (kept in step by hand).
function Test-Private([string]$Full) {
    $rel = $Full.Replace('\', '/')
    $patterns = @('(^|/)\.env($|\.)', '\.(pem|key|pfx|p12|xlsx|xls|xlsm)$', '(^|/)id_rsa', '(^|/)nursing-a2/', '(^|/)lifting-tracker/(data/)?private/', '(^|/)Status/\.runs/', '(^|/)\.git/')
    foreach ($p in @((Get-Content -LiteralPath (Join-Path $root 'ccx/policy.json') -Raw | ConvertFrom-Json).privacy.excludePaths)) {
        if ($p) { $patterns += '(^|/)' + [regex]::Escape($p.Replace('\', '/').TrimEnd('/')) + '(/|$)' }
    }
    foreach ($pattern in $patterns) { if ($rel -match "(?i)$pattern") { return $true } }
    return $false
}

Add-Type -TypeDefinition @'
using System; using System.IO; using System.Runtime.InteropServices; using System.Text; using Microsoft.Win32.SafeHandles;
public static class CrucibleFinalPath {
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    static extern SafeFileHandle CreateFileW(string name, uint access, uint share, IntPtr sec, uint disposition, uint flags, IntPtr template);
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    static extern uint GetFinalPathNameByHandleW(SafeFileHandle handle, StringBuilder path, uint size, uint flags);
    // The path Windows actually opens: links, junctions and 8.3 short names resolved.
    public static string Get(string path) {
        using (SafeFileHandle h = CreateFileW(path, 0, 7, IntPtr.Zero, 3, 0x02000000, IntPtr.Zero)) {
            if (h.IsInvalid) throw new IOException("cannot open " + path);
            StringBuilder sb = new StringBuilder(32768);
            if (GetFinalPathNameByHandleW(h, sb, (uint)sb.Capacity, 0) == 0) throw new IOException("cannot resolve " + path);
            string s = sb.ToString();
            return s.StartsWith(@"\\?\UNC\") ? @"\\" + s.Substring(8) : (s.StartsWith(@"\\?\") ? s.Substring(4) : s);
        }
    }
}
'@

# Through `powershell -File` a list arrives as one string: accept "a.jpg,b.jpg" as several references.
$Reference = @($Reference | ForEach-Object { $_ -split ',' } | Where-Object { $_ })
if ($PromptFile) { $Prompt = Get-Content -Raw -Encoding UTF8 -LiteralPath $PromptFile }
if ([string]::IsNullOrWhiteSpace($Prompt)) { Stop-Usage 'give -Prompt or -PromptFile.' }

# Output only under this checkout's gitignored media-out/ (resolved, so .. cannot escape).
$mediaRoot = [IO.Path]::GetFullPath((Join-Path $root 'media-out')).TrimEnd('\') + '\'
# Combine, not Join-Path: an absolute path stays what it is.
$outFull = [IO.Path]::GetFullPath([IO.Path]::Combine((Get-Location).ProviderPath, $Out))
if (-not $outFull.StartsWith($mediaRoot, [StringComparison]::OrdinalIgnoreCase)) { Stop-Usage "-Out must be under $mediaRoot" }
foreach ($r in $Reference) {
    $full = [IO.Path]::GetFullPath([IO.Path]::Combine((Get-Location).ProviderPath, $r))
    if (-not [IO.File]::Exists($full)) { Stop-Usage "reference not found: $r" }
    # Checked on both the given path and the one Windows opens, so a link cannot smuggle a private file in.
    if ((Test-Private $full) -or (Test-Private ([CrucibleFinalPath]::Get($full)))) { Stop-Usage "refused: $r is private (privacy.excludePaths, secrets or workbooks)" }
}

$agy = if ($env:CRUCIBLE_AGY_EXE) { $env:CRUCIBLE_AGY_EXE } else { Join-Path $env:USERPROFILE '.local\agy\bin\agy.exe' }
if (-not (Test-Path -LiteralPath $agy)) { Stop-Usage "agy not found at $agy" }
$brain = Join-Path $env:USERPROFILE '.gemini\antigravity-cli\brain'

# A private workspace holding copies of the references, so agy can read them and nothing else.
$work = Join-Path ([IO.Path]::GetTempPath()) ('gemini-image-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
New-Item -ItemType Directory -Path $work | Out-Null
$refNames = foreach ($r in $Reference) { $n = Split-Path -Leaf $r; Copy-Item -LiteralPath $r -Destination (Join-Path $work $n); $n }

$ask = "Generate exactly one image with your image generation capability. Prompt:`n$Prompt"
if ($refNames) { $ask += "`n`nUse these image files in the current folder as visual references for the subject and style: $($refNames -join ', ')." }
$job = Split-Path -Leaf $work
$ask += "`n`nDo not run any other command and do not download anything. Bookkeeping, not part of the picture: job $job."

# agy copies the references into its conversation folder too; never return one of them as the result.
$refHashes = @{}
foreach ($r in $Reference) { $refHashes[(Get-FileHash -Algorithm SHA256 -LiteralPath $r).Hash] = $true }
$before = @{}
if (Test-Path $brain) { Get-ChildItem -Directory $brain | ForEach-Object { $before[$_.Name] = $true } }
$started = Get-Date

# Same session settings as gemini-video.ps1 and codex-dispatch.ps1's agy runs: no AI credits, terminal sandbox on,
# nothing outside the workspace, no shell commands (this script copies the image itself), no Higgsfield or Rea tools.
$settingsFile = Join-Path ([IO.Path]::GetTempPath()) ((Split-Path -Leaf $work) + '.settings.json')
$settings = @{ useG1Credits = $false; enableTerminalSandbox = $true; toolPermission = 'request-review'; allowNonWorkspaceAccess = $false
    permissions = @{ allow = @(); deny = @('command(*)', 'mcp(crucible-tools_higgsfield/*)', 'mcp(crucible-tools_rea/*)') } }
[IO.File]::WriteAllText($settingsFile, (ConvertTo-Json $settings -Depth 5), (New-Object Text.UTF8Encoding($false)))
Push-Location $work
try {
    & $agy -p $ask --add-dir $work --mode accept-edits --sandbox --print-timeout 0 --settings $settingsFile | Tee-Object -Variable agyLines | Out-Host
    $agyExit = $LASTEXITCODE
} finally { Pop-Location; Remove-Item -LiteralPath $settingsFile -Force -ErrorAction SilentlyContinue }

# A quota refusal (HTTP 429, "ResourceExhausted") will never produce an image: stop now (exit 4, like a usage limit)
# instead of waiting out the timeout.
if (($agyLines -join "`n") -match '(?i)ResourceExhausted|quota exceeded|\b429\b') {
    Remove-Item -Recurse -Force -LiteralPath $work -ErrorAction SilentlyContinue
    $reset = [regex]::Match(($agyLines -join ' '), '(?i)resets after ([\dhms]+)').Groups[1].Value
    [Console]::Error.WriteLine("gemini-image: image quota exhausted$(if ($reset) { "; resets after $reset" }).")
    exit 4
}
# Wait for an image in a new conversation folder whose own transcript names this run's job. Without that check, two runs
# at the same time took each other's picture (SHOWPIECE-4). The transcript is still being written, so read it shared.
function Test-OwnRun([string]$Folder) {
    $log = Join-Path $Folder '.system_generated\logs\transcript.jsonl'
    if (-not [IO.File]::Exists($log)) { return $false }
    $reader = New-Object IO.StreamReader([IO.File]::Open($log, 'Open', 'Read', 'ReadWrite'))
    try { return $reader.ReadToEnd().Contains($job) } finally { $reader.Dispose() }
}
$deadline = $started.AddSeconds($TimeoutSec)
$found = $null
while (-not $found -and (Get-Date) -lt $deadline) {
    if (Test-Path $brain) {
        $found = Get-ChildItem -Directory $brain | Where-Object { -not $before.ContainsKey($_.Name) -and (Test-OwnRun $_.FullName) } |
            ForEach-Object { Get-ChildItem -File -LiteralPath $_.FullName -Recurse -ErrorAction SilentlyContinue } |
            # Filter here: -Include is ignored with -LiteralPath, which let agy's later transcript .jsonl win.
            Where-Object { $_.Extension -in '.png', '.jpg', '.jpeg', '.webp' -and $_.LastWriteTime -ge $started -and $_.Length -gt 0 } |
            Where-Object { -not $refHashes.ContainsKey((Get-FileHash -Algorithm SHA256 -LiteralPath $_.FullName).Hash) } |
            Sort-Object LastWriteTime -Descending | Select-Object -First 1
    }
    if (-not $found) { Start-Sleep -Seconds 5 }
}
Remove-Item -Recurse -Force -LiteralPath $work -ErrorAction SilentlyContinue

if (-not $found) {
    [Console]::Error.WriteLine("gemini-image: no image appeared within $TimeoutSec s (agy exit $agyExit).")
    if ($agyExit -ne 0) { exit $agyExit } else { exit 3 }
}
# Keep the real format: if -Out's extension differs from the image's, use the image's.
if ([IO.Path]::GetExtension($outFull) -ne $found.Extension) { $outFull = [IO.Path]::ChangeExtension($outFull, $found.Extension) }
New-Item -ItemType Directory -Force -Path (Split-Path -Parent $outFull) | Out-Null
Copy-Item -LiteralPath $found.FullName -Destination $outFull -Force
Write-Output $outFull
exit 0
