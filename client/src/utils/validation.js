// Mirrors the server's Zod rules so users get instant feedback.
// The server still validates everything; this is only for UX.

export function validateItem(values) {
  const errors = {};
  const name = values.name?.trim() ?? '';
  if (!name) errors.name = 'Name is required';
  else if (name.length > 80) errors.name = 'Name must be at most 80 characters';

  const quantity = Number(values.quantity);
  if (values.quantity === '' || values.quantity === undefined || Number.isNaN(quantity)) {
    errors.quantity = 'Quantity must be a number';
  } else if (quantity <= 0) {
    errors.quantity = 'Quantity must be greater than 0';
  } else if (quantity > 100000) {
    errors.quantity = 'Quantity is too large';
  }

  if (!values.expiryDate) errors.expiryDate = 'Expiry date is required';
  else if (Number.isNaN(new Date(values.expiryDate).getTime())) errors.expiryDate = 'Expiry date must be a valid date';

  if (values.notes && values.notes.length > 500) errors.notes = 'Notes must be at most 500 characters';
  return errors;
}

export function validateRegister({ name, email, password }) {
  const errors = { ...validateLogin({ email, password }) };
  if (!name?.trim()) errors.name = 'Name is required';
  if (password && password.length < 8) errors.password = 'Password must be at least 8 characters';
  else if (password && !/[A-Za-z]/.test(password)) errors.password = 'Password must contain a letter';
  else if (password && !/\d/.test(password)) errors.password = 'Password must contain a number';
  return errors;
}

export function validateLogin({ email, password }) {
  const errors = {};
  if (!email?.trim()) errors.email = 'Email is required';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = 'Enter a valid email address';
  if (!password) errors.password = 'Password is required';
  return errors;
}
