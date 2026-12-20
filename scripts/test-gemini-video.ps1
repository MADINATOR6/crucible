$ErrorActionPreference = 'Stop'
# Offline checks for scripts/gemini-video.ps1 (GEMINI-VIDEO-1): fake agy, yt-dlp and ffmpeg log their arguments; nothing is sent.
$repo = Split-Path -Parent $PSScriptRoot
$wrapper = Join-Path $PSScriptRoot 'gemini-video.ps1'
$scratch = Join-Path $repo ('.test-scratch\gemini-video-' + [Guid]::NewGuid().ToString('N').Substring(0, 8))
[void][IO.Directory]::CreateDirectory($scratch)
$agyLog = Join-Path $scratch 'agy.txt'; $ytLog = Join-Path $scratch 'yt.txt'; $reply = Join-Path $scratch 'reply.txt'
$fakeAgy = Join-Path $scratch 'fake-agy.ps1'
# Logs its args and working folder, lists what it was given, and prints the canned reply.
# Line 4 is the settings file agy was given, read while the run is live (it is deleted afterwards).
[IO.File]::WriteAllText($fakeAgy, "`$s = `$args[[array]::IndexOf(`$args, '--settings') + 1]; Set-Content -LiteralPath '$agyLog' -Value ((`$args -join '|') + [Environment]::NewLine + (Get-Location).Path + [Environment]::NewLine + ((Get-ChildItem -Name) -join ',') + [Environment]::NewLine + ((Get-Content -LiteralPath `$s -Raw) -replace '\s', '')); Get-Content -LiteralPath '$reply' -Raw; exit 0")
$fakeYt = Join-Path $scratch 'fake-yt.ps1'
# Writes a fake video where -o points, like yt-dlp does.
[IO.File]::WriteAllText($fakeYt, "Set-Content -LiteralPath '$ytLog' -Value (`$args -join '|'); `$o = `$args[[array]::IndexOf(`$args, '-o') + 1]; Set-Content -LiteralPath (`$o -replace '%\(ext\)s', 'mp4') -Value 'fake'; exit 0")
$fakeFf = Join-Path $scratch 'fake-ffmpeg.ps1'; $ffLog = Join-Path $scratch 'ff.txt'; $ffSize = Join-Path $scratch 'ff-size.txt'
# Writes a fake small copy of the size the case asks for at that frame rate ("30fps 5fps 1fps"); -1 fails like ffmpeg on
# a broken file. The sound check (last argument "-") fails when the case is 'silent'.
[IO.File]::WriteAllText($fakeFf, "`$c = Get-Content -LiteralPath '$ffSize'; if (`$args[-1] -eq '-') { exit [int](`$c[1] -eq 'True') }; Add-Content -LiteralPath '$ffLog' -Value (`$args -join '|'); `$sizes = `$c[0] -split ' '; `$n = [int]`$sizes[[Math]::Min(@(Get-Content -LiteralPath '$ffLog').Count, `$sizes.Count) - 1]; if (`$n -lt 0) { exit 1 }; [IO.File]::WriteAllBytes(`$args[-1], (New-Object byte[] `$n)); exit 0")
$env:CRUCIBLE_AGY_EXE = $fakeAgy; $env:CRUCIBLE_YTDLP_EXE = $fakeYt; $env:CRUCIBLE_FFMPEG_EXE = $fakeFf
$mediaDir = Join-Path $repo ('media-out\test-gemini-video-' + [IO.Path]::GetFileName($scratch))
$outFile = Join-Path $mediaDir 'a.md'
$passed = 0; $failed = 0
function Run([string[]]$WrapperArgs, [string]$Answer = 'Breakdown: hook at 0:00', [switch]$KeepOut, [string]$SmallBytes = '1000', [switch]$Silent) {
    foreach ($f in @($agyLog, $ytLog, $ffLog) + @(if (-not $KeepOut) { $outFile })) { if ([IO.File]::Exists($f)) { [IO.File]::Delete($f) } }
    [IO.File]::WriteAllText($reply, $Answer); [IO.File]::WriteAllLines($ffSize, [string[]]@($SmallBytes, "$Silent"))
    $ErrorActionPreference = 'Continue' # the wrapper's refusals go to stderr
    $text = (& powershell -NoProfile -ExecutionPolicy Bypass -File $wrapper @WrapperArgs 2>&1 | Out-String)
    $agy = if ([IO.File]::Exists($agyLog)) { [IO.File]::ReadAllLines($agyLog) } else { $null }
    @{ code = $LASTEXITCODE; text = $text; agy = $agy; yt = if ([IO.File]::Exists($ytLog)) { [IO.File]::ReadAllText($ytLog).Trim() } else { $null }; ff = @(if ([IO.File]::Exists($ffLog)) { [IO.File]::ReadAllLines($ffLog) }) }
}
function Case([string]$Name, [scriptblock]$Body) {
    try { & $Body; $script:passed++; Write-Output "PASS $Name" } catch { $script:failed++; Write-Output "FAIL $Name : $($_.Exception.Message)" }
}
function Assert($Condition, [string]$Message) { if (-not $Condition) { throw $Message } }

