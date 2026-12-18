const { daysUntil, freshnessOf, expiryRangeFor } = require('../src/utils/expiry');

const now = new Date('2026-03-10T18:30:00Z');

describe('expiry helpers', () => {
  it('counts whole days regardless of time of day', () => {
    expect(daysUntil('2026-03-10', now)).toBe(0);
    expect(daysUntil('2026-03-11T00:00:00Z', now)).toBe(1);
    expect(daysUntil('2026-03-09T23:59:00Z', now)).toBe(-1);
  });

  it('classifies freshness at the boundaries', () => {
    expect(freshnessOf('2026-03-09', now)).toBe('expired');
    expect(freshnessOf('2026-03-10', now)).toBe('expiring'); // expires today
    expect(freshnessOf('2026-03-13', now)).toBe('expiring'); // 3 days left
    expect(freshnessOf('2026-03-14', now)).toBe('fresh'); // 4 days left
  });

  it('builds date ranges consistent with freshnessOf', () => {
    const dates = ['2026-03-01', '2026-03-09', '2026-03-10', '2026-03-13', '2026-03-14', '2026-06-01'];
    for (const value of ['expired', 'expiring', 'fresh']) {
      const range = expiryRangeFor(value, now);
      for (const d of dates) {
        const date = new Date(d);
        const inRange = (!range.$lt || date < range.$lt) && (!range.$gte || date >= range.$gte);
        expect(inRange).toBe(freshnessOf(date, now) === value);
      }
    }
  });

  it('returns undefined for unknown freshness values', () => {
    expect(expiryRangeFor('mouldy', now)).toBeUndefined();
  });
});
