import { Link, NavLink } from 'react-router-dom';
import {
  Armchair,
  BarChart3,
  CalendarClock,
  Coffee,
  Film,
  IndianRupee,
  LayoutDashboard,
  MapPin,
  Monitor,
  Newspaper,
  Ticket,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

const ADMIN_LINKS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/movies', label: 'Movies & Posters', icon: Film },
  { to: '/admin/theatres', label: 'Theatres & TFAPA Registry', icon: MapPin },
  { to: '/admin/screens', label: 'Screens & Seat Builder', icon: Monitor },
  { to: '/admin/shows', label: 'Theatre Shows (IST)', icon: CalendarClock },
  { to: '/admin/news', label: 'Tamil Cinema News', icon: Newspaper },
  { to: '/admin/seats', label: 'Seat Tiers', icon: Armchair },
  { to: '/admin/bookings', label: 'Bookings', icon: Ticket },
  { to: '/admin/pricing', label: 'Pricing', icon: IndianRupee },
  { to: '/admin/food', label: 'Food Menu', icon: Coffee },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
];

export default function AdminLayout({ title, subtitle, children }) {
  const { user } = useApp();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-3 border-b border-zinc-200 pb-5 dark:border-zinc-800/80 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-[#E50914]">
            {user?.role === 'THEATRE_ADMIN' ? 'Theatre Admin Console' : 'DR Bookings Admin Console'} ·
            SQLite Active
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-zinc-900 dark:text-white sm:text-3xl">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">{subtitle}</p>
          )}
        </div>

        <Link
          to="/"
          className="self-start rounded-md border border-zinc-200 bg-white px-4 py-2 text-xs font-medium text-zinc-800 hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#141416] dark:text-zinc-200 dark:hover:border-zinc-700 dark:hover:text-white"
        >
          Return to Customer Site
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <nav
            className="flex flex-wrap gap-1.5 rounded-xl border border-zinc-200 bg-white p-3 dark:border-zinc-800/80 dark:bg-[#141416] lg:flex-col"
            aria-label="Admin navigation"
          >
            {ADMIN_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                      isActive
                        ? 'bg-[#E50914] text-white'
                        : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-white'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </aside>

        <section className="lg:col-span-9">{children}</section>
      </div>
    </div>
  );
}
