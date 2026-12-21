$ErrorActionPreference = 'Stop'
# Offline checks for scripts/gemini-image.ps1 (SHOWPIECE-4): a fake agy writes its picture into a fake profile; nothing is sent.
$wrapper = if ($env:GEMINI_IMAGE_SCRIPT) { $env:GEMINI_IMAGE_SCRIPT } else { Join-Path $PSScriptRoot 'gemini-image.ps1' }
$repo = Split-Path -Parent (Split-Path -Parent $wrapper)
$id = [Guid]::NewGuid().ToString('N').Substring(0, 8)
$scratch = Join-Path $repo ".test-scratch\gemini-image-test-$id"; $media = Join-Path $repo "media-out\test-gemini-image-$id"
$home2 = Join-Path $scratch 'profile'; $brain = Join-Path $home2 '.gemini\antigravity-cli\brain'
foreach ($d in $brain, $media) { [void][IO.Directory]::CreateDirectory($d) }
$fake = Join-Path $scratch 'fake-agy.ps1'
# Like agy: a new conversation folder with a transcript that holds the prompt, then the picture. A SLOW run has its
# picture first and ends last, so a neighbour's newer picture lies there when it looks for its own.
[IO.File]::WriteAllText($fake, @"
`$ask = `$args[[array]::IndexOf(`$args, '-p') + 1]; `$name = if (`$ask -match 'SLOW') { 'slow' } else { 'fast' }
`$d = Join-Path '$brain' ([guid]::NewGuid()); `$logs = Join-Path `$d '.system_generated\logs'; [void][IO.Directory]::CreateDirectory(`$logs)
[IO.File]::WriteAllText((Join-Path `$logs 'transcript.jsonl'), (ConvertTo-Json `$ask -Compress))
if (`$ask -notmatch 'NOTHING') { [IO.File]::WriteAllText((Join-Path `$d 'made.jpg'), `$name) }
if (`$name -eq 'slow') { Start-Sleep -Seconds 9 }
exit 0
"@)
$passed = 0; $failed = 0
function Case([string]$Name, [scriptblock]$Body) { try { & $Body; $script:passed++; "PASS $Name" } catch { $script:failed++; "FAIL $Name : $($_.Exception.Message)" } }
function Assert($Condition, [string]$Message) { if (-not $Condition) { throw $Message } }
function Start-Run([string]$Prompt, [string]$Out, [int]$Seconds = 25, [string]$Ref) {
    $f = Join-Path $scratch ([guid]::NewGuid().ToString('N')); [IO.File]::WriteAllText("$f.prompt", $Prompt)
    $line = "-NoProfile -ExecutionPolicy Bypass -File `"$wrapper`" -PromptFile `"$f.prompt`" -Out `"$Out`" -TimeoutSec $Seconds"; if ($Ref) { $line += " -Reference `"$Ref`"" }
    $p = Start-Process powershell -PassThru -WindowStyle Hidden -WorkingDirectory $repo -ArgumentList $line -RedirectStandardError "$f.err" -RedirectStandardOutput "$f.out"
    [void]$p.Handle; $p # the handle must be read now, or ExitCode stays empty
}
$old = $env:USERPROFILE, $env:CRUCIBLE_AGY_EXE, $env:PSModuleAnalysisCachePath
try {
    $env:USERPROFILE = $home2; $env:CRUCIBLE_AGY_EXE = $fake
    $env:PSModuleAnalysisCachePath = Join-Path $scratch 'modules' # with a false profile PowerShell writes this cache into the repo
    $ref = Join-Path $scratch 'ref.jpg'; [IO.File]::WriteAllText($ref, 'reference')
    # All runs at the same time: that is the case itself, and it keeps the suite short.
    $slow = Start-Run 'SLOW picture' "media-out\test-gemini-image-$id\slow.jpg"
    Start-Sleep -Milliseconds 1500
    $fast = Start-Run 'FAST picture' "media-out\test-gemini-image-$id\fast.jpg"
    $abs = Start-Run 'FAST picture' (Join-Path $media 'abs.jpg') 25 $ref
    $none = Start-Run 'FAST but NOTHING comes' "media-out\test-gemini-image-$id\none.jpg" 12
    $outside = Start-Run 'FAST picture' (Join-Path $scratch 'outside.jpg')
    foreach ($p in $slow, $fast, $abs, $none, $outside) { if (-not $p.WaitForExit(60000)) { $p.Kill() } }
    $read = { param($n) $f = Join-Path $media $n; if ([IO.File]::Exists($f)) { [IO.File]::ReadAllText($f) } else { 'missing' } }
    Case 'two runs at the same time keep their own picture' { Assert ((& $read 'slow.jpg') -eq 'slow') "slow run got: $(& $read 'slow.jpg')"; Assert ((& $read 'fast.jpg') -eq 'fast') "fast run got: $(& $read 'fast.jpg')" }
    Case 'an absolute -Out and -Reference work' { Assert ($abs.ExitCode -eq 0 -and (& $read 'abs.jpg') -eq 'fast') "exit $($abs.ExitCode), $(& $read 'abs.jpg')" }
    Case 'a run without a picture ends with 3 and does not take a neighbour''s' { Assert ($none.ExitCode -eq 3 -and (& $read 'none.jpg') -eq 'missing') "exit $($none.ExitCode), $(& $read 'none.jpg')" }
    Case 'an absolute -Out outside media-out is refused' { Assert ($outside.ExitCode -eq 2 -and -not [IO.File]::Exists((Join-Path $scratch 'outside.jpg'))) "exit $($outside.ExitCode)" }
} finally {
    $env:USERPROFILE, $env:CRUCIBLE_AGY_EXE, $env:PSModuleAnalysisCachePath = $old
    foreach ($d in $scratch, $media) { if ([IO.Directory]::Exists($d)) { [IO.Directory]::Delete($d, $true) } }
}
"$passed passed, $failed failed"
exit [int]($failed -gt 0)
