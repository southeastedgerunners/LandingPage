import { afterEach, describe, expect, it, vi } from 'vitest';
import { submitLead } from './submitLead';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('submitLead', () => {
  it('posts the form name and fields to / as a URL-encoded body', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal('fetch', fetchSpy);
    await submitLead('call-request', { contactName: 'Tom & Sons + Co', phone: '(606) 555-1234' });

    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe('/');
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).get('Content-Type')).toBe('application/x-www-form-urlencoded');
    expect(typeof init.body).toBe('string');
    expect(Object.fromEntries(new URLSearchParams(init.body))).toEqual({
      'form-name': 'call-request',
      contactName: 'Tom & Sons + Co',
      phone: '(606) 555-1234',
    });
  });

  it('reports sent only on a 2xx response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200 }));
    expect(await submitLead('intake', { a: 'b' })).toBe('sent');
  });

  it('reports failure on a 404, the answer when Netlify has no form by that name', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404 }));
    expect(await submitLead('intake', { a: 'b' })).toBe('failed');
  });

  it('reports failure on any other error response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }));
    expect(await submitLead('intake', { a: 'b' })).toBe('failed');
  });

  it('gives up after 15 seconds without an answer', async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      'fetch',
      vi.fn((_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
        }),
      ),
    );
    let result: string = 'still waiting';
    void submitLead('intake', { a: 'b' }).then((r) => { result = r; });
    await vi.advanceTimersByTimeAsync(14999);
    expect(result).toBe('still waiting');
    await vi.advanceTimersByTimeAsync(1);
    expect(result).toBe('failed');
  });

  it('reports failure when the answer came from a redirect, since the post did not reach the form', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, redirected: true }));
    expect(await submitLead('intake', { a: 'b' })).toBe('failed');
  });
});
