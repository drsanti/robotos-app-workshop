# Dot-source in any terminal (from repo root or a project subfolder):
#   From repo root:   . .\tools\setup-env.ps1
#   From project dir: . ..\..\tools\setup-env.ps1
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$Bundle = Join-Path $RepoRoot ".host-bundle"

if (-not (Test-Path $Bundle)) {
    Write-Error "Missing .host-bundle at $Bundle. Run .\tools\package-host-bundle.ps1 or set ROBOTOS_* paths manually."
    return
}

$env:ROBOTOS_SDK_ENTRY  = Join-Path $Bundle "sdk\index.js"
$env:ROBOTOS_INTERFACES = Join-Path $Bundle "interfaces"
$env:ROBOTOS_FFI_LIB    = Join-Path $Bundle "lib\robotos_ffi.dll"
$env:ROBOTOS_CONNECT    = "tcp/127.0.0.1:7447"
Remove-Item Env:ROBOTOS_LISTEN -ErrorAction SilentlyContinue
$env:ROBOTOS_ROBOT_ID   = "01"

$BinDir = Join-Path $Bundle "bin"
if (($env:PATH -split ";") -notcontains $BinDir) {
    $env:PATH = "$BinDir;$env:PATH"
}

Write-Host "ROBOTOS env configured from $Bundle" -ForegroundColor Green
