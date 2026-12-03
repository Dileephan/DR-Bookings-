import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Clock, Minus, Plus, Ticket } from 'lucide-react';
import { FOOD_MENU } from '../data/cinemaData';
import { cinemaService, formatINR } from '../services/api';
import { useApp } from '../context/AppContext';
import { useDocumentTitle } from '../hooks/useCinemaHooks';
import MoviePoster from '../components/MoviePoster';

export default function CheckoutPage() {
  useDocumentTitle('Checkout');
  const navigate = useNavigate();
  const { bookingDraft, setBookingDraft, user, foodCart, updateFoodQuantity, sessionId } = useApp();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [error, setError] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(300);

  useEffect(() => {
    if (user) {
      setName((prev) => prev || user.name || '');
      setEmail((prev) => prev || user.email || '');
      setPhone((prev) => prev || user.phone || '');
    }
  }, [user]);

  useEffect(() => {
    if (!bookingDraft?.lockExpiresAt) return undefined;
    const tick = () => {
      const remaining = Math.max(0, Math.floor((bookingDraft.lockExpiresAt - Date.now()) / 1000));
      setSecondsLeft(remaining);
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [bookingDraft?.lockExpiresAt]);

  if (!bookingDraft || !Array.isArray(bookingDraft.seats) || bookingDraft.seats.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="rounded-xl border border-zinc-200 bg-white p-8 dark:border-zinc-800 dark:bg-[#141416]">
          <Ticket className="mx-auto h-10 w-10 text-[#E50914]" />
          <h1 className="mt-4 font-display text-2xl font-bold text-zinc-900 dark:text-white">
            No Active Seat Selection
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Choose a movie, South India theatre, IST showtime, and seats before proceeding to checkout.
          </p>
          <Link
            to="/movies"
            className="mt-6 inline-flex items-center gap-2 rounded-md bg-[#E50914] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B20710]"
          >
            <span>Browse Movies</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  const draft = bookingDraft;

  const foodTotal = Object.entries(foodCart).reduce((sum, [foodId, qty]) => {
    const item = FOOD_MENU.find((f) => f.id === foodId);
    return sum + (item ? item.price * qty : 0);
  }, 0);

  const convenienceFee = Math.round(draft.ticketTotal * 0.1 + 12);
  const grandTotal = draft.ticketTotal + foodTotal + convenienceFee;

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const handleReleaseSeats = async () => {
    if (draft.showId) {
      await cinemaService.unlockSeats(draft.showId, sessionId);
    }
    navigate(`/shows/${draft.showId}/seats`);
  };

  const handleProceed = (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || phone.trim().length < 10) {
      setError('Please enter a valid full name, email address, and 10-digit mobile number.');
      return;
    }
    setError('');
    setBookingDraft({
      ...draft,
      customerName: name.trim(),
      customerEmail: email.trim(),
      customerPhone: phone.trim(),
      foodTotal,
      convenienceFee,
      totalAmount: grandTotal,
    });
    navigate('/payment');
  };

  const posterMovieObj = {
    title: draft.movieTitle,
    language: draft.language,
    certificate: draft.certificate,
    posterImage: draft.posterImage,
    formats: [draft.format],
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 border-b border-zinc-200 pb-6 dark:border-zinc-800/80 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#E50914]">Step 8–9 · Booking Summary &amp; Contact</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-zinc-900 dark:text-white">
            Checkout
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {draft.lockExpiresAt && (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 font-mono text-xs font-semibold text-amber-700 dark:text-amber-300">
              <Clock className="h-3.5 w-3.5" />
              Seats Locked: {mins}:{secs}
            </span>
          )}
          <button
            type="button"
            onClick={handleReleaseSeats}
            className="cursor-pointer text-xs font-medium text-zinc-600 hover:text-[#E50914] dark:text-zinc-400"
          >
            Release Seats
          </button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <form onSubmit={handleProceed} className="space-y-6 lg:col-span-7">
          <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800/80 dark:bg-[#141416]">
            <h2 className="font-display text-lg font-semibold text-zinc-900 dark:text-white">
              Ticket Delivery Details
            </h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Your QR M-Ticket will be linked to these contact details.
            </p>

            {error && (
              <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300">
                {error}
              </div>
            )}

            <div className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Karthik Subramanian"
                  className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder-zinc-400 focus:border-[#E50914] focus:outline-none dark:border-zinc-800 dark:bg-[#09090B] dark:text-white dark:placeholder-zinc-600"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder-zinc-400 focus:border-[#E50914] focus:outline-none dark:border-zinc-800 dark:bg-[#09090B] dark:text-white dark:placeholder-zinc-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Mobile Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder-zinc-400 focus:border-[#E50914] focus:outline-none dark:border-zinc-800 dark:bg-[#09090B] dark:text-white dark:placeholder-zinc-600"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800/80 dark:bg-[#141416]">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-zinc-900 dark:text-white">
                Add Snacks &amp; Beverages
              </h2>
              <Link to="/food" className="text-xs font-medium text-[#E50914] hover:underline">
                Full Menu
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {FOOD_MENU.slice(0, 3).map((item) => {
                const qty = foodCart[item.id] || 0;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 rounded-lg border border-zinc-200 bg-zinc-50 p-3.5 dark:border-zinc-800 dark:bg-[#09090B]"
                  >
                    <div>
                      <div className="text-sm font-medium text-zinc-900 dark:text-white">
                        {item.name}
                      </div>
                      <div className="mt-0.5 font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                        {formatINR(item.price)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateFoodQuantity(item.id, -1)}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-zinc-300 text-zinc-700 hover:text-zinc-950 dark:border-zinc-700 dark:text-zinc-300 dark:hover:text-white"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-6 text-center font-mono text-xs tabular-nums text-zinc-900 dark:text-white">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateFoodQuantity(item.id, 1)}
                        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-zinc-300 text-zinc-700 hover:text-zinc-950 dark:border-zinc-700 dark:text-zinc-300 dark:hover:text-white"
                        aria-label={`Add ${item.name}`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#E50914] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#B20710]"
          >
            <span>Continue to Demo Payment ({formatINR(grandTotal)})</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <aside className="lg:col-span-5">
          <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800/80 dark:bg-[#141416]">
            <h2 className="font-display text-lg font-semibold text-zinc-900 dark:text-white">
              Booking Summary
            </h2>
            <div className="mt-4 flex gap-4 border-b border-zinc-200 pb-4 dark:border-zinc-800">
              <div className="aspect-[2/3] w-20 shrink-0 overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
                <MoviePoster movie={posterMovieObj} className="h-full w-full rounded-lg" />
              </div>
              <div>
                <div className="font-display text-xl font-bold text-zinc-900 dark:text-white">
                  {draft.movieTitle}
                </div>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  {draft.language} · {draft.certificate} · {draft.format}
                </p>
                <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">
                  {draft.theatreName}, {draft.city}
                </p>
                <p className="mt-1 font-mono text-xs text-zinc-500 dark:text-zinc-400">
                  {draft.screenName} · {draft.showDate} · {draft.showTime}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between text-zinc-700 dark:text-zinc-300">
                <span>
                  Seats ({draft.seats.join(', ')}) · {draft.seatCategory}
                </span>
                <span className="font-mono tabular-nums">{formatINR(draft.ticketTotal)}</span>
              </div>
              <div className="flex justify-between text-zinc-700 dark:text-zinc-300">
                <span>Food &amp; Beverages</span>
                <span className="font-mono tabular-nums">{formatINR(foodTotal)}</span>
              </div>
              <div className="flex justify-between text-zinc-500 dark:text-zinc-400">
                <span>Convenience Fee &amp; GST</span>
                <span className="font-mono tabular-nums">{formatINR(convenienceFee)}</span>
              </div>
              <div className="flex justify-between border-t border-zinc-200 pt-3 font-display text-lg font-bold text-zinc-900 dark:border-zinc-800 dark:text-white">
                <span>Amount Payable</span>
                <span className="font-mono tabular-nums">{formatINR(grandTotal)}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
