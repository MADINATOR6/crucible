$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'invoke-external-tool.ps1')
# Shared MoneyPrinterTurbo (MPT) entry point for Claude and Codex. Free path only:
#   mpt.ps1 version | help | run -Project <name> <cli.py args...>
# Runs go through mpt-launch.py (Windows certificates; captions for your own narration file).
# --video-script-file <UTF-8 text file> (this wrapper's own option) keeps quotes, accents and line breaks, which
# "powershell -File" can drop from --video-script text.
# --stop-at subtitle needs no clips: it gives the narration MP3 and timed captions (SRT) for another edit.
# MPT_HOME (config.toml, any keys, task storage) is fixed outside the repo; the finished MP4, MP3 and SRT
# are copied to gitignored media-out/mpt/<project>/.
$repo = Split-Path -Parent $PSScriptRoot
$mptDir = if ($env:CRUCIBLE_MPT_DIR) { $env:CRUCIBLE_MPT_DIR } else { Join-Path $env:USERPROFILE '.local\share\claude-codex-tools\MoneyPrinterTurbo' }
$python = Join-Path $mptDir '.venv\Scripts\python.exe'
# Fixed, never inherited: an MPT_HOME inside the repo would put config and keys in the checkout.
$env:MPT_HOME = Join-Path $env:LOCALAPPDATA 'Crucible\mpt'
if (-not (Test-Path -LiteralPath $python)) { [Console]::Error.WriteLine("MPT not installed at $mptDir (see EXTERNAL-TOOLS.md, MoneyPrinterTurbo)."); exit 2 }
$cli = Join-Path $mptDir 'cli.py'
$launcher = Join-Path $PSScriptRoot 'mpt-launch.py'
$command, $rest = $args
$rest = @($rest | Where-Object { $null -ne $_ })

# Allowlist of cli.py options (full names only; argparse would accept abbreviations). Anything that
# reaches an LLM, a paid generator, paid music or paid TTS is absent: --video-subject, prompts,
# --confirm-*, --sonilo-bgm-prompt, --video-music-prompt, --task-id, --batch-file.
$valueOptions = @('--video-script','--video-terms','--video-language','--video-source','--video-materials','--stop-at',
    '--video-count','--video-aspect','--video-fit-mode','--video-concat-mode','--image-motion','--video-transition-mode',
    '--video-clip-duration','--video-clip-speed','--n-threads','--voice-name','--voice-volume','--voice-rate',
    '--custom-audio-file','--bgm-type','--bgm-file','--bgm-volume','--font-name','--subtitle-position',
    '--subtitle-display-mode','--subtitle-animation','--custom-position','--text-fore-color','--font-size',
    '--stroke-color','--stroke-width','--subtitle-background-color')
$flagOptions = @('--match-materials-to-script','--no-match-materials-to-script','--subtitle-enabled','--no-subtitle-enabled',
    '--subtitle-background-enabled','--no-subtitle-background-enabled','--rounded-subtitle-background','--no-rounded-subtitle-background')

# Filled in when the caller does not choose. MPT's own defaults are stock footage that needs a key, random
# bundled music, clips in random order and a Microsoft font; Be Vietnam Pro is under the Open Font License.
$defaults = [ordered]@{ '--video-source' = 'local'; '--bgm-type' = 'none'; '--video-concat-mode' = 'sequential'; '--font-name' = 'BeVietnamPro-Bold.ttf' }

# Returns the reason to refuse, or ''. Fills $opts with the given options.
function Test-FreeRun([string[]]$CliArgs, [hashtable]$opts) {
    for ($i = 0; $i -lt $CliArgs.Count; $i++) {
        $name, $value = $CliArgs[$i] -split '=', 2
        if ($flagOptions -contains $name -and $null -eq $value) {
            $opposite = if ($name -like '--no-*') { '--' + $name.Substring(5) } else { '--no-' + $name.Substring(2) }
            if ($opts.ContainsKey($opposite)) { return "$opposite and $name contradict each other" }
            $opts[$name] = $true; continue
        }
        if ($valueOptions -notcontains $name) { return "option not allowed: $($CliArgs[$i])" }
        if ($null -eq $value) { $i++; if ($i -ge $CliArgs.Count) { return "missing value for $name" }; $value = $CliArgs[$i] }
        if ($opts.ContainsKey($name)) { return "repeated option: $name" }
        $opts[$name] = $value
    }
    if (-not $opts['--video-script']) { return '--video-script or --video-script-file is required (no LLM script generation)' }
    if ($opts.ContainsKey('--video-source') -and $opts['--video-source'] -ne 'local') { return 'only --video-source local is allowed (your own clips)' }
    if ($opts.ContainsKey('--stop-at') -and $opts['--stop-at'] -notin @('audio','subtitle','video')) { return '--stop-at must be audio, subtitle or video' }
    if ($opts['--stop-at'] -notin @('audio','subtitle') -and -not $opts['--video-materials']) { return '--video-materials is required (or --stop-at audio|subtitle for the voice and captions alone)' }
    if ($opts['--stop-at'] -eq 'subtitle' -and $opts.ContainsKey('--voice-volume')) { return '--voice-volume has no effect with --stop-at subtitle; set the volume in your edit' }
    if ($opts.ContainsKey('--bgm-type') -and $opts['--bgm-type'] -notin @('none','custom')) { return '--bgm-type must be none or custom (bundled music is not cleared for publishing; AI music is paid)' }
    if ($opts['--bgm-type'] -eq 'custom') {
        # Only your own tracks, as a bare filename placed in MPT_HOME\storage\bgm (never resource/songs).
        $bgm = $opts['--bgm-file']
        if (-not $bgm -or $bgm -match '[\\/:]' -or -not (Test-Path -LiteralPath (Join-Path $env:MPT_HOME "storage\bgm\$bgm") -PathType Leaf)) {
            return "--bgm-type custom needs --bgm-file <name> of a file in $env:MPT_HOME\storage\bgm"
        }
    } elseif ($opts.ContainsKey('--bgm-file')) { return '--bgm-file needs --bgm-type custom' }
    if ($opts.ContainsKey('--custom-audio-file')) {
        # MPT uses the named voice, paid ones included, whenever it sees no audio file; so never accept both.
        if ($opts.ContainsKey('--voice-name')) { return '--custom-audio-file replaces the voice; leave --voice-name out' }
        $own = "$($opts['--custom-audio-file'])".Trim() # MPT trims it too
        if (-not $own -or -not (Test-Path -LiteralPath $own -PathType Leaf)) { return "--custom-audio-file not found: $own" }
        return ''
    }
    $voice = $opts['--voice-name']
    $edgeVoice = $voice -cmatch '^[a-z]{2,3}-[A-Z][A-Za-z]+(-[A-Za-z]+)?-[A-Za-z]+Neural-(Male|Female)$'
    if ($voice -ne 'no-voice' -and -not $edgeVoice) {
        return '--voice-name must be an Edge TTS voice (e.g. en-US-AndrewNeural-Male) or no-voice, or pass --custom-audio-file'
    }
    return ''
}

