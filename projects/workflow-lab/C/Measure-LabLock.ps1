#Requires -Version 5.1
# Standalone microbenchmark. No parameters, CCX, policy, Git, or subprocesses.
# Measures a trim loop under a private, uncontended file lock. Not a replay of status.
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version 2.0

function New-FixtureText {
    $rows = @(for ($i = 0; $i -lt 249; $i++) {
        $a = @(for ($j = 0; $j -lt @(0,2,4,8,12)[$i % 5]; $j++) { 'checkpoint-{0}-{1}' -f $i,$j })
        $b = @(for ($j = 0; $j -lt @(0,1,3,5,6)[$i % 5]; $j++) { 'review-{0}-{1}' -f $i,$j })
        [ordered]@{ id=('DEMO-{0:D3}' -f $i); checkpoints=$a; reviews=$b; note='' }
    })
    $model = [ordered]@{ fixtureType='lab-array-shapes-only'; taskRows=$rows }
    $base = ConvertTo-Json -InputObject $model -Depth 6 -Compress
    $extra = 1048576 - [Text.Encoding]::UTF8.GetByteCount($base)
    if ($extra -lt 0) { throw 'Fixture exceeds target.' }
    $q = [int][Math]::Floor($extra / 249)
    $r = $extra % 249
    for ($i = 0; $i -lt $rows.Count; $i++) {
        $rows[$i].note = 'x' * ($q + [int]($i -lt $r))
    }
    $text = ConvertTo-Json -InputObject $model -Depth 6 -Compress
    if ([Text.Encoding]::UTF8.GetByteCount($text) -ne 1048576) { throw 'Fixture size mismatch.' }
    return $text
}
function Measure-One([string]$Text, [string]$Lock, [bool]$Guard) {
    $m = ConvertFrom-Json -InputObject $Text
    if ($m.taskRows.Count -ne 249) { throw 'Fixture task count mismatch.' }
    $pipeCalls = 0
    $sw = New-Object Diagnostics.Stopwatch
    $f = [IO.File]::Open($Lock, [IO.FileMode]::Open, [IO.FileAccess]::ReadWrite, [IO.FileShare]::None)
    try {
        $sw.Start()
        foreach ($t in $m.taskRows) {
            # Only synthetic arrays are exercised. Caps are fixture choices, not policy.
            if (-not $Guard -or $t.checkpoints.Count -gt 8) {
                $t.checkpoints = @($t.checkpoints | Select-Object -Last 8)
                $pipeCalls++
            }
            if (-not $Guard -or $t.reviews.Count -gt 5) {
                $t.reviews = @($t.reviews | Select-Object -Last 5)
                $pipeCalls++
            }
        }
        $sw.Stop()
    } finally { $f.Dispose() }
    # Check full array values, order, empty/singleton shapes and all other fields OUTSIDE the timed section.
    return @{ Ms=$sw.Elapsed.TotalMilliseconds; Calls=$pipeCalls; Json=(ConvertTo-Json -InputObject $m -Depth 6 -Compress) }
}
function Get-Median($Values) {
    $ordered = @($Values | Sort-Object)
    return [Math]::Round([double]$ordered[[int][Math]::Floor($ordered.Count / 2)], 3)
}
$dir = Join-Path $PSScriptRoot ('.ccx-synthetic-' + [Guid]::NewGuid().ToString('N'))
$fixture = Join-Path $dir 'invented-array-shapes.json'
$lock = Join-Path $dir 'probe-only.lock'
$madeDir = $false; $madeFixture = $false; $madeLock = $false
try {
    $null = New-Item -ItemType Directory -Path $dir
    $madeDir = $true
    $encoding = New-Object Text.UTF8Encoding $false
    $payload = $encoding.GetBytes((New-FixtureText))
    $fs = [IO.File]::Open($fixture, 'CreateNew', 'Write', 'None'); $madeFixture = $true
    try { $fs.Write($payload, 0, $payload.Length) } finally { $fs.Dispose() }
    $fs = [IO.File]::Open($lock, 'CreateNew', 'Write', 'None'); $madeLock = $true; $fs.Dispose()
    $txt = [IO.File]::ReadAllText($fixture, $encoding)
    $baseTimes = @(); $guardTimes = @()
    for ($round = 0; $round -le 11; $round++) {
        if (($round % 2) -eq 0) {
            $a = Measure-One $txt $lock $false
            $b = Measure-One $txt $lock $true
        } else {
            $b = Measure-One $txt $lock $true
            $a = Measure-One $txt $lock $false
        }
        if ($a.Json -cne $b.Json -or $a.Calls -ne 498 -or $b.Calls -ne 98) { throw 'Parity or call count failed.' }
        if ($round -gt 0) { $baseTimes += $a.Ms; $guardTimes += $b.Ms }
    }
    [ordered]@{ runtime=$PSVersionTable.PSVersion.ToString(); fixtureBytes=$payload.Length; taskCount=249
        samplesPerVariant=$baseTimes.Count; baselinePipelines=$a.Calls; guardedPipelines=$b.Calls
        baselineMedianTrimMs=(Get-Median $baseTimes); guardedMedianTrimMs=(Get-Median $guardTimes)
        fullFixtureJsonIdentical=$true; scope='Uncontended private trim section only; no CCX calls, redaction measurement, acquired-lock wait or owner machine timings.'
    } | ConvertTo-Json
} finally {
    if ($madeLock) { [IO.File]::Delete($lock) }
    if ($madeFixture) { [IO.File]::Delete($fixture) }
    if ($madeDir) { [IO.Directory]::Delete($dir, $false) }
}
