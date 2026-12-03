import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarClock, MapPin, Navigation } from 'lucide-react';
import { BOOKABLE_MOVIE_STATUSES, MOVIE_STATUSES } from '../data/cinemaData';
import { cinemaService, formatINR } from '../services/api';
import { useApp } from '../context/AppContext';
import { useDocumentTitle } from '../hooks/useCinemaHooks';
import MoviePoster from '../components/MoviePoster';

export default function ShowSelectionPage() {
  const { id } = useParams();
  const {
    selectedCity,
    selectedDistrict,
    setCityModalOpen,
    istDates,
    movies,
    theatres,
    showtimes,
    theatreShows,
  } = useApp();

  const [selectedDate, setSelectedDate] = useState(istDates[0]?.id || '');
  const [locationScope, setLocationScope] = useState('LOCAL'); // 'LOCAL' | 'ALL'

  const movie = cinemaService.getMovieById(id, movies) || movies[0];
  useDocumentTitle(`Showtimes · ${movie?.title || 'Movie'}`);

  if (!movie) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">Movie not found.</p>
        <Link
          to="/movies"
          className="mt-4 inline-block rounded-md bg-[#E50914] px-4 py-2 text-xs font-semibold text-white"
        >
          Browse Movies
        </Link>
      </div>
    );
  }

  const isBookable = BOOKABLE_MOVIE_STATUSES.includes(movie.status);
  const statusLabel =
    MOVIE_STATUSES.find((s) => s.value === movie.status)?.label || movie.status || 'Now Showing';

  const activeLocationQuery = locationScope === 'ALL' ? 'All' : selectedDistrict || selectedCity;

  const theatreGroups = cinemaService.getShowsForMovie(
    movie.id,
    activeLocationQuery,
    selectedDate,
    movies,
    theatres,
    showtimes,
    theatreShows
  );

  // Also check if there are shows across all South India so user sees an easy switch CTA when local district has 0 shows
  const allSouthIndiaGroups =
    locationScope === 'LOCAL' && theatreGroups.length === 0
      ? cinemaService.getShowsForMovie(
          movie.id,
          'All',
          selectedDate,
          movies,
          theatres,
          showtimes,
          theatreShows
        )
      : theatreGroups;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to={`/movies/${movie.id}`}
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to {movie.title}</span>
      </Link>

      {/* Step Progress Indicator */}
      <div className="mb-6 flex flex-wrap items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-xs text-zinc-500 dark:border-zinc-800 dark:bg-[#141416] dark:text-zinc-400">
        <span className="font-semibold text-emerald-600 dark:text-emerald-400">1. Movie</span>
        <span>→</span>
        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
          2. {locationScope === 'ALL' ? 'All South India' : selectedCity}
        </span>
        <span>→</span>
        <span className="font-semibold text-[#E50914]">3–5. Theatre, Date &amp; IST Showtime</span>
        <span>→</span>
        <span>6. 2D/3D Seats &amp; Lock</span>
        <span>→</span>
        <span>7. Summary &amp; Demo Pay</span>
      </div>

      <div className="flex flex-col gap-5 border-b border-zinc-200 pb-6 dark:border-zinc-800/80 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <div className="aspect-[2/3] w-16 shrink-0 overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
            <MoviePoster movie={movie} className="h-full w-full rounded-lg" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#E50914]">
              {movie.language} · {movie.certificate} · {movie.duration} · {statusLabel}
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-zinc-900 dark:text-white sm:text-3xl">
              {movie.title}
            </h1>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
              Live schedules in IST (Asia/Kolkata). Expired showtimes are automatically hidden.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-zinc-200 bg-zinc-50 p-1 text-xs dark:border-zinc-800 dark:bg-[#141416]">
            <button
              type="button"
              onClick={() => setLocationScope('LOCAL')}
              className={`cursor-pointer rounded-md px-3 py-1.5 font-medium transition-colors ${
                locationScope === 'LOCAL'
                  ? 'bg-[#E50914] text-white'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              {selectedDistrict || selectedCity}
            </button>
            <button
              type="button"
              onClick={() => setLocationScope('ALL')}
              className={`cursor-pointer rounded-md px-3 py-1.5 font-medium transition-colors ${
                locationScope === 'ALL'
                  ? 'bg-[#E50914] text-white'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              All South India
            </button>
          </div>

          <button
            type="button"
            onClick={() => setCityModalOpen(true)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-xs font-medium text-zinc-800 hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#141416] dark:text-zinc-200 dark:hover:border-zinc-700"
          >
            <MapPin className="h-3.5 w-3.5 text-[#E50914]" />
            <span>Change Location</span>
          </button>
        </div>
      </div>

      {/* Dynamic IST Date Picker */}
      <div className="mt-6 flex flex-wrap items-center gap-2">
        {istDates.map((d) => {
          const active = selectedDate === d.id;
          return (
            <button
              key={d.id}
              type="button"
              onClick={() => setSelectedDate(d.id)}
              className={`cursor-pointer rounded-lg border px-4 py-2.5 text-left transition-colors ${
                active
                  ? 'border-[#E50914] bg-[#E50914] text-white'
                  : 'border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#141416] dark:text-zinc-300 dark:hover:border-zinc-700'
              }`}
            >
              <div className="text-[11px] opacity-85">{d.label}</div>
              <div className="font-mono text-xs font-semibold tabular-nums">
                {d.day}, {d.date}
              </div>
            </button>
          );
        })}
      </div>

      {/* Non-bookable movie status banner */}
      {!isBookable && (
        <div className="mt-6 rounded-xl border border-amber-500/40 bg-amber-500/10 p-5 text-sm text-amber-800 dark:text-amber-200">
          <div className="font-semibold">Bookings Not Open Yet ({statusLabel})</div>
          <p className="mt-1 text-xs opacity-90">
            This title is currently marked as {statusLabel}. Ticket sales open automatically once
            shows are scheduled under Now Showing or Advance Booking.
          </p>
        </div>
      )}

      {/* Theatres & Real Scheduled Showtimes */}
      <div className="mt-8 space-y-5">
        {isBookable && theatreGroups.length === 0 ? (
          <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center dark:border-zinc-800/80 dark:bg-[#141416]">
            <CalendarClock className="mx-auto h-8 w-8 text-zinc-400" />
            <h2 className="mt-3 font-display text-lg font-semibold text-zinc-900 dark:text-white">
              No active IST showtimes remaining in{' '}
              {locationScope === 'ALL' ? 'South India' : selectedDistrict || selectedCity} on{' '}
              {istDates.find((d) => d.id === selectedDate)?.date || selectedDate}
            </h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Try picking Tomorrow in the date strip above or check nearby South India districts.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              {locationScope === 'LOCAL' && allSouthIndiaGroups.length > 0 && (
                <button
                  type="button"
                  onClick={() => setLocationScope('ALL')}
                  className="cursor-pointer rounded-md bg-[#E50914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B20710]"
                >
                  Show {allSouthIndiaGroups.length} Theatre(s) Across South India
                </button>
              )}
              {istDates[1] && selectedDate !== istDates[1].id && (
                <button
                  type="button"
                  onClick={() => setSelectedDate(istDates[1].id)}
                  className="cursor-pointer rounded-md border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-800 hover:border-[#E50914] dark:border-zinc-700 dark:text-zinc-200"
                >
                  Switch to Tomorrow ({istDates[1].date})
                </button>
              )}
            </div>
          </div>
        ) : (
          isBookable &&
          theatreGroups.map(({ theatre, shows }) => (
            <div
              key={theatre.id}
              className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800/80 dark:bg-[#141416]"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  {theatre.image && (
                    <img
                      src={theatre.image}
                      alt={theatre.name}
                      className="hidden h-14 w-20 shrink-0 rounded-lg border border-zinc-200 object-cover dark:border-zinc-800 sm:block"
                    />
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/theatres/${theatre.id}`}
                        className="font-display text-lg font-semibold text-zinc-900 hover:text-[#E50914] dark:text-white"
                      >
                        {theatre.name}
                      </Link>
                      {theatre.googleMapsUrl && (
                        <a
                          href={theatre.googleMapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-zinc-500 hover:text-[#E50914]"
                          title="Open theatre in Google Maps"
                        >
                          <Navigation className="h-3 w-3" />
                          <span>Map</span>
                        </a>
                      )}
                    </div>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                      {theatre.area}, {theatre.city}, {theatre.district} ({theatre.pinCode}) ·{' '}
                      {(theatre.amenities || []).slice(0, 3).join(' · ')}
                    </p>
                  </div>
                </div>
                <div className="font-mono text-xs tabular-nums text-zinc-600 dark:text-zinc-300">
                  From {formatINR(Math.min(...shows.map((s) => s.ticketPrice || theatre.basePrice || 160)))}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                {shows.map((show) => (
                  <Link
                    key={show.showId}
                    to={`/shows/${show.showId}/seats`}
                    className="group min-w-[164px] rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-2.5 transition-colors hover:border-[#E50914] dark:border-zinc-700 dark:bg-[#09090B]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-semibold tabular-nums text-zinc-900 group-hover:text-[#E50914] dark:text-white">
                        {show.time} IST
                      </span>
                      <span
                        className={`text-[10px] font-medium ${
                          show.filling === 'Fast Filling'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {show.filling}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                      <span className="truncate">{show.screenName}</span>
                      <span className="font-mono font-semibold text-zinc-700 dark:text-zinc-300">
                        {formatINR(show.ticketPrice)}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[10px] text-zinc-400 dark:text-zinc-500">
                      {show.format}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