switch ($command) {
    'version' {
        Write-Output "MPT dir: $mptDir"
        Write-Output "MPT_HOME: $env:MPT_HOME"
        & git -C $mptDir rev-parse HEAD
        exit (Invoke-ExternalTool $python @('-I', '-c', 'import sys,tomllib;print(sys.version.split()[0]);print(tomllib.load(open(sys.argv[1],"rb"))["project"]["version"])', (Join-Path $mptDir 'pyproject.toml')))
    }
    'help' { exit (Invoke-ExternalTool $python @($cli, '--help')) }
    'run' {
        if ($rest.Count -lt 2 -or $rest[0] -ne '-Project' -or $rest[1] -notmatch '^[A-Za-z0-9._-]+$') {
            [Console]::Error.WriteLine('Usage: mpt.ps1 run -Project <name> <cli.py args...>'); exit 2
        }
        $project = $rest[1]
        $cliArgs = @($rest | Select-Object -Skip 2)
        $at = [array]::IndexOf($cliArgs, '--video-script-file')
        if ($at -ge 0) {
            $file = if ($at + 1 -lt $cliArgs.Count) { $cliArgs[$at + 1] }
            if (-not $file -or -not (Test-Path -LiteralPath $file -PathType Leaf)) { [Console]::Error.WriteLine("Refused: --video-script-file not found: $file"); exit 2 }
            $text = [IO.File]::ReadAllText((Resolve-Path -LiteralPath $file).ProviderPath).Trim()
            $cliArgs = @(for ($i = 0; $i -lt $cliArgs.Count; $i++) { if ($i -eq $at) { "--video-script=$text" } elseif ($i -ne $at + 1) { $cliArgs[$i] } })
        }
        $opts = @{}
        $problem = Test-FreeRun $cliArgs $opts
        if ($problem) { [Console]::Error.WriteLine("Refused: $problem. See EXTERNAL-TOOLS.md, MoneyPrinterTurbo."); exit 2 }
        foreach ($name in $defaults.Keys) { if (-not $opts.ContainsKey($name)) { $cliArgs += @($name, $defaults[$name]) } }
        $taskId = [guid]::NewGuid().ToString()
        $code = Invoke-ExternalTool $python (@($launcher, $cli) + $cliArgs + @('--task-id', $taskId))
        $taskDir = Join-Path $env:MPT_HOME "storage\tasks\$taskId"
        $out = Join-Path $repo "media-out\mpt\$project"
        $results = @(Get-ChildItem -LiteralPath $taskDir -File -ErrorAction SilentlyContinue | Where-Object { $_.Length -and ($_.Name -like 'final*.mp4' -or $_.Name -like 'audio-export-*.mp3' -or $_.Name -in @('audio.mp3','subtitle.srt')) })
        # --stop-at audio with --voice-volume writes the adjusted narration to its own file; that one is the result.
        if ($results.Name -like 'audio-export-*') { $results = @($results | Where-Object { $_.Name -ne 'audio.mp3' }) }
        if ($results.Count) {
            New-Item -ItemType Directory -Force -Path $out | Out-Null
            foreach ($r in $results) {
                $dest = Join-Path $out "$($taskId.Substring(0,8))-$($r.Name -replace '^audio-export-.*$', 'audio.mp3')"
                Copy-Item -LiteralPath $r.FullName -Destination $dest
                Write-Output "Saved: $dest"
            }
        }
        Write-Output "Task folder: $taskDir"
        # MPT only logs a warning when captions fail and still reports success.
        $wantsCaptions = $opts['--stop-at'] -ne 'audio' -and -not $opts.ContainsKey('--no-subtitle-enabled')
        if ($code -eq 0 -and $wantsCaptions -and 'subtitle.srt' -notin $results.Name) {
            [Console]::Error.WriteLine('No captions were made; see the log above. Pass --no-subtitle-enabled if you want none.'); $code = 1
        }
        exit $code
    }
    default { [Console]::Error.WriteLine('Usage: mpt.ps1 version | help | run -Project <name> <cli.py args...>'); exit 2 }
}
