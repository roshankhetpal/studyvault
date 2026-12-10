import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { GraduationCap, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import Alert from '@/components/Alert';

export default function Signup() {
  const { session, signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  if (session) return <Navigate to="/dashboard" replace />;

  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  function validate() {
    const next = {};
    if (!form.fullName.trim()) next.fullName = 'Full name is required.';
    else if (form.fullName.trim().length < 2) next.fullName = 'Enter your full name.';
    if (!form.email.trim()) next.email = 'Email is required.';
    else if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = 'Enter a valid email address.';
    if (!form.password) next.password = 'Password is required.';
    else if (form.password.length < 6) next.password = 'Password must be at least 6 characters.';
    if (form.confirm !== form.password) next.confirm = 'Passwords do not match.';
    return next;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError(null);
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      await signup(form.fullName.trim(), form.email.trim(), form.password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      if (err.message?.includes('already registered')) {
        setServerError('An account with this email already exists. Try logging in instead.');
      } else {
        setServerError(err.message || 'Signup failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  const fields = [
    { id: 'fullName', label: 'Full Name', type: 'text', key: 'fullName', placeholder: 'e.g. Rahul Sharma', autoComplete: 'name' },
    { id: 'email', label: 'Email', type: 'email', key: 'email', placeholder: 'you@example.com', autoComplete: 'email' },
    { id: 'password', label: 'Password', type: 'password', key: 'password', placeholder: 'At least 6 characters', autoComplete: 'new-password' },
    { id: 'confirm', label: 'Confirm Password', type: 'password', key: 'confirm', placeholder: 'Re-enter your password', autoComplete: 'new-password' },
  ];

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#faf9f7] px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-900 text-white">
              <GraduationCap className="h-5 w-5" />
            </span>
            <span className="font-display text-xl font-bold tracking-tight text-slate-800">StudyVault</span>
          </Link>
          <h1 className="mt-6 font-display text-2xl font-bold text-slate-900">Create your account</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Start storing and organising your study materials.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          {serverError && (
            <div className="mb-4">
              <Alert onClose={() => setServerError(null)}>{serverError}</Alert>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {fields.map(({ id, label, type, key, placeholder, autoComplete }) => (
              <div key={id}>
                <label htmlFor={id} className="block text-sm font-medium text-slate-700 mb-1.5">
                  {label}
                </label>
                <input
                  id={id}
                  type={type}
                  autoComplete={autoComplete}
                  value={form[key]}
                  onChange={(e) => set(key, e.target.value)}
                  placeholder={placeholder}
                  className={`w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 ${
                    errors[key] ? 'border-red-300' : 'border-slate-300'
                  }`}
                />
                {errors[key] && <p className="mt-1.5 text-xs text-red-600">{errors[key]}</p>}
              </div>
            ))}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? 'Creating account...' : 'Sign up'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-blue-600 hover:text-blue-700">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
