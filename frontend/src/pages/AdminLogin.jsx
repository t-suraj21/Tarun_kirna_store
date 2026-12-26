import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ShieldCheck, Eye, EyeOff, ArrowLeft, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/api';

export default function AdminLogin() {
  const { admin, login, registerInitialAdmin } = useAuth();
  const navigate = useNavigate();

  const [isSetupMode, setIsSetupMode] = useState(false);
  const [hasAdmin, setHasAdmin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    authApi
      .setupStatus()
      .then((data) => {
        if (!mounted) return;
        const exists = Boolean(data?.hasAdmin);
        setHasAdmin(exists);
        if (!exists) {
          setIsSetupMode(true);
        }
      })
      .catch(() => {
        // Fallback to login mode if status check fails
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (admin) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (isSetupMode) {
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (isSetupMode) {
        await registerInitialAdmin(name.trim(), email.trim(), password);
        toast.success('Admin account created! Welcome to Tarun Kirana Admin.');
      } else {
        await login(email.trim(), password);
        toast.success('Welcome back to Tarun Kirana Admin!');
      }
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        (isSetupMode
          ? 'Failed to create admin account.'
          : 'Invalid email or password.');
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-green-600 text-white shadow-xs">
            {isSetupMode ? (
              <UserPlus className="h-6 w-6" />
            ) : (
              <ShieldCheck className="h-6 w-6" />
            )}
          </div>
          <h1 className="font-display mt-4 text-2xl font-extrabold text-slate-900">
            {isSetupMode ? 'Create Admin Account' : 'Shopkeeper Admin Login'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isSetupMode
              ? 'Set up your first admin account to manage the store'
              : 'Sign in to manage grocery orders, packing, and store settings'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          {isSetupMode && (
            <div>
              <label
                htmlFor="admin-name"
                className="block text-sm font-semibold text-slate-800"
              >
                Full Name
              </label>
              <input
                id="admin-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Tarun Admin"
                className="mt-1.5 block min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/20"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="admin-email"
              className="block text-sm font-semibold text-slate-800"
            >
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="surajyadav2121115@gmail.com"
              className="mt-1.5 block min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/20"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-sm font-semibold text-slate-800"
            >
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete={isSetupMode ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  isSetupMode ? 'Minimum 6 characters' : 'Enter your password'
                }
                className="block min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-11 text-base focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/20"
              />
              <button
                type="button"
                aria-pressed={showPassword}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-800"
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>

          {isSetupMode && (
            <div>
              <label
                htmlFor="admin-confirm-password"
                className="block text-sm font-semibold text-slate-800"
              >
                Confirm Password
              </label>
              <input
                id="admin-confirm-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="mt-1.5 block min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/20"
              />
            </div>
          )}

          {error && (
            <p role="alert" className="text-sm font-medium text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-green-600 px-5 py-3 text-base font-bold text-white shadow-xs hover:bg-green-700 disabled:opacity-60"
          >
            {submitting
              ? isSetupMode
                ? 'Creating Account...'
                : 'Signing in...'
              : isSetupMode
                ? 'Create Admin Account'
                : 'Sign In'}
          </button>
        </form>

        {!hasAdmin && (
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => {
                setError('');
                setIsSetupMode((prev) => !prev);
              }}
              className="text-sm font-semibold text-green-700 hover:underline"
            >
              {isSetupMode
                ? 'Already have an account? Sign In'
                : 'First time setup? Create Admin Account'}
            </button>
          </div>
        )}

        <div className="mt-6 border-t border-slate-100 pt-5 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-green-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Customer Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
