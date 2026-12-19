import { formatRideDate, formatRideDay, formatRideShortDay } from './format-ride-date';

/** Wednesday 14 May 2025, at noon. */
const now = new Date(2025, 4, 14, 12, 0).getTime();
const at = (year: number, month: number, day: number, hour = 7, minute = 8) =>
  new Date(year, month - 1, day, hour, minute).getTime();

describe('formatRideDate', () => {
  it('says today for a ride earlier today, even a minute after midnight', () => {
    expect(formatRideDate(at(2025, 5, 14), now)).toBe('Today, 07:08');
    expect(formatRideDate(at(2025, 5, 14, 0, 1), now)).toBe('Today, 00:01');
  });

  it('says yesterday for a ride on the day before, however many hours ago', () => {
    expect(formatRideDate(at(2025, 5, 13, 23, 59), now)).toBe('Yesterday, 23:59');
    expect(formatRideDate(at(2025, 5, 13, 0, 0), now)).toBe('Yesterday, 00:00');
  });

  it('names the day of the week for a ride in the six days before today', () => {
    expect(formatRideDate(at(2025, 5, 12, 18, 55), now)).toBe('Mon, 18:55');
    expect(formatRideDate(at(2025, 5, 8), now)).toBe('Thu, 07:08');
  });

  it('gives the date once the same day of the week would be a week old', () => {
    expect(formatRideDate(at(2025, 5, 7), now)).toBe('Wed 7 May, 07:08');
    expect(formatRideDate(at(2025, 4, 8, 7, 12), now)).toBe('Tue 8 Apr, 07:12');
  });

  it('adds the year for a ride in another year', () => {
    expect(formatRideDate(at(2024, 12, 30, 6, 5), now)).toBe('Mon 30 Dec 2024, 06:05');
  });

  it('counts days by the calendar across a change of month and year', () => {
    const newYear = new Date(2025, 0, 1, 9, 0).getTime();
    expect(formatRideDate(at(2024, 12, 31, 22, 0), newYear)).toBe('Yesterday, 22:00');
    expect(formatRideDate(at(2024, 12, 29), newYear)).toBe('Sun, 07:08');
  });

  it('gives the date for a ride that claims to be in the future', () => {
    expect(formatRideDate(at(2025, 5, 15), now)).toBe('Thu 15 May, 07:08');
  });
});

describe('formatRideDay', () => {
  it('gives the day in full, with its year', () => {
    expect(formatRideDay(at(2025, 5, 3))).toBe('Sat 3 May 2025');
    expect(formatRideDay(at(2024, 12, 30, 23, 59))).toBe('Mon 30 Dec 2024');
  });
});

describe('formatRideShortDay', () => {
  it('gives the day and the month, and the year when it is not this one', () => {
    expect(formatRideShortDay(at(2025, 4, 8), now)).toBe('8 Apr');
    expect(formatRideShortDay(at(2024, 12, 30), now)).toBe('30 Dec 2024');
  });
});
