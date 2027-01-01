#!/usr/bin/env bash
# Publishes signal/, the rooms in which players of the site find each other, to Azure App
# Service, and makes the free Linux plan and the web app first where they are not there.
# publish.mjs tells the site's players the app's wss:// address.
set -euo pipefail

here=$(dirname "$(realpath "$0")")
group=rg-bmsx-web-free
name=boaz-bmsx-signal
app=(--name "$name" --resource-group "$group")

if ! az webapp show "${app[@]}" --query name -o tsv >/dev/null 2>&1; then
    az appservice plan create --name "$name-plan" --resource-group "$group" --is-linux --sku F1 --location westeurope -o none
    az webapp create "${app[@]}" --plan "$name-plan" --runtime 'NODE:22-lts' --https-only true -o none
    az webapp config set "${app[@]}" --web-sockets-enabled true -o none
fi

package=$(mktemp -d)
trap 'rm -rf -- "$package"' EXIT
cp "$here/signal/server.mjs" "$here/signal/package.json" "$package"
# The package goes up ready to run: the app installs nothing.
(cd "$package" && npm install --omit=dev --no-audit --no-fund --silent && python3 -m zipfile -c signal.zip server.mjs package.json node_modules)
az webapp deploy "${app[@]}" --src-path "$package/signal.zip" --type zip -o none
echo "wss://$(az webapp show "${app[@]}" --query defaultHostName -o tsv)"
