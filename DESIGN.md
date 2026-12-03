---
name: SouthEast EdgeRunners
description: Websites, workflow automation and custom software for small businesses, on a graphite stage lit by the Neon Circuit accents.
colors:
  graphite: "#141519"
  raised-charcoal: "#1d1f24"
  chalk: "#eceef2"
  ash: "#a4a9b3"
  hairline: "rgba(255, 255, 255, 0.08)"
  wash: "rgba(255, 255, 255, 0.05)"
  wash-strong: "rgba(255, 255, 255, 0.12)"
  scrim: "rgba(0, 0, 0, 0.72)"
  electric-blue: "#009dff"
  neon-pink: "#ff2994"
  cyberpunk-orange: "#ff6500"
  error-red: "#ff5c5c"
typography:
  display:
    fontFamily: "Archivo Variable, Archivo Display Fallback, system-ui, sans-serif"
    fontSize: "clamp(2.875rem, 2rem + 3.6vw, 4.5rem)"
    fontWeight: 800
    lineHeight: 1.02
    letterSpacing: "-0.02em"
  page-title:
    fontFamily: "Archivo Variable, Archivo Heading Fallback, system-ui, sans-serif"
    fontSize: "clamp(2.1rem, 1.5rem + 2.4vw, 3rem)"
    fontWeight: 760
    lineHeight: 1.1
    letterSpacing: "-0.01em"
  heading:
    fontFamily: "Archivo Variable, Archivo Heading Fallback, system-ui, sans-serif"
    fontSize: "clamp(2.125rem, 1.75rem + 1vw, 2.5rem)"
    fontWeight: 760
    lineHeight: 1.1
    letterSpacing: "-0.01em"
  subheading:
    fontFamily: "Archivo Variable, Archivo Heading Fallback, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 740
    lineHeight: 1.15
  title:
    fontFamily: "Archivo Variable, Archivo Fallback, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 650
    lineHeight: 1.25
  lead:
    fontFamily: "Archivo Variable, Archivo Fallback, system-ui, sans-serif"
    fontSize: "clamp(1.125rem, 1.05rem + 0.3vw, 1.25rem)"
    fontWeight: 400
    lineHeight: 1.55
  body:
    fontFamily: "Archivo Variable, Archivo Fallback, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0.005em"
  small:
    fontFamily: "Archivo Variable, Archivo Fallback, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Archivo Variable, Archivo Fallback, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
  field:
    fontFamily: "Archivo Variable, Archivo Fallback, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
rounded:
  check: "2px"
  sm: "4px"
  field: "6px"
  control: "6px"
  card: "10px"
spacing:
  tight: "0.35rem"
  sm: "0.75rem"
  md: "1rem"
  lg: "1.5rem"
  xl: "2rem"
  section: "clamp(4.5rem, 3rem + 5vw, 7.5rem)"
components:
  button-primary:
    backgroundColor: "{colors.electric-blue}"
    textColor: "{colors.graphite}"
    rounded: "{rounded.control}"
    padding: "0.75rem 1.5rem"
    height: "2.75rem"
  button-disabled:
    backgroundColor: "{colors.wash-strong}"
    textColor: "{colors.ash}"
    rounded: "{rounded.control}"
  text-link:
    textColor: "{colors.electric-blue}"
  nav-link:
    textColor: "{colors.ash}"
    height: "2.75rem"
  input:
    backgroundColor: "{colors.wash}"
    textColor: "{colors.chalk}"
    rounded: "{rounded.field}"
    padding: "0.65rem 0.85rem"
  panel:
    backgroundColor: "{colors.raised-charcoal}"
    textColor: "{colors.chalk}"
    rounded: "{rounded.card}"
    padding: "1.5rem"
---

# Design System: SouthEast EdgeRunners

## Overview

**Creative North Star: "Night Shift Workshop"**

A local shop that keeps a small business running after hours. The room is graphite, and the light comes from the work itself. Neon Circuit gives that light three voices. Electric Blue is the working signal and the logo. Neon Pink marks how things end. Cyberpunk Orange marks the moment that needed the owner. The tone is practical and capable, the way a good tradesperson's van is clean and clearly lettered rather than chromed.

The site is built from type, hairlines and a few raised panels rather than cards and glows. Condensed Archivo headings do the talking. Content is grouped by proximity and 1px hairlines. The one raised surface on a screen holds the thing that matters most, such as the worked example, a form or the closing call to action. Proof is shown, not claimed. The homepage's signature element is an honest, labelled example of an automation playing out, and its thread of square markers carries on through the process steps to the closing panel.

