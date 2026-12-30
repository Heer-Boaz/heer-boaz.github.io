#!/usr/bin/env bash
# Publishes the emulator of the BMSX checkout: on the site, and in boaz-deploy.tgz.
set -euo pipefail
cd "$(dirname "$(realpath "$0")")"
bmsx=${BMSX_DIR:-$HOME/BMSX}

npm --prefix "$bmsx" run -s build:product -- --target player
npm install --no-save "$bmsx/dist/release/bmsx-player-0.0.0.tgz"
bash deploy.sh --runtime-only

package=$(mktemp -d)
trap 'rm -rf -- "$package"' EXIT
npm pack --silent --pack-destination "$package"
mv "$package/boaz-deploy-0.0.0.tgz" "$package/boaz-deploy.tgz"
gh release upload dev "$package/boaz-deploy.tgz" --clobber --repo Heer-Boaz/heer-boaz.github.io