$clip = Join-Path $scratch 'clip.mp4'; [IO.File]::WriteAllText($clip, 'synthetic')
$nursing = Join-Path $scratch 'nursing-a2\lecture.mp4'; [void][IO.Directory]::CreateDirectory((Split-Path $nursing)); [IO.File]::WriteAllText($nursing, 'x')
try {
    Case 'a YouTube URL is downloaded, then agy watches it read-only in a temp folder that is deleted after' {
        $r = Run @('-Source', 'https://youtu.be/Sb5IzEUFqso', '-Out', $outFile)
        Assert ($r.code -eq 0) "exit $($r.code): $($r.text)"
        Assert ($r.yt -match '\|--\|https://youtu\.be/Sb5IzEUFqso$') "yt-dlp args: $($r.yt)"
        Assert ($r.yt -match '(^|\|)--compat-options\|no-certifi\|' -and $r.yt -notmatch 'no-check-certificate') "yt-dlp must check certificates against the Windows store (FREEFALL-1): $($r.yt)"
        $yt = $r.yt -split '\|'; $selector = $yt[[array]::IndexOf($yt, '-f') + 1]
        foreach ($branch in $selector -split '/') { Assert ($branch -match 'height<=360') "uncapped format branch '$branch' in $selector (Codex review)" }
        $parts = $r.agy[0] -split '\|'
        Assert ($parts[0] -eq '-p' -and $parts[1] -match 'CANNOT VIEW VIDEO' -and $parts[1] -match 'timestamped breakdown') "prompt: $($parts[1])"
        Assert (($parts[2..10] -join '|') -match "^--add-dir\|.+crucible-gemini-video-[0-9a-f]+\|--mode\|plan\|--sandbox\|--settings\|.+\.settings\.json\|--print-timeout\|900s$") "agy args: $($r.agy[0])"
        Assert ($r.agy[2] -eq 'small.mp4' -and $parts[1] -match '\\small\.mp4 ') "agy must see only the small copy: $($r.agy[2])"
        $s = $r.agy[3] | ConvertFrom-Json
        Assert ($s.useG1Credits -eq $false -and $s.enableTerminalSandbox -eq $true -and $s.allowNonWorkspaceAccess -eq $false) "settings: $($r.agy[3])"
        foreach ($d in 'command(*)', 'mcp(crucible-tools_higgsfield/*)', 'mcp(crucible-tools_rea/*)') { Assert (@($s.permissions.deny) -contains $d) "deny lacks $d" }
        Assert (-not @(Get-ChildItem -LiteralPath ([IO.Path]::GetTempPath()) -Filter ((Split-Path $r.agy[1] -Leaf) + '.settings.json')).Count) 'settings file left behind'
        Assert (-not (Test-Path -LiteralPath $r.agy[1])) "temp folder left behind: $($r.agy[1])"
        Assert ([IO.File]::ReadAllText($outFile) -match 'Breakdown: hook at 0:00') 'answer not written'
    }
    Case 'a local file is copied in, not downloaded; -Question and -Model pass through' {
        $r = Run @('-Source', $clip, '-Out', $outFile, '-Question', 'What colour is the logo?', '-Model', 'gemini-4-neon-high')
        Assert ($r.code -eq 0 -and $null -eq $r.yt) "code $($r.code), yt $($r.yt)"
        Assert ($r.agy[0] -match 'What colour is the logo\?' -and $r.agy[0] -match '\|--model\|gemini-4-neon-high$') "agy args: $($r.agy[0])"
    }
    Case 'an existing -Out hard-linked to a file outside media-out/ leaves that file untouched (Codex review)' {
        $target = Join-Path $scratch 'tracked.md'; [IO.File]::WriteAllText($target, 'original')
        [void][IO.Directory]::CreateDirectory($mediaDir)
        if ([IO.File]::Exists($outFile)) { [IO.File]::Delete($outFile) }
        $null = & cmd.exe /d /c mklink /H "$outFile" "$target" 2>&1
        Assert ([IO.File]::Exists($outFile)) 'hard link not created'
        $r = Run @('-Source', $clip, '-Out', $outFile) -KeepOut
        Assert ($r.code -eq 0) "exit $($r.code)"
        Assert ([IO.File]::ReadAllText($target) -eq 'original') 'wrote through the hard link'
        Assert ([IO.File]::ReadAllText($outFile) -match 'Breakdown') 'answer not written'
    }
    Case 'CANNOT VIEW VIDEO exits 3 and writes nothing' {
        $r = Run @('-Source', $clip, '-Out', $outFile) 'CANNOT VIEW VIDEO'
        Assert ($r.code -eq 3 -and -not [IO.File]::Exists($outFile)) "code $($r.code)"
    }
    Case 'a copy that is still too big, or one ffmpeg cannot make, stops before agy is asked (FREEFALL-1)' {
        $r = Run @('-Source', $clip, '-Out', $outFile) -SmallBytes '9000000 7000000 6000000'
        Assert ($r.code -eq 3 -and $null -eq $r.agy -and $r.text -match 'too long' -and $r.ff.Count -eq 3) "big: code $($r.code), $($r.text)"
        $r = Run @('-Source', $clip, '-Out', $outFile) -SmallBytes '-1'
        Assert ($r.code -eq 1 -and $null -eq $r.agy -and $r.text -match 'ffmpeg failed') "broken: code $($r.code), $($r.text)"
    }
    Case 'the copy loses pictures only when it must, and a film without sound gets a silent track (FREEFALL-1)' {
        $r = Run @('-Source', $clip, '-Out', $outFile)
        Assert ($r.code -eq 0 -and $r.ff.Count -eq 1 -and $r.ff[0] -match '\|fps=30:eof_action=pass,scale=.*max\(2,' -and $r.ff[0] -notmatch 'anullsrc') "short: $($r.ff -join ' ; ')"
        $r = Run @('-Source', $clip, '-Out', $outFile) -SmallBytes '9000000 3000000' -Silent
        Assert ($r.code -eq 0 -and $r.ff.Count -eq 2 -and $r.ff[1] -match 'anullsrc.*\|-shortest\|.*\|fps=5:' -and $r.agy[0] -match 'has no sound') "long, silent: $($r.ff -join ' ; ')"
    }
    Case 'a private file is refused before anything runs' {
        $r = Run @('-Source', $nursing, '-Out', $outFile)
        Assert ($r.code -eq 2 -and $null -eq $r.agy) "code $($r.code)"
    }
    Case '-Out outside media-out/ is refused' {
        $r = Run @('-Source', $clip, '-Out', (Join-Path $scratch 'x.md'))
        Assert ($r.code -eq 2 -and $null -eq $r.agy) "code $($r.code)"
    }
    Case 'other URLs, unknown options and odd model names are refused' {
        foreach ($a in @(@('-Source', 'https://example.com/v.mp4', '-Out', $outFile), @('-Source', $clip, '-Out', $outFile, '-Sandbox', 'x'), @('-Source', $clip, '-Out', $outFile, '-Model', '--dangerously-skip-permissions'))) {
            $r = Run $a; Assert ($r.code -eq 2 -and $null -eq $r.agy) "ran: $($a -join ' ')"
        }
    }
} finally {
    Remove-Item -LiteralPath $scratch, $mediaDir -Recurse -Force -ErrorAction SilentlyContinue
}
Write-Output "$passed passed, $failed failed"
if ($failed) { exit 1 }
