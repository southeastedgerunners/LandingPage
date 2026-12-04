import { describe, expect, it } from 'vitest';
import { formatPhone, isCompletePhone, phoneError } from './phone';

describe('formatPhone', () => {
  it('leaves up to three digits bare', () => {
    expect(formatPhone('60')).toBe('60');
    expect(formatPhone('606')).toBe('606');
  });

  it('adds the area-code parentheses after three digits', () => {
    expect(formatPhone('6065')).toBe('(606) 5');
  });

  it('formats a full number and strips non-digits', () => {
    expect(formatPhone('606.555.1234')).toBe('(606) 555-1234');
  });

  it('drops digits past ten', () => {
    expect(formatPhone('60655512349999')).toBe('(606) 555-1234');
  });

  it('drops the US country code that autofill and habit add', () => {
    expect(formatPhone('+1 606-555-1234')).toBe('(606) 555-1234');
    expect(formatPhone('1 (606) 555-1234')).toBe('(606) 555-1234');
    expect(formatPhone('16065551234')).toBe('(606) 555-1234');
  });
});

describe('isCompletePhone', () => {
  it('needs exactly ten digits', () => {
    expect(isCompletePhone('(606) 555-123')).toBe(false);
    expect(isCompletePhone('(606) 555-1234')).toBe(true);
  });

  it('rejects area codes that start with 0 or 1, which no US number has', () => {
    expect(isCompletePhone('(160) 655-5123')).toBe(false);
    expect(isCompletePhone('(060) 655-5123')).toBe(false);
  });
});

describe('phoneError', () => {
  it('accepts a full US number', () => {
    expect(phoneError('(606) 555-1234')).toBeUndefined();
  });

  it('asks for ten digits when some are missing', () => {
    expect(phoneError('')).toBe('Enter a 10‑digit phone number.');
    expect(phoneError('(606) 555-123')).toBe('Enter a 10‑digit phone number.');
  });

  it('names the area code, not the digit count, when ten digits start with 0 or 1', () => {
    expect(phoneError('(012) 345-6789')).toBe('Check the area code. US area codes don’t start with 0 or 1.');
    expect(phoneError('(160) 655-5123')).toBe('Check the area code. US area codes don’t start with 0 or 1.');
  });
});
