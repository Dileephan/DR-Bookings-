import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RotateCcw, Search } from 'lucide-react';
import { GENRES, LANGUAGES } from '../data/cinemaData';
import { cinemaService } from '../services/api';
import { useApp } from '../context/AppContext';
import { useDebounce, useDocumentTitle } from '../hooks/useCinemaHooks';
import MovieCard from '../components/MovieCard';

export default function MoviesPage() {
  useDocumentTitle('Movies');
  const [searchParams, setSearchParams] = useSearchParams();
  const { selectedCity, searchQuery, setSearchQuery, movies } = useApp();

  const [query, setQuery] = useState(searchParams.get('q') || searchQuery || '');
  const [language, setLanguage] = useState(searchParams.get('lang') || 'All');
  const [genre, setGenre] = useState('All');
  const [status, setStatus] = useState(searchParams.get('status') || 'ALL');
  const [releasingThisWeek, setReleasingThisWeek] = useState(
    searchParams.get('week') === '1'
  );

  const debouncedQuery = useDebounce(query, 180);

  useEffect(() => {
    setSearchQuery(debouncedQuery);
  }, [debouncedQuery, setSearchQuery]);

  const filteredMovies = cinemaService.getMovies(
    {
      language,
      genre,
      search: debouncedQuery,
      status,
      releasingThisWeek,
    },
    movies
  );

  const resetFilters = () => {
    setQuery('');
    setLanguage('All');
    setGenre('All');
    setStatus('ALL');
    setReleasingThisWeek(false);
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 border-b border-zinc-200 pb-8 dark:border-zinc-800/80 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-[#E50914]">
            South India Cinema Slate · {selectedCity}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-white sm:text-4xl">
            Explore Movies
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Browse {movies.filter((m) => m.status !== 'INACTIVE' && m.published !== false).length}{' '}
            current, advance booking, and upcoming South India releases.
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by title, cast, director..."
            className="w-full rounded-lg border border-zinc-200 bg-white py-2.5 pl-10 pr-4 text-sm text-zinc-900 placeholder-zinc-400 focus:border-[#E50914] focus:outline-none dark:border-zinc-800 dark:bg-[#141416] dark:text-white dark:placeholder-zinc-500"
          />
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="mt-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {LANGUAGES.map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang)}
                className={`cursor-pointer whitespace-nowrap rounded-md px-3.5 py-2 text-xs font-medium transition-colors ${
                  language === lang
                    ? 'bg-[#E50914] text-white'
                    : 'border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#141416] dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-white'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-[#141416]">
            {[
              { id: 'ALL', label: 'All' },
              { id: 'NOW_SHOWING', label: 'Now Showing' },
              { id: 'ADVANCE_BOOKING', label: 'Advance Booking' },
              { id: 'UPCOMING', label: 'Upcoming' },
              { id: 'RELEASED', label: 'Released' },
              { id: 'POSTPONED', label: 'Postponed' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setStatus(item.id)}
                className={`cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  status === item.id
                    ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setReleasingThisWeek((w) => !w)}
              className={`cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                releasingThisWeek
                  ? 'bg-[#E50914] text-white'
                  : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              This Week
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-zinc-500">Genre:</span>
          {GENRES.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGenre(g)}
              className={`cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                genre === g
                  ? 'bg-zinc-900 text-white dark:bg-zinc-200 dark:text-zinc-950'
                  : 'border border-zinc-200 bg-white text-zinc-600 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {/* Results Count */}
      <div className="mt-6 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
        <span className="font-mono tabular-nums">
          Showing {filteredMovies.length} {filteredMovies.length === 1 ? 'movie' : 'movies'}
        </span>
        {(language !== 'All' || genre !== 'All' || status !== 'ALL' || releasingThisWeek || query) && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex cursor-pointer items-center gap-1.5 text-zinc-700 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset filters</span>
          </button>
        )}
      </div>

      {filteredMovies.length === 0 ? (
        <div className="mt-10 rounded-xl border border-zinc-200 bg-white p-12 text-center dark:border-zinc-800 dark:bg-[#141416]">
          <p className="font-display text-lg font-semibold text-zinc-900 dark:text-white">
            No movies match your filters
          </p>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Try clearing your search query or selecting another language or genre.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 cursor-pointer rounded-md bg-[#E50914] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B20710]"
          >
            Show All Movies
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {filteredMovies.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </div>
      )}
    </div>
  );
}
