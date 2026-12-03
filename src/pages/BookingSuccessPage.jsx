import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, QrCode, Ticket } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatINR } from '../services/api';
import { useDocumentTitle } from '../hooks/useCinemaHooks';
import MoviePoster from '../components/MoviePoster';

export default function BookingSuccessPage() {
  useDocumentTitle('Booking Confirmed');
  const location = useLocation();
  const { bookings, movies } = useApp();

  const booking = location.state?.booking || bookings[0];
  const matchedMovie = movies.find((m) => m.id === booking.movieId);
  const posterMovie = {
    title: booking.movieTitle,
    language: booking.language,
    certificate: booking.certificate,
    posterImage: booking.posterImage || matchedMovie?.posterImage || '',
    formats: [booking.format],
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center shadow-sm dark:border-zinc-800 dark:bg-[#141416] dark:shadow-none">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="h-7 w-7" />
        </div>

        <p className="mt-4 text-xs font-medium text-emerald-600 dark:text-emerald-400">
          Demo Booking Confirmed
        </p>

        <div className="mt-5 flex flex-col items-center gap-4 sm:flex-row sm:justify-center sm:text-left">
          <div className="w-20 shrink-0 aspect-[2/3] overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
            <MoviePoster movie={posterMovie} className="h-full w-full rounded-lg" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-zinc-900 dark:text-white sm:text-3xl">
              {booking.movieTitle}
            </h1>
            <p className="mt-1 font-mono text-sm text-zinc-600 dark:text-zinc-300">
              Booking Reference:{' '}
              <strong className="text-zinc-950 dark:text-white">{booking.id}</strong>
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {booking.language} · {booking.certificate} · {booking.format}
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-2 rounded-lg border border-zinc-200 bg-zinc-50 p-5 text-left text-sm dark:border-zinc-800 dark:bg-[#09090B]">
          <div className="flex justify-between">
            <span className="text-zinc-500 dark:text-zinc-400">Theatre</span>
            <span className="font-medium text-zinc-900 dark:text-white">
              {booking.theatreName}, {booking.city}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-500 dark:text-zinc-400">Screen &amp; Time</span>
            <span className="font-mono text-zinc-900 dark:text-white">
              {booking.screenName} · {booking.showTime}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-500 dark:text-zinc-400">Seats</span>
            <span className="font-mono font-semibold text-zinc-900 dark:text-white">
              {booking.seats.join(', ')}
            </span>
          </div>
          <div className="flex justify-between border-t border-zinc-200 pt-2 dark:border-zinc-800">
            <span className="text-zinc-500 dark:text-zinc-400">
              Total Paid ({booking.paymentMethod})
            </span>
            <span className="font-mono font-bold text-zinc-950 dark:text-white">
              {formatINR(booking.totalAmount)}
            </span>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            to={`/ticket/${booking.id}`}
            className="inline-flex items-center gap-2 rounded-md bg-[#E50914] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B20710]"
          >
            <QrCode className="h-4 w-4" />
            <span>Open QR Ticket</span>
          </Link>
          <Link
            to="/my-bookings"
            className="inline-flex items-center gap-2 rounded-md border border-zinc-200 bg-zinc-100 px-5 py-2.5 text-sm font-medium text-zinc-900 hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:hover:border-zinc-500"
          >
            <Ticket className="h-4 w-4" />
            <span>My Bookings</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
