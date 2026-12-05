# Build the showroom demos

`/showroom` frames browser-only demo builds of EdgeDesk.Leads, EdgeDesk.Booking and EdgeDesk.Barber. This repository is public. It holds the pin manifest, `src/showroom/pins.json`, which records each module's commit, contract version and build date, and the built demos in `public/showroom/`. It never holds the modules' source. `tools/showroom/pin.mjs` builds the demos from the pinned commits into `public/showroom/`.

The built demos are committed on purpose, so the host serves them from a deploy built from git (owner decision 2026-12-05). Before committing a rebuild, check the bundles hold no keys, tokens, real email addresses or local addresses.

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

To pin to another branch, add `--ref=<branch>`. A module keeps its build date in the manifest until its commit or contract version changes. Commit `src/showroom/pins.json` and `public/showroom/` together, so the pins and the bundles name the same commits.

## What the script refuses

The script stops without changing the manifest if any of these is true:

- A build ignored the base path.
- A built page has no content policy with `connect-src 'none'`, so the demo could reach a server.
- A module declares two different contract versions.

## What visitors see

The page shows a demo only when its `showroom-build.json` names the pinned commit. Otherwise it shows a placeholder with a link to the intake form. A copy of the site without `public/showroom/`, or with bundles from other commits, shows the placeholders.

`public/_headers` lets only this site frame anything under `/showroom/`. Each demo keeps its own content policy inside the frame. `vite preview` sends the same headers, so `node tools/smoke.mjs` checks them.

## Reloads and deep links

Each demo changes its address as a visitor clicks around, and some change it as they start. A reload, or a link to one of those addresses, asks the host for a path that is not a file. `public/_redirects` answers any such path under `/showroom/<module>/` with that demo's `index.html`, ahead of the site's own catch-all. A real file, such as a script or `showroom-build.json`, is still served as itself. `vite preview` follows the same file, so `node tools/smoke.mjs` reloads and deep-links each demo at 390 px and 1280 px, full screen and in its frame.

A new module needs its own line in `public/_redirects`. `tools/netlifyRedirects.test.mjs` fails until it has one above the catch-all.

## What the frames don't isolate

The frames load from this site's own origin and have no `sandbox` attribute. A demo inside a frame can therefore reach the page around it. A call such as `parent.fetch('/')` from inside a frame goes out with this site's permissions, not the demo's, and its content policy does not stop it.

So "nothing you type leaves your browser" holds because the demos are our own code, pinned to a known commit and built to make no requests. The browser does not enforce it from outside. Each demo's own `connect-src 'none'` stops the demo's own requests, which `tools/showroom/pin.mjs` and the smoke check both confirm. It does not stop a call through `parent`.

Adding `sandbox="allow-scripts allow-same-origin"` would not change this. A same-origin frame that may run scripts can remove its own sandbox. Real isolation would need the demos served from another origin, which is a hosting decision for the owner.
