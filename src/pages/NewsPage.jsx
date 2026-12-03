import { useMemo, useState } from 'react';
import { Calendar, ExternalLink, Newspaper, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useDocumentTitle } from '../hooks/useCinemaHooks';

const NEWS_CATEGORIES = [
  'All',
  'Release Date',
  'Trailer',
  'First Look',
  'Audio Launch',
  'Postponement',
  'Announcement',
  'Event',
];

export default function NewsPage() {
  useDocumentTitle('Tamil Cinema News & Updates');
  const { news } = useApp();
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');

  const filteredNews = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (news || []).filter((item) => {
      if (item.active === false || item.published === false) return false;
      const matchesCat = category === 'All' || item.category === category;
      const matchesQ =
        !q ||
        item.title.toLowerCase().includes(q) ||
        (item.movieTitle || '').toLowerCase().includes(q) ||
        (item.summary || '').toLowerCase().includes(q);
      return matchesCat && matchesQ;
    });
  }, [news, category, query]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 border-b border-zinc-200 pb-8 dark:border-zinc-800/80 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-[#E50914]">
            DR Bookings Editorial Wire · South India
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-zinc-900 dark:text-white sm:text-4xl">
            Tamil Cinema News &amp; Updates
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
            Official release dates, trailer launches, audio events, first-look reveals, and theatrical schedule updates across Tamil Nadu and South India.
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search movie news or announcements..."
            className="w-full rounded-lg border border-zinc-200 bg-white py-2.5 pl-10 pr-4 text-sm text-zinc-900 placeholder-zinc-400 focus:border-[#E50914] focus:outline-none dark:border-zinc-800 dark:bg-[#141416] dark:text-white dark:placeholder-zinc-500"
          />
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {NEWS_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`cursor-pointer rounded-md px-3.5 py-2 text-xs font-medium transition-colors ${
              category === cat
                ? 'bg-[#E50914] text-white'
                : 'border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-[#141416] dark:text-zinc-300 dark:hover:border-zinc-700'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {filteredNews.length === 0 ? (
        <div className="mt-10 rounded-xl border border-zinc-200 bg-white p-12 text-center dark:border-zinc-800 dark:bg-[#141416]">
          <Newspaper className="mx-auto h-8 w-8 text-zinc-400" />
          <p className="mt-3 font-display text-lg font-semibold text-zinc-900 dark:text-white">
            No matching cinema news found
          </p>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Try switching categories or clearing your search filter.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredNews.map((item) => (
            <article
              key={item.id}
              className="flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm transition-colors hover:border-zinc-300 dark:border-zinc-800/80 dark:bg-[#141416] dark:shadow-none dark:hover:border-zinc-700"
            >
              {item.image && (
                <div className="aspect-video w-full overflow-hidden bg-zinc-900">
                  <img
                    src={item.image}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
              )}

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="rounded bg-[#E50914]/15 px-2 py-0.5 text-[10px] font-semibold text-[#E50914]">
                      {item.category}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-500">
                      <Calendar className="h-3 w-3" />
                      {item.publishedAt}
                    </span>
                  </div>

                  {item.movieTitle && (
                    <div className="mt-2.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                      Film: <span className="text-zinc-900 dark:text-zinc-200">{item.movieTitle}</span>
                    </div>
                  )}

                  <h2 className="mt-1.5 font-display text-lg font-bold leading-snug text-zinc-900 dark:text-white">
                    {item.title}
                  </h2>

                  <p className="mt-2.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {item.summary}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-3.5 text-xs dark:border-zinc-800/80">
                  <span className="truncate text-zinc-500">{item.sourceName || 'DR Bookings Desk'}</span>
                  {item.sourceUrl && (
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#E50914] hover:underline"
                    >
                      <span>Source</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
