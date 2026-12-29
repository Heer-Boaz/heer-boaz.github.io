#!/usr/bin/env bash
set -euo pipefail

dry=false
if [[ ${1-} == --dry-run ]]; then dry=true; shift; fi
if [[ ${1-} == --help || $# != 1 || -z $1 ]]; then
    echo 'Usage: boaz-deploy [--dry-run] <dist/<cart>.rom[,<other>.rom,...] | --runtime-only>'
    echo 'Publishes exported Release cartridges, or only the emulator, to https://bmsx.boazpatel.com/'
    [[ ${1-} == --help ]] && exit 0
    exit 2
fi

here=$(dirname "$(realpath "$0")")
hosting="${XDG_STATE_HOME:-$HOME/.local/state}/boaz-bmsx"
receipt="$hosting/boaz-bmsx.production.sha256"
app=(--name boaz-bmsx --resource-group rg-bmsx-web-free)
production_version() {
    local state
    state=$(az staticwebapp environment show "${app[@]}" --environment-name default --query '[status,lastUpdatedOn]' -o tsv) || return 1
    if [[ "$state" != Ready$'\n'* ]]; then
        echo "Azure production is not ready: $state" >&2
        return 1
    fi
    echo "${state#*$'\n'}"
}

# Hash relative paths and bytes, not timestamps or the staging directory.
site_digest() {
    (cd "$1" && find . -type f -print0 | LC_ALL=C sort -z | xargs -0 sha256sum | sha256sum)
}

roms=$1
if [[ $roms == --runtime-only ]]; then roms=; fi

if [[ ! -f "$receipt" ]]; then
    echo "Restore the production snapshot and its receipt in $hosting before publishing." >&2
    exit 1
fi
exec 9>"$hosting/production.lock"
flock -n -E 1 9 || { echo 'A production deployment is already running.' >&2; exit 1; }
read -r before _ < "$receipt"
previous="$hosting/production-$before"
if [[ ! -d "$previous" || "$(<"$receipt")" != "$before $(site_digest "$previous")" ]]; then
    echo "Missing or out-of-date production snapshot: $previous. Restore it before publishing." >&2
    exit 1
fi

release=$(mktemp -d "$hosting/release-XXXXXXXX")
trap 'rm -rf -- "$release"' EXIT
if $dry; then
    node "$here/publish.mjs" "$release/azure" "$previous" "$roms"
    exit
fi
if [[ "$(production_version)" != "$before" ]]; then
    echo 'The local snapshot is not the current Azure production site.' >&2
    exit 1
fi
pages=$(git -C "${BMSX_PAGES_DIR:-$HOME/heer-boaz.github.io}" rev-parse --show-toplevel)
node "$here/publish.mjs" "$release/azure" "$previous" "$roms" "$pages"
# StaticSitesClient must run outside the uploaded directory.
cd "$release"

digest=$(site_digest azure)
if [[ "$(<"$receipt")" == "$before $digest" ]]; then
    echo 'Azure production: unchanged'
    exit 0
fi
if [[ "$(production_version)" != "$before" ]]; then
    echo 'Production changed during the build. Upload cancelled.' >&2
    exit 1
fi
token=$(az staticwebapp secrets list "${app[@]}" --query properties.apiKey -o tsv)
log="$release/swa.log"
SWA_CLI_DEPLOYMENT_TOKEN="${token:?Missing Azure deployment token}" \
    npx --yes @azure/static-web-apps-cli@2.0.10 deploy "$release/azure" --swa-config-location "$release/azure" --env production 2>&1 | tee "$log"
# SWA CLI 2.0.10 can exit zero even when StaticSitesClient fails.
grep -Fq 'Project deployed to https://yellow-bush-029c8b803.2.azurestaticapps.net' "$log"
after=$(production_version)
if [[ "$before" == "$after" ]]; then
    echo "Azure has not confirmed a new production version; receipt not updated." >&2
    exit 1
fi
mv -T azure "$hosting/production-$after"
echo "$after $digest" > site.sha256
mv site.sha256 "$receipt"
rm -rf -- "$previous"
node "$here/prune_media.mjs" "$pages" "$hosting/production-$after"
