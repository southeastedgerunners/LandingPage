export type LeadFormName = 'call-request' | 'intake';

export type SubmitStatus = 'idle' | 'submitting' | 'success' | 'error';

/**
 * - sent: Netlify accepted the lead.
 * - failed: any error or redirected response, a network failure, or no answer in time.
 */
export type SubmitResult = 'sent' | 'failed';

const TIMEOUT_MS = 15000;

/**
 * Posts a lead to Netlify Forms. Gives up after 15 seconds.
 *
 * Only a 2xx counts as sent: Netlify answers 404 when it has no form by that name
 * (observed 2026-12-02 on the live site and a deploy preview). A 2xx reached through a
 * redirect doesn't count either: fetch follows a 303 with a GET, so the 200 is for some
 * page, not the form. Netlify's support forum reports 303s for submissions it didn't store.
 */
export async function submitLead(formName: LeadFormName, fields: Record<string, string>): Promise<SubmitResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ 'form-name': formName, ...fields }).toString(),
      signal: controller.signal,
    });
    return res.ok && !res.redirected ? 'sent' : 'failed';
  } catch {
    return 'failed';
  } finally {
    clearTimeout(timer);
  }
}

/** Maps a submit result onto the form's status. */
export function statusFor(result: SubmitResult): SubmitStatus {
  return result === 'sent' ? 'success' : 'error';
}
