#!/usr/bin/env bash
# Packages approved local ROBOTOS macOS host artifacts into a portable clean-room
# bundle (.host-bundle) with SHA256SUMS.json and an uploadable zip archive:
#   host-bundle-macos-universal.zip
#
# Usage:
#   ./tools/package-host-bundle.sh [ROBOTOS_REPO] [OUT_DIR] [ZIP_OUT]
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
WORKSHOP_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
ROBOTOS_REPO="${1:-$(cd "$WORKSHOP_ROOT/../.." && pwd)/robotos}"
if [ ! -d "$ROBOTOS_REPO" ] && [ -d "/Users/$USER/temp/robotos" ]; then
  ROBOTOS_REPO="/Users/$USER/temp/robotos"
fi
OUT_DIR="${2:-$WORKSHOP_ROOT/.host-bundle}"
ZIP_OUT="${3:-$WORKSHOP_ROOT/dist/host-bundle-macos-universal.zip}"

[ "$(uname -s)" = "Darwin" ] || { echo "macOS only" >&2; exit 1; }
[ -d "$ROBOTOS_REPO" ] || { echo "ROBOTOS_REPO not found: $ROBOTOS_REPO" >&2; exit 1; }

# Prefer universal MCP binaries if packaged; fallback to host release target.
MCP_STAGE="$ROBOTOS_REPO/dist/robotos-mcp-v0.3.0-macos-universal"
CLI_STAGE="$ROBOTOS_REPO/dist/robotos-v0.3.0-macos-arm64"

SERIAL_BRIDGE="$MCP_STAGE/serial-bridge"
[ -f "$SERIAL_BRIDGE" ] || SERIAL_BRIDGE="$ROBOTOS_REPO/target/release/serial-bridge"

ROBOTOS_MCP="$MCP_STAGE/robotos-mcp"
[ -f "$ROBOTOS_MCP" ] || ROBOTOS_MCP="$ROBOTOS_REPO/target/release/robotos-mcp"

ROBOTOS_CLI="$CLI_STAGE/bin/robotos"
[ -f "$ROBOTOS_CLI" ] || ROBOTOS_CLI="$ROBOTOS_REPO/target/release/robotos"

FFI_DYLIB="$CLI_STAGE/lib/librobotos_ffi.dylib"
[ -f "$FFI_DYLIB" ] || FFI_DYLIB="$ROBOTOS_REPO/target/release/librobotos_ffi.dylib"

for f in "$SERIAL_BRIDGE" "$ROBOTOS_MCP" "$ROBOTOS_CLI" "$FFI_DYLIB"; do
  [ -f "$f" ] || { echo "Missing required macOS binary: $f" >&2; exit 1; }
done

# Ensure TypeScript SDK dist + native koffi/protobufjs runtime deps are built.
SDK_ROOT="$ROBOTOS_REPO/sdk/typescript"
if [ ! -f "$SDK_ROOT/dist/index.js" ] || [ ! -d "$SDK_ROOT/node_modules/koffi" ]; then
  echo "Building ROBOTOS TypeScript SDK at $SDK_ROOT..."
  (cd "$SDK_ROOT" && npm ci && npm run build)
fi

rm -rf "$OUT_DIR"
mkdir -p "$OUT_DIR/bin" "$OUT_DIR/lib" "$OUT_DIR/sdk/node_modules" "$OUT_DIR/interfaces"

cp "$SERIAL_BRIDGE" "$OUT_DIR/bin/serial-bridge"
cp "$ROBOTOS_MCP" "$OUT_DIR/bin/robotos-mcp"
cp "$ROBOTOS_CLI" "$OUT_DIR/bin/robotos"
cp "$FFI_DYLIB" "$OUT_DIR/lib/librobotos_ffi.dylib"

chmod +x "$OUT_DIR/bin/serial-bridge" "$OUT_DIR/bin/robotos-mcp" "$OUT_DIR/bin/robotos"
codesign --sign - --force "$OUT_DIR/bin/serial-bridge" "$OUT_DIR/bin/robotos-mcp" "$OUT_DIR/bin/robotos" "$OUT_DIR/lib/librobotos_ffi.dylib" >/dev/null 2>&1 || true

cp -R "$SDK_ROOT/dist/." "$OUT_DIR/sdk/"
for mod in koffi protobufjs long @koromix; do
  if [ -d "$SDK_ROOT/node_modules/$mod" ]; then
    cp -R "$SDK_ROOT/node_modules/$mod" "$OUT_DIR/sdk/node_modules/$mod"
  fi
done

cp -R "$ROBOTOS_REPO/interfaces/." "$OUT_DIR/interfaces/"

# Generate SHA256SUMS.json matching package-host-bundle.ps1 schema.
OUT_DIR_ENV="$OUT_DIR" python3 - <<'PY'
import hashlib, json, os
from datetime import datetime, timezone

out_dir = os.environ["OUT_DIR_ENV"]
hashes = {}
for root, _, files in os.walk(out_dir):
    for name in sorted(files):
        if name == "SHA256SUMS.json":
            continue
        full = os.path.join(root, name)
        rel = os.path.relpath(full, out_dir).replace(os.sep, "/")
        h = hashlib.sha256()
        with open(full, "rb") as fh:
            for chunk in iter(lambda: fh.read(65536), b""):
                h.update(chunk)
        hashes[rel] = h.hexdigest()

manifest = {
    "platform": "macos-universal",
    "createdAt": datetime.now(timezone.utc).isoformat(),
    "files": hashes,
}
with open(os.path.join(out_dir, "SHA256SUMS.json"), "w", encoding="utf-8") as fh:
    json.dump(manifest, fh, indent=2)
print(f"Packaged clean-room macOS host bundle at {out_dir} ({len(hashes)} files)")
PY

# Zip contents of .host-bundle (no leading .host-bundle/ folder, matching host-bundle-windows-x64.zip).
mkdir -p "$(dirname "$ZIP_OUT")"
rm -f "$ZIP_OUT"
(cd "$OUT_DIR" && zip -qry "$ZIP_OUT" .)
echo "Created archive: $ZIP_OUT ($(du -h "$ZIP_OUT" | awk '{print $1}'))"
shasum -a 256 "$ZIP_OUT"
