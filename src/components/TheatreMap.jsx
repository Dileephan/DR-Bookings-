import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiIsLoaded,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { ExternalLink, Loader2, MapPin, Navigation, Sparkles } from 'lucide-react';
import { TAMIL_NADU_DISTRICTS } from '../data/tamilNaduDistricts';

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

function TheatreMarkerItem({ theatre, isSelected, onSelect, onClose }) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  const pinColors =
    theatre.verificationStatus === 'VERIFIED'
      ? { background: '#E50914', borderColor: '#991B1B', glyphColor: '#FFFFFF' }
      : theatre.verificationStatus === 'GOOGLE_PLACES_LIVE'
      ? { background: '#059669', borderColor: '#065F46', glyphColor: '#FFFFFF' }
      : { background: '#D97706', borderColor: '#92400E', glyphColor: '#FFFFFF' };

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: Number(theatre.lat), lng: Number(theatre.lng) }}
        title={theatre.name}
        onClick={() => onSelect(theatre)}
      >
        <Pin
          background={pinColors.background}
          borderColor={pinColors.borderColor}
          glyphColor={pinColors.glyphColor}
          scale={isSelected ? 1.25 : 1}
        />
      </AdvancedMarker>

      {isSelected && marker && (
        <InfoWindow anchor={marker} maxWidth={270} onCloseClick={onClose}>
          <div className="p-1 text-zinc-900">
            <div className="text-[10px] font-semibold uppercase tracking-wide text-[#E50914]">
              {theatre.verificationStatus.replace(/_/g, ' ')}
            </div>
            <h4 className="mt-0.5 text-sm font-bold leading-snug text-zinc-950">
              {theatre.name}
            </h4>
            <p className="mt-1 text-xs text-zinc-600">
              {theatre.area}
              {theatre.pinCode && theatre.pinCode !== 'N/A' ? ` · PIN ${theatre.pinCode}` : ''}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {theatre.verificationStatus !== 'GOOGLE_PLACES_LIVE' && (
                <Link
                  to={`/theatres/${theatre.id}`}
                  className="rounded bg-[#E50914] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#B20710]"
                >
                  Theatre Shows
                </Link>
              )}
              <a
                href={theatre.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded border border-zinc-300 px-2 py-1 text-[11px] font-medium text-zinc-800 hover:bg-zinc-100"
              >
                <Navigation className="h-3 w-3" />
                Open in Maps
              </a>
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function MapViewportSync({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (map && center) {
      map.panTo(center);
      map.setZoom(zoom);
    }
  }, [map, center, zoom]);
  return null;
}

export default function TheatreMap({
  theatres,
  selectedDistrict,
  userCoords,
  onPlacesDiscovered,
}) {
  const placesLib = useMapsLibrary('places');
  const isLoaded = useApiIsLoaded();
  const [selectedTheatre, setSelectedTheatre] = useState(null);
  const [discovering, setDiscovering] = useState(false);
  const [statusNote, setStatusNote] = useState('');

  const districtMeta = TAMIL_NADU_DISTRICTS.find(
    (d) => d.name.toLowerCase() === String(selectedDistrict || '').toLowerCase()
  );

  const validTheatres = theatres.filter(
    (t) => Number.isFinite(Number(t.lat)) && Number.isFinite(Number(t.lng))
  );

  const mapCenter = userCoords
    ? userCoords
    : validTheatres.length > 0
    ? { lat: Number(validTheatres[0].lat), lng: Number(validTheatres[0].lng) }
    : districtMeta
    ? { lat: districtMeta.lat, lng: districtMeta.lng }
    : { lat: 13.0827, lng: 80.2707 };

  const handleDiscoverTheatres = useCallback(async () => {
    if (!placesLib || !placesLib.Place) {
      setStatusNote('Places library is still loading. Try again in a moment.');
      return;
    }

    setDiscovering(true);
    setStatusNote('');

    const targetDistrict =
      selectedDistrict && selectedDistrict !== 'All' ? selectedDistrict : 'Chennai';

    try {
      const request = {
        textQuery: `cinema theatre multiplex in ${targetDistrict}, Tamil Nadu, India`,
        fields: [
          'id',
          'displayName',
          'formattedAddress',
          'location',
          'googleMapsURI',
          'rating',
        ],
        maxResultCount: 15,
        locationBias: {
          center: {
            lat: districtMeta?.lat || mapCenter.lat,
            lng: districtMeta?.lng || mapCenter.lng,
          },
          radius: 30000,
        },
      };

      const { places } = await placesLib.Place.searchByText(request);
      if (!places || places.length === 0) {
        setStatusNote(`No additional Google Places theatre listings found for ${targetDistrict}.`);
        setDiscovering(false);
        return;
      }

      const mapped = places
        .filter((p) => p.location)
        .map((p) => {
          const lat = typeof p.location.lat === 'function' ? p.location.lat() : p.location.lat;
          const lng = typeof p.location.lng === 'function' ? p.location.lng() : p.location.lng;
          const address = p.formattedAddress || `${targetDistrict}, Tamil Nadu`;
          const pinMatch = address.match(/\b6\d{5}\b/);
          return {
            id: `gp-${p.id}`,
            name: p.displayName || 'Cinema Theatre',
            city: targetDistrict,
            district: targetDistrict,
            state: 'Tamil Nadu',
            area: address,
            pinCode: pinMatch ? pinMatch[0] : 'N/A',
            lat,
            lng,
            operator: 'Google Places Listing',
            screensCount: 1,
            active: true,
            verificationStatus: 'GOOGLE_PLACES_LIVE',
            googleMapsUrl:
              p.googleMapsURI ||
              `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
            amenities: ['Google Places Live'],
            rating: p.rating ? String(p.rating.toFixed(1)) : '4.4',
            popular: false,
            basePrice: 150,
            image: '/src/assets/images/cinema_auditorium_luxe_1796139134135.jpg',
            screens: [{ id: `gp-sc-${p.id}`, name: 'Main Auditorium', format: '2D / 4K', capacity: 220 }],
          };
        });

      if (onPlacesDiscovered) {
        onPlacesDiscovered(mapped);
      }
      setStatusNote(
        `Loaded ${mapped.length} live theatre locations in ${targetDistrict} via Google Places API (New) for this session.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT')) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded', { detail: { reason: msg } }));
      }
      setStatusNote(`Google Places lookup failed: ${msg}`);
    } finally {
      setDiscovering(false);
    }
  }, [placesLib, selectedDistrict, districtMeta, mapCenter.lat, mapCenter.lng, onPlacesDiscovered]);

  if (!MAPS_API_KEY) {
    return (
      <div className="rounded-xl border border-zinc-200 bg-white p-6 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-[#141416] dark:text-zinc-400">
        Google Maps API key is not configured in environment. You can still use individual theatre
        Google Maps navigation links from each theatre card.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-[#141416]">
        <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-600 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#E50914]" /> Verified DB
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-600" /> Unverified DB
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" /> Google Places Live
          </span>
        </div>

        <button
          type="button"
          onClick={handleDiscoverTheatres}
          disabled={discovering || !isLoaded}
          className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-[#E50914] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B20710] disabled:opacity-60"
        >
          {discovering ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" />
          )}
          <span>
            {discovering
              ? 'Searching Google Places...'
              : `Discover Live Theatres in ${selectedDistrict && selectedDistrict !== 'All' ? selectedDistrict : 'Chennai'}`}
          </span>
        </button>
      </div>

      {statusNote && (
        <div className="rounded-lg border border-zinc-200 bg-zinc-100 px-3.5 py-2 text-xs text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
          {statusNote}
        </div>
      )}

      <div className="relative h-[460px] w-full overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800">
        {!isLoaded && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-zinc-100 text-xs text-zinc-600 dark:bg-zinc-950 dark:text-zinc-400">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#E50914]" /> Loading Interactive Google Map...
          </div>
        )}
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={mapCenter}
          defaultZoom={11}
          gestureHandling="greedy"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          style={{ width: '100%', height: '100%' }}
        >
          <MapViewportSync center={mapCenter} zoom={validTheatres.length === 1 ? 14 : 11} />

          {userCoords && (
            <AdvancedMarker position={userCoords} title="Your Detected Location">
              <div className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-blue-600 shadow-lg">
                <MapPin className="h-3.5 w-3.5 text-white" />
              </div>
            </AdvancedMarker>
          )}

          {validTheatres.map((theatre) => (
            <TheatreMarkerItem
              key={theatre.id}
              theatre={theatre}
              isSelected={selectedTheatre?.id === theatre.id}
              onSelect={(t) => setSelectedTheatre(t)}
              onClose={() => setSelectedTheatre(null)}
            />
          ))}
        </GoogleMap>
      </div>

      <p className="flex items-center gap-1.5 text-[11px] text-zinc-500">
        <ExternalLink className="h-3 w-3 shrink-0" />
        Map pins use verified coordinates or live Google Places results; unverified entries are marked clearly in amber.
      </p>
    </div>
  );
}
