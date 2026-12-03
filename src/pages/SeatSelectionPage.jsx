import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Clock,
  Compass,
  Eye,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { cinemaService, formatINR } from '../services/api';
import { useApp } from '../context/AppContext';
import { useDocumentTitle } from '../hooks/useCinemaHooks';
import MoviePoster from '../components/MoviePoster';
import CinemaSeat3DView from '../components/CinemaSeat3DView';

export default function SeatSelectionPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    user,
    bookingDraft,
    setBookingDraft,
    movies,
    theatres,
    showtimes,
    theatreShows,
    sessionId,
  } = useApp();

  const showInfo = useMemo(
    () => cinemaService.parseShowId(id, movies, theatres, showtimes, theatreShows),
    [id, movies, theatres, showtimes, theatreShows]
  );

  useDocumentTitle(`Select Seats · ${showInfo?.movie?.title || 'DR Bookings'}`);

  const seatRows = useMemo(() => showInfo?.seatingLayout || [], [showInfo]);

  const [selectedSeats, setSelectedSeats] = useState([]);
  const [serverBookedSeats, setServerBookedSeats] = useState([]);
  const [serverDisabledSeats, setServerDisabledSeats] = useState([]);
  const [serverLockedByOthers, setServerLockedByOthers] = useState([]);
  const [locking, setLocking] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [show3DView, setShow3DView] = useState(false);

  const rowLookup = useMemo(() => {
    const map = {};
    for (const r of seatRows) {
      map[r.rowLabel || r.row] = r;
    }
    return map;
  }, [seatRows]);

  const getSeatPrice = useCallback(
    (rowOrCategory) => {
      if (rowOrCategory && typeof rowOrCategory === 'object' && Number.isFinite(Number(rowOrCategory.price))) {
        return Number(rowOrCategory.price);
      }
      const key = String(rowOrCategory || 'Regular');
      const matchedRow = seatRows.find((r) => r.category === key || r.rowLabel === key || r.row === key);
      if (matchedRow && Number.isFinite(Number(matchedRow.price))) {
        return Number(matchedRow.price);
      }
      if (key === 'Recliner') return showInfo?.pricing?.recliner || 380;
      if (key === 'Premium') return showInfo?.pricing?.premium || 250;
      if (key === 'Executive') return showInfo?.pricing?.executive || 200;
      return showInfo?.pricing?.regular || 160;
    },
    [seatRows, showInfo]
  );

  // Build ordered unique category groups matching the screen's exact row order
  const categoryGroups = useMemo(() => {
    const groups = [];
    const seen = new Map();
    for (const rowObj of seatRows) {
      const cat = rowObj.category || 'Regular';
      if (!seen.has(cat)) {
        const entry = { category: cat, price: Number(rowObj.price || getSeatPrice(cat)), rows: [] };
        seen.set(cat, entry);
        groups.push(entry);
      }
      seen.get(cat).rows.push(rowObj);
    }
    return groups;
  }, [seatRows, getSeatPrice]);

  // Restore seats if customer previously selected seats for this show before logging in
  useEffect(() => {
    if (
      showInfo &&
      bookingDraft &&
      bookingDraft.showId === showInfo.showId &&
      Array.isArray(bookingDraft.seats) &&
      bookingDraft.seats.length > 0
    ) {
      setSelectedSeats(
        bookingDraft.seats.map((seatCode) => {
          const rowLetter = String(seatCode).replace(/\d+$/, '');
          const matchedRow = rowLookup[rowLetter];
          const cat = matchedRow?.category || 'Regular';
          const price = Number(matchedRow?.price || getSeatPrice(cat));
          return { id: seatCode, category: cat, price };
        })
      );
    }
  }, [bookingDraft, showInfo, rowLookup, getSeatPrice]);

  const syncLiveSeats = useCallback(async () => {
    if (!showInfo?.showId) return;
    try {
      const data = await cinemaService.fetchShowSeats(showInfo.showId);
      setServerBookedSeats(Array.isArray(data.bookedSeats) ? data.bookedSeats : []);
      setServerDisabledSeats(Array.isArray(data.disabledSeats) ? data.disabledSeats : []);
      const otherLocks = (data.lockedSeats || [])
        .filter((l) => l.sessionId !== sessionId)
        .map((l) => l.seatCode);
      setServerLockedByOthers(otherLocks);
    } catch {
      // ignore background polling error
    }
  }, [showInfo?.showId, sessionId]);

  useEffect(() => {
    syncLiveSeats();
    const timer = setInterval(syncLiveSeats, 5000);
    return () => clearInterval(timer);
  }, [syncLiveSeats]);

  // Booked = Red; Unavailable = Grey (admin-blocked disabledSeats + temporarily locked by other sessions)
  const bookedSet = useMemo(() => new Set(serverBookedSeats), [serverBookedSeats]);

  const screenDisabledSet = useMemo(() => {
    const set = new Set(serverDisabledSeats);
    for (const r of seatRows) {
      for (const code of r.disabledSeats || []) {
        set.add(code);
      }
    }
    return set;
  }, [seatRows, serverDisabledSeats]);

  const unavailableSet = useMemo(
    () => new Set([...screenDisabledSet, ...serverLockedByOthers]),
    [screenDisabledSet, serverLockedByOthers]
  );

  // Drop any selected seat if it becomes booked or unavailable on refresh
  useEffect(() => {
    setSelectedSeats((prev) =>
      prev.filter((s) => !bookedSet.has(s.id) && !unavailableSet.has(s.id))
    );
  }, [bookedSet, unavailableSet]);

  const toggleSeat = (seatId, category, explicitPrice) => {
    if (bookedSet.has(seatId) || unavailableSet.has(seatId)) return;
    setErrorMsg('');
    setSelectedSeats((prev) => {
      const exists = prev.find((s) => s.id === seatId);
      if (exists) return prev.filter((s) => s.id !== seatId);
      if (prev.length >= 8) {
        setErrorMsg('You can select up to 8 seats in a single booking.');
        return prev;
      }
      const price = Number.isFinite(Number(explicitPrice))
        ? Number(explicitPrice)
        : getSeatPrice(category);
      return [...prev, { id: seatId, category, price }];
    });
  };

  if (!showInfo) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">Showtime not found.</p>
        <Link
          to="/movies"
          className="mt-4 inline-block rounded-md bg-[#E50914] px-4 py-2 text-xs font-semibold text-white"
        >
          Browse Movies
        </Link>
      </div>
    );
  }

  const ticketTotal = selectedSeats.reduce((sum, s) => sum + s.price, 0);

  const handleContinue = async () => {
    if (selectedSeats.length === 0 || locking) return;
    setLocking(true);
    setErrorMsg('');

    try {
      const seatCodes = selectedSeats.map((s) => s.id);
      const lockResp = await cinemaService.lockSeats(
        showInfo.showId,
        sessionId,
        seatCodes,
        showInfo.screenId
      );

      setBookingDraft({
        showId: showInfo.showId,
        movieId: showInfo.movie.id,
        movieTitle: showInfo.movie.title,
        posterImage: showInfo.movie.posterImage || '',
        language: showInfo.movie.language,
        certificate: showInfo.movie.certificate,
        theatreId: showInfo.theatre.id,
        theatreName: showInfo.theatre.name,
        city: showInfo.theatre.city,
        screenId: showInfo.screenId,
        screenName: showInfo.screenName,
        format: showInfo.slot.format,
        showDate: `${showInfo.date.date} ${showInfo.date.year || '2026'}`,
        showTime: `${showInfo.slot.time} IST`,
        seats: seatCodes,
        seatCategory: [...new Set(selectedSeats.map((s) => s.category))].join(', '),
        ticketTotal,
        lockExpiresAt: lockResp.expiresAt,
      });

      if (!user) {
        navigate('/login', {
          state: { from: '/checkout', bookingPending: true },
        });
        return;
      }

      navigate('/checkout');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Selected seats could not be locked. Refreshing live layout.'
      );
      await syncLiveSeats();
      if (Array.isArray(err?.conflicts) && err.conflicts.length > 0) {
        setSelectedSeats((prev) => prev.filter((s) => !err.conflicts.includes(s.id)));
      }
    } finally {
      setLocking(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Booking Progress */}
      <div className="mb-6 flex flex-wrap items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-xs text-zinc-500 dark:border-zinc-800 dark:bg-[#141416] dark:text-zinc-400">
        <span className="font-semibold text-emerald-600 dark:text-emerald-400">1–5. Show Selected</span>
        <span>→</span>
        <span className="font-semibold text-[#E50914]">6–7. Interactive 2D &amp; 3D Seats</span>
        <span>→</span>
        <span>8–10. Sign In, Checkout &amp; Demo Pay</span>
      </div>

      <div className="flex flex-col gap-4 border-b border-zinc-200 pb-6 dark:border-zinc-800/80 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-4">
          <div className="hidden aspect-[2/3] w-14 shrink-0 overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800 sm:block">
            <MoviePoster movie={showInfo.movie} className="h-full w-full rounded-lg" />
          </div>
          <div>
            <Link
              to={`/movies/${showInfo.movie.id}/shows`}
              className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Change Showtime</span>
            </Link>
            <h1 className="font-display text-2xl font-bold text-zinc-900 dark:text-white sm:text-3xl">
              {showInfo.movie.title}
            </h1>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
              {showInfo.theatre.name} · {showInfo.screenName} · {showInfo.date.date} ·{' '}
              {showInfo.slot.time} IST · {showInfo.slot.format}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShow3DView(true)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#E50914] px-4 py-2.5 text-xs font-bold tracking-wide text-white shadow-sm transition-colors hover:bg-[#B20710]"
          >
            <Eye className="h-4 w-4" />
            <span>VIEW FROM YOUR SEAT (3D)</span>
          </button>

          <button
            type="button"
            onClick={syncLiveSeats}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#141416] dark:text-zinc-300"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#E50914]" />
            <span>Refresh Availability</span>
          </button>

          <div className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-xs text-zinc-600 dark:border-zinc-800 dark:bg-[#141416] dark:text-zinc-300">
            <div className="flex items-center gap-2 font-medium text-zinc-900 dark:text-white">
              <Compass className="h-4 w-4 text-[#E50914]" />
              <span>Atomic 5-Min Lock</span>
            </div>
            <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              Synchronized 2D &amp; 3D
            </p>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mt-6 flex items-center gap-2.5 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs font-medium text-red-700 dark:text-red-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Unified 2D & 3D Color Legend */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-6 text-xs text-zinc-700 dark:text-zinc-300">
        <span className="inline-flex items-center gap-2 font-medium">
          <span className="h-4 w-4 rounded border border-emerald-500/70 bg-emerald-500/20" />
          Available (Green)
        </span>
        <span className="inline-flex items-center gap-2 font-medium">
          <span className="h-4 w-4 rounded border border-blue-500 bg-blue-600" />
          Selected (Blue)
        </span>
        <span className="inline-flex items-center gap-2 font-medium">
          <span className="h-4 w-4 rounded border border-red-500 bg-red-600/85" />
          Booked (Red)
        </span>
        <span className="inline-flex items-center gap-2 font-medium">
          <span className="h-4 w-4 rounded border border-zinc-400 bg-zinc-400 dark:border-zinc-700 dark:bg-zinc-700" />
          Unavailable (Grey)
        </span>
      </div>

      {/* Exact Screen Custom Seating Layout */}
      <div className="mt-8 overflow-x-auto pb-4">
        <div className="mx-auto min-w-[640px] max-w-4xl space-y-6">
          {categoryGroups.map((group) => (
            <div key={group.category} className="space-y-2.5">
              <div className="flex items-center justify-between border-b border-zinc-200 pb-1.5 text-xs dark:border-zinc-800/80">
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                  {group.category}
                </span>
                <span className="font-mono font-semibold tabular-nums text-zinc-600 dark:text-zinc-400">
                  {formatINR(group.price)}
                </span>
              </div>

              {group.rows.map((rowObj) => {
                const rowLabel = rowObj.rowLabel || rowObj.row;
                const count = rowObj.seatCount || rowObj.count || 12;
                const aisleAfter = Number.isFinite(Number(rowObj.aisleAfter))
                  ? Number(rowObj.aisleAfter)
                  : Math.floor(count / 2);

                return (
                  <div key={rowLabel} className="flex items-center justify-center gap-3">
                    <span className="w-6 font-mono text-xs font-semibold text-zinc-500">
                      {rowLabel}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {Array.from({ length: count }, (_, idx) => {
                        const num = idx + 1;
                        const seatId = `${rowLabel}${num}`;
                        const isBooked = bookedSet.has(seatId);
                        const isUnavailable = unavailableSet.has(seatId);
                        const isSelected = selectedSeats.some((s) => s.id === seatId);
                        const aisleGap = aisleAfter > 0 && num === aisleAfter && num < count ? 'mr-5' : '';

                        return (
                          <button
                            key={seatId}
                            type="button"
                            disabled={isBooked || isUnavailable}
                            onClick={() => toggleSeat(seatId, rowObj.category, rowObj.price)}
                            title={`${seatId} · ${rowObj.category} · ${formatINR(rowObj.price)} · ${
                              isBooked
                                ? 'Booked'
                                : isUnavailable
                                ? 'Unavailable'
                                : isSelected
                                ? 'Selected'
                                : 'Available'
                            }`}
                            className={`h-8 w-8 rounded font-mono text-[11px] tabular-nums transition-colors ${aisleGap} ${
                              isBooked
                                ? 'cursor-not-allowed border border-red-500 bg-red-600/85 text-white'
                                : isUnavailable
                                ? 'cursor-not-allowed border border-zinc-400 bg-zinc-400 text-zinc-700 dark:border-zinc-700 dark:bg-zinc-700 dark:text-zinc-400'
                                : isSelected
                                ? 'cursor-pointer border border-blue-500 bg-blue-600 font-semibold text-white'
                                : 'cursor-pointer border border-emerald-500/70 bg-emerald-500/15 text-emerald-800 hover:border-emerald-600 hover:bg-emerald-500/25 dark:border-emerald-500/60 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/30'
                            }`}
                          >
                            {num}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}

          {/* Screen Direction */}
          <div className="pt-8 text-center">
            <div className="mx-auto h-2 w-3/4 rounded-full bg-gradient-to-r from-transparent via-zinc-400 to-transparent opacity-80" />
            <p className="mt-2 text-[11px] font-medium tracking-widest text-zinc-500">
              ALL EYES THIS WAY · {showInfo.screenName.toUpperCase()} SCREEN
            </p>
          </div>
        </div>
      </div>

      {/* Summary Action Bar */}
      <div className="mt-6 flex flex-col gap-4 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-[#141416] dark:shadow-none sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
            <Clock className="h-3.5 w-3.5 text-[#E50914]" />
            <span>
              {selectedSeats.length > 0
                ? `Selected (${selectedSeats.length}/8): ${selectedSeats.map((s) => s.id).join(', ')}`
                : 'Select up to 8 green seats above or preview inside the 3D auditorium'}
            </span>
          </div>
          <div className="mt-1 font-display text-xl font-bold tabular-nums text-zinc-900 dark:text-white">
            Ticket Total: {formatINR(ticketTotal)}
          </div>
          {!user && selectedSeats.length > 0 && (
            <p className="mt-1 flex items-center gap-1.5 text-[11px] text-amber-600 dark:text-amber-400">
              <Lock className="h-3 w-3 shrink-0" />
              <span>Your seats will be saved while you sign in to confirm checkout.</span>
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShow3DView(true)}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-md border border-zinc-300 bg-zinc-100 px-4 py-3 text-xs font-bold tracking-wide text-zinc-900 transition-colors hover:border-[#E50914] dark:border-zinc-700 dark:bg-zinc-900 dark:text-white"
          >
            <Eye className="h-4 w-4 text-[#E50914]" />
            <span>VIEW FROM YOUR SEAT (3D)</span>
          </button>

          <button
            type="button"
            disabled={selectedSeats.length === 0 || locking}
            onClick={handleContinue}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-md bg-[#E50914] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B20710] disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-500 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-500"
          >
            <span>
              {locking
                ? 'Locking Seats...'
                : user
                ? 'Lock Seats & Proceed to Checkout'
                : 'Sign In & Proceed to Checkout'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Synchronized Interactive 3D Auditorium Preview Modal */}
      <CinemaSeat3DView
        isOpen={show3DView}
        onClose={() => setShow3DView(false)}
        rows={seatRows}
        selectedSeats={selectedSeats}
        bookedSet={bookedSet}
        unavailableSet={unavailableSet}
        onToggleSeat={toggleSeat}
        showInfo={showInfo}
        getSeatPrice={getSeatPrice}
      />
    </div>
  );
}
