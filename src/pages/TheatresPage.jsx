import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Compass,
  ExternalLink,
  List,
  Loader2,
  Map as MapIcon,
  MapPin,
  Navigation,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { SOUTH_INDIA_STATES, TAMIL_NADU_DISTRICTS } from '../data/tamilNaduDistricts';
import { calculateDistanceKm, cinemaService } from '../services/api';
import { useApp } from '../context/AppContext';
import { useDocumentTitle } from '../hooks/useCinemaHooks';
import TheatreMap from '../components/TheatreMap';

export default function TheatresPage() {
  useDocumentTitle('Theatres · Tamil Nadu & South India');
  const {
    selectedState,
    setSelectedState,
    selectedCity,
    selectedDistrict,
    setSelectedDistrict,
    setSelectedCity,
    userCoords,
    setUserCoords,
    theatres,
    addDiscoveredTheatres,
  } = useApp();

  const [stateFilter, setStateFilter] = useState(selectedState || 'All');
  const [districtFilter, setDistrictFilter] = useState(selectedDistrict || 'All');
  const [verificationFilter, setVerificationFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('split'); // 'list' | 'map' | 'split'
  const [locating, setLocating] = useState(false);
  const [geoMsg, setGeoMsg] = useState('');

  const availableDistricts = useMemo(() => {
    if (stateFilter === 'Tamil Nadu' || stateFilter === 'All') {
      return TAMIL_NADU_DISTRICTS.map((d) => ({ name: d.name, extra: `${d.zone} Zone` }));
    }
    const seen = new Set();
    const list = [];
    for (const t of theatres) {
      if (t.state === stateFilter && t.district && !seen.has(t.district)) {
        seen.add(t.district);
        list.push({ name: t.district, extra: stateFilter });
      }
    }
    return list;
  }, [stateFilter, theatres]);

  const filteredTheatres = useMemo(() => {
    const list = cinemaService.getTheatres(
      {
        state: stateFilter,
        district: districtFilter,
        search,
        verification: verificationFilter,
      },
      theatres
    );

    if (userCoords) {
      return [...list]
        .map((t) => ({
          ...t,
          distanceKm: calculateDistanceKm(userCoords.lat, userCoords.lng, t.lat, t.lng),
        }))
        .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
    }
    return list;
  }, [stateFilter, districtFilter, search, verificationFilter, theatres, userCoords]);

  const handleDetectNearby = () => {
    if (!navigator.geolocation) {
      setGeoMsg('Geolocation is unavailable in this browser.');
      return;
    }
    setLocating(true);
    setGeoMsg('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserCoords(coords);
        setStateFilter('All');
        setDistrictFilter('All');
        setLocating(false);
        setGeoMsg('Sorted live theatres by distance from your detected GPS coordinates.');
      },
      () => {
        setLocating(false);
        setGeoMsg('Location permission declined. Filter by South India state or Tamil Nadu district below.');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const renderBadge = (status) => {
    if (status === 'VERIFIED') {
      return (
        <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
          <ShieldCheck className="h-3 w-3" /> VERIFIED
        </span>
      );
    }
    if (status === 'GOOGLE_PLACES_LIVE') {
      return (
        <span className="inline-flex items-center gap-1 rounded bg-sky-500/15 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:text-sky-300">
          GOOGLE PLACES LIVE
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
        <AlertTriangle className="h-3 w-3" /> UNVERIFIED
      </span>
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-zinc-200 pb-8 dark:border-zinc-800/80 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-[#E50914]">
            South India Cinema Directory · {selectedCity}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-white sm:text-4xl">
            Theatres Across South India
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
            Browse verified cinemas and multiplexes across all 38 Tamil Nadu districts, Kerala,
            Karnataka, Andhra Pradesh, and Telangana with live Google Maps directions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDetectNearby}
            disabled={locating}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#E50914]/40 bg-[#E50914]/10 px-4 py-2.5 text-xs font-semibold text-[#E50914] hover:bg-[#E50914]/15 disabled:opacity-60"
          >
            {locating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Compass className="h-3.5 w-3.5" />}
            <span>{locating ? 'Locating...' : 'Find Nearby'}</span>
          </button>

          <div className="flex rounded-lg border border-zinc-200 bg-white p-1 dark:border-zinc-800 dark:bg-[#141416]">
            {[
              { id: 'split', label: 'Map + List', icon: MapIcon },
              { id: 'map', label: 'Map Only', icon: MapPin },
              { id: 'list', label: 'List Only', icon: List },
            ].map((mode) => {
              const Icon = mode.icon;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setViewMode(mode.id)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    viewMode === mode.id
                      ? 'bg-[#E50914] text-white'
                      : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {geoMsg && (
        <p className="mt-4 rounded-lg border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-xs text-sky-800 dark:text-sky-200">
          {geoMsg}
        </p>
      )}

      {/* State -> District -> Search Cascading Filter Controls */}
      <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="md:col-span-3">
          <select
            value={stateFilter}
            onChange={(e) => {
              const val = e.target.value;
              setStateFilter(val);
              setDistrictFilter('All');
              if (val !== 'All') setSelectedState(val);
            }}
            aria-label="Select South India State"
            className="w-full rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#E50914] focus:outline-none dark:border-zinc-800 dark:bg-[#141416] dark:text-white"
          >
            <option value="All">All South India States</option>
            {SOUTH_INDIA_STATES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            value={districtFilter}
            onChange={(e) => {
              const val = e.target.value;
              setDistrictFilter(val);
              if (val !== 'All') {
                setSelectedDistrict(val);
                setSelectedCity(val);
              }
            }}
            aria-label="Select District"
            className="w-full rounded-lg border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#E50914] focus:outline-none dark:border-zinc-800 dark:bg-[#141416] dark:text-white"
          >
            <option value="All">All Districts</option>
            {availableDistricts.map((d) => (
              <option key={d.name} value={d.name}>
                {d.name} ({d.extra})
              </option>
            ))}
          </select>
        </div>

        <div className="relative md:col-span-4">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search theatre name, locality, or PIN..."
            className="w-full rounded-lg border border-zinc-200 bg-white py-2.5 pl-10 pr-4 text-sm text-zinc-900 placeholder-zinc-400 focus:border-[#E50914] focus:outline-none dark:border-zinc-800 dark:bg-[#141416] dark:text-white dark:placeholder-zinc-500"
          />
        </div>

        <div className="md:col-span-2">
          <select
            value={verificationFilter}
            onChange={(e) => setVerificationFilter(e.target.value)}
            aria-label="Filter by verification status"
            className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2.5 text-sm text-zinc-900 focus:border-[#E50914] focus:outline-none dark:border-zinc-800 dark:bg-[#141416] dark:text-white"
          >
            <option value="ALL">All Live</option>
            <option value="VERIFIED">Verified Only</option>
            <option value="GOOGLE_PLACES_LIVE">Places Live</option>
          </select>
        </div>
      </div>

      {/* Interactive Google Map View */}
      {(viewMode === 'map' || viewMode === 'split') && (
        <div className="mt-6">
          <TheatreMap
            theatres={filteredTheatres}
            selectedDistrict={districtFilter === 'All' ? selectedDistrict : districtFilter}
            userCoords={userCoords}
            onPlacesDiscovered={(places) => addDiscoveredTheatres(places)}
          />
        </div>
      )}

      {/* Results Count */}
      <div className="mt-6 flex items-center justify-between font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
        <span>
          Showing {filteredTheatres.length} {filteredTheatres.length === 1 ? 'theatre' : 'theatres'}
        </span>
        {(stateFilter !== 'All' || districtFilter !== 'All' || verificationFilter !== 'ALL' || search) && (
          <button
            type="button"
            onClick={() => {
              setStateFilter('All');
              setDistrictFilter('All');
              setVerificationFilter('ALL');
              setSearch('');
            }}
            className="cursor-pointer font-sans font-medium text-[#E50914] hover:underline"
          >
            Clear all filters
          </button>
        )}
      </div>

      {/* Theatre Grid List with Theatre Photos */}
      {(viewMode === 'list' || viewMode === 'split') && (
        <>
          {filteredTheatres.length === 0 ? (
            <div className="mt-6 rounded-xl border border-zinc-200 bg-white p-10 text-center dark:border-zinc-800 dark:bg-[#141416]">
              <p className="font-display text-lg font-semibold text-zinc-900 dark:text-white">
                No published theatres match this filter yet
              </p>
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                Try switching to All Districts, or use &ldquo;Discover Live Theatres&rdquo; in the map panel above.
              </p>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredTheatres.map((theatre) => (
                <div
                  key={theatre.id}
                  className="group flex flex-col justify-between overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm transition-colors hover:border-zinc-300 dark:border-zinc-800/80 dark:bg-[#141416] dark:shadow-none dark:hover:border-zinc-700"
                >
                  <div>
                    <div className="relative aspect-video w-full overflow-hidden bg-zinc-900">
                      <img
                        src={
                          theatre.image ||
                          '/src/assets/images/cinema_auditorium_luxe_1796139134135.jpg'
                        }
                        alt={theatre.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute right-3 top-3">
                        {renderBadge(theatre.verificationStatus)}
                      </div>
                    </div>

                    <div className="p-5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 font-medium text-[#E50914]">
                          <MapPin className="h-3.5 w-3.5" />
                          {theatre.district || theatre.city}, {theatre.state || 'Tamil Nadu'}
                        </span>
                        <span className="font-mono text-zinc-700 dark:text-zinc-300">
                          ★ {theatre.rating}
                        </span>
                      </div>

                      <h2 className="mt-2 font-display text-lg font-semibold text-zinc-900 dark:text-white">
                        {theatre.name}
                      </h2>
                      <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                        {theatre.area}
                        {theatre.pinCode && theatre.pinCode !== 'N/A' ? ` · PIN ${theatre.pinCode}` : ''}
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-500">
                        <span>{theatre.screens?.length || theatre.screensCount || 1} Screens</span>
                        <span>·</span>
                        <span>From ₹{theatre.basePrice || 160}</span>
                        {theatre.distanceKm !== undefined && theatre.distanceKm !== null && (
                          <>
                            <span>·</span>
                            <span className="font-mono font-semibold text-zinc-700 dark:text-zinc-300">
                              {theatre.distanceKm} km away
                            </span>
                          </>
                        )}
                      </div>

                      <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                        {(theatre.amenities || []).join(' · ')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-zinc-100 px-5 py-3.5 text-xs dark:border-zinc-800/80">
                    <a
                      href={theatre.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-zinc-700 hover:text-[#E50914] dark:text-zinc-300"
                    >
                      <Navigation className="h-3.5 w-3.5" />
                      <span>Directions</span>
                      <ExternalLink className="h-3 w-3 opacity-60" />
                    </a>

                    {theatre.verificationStatus !== 'GOOGLE_PLACES_LIVE' ? (
                      <Link
                        to={`/theatres/${theatre.id}`}
                        className="inline-flex items-center gap-1 rounded-md bg-[#E50914] px-3 py-1.5 font-semibold text-white hover:bg-[#B20710]"
                      >
                        Showtimes <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    ) : (
                      <Link
                        to="/movies"
                        className="inline-flex items-center gap-1 rounded-md border border-zinc-200 px-3 py-1.5 font-medium text-zinc-800 hover:border-zinc-400 dark:border-zinc-700 dark:text-zinc-200"
                      >
                        Browse Movies
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
