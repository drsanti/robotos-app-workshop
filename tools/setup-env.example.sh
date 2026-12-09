# Source in the application terminal after changing the approved local paths.
# Keep private machine paths out of Git.
export ROBOTOS_SDK_ENTRY="/absolute/path/to/sdk/typescript/dist/index.js"
export ROBOTOS_INTERFACES="/absolute/path/to/interfaces"
# export ROBOTOS_FFI_LIB="/absolute/path/to/librobotos_ffi.dylib"
export ROBOTOS_CONNECT="tcp/127.0.0.1:7447"
unset ROBOTOS_LISTEN
export ROBOTOS_ROBOT_ID="01"
