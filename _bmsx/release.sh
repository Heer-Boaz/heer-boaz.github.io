#!/usr/bin/env bash
# Publishes the emulator of the BMSX dev release: on the site, and in boaz-deploy.tgz.
set -euo pipefail
cd "$(dirname "$(realpath "$0")")"

npm install --no-save --prefer-online https://github.com/Heer-Boaz/BMSX/releases/download/dev/bmsx-player.tgz
bash deploy.sh --runtime-only

package=$(mktemp -d)
trap 'rm -rf -- "$package"' EXIT
npm pack --silent --pack-destination "$package"
mv "$package/boaz-deploy-0.0.0.tgz" "$package/boaz-deploy.tgz"
gh release upload dev "$package/boaz-deploy.tgz" --clobber --repo Heer-Boaz/heer-boaz.github.io
