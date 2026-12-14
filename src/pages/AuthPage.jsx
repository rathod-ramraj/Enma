import React, { useState, useId } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SEOPage } from '../lib/seo';
import { Logo, Spinner } from '../components/UI';

export function Field({ label, type = 'text', error, ...rest }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const isPassword = type === 'password';

  return (
    <div>
      <div className={`field ${error ? 'field-error' : ''}`}>
        <input
          id={id}
          type={isPassword && visible ? 'text' : type}
          placeholder=" "
          {...rest}
          style={isPassword ? { paddingRight: 48 } : undefined}
        />
        <label htmlFor={id}>{label}</label>
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            className="absolute right-3 top-1/2 -translate-y-1/2 c-2 p-1.5"
            aria-label={visible ? 'Hide password' : 'Show password'}
          >
            {visible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      <AnimatePresence>
        {error && (
          <motion.p
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="t-foot text-[#ff453a] px-1 pt-1.5"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

function validate(mode, form) {
  const errs = {};
  if (mode === 'signup') {
    if (!form.username.trim()) errs.username = 'Choose a username';
    else if (form.username.length < 3) errs.username = 'At least 3 characters';
    else if (form.username.length > 14) errs.username = '14 characters max';
  }
  if (!form.email.trim()) errs.email = 'Email is required';
  else if (!/\S+@\S+\.\S+/.test(form.email)) errs.email = 'Enter a valid email';

  if (!form.password) errs.password = 'Password is required';
  else if (mode === 'signup' && form.password.length < 6) errs.password = 'At least 6 characters';

  if (mode === 'signup' && form.password !== form.confirmPassword) {
    errs.confirmPassword = 'Passwords don’t match';
  }
  return errs;
}

export default function AuthPage({ mode = 'login' }) {
  const { login, signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');
  const isSignup = mode === 'signup';

  const onChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field] || errors.general) {
      setErrors((prev) => ({ ...prev, [field]: '', general: '' }));
    }
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const errs = validate(mode, form);
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setStatus('busy');
    try {
      const res = isSignup
        ? await signup(form.username, form.email, form.password)
        : await login(form.email, form.password);
      if (res.success) {
        setStatus('done');
        setTimeout(() => navigate('/home'), 800);
        return;
      }
      setErrors({ general: res.error || (isSignup ? 'Sign up failed' : 'Sign in failed') });
    } catch {
      setErrors({ general: 'Something went wrong. Try again.' });
    }
    setStatus('idle');
  };

  return (
    <main className="min-h-[100svh] grid place-items-center px-4 py-28">
      <SEOPage title={isSignup ? 'Create Account' : 'Sign In'} path={mode} noindex />
      <div className="mesh" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>

      <motion.form
        onSubmit={onSubmit}
        noValidate
        className="glass w-full max-w-[420px] rounded-[30px] p-8 max-sm:p-6"
        initial={{ opacity: 0, y: 30, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 240, damping: 26 }}
      >
        <Logo width={170} className="mx-auto" />
        <h1 className="t-title1 text-center mt-4">
          {isSignup ? 'Create your account' : 'Welcome back'}
        </h1>
        <p className="t-sub c-2 text-center mt-1.5">
          {isSignup ? 'Save titles and sync your library.' : 'Sign in to pick up where you left off.'}
        </p>

        <div className="flex flex-col gap-3 mt-7">
          {isSignup && (
            <Field
              label="Username"
              value={form.username}
              onChange={onChange('username')}
              error={errors.username}
              autoComplete="username"
              maxLength={14}
            />
          )}
          <Field
            label="Email"
            type="email"
            value={form.email}
            onChange={onChange('email')}
            error={errors.email}
            autoComplete="email"
          />
          <Field
            label="Password"
            type="password"
            value={form.password}
            onChange={onChange('password')}
            error={errors.password}
            autoComplete={isSignup ? 'new-password' : 'current-password'}
          />
          {isSignup && (
            <Field
              label="Confirm password"
              type="password"
              value={form.confirmPassword}
              onChange={onChange('confirmPassword')}
              error={errors.confirmPassword}
              autoComplete="new-password"
            />
          )}
        </div>

        {errors.general && (
          <p className="t-sub text-[#ff453a] text-center mt-4" role="alert">
            {errors.general}
          </p>
        )}

        <button
          type="submit"
          disabled={status !== 'idle'}
          className={`btn w-full mt-6 ${status === 'done' ? '' : 'btn-primary'}`}
          style={{
            '--h': '54px',
            ...(status === 'done' ? { background: 'var(--green)', color: '#fff' } : {}),
          }}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={status}
              className="inline-flex items-center gap-2"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={{ type: 'spring', stiffness: 500, damping: 28 }}
            >
              {status === 'busy' ? (
                <Spinner />
              ) : status === 'done' ? (
                <>
                  <Check size={20} strokeWidth={3} /> Done
                </>
              ) : isSignup ? (
                'Create Account'
              ) : (
                'Sign In'
              )}
            </motion.span>
          </AnimatePresence>
        </button>

        <p className="t-sub c-2 text-center mt-6">
          {isSignup ? 'Already have an account? ' : 'New to Enma? '}
          <Link
            to={isSignup ? '/login' : '/signup'}
            className="font-semibold text-white hover:text-[var(--accent)]"
          >
            {isSignup ? 'Sign in' : 'Create one'}
          </Link>
        </p>
      </motion.form>
    </main>
  );
}
