import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  MapPin,
  Newspaper,
  Search,
  Sparkles,
  Star,
  Ticket,
} from 'lucide-react';
import { BOOKABLE_MOVIE_STATUSES, LANGUAGES } from '../data/cinemaData';
import { calculateDistanceKm } from '../services/api';
import { useApp } from '../context/AppContext';
import { useDocumentTitle } from '../hooks/useCinemaHooks';
import MovieCard from '../components/MovieCard';

export default function HomePage() {
  useDocumentTitle('Home · South India Cinema Booking');
  const {
    selectedState,
    selectedCity,
    selectedDistrict,
    userCoords,
    setUserCoords,
    setCityModalOpen,
    setSearchQuery,
    movies,
    theatres,
    news,
  } = useApp();
  const [heroIndex, setHeroIndex] = useState(0);
  const [localSearch, setLocalSearch] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('Tamil');
  const navigate = useNavigate();

  const publicMovies = useMemo(
    () => movies.filter((m) => m.status !== 'INACTIVE' && m.published !== false),
    [movies]
  );

  const featuredMovies = publicMovies.filter((m) => m.featured);
  const activeFeatured = featuredMovies.length > 0 ? featuredMovies : publicMovies.slice(0, 3);
  const heroMovie = activeFeatured[heroIndex % activeFeatured.length] || publicMovies[0] || movies[0];

  // 2. Now Showing
  const nowShowing = publicMovies
    .filter((m) => m.status === 'NOW_SHOWING' || m.status === 'ADVANCE_BOOKING')
    .slice(0, 8);

  // 3. Trending Tamil Movies
  const trendingTamil = publicMovies
    .filter((m) => (m.language === 'Tamil' || (m.languagesAvailable || []).includes('Tamil')) && m.trending)
    .slice(0, 4);

  // 4. Upcoming Tamil Movies (+ language filter)
  const upcomingTamil = publicMovies
    .filter(
      (m) =>
        (m.status === 'UPCOMING' || m.status === 'ADVANCE_BOOKING') &&
        (m.language === 'Tamil' || (m.languagesAvailable || []).includes('Tamil'))
    )
    .slice(0, 4);

  const languageMovies = publicMovies
    .filter(
      (m) =>
        m.language === selectedLanguage ||
        (m.languagesAvailable && m.languagesAvailable.includes(selectedLanguage))
    )
    .slice(0, 4);

  // 5. Movies Releasing This Week
  const releasingThisWeek = publicMovies
    .filter((m) => m.releasingThisWeek || m.status === 'ADVANCE_BOOKING')
    .slice(0, 4);

  // 6. Popular Theatres (with photos)
  const cityTheatres = theatres.filter(
    (t) =>
      (t.city || '').toLowerCase() === selectedCity.toLowerCase() ||
      (t.district && t.district.toLowerCase() === selectedDistrict.toLowerCase())
  );
  const popularTheatres = (
    cityTheatres.length >= 2
      ? cityTheatres
      : [...cityTheatres, ...theatres.filter((t) => t.popular && t.city !== selectedCity)]
  ).slice(0, 4);

  // 7. Nearby Theatres (distance sorted via GPS or matching district/state)
  const nearbyTheatres = useMemo(() => {
    if (userCoords) {
      return [...theatres]
        .map((t) => ({
          ...t,
          distanceKm: calculateDistanceKm(userCoords.lat, userCoords.lng, t.lat, t.lng),
        }))
        .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999))
        .slice(0, 4);
    }
    const stateOrCity = theatres.filter(
      (t) =>
        (t.city || '').toLowerCase() === selectedCity.toLowerCase() ||
        (t.district || '').toLowerCase() === selectedDistrict.toLowerCase() ||
        (t.state || '').toLowerCase() === selectedState.toLowerCase()
    );
    return (stateOrCity.length > 0 ? stateOrCity : theatres).slice(0, 4);
  }, [theatres, userCoords, selectedCity, selectedDistrict, selectedState]);

  // 8. Latest Tamil Cinema News
  const latestNews = useMemo(
    () =>
      (news || [])
        .filter((n) => n.active !== false && n.published !== false)
        .slice(0, 4),
    [news]
  );

  // 9. Recently Added Theatres
  const recentlyAddedTheatres = useMemo(() => {
    return [...theatres]
      .sort((a, b) =>
        String(b.updatedAt || b.createdAt || '').localeCompare(
          String(a.updatedAt || a.createdAt || '')
        )
      )
      .slice(0, 4);
  }, [theatres]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearchQuery(localSearch);
    navigate(`/movies?q=${encodeURIComponent(localSearch.trim())}`);
  };

  const handleQuickGps = () => {
    if (!navigator.geolocation) {
      setCityModalOpen(true);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        setCityModalOpen(true);
      },
      { enableHighAccuracy: false, timeout: 6000 }
    );
  };

  const nextSlide = () => setHeroIndex((prev) => (prev + 1) % activeFeatured.length);
  const prevSlide = () =>
    setHeroIndex((prev) => (prev - 1 + activeFeatured.length) % activeFeatured.length);

  return (
    <div className="bg-zinc-50 dark:bg-[#09090B]">
      {/* 1. Featured Movies Banner */}
      {heroMovie && (
        <section className="relative overflow-hidden border-b border-zinc-200 dark:border-zinc-800/80">
          <div className="relative min-h-[480px] w-full bg-[#09090B] sm:min-h-[540px] lg:min-h-[560px]">
            <img
              src={heroMovie.bannerImage || heroMovie.posterImage}
              alt={`${heroMovie.title} featured backdrop`}
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#09090B] via-[#09090B]/85 to-[#09090B]/30" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-transparent to-[#09090B]/40" />

            <div className="relative z-10 mx-auto flex min-h-[480px] max-w-7xl flex-col justify-end px-4 pb-12 pt-16 sm:min-h-[540px] sm:px-6 lg:min-h-[560px] lg:px-8">
              <div className="max-w-2xl">
                <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-zinc-300">
                  <span className="font-semibold text-[#E50914]">
                    Featured Cinema · {selectedState}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{heroMovie.language}</span>
                  <span aria-hidden="true">·</span>
                  <span>{(heroMovie.genres || []).join(' / ')}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{heroMovie.duration}</span>
                </div>

                <h1 className="text-balance font-display text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
                  {heroMovie.title}
                </h1>

                <p className="mt-4 max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
                  {heroMovie.synopsis}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400">
                  <span>Directed by {heroMovie.director}</span>
                  <span aria-hidden="true">·</span>
                  <span>Music by {heroMovie.music}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums text-zinc-200">
                    <Star className="h-3.5 w-3.5 fill-[#E50914] text-[#E50914]" />
                    {heroMovie.rating}/10 ({heroMovie.votes})
                  </span>
                </div>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  {BOOKABLE_MOVIE_STATUSES.includes(heroMovie.status) && (
                    <Link
                      to={`/movies/${heroMovie.id}/shows`}
                      className="inline-flex items-center gap-2 whitespace-nowrap rounded-md bg-[#E50914] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B20710]"
                    >
                      <Ticket className="h-4 w-4" aria-hidden="true" />
                      <span>Book Tickets in {selectedCity}</span>
                    </Link>
                  )}
                  <Link
                    to={`/movies/${heroMovie.id}`}
                    className="inline-flex items-center gap-2 whitespace-nowrap rounded-md border border-zinc-700 bg-zinc-900/80 px-5 py-3 text-sm font-medium text-white transition-colors hover:border-zinc-500"
                  >
                    <span>Movie Details</span>
                  </Link>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
                <div className="flex flex-wrap items-center gap-2">
                  {activeFeatured.map((m, idx) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setHeroIndex(idx)}
                      className={`cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                        idx === heroIndex
                          ? 'bg-white text-zinc-950'
                          : 'bg-zinc-900/80 text-zinc-300 hover:text-white'
                      }`}
                    >
                      {m.title}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={prevSlide}
                    aria-label="Previous featured movie"
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-zinc-800 bg-zinc-900/80 text-zinc-300 hover:text-white"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={nextSlide}
                    aria-label="Next featured movie"
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-zinc-800 bg-zinc-900/80 text-zinc-300 hover:text-white"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Search & South India Location Discovery Strip */}
      <section className="border-b border-zinc-200 bg-white dark:border-zinc-800/80 dark:bg-[#0D0D10]">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <form
            onSubmit={handleSearchSubmit}
            className="flex flex-col gap-3 md:flex-row md:items-center"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Search Tamil, Telugu, Malayalam, Kannada, Hindi & English movies, actors, or theatres..."
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-3 pl-10 pr-4 text-sm text-zinc-900 placeholder-zinc-400 focus:border-[#E50914] focus:outline-none dark:border-zinc-800 dark:bg-[#09090B] dark:text-white dark:placeholder-zinc-500"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setCityModalOpen(true)}
                className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-zinc-200 bg-zinc-100 px-4 py-3 text-sm font-medium text-zinc-800 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-700 dark:hover:text-white md:flex-none"
              >
                <MapPin className="h-4 w-4 text-[#E50914]" />
                <span>{selectedCity}, {selectedState}</span>
              </button>

              <button
                type="submit"
                className="inline-flex cursor-pointer items-center justify-center whitespace-nowrap rounded-lg bg-[#E50914] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B20710]"
              >
                Search
              </button>
            </div>
          </form>

          <p className="mt-2.5 text-xs text-zinc-500">
            South India Only · 38 Tamil Nadu Districts + Kerala, Karnataka, Andhra Pradesh &amp; Telangana · Currency: INR (₹) · Timezone: Asia/Kolkata (IST)
          </p>
        </div>
      </section>

      {/* 2. Now Showing */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-[#E50914]">In Theatres · {selectedCity}</p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-zinc-900 dark:text-white sm:text-3xl">
              Now Showing
            </h2>
          </div>
          <Link
            to="/movies"
            className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
          >
            <span>Explore all {publicMovies.length} movies</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {nowShowing.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </div>
      </section>

      {/* 3. Trending Tamil Movies */}
      <section className="border-y border-zinc-200 bg-zinc-100/80 dark:border-zinc-800/80 dark:bg-[#0C0C0F]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-7 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-medium text-[#E50914]">Kollywood Box Office Buzz</p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-zinc-900 dark:text-white sm:text-3xl">
                Trending Tamil Movies
              </h2>
            </div>
            <Link
              to="/movies?lang=Tamil"
              className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
            >
              <span>All Tamil releases</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {trendingTamil.map((movie) => (
              <MovieCard key={movie.id} movie={movie} />
            ))}
          </div>
        </div>
      </section>

      {/* 4. Upcoming Tamil Movies (+ Language Selector) */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-[#E50914]">Coming Soon to Tamil Nadu Screens</p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-zinc-900 dark:text-white sm:text-3xl">
              Upcoming Tamil Movies
            </h2>
          </div>
          <Link
            to="/movies?lang=Tamil&status=UPCOMING"
            className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
          >
            <span>View upcoming slate</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {upcomingTamil.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </div>

        {/* South India Language Filter Strip */}
        <div className="mt-12 border-t border-zinc-200 pt-10 dark:border-zinc-800/80">
          <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-medium text-[#E50914]">South India Languages</p>
              <h3 className="mt-1 font-display text-xl font-bold text-zinc-900 dark:text-white">
                Browse by Language
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-[#141416]">
              {LANGUAGES.filter((l) => l !== 'All').map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setSelectedLanguage(lang)}
                  className={`cursor-pointer whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                    selectedLanguage === lang
                      ? 'bg-[#E50914] text-white'
                      : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {languageMovies.map((movie) => (
              <MovieCard key={movie.id} movie={movie} />
            ))}
          </div>
        </div>
      </section>

      {/* 5. Movies Releasing This Week */}
      {releasingThisWeek.length > 0 && (
        <section className="border-y border-zinc-200 bg-zinc-100/80 dark:border-zinc-800/80 dark:bg-[#0C0C0F]">
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="mb-7 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-medium text-[#E50914]">Friday Premiere Lineup</p>
                <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-zinc-900 dark:text-white sm:text-3xl">
                  Movies Releasing This Week
                </h2>
              </div>
              <Link
                to="/movies?week=1"
                className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
              >
                <span>See weekly releases</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {releasingThisWeek.map((movie) => (
                <MovieCard key={movie.id} movie={movie} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. Popular Theatres (with Photos) */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-[#E50914]">Top Booked Multiplexes &amp; Screens</p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-zinc-900 dark:text-white sm:text-3xl">
              Popular Theatres
            </h2>
          </div>
          <Link
            to="/theatres"
            className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
          >
            <span>Explore Theatres &amp; Map</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {popularTheatres.map((theatre) => (
            <Link
              key={theatre.id}
              to={`/theatres/${theatre.id}`}
              className="group flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm transition-colors hover:border-zinc-300 dark:border-zinc-800/80 dark:bg-[#141416] dark:shadow-none dark:hover:border-zinc-700 sm:flex-row"
            >
              <div className="aspect-video w-full shrink-0 overflow-hidden bg-zinc-900 sm:aspect-auto sm:w-44">
                <img
                  src={theatre.image || '/src/assets/images/cinema_auditorium_luxe_1796139134135.jpg'}
                  alt={theatre.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#E50914]">
                      {theatre.district || theatre.city} · {theatre.screens?.length || theatre.screensCount} Screens
                    </span>
                    <span className="font-mono text-zinc-800 dark:text-zinc-200">★ {theatre.rating}</span>
                  </div>
                  <h3 className="mt-1 font-display text-lg font-semibold text-zinc-900 group-hover:text-[#E50914] dark:text-white">
                    {theatre.name}
                  </h3>
                  <p className="mt-1 line-clamp-1 text-xs text-zinc-600 dark:text-zinc-400">
                    {theatre.area}
                  </p>
                  <p className="mt-2 line-clamp-1 text-[11px] text-zinc-500">
                    {(theatre.amenities || []).join(' · ')}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3 text-xs dark:border-zinc-800/80">
                  <span className="font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
                    From ₹{theatre.basePrice}
                  </span>
                  <span className="inline-flex items-center gap-1 font-medium text-zinc-900 group-hover:text-[#E50914] dark:text-white">
                    View Showtimes <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 7. Nearby Theatres */}
      <section className="border-y border-zinc-200 bg-zinc-100/80 dark:border-zinc-800/80 dark:bg-[#0C0C0F]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-medium text-[#E50914]">
                {userCoords ? 'Sorted by GPS Proximity' : `Near ${selectedCity}, ${selectedState}`}
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-zinc-900 dark:text-white sm:text-3xl">
                Nearby Theatres
              </h2>
            </div>

            <button
              type="button"
              onClick={handleQuickGps}
              className="inline-flex cursor-pointer items-center gap-2 self-start rounded-md border border-[#E50914]/40 bg-[#E50914]/10 px-3.5 py-2 text-xs font-semibold text-[#E50914] hover:bg-[#E50914]/15"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>{userCoords ? 'Refresh GPS Location' : 'Detect Nearby GPS'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {nearbyTheatres.map((theatre) => (
              <Link
                key={theatre.id}
                to={`/theatres/${theatre.id}`}
                className="group overflow-hidden rounded-xl border border-zinc-200 bg-white transition-colors hover:border-zinc-300 dark:border-zinc-800/80 dark:bg-[#141416] dark:hover:border-zinc-700"
              >
                <div className="aspect-video w-full overflow-hidden bg-zinc-900">
                  <img
                    src={theatre.image || '/src/assets/images/cinema_auditorium_luxe_1796139134135.jpg'}
                    alt={theatre.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-[#E50914]">{theatre.district || theatre.city}</span>
                    {theatre.distanceKm !== undefined && theatre.distanceKm !== null && (
                      <span className="font-mono text-zinc-500">{theatre.distanceKm} km</span>
                    )}
                  </div>
                  <h3 className="mt-1 truncate font-display text-sm font-semibold text-zinc-900 group-hover:text-[#E50914] dark:text-white">
                    {theatre.name}
                  </h3>
                  <p className="mt-1 truncate text-xs text-zinc-500">{theatre.area}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Latest Tamil Cinema News */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-[#E50914]">Kollywood &amp; South India Wire</p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-zinc-900 dark:text-white sm:text-3xl">
              Latest Tamil Cinema News
            </h2>
          </div>
          <Link
            to="/news"
            className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
          >
            <span>All Cinema News</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {latestNews.map((item) => (
            <Link
              key={item.id}
              to="/news"
              className="group flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white transition-colors hover:border-zinc-300 dark:border-zinc-800/80 dark:bg-[#141416] dark:hover:border-zinc-700"
            >
              {item.image && (
                <div className="aspect-video w-full overflow-hidden bg-zinc-900">
                  <img
                    src={item.image}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
              )}
              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="rounded bg-[#E50914]/15 px-1.5 py-0.5 font-semibold text-[#E50914]">
                      {item.category}
                    </span>
                    <span className="font-mono text-zinc-500">{item.publishedAt}</span>
                  </div>
                  <h3 className="mt-2 line-clamp-2 font-display text-sm font-bold text-zinc-900 group-hover:text-[#E50914] dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs text-zinc-600 dark:text-zinc-400">
                    {item.summary}
                  </p>
                </div>
                <div className="mt-3 flex items-center gap-1 text-xs font-medium text-[#E50914]">
                  <Newspaper className="h-3.5 w-3.5" />
                  <span>Read update</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 9. Recently Added Theatres */}
      <section className="border-t border-zinc-200 bg-zinc-100/80 dark:border-zinc-800/80 dark:bg-[#0C0C0F]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-7 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-medium text-[#E50914]">Newly Verified &amp; Published Venues</p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-zinc-900 dark:text-white sm:text-3xl">
                Recently Added Theatres
              </h2>
            </div>
            <Link
              to="/theatres"
              className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-zinc-600 hover:text-zinc-950 dark:text-zinc-300 dark:hover:text-white"
            >
              <span>View all theatres</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {recentlyAddedTheatres.map((theatre) => (
              <Link
                key={theatre.id}
                to={`/theatres/${theatre.id}`}
                className="group overflow-hidden rounded-xl border border-zinc-200 bg-white transition-colors hover:border-zinc-300 dark:border-zinc-800/80 dark:bg-[#141416] dark:hover:border-zinc-700"
              >
                <div className="aspect-video w-full overflow-hidden bg-zinc-900">
                  <img
                    src={theatre.image || '/src/assets/images/cinema_auditorium_luxe_1796139134135.jpg'}
                    alt={theatre.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
                <div className="p-4">
                  <div className="text-[11px] font-medium text-[#E50914]">
                    {theatre.district || theatre.city} · {theatre.state || 'Tamil Nadu'}
                  </div>
                  <h3 className="mt-1 truncate font-display text-sm font-semibold text-zinc-900 group-hover:text-[#E50914] dark:text-white">
                    {theatre.name}
                  </h3>
                  <p className="mt-1 truncate text-xs text-zinc-500">
                    {theatre.screens?.length || theatre.screensCount || 1} Screens · Tickets from ₹{theatre.basePrice}
                  </p>
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800/80 dark:bg-[#141416]">
            <div className="flex items-start gap-3">
              <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#E50914]" />
              <div>
                <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-white">
                  Theatre Operators &amp; Exhibitor Console
                </h3>
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                  Verify Tamil Nadu venues, design screen seat maps, schedule IST showtimes, and publish updates live.
                </p>
              </div>
            </div>
            <Link
              to="/admin"
              className="whitespace-nowrap rounded-md border border-zinc-200 bg-zinc-100 px-5 py-2.5 text-sm font-medium text-zinc-900 transition-colors hover:border-zinc-300 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:hover:border-zinc-500"
            >
              Open Admin Console
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
