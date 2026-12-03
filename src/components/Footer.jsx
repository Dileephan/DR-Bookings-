import { Link } from 'react-router-dom';
import { CITIES } from '../data/cinemaData';
import { useApp } from '../context/AppContext';
import DRBookingsLogo from './DRBookingsLogo';

export default function Footer() {
  const { setSelectedState, setSelectedCity, setSelectedDistrict } = useApp();

  return (
    <footer className="border-t border-zinc-200 bg-zinc-100 text-zinc-600 transition-colors duration-200 dark:border-zinc-800/80 dark:bg-[#070709] dark:text-zinc-400">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand & Platform Scope */}
          <div>
            <Link to="/" className="inline-flex items-center">
              <DRBookingsLogo size="sm" />
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              Smart South Indian cinema ticket booking and theatre management platform built for all 38
              Tamil Nadu districts alongside Kerala, Karnataka, Andhra Pradesh, and Telangana.
            </p>
            <p className="mt-4 text-xs leading-relaxed text-zinc-500">
              Platform Notice: All showtimes operate in Asia/Kolkata (IST) with automatic expiration of past slots, INR (₹) pricing, and persistent SQLite data. Verified vs. unverified theatres are badged explicitly.
            </p>
          </div>

          {/* Customer Navigation */}
          <div>
            <h3 className="text-xs font-semibold tracking-wider text-zinc-900 dark:text-zinc-200">
              Explore DR Bookings
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/movies" className="transition-colors hover:text-zinc-950 dark:hover:text-white">
                  Browse Movies
                </Link>
              </li>
              <li>
                <Link to="/theatres" className="transition-colors hover:text-zinc-950 dark:hover:text-white">
                  South India Theatres &amp; Map
                </Link>
              </li>
              <li>
                <Link to="/news" className="transition-colors hover:text-zinc-950 dark:hover:text-white">
                  Tamil Cinema News
                </Link>
              </li>
              <li>
                <Link to="/food" className="transition-colors hover:text-zinc-950 dark:hover:text-white">
                  Theatre Food &amp; Beverages
                </Link>
              </li>
              <li>
                <Link to="/my-bookings" className="transition-colors hover:text-zinc-950 dark:hover:text-white">
                  My Bookings &amp; QR Tickets
                </Link>
              </li>
            </ul>
          </div>

          {/* South India Hubs */}
          <div>
            <h3 className="text-xs font-semibold tracking-wider text-zinc-900 dark:text-zinc-200">
              Tamil Nadu &amp; South India Hubs
            </h3>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              {CITIES.slice(0, 12).map((city) => (
                <li key={city.name}>
                  <Link
                    to="/theatres"
                    onClick={() => {
                      setSelectedState(city.state || 'Tamil Nadu');
                      setSelectedCity(city.name);
                      setSelectedDistrict(city.district || city.name);
                    }}
                    className="transition-colors hover:text-zinc-950 dark:hover:text-white"
                  >
                    {city.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Account & Theatre Management */}
          <div>
            <h3 className="text-xs font-semibold tracking-wider text-zinc-900 dark:text-zinc-200">
              Accounts &amp; Management
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/login" className="transition-colors hover:text-zinc-950 dark:hover:text-white">
                  Customer &amp; Admin Login
                </Link>
              </li>
              <li>
                <Link to="/register" className="transition-colors hover:text-zinc-950 dark:hover:text-white">
                  Create Account
                </Link>
              </li>
              <li>
                <Link to="/profile" className="transition-colors hover:text-zinc-950 dark:hover:text-white">
                  User Profile
                </Link>
              </li>
              <li>
                <Link to="/admin" className="transition-colors hover:text-zinc-950 dark:hover:text-white">
                  Theatre &amp; Super Admin Portal
                </Link>
              </li>
              <li>
                <Link to="/admin/theatres" className="transition-colors hover:text-zinc-950 dark:hover:text-white">
                  TFAPA Registry &amp; Verification
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-zinc-200 pt-6 text-xs text-zinc-500 dark:border-zinc-800/80 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} DR Bookings South India · Currency: INR (₹) · Timezone: Asia/Kolkata (IST)</p>
          <p>Tamil Nadu (38 Districts) · Kerala · Karnataka · Andhra Pradesh · Telangana</p>
        </div>
      </div>
    </footer>
  );
}
