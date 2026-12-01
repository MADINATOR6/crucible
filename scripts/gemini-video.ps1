$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'invoke-external-tool.ps1')
# Headless video analysis on the user's Google AI Pro plan (GEMINI-VIDEO-1, user request 2026-12-01).
#   gemini-video.ps1 -Source <YouTube URL | local video file> -Out <file under media-out/> [-Question <text>] [-Model <agy model>]
# agy cannot open YouTube links itself, so a URL is downloaded (yt-dlp, 360p or less) into a fresh temp folder; a local
# file is checked against the privacy rules and copied there. agy then watches it read-only (--mode plan) with only
# that folder added, and its answer is written to -Out. The temp folder is always deleted.
# Exit: 0 written, 2 usage or refused, 3 agy could not view the video, else the failing tool's exit code.
$repo = Split-Path -Parent $PSScriptRoot
$agy = if ($env:CRUCIBLE_AGY_EXE) { $env:CRUCIBLE_AGY_EXE } else { Join-Path $env:USERPROFILE '.local\agy\bin\agy.exe' }
$ytdlp = if ($env:CRUCIBLE_YTDLP_EXE) { $env:CRUCIBLE_YTDLP_EXE } else { 'yt-dlp' }
$defaultQuestion = 'Give a timestamped breakdown of this video: the hook in the first 3 seconds, every cut or scene with timestamps and duration, visual and animation style (2D/3D, characters, camera moves, transitions), on-screen text and caption style, voice tone, music and sound effects, pacing, and what makes it engaging. End with reusable techniques for making non-bland animated Shorts.'

function Stop-Usage([string]$Message) { [Console]::Error.WriteLine($Message); exit 2 }

