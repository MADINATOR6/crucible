param(
    [Parameter(Mandatory = $true)][string]$Blend,
    [Parameter(Mandatory = $true)][string]$Out,
    [Parameter(Mandatory = $true)][double]$MaxUnits,
    [string]$Frames,
    [string]$Gpu = 'L4,T4',
    [double]$SecondsPerFrame = 0,
    [int]$Samples = 0,
    [int]$Percent = 0,
    [string]$Session,
    [switch]$QuoteOnly,
    [switch]$TrustedFile,
    [switch]$AllowMismatch
)
# Render a .blend on a Google Colab GPU (L4, else T4) from one command; method: .claude/skills/blender/SKILL.md,
# "Cloud GPU (Google Colab)". Spends Colab compute units: run -QuoteOnly first, get the user's yes on the quote,
# then `ccx gate -Action paid-action`, then run with -MaxUnits at or above the quote. The VM is always stopped.
# Needs the colab CLI signed in once in the user's own terminal (`uv tool install google-colab-cli`; `colab usage`).
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'invoke-external-tool.ps1')
$root = Split-Path -Parent $PSScriptRoot
$scripts = Join-Path $root '.claude\skills\blender\scripts'
function Fail([string]$Message) { [Console]::Error.WriteLine($Message); exit 2 }

# ponytail: Find-Python and Find-Blender are copies of blender.ps1's; move both into a shared file
# when a third wrapper needs them.
function Find-Python {
    if ($env:CRUCIBLE_PYTHON_EXE) { return $env:CRUCIBLE_PYTHON_EXE }
    foreach ($name in 'python', 'python3') {
        foreach ($cmd in @(Get-Command $name -CommandType Application -All -ErrorAction SilentlyContinue)) {
            if ($cmd.Source -notmatch '\\WindowsApps\\') { return $cmd.Source }
        }
    }
    if ($env:LOCALAPPDATA) {
        $base = Join-Path $env:LOCALAPPDATA 'Programs\Python'
        if (Test-Path -LiteralPath $base) {
            $best = Get-ChildItem -LiteralPath $base -Directory -Filter 'Python3*' |
                Where-Object { Test-Path -LiteralPath (Join-Path $_.FullName 'python.exe') } |
                Sort-Object { [int]($_.Name -replace '[^0-9]', '') } -Descending | Select-Object -First 1
            if ($best) { return (Join-Path $best.FullName 'python.exe') }
        }
    }
    Fail 'Python 3 not found. Install it from python.org or set CRUCIBLE_PYTHON_EXE.'
}

function Find-Blender {
    if ($env:CRUCIBLE_BLENDER_EXE) {
        if (Test-Path -LiteralPath $env:CRUCIBLE_BLENDER_EXE) { return $env:CRUCIBLE_BLENDER_EXE }
        Fail "CRUCIBLE_BLENDER_EXE does not exist: $env:CRUCIBLE_BLENDER_EXE"
    }
    $onPath = Get-Command blender -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($onPath) { return $onPath.Source }
    if ($env:ProgramFiles) {
        $base = Join-Path $env:ProgramFiles 'Blender Foundation'
        if (Test-Path -LiteralPath $base) {
            $best = Get-ChildItem -LiteralPath $base -Directory |
                Where-Object { Test-Path -LiteralPath (Join-Path $_.FullName 'blender.exe') } |
                Sort-Object { $v = $null; if ([version]::TryParse(($_.Name -replace '[^0-9.]', ''), [ref]$v)) { $v } else { [version]'0.0' } } -Descending |
                Select-Object -First 1
            if ($best) { return (Join-Path $best.FullName 'blender.exe') }
        }
    }
    Fail 'Blender not found (needed locally to pack the file). Install it from blender.org or set CRUCIBLE_BLENDER_EXE.'
}

if (-not (Test-Path -LiteralPath $Blend -PathType Leaf)) { Fail "no such .blend: $Blend" }
$outFull = if ([IO.Path]::IsPathRooted($Out)) { $Out } else { [IO.Path]::GetFullPath((Join-Path (Get-Location).Path $Out)) }
$argv = @('-I', (Join-Path $scripts 'cloud_render.py'), '--blend', (Resolve-Path -LiteralPath $Blend).Path,
    '--out', $outFull, '--blender', (Find-Blender), '--max-units', $MaxUnits.ToString([Globalization.CultureInfo]::InvariantCulture), '--gpu', $Gpu)
if ($Frames) { $argv += "--frames=$Frames" }
if ($SecondsPerFrame -gt 0) { $argv += @('--seconds-per-frame', $SecondsPerFrame.ToString([Globalization.CultureInfo]::InvariantCulture)) }
if ($Samples -gt 0) { $argv += @('--samples', [string]$Samples) }
if ($Percent -gt 0) { $argv += @('--percent', [string]$Percent) }
if ($Session) { $argv += @('--session', $Session) }
if ($QuoteOnly) { $argv += '--quote-only' }
if ($TrustedFile) { $argv += '--trusted-file' }
if ($AllowMismatch) { $argv += '--allow-mismatch' }
exit (Invoke-ExternalTool (Find-Python) $argv)
