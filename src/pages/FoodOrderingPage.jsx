import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag } from 'lucide-react';
import { FOOD_MENU } from '../data/cinemaData';
import { formatINR } from '../services/api';
import { useApp } from '../context/AppContext';
import { useDocumentTitle } from '../hooks/useCinemaHooks';

const CATEGORIES = ['All', 'Popcorn', 'Combos', 'Snacks', 'Beverages'];

export default function FoodOrderingPage() {
  useDocumentTitle('Food & Beverages');
  const { foodCart, updateFoodQuantity } = useApp();
  const [category, setCategory] = useState('All');

  const items = FOOD_MENU.filter((i) => category === 'All' || i.category === category);
  const totalItems = Object.values(foodCart).reduce((a, b) => a + b, 0);
  const totalPrice = Object.entries(foodCart).reduce((sum, [id, qty]) => {
    const found = FOOD_MENU.find((f) => f.id === id);
    return sum + (found ? found.price * qty : 0);
  }, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 border-b border-zinc-200 pb-6 dark:border-zinc-800/80 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium text-[#E50914]">Pre-Order Snacks · INR (₹)</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-zinc-900 dark:text-white">
            Theatre Food &amp; Beverages
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Add snacks to your cinema booking cart and pick them up at the express counter.
          </p>
        </div>

        <Link
          to="/checkout"
          className="inline-flex items-center gap-2 self-start rounded-md bg-[#E50914] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B20710]"
        >
          <ShoppingBag className="h-4 w-4" />
          <span>
            Cart ({totalItems}) · {formatINR(totalPrice)}
          </span>
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`cursor-pointer rounded-md px-3.5 py-2 text-xs font-medium transition-colors ${
              category === cat
                ? 'bg-[#E50914] text-white'
                : 'border border-zinc-200 bg-white text-zinc-700 hover:text-zinc-950 dark:border-zinc-800 dark:bg-[#141416] dark:text-zinc-300 dark:hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const qty = foodCart[item.id] || 0;
          return (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800/80 dark:bg-[#141416] dark:shadow-none"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                  <span>
                    {item.category} · {item.veg ? 'Pure Veg' : 'Non-Veg'}
                  </span>
                  <span>{item.calories}</span>
                </div>
                <h2 className="mt-2 font-display text-lg font-semibold text-zinc-900 dark:text-white">
                  {item.name}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {item.description}
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-zinc-100 pt-4 dark:border-zinc-800">
                <span className="font-mono text-lg font-bold tabular-nums text-zinc-950 dark:text-white">
                  {formatINR(item.price)}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateFoodQuantity(item.id, -1)}
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-400 dark:border-zinc-700 dark:bg-[#09090B] dark:text-zinc-200 dark:hover:border-zinc-500"
                    aria-label={`Remove ${item.name}`}
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-6 text-center font-mono text-sm tabular-nums text-zinc-900 dark:text-white">
                    {qty}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateFoodQuantity(item.id, 1)}
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md bg-[#E50914] text-white hover:bg-[#B20710]"
                    aria-label={`Add ${item.name}`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
