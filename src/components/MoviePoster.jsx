import { useEffect, useState } from 'react';
import { Film } from 'lucide-react';

export default function MoviePoster({ movie, className = '', showOverlayTitle = false }) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [movie?.posterImage]);

  if (movie?.posterImage && !imgFailed) {
    return (
      <div
        className={`relative overflow-hidden rounded-xl bg-zinc-200 dark:bg-zinc-950 ${className}`}
      >
        <img
          src={movie.posterImage}
          alt={`${movie.title} (${movie.language}) official theatrical poster`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {showOverlayTitle && (
          <>
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3.5">
              <div className="text-[10px] font-medium tracking-wider text-zinc-300">
                {movie.language} · {movie.certificate}
              </div>
              <div className="mt-0.5 font-display text-sm font-bold leading-tight text-white">
                {movie.title}
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden rounded-xl bg-gradient-to-br from-zinc-900 via-[#1a0b0e] to-black p-4 text-white ${className}`}
    >
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
        viewBox="0 0 300 450"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <circle cx="240" cy="70" r="90" fill="none" stroke="#E50914" strokeWidth="1.2" />
        <circle cx="240" cy="70" r="54" fill="none" stroke="#F59E0B" strokeWidth="0.8" />
        <line x1="20" y1="0" x2="20" y2="450" stroke="#ffffff" strokeOpacity="0.14" strokeWidth="1" />
        <line x1="0" y1="360" x2="300" y2="360" stroke="#ffffff" strokeOpacity="0.16" strokeWidth="1" />
      </svg>

      <div className="relative z-10 flex items-center justify-between text-[11px] font-mono text-zinc-300">
        <span>{movie?.language || 'Tamil'}</span>
        <span>{movie?.certificate || 'UA'}</span>
      </div>

      <div className="relative z-10 my-auto py-4">
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/10">
          <Film className="h-4 w-4 text-[#E50914]" aria-hidden="true" />
        </div>
        <div className="line-clamp-1 text-[11px] font-medium text-zinc-300">
          Dir. {movie?.director || 'DR Bookings Unit'}
        </div>
        <h3 className="mt-1 text-balance font-display text-xl font-bold leading-tight tracking-tight text-white">
          {movie?.title || 'Cinema Feature'}
        </h3>
        {movie?.music && (
          <div className="mt-2 line-clamp-1 text-xs text-zinc-400">Music: {movie.music}</div>
        )}
      </div>

      <div className="relative z-10 flex items-center justify-between border-t border-white/15 pt-2.5 text-[11px] text-zinc-300">
        <span className="max-w-[140px] truncate">{movie?.formats?.[0] || '2D'}</span>
        <span className="font-mono tabular-nums">{movie?.duration || '2h 20m'}</span>
      </div>
    </div>
  );
}
