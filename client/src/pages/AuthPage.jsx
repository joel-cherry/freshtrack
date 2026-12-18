import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import FormField from '../components/FormField';
import Logo from '../components/Logo';
import { validateLogin, validateRegister } from '../utils/validation';

const COPY = {
  login: {
    title: 'Welcome back',
    subtitle: 'Log in to see what needs using first.',
    submit: 'Log in',
    busy: 'Logging in…',
    switchText: "Don't have an account?",
    switchLink: { to: '/register', label: 'Create one' },
  },
  register: {
    title: 'Create your account',
    subtitle: 'Track expiry dates and waste less food.',
    submit: 'Create account',
    busy: 'Creating account…',
    switchText: 'Already have an account?',
    switchLink: { to: '/login', label: 'Log in' },
  },
};

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const copy = COPY[mode];
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const set = (field) => (e) => setValues((v) => ({ ...v, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);
    const clientErrors = isRegister ? validateRegister(values) : validateLogin(values);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) return;

    setSubmitting(true);
    try {
      if (isRegister) await register(values);
      else await login({ email: values.email, password: values.password });
      navigate(location.state?.from?.pathname || '/', { replace: true });
    } catch (err) {
      const fieldErrors = err.fieldErrors ?? {};
      setErrors(fieldErrors);
      if (!Object.keys(fieldErrors).length) setFormError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <Logo size={36} />
          <span>FreshTrack</span>
        </div>
        <h1>{copy.title}</h1>
        <p className="muted">{copy.subtitle}</p>

        <form onSubmit={handleSubmit} noValidate className="form">
          {formError && <div className="alert alert-error" role="alert">{formError}</div>}
          {isRegister && (
            <FormField label="Name" error={errors.name}>
              {(a) => <input {...a} autoComplete="name" value={values.name} onChange={set('name')} />}
            </FormField>
          )}
          <FormField label="Email" error={errors.email}>
            {(a) => <input {...a} type="email" autoComplete="email" value={values.email} onChange={set('email')} />}
          </FormField>
          <FormField
            label="Password"
            error={errors.password}
            hint={isRegister ? 'At least 8 characters, with a letter and a number' : undefined}
          >
            {(a) => (
              <input
                {...a}
                type="password"
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                value={values.password}
                onChange={set('password')}
              />
            )}
          </FormField>
          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? copy.busy : copy.submit}
          </button>
        </form>

        <p className="auth-switch">
          {copy.switchText} <Link to={copy.switchLink.to}>{copy.switchLink.label}</Link>
        </p>
      </div>
    </div>
  );
}
