import { validateItem, validateLogin, validateRegister } from './validation';

const valid = { name: 'Milk', quantity: '1', expiryDate: '2026-05-01', notes: '' };

describe('validateItem', () => {
  it('accepts a valid item', () => {
    expect(validateItem(valid)).toEqual({});
  });

  it('flags missing name, bad quantity and missing date', () => {
    expect(validateItem({ name: '  ', quantity: '0', expiryDate: '' })).toEqual({
      name: 'Name is required',
      quantity: 'Quantity must be greater than 0',
      expiryDate: 'Expiry date is required',
    });
  });

  it('flags non-numeric quantity and long notes', () => {
    const errors = validateItem({ ...valid, quantity: 'abc', notes: 'x'.repeat(501) });
    expect(errors.quantity).toBe('Quantity must be a number');
    expect(errors.notes).toMatch(/at most 500/);
  });
});

describe('auth validation', () => {
  it('requires a valid email and a password to log in', () => {
    expect(validateLogin({ email: 'nope', password: '' })).toEqual({
      email: 'Enter a valid email address',
      password: 'Password is required',
    });
  });

  it('enforces the password rules on register', () => {
    expect(validateRegister({ name: 'A', email: 'a@b.co', password: 'short' }).password).toMatch(/8 characters/);
    expect(validateRegister({ name: 'A', email: 'a@b.co', password: 'longenough' }).password).toMatch(/number/);
    expect(validateRegister({ name: 'A', email: 'a@b.co', password: 'longenough1' })).toEqual({});
  });
});
