# Build the showroom demos

`/showroom` frames browser-only demo builds of EdgeDesk.Leads, EdgeDesk.Booking and EdgeDesk.Barber. This repository is public, so it never holds their code. It holds only the pin manifest, `src/showroom/pins.json`, which records each module's commit, contract version and build date. `tools/showroom/pin.mjs` builds the demos from those commits into `public/showroom/`, which git ignores.

You need the three module repositories next to this one, in folders named `LeadDesk`, `BookingDesk` and `BarberDesk`. If they are somewhere else, set `EDGEDESK_REPOS` to the folder that holds them.

## Build the pinned demos

Run the script from the repository root:

```sh
node tools/showroom/pin.mjs
```

For each module, the script does the following:

1. It exports the pinned commit with `git archive` into a temporary folder.
2. It runs `npm ci` and the module's own `build` script there, with the base path `/showroom/<module>/`.
3. It copies the build to `public/showroom/<module>/` and writes `showroom-build.json` beside it last.

The module repositories are only read. Running the script again with the same pins gives the same manifest and the same files.

## Move the pins

To pin each module to the head of `alpha/connected-local`, then build, run:

```sh
node tools/showroom/pin.mjs --update
```

To pin to another branch, add `--ref=<branch>`. A module keeps its build date in the manifest until its commit or contract version changes. Commit `src/showroom/pins.json`, and never anything under `public/showroom/`.

## What the script refuses

The script stops without changing the manifest if any of these is true:

- `public/showroom/` is not ignored by git.
- A build ignored the base path.
- A built page has no content policy with `connect-src 'none'`, so the demo could reach a server.
- A module declares two different contract versions.

## What visitors see

The page shows a demo only when its `showroom-build.json` names the pinned commit. Otherwise it shows a placeholder with a link to the intake form. A deploy built from git alone has no `public/showroom/`, so it shows the placeholders.

`public/_headers` lets only this site frame anything under `/showroom/`. Each demo keeps its own content policy inside the frame. `vite preview` sends the same headers, so `node tools/smoke.mjs` checks them.
