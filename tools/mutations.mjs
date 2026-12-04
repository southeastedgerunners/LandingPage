// Each entry breaks one rule. `find` must occur exactly once in `file`; `tests` are the files
// that should go red. IDs M/N match docs/HQ-REVIEW.md section 13.3 where the review named them.
const INTAKE = 'src/components/IntakeForm.tsx';
const CALL = 'src/components/CallRequestForm.tsx';
const INTAKE_TEST = 'src/components/IntakeForm.test.tsx';
const CALL_TEST = 'src/components/CallRequestForm.test.tsx';

export const MUTATIONS = [
  {
    id: 'M04',
    rule: 'a network failure becomes a failed send, not a thrown error',
    file: 'src/lib/submitLead.ts',
    find: "  } catch {\n    return 'failed';\n  }",
    replace: '  } catch (error) {\n    throw error;\n  }',
    tests: [INTAKE_TEST, CALL_TEST],
  },
  {
    id: 'M07',
    rule: 'intake requires a business name',
    file: INTAKE,
    find: "form.businessName.trim() ? undefined : 'Enter your business name.'",
    replace: 'undefined',
    tests: [INTAKE_TEST],
  },
  {
    id: 'M08',
    rule: 'intake shows the error alert with the email fallback',
    file: INTAKE,
    find: "{status === 'error' && <SubmitError />}",
    replace: '{null}',
    tests: [INTAKE_TEST],
  },
  {
    id: 'M09',
    rule: 'intake ignores a second press while sending',
    file: INTAKE,
    find: '    if (busy) return;\n',
    replace: '',
    tests: [INTAKE_TEST],
  },
  {
    id: 'M10',
    rule: "intake labels its lead formType 'full'",
    file: INTAKE,
    find: "formType: 'full'",
    replace: "formType: 'quick'",
    tests: [INTAKE_TEST],
  },
  {
    id: 'M10b',
    rule: "the call form labels its lead source 'Website Call Request'",
    file: CALL,
    find: "source: 'Website Call Request'",
    replace: "source: 'Website Intake Form'",
    tests: [CALL_TEST],
  },
  {
    id: 'M11',
    rule: 'intake shows thanks only when the send succeeded',
    file: INTAKE,
    find: 'setStatus(statusFor(result));',
    replace: "setStatus('success');",
    tests: [INTAKE_TEST],
  },
  {
    id: 'M12',
    rule: 'the call form ignores a second press while sending',
    file: CALL,
    find: '    if (busy) return;\n',
    replace: '',
    tests: [CALL_TEST],
  },
  {
    id: 'M17',
    rule: 'the SMS consent wording stays word for word',
    file: 'src/components/SmsConsent.tsx',
    find: 'Message frequency may vary.',
    replace: 'Message frequency varies.',
    tests: ['src/components/SmsConsent.test.tsx'],
  },
  {
    id: 'M19',
    rule: 'the SMS consent links the privacy policy',
    file: 'src/components/SmsConsent.tsx',
    find: 'href="/privacy"',
    replace: 'href="/terms"',
    tests: ['src/components/SmsConsent.test.tsx'],
  },
  {
    id: 'N07',
    rule: 'intake requires a phone number',
    file: INTAKE,
    find: "'phone': isCompletePhone(form.phone) ? undefined :",
    replace: "'phone': true ? undefined :",
    tests: [INTAKE_TEST],
  },
  {
    id: 'N08',
    rule: 'the call form requires a name',
    file: CALL,
    find: "form.contactName.trim() ? undefined : 'Enter your name.'",
    replace: 'undefined',
    tests: [CALL_TEST],
  },
];
