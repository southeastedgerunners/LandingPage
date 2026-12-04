/**
 * Formats raw input as a US phone number: (606) 555-1234. A leading US country code (+1)
 * is dropped, since no US area code starts with 1. Extra digits are dropped.
 */
export function formatPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '').replace(/^1/, '').slice(0, 10);
  if (digits.length < 4) return digits;
  if (digits.length < 7) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

/** The message to show for a phone field, or undefined when the number is a full US number. */
export function phoneError(value: string): string | undefined {
  if (isCompletePhone(value)) return undefined;
  if (value.replace(/\D/g, '').length === 10) return 'Check the area code. US area codes don’t start with 0 or 1.';
  return 'Enter a 10‑digit phone number.';
}

/** True when the value holds a full 10-digit US number whose area code starts with 2–9. */
export function isCompletePhone(value: string): boolean {
  return /^[2-9]\d{9}$/.test(value.replace(/\D/g, ''));
}
