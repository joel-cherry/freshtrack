import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ItemForm from './ItemForm';
import { ApiError } from '../api/client';

describe('<ItemForm />', () => {
  it('shows validation errors and does not submit invalid data', async () => {
    const onSubmit = vi.fn();
    render(<ItemForm onSubmit={onSubmit} onCancel={() => {}} />);

    await userEvent.clear(screen.getByLabelText('Quantity'));
    await userEvent.click(screen.getByRole('button', { name: 'Add item' }));

    expect(screen.getByText('Name is required')).toBeInTheDocument();
    expect(screen.getByText('Quantity must be a number')).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', 'true');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits trimmed values with a numeric quantity', async () => {
    const onSubmit = vi.fn().mockResolvedValue();
    render(<ItemForm onSubmit={onSubmit} onCancel={() => {}} />);

    await userEvent.type(screen.getByLabelText('Name'), '  Oat milk ');
    await userEvent.clear(screen.getByLabelText('Quantity'));
    await userEvent.type(screen.getByLabelText('Quantity'), '2.5');
    await userEvent.selectOptions(screen.getByLabelText('Unit'), 'l');
    await userEvent.selectOptions(screen.getByLabelText('Category'), 'beverages');
    await userEvent.click(screen.getByRole('button', { name: 'Add item' }));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Oat milk', quantity: 2.5, unit: 'l', category: 'beverages' })
    );
  });

  it('shows server-side field errors next to the right input', async () => {
    const onSubmit = vi.fn().mockRejectedValue(
      new ApiError(400, 'Validation failed', [{ field: 'expiryDate', message: 'Expiry date is too far in the future' }])
    );
    render(<ItemForm onSubmit={onSubmit} onCancel={() => {}} />);

    await userEvent.type(screen.getByLabelText('Name'), 'Jam');
    await userEvent.click(screen.getByRole('button', { name: 'Add item' }));

    expect(await screen.findByText('Expiry date is too far in the future')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add item' })).toBeEnabled();
  });

  it('shows a general error when the server fails without details', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new ApiError(0, 'Cannot reach the server.'));
    render(<ItemForm onSubmit={onSubmit} onCancel={() => {}} />);
    await userEvent.type(screen.getByLabelText('Name'), 'Jam');
    await userEvent.click(screen.getByRole('button', { name: 'Add item' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server.');
  });

  it('pre-fills values when editing', () => {
    const item = {
      id: '1', name: 'Cheddar', category: 'dairy', location: 'fridge',
      quantity: 250, unit: 'g', expiryDate: '2026-04-02T00:00:00.000Z', notes: 'Opened',
    };
    render(<ItemForm item={item} onSubmit={() => {}} onCancel={() => {}} />);
    expect(screen.getByLabelText('Name')).toHaveValue('Cheddar');
    expect(screen.getByLabelText('Quantity')).toHaveValue(250);
    expect(screen.getByLabelText('Expiry date')).toHaveValue('2026-04-02');
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeInTheDocument();
  });
});
