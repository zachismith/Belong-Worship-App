# Puts a "Belong" shortcut on the Desktop and in the Start menu, then opens the app.
# Run it again if you move the app's folder.

$ErrorActionPreference = 'Stop'
$Launcher = Join-Path $PSScriptRoot 'Belong.ps1'
$Icon     = Join-Path $PSScriptRoot 'belong.ico'
$Root     = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path

# Files from a downloaded ZIP are marked as "from the internet"; clear that so Windows doesn't block them.
Get-ChildItem -LiteralPath $Root -Recurse -File | Unblock-File -ErrorAction SilentlyContinue

$powershell = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$shell = New-Object -ComObject WScript.Shell
$places = @([Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('Programs'))
foreach ($dir in $places) {
    $lnk = $shell.CreateShortcut((Join-Path $dir 'Belong.lnk'))
    $lnk.TargetPath = $powershell
    $lnk.Arguments = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$Launcher`""
    $lnk.WorkingDirectory = $Root
    $lnk.IconLocation = "$Icon,0"
    $lnk.WindowStyle = 7   # start minimized, so no console window flashes up
    $lnk.Description = 'Belong worship chord charts'
    $lnk.Save()
}

Write-Host 'Belong shortcuts added to your Desktop and Start menu. Opening Belong...'
Start-Process -FilePath $powershell -WindowStyle Hidden -ArgumentList @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-File', "`"$Launcher`"")
