#!/bin/sh
# Check pictures of every style: scripts/shots.sh OUTDIR [times] [size]
cd "$(dirname "$0")/.." && npx esbuild src/stage/lab.js --bundle --outfile=dist-test/lab.js --log-level=warning
rm -rf "$1"; for g in "messages maps record labels" "alerts island ticket search"; do for s in $g; do timeout 100 node test/shots.js "$1" $s "${2:-0.6,3.3,5.25,8.2,11.6,39.5}" "${3:-1280x720}" & done; wait; done
ffmpeg -v error -y -pattern_type glob -i "$1/*.jpg" -vf scale=480:-1,tile=6x8 -frames:v 1 "$1/all.png"
