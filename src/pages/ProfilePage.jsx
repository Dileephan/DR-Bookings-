import { Link, useNavigate } from 'react-router-dom';
import { LogOut, MapPin, Shield, Ticket, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useDocumentTitle } from '../hooks/useCinemaHooks';

export default function ProfilePage() {
  useDocumentTitle('User Profile');
  const { user, logoutUser, selectedCity, setCityModalOpen, bookings } = useApp();
  const navigate = useNavigate();

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-[#141416] dark:shadow-none">
          <User className="mx-auto h-10 w-10 text-[#E50914]" />
          <h1 className="mt-4 font-display text-2xl font-bold text-zinc-900 dark:text-white">
            Not Signed In
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Sign in to view your customer or theatre admin profile and booking preferences.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/login"
              className="rounded-md bg-[#E50914] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="rounded-md border border-zinc-200 bg-zinc-100 px-5 py-2.5 text-sm font-medium text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
            >
              Register
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-[#141416] dark:shadow-none sm:p-8">
        <div className="flex flex-col gap-4 border-b border-zinc-200 pb-6 dark:border-zinc-800 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium text-[#E50914]">{user.role.replace('_', ' ')}</p>
            <h1 className="mt-1 font-display text-2xl font-bold text-zinc-900 dark:text-white sm:text-3xl">
              {user.name}
            </h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              {user.email} · {user.phone}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              logoutUser();
              navigate('/');
            }}
            className="inline-flex cursor-pointer items-center gap-2 self-start rounded-md border border-zinc-200 bg-zinc-100 px-4 py-2 text-xs font-medium text-zinc-800 hover:border-red-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-[#09090B]">
            <div className="text-xs text-zinc-500">Preferred Location</div>
            <div className="mt-1 flex items-center justify-between">
              <span className="font-medium text-zinc-900 dark:text-white">{selectedCity}</span>
              <button
                type="button"
                onClick={() => setCityModalOpen(true)}
                className="cursor-pointer text-xs text-[#E50914] hover:underline"
              >
                Change
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-[#09090B]">
            <div className="text-xs text-zinc-500">Default Language</div>
            <div className="mt-1 font-medium text-zinc-900 dark:text-white">Tamil (India)</div>
          </div>

          <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-[#09090B]">
            <div className="text-xs text-zinc-500">Total Bookings</div>
            <div className="mt-1 font-mono text-lg font-bold tabular-nums text-zinc-900 dark:text-white">
              {bookings.length}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/my-bookings"
            className="inline-flex items-center gap-2 rounded-md bg-[#E50914] px-5 py-2.5 text-sm font-semibold text-white"
          >
            <Ticket className="h-4 w-4" />
            <span>View My Bookings</span>
          </Link>

          <button
            type="button"
            onClick={() => setCityModalOpen(true)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-zinc-200 bg-zinc-100 px-5 py-2.5 text-sm font-medium text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
          >
            <MapPin className="h-4 w-4 text-[#E50914]" />
            <span>Switch District / City</span>
          </button>

          {(user.role === 'THEATRE_ADMIN' || user.role === 'SUPER_ADMIN') && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 rounded-md border border-zinc-200 bg-zinc-100 px-5 py-2.5 text-sm font-medium text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
            >
              <Shield className="h-4 w-4 text-[#E50914]" />
              <span>Open Admin Dashboard</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