**Key Characteristics:**
- Dark-only theme on Graphite, faintly cool so it sits with the blue.
- One type family, Archivo, condensed for headings and normal width for reading.
- Three accents with fixed jobs. Orange needs the owner, blue is the work and anything you can press, pink is the result.
- Small, firm corners (2 to 10px) that sit with the angular "ER" logo.
- A 1px thread with square markers as the recurring motif.
- No glows, no gradients, no decorative cards.

## Colors

A graphite and charcoal stage with three saturated accents, each assigned a role rather than spread for decoration.

### Primary
- **Electric Blue.** The logo color and the working signal. Solid fill of every primary button with a Graphite label (6.3:1). Links, focus rings, the text caret, checked checkboxes, the form success mark and the skip link. In the worked example it marks the steps the automation ran, and in the process it marks step 2. At 15% strength it is the field focus halo. The logo mark, favicon and touch icon are recolored to this blue. The master logo file (`src/assets/SouthEasternEdgeRunners.png`) keeps its original color.

### Secondary
- **Neon Pink.** The result. The headline's last word, the Booked outcome in the worked example (its marker and its event text), the marker on process step 3, the marker on the closing panel, and the text-selection highlight with a Graphite label. It reads as small text on both surfaces (5.2:1 on Graphite, 4.7:1 on Raised Charcoal), but it is never a link color.

### Tertiary
- **Cyberpunk Orange.** What needs the owner. The Missed call event in the worked example (its marker and its event text) and the marker on process step 1. Nothing else. It passes as text (5.6:1 on Raised Charcoal) but stays rare by role.

### Neutral
- **Graphite.** Page background, browser theme color, and the label color on blue buttons and on the pink selection.
- **Raised Charcoal.** The single raised panel per screen region (worked example, closing call to action, dialogs, standalone forms, the phone call bar).
- **Chalk.** Primary text and headings, and non-link labels such as service names.
- **Ash.** Secondary text, labels, hints, header and footer links (7.0 to 7.7:1). Mixed 60% into Raised Charcoal for field and checkbox borders (3.4:1) and 92% for placeholders.
- **Hairline.** 1px dividers between groups and around panels.
- **Wash / Wash Strong.** Field backgrounds and the disabled button. Wash Strong is also the thread that joins markers and the rule between service groups.
- **Scrim.** The dimmed backdrop behind dialogs.
- **Error Red.** Form error text, invalid field borders and the 1px outline of a send failure (5.5:1 on Raised Charcoal).

### Named rules
**The Accent Grammar Rule.** Each accent has one job. Orange marks what needs the owner. Blue marks what you can press and the work the system does. Pink marks the result. By share of accent use the target is about 65% blue, 25% pink and 10% orange. The owner set Neon Circuit as the default identity on 2026-12-03, replacing the earlier cyan and pink palette.

**The Blue Means Link Rule.** Blue text is a link or a control. Labels that do nothing (service names, contact labels, section labels) stay Chalk or Ash. Orange stays out of forms, because it sits too close to Error Red.

**The Tokens Only Rule.** Raw colors live in `src/index.css` and nowhere else under `src/`. `src/palette.test.mjs` fails on any hex value in a component stylesheet and gates every text and surface pair at 4.5:1, both button labels at 4.5:1, the orange marker at 3:1, field borders at 3:1 and placeholders at 4.5:1.

## Typography

**Font:** Archivo (self-hosted variable font via `@fontsource-variable/archivo`, weight 100 to 900 and width 62 to 125%), falling back to Arial or Liberation Sans. `src/index.css` declares that fallback as three families with `size-adjust`: Archivo Fallback (98% body, 97% bold), Archivo Heading Fallback (86%) and Archivo Display Fallback (83%), so it takes the same width as Archivo at each stretch, and text doesn't reflow when the web font arrives. A rule that sets `font-stretch` to a stretch token also sets the matching `--font-*` family, and `src/fontFallback.test.mjs` checks that. Size line lengths in `em`, not `ch`, because `ch` changes between Archivo and its fallback.

**Character:** A sturdy grotesque with a width axis. Headings run condensed (78 to 84%) and heavy, like lettering on a work van. Reading text runs at normal width.

### Hierarchy
- **Display** (800, 78% width, clamp 2.875 to 4.5rem, line-height 1.02). The homepage headline only, and the /samples/ index title.
- **Page title** (760, 84% width, clamp 2.1 to 3rem). The h1 on inner pages.
- **Heading** (760, 84% width, clamp 2.125 to 2.5rem). Section headings. On phones it stays clearly above Subheading.
- **Subheading** (740, 84% width, 1.5rem). Service groups, legal sections, form titles.
- **Title** (650, 1.25rem). Process steps and the questions.
- **Lead** (400, 1.125 to 1.25rem). The paragraph under a major heading.
- **Body** (400, 1.0625rem, line-height 1.6). Prose, capped at 60ch (about 72 characters, since `ch` is the width of "0").
- **Small / Label** (0.9375 / 0.875rem). Supporting text, form labels, captions, times, nav links.
- **Field text** (1rem). Text typed into inputs. Exactly 16px, because anything smaller makes iOS Safari zoom into the field.

