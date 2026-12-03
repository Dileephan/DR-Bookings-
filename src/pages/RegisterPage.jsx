import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Ticket } from 'lucide-react';
import { OTHER_INDIAN_CITIES, TAMIL_NADU_DISTRICTS } from '../data/tamilNaduDistricts';
import { useApp } from '../context/AppContext';
import { cinemaService } from '../services/api';
import { useDocumentTitle } from '../hooks/useCinemaHooks';

export default function RegisterPage() {
  useDocumentTitle('Create Account');
  const { loginUser, selectedCity, setSelectedCity, setSelectedDistrict, bookingDraft } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = location.state?.from || null;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState(selectedCity);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || phone.trim().length < 10 || password.length < 6) {
      setError('Please complete all fields (10-digit mobile and 6+ character password).');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const createdUser = await cinemaService.registerCustomer({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        city,
        password,
      });
      setSelectedCity(city);
      setSelectedDistrict(city);
      await loginUser(createdUser);
      navigate(redirectTarget || (bookingDraft ? '/checkout' : '/profile'), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6 lg:px-8">
      {bookingDraft && (
        <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-900 dark:text-amber-200">
          <Ticket className="h-4 w-4 shrink-0 text-[#E50914]" />
          <span>
            Register to confirm your saved seats ({bookingDraft.seats?.join(', ')}) for{' '}
            <strong>{bookingDraft.movieTitle}</strong>.
          </span>
        </div>
      )}

      <div className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-[#141416] dark:shadow-none sm:p-8">
        <p className="text-xs font-medium text-[#E50914]">Join DR Bookings India</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-zinc-900 dark:text-white sm:text-3xl">
          Create Customer Account
        </h1>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          Save your preferred Tamil Nadu district or Indian city, manage bookings, and view QR
          tickets.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Full Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Divya Bharathi"
              className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder-zinc-400 focus:border-[#E50914] focus:outline-none dark:border-zinc-800 dark:bg-[#09090B] dark:text-white dark:placeholder-zinc-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="divya@example.com"
              className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder-zinc-400 focus:border-[#E50914] focus:outline-none dark:border-zinc-800 dark:bg-[#09090B] dark:text-white dark:placeholder-zinc-600"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Default District / City
              </label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#E50914] focus:outline-none dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
              >
                <optgroup label="Tamil Nadu (38 Districts)">
                  {TAMIL_NADU_DISTRICTS.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Other Indian Metros">
                  {OTHER_INDIAN_CITIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder-zinc-400 focus:border-[#E50914] focus:outline-none dark:border-zinc-800 dark:bg-[#09090B] dark:text-white dark:placeholder-zinc-600"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full cursor-pointer rounded-md bg-[#E50914] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B20710] disabled:opacity-60"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
          Already registered?{' '}
          <Link
            to="/login"
            state={location.state}
            className="font-medium text-[#E50914] hover:underline"
          >
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
