# SMS Consent Compliance

## Overview

This document outlines the SMS consent implementation to meet Twilio regulatory requirements for SMS marketing and transactional messages.

## Implementation Details

### Forms with SMS Consent

Both customer-facing forms now include explicit SMS opt-in checkboxes with compliant language:

1. **CallRequestModal** (`src/components/CallRequestModal.tsx`)
   - Quick "Request a Call" form
   - SMS consent is optional

2. **IntakeFormModal** (`src/components/IntakeFormModal.tsx`)
   - Full "Business Intake" form
   - SMS consent is optional

### Consent Language

Both forms use the following SMS consent text:

> I agree to receive SMS messages from SouthEast EdgeRunners regarding my inquiry, including updates, reminders, and follow-ups. Message frequency may vary. Message and data rates may apply. Reply STOP to opt out. [Privacy Policy link]

This language satisfies Twilio requirements by explicitly stating:
- ✅ **What messages** they'll receive ("updates, reminders, and follow-ups")
- ✅ **Frequency** ("Message frequency may vary")
- ✅ **Consent** ("I agree to receive SMS messages")
- ✅ **Cost disclosure** ("Message and data rates may apply")
- ✅ **Opt-out mechanism** ("Reply STOP to opt out")
- ✅ **Privacy policy link** (included)

### Validation

- Checkbox is **NOT pre-checked** (unchecked by default)
- Checkbox is **optional**: the form sends with or without it. Twilio rejects campaigns whose form doesn't let people decline texts ([error 30931](https://www.twilio.com/docs/api/errors/30931))
- The answer is saved with each lead as `smsConsent`: `yes` or `no`
- Checkbox state properly resets on successful submission or modal close

### Styling

Checkbox styling in `src/components/CallRequestModal.css`:
- Custom styled checkbox with teal accent color when checked
- Proper focus states for accessibility
- Responsive design for mobile

### Next Steps for the Lead Pipeline

Leads are delivered through Netlify Forms, which stores `smsConsent` with each submission. Ensure any later pipeline:
1. Keeps the SMS consent status from form submissions
2. Uses this consent flag before sending any SMS messages
3. Maintains audit trail of consent for compliance documentation

## Testing

To verify compliance:
1. Open either form modal
2. Submit without checking the SMS consent box → should succeed, and the lead in Netlify shows `smsConsent: no`
3. Reopen form → checkbox should be unchecked (reset)
4. Submit with the SMS consent box checked → should succeed, and the lead in Netlify shows `smsConsent: yes`

## Regulatory Notes

- This implementation aligns with **Twilio's SMS regulations** for explicit prior written consent
- Consent is tied to **inquiry-specific messaging** (not general marketing)
- Always maintain records of when users provided consent
- Honor STOP requests immediately in your n8n workflow
