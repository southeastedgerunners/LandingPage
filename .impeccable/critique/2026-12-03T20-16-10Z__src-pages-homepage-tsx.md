---
target: the SouthEast EdgeRunners homepage, final critique after the Neon Circuit refinement
total_score: 26
max_score: 32
na_heuristics: 7,10
p0_count: 0
p1_count: 0
target_identity: "file:/home/izaya/EdgeRunners/LandingPage/src/pages/HomePage.tsx"
target_fingerprint: "sha256:55fe03d1bd12523ab9520b48d29fefe3fe24406a1abab443d3ea9e5181e1006c"
target_path: /home/izaya/EdgeRunners/LandingPage/src/pages/HomePage.tsx
timestamp: 2026-12-03T20-16-10Z
slug: src-pages-homepage-tsx
---
Method: dual-agent (A: design review · B: detector and headless browser), 2026-12-03, after the Neon Circuit refinement branch.

## Design Health Score: 26/32 (Good). Heuristics 7 and 10 are n/a for a landing page.

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of status | 3 | Form states are excellent. The example log showed empty on short phones (fixed: the first entry shows while it waits). |
| 2 | Match with real world | 3 | "CRM", "n8n" and "lead funnels" appear before they are explained. |
| 3 | User control | 4 | Escape, backdrop and close all work. Typing survives closing. Focus returns. |
| 4 | Consistency | 3 | The samples index had its own width and footer (fixed). Link hovers go three ways. Title Case and sentence case mix. |
| 5 | Error prevention | 3 | Phone formatting, autocomplete and example placeholders. No draft survives a reload. |
| 6 | Recognition | 3 | Section links appear only from 901px. Below that they are in the footer. |
| 7 | Flexibility | n/a | Landing page. |
| 8 | Minimalist design | 3 | Clean. Services is a long stretch of equal-weight items with no accent. |
| 9 | Error recovery | 4 | Specific messages, focus to the first problem, nothing wiped, email fallback on send failure. |
| 10 | Help | n/a | Marketing page. |

## Design specificity
Mostly authored over an interchangeable skeleton. The worked example (606 number, "while you were on a roof"), the thread and square markers, and condensed Archivo are specific. The section order and services list are generic.

## Accent balance
The grammar reads as intended. Orange, then blue, then pink reads as missed, handled, booked. Blue text is always interactive. Painted area: 74/24/2 at the 1440 fold, 82/16/2 for the full 1440 page, and 93/6/1 for the full 390 page. By placement count it is about 58/26/16. The pixel balance misses the 65/25/10 target because orange only marks "needs the owner".

## Detector and browser evidence
- The CLI detector found one advisory, `design-system-font-size` at `src/components/forms.css:93`. It is a false positive: 16px field text prevents iOS zoom. It is now documented in DESIGN.md as Field text.
- The overlay found no anti-patterns on /, /contact, /privacy or /samples/ at 390 and 1440.
- axe found 0 violations on 6 routes at 390 and 1440, both with reduced motion and with motion on. There was no horizontal overflow and the console was clean.
- Keyboard: skip link, brand, 4 section links, then the CTAs. All have a visible 2px blue focus ring. The header section links move focus to the section.
- Cold-load CLS at 390 was 0.227, a regression from 0.042 before the branch (fixed: width-matched fallback faces, now 0.001).
- Tap targets: the About email link was 38px tall (fixed to 44). The two About nav links are 40 and 43px wide, which passes WCAG 2.5.8.

## Priority issues
1. [P2] The accent triad is barely visible after the hero. Open: the owner decides whether the 10% orange target means area or placements.
2. [P2] The services section is where specificity drops. Open: it needs a copy rewrite, which is the owner's call.
3. [P2] The samples index drifted from the main site. Fixed.
4. [P3] The log panel showed empty on short phones. Fixed.
5. [P3] The call dialog left out "The first call is free". Fixed.

## Persona red flags
- First-timer: meets "CRM" and "n8n" with no gloss, and can't tell whether text-back needs a CRM.
- One-handed phone user: the intake sheet's only close button is top-right, and the draft is lost on reload.
- Stress tester: "Back to home" on /quick-contact goes to / even when the visitor came from /samples/.

## Minor observations
- Link hovers differ between inline links, footer links and nav links.
- Legal headings use Title Case and buttons mix cases.
- "Set up once and running every day" fits automations better than websites.

## Questions
1. If orange only means "needs the owner", should the 10% target go?
2. Could each service group carry a three-marker micro-thread instead of descriptions?
3. Should the intake form follow the call rather than sit beside it?
