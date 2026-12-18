import { describeExpiry, formatDate, formatQuantity, toDateInput } from './format';

describe('format helpers', () => {
  it('describes expiry in plain language', () => {
    expect(describeExpiry(-3)).toBe('Expired 3 days ago');
    expect(describeExpiry(-1)).toBe('Expired yesterday');
    expect(describeExpiry(0)).toBe('Expires today');
    expect(describeExpiry(1)).toBe('Expires tomorrow');
    expect(describeExpiry(9)).toBe('Expires in 9 days');
  });

  it('formats UTC dates without shifting the day', () => {
    expect(toDateInput('2026-03-01T00:00:00.000Z')).toBe('2026-03-01');
    expect(formatDate('2026-03-01T00:00:00.000Z')).toMatch(/1/);
    expect(formatDate('2026-03-01T00:00:00.000Z')).not.toMatch(/28|29/);
  });

  it('formats quantities with units', () => {
    expect(formatQuantity(1, 'pcs')).toBe('1 piece');
    expect(formatQuantity(3, 'pcs')).toBe('3 pieces');
    expect(formatQuantity(0.333333, 'kg')).toBe('0.33 kg');
    expect(formatQuantity(1, 'l')).toBe('1 L');
  });
});
