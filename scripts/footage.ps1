param(
    [Parameter(Position = 0)][ValidateSet('show', 'words', 'cut', 'pull', 'check', 'open', 'test')][string]$Command = 'show',
    [string]$Source,
    [string]$Out,
    [string]$Model = 'small.en',
    [double]$Noise
)
# Shared entry point for every agent: cut recorded speech by its words, on this PC, free (.claude/skills/edit-video/SKILL.md).
#   show | words -Source <recording> -Out <folder> | cut -Out <folder> | pull -Source <x.fcproj> -Out <folder> | check -Out <folder> | open -Out <folder> | test
# It installs, downloads and uploads nothing. The recording is only read.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$share = Join-Path $env:USERPROFILE '.local\share'
function Fail($m) { [Console]::Error.WriteLine($m); exit 2 }
function Need($value, $name) { if (-not $value) { Fail "$Command needs -$name" } }

if ($Command -eq 'show') {
    [Console]::OutputEncoding = New-Object Text.UTF8Encoding($false)
    [Console]::Out.Write([IO.File]::ReadAllText((Join-Path $root '.claude\skills\edit-video\SKILL.md')))
    exit 0
}
$script = Join-Path $PSScriptRoot 'footage.py'
if ($Command -eq 'test') { & python -I $script selftest; exit $LASTEXITCODE }

Need $Out 'Out'
$filmcraft = if ($env:CRUCIBLE_FILMCRAFT_DIR) { $env:CRUCIBLE_FILMCRAFT_DIR } else {
    Get-ChildItem (Join-Path $env:USERPROFILE 'ArtCraft\apps\filmcraft') -Directory -ErrorAction SilentlyContinue | Sort-Object LastWriteTime | Select-Object -Last 1 -ExpandProperty FullName }
if ($Command -eq 'open') {
    if (-not $filmcraft) { Fail 'FilmCraft is not on this PC.' }
    Start-Process (Join-Path $filmcraft 'filmcraft.exe') -ArgumentList ('"' + (Resolve-Path -LiteralPath (Join-Path $Out 'cut.fcproj')).Path + '"')
    exit 0
}
$python = if ($env:CRUCIBLE_FOOTAGE_PYTHON) { $env:CRUCIBLE_FOOTAGE_PYTHON } else { Join-Path $share 'claude-codex-tools\MoneyPrinterTurbo\.venv\Scripts\python.exe' }
if (-not (Test-Path -LiteralPath $python)) { Fail "No Python with faster-whisper at $python (EXTERNAL-TOOLS.md, MoneyPrinterTurbo)." }
$env:FOOTAGE_MODEL = $Model
if ($PSBoundParameters.ContainsKey('Noise')) { $env:FOOTAGE_NOISE = $Noise.ToString([Globalization.CultureInfo]::InvariantCulture) }
$cuda = Join-Path $share 'PaulieVoice\qwen-venv\Lib\site-packages\torch\lib'  # the graphics card's files; without them the processor does it
if (Test-Path -LiteralPath (Join-Path $cuda 'cublas64_12.dll')) { $env:FOOTAGE_CUDA = $cuda }
if ($filmcraft) { $env:FOOTAGE_FILMCRAFT = Join-Path $filmcraft 'filmcraft-cli.exe' }

if ($Command -in 'words', 'pull') { Need $Source 'Source' }
$values = @(switch ($Command) { 'words' { $Source, $Out } 'pull' { $Out, $Source } default { $Out } })
& $python -I $script $Command @values
exit $LASTEXITCODE
