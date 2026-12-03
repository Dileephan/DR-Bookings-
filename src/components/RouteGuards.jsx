import { Link, Navigate, useLocation } from 'react-router-dom';
import { Loader2, Lock, ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function RequireAuth({ children }) {
  const { user, authLoading } = useApp();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center px-4">
        <div className="flex items-center gap-2.5 text-sm text-zinc-600 dark:text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin text-[#E50914]" />
          <span>Verifying your DR Bookings session...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  return children;
}

export function RequireAdmin({ children }) {
  const { user, authLoading, isAdmin } = useApp();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center px-4">
        <div className="flex items-center gap-2.5 text-sm text-zinc-600 dark:text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin text-[#E50914]" />
          <span>Verifying administrator credentials...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}`, adminRequired: true }}
      />
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-xl border border-red-500/30 bg-white p-8 shadow-sm dark:bg-[#141416] dark:shadow-none">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-500/15 text-[#E50914]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-[#E50914]">
            403 · Access Restricted
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-zinc-900 dark:text-white">
            Administrator Account Required
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            You are signed in as <strong>{user.email}</strong> (Customer role). Only authenticated
            DR Bookings administrators can access theatre, screen, movie, and showtime controls.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/"
              className="rounded-md bg-[#E50914] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#B20710]"
            >
              Return to Homepage
            </Link>
            <Link
              to="/login"
              state={{ adminRequired: true }}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-100 px-5 py-2.5 text-xs font-medium text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Switch to Admin Sign In</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
