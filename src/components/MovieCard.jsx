import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { BOOKABLE_MOVIE_STATUSES, MOVIE_STATUSES } from '../data/cinemaData';
import MoviePoster from './MoviePoster';

export default function MovieCard({ movie }) {
  const isBookable = BOOKABLE_MOVIE_STATUSES.includes(movie.status);
  const statusMeta = MOVIE_STATUSES.find((s) => s.value === movie.status);
  const badgeLabel =
    movie.status === 'NOW_SHOWING'
      ? 'Now Showing'
      : movie.status === 'ADVANCE_BOOKING'
      ? 'Advance Booking'
      : movie.status === 'UPCOMING'
      ? movie.releaseDate || 'Upcoming'
      : statusMeta?.label || movie.status;

  const badgeTone =
    movie.status === 'NOW_SHOWING'
      ? 'bg-[#E50914]/90 text-white'
      : movie.status === 'ADVANCE_BOOKING'
      ? 'bg-emerald-600/95 text-white'
      : movie.status === 'POSTPONED'
      ? 'bg-zinc-700/95 text-white'
      : 'bg-amber-500/95 text-zinc-950';

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md dark:border-zinc-800/80 dark:bg-[#141416] dark:shadow-none dark:hover:border-zinc-700">
      <Link
        to={`/movies/${movie.id}`}
        className="relative block aspect-[2/3] w-full overflow-hidden rounded-t-xl"
      >
        <MoviePoster movie={movie} className="h-full w-full rounded-none" />
        <span
          className={`absolute left-3 top-3 rounded-md px-2 py-0.5 text-[10px] font-semibold tracking-wide backdrop-blur-md ${badgeTone}`}
        >
          {badgeLabel}
        </span>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="truncate">
              {movie.language} · {(movie.genres || []).slice(0, 2).join(' / ')}
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 font-mono tabular-nums text-zinc-800 dark:text-zinc-200">
              <Star className="h-3 w-3 fill-[#E50914] text-[#E50914]" aria-hidden="true" />
              {movie.rating}
            </span>
          </div>

          <Link to={`/movies/${movie.id}`} className="mt-1.5 block">
            <h3 className="truncate font-display text-base font-semibold text-zinc-900 transition-colors group-hover:text-[#E50914] dark:text-white">
              {movie.title}
            </h3>
          </Link>

          <p className="mt-1 truncate text-xs text-zinc-500 dark:text-zinc-400">
            {isBookable
              ? `${movie.duration} · ${(movie.formats || ['2D'])[0]}`
              : `${movie.certificate} · ${(movie.formats || ['2D'])[0]}`}
          </p>
        </div>

        <div className="mt-4 flex items-center gap-2 border-t border-zinc-100 pt-3 dark:border-zinc-800/70">
          <Link
            to={isBookable ? `/movies/${movie.id}/shows` : `/movies/${movie.id}`}
            className="w-full whitespace-nowrap rounded-md bg-[#E50914] px-3 py-2 text-center text-xs font-semibold text-white transition-colors hover:bg-[#B20710]"
          >
            {movie.status === 'ADVANCE_BOOKING'
              ? 'Book Advance'
              : isBookable
              ? 'Book Tickets'
              : 'View Details'}
          </Link>
        </div>
      </div>
    </article>
  );
}
