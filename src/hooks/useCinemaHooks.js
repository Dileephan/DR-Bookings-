import { useEffect, useState } from 'react';

export function useDebounce(value, delay = 220) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

export function useDocumentTitle(title) {
  useEffect(() => {
    const prev = document.title;
    document.title = title ? `${title} · DR Bookings` : 'DR Bookings – Movie Ticket Booking';
    return () => {
      document.title = prev;
    };
  }, [title]);
}
