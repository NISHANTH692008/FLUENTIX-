#!/usr/bin/env bash
set -euo pipefail

# Builds the production web bundle and packages an Android APK via Bubblewrap TWA.
# Prerequisites on local machine: Node.js 20+, Java JDK 17+, and Android SDK command-line tools.

npm run build

if ! command -v java >/dev/null 2>&1; then
  echo "Error: Java JDK 17+ is required to compile Android APK files."
  exit 1
fi

npx --yes @bubblewrap/cli update --manifest=./twa-manifest.json
npx --yes @bubblewrap/cli build
echo "APK packaging complete. Upload app-release-signed.apk (or app-release-unsigned.apk for testing)."
