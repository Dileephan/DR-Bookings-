import { useState } from 'react';
import { Check, Compass, Loader2, MapPin, Search, X } from 'lucide-react';
import {
  SOUTH_INDIA_HUBS,
  SOUTH_INDIA_STATES,
  TAMIL_NADU_DISTRICTS,
} from '../data/tamilNaduDistricts';
import { calculateDistanceKm } from '../services/api';
import { useApp } from '../context/AppContext';

export default function CitySelectorModal() {
  const {
    cityModalOpen,
    setCityModalOpen,
    selectedState,
    setSelectedState,
    selectedCity,
    setSelectedCity,
    selectedDistrict,
    setSelectedDistrict,
    setUserCoords,
  } = useApp();
  const [filter, setFilter] = useState('');
  const [activeStateTab, setActiveStateTab] = useState(selectedState || 'Tamil Nadu');
  const [zone, setZone] = useState('All');
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState('');

  if (!cityModalOpen) return null;

  const query = filter.trim().toLowerCase();

  const filteredDistricts = TAMIL_NADU_DISTRICTS.filter((d) => {
    const matchesZone = zone === 'All' || d.zone === zone;
    const matchesQuery =
      !query ||
      d.name.toLowerCase().includes(query) ||
      d.headquarters.toLowerCase().includes(query) ||
      d.zone.toLowerCase().includes(query);
    return matchesZone && matchesQuery;
  });

  const filteredHubs = SOUTH_INDIA_HUBS.filter((c) => {
    const matchesState = activeStateTab === 'Tamil Nadu' ? true : c.state === activeStateTab;
    const matchesQuery =
      !query ||
      c.name.toLowerCase().includes(query) ||
      c.district.toLowerCase().includes(query) ||
      c.state.toLowerCase().includes(query);
    return matchesState && matchesQuery;
  });

  const handleSelectDistrict = (district) => {
    setSelectedState('Tamil Nadu');
    setSelectedDistrict(district.name);
    setSelectedCity(district.name);
    setCityModalOpen(false);
    setFilter('');
    setLocationMessage('');
  };

  const handleSelectCity = (city) => {
    setSelectedState(city.state || activeStateTab);
    setSelectedCity(city.name);
    setSelectedDistrict(city.district || city.name);
    setCityModalOpen(false);
    setFilter('');
    setLocationMessage('');
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setLocationMessage('Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    setLocationMessage('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserCoords(coords);

        const candidates = [
          ...TAMIL_NADU_DISTRICTS.map((d) => ({ ...d, state: 'Tamil Nadu' })),
          ...SOUTH_INDIA_HUBS,
        ];

        let nearest = candidates[0];
        let minDistance = Infinity;
        for (const item of candidates) {
          const dist = calculateDistanceKm(coords.lat, coords.lng, item.lat, item.lng);
          if (dist !== null && dist < minDistance) {
            minDistance = dist;
            nearest = item;
          }
        }

        setSelectedState(nearest.state || 'Tamil Nadu');
        setSelectedCity(nearest.name);
        setSelectedDistrict(nearest.district || nearest.name);
        setLocating(false);
        setLocationMessage(
          `Detected nearby South India hub: ${nearest.name}, ${nearest.state || 'Tamil Nadu'} (~${minDistance} km away)`
        );
      },
      (err) => {
        setLocating(false);
        setLocationMessage(
          err.code === 1
            ? 'Location permission denied. Select any South India district or city below.'
            : 'Unable to detect coordinates right now. Select a location manually.'
        );
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="city-modal-title"
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-[#121215]">
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4 dark:border-zinc-800">
          <div>
            <h2
              id="city-modal-title"
              className="font-display text-lg font-semibold text-zinc-900 dark:text-white"
            >
              Select Location · South India Only
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Tamil Nadu (All 38 Districts) · Kerala · Karnataka · Andhra Pradesh · Telangana
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCityModalOpen(false)}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-zinc-200 text-zinc-500 hover:text-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:text-white"
            aria-label="Close location selector"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Search any of 38 Tamil Nadu districts or South India city..."
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-2.5 pl-10 pr-4 text-sm text-zinc-900 placeholder-zinc-400 focus:border-[#E50914] focus:outline-none dark:border-zinc-800 dark:bg-[#09090B] dark:text-white dark:placeholder-zinc-500"
              />
            </div>

            <button
              type="button"
              onClick={handleDetectLocation}
              disabled={locating}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#E50914]/40 bg-[#E50914]/10 px-4 py-2.5 text-xs font-semibold text-[#E50914] transition-colors hover:bg-[#E50914]/15 disabled:opacity-60"
            >
              {locating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Compass className="h-4 w-4" />
              )}
              <span>{locating ? 'Detecting...' : 'Detect My Location'}</span>
            </button>
          </div>

          {locationMessage && (
            <p className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
              {locationMessage}
            </p>
          )}

          {/* South India State Tabs */}
          <div className="mt-5 flex flex-wrap items-center gap-2 border-b border-zinc-200 pb-4 dark:border-zinc-800">
            {SOUTH_INDIA_STATES.map((stateName) => (
              <button
                key={stateName}
                type="button"
                onClick={() => setActiveStateTab(stateName)}
                className={`cursor-pointer rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  activeStateTab === stateName
                    ? 'bg-[#E50914] text-white'
                    : 'border border-zinc-200 bg-zinc-100 text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
                }`}
              >
                {stateName}
                {stateName === 'Tamil Nadu' ? ' (Primary · 38 Districts)' : ''}
              </button>
            ))}
          </div>

          {/* Zone filter buttons when viewing Tamil Nadu */}
          {activeStateTab === 'Tamil Nadu' && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {['All', 'North', 'West', 'Central', 'South'].map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setZone(z)}
                  className={`cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                    zone === z
                      ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-950'
                      : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700'
                  }`}
                >
                  {z === 'All' ? 'All 38 TN Districts' : `${z} Tamil Nadu`}
                </button>
              ))}
            </div>
          )}

          <div className="mt-5 space-y-6">
            {activeStateTab === 'Tamil Nadu' && (
              <div>
                <h3 className="mb-3 text-xs font-semibold tracking-wider text-zinc-500 dark:text-zinc-400">
                  Tamil Nadu Districts ({filteredDistricts.length} shown)
                </h3>
                {filteredDistricts.length === 0 ? (
                  <p className="py-4 text-sm text-zinc-500">No matching Tamil Nadu district found.</p>
                ) : (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                    {filteredDistricts.map((d) => {
                      const active = selectedDistrict === d.name || selectedCity === d.name;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => handleSelectDistrict(d)}
                          className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                            active
                              ? 'border-[#E50914] bg-[#E50914]/15 text-zinc-950 dark:text-white'
                              : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-white'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="truncate font-semibold">{d.name}</div>
                            <div className="truncate text-[10px] text-zinc-500">{d.zone} Zone</div>
                          </div>
                          {active ? (
                            <Check className="h-3.5 w-3.5 shrink-0 text-[#E50914]" />
                          ) : (
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-400 dark:text-zinc-600" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {filteredHubs.length > 0 && (
              <div>
                <h3 className="mb-3 text-xs font-semibold tracking-wider text-zinc-500 dark:text-zinc-400">
                  {activeStateTab === 'Tamil Nadu'
                    ? 'Other South India Cinema Hubs'
                    : `${activeStateTab} Cinema Hubs`}
                </h3>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {filteredHubs.map((city) => {
                    const active = selectedCity === city.name;
                    return (
                      <button
                        key={city.name}
                        type="button"
                        onClick={() => handleSelectCity(city)}
                        className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                          active
                            ? 'border-[#E50914] bg-[#E50914]/15 text-zinc-950 dark:text-white'
                            : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-white'
                        }`}
                      >
                        <div>
                          <div className="font-semibold">{city.name}</div>
                          <div className="text-[10px] text-zinc-500">
                            {city.district} · {city.state}
                          </div>
                        </div>
                        {active && <Check className="h-3.5 w-3.5 shrink-0 text-[#E50914]" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
