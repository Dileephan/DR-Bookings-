import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatINR } from '../services/api';
import { useDocumentTitle } from '../hooks/useCinemaHooks';
import MoviePoster from '../components/MoviePoster';

function QrMatrixSvg({ seed }) {
  const size = 11;
  const cells = [];
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 9973;
  }

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const isCorner =
        (x < 3 && y < 3) || (x >= size - 3 && y < 3) || (x < 3 && y >= size - 3);
      const active = isCorner || (hash + x * 17 + y * 29) % 3 === 0;
      if (active) {
        cells.push(
          <rect key={`${x}-${y}`} x={x * 10} y={y * 10} width="8.5" height="8.5" fill="#09090B" />
        );
      }
    }
  }

  return (
    <svg
      viewBox="0 0 110 110"
      className="h-36 w-36 rounded-lg border border-zinc-200 bg-white p-2.5"
      aria-label={`QR code for ${seed}`}
    >
      {cells}
    </svg>
  );
}

export default function TicketPage() {
  const { id } = useParams();
  const { bookings, movies } = useApp();
  const booking = bookings.find((b) => b.id === id) || bookings[0];
  const matchedMovie = movies.find((m) => m.id === booking.movieId);

  useDocumentTitle(`Ticket ${booking.id}`);

  const posterMovie = {
    title: booking.movieTitle,
    language: booking.language,
    certificate: booking.certificate,
    posterImage: booking.posterImage || matchedMovie?.posterImage || '',
    formats: [booking.format],
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-6 lg:px-8">
      <Link
        to="/my-bookings"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to My Bookings</span>
      </Link>

      <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-[#141416] dark:shadow-none">
        <div className="flex items-center gap-4 border-b border-dashed border-red-300/40 bg-[#E50914] px-6 py-5 text-white">
          <div className="w-16 shrink-0 aspect-[2/3] overflow-hidden rounded-md border border-white/20">
            <MoviePoster movie={posterMovie} className="h-full w-full rounded-md" />
          </div>
          <div>
            <div className="text-xs font-medium opacity-90">DR Bookings Digital M-Ticket</div>
            <h1 className="mt-1 font-display text-2xl font-bold">{booking.movieTitle}</h1>
            <p className="text-xs opacity-90">
              {booking.language} · {booking.certificate} · {booking.format}
            </p>
          </div>
        </div>

        <div className="space-y-5 p-6">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-xs text-zinc-500">Theatre</div>
              <div className="mt-0.5 font-medium text-zinc-900 dark:text-white">
                {booking.theatreName}
              </div>
              <div className="text-xs text-zinc-500 dark:text-zinc-400">{booking.city}</div>
            </div>
            <div>
              <div className="text-xs text-zinc-500">Screen</div>
              <div className="mt-0.5 font-medium text-zinc-900 dark:text-white">
                {booking.screenName}
              </div>
            </div>
            <div>
              <div className="text-xs text-zinc-500">Date &amp; Time</div>
              <div className="mt-0.5 font-mono text-zinc-900 dark:text-white">
                {booking.showDate} · {booking.showTime}
              </div>
            </div>
            <div>
              <div className="text-xs text-zinc-500">Seats ({booking.seats.length})</div>
              <div className="mt-0.5 font-mono font-bold text-[#E50914]">
                {booking.seats.join(', ')}
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center border-t border-dashed border-zinc-200 pt-6 dark:border-zinc-800">
            <QrMatrixSvg seed={booking.id} />
            <p className="mt-3 font-mono text-xs font-semibold text-zinc-900 dark:text-white">
              {booking.id}
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Total Paid:{' '}
              <strong className="text-zinc-900 dark:text-white">
                {formatINR(booking.totalAmount)}
              </strong>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
