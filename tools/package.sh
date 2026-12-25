#!/bin/sh
# Writes bbb-playback-enhancer.zip from the last commit. The unpacked folder is the extension.
set -e
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
git archive HEAD extension host LICENSE | tar -x -C "$work"
mv "$work/host" "$work/LICENSE" "$work/extension"
rm -f bbb-playback-enhancer.zip
(cd "$work/extension" && zip -qr - .) > bbb-playback-enhancer.zip
