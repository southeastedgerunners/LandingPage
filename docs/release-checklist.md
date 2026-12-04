# Release checklist: Netlify Forms and this branch

Use this list to turn on Netlify Forms and release the lead-form work. Work through it in order. Each step says who does it:

- **Owner only**: needs the Netlify or GitHub account, sends a real form submission, or is a decision only the owner can make. Agents never do these steps.
- **Agent can do**: an agent working in a local checkout can run it and report the result.

This file holds no account details, addresses or keys. Keep screenshots and other evidence somewhere private, not in this repository.

## 1. Before anything leaves this machine

1. **Owner only.** Approve the legal wording, with counsel if possible. The Terms page's "SMS Consent and Purpose" and "Agreement to Terms" sections and the whole Privacy Policy are drafts, marked `TODO(legal)` in the code. Still open:
   - Whether the Privacy Policy names your email provider or keeps "our email provider".
   - Whether to state a fixed period for keeping leads, rather than "until we delete them".
   - The duplicated "Message and data rates" sentence on the Terms page.

   Once the wording is final, an agent updates the pages, `src/pages/TermsPage.test.tsx` and `src/pages/PrivacyPolicyPage.test.tsx` to match, and removes the `TODO(legal)` comments and the rows in `PLACEHOLDERS.md`.
2. **Agent can do.** Run the local checks. Each must exit 0:

   ```sh
   npm ci
   npx tsc --noEmit
   npm test
   npm run smoke                    # builds, then checks the site in headless Chromium
   node tools/mutation-check.mjs    # every mutation caught, the restored copy passes
   ```
3. **Agent can do.** Check that nothing private is in the branch. `git diff --name-only main...HEAD` must not list `docs/worklog.md` or any private review notes. Then list every added line that holds an address, key or token:

   ```sh
   git diff main...HEAD -- . ':!package-lock.json' | grep -E '^\+' \
     | grep -iE 'https?://|api[_-]?key|secret[_-]?key|access[_-]?token|auth[_-]?token|password' \
     | grep -v 'www.w3.org'
   ```

   Every hit needs a reason to be public, or it comes out before the push. Also read the added lines for machine names, network details and private automation addresses.

## 2. Push and preview

4. **Owner only.** Push the branch and open a pull request against `main`. Keep it separate from any other open pull request.
5. **Owner only, anyone can read the result.** CI is green on Node 22. The "Frontend CI" workflow runs `npm ci`, `npm test` and `npm run build` on every pull request to `main`.
6. **Owner only, anyone with access can read the result.** The Netlify deploy preview builds, and its deploy log shows Node 22. `netlify.toml` sets `NODE_VERSION = "22"`.

## 3. Turn on Netlify Forms

7. **Owner only.** In the Netlify site settings, turn on form detection. Netlify only finds forms in a deploy built after detection is on, so trigger a fresh preview deploy afterwards.
8. **Agent can do, given the preview address.** The preview's HTML no longer contains `data-netlify`. Netlify removes the attribute from forms it has registered, so a count of 0 means detection ran:

   ```sh
   curl -s <preview-address>/ | grep -c 'data-netlify'
   ```

   The forms page in the Netlify dashboard should list `call-request` and `intake`.
9. **Owner only.** Turn on an email notification for new form submissions, sent to the business inbox. Check the site's plan allows the expected number of submissions a month.

## 4. Prove each form on the preview

10. **Owner only.** Send four labelled test submissions on the preview, one for each row below. Use a fictional `555-01xx` phone number. Start the name with `RELEASE TEST` so the entries are easy to find and delete.

    | Form | SMS box | Name to use |
    |---|---|---|
    | Request a Call | ticked | `RELEASE TEST call consent yes` |
    | Request a Call | not ticked | `RELEASE TEST call consent no` |
    | Free Business Intake | ticked | `RELEASE TEST intake consent yes` |
    | Free Business Intake | not ticked | `RELEASE TEST intake consent no` |

    For each one, confirm:
    - The form shows its thank-you screen, not the "couldn't send that" message.
    - In the browser's developer tools, the `POST /` request got a `200` response with no redirect. The site counts a redirected response as a failed send, because Netlify's support forum reports redirects for submissions it did not store.
    - The submission appears under the right form in the Netlify dashboard as verified, not spam, with `smsConsent` set to `yes` or `no` to match the box.
    - The notification email arrives.

    If a form shows the "couldn't send that" message but the submission appears in the dashboard, the success answer came through a redirect. Stop and have an agent look at `src/lib/submitLead.ts` before you go on.
11. **Owner only, anyone can read the pages.** On the preview, `/terms` and `/privacy` show the approved wording from step 1. The Terms page must say that only the "Text messages (optional)" box is consent to texts, and both forms must show that box unticked.
12. **Owner only.** Delete the four test submissions from the Netlify dashboard.

## 5. Release

13. **Owner only.** Merge the pull request.
14. **Owner only.** Send one labelled submission on the live site (`RELEASE TEST live`). Confirm it in the dashboard and by email, then delete it.
