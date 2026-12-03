import { Link } from 'react-router-dom';
import { QrCode, Ticket } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatINR } from '../services/api';
import { useDocumentTitle } from '../hooks/useCinemaHooks';
import MoviePoster from '../components/MoviePoster';

export default function MyBookingsPage() {
  useDocumentTitle('My Bookings');
  const { bookings, movies } = useApp();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 border-b border-zinc-200 pb-6 dark:border-zinc-800/80 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#E50914]">Ticket History · SQLite &amp; Local</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-zinc-900 dark:text-white">
            My Bookings
          </h1>
        </div>
        <Link
          to="/movies"
          className="inline-flex items-center gap-2 rounded-md bg-[#E50914] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#B20710]"
        >
          <Ticket className="h-3.5 w-3.5" />
          <span>Book Another Movie</span>
        </Link>
      </div>

      <div className="mt-8 space-y-4">
        {bookings.length === 0 ? (
          <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center shadow-sm dark:border-zinc-800 dark:bg-[#141416] dark:shadow-none">
            <Ticket className="mx-auto h-9 w-9 text-[#E50914]" />
            <h2 className="mt-3 font-display text-xl font-bold text-zinc-900 dark:text-white">
              No Tickets Booked Yet
            </h2>
            <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
              Browse December 2026 releases, preview seats in 3D, and confirm your first booking.
            </p>
            <Link
              to="/movies"
              className="mt-5 inline-flex items-center gap-2 rounded-md bg-[#E50914] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#B20710]"
            >
              Browse Now Showing
            </Link>
          </div>
        ) : (
          bookings.map((b) => {
          const matchedMovie = movies.find((m) => m.id === b.movieId);
          const posterMovie = {
            title: b.movieTitle,
            language: b.language,
            certificate: b.certificate,
            posterImage: b.posterImage || matchedMovie?.posterImage || '',
            formats: [b.format],
          };
          return (
            <div
              key={b.id}
              className="flex flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800/80 dark:bg-[#141416] dark:shadow-none sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-4">
                <div className="w-16 shrink-0 aspect-[2/3] overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
                  <MoviePoster movie={posterMovie} className="h-full w-full rounded-lg" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                    <span className="font-mono font-semibold text-zinc-900 dark:text-white">
                      {b.id}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-emerald-600 dark:text-emerald-400">
                      {b.status}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{b.paymentMethod}</span>
                  </div>
                  <h2 className="mt-1.5 font-display text-xl font-bold text-zinc-900 dark:text-white">
                    {b.movieTitle}
                  </h2>
                  <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">
                    {b.theatreName}, {b.city} · {b.screenName}
                  </p>
                  <p className="mt-1 font-mono text-xs text-zinc-500 dark:text-zinc-400">
                    {b.showDate} · {b.showTime} · Seats: {b.seats.join(', ')}
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-start gap-3 sm:items-end">
                <div className="font-mono text-lg font-bold tabular-nums text-zinc-950 dark:text-white">
                  {formatINR(b.totalAmount)}
                </div>
                <Link
                  to={`/ticket/${b.id}`}
                  className="inline-flex items-center gap-2 rounded-md border border-zinc-200 bg-zinc-50 px-4 py-2 text-xs font-medium text-zinc-900 hover:border-[#E50914] dark:border-zinc-700 dark:bg-[#09090B] dark:text-white"
                >
                  <QrCode className="h-3.5 w-3.5 text-[#E50914]" />
                  <span>View QR Ticket</span>
                </Link>
              </div>
            </div>
          );
        })
        )}
      </div>
    </div>
  );
}
