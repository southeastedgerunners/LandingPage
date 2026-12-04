import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

const SAMPLES = join(__dirname, '../public/samples');

/** Loads a sample page into the document and runs its script as if the visitor came at `now` (local time). */
function visit(sample, now) {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(now);
  const html = readFileSync(join(SAMPLES, sample, 'index.html'), 'utf8');
  document.documentElement.innerHTML = html.replace(/^[\s\S]*?<html[^>]*>/i, '').replace(/<\/html>[\s\S]*$/i, '');
  new Function(readFileSync(join(SAMPLES, sample, 'script.js'), 'utf8'))();
}

const texts = (selector) => [...document.querySelectorAll(selector)].map((el) => el.textContent?.trim());
const text = (selector) => document.querySelector(selector)?.textContent?.trim();

afterEach(() => {
  vi.useRealTimers();
  document.documentElement.innerHTML = '';
});

// 2027-03-10 is a Wednesday; 2027-03-14 a Sunday. Both studios open Tuesday to Saturday.
const WEDNESDAY = new Date(2027, 2, 10, 11, 0);
const SUNDAY = new Date(2027, 2, 14, 11, 0);

describe('salon-1 (Ten Tips) booking days', () => {
  it('opens on today and the next open days', () => {
    visit('salon-1', WEDNESDAY);
    expect(text('.today-label')).toBe('OPEN TODAY');
    expect(text('.today-date')).toBe('Wednesday, Mar 10');
    expect(texts('.day-tabs .dow')).toEqual(['WED', 'THU', 'FRI', 'SAT', 'TUE']);
    expect(texts('.day-tabs .dom')).toEqual(['10', '11', '12', '13', '16']);
    expect(text('.btn-today .btn-label')).toMatch(/today$/);
  });

  it('offers the next open day, not "today", on a day the studio is closed', () => {
    visit('salon-1', SUNDAY);
    expect(text('.today-label')).toBe('NEXT OPEN');
    expect(text('.today-date')).toBe('Tuesday, Mar 16');
    expect(text('.btn-today .btn-label')).toMatch(/Tuesday$/);
    expect(texts('.day-tabs .dom')).toEqual(['16', '17', '18', '19', '20']);
  });

  it('moves on to the next open day after closing time', () => {
    visit('salon-1', new Date(2027, 2, 10, 19, 30));
    expect(text('.today-label')).toBe('NEXT OPEN');
    expect(text('.today-date')).toBe('Thursday, Mar 11');
  });
});

describe('salon-2 (Little Lacquer) booking days', () => {
  it('shows the next five open days with their month', () => {
    visit('salon-2', WEDNESDAY);
    expect(texts('.days .day-name')).toEqual(['Wed', 'Thu', 'Fri', 'Sat', 'Tue']);
    expect(texts('.days .day-num')).toEqual(['10', '11', '12', '13', '16']);
    expect(text('.field--day .field-aside')).toBe('March');
    expect(text('.recap-text')).toMatch(/Friday, March 12 at/);
  });

  it('names both months when the days cross into the next one', () => {
    visit('salon-2', new Date(2027, 0, 29, 11, 0));
    expect(texts('.days .day-num')).toEqual(['29', '30', '2', '3', '4']);
    expect(text('.field--day .field-aside')).toBe('January and February');
    expect(text('.recap-text')).toMatch(/Tuesday, February 2 at/);
  });
});

describe('farm-1 (Half Moon Hollow) weekly box', () => {
  it('dates this week and offers the coming weeks to start', () => {
    visit('farm-1', WEDNESDAY);
    expect(text('.entry-head')).toMatch(/^Week of Mar 8 · /);
    const start = document.getElementById('start');
    expect([...start.options].map((o) => o.text)).toEqual(['Week of Mar 15', 'Week of Mar 22', 'Week of Mar 29', 'Week of Apr 5']);
    expect(start.value).toBe('2027-03-15');
    expect(text('#recap')).toBe('Full box at $30 a week. Your first pickup is Thursday, Mar 18.');
  });

  it('names the real moon phase: new at the 2024-04-08 solar eclipse, full at the 2025-03-14 lunar eclipse', () => {
    visit('farm-1', new Date(2024, 3, 8, 12, 0));
    expect(text('.entry-head')).toMatch(/· new moon$/);
    visit('farm-1', new Date(2025, 2, 14, 12, 0));
    expect(text('.entry-head')).toMatch(/· full moon$/);
  });

  // The mean cycle can put a full moon on the neighbouring day, depending on the visitor's time zone.
  const daysApart = (a, b) => Math.abs(Date.parse(a) - Date.parse(b)) / 86400000;
  const eventDates = () => [...document.querySelectorAll('.events time')].map((el) => el.getAttribute('datetime'));

  it('holds the potluck on the next full moon and the seed swap on the third Monday of January', () => {
    visit('farm-1', new Date(2025, 2, 1, 11, 0));
    expect(texts('.events .what-name')).toEqual(['Full-moon potluck', 'Seed swap', 'Bring your own jar']);
    const [potluck, seedSwap] = eventDates();
    expect(daysApart(potluck, '2025-03-14'), `potluck on ${potluck}`).toBeLessThanOrEqual(1);
    expect(seedSwap).toBe('2026-01-19');
    expect(texts('.events time')[1]).toBe('Jan 19');
  });

  it('lists the seed swap first when it comes before the next full moon', () => {
    visit('farm-1', new Date(2027, 0, 10, 11, 0));
    expect(texts('.events .what-name')).toEqual(['Seed swap', 'Full-moon potluck', 'Bring your own jar']);
    const [seedSwap, potluck] = eventDates();
    expect(seedSwap).toBe('2027-01-18');
    expect(daysApart(potluck, '2027-01-22'), `potluck on ${potluck}`).toBeLessThanOrEqual(1);
  });
});

describe('farm-2 (Cane Fork) tour dates', () => {
  it('lists the coming dates in order', () => {
    visit('farm-2', WEDNESDAY);
    expect(texts('.date-row__event')).toEqual(['Farm stand', 'Wreath-making and cider', 'Solstice bonfire and potluck', 'Seed swap']);
    expect(texts('.date-row__when')).toEqual(['Sat Mar 13', 'Sat Dec 11', 'Tue Dec 21', 'Sat Jan 15']);
    expect([...document.querySelectorAll('.date-row__when')].map((el) => el.getAttribute('datetime')))
      .toEqual(['2027-03-13', '2027-12-11', '2027-12-21', '2028-01-15']);
  });

  it('moves a date that has passed this year to next year, and to the end of the list', () => {
    visit('farm-2', new Date(2027, 11, 15, 11, 0));
    expect(texts('.date-row__event')).toEqual(['Farm stand', 'Solstice bonfire and potluck', 'Seed swap', 'Wreath-making and cider']);
    expect([...document.querySelectorAll('.date-row__when')].map((el) => el.getAttribute('datetime')))
      .toEqual(['2027-12-18', '2027-12-21', '2028-01-15', '2028-12-09']);
  });

  it('offers the coming Saturdays to start, and says the first one', () => {
    visit('farm-2', WEDNESDAY);
    const start = document.getElementById('start');
    expect([...start.options].map((o) => o.text)).toEqual(['Saturday, Mar 13', 'Saturday, Mar 20', 'Saturday, Mar 27', 'Saturday, Apr 3']);
    expect(text('#recap')).toBe('Your first box is ready Saturday, Mar 13 at the stand.');
  });
});
