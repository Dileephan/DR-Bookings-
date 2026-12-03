import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, ExternalLink, Film, Globe, PlayCircle, Star, Ticket } from 'lucide-react';
import { BOOKABLE_MOVIE_STATUSES, MOVIE_STATUSES } from '../data/cinemaData';
import { cinemaService } from '../services/api';
import { useApp } from '../context/AppContext';
import { useDocumentTitle } from '../hooks/useCinemaHooks';
import MoviePoster from '../components/MoviePoster';

export default function MovieDetailsPage() {
  const { id } = useParams();
  const { selectedCity, reviews, movies } = useApp();
  const movie = cinemaService.getMovieById(id, movies);

  useDocumentTitle(movie ? movie.title : 'Movie Not Found');

  if (!movie) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-zinc-900 dark:text-white">
          Movie not found
        </h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          The requested movie could not be found in the current catalog.
        </p>
        <Link
          to="/movies"
          className="mt-6 inline-flex items-center gap-2 rounded-md bg-[#E50914] px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Movies
        </Link>
      </div>
    );
  }

  const movieReviews = reviews.filter((r) => r.movieId === movie.id);
  const isBookable = BOOKABLE_MOVIE_STATUSES.includes(movie.status);
  const statusLabel = MOVIE_STATUSES.find((s) => s.value === movie.status)?.label || movie.status;

  return (
    <div>
      {/* Top Hero */}
      <section className="border-b border-zinc-200 bg-white dark:border-zinc-800/80 dark:bg-[#0D0D10]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <Link
            to="/movies"
            className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Movies</span>
          </Link>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:items-start">
            <div className="md:col-span-4 lg:col-span-3">
              <div className="aspect-[2/3] overflow-hidden rounded-xl border border-zinc-200 shadow-lg dark:border-zinc-800">
                <MoviePoster movie={movie} className="h-full w-full" />
              </div>
            </div>

            <div className="md:col-span-8 lg:col-span-9">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                <span className="font-semibold text-[#E50914]">{movie.releaseDate}</span>
                <span aria-hidden="true">·</span>
                <span>{statusLabel}</span>
                <span aria-hidden="true">·</span>
                <span>Certificate {movie.certificate}</span>
                <span aria-hidden="true">·</span>
                <span>DR Bookings Verified Slate</span>
              </div>

              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-white sm:text-5xl">
                {movie.title}
              </h1>

              <div className="mt-4 flex flex-wrap items-center gap-6 text-sm text-zinc-700 dark:text-zinc-300">
                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                  <Star className="h-4 w-4 fill-[#E50914] text-[#E50914]" />
                  <strong>{movie.rating}</strong>/10 ({movie.votes} votes)
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                  <Clock className="h-4 w-4 text-zinc-400 dark:text-zinc-500" />
                  {movie.duration}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Film className="h-4 w-4 text-zinc-400 dark:text-zinc-500" />
                  {(movie.formats || ['2D']).join(' · ')}
                </span>
              </div>

              {movie.languagesAvailable && movie.languagesAvailable.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                  <Globe className="h-3.5 w-3.5 text-[#E50914]" />
                  <span>Available in:</span>
                  {movie.languagesAvailable.map((lang) => (
                    <span
                      key={lang}
                      className="rounded border border-zinc-200 bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
                    >
                      {lang}
                    </span>
                  ))}
                </div>
              )}

              <p className="mt-6 max-w-3xl text-base leading-relaxed text-zinc-700 dark:text-zinc-300">
                {movie.synopsis}
              </p>

              <dl className="mt-8 grid grid-cols-1 gap-4 border-t border-zinc-200 pt-6 dark:border-zinc-800/80 sm:grid-cols-3">
                <div>
                  <dt className="text-xs text-zinc-500">Director</dt>
                  <dd className="mt-1 text-sm font-medium text-zinc-900 dark:text-white">
                    {movie.director}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-500">Music</dt>
                  <dd className="mt-1 text-sm font-medium text-zinc-900 dark:text-white">
                    {movie.music}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-500">Genres</dt>
                  <dd className="mt-1 text-sm font-medium text-zinc-900 dark:text-white">
                    {(movie.genres || []).join(', ')}
                  </dd>
                </div>
              </dl>

              <div className="mt-4">
                <span className="text-xs text-zinc-500">Cast: </span>
                <span className="text-sm text-zinc-700 dark:text-zinc-300">{movie.cast}</span>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                {isBookable ? (
                  <Link
                    to={`/movies/${movie.id}/shows`}
                    className="inline-flex items-center gap-2 whitespace-nowrap rounded-md bg-[#E50914] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B20710]"
                  >
                    <Ticket className="h-4 w-4" />
                    <span>
                      {movie.status === 'ADVANCE_BOOKING'
                        ? `Book Advance Tickets in ${selectedCity}`
                        : `View Showtimes in ${selectedCity}`}
                    </span>
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-2 rounded-md border border-zinc-200 bg-zinc-100 px-5 py-3 text-sm font-medium text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
                    <Calendar className="h-4 w-4 text-[#E50914]" />
                    <span>
                      {movie.releaseDate} · {statusLabel}
                    </span>
                  </span>
                )}

                {movie.trailerUrl && (
                  <a
                    href={movie.trailerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-md border border-zinc-200 bg-white px-5 py-3 text-sm font-medium text-zinc-800 transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#141416] dark:text-zinc-200 dark:hover:border-zinc-700 dark:hover:text-white"
                  >
                    <PlayCircle className="h-4 w-4 text-[#E50914]" />
                    <span>Watch Trailer</span>
                    <ExternalLink className="h-3.5 w-3.5 opacity-70" />
                  </a>
                )}

                <Link
                  to="/reviews"
                  className="inline-flex items-center gap-2 rounded-md border border-zinc-200 bg-white px-5 py-3 text-sm font-medium text-zinc-800 transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#141416] dark:text-zinc-200 dark:hover:border-zinc-700 dark:hover:text-white"
                >
                  Read &amp; Write Reviews
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Movie Reviews Preview */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-zinc-900 dark:text-white">
            Audience Reviews
          </h2>
          <Link to="/reviews" className="text-sm font-medium text-[#E50914] hover:underline">
            All Reviews
          </Link>
        </div>

        {movieReviews.length === 0 ? (
          <div className="rounded-xl border border-zinc-200 bg-white p-8 text-sm text-zinc-600 dark:border-zinc-800/80 dark:bg-[#141416] dark:text-zinc-400">
            No audience reviews submitted yet for {movie.title}.{' '}
            <Link to="/reviews" className="text-[#E50914] hover:underline">
              Be the first to share a review.
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {movieReviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800/80 dark:bg-[#141416]"
              >
                <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="font-medium text-zinc-900 dark:text-white">
                    {rev.author} · {rev.city}
                  </span>
                  <span className="font-mono tabular-nums text-[#E50914]">★ {rev.rating}/5</span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                  {rev.comment}
                </p>
                <p className="mt-3 text-xs text-zinc-500">
                  Watched at {rev.theatre} · {rev.date}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
