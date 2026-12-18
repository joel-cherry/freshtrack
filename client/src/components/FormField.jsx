import { useId } from 'react';

/** Label + control + error message, wired up for screen readers. */
export default function FormField({ label, error, hint, children, className = '' }) {
  const id = useId();
  const errorId = `${id}-error`;
  const control = typeof children === 'function'
    ? children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': error ? errorId : undefined })
    : children;

  return (
    <div className={`field ${error ? 'field-invalid' : ''} ${className}`}>
      <label htmlFor={id}>{label}</label>
      {control}
      {error ? (
        <p id={errorId} className="field-error">{error}</p>
      ) : (
        hint && <p className="field-hint">{hint}</p>
      )}
    </div>
  );
}
