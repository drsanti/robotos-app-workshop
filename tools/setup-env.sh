#!/usr/bin/env bash
# Source in any zsh/bash terminal (from repo root or a project subfolder):
#   From repo root:   source ./tools/setup-env.sh
#   From project dir: source ../../tools/setup-env.sh

_SETUP_SRC="${BASH_SOURCE[0]:-$0}"
_SCRIPT_DIR="$(cd "$(dirname "$_SETUP_SRC")" && pwd)"
_REPO_ROOT="$(cd "$_SCRIPT_DIR/.." && pwd)"
_BUNDLE="$_REPO_ROOT/.host-bundle"

if [ ! -d "$_BUNDLE" ]; then
  echo "Missing .host-bundle at $_BUNDLE. Run 'pnpm run fetch-bundle' first." >&2
  return 1 2>/dev/null || exit 1
fi

export ROBOTOS_SDK_ENTRY="$_BUNDLE/sdk/index.js"
export ROBOTOS_INTERFACES="$_BUNDLE/interfaces"
if [ "$(uname -s)" = "Darwin" ]; then
  export ROBOTOS_FFI_LIB="$_BUNDLE/lib/librobotos_ffi.dylib"
else
  export ROBOTOS_FFI_LIB="$_BUNDLE/lib/librobotos_ffi.so"
fi
export ROBOTOS_CONNECT="tcp/127.0.0.1:7447"
unset ROBOTOS_LISTEN
export ROBOTOS_ROBOT_ID="01"

case ":$PATH:" in
  *":$_BUNDLE/bin:"*) ;;
  *) export PATH="$_BUNDLE/bin:$PATH" ;;
esac

echo "ROBOTOS env configured from $_BUNDLE"
