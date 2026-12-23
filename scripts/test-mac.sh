#!/bin/bash
# Installs the app from its disk image and runs its self-test on this Mac.
set -euo pipefail; OUT="$1"; mkdir -p "$OUT"; DMG=$(ls dist/*-mac.dmg); hdiutil attach "$DMG" -nobrowse -mountpoint /tmp/dmg >/dev/null; SRC=$(ls -d /tmp/dmg/*.app); APP="/Applications/$(basename "$SRC")"; ditto "$SRC" "$APP"; hdiutil detach /tmp/dmg >/dev/null
BIN="$APP/Contents/MacOS/$(plutil -extract CFBundleExecutable raw "$APP/Contents/Info.plist")"; echo "This Mac: $(uname -m), macOS $(sw_vers -productVersion)"; lipo -archs "$BIN"; codesign --verify --deep --strict "$APP"; [ "$(plutil -extract LSUIElement raw "$APP/Contents/Info.plist")" = true ]; plutil -extract NSAppleEventsUsageDescription raw "$APP/Contents/Info.plist"
"$BIN" "--smoke=$OUT" --enable-unsafe-swiftshader & P=$!; for _ in $(seq 150); do kill -0 $P 2>/dev/null || break; sleep 1; done; if kill -0 $P 2>/dev/null; then echo "The self-test never finished"; kill -9 $P; exit 1; fi; wait $P
