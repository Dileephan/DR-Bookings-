import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FOOD_MENU } from '../../data/cinemaData';
import { cinemaService, formatINR } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { useDocumentTitle } from '../../hooks/useCinemaHooks';
import AdminLayout from './AdminLayout';

const REVENUE_BARS = [
  { city: 'Chennai', share: 88, amount: 642000 },
  { city: 'Coimbatore', share: 64, amount: 318000 },
  { city: 'Madurai', share: 52, amount: 245000 },
  { city: 'Tiruchirappalli', share: 48, amount: 214000 },
  { city: 'Salem', share: 42, amount: 185000 },
];

export default function AdminDashboardPage() {
  useDocumentTitle('Admin Dashboard');
  const { bookings, movies, dbTheatres, theatreShows, news } = useApp();
  const [overview, setOverview] = useState(null);

  useEffect(() => {
    let active = true;
    cinemaService
      .fetchAdminOverview()
      .then((data) => {
        if (active) setOverview(data);
      })
      .catch(() => {
        // Fallback to context data if transient
      });
    return () => {
      active = false;
    };
  }, []);

  const movieList = overview?.movies || movies;
  const theatreList = overview?.theatres || dbTheatres;
  const bookingList = overview?.bookings || bookings;
  const scheduledShowList = overview?.theatreShows || theatreShows;
  const newsList = overview?.news || news;
  const userList = overview?.users || [];

  const totalBookingValue = bookingList.reduce((s, b) => s + (b.totalAmount || 0), 0);
  const publishedTheatres = theatreList.filter(
    (t) => t.active !== false && t.published !== false
  ).length;
  const awaitingVerification = theatreList.filter(
    (t) => t.verificationStatus === 'HISTORICAL_IMPORTED' && t.published === false
  ).length;
  const activeMovies = movieList.filter((m) => m.status !== 'INACTIVE' && m.published !== false).length;
  const activeScheduledShows = scheduledShowList.filter((s) => s.active !== false && s.published !== false).length;

  return (
    <AdminLayout
      title="Platform & Theatre Overview"
      subtitle="Authenticated DR Bookings South India operations console (INR currency · Asia/Kolkata IST)."
    >
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800/80 dark:bg-[#141416]">
          <div className="text-xs text-zinc-500 dark:text-zinc-400">Movies Catalog</div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums text-zinc-900 dark:text-white">
            {movieList.length}
          </div>
          <div className="mt-1 text-xs text-zinc-500">
            {activeMovies} published · {movieList.filter((m) => m.posterImage).length} posters
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800/80 dark:bg-[#141416]">
          <div className="text-xs text-zinc-500 dark:text-zinc-400">South India Theatres</div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums text-zinc-900 dark:text-white">
            {theatreList.length}
          </div>
          <div className="mt-1 text-xs text-zinc-500">
            {publishedTheatres} live · {awaitingVerification} TFAPA awaiting review
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800/80 dark:bg-[#141416]">
          <div className="text-xs text-zinc-500 dark:text-zinc-400">Live IST Shows &amp; Bookings</div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums text-zinc-900 dark:text-white">
            {activeScheduledShows}
          </div>
          <div className="mt-1 font-mono text-xs tabular-nums text-emerald-600 dark:text-emerald-400">
            {bookingList.length} bookings · {formatINR(totalBookingValue)}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800/80 dark:bg-[#141416]">
          <div className="text-xs text-zinc-500 dark:text-zinc-400">News &amp; Accounts</div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums text-zinc-900 dark:text-white">
            {newsList.length}
          </div>
          <div className="mt-1 text-xs text-zinc-500">
            {userList.length > 0
              ? `${userList.filter((u) => u.role === 'CUSTOMER').length} customers · ${FOOD_MENU.length} F&B`
              : `${FOOD_MENU.length} F&B items`}
          </div>
        </div>
      </div>

      {/* Quick Admin Workflows */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          to="/admin/movies"
          className="rounded-xl border border-zinc-200 bg-white p-5 transition-colors hover:border-[#E50914] dark:border-zinc-800 dark:bg-[#141416]"
        >
          <div className="text-xs font-semibold text-[#E50914]">Movies &amp; Posters</div>
          <h2 className="mt-1 font-display text-base font-bold text-zinc-900 dark:text-white">
            Publish &amp; Manage Films
          </h2>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
            Upload posters &amp; banners, set statuses, draft or publish live.
          </p>
        </Link>

        <Link
          to="/admin/theatres"
          className="rounded-xl border border-zinc-200 bg-white p-5 transition-colors hover:border-[#E50914] dark:border-zinc-800 dark:bg-[#141416]"
        >
          <div className="text-xs font-semibold text-[#E50914]">TFAPA Master Registry</div>
          <h2 className="mt-1 font-display text-base font-bold text-zinc-900 dark:text-white">
            Verify &amp; Publish Venues
          </h2>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
            Upload venue photos, verify historical TN cinemas, or import CSV.
          </p>
        </Link>

        <Link
          to="/admin/screens"
          className="rounded-xl border border-zinc-200 bg-white p-5 transition-colors hover:border-[#E50914] dark:border-zinc-800 dark:bg-[#141416]"
        >
          <div className="text-xs font-semibold text-[#E50914]">Screens &amp; Seat Builder</div>
          <h2 className="mt-1 font-display text-base font-bold text-zinc-900 dark:text-white">
            Design 2D / 3D Layouts
          </h2>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
            Customize row counts, prices, aisles, and unavailable seats per screen.
          </p>
        </Link>

        <Link
          to="/admin/news"
          className="rounded-xl border border-zinc-200 bg-white p-5 transition-colors hover:border-[#E50914] dark:border-zinc-800 dark:bg-[#141416]"
        >
          <div className="text-xs font-semibold text-[#E50914]">Tamil Cinema News</div>
          <h2 className="mt-1 font-display text-base font-bold text-zinc-900 dark:text-white">
            Post Industry Updates
          </h2>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
            Publish trailers, release updates, postponements &amp; audio launches.
          </p>
        </Link>
      </div>

      {/* City Revenue Chart */}
      <div className="mt-6 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800/80 dark:bg-[#141416]">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-zinc-900 dark:text-white">
              Demonstration Box Office by Tamil Nadu Hub
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Sample weekly distribution in INR
            </p>
          </div>
          <Link to="/admin/reports" className="text-xs font-medium text-[#E50914] hover:underline">
            Full Reports
          </Link>
        </div>

        <div className="mt-6 space-y-4">
          {REVENUE_BARS.map((row) => (
            <div key={row.city} className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-zinc-800 dark:text-zinc-200">{row.city}</span>
                <span className="font-mono tabular-nums text-zinc-600 dark:text-zinc-300">
                  {formatINR(row.amount)}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-900">
                <div
                  className="h-full rounded-full bg-[#E50914]"
                  style={{ width: `${row.share}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
}
