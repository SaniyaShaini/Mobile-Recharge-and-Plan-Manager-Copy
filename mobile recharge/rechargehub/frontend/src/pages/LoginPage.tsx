import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../services/apiClient';
import { authService } from '../services/authService';

export default function LoginPage() {
  const { loginSubscriber } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from || '/dashboard';

  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      setLoading(true);
      await loginSubscriber({ email: email.trim(), password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Invalid email or password.'));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      setLoading(true);
      const res = await authService.forgotPassword({
        email: email.trim(),
        mobileNumber: mobileNumber.trim(),
        newPassword,
      });
      setSuccess(res.message);
      setPassword('');
      setNewPassword('');
      setMode('login');
    } catch (err) {
      setError(extractApiError(err, 'Could not reset password. Verify your email and mobile number.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-14">
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-8">
        <h1 className="text-2xl font-bold text-white">
          {mode === 'login' ? 'Subscriber Login' : 'Reset Subscriber Password'}
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">
          {mode === 'login'
            ? 'Sign in with your registered email and password.'
            : 'Verify your registered email and mobile number to set a new password.'}
        </p>

        {error && (
          <div className="mt-5 p-3.5 rounded-lg bg-red-950/60 border border-red-800 text-sm text-red-300">
            {error}
          </div>
        )}
        {success && (
          <div className="mt-5 p-3.5 rounded-lg bg-emerald-950/60 border border-emerald-800 text-sm text-emerald-300">
            {success}
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label htmlFor="loginEmail" className="block text-sm font-medium text-slate-300 mb-1.5">
                Email Address
              </label>
              <input
                id="loginEmail"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@campus.edu"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-950 text-slate-100 placeholder:text-slate-500 border border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="loginPassword" className="block text-sm font-medium text-slate-300">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setSuccess('');
                    setMode('forgot');
                  }}
                  className="text-xs font-medium text-blue-400 hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <input
                id="loginPassword"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-950 text-slate-100 placeholder:text-slate-500 border border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-500 disabled:opacity-60 transition-colors"
            >
              {loading ? 'Signing in...' : 'Login'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleForgotPassword} className="mt-6 space-y-4">
            <div>
              <label htmlFor="resetEmail" className="block text-sm font-medium text-slate-300 mb-1.5">
                Registered Email Address
              </label>
              <input
                id="resetEmail"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@campus.edu"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-950 text-slate-100 placeholder:text-slate-500 border border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label htmlFor="resetMobile" className="block text-sm font-medium text-slate-300 mb-1.5">
                Registered Mobile Number
              </label>
              <input
                id="resetMobile"
                type="tel"
                required
                maxLength={10}
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, ''))}
                placeholder="9876543210"
                className="w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-slate-950 text-slate-100 placeholder:text-slate-500 border border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label htmlFor="resetNewPassword" className="block text-sm font-medium text-slate-300 mb-1.5">
                New Password
              </label>
              <input
                id="resetNewPassword"
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min. 6 characters"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-950 text-slate-100 placeholder:text-slate-500 border border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMode('login')}
                className="flex-1 py-2.5 px-4 text-sm font-medium text-slate-200 border border-slate-700 rounded-lg hover:bg-slate-800"
              >
                Back to Login
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-500 disabled:opacity-60"
              >
                {loading ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        )}

        <div className="mt-6 pt-5 border-t border-slate-800 flex flex-col gap-2 text-sm text-center text-slate-400">
          <span>
            New subscriber?{' '}
            <Link to="/register" className="font-semibold text-blue-400 hover:underline">
              Create an account
            </Link>
          </span>
          <span>
            Administrator access?{' '}
            <Link to="/admin/login" className="font-medium text-slate-200 hover:underline">
              Go to Admin Login
            </Link>
          </span>
        </div>
      </div>
    </div>
  );
}
