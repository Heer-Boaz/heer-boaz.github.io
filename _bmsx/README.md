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
npx boaz-deploy --runtime-only
```

The last two publish to **production**. All games share the emulator and the
BIOS at the site's root: `--runtime-only` replaces only the emulator, for all
games, and needs no ROM. A cart runs only on the BIOS it was built against, and
the BIOS beside the first ROM becomes the site's, so a new BIOS needs all games
rebuilt and published together. Pass multiple ROMs as one
comma-separated argument. Leave each ROM beside its `.d/` and `system/`
directories. The dry run stages the site and media locally with no Git push
or Azure access. Unselected games stay as they are in the production snapshot.

- Keep the production snapshot and its receipt together under
  `${XDG_STATE_HOME:-$HOME/.local/state}/boaz-bmsx/`. Copy this directory when
  moving machines. A stale snapshot blocks publishing.
- Real deployments require Azure CLI login and a writable GitHub Pages checkout
  on main at `~/heer-boaz.github.io` (or `BMSX_PAGES_DIR`). Only selected ROMs
  get committed to Pages, and ROMs no published game uses any more are removed
  there. The site with the emulator and the BIOS goes to Azure.
- To use the VS Code task in this repository, first run `npm ci` in `_bmsx/`.

## Packaging

Run `npm ci && npm pack --pack-destination /tmp` in this directory. The web
player is bundled: consumers download only the publisher. The lockfile pins
the player URL and integrity; the manifest names the bundled package version.
To refresh it without leaving a remote dependency in the published manifest:

```sh
npm install --save-bundle "$PLAYER_URL"  # commit-suffixed bmsx-player URL
npm pkg set dependencies.bmsx-player=0.0.0
npm install --package-lock-only
```

Commit the lockfile. For the dev release, upload `boaz-deploy.tgz` for trials
and keep the commit-suffixed files used by cart lockfiles immutable. No
credentials or local hosting data belong here.