The wordmark sets "EdgeRunners" in uppercase at 84% width with 0.14em tracking. That is part of the logo lockup, not a text style.

### Named rules
**The One Family Rule.** Archivo only. Hierarchy comes from width, weight and size together, never from a second face.

**The Measure Rule.** Running text stops at 60ch. Headings use `text-wrap: balance` and paragraphs use `text-wrap: pretty`.

## Layout

One centered column, max 1120px, padded 1rem on phones and 2.25rem from 721px. Sections are separated generously (clamp 4.5 to 7.5rem) and grouped tightly inside. The homepage runs in this order.
1. A hero with the copy and the worked example.
2. Services as four outcome rows split by blue hairlines.
3. A three-step process joined by the thread.
4. Sample sites, a link and a strip of phone-sized previews.
5. A local "about" block with the contact facts.
6. "Before you call", two questions.
7. A raised closing panel with the call to action.

**The Mobile-First Rule.** Base styles are the phone layout. `min-width` queries add wider layouts (361px, 561px, 721px, 901px). A test (`src/mobileFirst.test.mjs`) fails on any `max-width` media query.

- **Phones (up to 560px).** One column, primary buttons full width, the header button hidden in favour of the phone call bar, the intake dialog as a full-screen sheet, three sample previews.
- **From 561px.** The header call button appears, the phone call bar goes away, buttons size to their label and form fields pair up in rows.
- **From 721px.** Services, the about block and the sample sites split into a 1:2 grid. The process steps and the two questions go into columns. The sample strip shows four previews.
- **From 901px.** The hero goes two-column, the about text and facts sit side by side, and the section links join the header.

The worked example sizes itself with container queries, not the viewport. It is stacked when narrow, puts the time beside the entry from 20rem, and becomes a three-column log row from 38rem. Inner pages (legal, not-found) are a single 60ch column. Standalone form pages are a raised panel at most 560px wide.

## Elevation & Depth

Tonal layering, not shadows. Raised Charcoal lifts the one panel that matters on a screen, and hairlines separate everything else. The only shadow is under dialogs, over a Scrim backdrop.

### Shadow vocabulary
- **Modal** (`box-shadow: 0 24px 60px rgba(0, 0, 0, 0.5)`). Dialogs only.

### Named rules
**The No Glow Rule.** No colored shadows, drop-shadow halos or gradient fills. Depth comes from Raised Charcoal and hairlines. The field focus halo is a flat 15% blue ring, not a blur.

## Shapes

Small, firm corners. 2px checkboxes, 4px small controls and error boxes, 6px buttons, fields and preview thumbnails, 10px panels and dialogs. Markers are squares, echoing the cut geometry of the logo. A working step gets a 0.55rem square and a result gets a slightly larger 0.7rem square. Markers are joined by a 1px Wash Strong thread. Nothing is pill-shaped except the round chat-restore button from the chat widget.

## Components

### Buttons
- **Primary.** Solid Electric Blue, Graphite label, 6px corners, at least 44px tall, weight 650. Hover brightens 10% and active darkens slightly. Keyboard focus shows the global 2px blue outline offset 3px.
- **Compact.** The header variant, same color, smaller padding, never wraps.
- **Busy.** `aria-disabled` while a form sends, so keyboard focus stays put.
- **Text link button.** For secondary actions that open a dialog (the intake form), styled as a blue underlined link with a 44px hit area.

### Panels
- Raised Charcoal, 1px Hairline border, 10px corners, no shadow. At most one per screen region.

### Inputs and fields
- Wash background, Ash-60% border, 6px corners, 16px text so phones don't zoom.
- Focus shows a blue border, a 1px blue ring and a 4px blue 15% halo.
- Placeholders start with "e.g." so they read as examples, not answers.
- Validation never disables the send button for missing input. A send attempt marks each problem field (`aria-invalid`, Error Red border, a short message under it linked by `aria-describedby`) and moves focus to the first one. While sending, the button is `aria-disabled` so focus stays on it.
- Send failures show Error Red text in a 1px Error Red outline, announced as an alert, with a working email fallback. Success shows a blue square check mark and moves focus to the confirmation heading.
- Forms use blue and Error Red only. No orange, no pink.

