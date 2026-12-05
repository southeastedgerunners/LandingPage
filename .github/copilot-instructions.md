# SouthEast EdgeRunners: instructions for coding agents

The marketing site for SouthEast EdgeRunners: React 19, TypeScript (`strict`), React Router 7 and Vite, deployed to Netlify as a static SPA. Leads go through Netlify Forms.

Where the rules live. When this file and one of these disagree, they win:

- `PRODUCT.md`: who the site is for, what the business offers, and what must never be invented (numbers, testimonials, clients).
- `DESIGN.md`: the visual system, Neon Circuit. Colours, type, layout and the named rules.
- The tests. Several design rules are enforced by tests, listed below.

## Commands

```bash
npm run dev        # Vite dev server
npm test           # Vitest (jsdom + Testing Library)
npm run build      # tsc type-check, then the production bundle in dist/
npm run smoke      # build, then headless Chromium checks in tools/smoke.mjs
node tools/mutation-check.mjs   # breaks one rule at a time in a disposable copy and runs the tests that should notice
```

Browsers run headless with the GPU off (`--disable-gpu`). Don't add headed runs.

## Layout of the code

- `src/App.tsx` holds the routes: `/`, `/privacy`, `/terms`, `/quick-contact`, `/contact`, `/demo-lab`, `/showroom`, and a 404 page. All render inside `src/components/Layout.tsx`.
- `src/components/CallRequestForm.tsx` ("Request a Call") and `src/components/IntakeForm.tsx` ("Free Business Intake") are the two lead forms. They open in a native `<dialog>` (`Modal.tsx`) or as the `/quick-contact` and `/contact` pages.
- `src/pages/ShowroomPage.tsx` is the showroom. It frames demo builds of the EdgeDesk apps, pinned in `src/showroom/pins.json` and built by `tools/showroom/pin.mjs` into `public/showroom/` (see `docs/showroom.md`). The built bundles are committed on purpose; module source is never committed here. `src/pages/DemoLabPage.tsx` sends visitors to the Leads demo there.
- `public/samples/` holds the sample sites for fictional businesses. Each has its own visual style and does not use DESIGN.md's tokens.

## Design rules the tests enforce

- **Tokens only.** Raw colours live in `src/index.css` and nowhere else under `src/`. Components use the `--color-*` tokens. `src/palette.test.mjs` fails on a hex value in a component stylesheet and checks the contrast pairs.
- **Neon Circuit.** Electric Blue, Neon Pink and Cyberpunk Orange on Graphite and Raised Charcoal. Each accent has one job (DESIGN.md, "The Accent Grammar Rule"). The earlier cyan and pink palette is gone.
- **Mobile first.** Base styles are the phone layout. Wider layouts are added with `min-width` queries at 361, 561, 721 and 901px (the header also uses 1100px). `src/mobileFirst.test.mjs` fails on any `max-width` query.
- **Font fallbacks.** A rule that sets `font-stretch` to a stretch token also sets the matching `--font-*` family. `src/fontFallback.test.mjs` checks this.
- CSS class names are component-scoped BEM (`.lead-form__fields`). No utility classes or CSS Modules.

## Lead capture and consent

- Both forms POST URL-encoded data to `/` through `src/lib/submitLead.ts`. Only a 2xx that was not redirected counts as sent. Anything else shows the email fallback and keeps what the visitor typed.
- Netlify finds the forms by reading the hidden copies in `index.html` at build time. When you add, rename or remove a field, change both. `src/staticForms.test.tsx` fails if they differ.
- The SMS consent checkbox (`src/components/SmsConsent.tsx`) is optional and unchecked by default. Each lead saves the answer as `smsConsent`: `yes` or `no`.
- The consent wording, the Terms page and the Privacy Policy are compliance text. Tests pin them. Don't change their substance without the owner's review.

## Repository rules

- This is a public repository. Never commit secrets, `.env` files, or private notes.
- Agents don't commit `docs/worklog.md`. The owner keeps its latest entries private.
- Live chat (Tawk.to) is switched off. `src/components/TawkWidget.tsx` renders nothing; the original is kept in `src/components/disabled/` until the owner decides whether chat returns (see `PLACEHOLDERS.md`).
