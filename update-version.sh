#!/bin/sh
# Run this once after you change any file, BEFORE you zip and upload the folder:
#     sh update-version.sh
# It stamps index.html with a fresh version number so visitors' browsers fetch the new files
# straight away, instead of showing an old copy until they hard-refresh.
cd "$(dirname "$0")" || exit 1
V=$(date +%Y%m%d%H%M)
perl -pi -e "s/\\?v=[0-9a-z]+/?v=$V/g" index.html
perl -pi -e "s/(name=\"valence-version\" content=\")[0-9]+/\${1}$V/" index.html
printf '%s\n' "$V" > version.txt
echo "Version stamp is now $V"
