import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  Smartphone,
  Ticket,
  XCircle,
} from 'lucide-react';
import { cinemaService, formatINR } from '../services/api';
import { useApp } from '../context/AppContext';
import { useDocumentTitle } from '../hooks/useCinemaHooks';

const METHODS = [
  { id: 'Demo UPI', label: 'Demo UPI (Simulated GPay / PhonePe)', icon: Smartphone },
  { id: 'Demo Card', label: 'Demo Card (Simulated Test Card)', icon: CreditCard },
  { id: 'Demo Net Banking', label: 'Demo Net Banking (Simulated Bank)', icon: Building2 },
];

export default function PaymentPage() {
  useDocumentTitle('Demo Payment');
  const navigate = useNavigate();
  const { bookingDraft, setBookingDraft, addBooking, clearFoodCart, sessionId } = useApp();
  const [method, setMethod] = useState('Demo UPI');
  const [processing, setProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [simulatedFailure, setSimulatedFailure] = useState('');

  if (!bookingDraft || !Array.isArray(bookingDraft.seats) || bookingDraft.seats.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="rounded-xl border border-zinc-200 bg-white p-8 dark:border-zinc-800 dark:bg-[#141416]">
          <Ticket className="mx-auto h-10 w-10 text-[#E50914]" />
          <h1 className="mt-4 font-display text-2xl font-bold text-zinc-900 dark:text-white">
            No Pending Checkout Session
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Select your seats and complete checkout summary before opening the Demo Payment screen.
          </p>
          <Link
            to="/movies"
            className="mt-6 inline-block rounded-md bg-[#E50914] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B20710]"
          >
            Browse Movies
          </Link>
        </div>
      </div>
    );
  }

  const draft = bookingDraft;

  const handleSimulatedSuccess = async () => {
    setProcessing(true);
    setErrorMsg('');
    setSimulatedFailure('');
    const refId = `DR-TN-${Math.floor(100000 + Math.random() * 900000)}`;
    const payload = {
      ...draft,
      id: refId,
      sessionId,
      paymentMethod: method,
      bookedAt: new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) + ' IST',
      status: 'CONFIRMED',
    };

    try {
      const savedBooking = await cinemaService.createBooking(payload);
      addBooking(savedBooking);
      clearFoodCart();
      setBookingDraft(null);
      navigate('/booking-success', { state: { booking: savedBooking } });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Seats could not be finalized due to a booking conflict.'
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleSimulatedFailure = () => {
    setErrorMsg('');
    setSimulatedFailure(
      `Simulated ${method} Payment Declined: Demo bank gateway returned a declined test response. No booking or ticket was generated and no real payment occurred.`
    );
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-[#141416] dark:shadow-none sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-200 pb-5 dark:border-zinc-800">
          <div>
            <p className="text-xs font-bold tracking-wide text-[#E50914]">
              STEP 10 · DEMO MODE ONLY · NO REAL GATEWAY
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-zinc-900 dark:text-white">
              Simulated Demo Payment
            </h1>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {draft.movieTitle} · {draft.theatreName} ({draft.screenName}) · Seats:{' '}
              {draft.seats.join(', ')}
            </p>
          </div>
          <span className="font-mono text-xl font-bold tabular-nums text-zinc-900 dark:text-white">
            {formatINR(draft.totalAmount || draft.ticketTotal)}
          </span>
        </div>

        <div className="mt-5 flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-200">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <strong>DEMO MODE ONLY:</strong> Real payment gateways and bank credentials are not
            connected. Choose a simulated payment method below and trigger either{' '}
            <strong>Simulate Payment Success</strong> (commits your locked seats to SQLite) or{' '}
            <strong>Simulate Payment Failure</strong> (tests declined flow without booking).
          </p>
        </div>

        {simulatedFailure && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-700 dark:text-red-300"
          >
            <div className="flex items-start gap-2 font-semibold">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{simulatedFailure}</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setSimulatedFailure('')}
                className="cursor-pointer rounded bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
              >
                Retry Demo Payment
              </button>
              <Link
                to={`/shows/${draft.showId}/seats`}
                className="rounded border border-red-400/50 px-3 py-1.5 text-xs font-semibold hover:bg-red-500/10"
              >
                Return to Seat Selection
              </Link>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="mt-5 rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-700 dark:text-red-300">
            <div className="flex items-center gap-2 font-semibold">
              <AlertCircle className="h-4 w-4" />
              <span>{errorMsg}</span>
            </div>
            <Link
              to={`/shows/${draft.showId}/seats`}
              className="mt-2 inline-block font-semibold underline"
            >
              Return to Seat Selection
            </Link>
          </div>
        )}

        <div className="mt-6 space-y-3">
          {METHODS.map((item) => {
            const Icon = item.icon;
            const active = method === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setMethod(item.id)}
                className={`flex w-full cursor-pointer items-center gap-3 rounded-lg border px-4 py-3.5 text-left text-sm transition-colors ${
                  active
                    ? 'border-[#E50914] bg-[#E50914]/15 text-zinc-950 dark:text-white'
                    : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#09090B] dark:text-zinc-300 dark:hover:border-zinc-700'
                }`}
              >
                <Icon className="h-4 w-4 text-[#E50914]" />
                <span className="font-medium">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            disabled={processing}
            onClick={handleSimulatedSuccess}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-md bg-emerald-600 px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {processing
                ? 'Confirming Seat Transaction...'
                : `Simulate Payment Success (${formatINR(draft.totalAmount || draft.ticketTotal)})`}
            </span>
          </button>

          <button
            type="button"
            disabled={processing}
            onClick={handleSimulatedFailure}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-md border border-red-500/60 bg-red-500/10 px-5 py-3.5 text-sm font-semibold text-red-700 transition-colors hover:bg-red-500/20 dark:text-red-300"
          >
            <XCircle className="h-4 w-4" />
            <span>Simulate Payment Failure</span>
          </button>
        </div>
      </div>
    </div>
  );
}
