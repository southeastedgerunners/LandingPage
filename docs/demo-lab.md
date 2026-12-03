# Demo Lab

The Demo Lab at `/demo-lab` lets a visitor try a working piece of what the studio builds. The first demo connects a website form to a lead desk. The visitor sends a quote request from a made-up detailing shop's site, then switches to the owner's side, where the request is waiting at the top of the list.

## What is real and what is simulated

| Thing | What it is |
|---|---|
| Real contact requests | **Request a Call** and the intake form. They go through Netlify Forms to a person. The demo never uses them. |
| Demo submissions | Practice requests typed into Blackbriar Detail Co.'s quote form inside the Demo Lab. They stay in the visitor's browser tab. |
| The lead desk | A simulation. It runs in the visitor's browser with three made-up seed leads. It sends no email, text or network request. |
| Blackbriar Detail Co. | A made-up business. Its full sample site is `/samples/detail-1/`. Its name, services and prices come from `src/demo-lab/blackbriar.ts`. |
| Real module integrations | None yet. The section below describes how one would replace the simulation. |

The page says "Practice only" before the demo, labels the lead desk "Simulated", and ends by pointing real requests to **Request a Call**.

## How it is built

```
src/demo-lab/
  leads.ts          Lead model and a pure applyChange() function
  gateway.ts        LeadsGateway interface and the in-browser simulation
  blackbriar.ts     The made-up business: services, prices, seed leads, sample text
  InquiryDemo.tsx   State and layout: tabs on phones, side by side from 1024px
  CustomerSite.tsx  Blackbriar's quote form, in Blackbriar's own look
  OwnerDesk.tsx     The owner's list, lead detail, status, note, follow-up and history
  format.ts         Time, price and due-date labels
  DemoLab.css
src/pages/DemoLabPage.tsx
```

**The model mirrors EdgeDesk.Leads.** `leads.ts` copies the committed LeadDesk contract as of December 2026:
- the statuses (`new`, `contacted`, `quoted`, `won` shown as Booked, `lost`)
- the timeline events and tasks
- the rule that a lead is only quoted once it has a quote
- an intake request keyed by a client-made `submissionId`, so a retry can't create a second lead

**The screens talk only to `LeadsGateway`.** It has four calls:
- `list` returns the leads.
- `submit` saves a website request and returns its lead ID.
- `change` applies one owner change.
- `reset` restores the starting list.

**Isolation.** `browserGateway()` stores each visitor's demo in `sessionStorage`. Each tab has its own copy, and closing the tab clears it. One visitor can't see or reset another visitor's data, because nothing is shared. If storage is blocked, as in some private modes, the demo keeps working in memory for that visit.

## Replacing the simulation with the real module

A live adapter implements the same `LeadsGateway`, and nothing in the screens changes. It needs these things from EdgeDesk.Leads, none of which exist yet:

1. **A versioned intake route**, such as `POST /api/v1/forms/:key`, that returns the new lead's ID. Today `POST /api/forms/:key` answers `201 {received: true}` with no ID.
2. **A demo business on a hosted instance.** Its allowed origins must include this site, and its data must reset on a schedule.
3. **A per-visitor demo workspace,** or a read-only view filtered to the visitor's own submissions. Without one, visitors would see each other's practice leads. The simulation avoids that by keeping everything in the browser.
4. **Owner changes** (`statusChanged`, `noteAdded`, `taskAdded`, `taskToggled`) for that workspace, without a real owner's sign-in.
5. **The production safeguards** in LeadDesk's own requirements, such as HTTPS, rate limits and a bot check, before any public form points at it.

**Credentials.** None belong in this site's front end. A live demo would use a public, demo-only form key, the same kind a customer's website uses. Anything privileged stays on the server.

**What must never happen.** The Demo Lab must never connect to a real business's lead desk. Its adapter should only ever know the demo business's key.

## Tests

- `src/demo-lab/gateway.test.ts` covers:
  - a request becomes a new lead
  - a repeated submission is not duplicated
  - two visitors stay separate, and a reset touches only its own visitor
  - a reload keeps the demo
  - status, quote, note and follow-up changes
  - the quote rule
  - the in-memory fallback
- `src/demo-lab/InquiryDemo.test.tsx` covers the whole journey:
  - sample fill, send, the hand-off focus and the owner tab badge
  - booking, a note, a follow-up and quoting
  - starting over
  - empty-form validation
  - a failed save
  - and that no `fetch` is made
- `src/App.test.tsx` checks the route, the nav link and the phone menu.

## Next demos

These are recommendations, not commitments. Build each only when its source product is ready.

| Demo | What the visitor does | Source | Readiness |
|---|---|---|---|
| Appointment booking | Picks a slot on a business's site, then sees it on the owner's day view | EdgeDesk.Booking's demo, which already has a customer site and an owner desk | Good next candidate. It needs Booking's base-path build and start parameters. |
| Estimate and follow-up | The owner sends a quote, the demo shows the follow-up the system suggests, and the owner approves it before anything goes out | EdgeDesk.Leads quotes and tasks | Partly there. Keep the owner's approval visible, never an automatic send. |
| Morning briefing | Reads a short summary of yesterday's leads and today's bookings | Leads and Booking both have one | Better as a step inside each demo than as its own page |
| Digital intake form | Fills in a job-specific intake form whose answers arrive structured in the lead | LeadDesk form questions (`GET /api/forms/:key` already returns them) | Small, and fits the current demo |
| Industry-specific app | Sees one product in a specific trade's language, such as a barber's chair schedule | EdgeDesk.Barber | Not ready. It needs its phase 1 finished and its real-person photos replaced. |
| Missed-call recovery | | No product yet. It needs carrier registration. | Keep the homepage's illustrated example until then. Don't build a fake phone demo. |
