import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  INITIAL_CINEMA_NEWS,
  MOVIES,
  SAMPLE_REVIEWS,
  SHOW_TIMES,
  THEATRES,
  getDynamicIstDates,
} from '../data/cinemaData';
import { cinemaService } from '../services/api';

const AppContext = createContext(null);

const STORAGE_KEYS = {
  STATE: 'drbookings_state',
  CITY: 'drbookings_city',
  LEGACY_CITY: 'cinebook_city',
  DISTRICT: 'drbookings_district',
  LEGACY_DISTRICT: 'cinebook_district',
  THEME: 'drbookings_theme',
  LEGACY_THEME: 'cinebook_theme',
  REVIEWS: 'drbookings_reviews',
  SESSION_ID: 'drbookings_session_id',
  BOOKING_DRAFT: 'drbookings_booking_draft',
};

function getInitialTheme() {
  try {
    const saved =
      localStorage.getItem(STORAGE_KEYS.THEME) || localStorage.getItem(STORAGE_KEYS.LEGACY_THEME);
    if (saved === 'dark' || saved === 'light') return saved;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
      return 'light';
    }
  } catch {
    // ignore
  }
  return 'dark';
}

function getOrCreateSessionId() {
  try {
    const existing = localStorage.getItem(STORAGE_KEYS.SESSION_ID);
    if (existing) return existing;
    const generated = `drb-sess-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(STORAGE_KEYS.SESSION_ID, generated);
    return generated;
  } catch {
    return `drb-sess-${Date.now().toString(36)}`;
  }
}

export function AppProvider({ children }) {
  const [theme, setTheme] = useState(getInitialTheme);
  const [selectedState, setSelectedState] = useState(() => {
    return localStorage.getItem(STORAGE_KEYS.STATE) || 'Tamil Nadu';
  });
  const [selectedCity, setSelectedCity] = useState(() => {
    return (
      localStorage.getItem(STORAGE_KEYS.CITY) ||
      localStorage.getItem(STORAGE_KEYS.LEGACY_CITY) ||
      'Chennai'
    );
  });
  const [selectedDistrict, setSelectedDistrict] = useState(() => {
    return (
      localStorage.getItem(STORAGE_KEYS.DISTRICT) ||
      localStorage.getItem(STORAGE_KEYS.LEGACY_DISTRICT) ||
      'Chennai'
    );
  });
  const [userCoords, setUserCoords] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [sessionId] = useState(getOrCreateSessionId);

  const [movies, setMovies] = useState(MOVIES);
  const [theatres, setTheatres] = useState(THEATRES);
  const [showtimes, setShowtimes] = useState(SHOW_TIMES);
  const [theatreShows, setTheatreShows] = useState([]);
  const [news, setNews] = useState(INITIAL_CINEMA_NEWS);
  const [discoveredTheatres, setDiscoveredTheatres] = useState([]);
  const [istDates] = useState(() => getDynamicIstDates(7));

  // Authenticated user comes ONLY from server-verified HttpOnly session / token (never persisted in localStorage)
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [bookings, setBookings] = useState([]);

  const [reviews, setReviews] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.REVIEWS);
      return saved ? JSON.parse(saved) : SAMPLE_REVIEWS;
    } catch {
      return SAMPLE_REVIEWS;
    }
  });

  // Preserve customer showtime & seat selection across login/register redirects
  const [bookingDraft, setBookingDraftState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.BOOKING_DRAFT);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const setBookingDraft = useCallback((nextDraft) => {
    setBookingDraftState(nextDraft);
    try {
      if (nextDraft) {
        localStorage.setItem(STORAGE_KEYS.BOOKING_DRAFT, JSON.stringify(nextDraft));
      } else {
        localStorage.removeItem(STORAGE_KEYS.BOOKING_DRAFT);
      }
    } catch {
      // ignore storage failure
    }
  }, []);

  const [foodCart, setFoodCart] = useState({});

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, theme);
      localStorage.setItem(STORAGE_KEYS.LEGACY_THEME, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const refreshMovies = useCallback(async (includeInactive = false) => {
    const list = await cinemaService.fetchMovies(includeInactive);
    setMovies(list);
  }, []);

  const refreshTheatres = useCallback(async (includeInactive = false) => {
    const list = await cinemaService.fetchTheatres(includeInactive);
    setTheatres(list);
  }, []);

  const refreshShowtimes = useCallback(async (includeInactive = false) => {
    const list = await cinemaService.fetchShowtimes(includeInactive);
    setShowtimes(list);
  }, []);

  const refreshTheatreShows = useCallback(async (includeAll = false) => {
    const list = await cinemaService.fetchTheatreShows(includeAll);
    setTheatreShows(list);
  }, []);

  const refreshNews = useCallback(async (includeInactive = false) => {
    const list = await cinemaService.fetchNews(includeInactive);
    setNews(list);
  }, []);

  const refreshBookings = useCallback(async () => {
    const serverBookings = await cinemaService.fetchBookings();
    if (Array.isArray(serverBookings)) {
      setBookings(serverBookings);
    } else {
      setBookings([]);
    }
  }, []);

  // Verify existing HttpOnly session on boot and fetch public catalog
  useEffect(() => {
    let active = true;
    (async () => {
      const [currentUser] = await Promise.all([
        cinemaService.fetchCurrentUser(),
        refreshMovies(false),
        refreshTheatres(false),
        refreshShowtimes(false),
        refreshTheatreShows(false),
        refreshNews(false),
      ]);
      if (!active) return;
      if (currentUser) {
        setUser(currentUser);
        if (currentUser.role === 'SUPER_ADMIN' || currentUser.role === 'THEATRE_ADMIN') {
          await Promise.all([
            refreshMovies(true),
            refreshTheatres(true),
            refreshShowtimes(true),
            refreshTheatreShows(true),
            refreshNews(true),
          ]);
        }
        await refreshBookings();
      }
      setAuthLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [refreshMovies, refreshTheatres, refreshShowtimes, refreshTheatreShows, refreshNews, refreshBookings]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.STATE, selectedState);
  }, [selectedState]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CITY, selectedCity);
  }, [selectedCity]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.DISTRICT, selectedDistrict);
  }, [selectedDistrict]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(reviews));
  }, [reviews]);

  const loginUser = useCallback(
    async (userData) => {
      setUser(userData);
      if (userData?.role === 'SUPER_ADMIN' || userData?.role === 'THEATRE_ADMIN') {
        await Promise.all([
          refreshMovies(true),
          refreshTheatres(true),
          refreshShowtimes(true),
          refreshTheatreShows(true),
          refreshNews(true),
        ]);
      }
      await refreshBookings();
    },
    [refreshBookings, refreshMovies, refreshTheatres, refreshShowtimes, refreshTheatreShows, refreshNews]
  );

  const logoutUser = useCallback(async () => {
    await cinemaService.logout();
    setUser(null);
    setBookings([]);
    await Promise.all([
      refreshMovies(false),
      refreshTheatres(false),
      refreshShowtimes(false),
      refreshTheatreShows(false),
      refreshNews(false),
    ]);
  }, [refreshMovies, refreshTheatres, refreshShowtimes, refreshTheatreShows, refreshNews]);

  const addBooking = (newBooking) => {
    setBookings((prev) => {
      const filtered = prev.filter((b) => b.id !== newBooking.id);
      return [newBooking, ...filtered];
    });
  };

  const addReview = (newReview) => {
    setReviews((prev) => [newReview, ...prev]);
  };

  const updateFoodQuantity = (foodId, delta) => {
    setFoodCart((prev) => {
      const nextQty = Math.max(0, (prev[foodId] || 0) + delta);
      if (nextQty === 0) {
        const copy = { ...prev };
        delete copy[foodId];
        return copy;
      }
      return { ...prev, [foodId]: nextQty };
    });
  };

  const clearFoodCart = () => setFoodCart({});

  const addDiscoveredTheatres = useCallback((placesList) => {
    setDiscoveredTheatres((prev) => {
      const seen = new Set(prev.map((t) => t.id));
      const merged = [...prev];
      for (const p of placesList) {
        if (!seen.has(p.id)) {
          seen.add(p.id);
          merged.push(p);
        }
      }
      return merged;
    });
  }, []);

  const publicDbTheatres = theatres.filter(
    (t) =>
      t.active !== false &&
      t.published !== false &&
      !['CLOSED', 'PERMANENTLY_CLOSED', 'INACTIVE'].includes(t.operatingStatus)
  );

  const allTheatres = [
    ...publicDbTheatres,
    ...discoveredTheatres.filter(
      (d) => !publicDbTheatres.some((t) => t.name.toLowerCase() === d.name.toLowerCase())
    ),
  ];

  const isAdmin = Boolean(
    user && (user.role === 'SUPER_ADMIN' || user.role === 'THEATRE_ADMIN')
  );

  return (
    <AppContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
        selectedState,
        setSelectedState,
        selectedCity,
        setSelectedCity,
        selectedDistrict,
        setSelectedDistrict,
        userCoords,
        setUserCoords,
        searchQuery,
        setSearchQuery,
        cityModalOpen,
        setCityModalOpen,
        sessionId,
        istDates,
        movies,
        setMovies,
        refreshMovies,
        theatres: allTheatres,
        dbTheatres: theatres,
        discoveredTheatres,
        addDiscoveredTheatres,
        refreshTheatres,
        showtimes,
        refreshShowtimes,
        theatreShows,
        refreshTheatreShows,
        news,
        refreshNews,
        user,
        authLoading,
        isAdmin,
        loginUser,
        logoutUser,
        bookings,
        addBooking,
        refreshBookings,
        reviews,
        addReview,
        bookingDraft,
        setBookingDraft,
        foodCart,
        updateFoodQuantity,
        clearFoodCart,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
