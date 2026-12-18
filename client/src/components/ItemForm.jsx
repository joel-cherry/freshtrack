import { useState } from 'react';
import FormField from './FormField';
import { CATEGORIES, LOCATIONS, UNITS } from '../utils/constants';
import { capitalize, toDateInput, todayInput, unitLabel } from '../utils/format';
import { validateItem } from '../utils/validation';

const blankItem = () => ({
  name: '',
  category: 'produce',
  location: 'fridge',
  quantity: '1',
  unit: 'pcs',
  expiryDate: todayInput(7),
  notes: '',
});

function fromItem(item) {
  return {
    name: item.name,
    category: item.category,
    location: item.location,
    quantity: String(item.quantity),
    unit: item.unit,
    expiryDate: toDateInput(item.expiryDate),
    notes: item.notes ?? '',
  };
}

export default function ItemForm({ item, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => (item ? fromItem(item) : blankItem()));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const set = (field) => (e) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    if (errors[field]) setErrors(({ [field]: _removed, ...rest }) => rest);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);
    const clientErrors = validateItem(values);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) return;

    setSubmitting(true);
    try {
      await onSubmit({ ...values, name: values.name.trim(), quantity: Number(values.quantity) });
    } catch (err) {
      // Show server-side validation errors next to the matching inputs.
      const fieldErrors = err.fieldErrors ?? {};
      setErrors(fieldErrors);
      if (!Object.keys(fieldErrors).length) setFormError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="form">
      {formError && <div className="alert alert-error" role="alert">{formError}</div>}

      <FormField label="Name" error={errors.name}>
        {(a) => <input {...a} value={values.name} onChange={set('name')} maxLength={80} placeholder="e.g. Greek yoghurt" />}
      </FormField>

      <div className="form-row">
        <FormField label="Quantity" error={errors.quantity}>
          {(a) => <input {...a} type="number" min="0" step="any" inputMode="decimal" value={values.quantity} onChange={set('quantity')} />}
        </FormField>
        <FormField label="Unit" error={errors.unit}>
          {(a) => (
            <select {...a} value={values.unit} onChange={set('unit')}>
              {UNITS.map((u) => <option key={u} value={u}>{unitLabel(u)}</option>)}
            </select>
          )}
        </FormField>
      </div>

      <div className="form-row">
        <FormField label="Category" error={errors.category}>
          {(a) => (
            <select {...a} value={values.category} onChange={set('category')}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{capitalize(c)}</option>)}
            </select>
          )}
        </FormField>
        <FormField label="Stored in" error={errors.location}>
          {(a) => (
            <select {...a} value={values.location} onChange={set('location')}>
              {LOCATIONS.map((l) => <option key={l} value={l}>{capitalize(l)}</option>)}
            </select>
          )}
        </FormField>
      </div>

      <FormField label="Expiry date" error={errors.expiryDate} hint="Use-by or best-before date from the label">
        {(a) => <input {...a} type="date" value={values.expiryDate} onChange={set('expiryDate')} />}
      </FormField>

      <FormField label="Notes (optional)" error={errors.notes}>
        {(a) => <textarea {...a} rows={2} maxLength={500} value={values.notes} onChange={set('notes')} />}
      </FormField>

      <div className="modal-actions">
        <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={submitting}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : item ? 'Save changes' : 'Add item'}
        </button>
      </div>
    </form>
  );
}
