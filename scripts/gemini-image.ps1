<#
Headless image generation on the user's Google AI Pro plan through the Antigravity CLI (agy).
agy hands the job to its built-in image-generator subagent, which writes the image into
%USERPROFILE%\.gemini\antigravity-cli\brain\<conversation>\ and often finishes after agy returns,
so this script waits for the new conversation folder's image and copies it to -Out.

  scripts\gemini-image.ps1 -Prompt "<text>" | -PromptFile <file> -Out media-out\<...>.jpg [-Reference <img>...] [-TimeoutSec 600]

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

if ($PromptFile) { $Prompt = Get-Content -Raw -Encoding UTF8 -LiteralPath $PromptFile }
if ([string]::IsNullOrWhiteSpace($Prompt)) { Stop-Usage 'give -Prompt or -PromptFile.' }

# Output only under this checkout's gitignored media-out/ (resolved, so .. cannot escape).
$mediaRoot = [IO.Path]::GetFullPath((Join-Path $root 'media-out')).TrimEnd('\') + '\'
$outFull = [IO.Path]::GetFullPath((Join-Path (Get-Location) $Out))
if (-not $outFull.StartsWith($mediaRoot, [StringComparison]::OrdinalIgnoreCase)) { Stop-Usage "-Out must be under $mediaRoot" }
foreach ($r in $Reference) { if (-not (Test-Path -LiteralPath $r -PathType Leaf)) { Stop-Usage "reference not found: $r" } }

$agy = if ($env:CRUCIBLE_AGY_EXE) { $env:CRUCIBLE_AGY_EXE } else { Join-Path $env:USERPROFILE '.local\agy\bin\agy.exe' }
if (-not (Test-Path -LiteralPath $agy)) { Stop-Usage "agy not found at $agy" }
$brain = Join-Path $env:USERPROFILE '.gemini\antigravity-cli\brain'

# A private workspace holding copies of the references, so agy can read them and nothing else.
$work = Join-Path ([IO.Path]::GetTempPath()) ('gemini-image-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
New-Item -ItemType Directory -Path $work | Out-Null
$refNames = foreach ($r in $Reference) { $n = Split-Path -Leaf $r; Copy-Item -LiteralPath $r -Destination (Join-Path $work $n); $n }

$ask = "Generate exactly one image with your image generation capability. Prompt:`n$Prompt"
if ($refNames) { $ask += "`n`nUse these image files in the current folder as visual references for the subject and style: $($refNames -join ', ')." }
$ask += "`n`nDo not run any other command and do not download anything."

$before = @{}
if (Test-Path $brain) { Get-ChildItem -Directory $brain | ForEach-Object { $before[$_.Name] = $true } }
$started = Get-Date

$settings = '{"permissions":{"allow":["command(cp)","command(copy)","command(Copy-Item)"]}}'
Push-Location $work
try {
    & $agy -p $ask --mode accept-edits --print-timeout 0 --settings $settings | Out-Host
    $agyExit = $LASTEXITCODE
} finally { Pop-Location }

# Wait for an image in a conversation folder that did not exist before this run.
$deadline = $started.AddSeconds($TimeoutSec)
$found = $null
while (-not $found -and (Get-Date) -lt $deadline) {
    if (Test-Path $brain) {
        $found = Get-ChildItem -Directory $brain | Where-Object { -not $before.ContainsKey($_.Name) } |
            ForEach-Object { Get-ChildItem -File -LiteralPath $_.FullName -Include *.png, *.jpg, *.jpeg, *.webp -Recurse -ErrorAction SilentlyContinue } |
            Where-Object { $_.LastWriteTime -ge $started -and $_.Length -gt 0 } |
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
