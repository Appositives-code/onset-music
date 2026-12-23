#!/bin/bash
# Builds the Mac app on Linux: one universal disk image, and a zip per chip for updates inside the app.
# Needs: apt install hfsprogs cmake zlib1g-dev libbz2-dev liblzma-dev libssl-dev zip, and pip install ds_store
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../.." && pwd); export MAC_WORK=${MAC_WORK:-$(mktemp -d)}; W=$MAC_WORK; cd "$ROOT"
N=$(node -p "require('./brand.json').name"); F=${N// /-}; V=$(node -p "require('./package.json').version"); mkdir -p dist "$W/tools"
RC_SHA=dbe85cedd8ee4217b64e9a0e4c2aef92ab8bcaaa41f20bde99781ff02e600002
DMG_REV=fa1f1561cad074f5bd75811d3914a4d6191679e1
curl -sSfL --retry 3 -o "$W/tools/rc.tgz" "https://github.com/indygreg/apple-platform-rs/releases/download/apple-codesign%2F0.29.0/apple-codesign-0.29.0-x86_64-unknown-linux-musl.tar.gz"
echo "$RC_SHA  $W/tools/rc.tgz" | sha256sum -c -; tar xzf "$W/tools/rc.tgz" -C "$W/tools" --strip-components=1
git init -q "$W/tools/dmg"; git -C "$W/tools/dmg" fetch -q --depth 1 https://github.com/mozilla/libdmg-hfsplus "$DMG_REV"; git -C "$W/tools/dmg" checkout -q FETCH_HEAD
cmake -S "$W/tools/dmg" -B "$W/tools/b" -DCMAKE_BUILD_TYPE=Release > "$W/cmake.log"; make -C "$W/tools/b" -j4 > "$W/make.log" 2>&1
npm run -s bundle; node_modules/.bin/electron-builder --mac --config scripts/mac/config.js --publish never
PATH="$HERE/bin:$PATH" node scripts/mac/merge.js
P="$ROOT/build/mac.plist"; H="Contents/Frameworks/$N Helper"; A=(-e "$P"); for h in "$H.app" "$H (GPU).app" "$H (Plugin).app" "$H (Renderer).app"; do A+=(-e "$h:$P"); done
sign() { mkdir -p "$2"; "$W/tools/rcodesign" sign "${A[@]}" "$1/$N.app" "$2/$N.app" > "$W/sign.log" 2>&1 || { cat "$W/sign.log"; exit 1; }; python3 -I "$HERE/check.py" "$2/$N.app"; }
sign "$W/u" "$W/stage"; sign "$W/out/mac-arm64" "$W/arm64"; sign "$W/out/mac" "$W/x64"
for a in arm64 x64; do rm -f "dist/$F-$V-mac-$a.zip"; (cd "$W/$a" && zip -q -r -y "$ROOT/dist/$F-$V-mac-$a.zip" "$N.app"); done
ln -s /Applications "$W/stage/Applications"; python3 "$HERE/layout.py" "$W/stage/.DS_Store" "$N"
truncate -s $(( $(du -sm --apparent-size "$W/stage" | cut -f1) + 24 ))M "$W/raw.img"; mkfs.hfsplus -v "$N" "$W/raw.img"
"$W/tools/b/hfs/hfsplus" --symlinks clone_link --special-modes no "$W/raw.img" addall "$W/stage" > "$W/add.log" 2>&1; /sbin/fsck.hfsplus -f -n "$W/raw.img"
"$W/tools/b/dmg/dmg" --compression lzma --level 6 --run-sectors 2048 build "$W/raw.img" "dist/$F-mac.dmg" > "$W/dmg.log" 2>&1
"$W/tools/b/dmg/dmg" extract "dist/$F-mac.dmg" "$W/back.img" > /dev/null 2>&1; cmp "$W/raw.img" "$W/back.img"; ls -la dist
