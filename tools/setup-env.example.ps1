# Dot-source in the application terminal after changing approved local paths.
$env:ROBOTOS_SDK_ENTRY = 'C:\absolute\path\to\sdk\typescript\dist\index.js'
$env:ROBOTOS_INTERFACES = 'C:\absolute\path\to\interfaces'
# $env:ROBOTOS_FFI_LIB = 'C:\absolute\path\to\robotos_ffi.dll'
$env:ROBOTOS_CONNECT = 'tcp/127.0.0.1:7447'
Remove-Item Env:ROBOTOS_LISTEN -ErrorAction SilentlyContinue
$env:ROBOTOS_ROBOT_ID = '01'
