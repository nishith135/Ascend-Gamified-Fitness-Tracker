import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(form.username, form.password);
      navigate('/');
    } catch (err) {
      setError(err.data?.detail || 'We could not sign you in. Check your details and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[480px] mx-auto px-5 py-8 sm:px-8 motion-enter">
      <div className="app-card p-5 sm:p-8">
        <header className="mb-8">
          <div className="flex items-center gap-3 mb-5">
            <div className="size-11 rounded-2xl bg-brand-forest text-white flex items-center justify-center font-bold text-lg">A</div>
            <div>
              <p className="text-sm font-semibold text-brand-forest">ASCEND</p>
              <p className="text-xs text-neutral-500">Training, made consistent.</p>
            </div>
          </div>
          <h1 className="text-2xl font-semibold text-neutral-900 text-balance">Welcome back</h1>
          <p className="mt-2 text-sm leading-6 text-neutral-600 text-pretty">Pick up where your training left off.</p>
        </header>

        {error && (
          <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form className="space-y-5" onSubmit={handleSubmit}>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-neutral-800" htmlFor="hunter-id">Email or username</label>
            <input
              id="hunter-id"
              type="text"
              required
              autoComplete="username"
              placeholder="you@example.com"
              className="w-full rounded-xl border border-app-border-strong bg-white px-3.5 py-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-brand-forest focus:ring-2 focus:ring-brand-forest/15"
              value={form.username}
              onChange={(event) => setForm({ ...form, username: event.target.value })}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-neutral-800" htmlFor="auth-key">Password</label>
            <div className="relative">
              <input
                id="auth-key"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                placeholder="Your password"
                className="w-full rounded-xl border border-app-border-strong bg-white px-3.5 py-3 pr-12 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-brand-forest focus:ring-2 focus:ring-brand-forest/15"
                value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="tap-target absolute right-0 top-1/2 -translate-y-1/2 rounded-xl text-neutral-500 hover:text-brand-forest motion-press"
              >
                <span className="material-symbols-outlined text-[20px]">{showPassword ? 'visibility_off' : 'visibility'}</span>
              </button>
            </div>
          </div>

          <button
            id="login-btn"
            type="submit"
            disabled={loading}
            className="motion-press w-full rounded-xl bg-brand-forest px-4 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-brand-forest-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="mt-7 border-t border-app-border pt-5 text-center text-sm text-neutral-600">
          New to ASCEND?{' '}
          <Link to="/register" className="font-semibold text-brand-forest underline-offset-4 hover:underline">Create an account</Link>
        </p>
      </div>
    </div>
  );
}
