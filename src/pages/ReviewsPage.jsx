import { useState } from 'react';
import { Star } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useDocumentTitle } from '../hooks/useCinemaHooks';

export default function ReviewsPage() {
  useDocumentTitle('Audience Reviews');
  const { reviews, addReview, selectedCity, user, movies, theatres } = useApp();

  const [movieId, setMovieId] = useState(movies[0]?.id || 'om-operation-mole');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [author, setAuthor] = useState(user?.name || '');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!author.trim() || comment.trim().length < 10) {
      setError('Please enter your name and a review of at least 10 characters.');
      return;
    }
    const movie = movies.find((m) => m.id === movieId) || movies[0];
    const theatre = theatres.find((t) => t.city === selectedCity) || theatres[0];
    addReview({
      id: `rev-${Date.now()}`,
      movieId: movie.id,
      movieTitle: movie.title,
      author: author.trim(),
      city: selectedCity,
      theatre: theatre.name,
      rating: Number(rating),
      date: '02 Dec 2026',
      comment: comment.trim(),
    });
    setComment('');
    setError('');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-zinc-200 pb-6 dark:border-zinc-800/80">
        <p className="text-xs font-medium text-[#E50914]">Verified Cinema Voices</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-zinc-900 dark:text-white">
          Audience Reviews
        </h1>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          {reviews.map((rev) => (
            <article
              key={rev.id}
              className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800/80 dark:bg-[#141416] dark:shadow-none"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                <span className="font-semibold text-zinc-900 dark:text-white">
                  {rev.movieTitle}
                </span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#E50914]">
                  <Star className="h-3.5 w-3.5 fill-[#E50914]" />
                  {rev.rating}/5
                </span>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-zinc-700 dark:text-zinc-200">
                {rev.comment}
              </p>
              <p className="mt-3 text-xs text-zinc-500">
                {rev.author} · {rev.city} · {rev.theatre} · {rev.date}
              </p>
            </article>
          ))}
        </div>

        <div className="lg:col-span-5">
          <form
            onSubmit={handleSubmit}
            className="space-y-4 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800/80 dark:bg-[#141416] dark:shadow-none"
          >
            <h2 className="font-display text-lg font-semibold text-zinc-900 dark:text-white">
              Write a Review
            </h2>
            {error && (
              <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Movie
              </label>
              <select
                value={movieId}
                onChange={(e) => setMovieId(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#E50914] focus:outline-none dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
              >
                {movies.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title} ({m.language})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Your Name
                </label>
                <input
                  type="text"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="e.g. Arun K."
                  className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder-zinc-400 focus:border-[#E50914] focus:outline-none dark:border-zinc-800 dark:bg-[#09090B] dark:text-white dark:placeholder-zinc-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Rating
                </label>
                <select
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#E50914] focus:outline-none dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                >
                  <option value={5}>5 / 5</option>
                  <option value={4.5}>4.5 / 5</option>
                  <option value={4}>4 / 5</option>
                  <option value={3}>3 / 5</option>
                  <option value={2}>2 / 5</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Your Review
              </label>
              <textarea
                rows={4}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your theatre and screening experience..."
                className="mt-1.5 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-900 placeholder-zinc-400 focus:border-[#E50914] focus:outline-none dark:border-zinc-800 dark:bg-[#09090B] dark:text-white dark:placeholder-zinc-600"
              />
            </div>

            <button
              type="submit"
              className="w-full cursor-pointer rounded-md bg-[#E50914] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#B20710]"
            >
              Publish Review
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
