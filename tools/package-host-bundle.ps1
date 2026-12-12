# Packages approved local ROBOTOS host artifacts into a portable clean-room bundle with SHA-256 manifest.
param(
  [string]$RobotosRepo = (Join-Path (Split-Path (Split-Path $PSScriptRoot -Parent) -Parent) 'robotos'),
  [string]$OutDir = (Join-Path (Split-Path $PSScriptRoot -Parent) '.host-bundle')
)
$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force -Path "$OutDir\bin", "$OutDir\lib", "$OutDir\sdk", "$OutDir\interfaces" | Out-Null

$serialBridge = Join-Path $RobotosRepo 'target\release\serial-bridge.exe'
$robotosMcp = Join-Path $RobotosRepo 'target\release\robotos-mcp.exe'
$robotosCli = Join-Path $RobotosRepo 'dist\robotos-v0.3.0-windows-x64\bin\robotos.exe'
$ffiDll = Join-Path $RobotosRepo 'dist\robotos-v0.3.0-windows-x64\lib\robotos_ffi.dll'
$sdkDir = Join-Path $RobotosRepo 'sdk\typescript\dist'
$ifaceDir = Join-Path $RobotosRepo 'interfaces'

Copy-Item $serialBridge "$OutDir\bin\serial-bridge.exe" -Force
if (Test-Path $robotosMcp) { Copy-Item $robotosMcp "$OutDir\bin\robotos-mcp.exe" -Force }
Copy-Item $robotosCli "$OutDir\bin\robotos.exe" -Force
Copy-Item $ffiDll "$OutDir\lib\robotos_ffi.dll" -Force
Copy-Item "$sdkDir\*" "$OutDir\sdk\" -Recurse -Force
$sdkMods = Join-Path $RobotosRepo 'sdk\typescript\node_modules'
New-Item -ItemType Directory -Force -Path "$OutDir\sdk\node_modules" | Out-Null
foreach ($m in @('koffi', 'protobufjs', 'long', '@koromix')) {
  $srcMod = Join-Path $sdkMods $m
  if (Test-Path $srcMod) { Copy-Item $srcMod "$OutDir\sdk\node_modules\$m" -Recurse -Force }
}
Copy-Item "$ifaceDir\*" "$OutDir\interfaces\" -Recurse -Force

$hashes = @{}
Get-ChildItem $OutDir -Recurse -File | Where-Object { $_.Name -ne 'SHA256SUMS.json' } | ForEach-Object {
  $rel = $_.FullName.Substring($OutDir.Length + 1).Replace('\', '/')
  $hashes[$rel] = (Get-FileHash $_.FullName -Algorithm SHA256).Hash.ToLower()
}
$manifest = @{
  platform = 'windows-x64'
  createdAt = (Get-Date).ToString('o')
  files = $hashes
}
[System.IO.File]::WriteAllText((Join-Path $OutDir 'SHA256SUMS.json'), ($manifest | ConvertTo-Json -Depth 4), (New-Object System.Text.UTF8Encoding($false)))
Write-Output "Packaged clean-room host bundle at $OutDir ($($hashes.Count) files)"