### Navigation
- **Header.** The logo lockup on the left, the compact call button on the right from 561px. From 901px the Main links (the four sections and Demo Lab) sit between them, in Ash at Small size (weight 550, 44px tall, never wrapping), turning Chalk on hover. Below 901px a bordered **Menu** button opens the same Main nav as a full-width list of 48px rows under the header. It closes on Escape, which returns focus to the button, and on any navigation.
- **Footer.** Above a hairline. Contact details, then a "Site" nav and a "Legal" nav at every width. Footer links are Ash with a hairline underline and turn blue on hover.
- **One table.** Header and footer section links both come from `homeSections` in `src/content/homePage.ts`. A new section gets a nav link by adding it there. Demo Lab is a route, not a section, so it is added after them in both navs.

### Dialogs
- Native `<dialog>` with `showModal()`. Focus moves to the first field, the background is inert, Escape closes, and focus returns to the trigger. Content stays mounted while closed, so an accidental close never loses typing. A form resets only after a successful send. Opens with a 180ms rise, and reduced motion gets a fade only. Below 561px the intake dialog is a full-screen sheet with its close button pinned in the corner. The short call dialog stays a centered box.

### Phone call bar
- Below 561px, a Raised Charcoal strip with a hairline top and a full-width primary button is pinned to the bottom of the screen. It shows only while none of the page's own contact actions (elements marked `data-contact-region`) are on screen, slides up in 180ms, and is hidden from the tab order and screen readers while out of view.

### Worked example (signature component)
- A raised panel holding a timestamped log of one missed call, handled. The entries are joined by a 1px thread with square markers that follow the accent grammar. The Missed call takes an orange marker and orange event text. The automated steps take blue markers. Booked takes a larger pink marker, pink event text and Chalk detail. The log plays in once when half of it is on screen, with lines about 0.5s apart and the pink marker scaling in last. Reduced motion shows it complete. It is always captioned as illustrative.

### Thread
- The worked example's thread carries on through the page. The three process steps reuse it, vertical on phones and running along the top from 721px, with an orange marker on step 1, blue on step 2 and the larger pink marker on step 3. The closing panel ends the thread with the same pink square above its heading. The closing panel has no colored edge.

### Demo Lab
- `/demo-lab` shows two worlds side by side, and the contrast is the point.
  - **The customer's view** is Blackbriar Detail Co.'s website, in Blackbriar's own look. It has warm ivory paper, ink, deep racing green actions and brass prices. The wordmark is Archivo at 125% width, and the inputs have firm 2px corners. It sits in a thin browser frame with a `.example` address, and it sets `color-scheme: light` so native controls draw light.
  - **The owner's view** is a lead desk in this site's own foundations, labelled **Simulated**.
- **Demo helpers.** The **Fill with sample details** button is a dashed blue chip, so it reads as part of the demo, not of Blackbriar's form. The "What just happened" panel is Graphite inside the ivory site, for the same reason.
- **The accent grammar carries into the desk.** Status markers are orange for New (it waits on the owner), blue for Contacted and Quoted, pink for Booked, and Ash for Lost. The lead's history reuses the thread with square markers. A request that just arrived slides in with a short blue wash, and reduced motion skips it.
- **Layout.**
  - Below 1024px the two views are tabs. After sending, a **See the owner's view** button moves focus to the new lead.
  - From 1024px the views sit side by side, and the customer's view stays pinned in place while the owner's side scrolls.
  - Each panel lays itself out with container queries, so it adapts to its own width rather than the screen's.
- **Tokens.** Blackbriar's colors are the `--bb-*` tokens in `src/index.css`. `src/palette.test.mjs` checks their contrast.

### Sample sites index
- The static `/samples/` index uses the same foundations (Graphite, Raised Charcoal, Chalk, Ash, Hairline, blue, pink, Archivo, the logo lockup and the primary button) through its own small stylesheet, `public/samples/style.css`. Preview names turn blue on hover and focus, and its closing panel holds the call action.

## Do's and Don'ts

### Do:
- **Do** give each accent its job (The Accent Grammar Rule). Orange for what needs the owner, blue for controls and the work, pink for the result.
- **Do** use solid Electric Blue with a Graphite label for the primary action.
- **Do** take every color from the tokens in `src/index.css` and keep `src/palette.test.mjs` green.
- **Do** group with space and hairlines before reaching for a panel.
- **Do** reuse the thread and square markers when showing a sequence that ends in a result.
- **Do** label any illustrative example as illustrative.

### Don't:
- **Don't** make non-link text blue.
- **Don't** use orange in forms or for anything that does not need the owner.
- **Don't** add glows, gradient fills, colored shadows or side-stripe borders (The No Glow Rule).
- **Don't** put white text on Electric Blue (2.9:1).
- **Don't** show invented numbers, testimonials or client logos.
