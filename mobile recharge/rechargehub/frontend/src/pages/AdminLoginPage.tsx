import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../services/apiClient';
import { authService } from '../services/authService';

export default function AdminLoginPage() {
  const { loginAdmin, setupAdmin } = useAuth();
  const navigate = useNavigate();

  const [checking, setChecking] = useState(true);
  const [requiresSetup, setRequiresSetup] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const status = await authService.getAdminStatus();
        if (active) setRequiresSetup(status.requiresInitialSetup);
      } catch (err) {
        if (active) setError(extractApiError(err, 'Unable to verify administrator configuration.'));
      } finally {
        if (active) setChecking(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (requiresSetup) {
      if (password.length < 8) {
        setError('Administrator password must be at least 8 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      try {
        setSubmitting(true);
        await setupAdmin({ email: email.trim(), password });
        navigate('/admin/dashboard', { replace: true });
      } catch (err) {
        setError(extractApiError(err, 'Failed to configure administrator account.'));
      } finally {
        setSubmitting(false);
      }
    } else {
      try {
        setSubmitting(true);
        await loginAdmin({ email: email.trim(), password });
        navigate('/admin/dashboard', { replace: true });
      } catch (err) {
        setError(extractApiError(err, 'Invalid administrator credentials.'));
      } finally {
        setSubmitting(false);
      }
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-14">
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-8">
        <p className="text-xs font-semibold text-blue-400">Administration Portal</p>
        <h1 className="mt-1 text-2xl font-bold text-white">
          {checking
            ? 'Checking Admin Access...'
            : requiresSetup
              ? 'Claim Administrator Account'
              : 'Administrator Login'}
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">
          {requiresSetup
            ? 'First-run setup: choose your administrator email and password to lock and initialize the Admin Console.'
            : 'Sign in to manage subscribers, plans, and recharges tables.'}
        </p>

        {error && (
          <div className="mt-5 p-3.5 rounded-lg bg-red-950/60 border border-red-800 text-sm text-red-300">
            {error}
          </div>
        )}

        {!checking && (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="adminEmail" className="block text-sm font-medium text-slate-300 mb-1.5">
                Administrator Email
              </label>
              <input
                id="adminEmail"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@rechargehub.edu"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-950 text-slate-100 placeholder:text-slate-500 border border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label htmlFor="adminPassword" className="block text-sm font-medium text-slate-300 mb-1.5">
                Password
              </label>
              <input
                id="adminPassword"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={requiresSetup ? 'Min. 8 characters' : 'Enter administrator password'}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-950 text-slate-100 placeholder:text-slate-500 border border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {requiresSetup && (
              <div>
                <label htmlFor="adminConfirmPassword" className="block text-sm font-medium text-slate-300 mb-1.5">
                  Confirm Password
                </label>
                <input
                  id="adminConfirmPassword"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat administrator password"
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-950 text-slate-100 placeholder:text-slate-500 border border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-500 disabled:opacity-60 transition-colors"
            >
              {submitting
                ? 'Submitting...'
                : requiresSetup
                  ? 'Initialize Administrator Account'
                  : 'Sign In to Admin Console'}
            </button>
          </form>
        )}

        <p className="mt-6 pt-5 border-t border-slate-800 text-sm text-center text-slate-400">
          Subscriber account?{' '}
          <Link to="/login" className="font-semibold text-blue-400 hover:underline">
            Subscriber Login
          </Link>
        </p>
      </div>
    </div>
  );
}
