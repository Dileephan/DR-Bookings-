import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ChevronDown, MapPin, Menu, Moon, Shield, Sun, User, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import DRBookingsLogo from './DRBookingsLogo';

const NAV_LINKS = [
  { to: '/movies', label: 'Movies' },
  { to: '/theatres', label: 'Theatres' },
  { to: '/news', label: 'News' },
  { to: '/food', label: 'Food' },
  { to: '/reviews', label: 'Reviews' },
  { to: '/my-bookings', label: 'My Bookings' },
];

export default function Navbar() {
  const { selectedCity, selectedDistrict, setCityModalOpen, user, theme, toggleTheme } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const closeMobile = () => setMobileOpen(false);
  const locationLabel =
    selectedDistrict && selectedDistrict !== selectedCity
      ? `${selectedCity} · ${selectedDistrict}`
      : selectedCity;

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-zinc-200 bg-white/95 backdrop-blur-md transition-colors duration-200 dark:border-zinc-800/80 dark:bg-[#09090B]/95">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Wordmark */}
        <Link
          to="/"
          onClick={closeMobile}
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
        >
          <DRBookingsLogo />
        </Link>

        {/* Zone 2: Primary Nav Links */}
        <nav className="hidden items-center gap-6 md:flex" aria-label="Main navigation">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `relative shrink-0 whitespace-nowrap py-1 text-sm font-medium transition-colors duration-150 ${
                  isActive
                    ? 'text-zinc-950 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:bg-[#E50914] dark:text-white'
                    : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Location Selector, Theme Toggle & Account Action */}
        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={() => setCityModalOpen(true)}
            className="hidden shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-zinc-200 bg-zinc-100 px-3 py-2 text-xs font-medium text-zinc-800 transition-colors hover:border-zinc-300 hover:bg-zinc-200/70 dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-200 dark:hover:border-zinc-700 dark:hover:text-white sm:inline-flex"
            aria-label={`Selected location: ${locationLabel}. Click to change district or city.`}
          >
            <MapPin className="h-3.5 w-3.5 text-[#E50914]" aria-hidden="true" />
            <span className="max-w-[135px] truncate">{locationLabel}</span>
            <ChevronDown className="h-3.5 w-3.5 text-zinc-500" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-zinc-200 bg-zinc-100 text-zinc-700 transition-colors hover:border-zinc-300 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:text-white"
            aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
          </button>

          {user && (user.role === 'THEATRE_ADMIN' || user.role === 'SUPER_ADMIN') && (
            <Link
              to="/admin"
              className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-zinc-200 bg-zinc-100 px-3 py-2 text-xs font-medium text-zinc-800 transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-700 dark:hover:text-white lg:inline-flex"
            >
              <Shield className="h-3.5 w-3.5 text-[#E50914]" aria-hidden="true" />
              <span>Admin</span>
            </Link>
          )}

          {user ? (
            <button
              type="button"
              onClick={() => navigate('/profile')}
              className="inline-flex shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-md bg-[#E50914] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B20710]"
            >
              <User className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="max-w-[96px] truncate">{user.name.split(' ')[0]}</span>
            </button>
          ) : (
            <Link
              to="/login"
              className="inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-md bg-[#E50914] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B20710]"
            >
              Sign In
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-md border border-zinc-200 bg-zinc-100 text-zinc-700 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:text-white md:hidden"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-b border-zinc-200 bg-white px-4 py-4 shadow-2xl dark:border-zinc-800 dark:bg-[#0D0D10] md:hidden">
          <div className="mb-3 flex items-center justify-between border-b border-zinc-200 pb-3 dark:border-zinc-800/80">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Location</span>
            <button
              type="button"
              onClick={() => {
                closeMobile();
                setCityModalOpen(true);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-100 px-3 py-1.5 text-xs font-medium text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-white"
            >
              <MapPin className="h-3.5 w-3.5 text-[#E50914]" />
              <span>{locationLabel}</span>
              <ChevronDown className="h-3.5 w-3.5 text-zinc-500" />
            </button>
          </div>

          <nav className="flex flex-col space-y-1" aria-label="Mobile navigation">
            <NavLink
              to="/"
              onClick={closeMobile}
              className={({ isActive }) =>
                `rounded-md px-3 py-2.5 text-sm font-medium ${
                  isActive
                    ? 'bg-zinc-100 text-zinc-950 dark:bg-zinc-900 dark:text-white'
                    : 'text-zinc-700 hover:bg-zinc-100/70 dark:text-zinc-300 dark:hover:bg-zinc-900/60'
                }`
              }
            >
              Home
            </NavLink>
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={closeMobile}
                className={({ isActive }) =>
                  `rounded-md px-3 py-2.5 text-sm font-medium ${
                    isActive
                      ? 'bg-zinc-100 text-zinc-950 dark:bg-zinc-900 dark:text-white'
                      : 'text-zinc-700 hover:bg-zinc-100/70 dark:text-zinc-300 dark:hover:bg-zinc-900/60'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            {user && (user.role === 'THEATRE_ADMIN' || user.role === 'SUPER_ADMIN') && (
              <NavLink
                to="/admin"
                onClick={closeMobile}
                className={({ isActive }) =>
                  `rounded-md px-3 py-2.5 text-sm font-medium ${
                    isActive
                      ? 'bg-zinc-100 text-zinc-950 dark:bg-zinc-900 dark:text-white'
                      : 'text-zinc-700 hover:bg-zinc-100/70 dark:text-zinc-300 dark:hover:bg-zinc-900/60'
                  }`
                }
              >
                Admin Console
              </NavLink>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