# Same private-path rules as gemini-api.ps1 (kept in step by hand; both scripts are small).
function Test-Private([string]$Full) {
    $rel = $Full.Replace('\', '/')
    $patterns = @('(^|/)\.env($|\.)', '\.(pem|key|pfx|p12|xlsx|xls|xlsm)$', '(^|/)id_rsa', '(^|/)nursing-a2/', '(^|/)lifting-tracker/(data/)?private/', '(^|/)Status/\.runs/', '(^|/)\.git/')
    foreach ($p in @((Get-Content -LiteralPath (Join-Path $repo 'ccx/policy.json') -Raw | ConvertFrom-Json).privacy.excludePaths)) {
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

# Runs agy and returns its stdout. Same Windows C-runtime quoting as Invoke-ExternalTool, but stdout is captured.
function Invoke-Capture([string]$Executable, [string[]]$ToolArguments, [string]$WorkDir) {
    $command = Get-Command $Executable -ErrorAction Stop
    if ($command.CommandType -eq 'ExternalScript') {
        Push-Location $WorkDir
        try { $text = (& $command.Source @ToolArguments | Out-String); return @{ code = $LASTEXITCODE; text = $text } } finally { Pop-Location }
    }
    $quoted = @($ToolArguments | ForEach-Object { '"' + ([regex]::Replace([regex]::Replace($_, '(\\*)"', '$1$1\"'), '(\\+)$', '$1$1')) + '"' }) -join ' '
    $info = New-Object Diagnostics.ProcessStartInfo -Property @{ FileName = $command.Source; Arguments = $quoted; UseShellExecute = $false; RedirectStandardOutput = $true; WorkingDirectory = $WorkDir }
    $info.StandardOutputEncoding = [Text.Encoding]::UTF8
    $child = [Diagnostics.Process]::Start($info)
    try { $text = $child.StandardOutput.ReadToEnd(); $child.WaitForExit(); return @{ code = $child.ExitCode; text = $text } }
    finally { $child.Dispose() }
}

$source = $null; $out = $null; $question = $defaultQuestion; $model = $null
for ($i = 0; $i -lt $args.Count; $i++) {
    $name = $args[$i]
    if ($name -notin @('-Source', '-Out', '-Question', '-Model')) { Stop-Usage "option not allowed: $name" }
    $i++; if ($i -ge $args.Count) { Stop-Usage "missing value for $name" }
    switch ($name) { '-Source' { $source = $args[$i] } '-Out' { $out = $args[$i] } '-Question' { $question = $args[$i] } '-Model' { $model = $args[$i] } }
}
if (-not $source -or -not $out) { Stop-Usage 'Usage: gemini-video.ps1 -Source <YouTube URL | local video file> -Out <file under media-out/> [-Question <text>] [-Model <agy model>]' }
if ($model -and $model -notmatch '^[a-z0-9][a-z0-9.-]{0,60}$') { Stop-Usage "model not allowed: $model" }
$isUrl = $source -match '^https://(www\.)?(youtube\.com/(watch\?v=|shorts/)|youtu\.be/)[A-Za-z0-9_-]+'
if (-not $isUrl -and $source -match '^[a-z]+://') { Stop-Usage "only local files and YouTube URLs are allowed: $source" }

# -Out only under this checkout's gitignored media-out/, and never through a link out of it (as gemini-api.ps1).
$outFull = [IO.Path]::GetFullPath($out)
$mediaOut = [IO.Path]::GetFullPath($repo).TrimEnd('\') + '\media-out\'
if (-not $outFull.StartsWith($mediaOut, [StringComparison]::OrdinalIgnoreCase)) { Stop-Usage "-Out must be under media-out/: $out" }
[void][IO.Directory]::CreateDirectory($mediaOut)
$finalMedia = [CrucibleFinalPath]::Get($mediaOut.TrimEnd('\')).TrimEnd('\') + '\'
if (-not $finalMedia.Equals($mediaOut, [StringComparison]::OrdinalIgnoreCase)) { Stop-Usage 'media-out/ is a link; refusing to write through it' }
$outDir = [IO.Path]::GetDirectoryName($outFull); $existing = $outDir
while (-not [IO.Directory]::Exists($existing)) { $existing = [IO.Path]::GetDirectoryName($existing) }
if (-not ([CrucibleFinalPath]::Get($existing).TrimEnd('\') + '\').StartsWith($finalMedia, [StringComparison]::OrdinalIgnoreCase)) { Stop-Usage "-Out leaves media-out/ through a link: $out" }

if (-not $isUrl) {
    $full = [IO.Path]::GetFullPath($source)
    if (-not [IO.File]::Exists($full)) { Stop-Usage "not a file: $source" }
    $final = [CrucibleFinalPath]::Get($full)
    if ((Test-Private $full) -or (Test-Private $final)) { Stop-Usage "refused: $source is private (privacy.excludePaths, secrets or workbooks)" }
}

$temp = Join-Path ([IO.Path]::GetTempPath()) ('crucible-gemini-video-' + [Guid]::NewGuid().ToString('N').Substring(0, 12))
[void][IO.Directory]::CreateDirectory($temp)
$settingsFile = $null
try {
    if ($isUrl) {
        # Every branch is height-capped: no unrestricted fallback (Codex review).
        $code = Invoke-ExternalTool $ytdlp @('-q', '--no-playlist', '-f', 'bv*[height<=360][ext=mp4]+ba[ext=m4a]/b[height<=360]', '--merge-output-format', 'mp4', '-o', (Join-Path $temp 'video.%(ext)s'), '--', $source)
        if ($code -ne 0) { [Console]::Error.WriteLine("yt-dlp failed (exit $code)"); exit $code }
    } else {
        Copy-Item -LiteralPath $final -Destination (Join-Path $temp ('video' + [IO.Path]::GetExtension($final)))
    }
    $video = @(Get-ChildItem -LiteralPath $temp -File | Where-Object { $_.Name -like 'video.*' })[0]
    if (-not $video) { [Console]::Error.WriteLine('no video file to analyse'); exit 2 }
    $prompt = "Open and watch the local video file $($video.FullName) with your built-in file viewing. Do NOT run shell commands or download anything. If you cannot see its frames and hear its audio, reply exactly CANNOT VIEW VIDEO and nothing else. Answer only from what you see and hear; never guess. Task: $question"
    # Same session settings as codex-dispatch.ps1's read-only agy runs (Codex review): no AI credits, terminal
    # sandbox on, nothing outside the workspace, no shell at all, and the credit-spending/target-running MCP tools denied.
    $settingsFile = Join-Path ([IO.Path]::GetTempPath()) ([IO.Path]::GetFileName($temp) + '.settings.json')
    $settings = @{ useG1Credits = $false; enableTerminalSandbox = $true; toolPermission = 'request-review'; allowNonWorkspaceAccess = $false
        permissions = @{ allow = @(); deny = @('command(*)', 'mcp(crucible-tools_higgsfield/*)', 'mcp(crucible-tools_rea/*)') } }
    [IO.File]::WriteAllText($settingsFile, (ConvertTo-Json $settings -Depth 5), (New-Object Text.UTF8Encoding($false)))
    $agyArgs = @('-p', $prompt, '--add-dir', $temp, '--mode', 'plan', '--sandbox', '--settings', $settingsFile, '--print-timeout', '900s')
    if ($model) { $agyArgs += @('--model', $model) }
    $r = Invoke-Capture $agy $agyArgs $temp
    if ($r.code -ne 0) { [Console]::Error.WriteLine("agy failed (exit $($r.code))"); exit $r.code }
    $answer = "$($r.text)".Trim()
    if (-not $answer -or $answer -match '^CANNOT VIEW VIDEO') { [Console]::Error.WriteLine('agy could not view the video'); exit 3 }
    [void][IO.Directory]::CreateDirectory($outDir)
    # Never write through an existing file: a symlink or hard link could lead outside media-out/ (Codex review).
    # Removing the name and writing a new file leaves any link target untouched.
    if ([IO.File]::Exists($outFull)) { [IO.File]::Delete($outFull) }
    [IO.File]::WriteAllText($outFull, "# Gemini video analysis`n`nSource: $source`n`n$answer`n", (New-Object Text.UTF8Encoding($false)))
    Write-Output "Wrote $outFull"
} finally {
    Remove-Item -LiteralPath $temp -Recurse -Force -ErrorAction SilentlyContinue
    if ($settingsFile) { Remove-Item -LiteralPath $settingsFile -Force -ErrorAction SilentlyContinue }
}
