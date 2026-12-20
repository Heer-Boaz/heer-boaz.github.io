# Publish to bmsx.boazpatel.com

Install the **commit-suffixed** `boaz-deploy` tarball from this repository's
[dev release](https://github.com/Heer-Boaz/heer-boaz.github.io/releases/tag/dev)
as a cart's dev dependency. The tarball includes the BMSX web player. No BMSX
checkout or TypeScript loader is involved.

From a cart project on Linux/WSL:

```sh
npm run build
npx boaz-deploy --dry-run dist/mycart.rom
npx boaz-deploy dist/mycart.rom
```

The last command publishes to **production**. Pass multiple ROMs as one
comma-separated argument. Leave each ROM beside its `.d/` and `system/`
directories. The dry run stages the site and media locally with no Git push
or Azure access. Unselected players are copied from the production snapshot.

- Keep the production snapshot and its receipt together under
  `${XDG_STATE_HOME:-$HOME/.local/state}/boaz-bmsx/`. Copy this directory when
  moving machines. A stale snapshot blocks publishing.
- Real deployments require Azure CLI login and a writable GitHub Pages checkout
  on main at `~/heer-boaz.github.io` (or `BMSX_PAGES_DIR`). Only selected ROMs
  and their BIOS get committed to Pages. The complete player site goes to Azure.
- To use the VS Code task in this repository, first run `npm ci` in `_bmsx/`.

## Packaging

From this directory, install the desired commit-suffixed BMSX web kit with
`npm install --save-bundle <bmsx-web URL>`, then commit the manifest and lockfile.
Use `npm ci && npm pack --pack-destination /tmp`. For the dev release, upload
`boaz-deploy.tgz` for trials and keep the commit-suffixed files used by cart
lockfiles immutable. No credentials or local hosting data belong here.
