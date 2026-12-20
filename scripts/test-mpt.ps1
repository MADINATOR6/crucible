$ErrorActionPreference = 'Stop'
# Offline checks for scripts/mpt.ps1 and scripts/mpt-launch.py (MPT-4): a stand-in MoneyPrinterTurbo records what it
# is given and writes the files a real run writes. No network, no voice, no render.
# Run: powershell -NoProfile -ExecutionPolicy Bypass -File scripts\test-mpt.ps1
. (Join-Path $PSScriptRoot 'invoke-external-tool.ps1')
$utf8 = New-Object Text.UTF8Encoding($false)
$temp = Join-Path ([IO.Path]::GetTempPath()) ('crucible-mpt-test-' + [Guid]::NewGuid().ToString('N').Substring(0, 8))
# The wrapper writes to media-out/ next to its own scripts folder, so a copy in temp keeps the checkout clean.
$scripts = Join-Path $temp 'repo\scripts'; $mpt = Join-Path $temp 'mpt'; $record = Join-Path $temp 'record.json'
$null = New-Item -ItemType Directory -Force -Path $scripts, (Join-Path $mpt 'app\config'), (Join-Path $temp 'local')
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'mpt.ps1'), (Join-Path $PSScriptRoot 'mpt-launch.py'), (Join-Path $PSScriptRoot 'invoke-external-tool.ps1') -Destination $scripts
$wrapper = Join-Path $scripts 'mpt.ps1'
$python = Find-CruciblePython
[IO.File]::WriteAllText((Join-Path $mpt 'app\__init__.py'), '', $utf8)
[IO.File]::WriteAllText((Join-Path $mpt 'app\config\__init__.py'), '', $utf8)
[IO.File]::WriteAllText((Join-Path $mpt 'app\config\config.py'), "app = {'subtitle_provider': 'edge'}`nwhisper = {'model_size': 'large-v3'}`n", $utf8)
[IO.File]::WriteAllText((Join-Path $mpt 'cli.py'), @'
import json, os, ssl, sys
from app.config import config

# Like edge_tts: a context that names its own short list of roots. One Windows root stands in for certifi.
pem = os.path.join(os.environ["TEST_TEMP"], "one-root.pem")
roots = [der for der, kind, trust in ssl.enum_certificates("ROOT") if kind == "x509_asn"]
with open(pem, "w") as f:
    f.write(ssl.DER_cert_to_PEM_cert(roots[0]))
context = ssl.create_default_context(cafile=pem)
args = sys.argv[1:]
with open(os.path.join(os.environ["TEST_TEMP"], "record.json"), "w") as f:
    json.dump({"args": args, "roots": len(context.get_ca_certs()), "verify": context.verify_mode == ssl.CERT_REQUIRED,
               "host": context.check_hostname, "provider": config.app["subtitle_provider"],
               "model": config.whisper["model_size"], "offline": os.environ.get("HF_HUB_OFFLINE")}, f)
folder = os.path.join(os.environ["MPT_HOME"], "storage", "tasks", args[args.index("--task-id") + 1])
os.makedirs(folder)
stop = args[args.index("--stop-at") + 1] if "--stop-at" in args else "video"
names = ["script.json", "audio.mp3"]
if stop != "audio" and not os.environ.get("TEST_NO_CAPTIONS"):
    names.append("subtitle.srt")
if os.environ.get("TEST_EMPTY_CAPTIONS"):
    open(os.path.join(folder, "subtitle.srt"), "w").close()
if stop == "video":
    names += ["combined-1.mp4", "final-1.mp4"]
if stop == "audio" and "--voice-volume" in args:
    names.append("audio-export-x1_y.mp3")
for name in names:
    with open(os.path.join(folder, name), "w") as f:
        f.write(name)
sys.exit(int(os.environ.get("TEST_EXIT", "0")))
'@, $utf8)
& $python -I -m venv --without-pip (Join-Path $mpt '.venv')
$saved = @{}; foreach ($n in 'LOCALAPPDATA','CRUCIBLE_MPT_DIR','TEST_TEMP','TEST_NO_CAPTIONS','TEST_EMPTY_CAPTIONS','TEST_EXIT','HF_HUB_OFFLINE','MPT_HOME') { $saved[$n] = [Environment]::GetEnvironmentVariable($n, 'Process') }
$env:LOCALAPPDATA = Join-Path $temp 'local'; $env:CRUCIBLE_MPT_DIR = $mpt; $env:TEST_TEMP = $temp; $env:HF_HUB_OFFLINE = $null
$script:passed = 0; $script:failed = 0
function Run([string[]]$CliArgs) {
    if (Test-Path -LiteralPath $record) { Remove-Item -LiteralPath $record }
    # In this process: faster, and quotes arrive as written ("exit" ends only the called script).
    $stderr = New-Object IO.StringWriter; $before = [Console]::Error; [Console]::SetError($stderr)
    try { $text = (& $wrapper run -Project p1 @CliArgs | Out-String) } finally { [Console]::SetError($before) }
    $text += $stderr.ToString()
    $r = @{ code = $LASTEXITCODE; text = $text; rec = $null }
    if (Test-Path -LiteralPath $record) { $r.rec = [IO.File]::ReadAllText($record) | ConvertFrom-Json }
    $r.saved = @([regex]::Matches($text, 'Saved: .+?[\\/][0-9a-f]{8}-([\w.-]+)') | ForEach-Object { $_.Groups[1].Value } | Sort-Object)
    $r
}
function Assert($Condition, [string]$Message) { if (-not $Condition) { throw $Message } }
function Case([string]$Name, [scriptblock]$Body) {
    try { & $Body; $script:passed++; Write-Output "PASS $Name" } catch { $script:failed++; Write-Output "FAIL $Name : $($_.Exception.Message)" }
}
function Opt($Rec, [string]$Name) { $i = [array]::IndexOf(@($Rec.args), $Name); if ($i -ge 0) { $Rec.args[$i + 1] } }
$script1 = @('--video-script', 'One "quoted" line.'); $voice = @('--voice-name', 'en-US-AndrewNeural-Male'); $clips = @('--video-materials', 'a.mp4,b.mp4')
$myVoice = Join-Path $temp 'me.wav'; [IO.File]::WriteAllText($myVoice, 'sound', $utf8)
try {
    Case 'a plain video run gets the safe defaults, all Windows roots with checks on, and its MP4, MP3 and SRT saved' {
        $r = Run ($script1 + $voice + $clips)
        Assert ($r.code -eq 0) "exit $($r.code): $($r.text)"
        Assert ((Opt $r.rec '--video-source') -eq 'local' -and (Opt $r.rec '--bgm-type') -eq 'none' -and (Opt $r.rec '--video-concat-mode') -eq 'sequential' -and (Opt $r.rec '--font-name') -eq 'BeVietnamPro-Bold.ttf') "args: $($r.rec.args -join '|')"
        Assert ((Opt $r.rec '--video-script') -eq 'One "quoted" line.') 'script text changed on the way'
        Assert ($r.rec.roots -gt 1 -and $r.rec.verify -and $r.rec.host) "roots $($r.rec.roots), verify $($r.rec.verify), host $($r.rec.host)"
        Assert ($r.rec.provider -eq 'edge' -and $r.rec.offline -eq '1') "provider $($r.rec.provider), offline $($r.rec.offline)"
        Assert (($r.saved -join ',') -eq 'audio.mp3,final-1.mp4,subtitle.srt') "saved: $($r.saved -join ',')"
    }
    Case 'what the caller chooses wins over the defaults and is passed once' {
        $r = Run ($script1 + $voice + $clips + @('--video-concat-mode=random', '--font-name', 'Charm-Bold.ttf', '--bgm-type', 'none', '--video-source', 'local'))
        Assert ($r.code -eq 0) "exit $($r.code): $($r.text)"
        $all = $r.rec.args -join '|'
        Assert ($all -match '--video-concat-mode=random' -and $all -notmatch 'sequential' -and $all -notmatch 'BeVietnam' -and ([regex]::Matches($all, '--bgm-type')).Count -eq 1) "args: $all"
    }
    Case '--stop-at subtitle and audio need no clips' {
        $r = Run ($script1 + $voice + @('--stop-at', 'subtitle'))
        Assert ($r.code -eq 0 -and ($r.saved -join ',') -eq 'audio.mp3,subtitle.srt') "exit $($r.code), saved $($r.saved -join ','): $($r.text)"
        $r = Run ($script1 + $voice + @('--stop-at', 'audio'))
        Assert ($r.code -eq 0 -and ($r.saved -join ',') -eq 'audio.mp3') "exit $($r.code), saved $($r.saved -join ',')"
    }
    Case '--stop-at audio with a volume saves the adjusted narration, not the original' {
        $r = Run ($script1 + $voice + @('--stop-at', 'audio', '--voice-volume', '0.5'))
        Assert ($r.code -eq 0 -and ($r.saved -join ',') -eq 'audio.mp3') "exit $($r.code), saved $($r.saved -join ',')"
        $file = [regex]::Match($r.text, 'Saved: (.+)').Groups[1].Value.Trim()
        Assert ([IO.File]::ReadAllText($file) -eq 'audio-export-x1_y.mp3') "wrong file copied: $([IO.File]::ReadAllText($file))"
    }
    Case '--video-script-file keeps quotes, accents, dashes and line breaks' {
        $file = Join-Path $temp 'my script.txt'
        $words = '- She said "go" = ' + [char]0x2018 + 'now' + [char]0x2019 + ' ' + [char]0x2014 + ' caf' + [char]0xE9 + ".`nSecond line."
        [IO.File]::WriteAllText($file, "$words`n", $utf8)
        $r = Run ($voice + @('--video-script-file', $file) + $clips)
        Assert ($r.code -eq 0 -and @($r.rec.args) -ccontains "--video-script=$words") "exit $($r.code): $($r.rec.args -join '|') $($r.text)"
        $r = Run ($voice + $clips + @('--video-script-file', (Join-Path $temp 'gone.txt')))
        Assert ($r.code -eq 2 -and $null -eq $r.rec) "a missing file: exit $($r.code)"
        $r = Run ($script1 + $voice + $clips + @('--video-script-file', $file))
        Assert ($r.code -eq 2 -and $null -eq $r.rec) "two scripts: exit $($r.code)"
    }
    Case 'your own narration file switches this run to the English speech model, without downloads' {
        foreach ($own in @('--custom-audio-file', $myVoice), @(, "--custom-audio-file=$myVoice"), @(, "--custom-audio-file= $myVoice")) {
            $r = Run ($script1 + $clips + $own)
            Assert ($r.code -eq 0 -and $r.rec.provider -eq 'whisper' -and $r.rec.model -eq 'small.en' -and $r.rec.offline -eq '1') "exit $($r.code), $($r.rec.provider), $($r.rec.model), $($r.rec.offline): $($r.text)"
        }
    }
    Case 'missing captions fail the run, unless captions were switched off' {
        $env:TEST_NO_CAPTIONS = '1'
        try {
            $r = Run ($script1 + $voice + $clips)
            Assert ($r.code -eq 1 -and $r.text -match 'No captions were made' -and 'final-1.mp4' -in $r.saved) "exit $($r.code): $($r.text)"
            $r = Run ($script1 + $voice + $clips + @('--no-subtitle-enabled'))
            Assert ($r.code -eq 0) "exit $($r.code): $($r.text)"
            $env:TEST_EMPTY_CAPTIONS = '1'
            $r = Run ($script1 + $voice + $clips)
            Assert ($r.code -eq 1 -and 'subtitle.srt' -notin $r.saved) "an empty captions file: exit $($r.code)"
        } finally { $env:TEST_NO_CAPTIONS = $null; $env:TEST_EMPTY_CAPTIONS = $null }
    }
    Case 'a failed run keeps its exit code' {
        $env:TEST_EXIT = '3'
        try { $r = Run ($script1 + $voice + $clips); Assert ($r.code -eq 3) "exit $($r.code)" } finally { $env:TEST_EXIT = $null }
    }
    $base = $script1 + $voice + $clips
    $refused = [ordered]@{
        'stock footage'            = $base + @('--video-source', 'pexels')
        'a paid video source'      = $base + @('--video-source=wavespeed')
        'bundled random music'     = $base + @('--bgm-type', 'random')
        'paid AI music'            = $base + @('--bgm-type', 'sonilo')
        'a music file without type' = $base + @('--bgm-file', 'x.mp3')
        'no script'                = $voice + $clips
        'a topic for an LLM'       = $base + @('--video-subject', 'cats')
        'a shortened option name'  = $base + @('--video-sub', 'cats')
        'a batch file'             = $base + @('--batch-file', 'jobs.jsonl')
        'a charge confirmation'    = $base + @('--confirm-hiapi-charge')
        'no clips for a video'     = $script1 + $voice
        '--stop-at terms'          = $script1 + $voice + @('--stop-at', 'terms')
        'a paid voice'             = $script1 + $clips + @('--voice-name', 'elevenlabs:abc')
        'a paid voice behind a blank audio file' = $script1 + $clips + @('--custom-audio-file', ' ', '--voice-name', 'elevenlabs:abc')
        'your own audio and a voice' = $base + @('--custom-audio-file', $myVoice)
        'a blank audio file'       = $script1 + $clips + @('--custom-audio-file= ')
        'a missing audio file'     = $script1 + $clips + @('--custom-audio-file', (Join-Path $temp 'gone.wav'))
        'no voice chosen'          = $script1 + $clips
        'captions on and off'      = $base + @('--no-subtitle-enabled', '--subtitle-enabled')
        'a volume that would be ignored' = $script1 + $voice + @('--stop-at', 'subtitle', '--voice-volume', '0.5')
        'an option given twice'    = $base + @('--video-materials', 'c.mp4')
    }
    foreach ($name in $refused.Keys) {
        Case "refused before anything runs: $name" {
            $r = Run $refused[$name]
            Assert ($r.code -eq 2 -and $null -eq $r.rec -and $r.text -match 'Refused:') "exit $($r.code), ran $($null -ne $r.rec): $($r.text)"
        }
    }
} finally {
    foreach ($n in $saved.Keys) { [Environment]::SetEnvironmentVariable($n, $saved[$n], 'Process') }
    Remove-Item -LiteralPath $temp -Recurse -Force -ErrorAction SilentlyContinue
}
Write-Output "$script:passed passed, $script:failed failed"
if ($script:failed) { exit 1 }
