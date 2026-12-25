import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: '', email: '', password: '', password_confirm: '', fitness_goal: 'strength', experience_level: 'beginner',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrors({});
    setLoading(true);
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      setErrors(err.data || { detail: 'We could not create your account. Try again.' });
    } finally {
      setLoading(false);
    }
  };

  const updateField = (field, value) => setForm((previous) => ({ ...previous, [field]: value }));
  const fieldError = (field) => errors[field] && <p className="mt-1.5 text-sm text-red-700">{errors[field]}</p>;

  return (
    <div className="w-full max-w-[480px] mx-auto px-5 py-8 sm:px-8 motion-enter">
      <div className="app-card p-5 sm:p-8">
        <header className="mb-7">
          <div className="flex items-center gap-3 mb-5">
            <div className="size-11 rounded-2xl bg-brand-forest text-white flex items-center justify-center font-bold text-lg">A</div>
            <div>
              <p className="text-sm font-semibold text-brand-forest">ASCEND</p>
              <p className="text-xs text-neutral-500">A stronger routine starts here.</p>
            </div>
          </div>
          <h1 className="text-2xl font-semibold text-neutral-900 text-balance">Create your account</h1>
          <p className="mt-2 text-sm leading-6 text-neutral-600 text-pretty">Tell us a little about your starting point. You can change this later.</p>
        </header>

        {errors.detail && <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{errors.detail}</div>}

        <form className="space-y-5" onSubmit={handleSubmit}>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-neutral-800" htmlFor="register-username">Username</label>
            <input id="register-username" type="text" required placeholder="Choose a username" className="w-full rounded-xl border border-app-border-strong bg-white px-3.5 py-3 text-sm focus:border-brand-forest focus:ring-2 focus:ring-brand-forest/15" value={form.username} onChange={(event) => updateField('username', event.target.value)} />
            {fieldError('username')}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-neutral-800" htmlFor="register-email">Email</label>
            <input id="register-email" type="email" required placeholder="you@example.com" className="w-full rounded-xl border border-app-border-strong bg-white px-3.5 py-3 text-sm focus:border-brand-forest focus:ring-2 focus:ring-brand-forest/15" value={form.email} onChange={(event) => updateField('email', event.target.value)} />
            {fieldError('email')}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-neutral-800" htmlFor="register-password">Password</label>
            <div className="relative">
              <input id="register-password" type={showPassword ? 'text' : 'password'} required minLength={8} placeholder="At least 8 characters" className="w-full rounded-xl border border-app-border-strong bg-white px-3.5 py-3 pr-12 text-sm focus:border-brand-forest focus:ring-2 focus:ring-brand-forest/15" value={form.password} onChange={(event) => updateField('password', event.target.value)} />
              <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="tap-target absolute right-0 top-1/2 -translate-y-1/2 rounded-xl text-neutral-500 hover:text-brand-forest motion-press"><span className="material-symbols-outlined text-[20px]">{showPassword ? 'visibility_off' : 'visibility'}</span></button>
            </div>
            {fieldError('password')}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-neutral-800" htmlFor="register-password-confirm">Confirm password</label>
            <input id="register-password-confirm" type={showPassword ? 'text' : 'password'} required minLength={8} placeholder="Repeat your password" className="w-full rounded-xl border border-app-border-strong bg-white px-3.5 py-3 text-sm focus:border-brand-forest focus:ring-2 focus:ring-brand-forest/15" value={form.password_confirm} onChange={(event) => updateField('password_confirm', event.target.value)} />
            {fieldError('password_confirm')}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-800" htmlFor="fitness-goal">Primary goal</label>
              <select id="fitness-goal" className="w-full rounded-xl border border-app-border-strong bg-white px-3.5 py-3 text-sm focus:border-brand-forest focus:ring-2 focus:ring-brand-forest/15" value={form.fitness_goal} onChange={(event) => updateField('fitness_goal', event.target.value)}>
                <option value="strength">Strength</option>
                <option value="endurance">Endurance</option>
                <option value="flexibility">Flexibility</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-neutral-800" htmlFor="experience-level">Experience</label>
              <select id="experience-level" className="w-full rounded-xl border border-app-border-strong bg-white px-3.5 py-3 text-sm focus:border-brand-forest focus:ring-2 focus:ring-brand-forest/15" value={form.experience_level} onChange={(event) => updateField('experience_level', event.target.value)}>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
          </div>

          <button id="register-btn" type="submit" disabled={loading} className="motion-press w-full rounded-xl bg-brand-forest px-4 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-brand-forest-dark disabled:cursor-not-allowed disabled:opacity-60">
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="mt-7 border-t border-app-border pt-5 text-center text-sm text-neutral-600">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-forest underline-offset-4 hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
