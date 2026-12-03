import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, Film, KeyRound, Shield, Ticket, UserCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { cinemaService } from '../services/api';
import { useDocumentTitle } from '../hooks/useCinemaHooks';

export default function LoginPage() {
  useDocumentTitle('Sign In');
  const { loginUser, bookingDraft } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const redirectTarget = location.state?.from || null;
  const adminRequested = Boolean(location.state?.adminRequired) || String(redirectTarget || '').startsWith('/admin');

  const [mode, setMode] = useState(adminRequested ? 'admin' : 'customer');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // First-run Administrator Setup state (active only when no DB admin or ADMIN_ACCESS_CODE exists)
  const [adminStatus, setAdminStatus] = useState({
    adminConfigured: true,
    hasDbAdmin: true,
    envPasscodeActive: false,
  });
  const [setupName, setSetupName] = useState('');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupDone, setSetupDone] = useState(false);

  useEffect(() => {
    cinemaService.fetchAdminStatus().then(setAdminStatus);
  }, []);

  const navigateAfterLogin = (signedInUser) => {
    const isAdminAccount =
      signedInUser.role === 'SUPER_ADMIN' || signedInUser.role === 'THEATRE_ADMIN';
    if (redirectTarget) {
      navigate(redirectTarget, { replace: true });
      return;
    }
    navigate(isAdminAccount ? '/admin' : bookingDraft ? '/checkout' : '/profile', {
      replace: true,
    });
  };

  const handleSignInSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Enter your email address and password.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const signedInUser = await cinemaService.login(email.trim(), password);
      if (
        mode === 'admin' &&
        signedInUser.role !== 'SUPER_ADMIN' &&
        signedInUser.role !== 'THEATRE_ADMIN'
      ) {
        setError('This account is a Customer account. Use an Administrator account to access Admin Controls.');
        setLoading(false);
        return;
      }
      await loginUser(signedInUser);
      navigateAfterLogin(signedInUser);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleCustomerDemo = async () => {
    setLoading(true);
    setError('');
    try {
      const demoUser = await cinemaService.loginCustomerDemo();
      await loginUser(demoUser);
      navigate(redirectTarget || (bookingDraft ? '/checkout' : '/'), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Customer demo unavailable.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminBootstrap = async (e) => {
    e.preventDefault();
    if (!setupName.trim() || !setupEmail.trim() || setupPassword.length < 8) {
      setError('Administrator setup requires your name, email, and an 8+ character password.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const adminUser = await cinemaService.bootstrapAdmin({
        name: setupName.trim(),
        email: setupEmail.trim(),
        password: setupPassword,
      });
      setSetupDone(true);
      await loginUser(adminUser);
      navigate(redirectTarget || '/admin', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to claim administrator access.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      {bookingDraft && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-5 py-3.5 text-xs text-amber-900 dark:text-amber-200">
          <div className="flex items-center gap-2.5">
            <Ticket className="h-4 w-4 shrink-0 text-[#E50914]" />
            <span>
              <strong>Selection Saved:</strong> {bookingDraft.movieTitle} ({bookingDraft.showDate} ·{' '}
              {bookingDraft.showTime}) — Seats <strong>{bookingDraft.seats?.join(', ')}</strong>. Sign
              in or register to continue to checkout.
            </span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
        <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-[#141416] dark:shadow-none sm:p-8 md:col-span-7">
          <div className="flex items-center gap-2 text-xs font-medium text-[#E50914]">
            <Film className="h-4 w-4" />
            <span>DR Bookings Account Access</span>
          </div>
          <h1 className="mt-2 font-display text-2xl font-bold text-zinc-900 dark:text-white sm:text-3xl">
            Sign in to DR Bookings
          </h1>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Authenticated via server-verified session cookies and scrypt password hashes.
          </p>

          {/* Customer vs Administrator Login Tab */}
          <div className="mt-5 grid grid-cols-2 gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-1 dark:border-zinc-800 dark:bg-[#09090B]">
            <button
              type="button"
              onClick={() => {
                setMode('customer');
                setError('');
              }}
              className={`cursor-pointer rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                mode === 'customer'
                  ? 'bg-[#E50914] text-white'
                  : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              Customer Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('admin');
                setError('');
              }}
              className={`cursor-pointer rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                mode === 'admin'
                  ? 'bg-[#E50914] text-white'
                  : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              Administrator Access
            </button>
          </div>

          {error && (
            <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {mode === 'admin' && !adminStatus.adminConfigured && !setupDone ? (
            <form onSubmit={handleAdminBootstrap} className="mt-6 space-y-4">
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-800 dark:text-emerald-200">
                <div className="flex items-center gap-2 font-semibold">
                  <KeyRound className="h-4 w-4 shrink-0" />
                  <span>First-Run Administrator Setup</span>
                </div>
                <p className="mt-1">
                  No administrator account has been claimed yet. Set your initial Super Admin
                  credentials below; this setup form locks permanently once claimed.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Administrator Full Name
                </label>
                <input
                  type="text"
                  value={setupName}
                  onChange={(e) => setSetupName(e.target.value)}
                  placeholder="e.g. Dileephan R."
                  className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder-zinc-400 focus:border-[#E50914] focus:outline-none dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Administrator Email
                </label>
                <input
                  type="email"
                  value={setupEmail}
                  onChange={(e) => setSetupEmail(e.target.value)}
                  placeholder="admin@drbookings.in"
                  className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder-zinc-400 focus:border-[#E50914] focus:outline-none dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Administrator Password (8+ characters)
                </label>
                <input
                  type="password"
                  value={setupPassword}
                  onChange={(e) => setSetupPassword(e.target.value)}
                  placeholder="Choose strong password"
                  className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder-zinc-400 focus:border-[#E50914] focus:outline-none dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full cursor-pointer rounded-md bg-[#E50914] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B20710] disabled:opacity-60"
              >
                {loading ? 'Configuring Admin...' : 'Claim Administrator Account & Enter Console'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSignInSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={mode === 'admin' ? 'admin@drbookings.in' : 'name@example.com'}
                  className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder-zinc-400 focus:border-[#E50914] focus:outline-none dark:border-zinc-800 dark:bg-[#09090B] dark:text-white dark:placeholder-zinc-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  {mode === 'admin' && adminStatus.envPasscodeActive
                    ? 'Password or Admin Access Code'
                    : 'Password'}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder-zinc-400 focus:border-[#E50914] focus:outline-none dark:border-zinc-800 dark:bg-[#09090B] dark:text-white dark:placeholder-zinc-600"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full cursor-pointer rounded-md bg-[#E50914] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B20710] disabled:opacity-60"
              >
                {loading
                  ? 'Signing In...'
                  : mode === 'admin'
                  ? 'Sign In to Admin Console'
                  : 'Sign In'}
              </button>
            </form>
          )}

          <p className="mt-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
            New to DR Bookings?{' '}
            <Link
              to="/register"
              state={location.state}
              className="font-medium text-[#E50914] hover:underline"
            >
              Create a customer account
            </Link>
          </p>
        </div>

        {/* Customer Quick Preview & Security Info */}
        <div className="space-y-4 md:col-span-5">
          <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-[#141416] dark:shadow-none">
            <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-white">
              Quick Customer Preview
            </h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Preview the customer ticket checkout, QR ticket pass, and booking history instantly.
            </p>

            <button
              type="button"
              disabled={loading}
              onClick={handleCustomerDemo}
              className="mt-4 w-full cursor-pointer rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-left transition-colors hover:border-[#E50914] dark:border-zinc-800 dark:bg-[#09090B]"
            >
              <div className="flex items-center justify-between text-xs font-semibold text-zinc-900 dark:text-white">
                <span className="inline-flex items-center gap-1.5">
                  <UserCheck className="h-3.5 w-3.5 text-[#E50914]" />
                  Continue as Demo Customer
                </span>
                <span className="text-[#E50914]">Enter →</span>
              </div>
              <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                Customer permissions only — confirms tickets and views personal QR history.
              </p>
            </button>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-[#141416] dark:shadow-none">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-900 dark:text-white">
              <Shield className="h-4 w-4 text-[#E50914]" />
              <span>Role-Based Access Control</span>
            </div>
            <ul className="mt-3 space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                <span>Public visitors can browse movies, theatres, and select seats freely.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                <span>Checkout, QR tickets, and booking history require customer sign-in.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                <span>Admin endpoints strictly reject non-admin requests on the server.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
