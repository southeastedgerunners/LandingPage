import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import IntakeForm from './components/IntakeForm';
import CallRequestForm from './components/CallRequestForm';

/** Every typed field in the container, and the ones among them with no length limit. */
function textFields(container: HTMLElement) {
  const fields = [...container.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea')].filter(
    (field) => field.type !== 'checkbox' && field.type !== 'radio',
  );
  return { count: fields.length, unbounded: fields.filter((field) => field.maxLength < 1).map((field) => field.name || field.id) };
}

describe('field length limits', () => {
  it('limits every field of the intake form', () => {
    const { container } = render(<IntakeForm headingId="h" onDone={() => {}} />);
    expect(textFields(container)).toEqual({ count: 8, unbounded: [] });
  });

  it('limits every field of the call request form', () => {
    const { container } = render(<CallRequestForm headingId="h" onDone={() => {}} />);
    expect(textFields(container)).toEqual({ count: 3, unbounded: [] });
  });
});
