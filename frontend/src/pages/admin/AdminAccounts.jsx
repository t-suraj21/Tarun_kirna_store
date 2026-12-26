import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  UserPlus,
  Users,
  Trash2,
  Eye,
  EyeOff,
  ShieldCheck,
} from 'lucide-react';
import { adminApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import ConfirmDialog from '../../components/ConfirmDialog';

export default function AdminAccounts() {
  const { admin: currentAdmin } = useAuth();

  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('admin');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);

  if (currentAdmin && currentAdmin.role !== 'admin') {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const fetchAdmins = async () => {
    setLoading(true);
    try {
      const data = await adminApi.getAdmins();
      setAdmins(data.admins || []);
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Failed to load admin accounts'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setFormError('');

    if (password.length < 6) {
      setFormError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await adminApi.createAdmin({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
      });
      toast.success(res.message || 'Admin account created!');
      setName('');
      setEmail('');
      setPassword('');
      setConfirmPassword('');
      setRole('admin');
      await fetchAdmins();
    } catch (err) {
      const msg =
        err.response?.data?.message || 'Failed to create admin account.';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await adminApi.deleteAdmin(deleteTarget.id);
      toast.success(`Removed ${deleteTarget.email}`);
      setDeleteTarget(null);
      await fetchAdmins();
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Failed to delete admin account'
      );
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900">
          Admin Accounts
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Create and manage admin and shopkeeper accounts for the store
          dashboard.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Create Admin Form */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-100 text-green-700">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Create New Account
              </h2>
              <p className="text-xs text-slate-500">
                Add another admin or shopkeeper
              </p>
            </div>
          </div>

          <form onSubmit={handleCreate} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="new-admin-name"
                className="block text-sm font-semibold text-slate-800"
              >
                Full Name
              </label>
              <input
                id="new-admin-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Tarun Kumar"
                className="mt-1 block min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="new-admin-email"
                className="block text-sm font-semibold text-slate-800"
              >
                Email Address
              </label>
              <input
                id="new-admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staff@tarunkirana.com"
                className="mt-1 block min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/20"
              />
            </div>

            <div>
              <label
                htmlFor="new-admin-role"
                className="block text-sm font-semibold text-slate-800"
              >
                Role
              </label>
              <select
                id="new-admin-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="mt-1 block min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/20"
              >
                <option value="admin">Admin (Full Access + User Management)</option>
                <option value="shopkeeper">
                  Shopkeeper (Orders, Packing &amp; Settings)
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="new-admin-password"
                className="block text-sm font-semibold text-slate-800"
              >
                Password
              </label>
              <div className="relative mt-1">
                <input
                  id="new-admin-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="block min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2 pr-10 text-sm focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/20"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-800"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="new-admin-confirm-password"
                className="block text-sm font-semibold text-slate-800"
              >
                Confirm Password
              </label>
              <input
                id="new-admin-confirm-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="mt-1 block min-h-[44px] w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/20"
              />
            </div>

            {formError && (
              <p role="alert" className="text-sm font-medium text-red-600">
                {formError}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-green-700 disabled:opacity-60"
            >
              <UserPlus className="h-4 w-4" />
              {submitting ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>
        </section>

        {/* Existing Admins List */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Existing Accounts ({admins.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Users with dashboard access
                </p>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="py-10 text-center text-sm text-slate-500">
              Loading accounts...
            </div>
          ) : admins.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No admin accounts found.
            </div>
          ) : (
            <div className="mt-5 divide-y divide-slate-100">
              {admins.map((item) => {
                const isSelf = currentAdmin?.id === item.id;
                return (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 text-sm font-bold text-green-800">
                        {item.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-slate-900">
                            {item.name}
                          </p>
                          {isSelf && (
                            <span className="rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-semibold text-green-700">
                              You
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500">{item.email}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                          item.role === 'admin'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {item.role}
                      </span>

                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => setDeleteTarget(item)}
                        title={
                          isSelf
                            ? 'You cannot delete your own account'
                            : 'Delete account'
                        }
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Admin Account?"
        message={`Are you sure you want to remove ${deleteTarget?.name} (${deleteTarget?.email})? They will immediately lose access to the admin dashboard.`}
        confirmLabel="Delete Account"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
