# Belong launcher for Windows.
# Serves the app from this folder on http://localhost:47321 and opens it in its own window.
# If the app is already being served, it only opens the window.
#
#   Belong.ps1          start (or reuse) the server and open the app
#   Belong.ps1 -Stop    stop the server
#
# Songs are saved by the browser for this exact address, so the port must never change.

param([switch]$Stop)

$ErrorActionPreference = 'Stop'
$Port = 47321
$Url  = "http://localhost:$Port/"
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path

function Show-Error([string]$Text) {
    try {
        Add-Type -AssemblyName System.Windows.Forms
        [void][System.Windows.Forms.MessageBox]::Show($Text, 'Belong', 'OK', 'Error')
    } catch { Write-Error $Text }
}

function Test-Running {
    try {
        $r = Invoke-WebRequest -Uri ($Url + '__belong/ping') -UseBasicParsing -TimeoutSec 2
        return $r.Content -eq 'belong'
    } catch { return $false }
}

function Open-App {
    # Edge or Chrome in app mode gives the app its own window without tabs or an address bar.
    $candidates = @(
        "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
        "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
        "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
        "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
        "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
    )
    foreach ($exe in $candidates) {
        if ($exe -and (Test-Path $exe)) {
            Start-Process -FilePath $exe -ArgumentList "--app=$Url"
            return
        }
    }
    Start-Process $Url
}

if ($Stop) {
    try { Invoke-WebRequest -Uri ($Url + '__belong/stop') -UseBasicParsing -TimeoutSec 2 | Out-Null } catch {}
    return
}

if (Test-Running) { Open-App; return }

$Types = @{
    '.html' = 'text/html; charset=utf-8'
    '.css'  = 'text/css; charset=utf-8'
    '.js'   = 'text/javascript; charset=utf-8'
    '.json' = 'application/json; charset=utf-8'
    '.webmanifest' = 'application/manifest+json; charset=utf-8'
    '.png'  = 'image/png'
    '.jpg'  = 'image/jpeg'
    '.jpeg' = 'image/jpeg'
    '.svg'  = 'image/svg+xml'
    '.ico'  = 'image/x-icon'
    '.woff2' = 'font/woff2'
    '.txt'  = 'text/plain; charset=utf-8'
    '.pdf'  = 'application/pdf'
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($Url)
try {
    $listener.Start()
} catch {
    # Another launch may have started the server a moment ago.
    Start-Sleep -Milliseconds 500
    if (Test-Running) { Open-App; return }
    Show-Error "Belong could not start: port $Port is in use by another program.`n`n$($_.Exception.Message)"
    return
}

Open-App

$rootPrefix = $Root.TrimEnd('\', '/') + [IO.Path]::DirectorySeparatorChar
$running = $true
while ($running -and $listener.IsListening) {
    try { $ctx = $listener.GetContext() } catch { break }
    $res = $ctx.Response
    try {
        $path = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath)
        $body = $null
        $status = 200
        $type = 'text/plain; charset=utf-8'

        if ($path -eq '/__belong/ping') {
            $body = [Text.Encoding]::UTF8.GetBytes('belong')
        } elseif ($path -eq '/__belong/stop') {
            $body = [Text.Encoding]::UTF8.GetBytes('stopped')
            $running = $false
        } else {
            $rel = $path.TrimStart('/')
            if ($rel -eq '' -or $rel.EndsWith('/')) { $rel += 'index.html' }
            $full = [IO.Path]::GetFullPath((Join-Path $Root $rel))
            $hidden = $rel -match '(^|/)\.'
            if ($full.StartsWith($rootPrefix, [StringComparison]::OrdinalIgnoreCase) -and -not $hidden -and (Test-Path -LiteralPath $full -PathType Leaf)) {
                $body = [IO.File]::ReadAllBytes($full)
                $ext = [IO.Path]::GetExtension($full).ToLowerInvariant()
                if ($Types.ContainsKey($ext)) { $type = $Types[$ext] } else { $type = 'application/octet-stream' }
            } else {
                $status = 404
                $body = [Text.Encoding]::UTF8.GetBytes('Not found')
            }
        }

        $res.StatusCode = $status
        $res.ContentType = $type
        $res.Headers.Add('Cache-Control', 'no-cache')
        $res.ContentLength64 = $body.Length
        if ($ctx.Request.HttpMethod -ne 'HEAD') { $res.OutputStream.Write($body, 0, $body.Length) }
    } catch {
        try { $res.StatusCode = 500 } catch {}
    } finally {
        try { $res.Close() } catch {}
    }
}
$listener.Close()
