// Service abstraction layer for DR Bookings.
// Backed by Express + SQLite API for authentication, RBAC, atomic seat locking,
// transactional bookings, persistent media storage, IST showtime CRUD, news CRUD, and CSV registry.
// Easily pointed to a separate Java 21 + Spring Boot 3 REST backend via VITE_API_BASE_URL.

import {
  CITIES,
  DEFAULT_SCREEN_LAYOUT,
  FOOD_MENU,
  INITIAL_CINEMA_NEWS,
  MOVIES,
  SAMPLE_REVIEWS,
  SHOW_TIMES,
  THEATRES,
  getDynamicIstDates,
  isShowtimeExpiredIst,
  normalizeScreenLayout,
} from '../data/cinemaData';
import {
  SOUTH_INDIA_HUBS,
  SOUTH_INDIA_STATES,
  TAMIL_NADU_DISTRICTS,
} from '../data/tamilNaduDistricts';

export const API_CONFIG = {
  baseUrl: import.meta.env.VITE_API_BASE_URL || '/api',
  mode: 'EXPRESS_SQLITE_AUTH',
  currency: 'INR',
  timezone: 'Asia/Kolkata',
};

// In-memory session token (never stored in localStorage/sessionStorage for security)
let inMemoryAuthToken = '';

export function setInMemoryAuthToken(token) {
  inMemoryAuthToken = token ? String(token) : '';
}

async function apiFetch(url, options = {}) {
  const headers = {
    'X-Requested-With': 'XMLHttpRequest',
    ...(options.headers || {}),
  };
  if (inMemoryAuthToken) {
    headers.Authorization = `Bearer ${inMemoryAuthToken}`;
  }
  return fetch(url, {
    credentials: 'include',
    ...options,
    headers,
  });
}

export function getSeatPricing(basePrice = 160, seatingRows = null) {
  if (Array.isArray(seatingRows) && seatingRows.length > 0) {
    const map = {};
    for (const r of seatingRows) {
      const key = String(r.category || 'Regular').toLowerCase();
      if (!map[key]) map[key] = Number(r.price || basePrice);
    }
    return {
      regular: map.regular ?? basePrice,
      executive: map.executive ?? basePrice + 40,
      premium: map.premium ?? basePrice + 90,
      recliner: map.recliner ?? basePrice + 220,
    };
  }
  return {
    regular: basePrice,
    executive: basePrice + 40,
    premium: basePrice + 90,
    recliner: basePrice + 220,
  };
}

export function calculateDistanceKm(lat1, lng1, lat2, lng2) {
  if (
    !Number.isFinite(lat1) ||
    !Number.isFinite(lng1) ||
    !Number.isFinite(lat2) ||
    !Number.isFinite(lng2)
  ) {
    return null;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
}

export function formatIstDateObject(dateId) {
  const known = getDynamicIstDates(14).find((d) => d.id === dateId);
  if (known) return known;
  if (!dateId || !/^\d{4}-\d{2}-\d{2}$/.test(dateId)) {
    return getDynamicIstDates(1)[0];
  }
  const d = new Date(`${dateId}T00:00:00Z`);
  return {
    id: dateId,
    label: new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }).format(d),
    day: new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }).format(d),
    date: new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', timeZone: 'UTC' }).format(d),
    year: dateId.slice(0, 4),
  };
}

export const cinemaService = {
  getCities() {
    return CITIES;
  },

  getStates() {
    return SOUTH_INDIA_STATES;
  },

  getDistricts(state = 'Tamil Nadu') {
    if (!state || state === 'Tamil Nadu') return TAMIL_NADU_DISTRICTS;
    const seen = new Set();
    const list = [];
    for (const hub of SOUTH_INDIA_HUBS.filter((h) => h.state === state)) {
      if (!seen.has(hub.district)) {
        seen.add(hub.district);
        list.push({
          id: hub.district.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          name: hub.district,
          headquarters: hub.name,
          state: hub.state,
          lat: hub.lat,
          lng: hub.lng,
        });
      }
    }
    return list;
  },

  // ---------------- AUTHENTICATION ----------------
  async fetchCurrentUser() {
    try {
      const res = await apiFetch('/api/auth/me');
      if (!res.ok) return null;
      const data = await res.json();
      return data.user || null;
    } catch {
      return null;
    }
  },

  async fetchAdminStatus() {
    try {
      const res = await apiFetch('/api/auth/admin-status');
      if (!res.ok) return { adminConfigured: true, hasDbAdmin: true, envPasscodeActive: false };
      return await res.json();
    } catch {
      return { adminConfigured: true, hasDbAdmin: true, envPasscodeActive: false };
    }
  },

  async bootstrapAdmin(payload) {
    const res = await apiFetch('/api/auth/admin-bootstrap', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Admin setup failed');
    setInMemoryAuthToken(data.token);
    return data.user;
  },

  async registerCustomer(payload) {
    const res = await apiFetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Registration failed');
    setInMemoryAuthToken(data.token);
    return data.user;
  },

  async login(email, password) {
    const res = await apiFetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Sign in failed');
    setInMemoryAuthToken(data.token);
    return data.user;
  },

  async loginCustomerDemo() {
    const res = await apiFetch('/api/auth/customer-demo', {
      method: 'POST',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Customer demo sign in failed');
    setInMemoryAuthToken(data.token);
    return data.user;
  },

  async logout() {
    setInMemoryAuthToken('');
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore network failure on logout
    }
  },

  // ---------------- PUBLIC BROWSING ----------------
  async fetchMovies(includeInactive = false) {
    try {
      const qs = includeInactive ? '?includeInactive=1' : '';
      const res = await apiFetch(`/api/movies${qs}`);
      if (!res.ok) throw new Error('Failed to load movies');
      const data = await res.json();
      return Array.isArray(data.movies) ? data.movies : MOVIES;
    } catch {
      return MOVIES;
    }
  },

  async fetchTheatres(includeInactive = false) {
    try {
      const qs = includeInactive ? '?includeInactive=1' : '';
      const res = await apiFetch(`/api/theatres${qs}`);
      if (!res.ok) throw new Error('Failed to load theatres');
      const data = await res.json();
      return Array.isArray(data.theatres) ? data.theatres : THEATRES;
    } catch {
      return THEATRES;
    }
  },

  async fetchShowtimes(includeInactive = false) {
    try {
      const qs = includeInactive ? '?includeInactive=1' : '';
      const res = await apiFetch(`/api/showtimes${qs}`);
      if (!res.ok) throw new Error('Failed to load showtimes');
      const data = await res.json();
      return Array.isArray(data.showtimes) && data.showtimes.length > 0 ? data.showtimes : SHOW_TIMES;
    } catch {
      return SHOW_TIMES;
    }
  },

  async fetchTheatreShows(includeAll = false, { movieId = '', theatreId = '' } = {}) {
    try {
      const params = new URLSearchParams();
      if (includeAll) params.set('includeAll', '1');
      if (movieId) params.set('movieId', movieId);
      if (theatreId) params.set('theatreId', theatreId);
      const qs = params.toString() ? `?${params.toString()}` : '';
      const res = await apiFetch(`/api/theatre-shows${qs}`);
      if (!res.ok) throw new Error('Failed to load theatre shows');
      const data = await res.json();
      return Array.isArray(data.shows) ? data.shows : [];
    } catch {
      return [];
    }
  },

  async fetchNews(includeInactive = false) {
    try {
      const qs = includeInactive ? '?includeInactive=1' : '';
      const res = await apiFetch(`/api/news${qs}`);
      if (!res.ok) throw new Error('Failed to load cinema news');
      const data = await res.json();
      return Array.isArray(data.news) ? data.news : INITIAL_CINEMA_NEWS;
    } catch {
      return INITIAL_CINEMA_NEWS;
    }
  },

  async fetchShowSeats(showId) {
    const res = await apiFetch(`/api/shows/${encodeURIComponent(showId)}/seats`);
    if (!res.ok) throw new Error('Unable to fetch show seat status');
    return res.json();
  },

  async lockSeats(showId, sessionId, seats, screenId = '') {
    const res = await apiFetch(`/api/shows/${encodeURIComponent(showId)}/lock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, seats, screenId }),
    });
    const data = await res.json();
    if (!res.ok) {
      const error = new Error(data.error || 'Unable to lock selected seats');
      error.status = res.status;
      error.conflicts = data.conflicts || [];
      throw error;
    }
    return data;
  },

  async unlockSeats(showId, sessionId) {
    try {
      await apiFetch(`/api/shows/${encodeURIComponent(showId)}/unlock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      });
    } catch {
      // ignore unlock cleanup failures
    }
  },

  // ---------------- AUTHENTICATED CUSTOMER BOOKINGS ----------------
  async fetchBookings() {
    try {
      const res = await apiFetch('/api/bookings');
      if (!res.ok) return null;
      const data = await res.json();
      return Array.isArray(data.bookings) ? data.bookings : [];
    } catch {
      return null;
    }
  },

  async createBooking(payload) {
    const res = await apiFetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      const error = new Error(data.error || 'Booking failed');
      error.status = res.status;
      error.conflicts = data.conflicts || [];
      throw error;
    }
    return data.booking;
  },

  // ---------------- ADMIN-ONLY OPERATIONS ----------------
  async uploadMediaAdmin(dataUrl, name = 'media') {
    const res = await apiFetch('/api/admin/media', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataUrl, name }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to upload image');
    return data.url;
  },

  async fetchAdminOverview() {
    const res = await apiFetch('/api/admin/overview');
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Administrator access denied');
    return data;
  },

  async addMovieAdmin(moviePayload) {
    const res = await apiFetch('/api/admin/movies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(moviePayload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to add movie');
    return data.movie;
  },

  async updateMovieAdmin(movieId, payload) {
    const res = await apiFetch(`/api/admin/movies/${encodeURIComponent(movieId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update movie');
    return data.movie;
  },

  async deleteMovieAdmin(movieId) {
    const res = await apiFetch(`/api/admin/movies/${encodeURIComponent(movieId)}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to delete movie');
    return data;
  },

  async updateMoviePoster(movieId, posterImage) {
    const res = await apiFetch(`/api/admin/movies/${encodeURIComponent(movieId)}/poster`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ posterImage }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update poster');
    return data.movie;
  },

  async removeMoviePoster(movieId) {
    const res = await apiFetch(`/api/admin/movies/${encodeURIComponent(movieId)}/poster`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to remove poster');
    return data.movie;
  },

  async addTheatreAdmin(payload) {
    const res = await apiFetch('/api/admin/theatres', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to add theatre');
    return data.theatre;
  },

  async updateTheatreAdmin(theatreId, payload) {
    const res = await apiFetch(`/api/admin/theatres/${encodeURIComponent(theatreId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update theatre');
    return data.theatre;
  },

  async deleteTheatreAdmin(theatreId) {
    const res = await apiFetch(`/api/admin/theatres/${encodeURIComponent(theatreId)}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to delete theatre');
    return data;
  },

  async addScreenAdmin(theatreId, payload) {
    const res = await apiFetch(`/api/admin/theatres/${encodeURIComponent(theatreId)}/screens`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to save screen');
    return data.theatre;
  },

  async updateScreenAdmin(theatreId, screenId, payload) {
    const res = await apiFetch(
      `/api/admin/theatres/${encodeURIComponent(theatreId)}/screens/${encodeURIComponent(screenId)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update screen layout');
    return data.theatre;
  },

  async deleteScreenAdmin(theatreId, screenId) {
    const res = await apiFetch(
      `/api/admin/theatres/${encodeURIComponent(theatreId)}/screens/${encodeURIComponent(screenId)}`,
      { method: 'DELETE' }
    );
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to remove screen');
    return data.theatre;
  },

  async addShowtimeAdmin(payload) {
    const res = await apiFetch('/api/admin/shows', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to add showtime');
    return data.showtime;
  },

  async updateShowtimeAdmin(showtimeId, payload) {
    const res = await apiFetch(`/api/admin/shows/${encodeURIComponent(showtimeId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update showtime');
    return data.showtime;
  },

  async deleteShowtimeAdmin(showtimeId) {
    const res = await apiFetch(`/api/admin/shows/${encodeURIComponent(showtimeId)}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to delete showtime');
    return data;
  },

  async addTheatreShowAdmin(payload) {
    const res = await apiFetch('/api/admin/theatre-shows', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to schedule theatre showtime');
    return data.show;
  },

  async updateTheatreShowAdmin(id, payload) {
    const res = await apiFetch(`/api/admin/theatre-shows/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update theatre showtime');
    return data.show;
  },

  async deleteTheatreShowAdmin(id) {
    const res = await apiFetch(`/api/admin/theatre-shows/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to delete theatre showtime');
    return data;
  },

  async addNewsAdmin(payload) {
    const res = await apiFetch('/api/admin/news', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to add news item');
    return data.newsItem;
  },

  async updateNewsAdmin(id, payload) {
    const res = await apiFetch(`/api/admin/news/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to update news item');
    return data.newsItem;
  },

  async deleteNewsAdmin(id) {
    const res = await apiFetch(`/api/admin/news/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to delete news item');
    return data;
  },

  async importTheatresCsv(csvText) {
    const res = await apiFetch('/api/admin/theatres/import-csv', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csv: csvText }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to import CSV');
    return data;
  },

  async exportTheatresCsvAdmin() {
    const res = await apiFetch('/api/admin/theatres/export-csv');
    if (!res.ok) throw new Error('Failed to export theatres CSV');
    return res.text();
  },

  // ---------------- CLIENT FILTER & SHOWTIME HELPERS ----------------
  getMovies(
    { language = 'All', genre = 'All', search = '', status = 'ALL', releasingThisWeek = false } = {},
    sourceList = MOVIES
  ) {
    const query = search.trim().toLowerCase();
    return sourceList.filter((movie) => {
      if (movie.status === 'INACTIVE' || movie.published === false) return false;
      const langs = movie.languagesAvailable || [movie.language];
      const matchesLang =
        language === 'All' || movie.language === language || langs.includes(language);
      const matchesGenre = genre === 'All' || (movie.genres || []).includes(genre);
      const matchesStatus = status === 'ALL' || movie.status === status;
      const matchesWeek = !releasingThisWeek || Boolean(movie.releasingThisWeek);
      const matchesQuery =
        !query ||
        movie.title.toLowerCase().includes(query) ||
        (movie.director || '').toLowerCase().includes(query) ||
        (movie.cast || '').toLowerCase().includes(query) ||
        movie.language.toLowerCase().includes(query) ||
        (movie.genres || []).some((g) => g.toLowerCase().includes(query));
      return matchesLang && matchesGenre && matchesStatus && matchesWeek && matchesQuery;
    });
  },

  getMovieById(id, sourceList = MOVIES) {
    return sourceList.find((m) => m.id === id) || null;
  },

  getTheatres(
    { state = 'All', city = 'All', district = 'All', search = '', verification = 'ALL' } = {},
    sourceList = THEATRES
  ) {
    const query = search.trim().toLowerCase();
    return sourceList.filter((t) => {
      if (t.active === false || t.published === false) return false;
      if (['CLOSED', 'PERMANENTLY_CLOSED', 'INACTIVE'].includes(t.operatingStatus)) return false;

      const matchesState =
        state === 'All' || (t.state && t.state.toLowerCase() === state.toLowerCase());
      const matchesCity =
        city === 'All' ||
        (t.city && t.city.toLowerCase() === city.toLowerCase()) ||
        (t.district && t.district.toLowerCase() === city.toLowerCase());
      const matchesDistrict =
        district === 'All' || (t.district && t.district.toLowerCase() === district.toLowerCase());
      const matchesVerification =
        verification === 'ALL' || t.verificationStatus === verification;
      const matchesQuery =
        !query ||
        t.name.toLowerCase().includes(query) ||
        (t.area || '').toLowerCase().includes(query) ||
        (t.city || '').toLowerCase().includes(query) ||
        (t.district && t.district.toLowerCase().includes(query)) ||
        (t.state && t.state.toLowerCase().includes(query)) ||
        (t.pinCode && t.pinCode.toLowerCase().includes(query));
      return matchesState && matchesCity && matchesDistrict && matchesVerification && matchesQuery;
    });
  },

  getTheatreById(id, sourceList = THEATRES) {
    return sourceList.find((t) => t.id === id) || null;
  },

  getShowsForMovie(
    movieId,
    location = 'Chennai',
    dateId = getDynamicIstDates(1)[0].id,
    movieList = MOVIES,
    theatreList = THEATRES,
    _showtimeList = SHOW_TIMES,
    theatreShowsList = []
  ) {
    const normalized = String(location || 'All').toLowerCase();
    const movie = movieList.find((m) => m.id === movieId);
    if (!movie || movie.published === false || movie.status === 'INACTIVE') return [];

    const activeTheatres = theatreList.filter(
      (t) =>
        t.active !== false &&
        t.published !== false &&
        !['CLOSED', 'PERMANENTLY_CLOSED', 'INACTIVE'].includes(t.operatingStatus)
    );

    const theatreMap = new Map(activeTheatres.map((t) => [t.id, t]));

    // Filter real theatre_shows scheduled for this movie + IST date that have not expired in IST
    const validShows = (theatreShowsList || []).filter((s) => {
      if (s.movieId !== movieId) return false;
      if (s.dateId !== dateId && s.showDate !== dateId) return false;
      if (s.active === false || s.published === false) return false;
      if (!theatreMap.has(s.theatreId)) return false;
      if (isShowtimeExpiredIst(dateId, s.time)) return false;
      return true;
    });

    const groupedByTheatre = new Map();
    for (const s of validShows) {
      const theatre = theatreMap.get(s.theatreId);
      if (!theatre) continue;

      if (normalized !== 'all') {
        const matchesLoc =
          (theatre.city || '').toLowerCase() === normalized ||
          (theatre.district || '').toLowerCase() === normalized ||
          (theatre.state || '').toLowerCase() === normalized;
        if (!matchesLoc) continue;
      }

      if (!groupedByTheatre.has(theatre.id)) {
        groupedByTheatre.set(theatre.id, {
          theatre,
          dateId,
          movie,
          shows: [],
        });
      }

      const matchedScreen =
        theatre.screens?.find((sc) => sc.id === s.screenId || sc.name === s.screenName) ||
        theatre.screens?.[0];
      const layoutRows = normalizeScreenLayout(matchedScreen, s.ticketPrice || theatre.basePrice || 160);

      groupedByTheatre.get(theatre.id).shows.push({
        showId: s.id || s.showId,
        movieId: movie.id,
        theatreId: theatre.id,
        theatreName: theatre.name,
        city: theatre.city,
        screenId: s.screenId || matchedScreen?.id || '',
        screenName: s.screenName || matchedScreen?.name || 'Screen 1',
        dateId,
        time: s.time,
        format: s.format || matchedScreen?.format || '2D',
        filling: s.filling || 'Available',
        ticketPrice: Number(s.ticketPrice || theatre.basePrice || 160),
        seatingLayout: layoutRows,
        pricing: getSeatPricing(Number(s.ticketPrice || theatre.basePrice || 160), layoutRows),
      });
    }

    return Array.from(groupedByTheatre.values());
  },

  parseShowId(
    showId,
    movieList = MOVIES,
    theatreList = THEATRES,
    showtimeList = SHOW_TIMES,
    theatreShowsList = []
  ) {
    const slots = showtimeList && showtimeList.length > 0 ? showtimeList : SHOW_TIMES;
    const defaultDate = getDynamicIstDates(1)[0];
    if (!showId) return null;

    // 1. Direct match in real admin-scheduled `theatreShows`
    const directShow = (theatreShowsList || []).find(
      (s) => s.id === showId || s.showId === showId
    );
    if (directShow) {
      const movie = movieList.find((m) => m.id === directShow.movieId) || movieList[0] || MOVIES[0];
      const theatre = theatreList.find((t) => t.id === directShow.theatreId) || theatreList[0] || THEATRES[0];
      const screen =
        theatre.screens?.find(
          (sc) => sc.id === directShow.screenId || sc.name === directShow.screenName
        ) || theatre.screens?.[0] || { id: 'sc-1', name: directShow.screenName || 'Screen 1', seatingLayout: DEFAULT_SCREEN_LAYOUT };
      const layoutRows = normalizeScreenLayout(screen, directShow.ticketPrice || theatre.basePrice || 160);
      return {
        showId: directShow.id || showId,
        movie,
        theatre,
        screen,
        date: formatIstDateObject(directShow.dateId || directShow.showDate || defaultDate.id),
        slot: {
          id: directShow.id,
          time: directShow.time,
          format: directShow.format || screen.format || '2D',
          filling: directShow.filling || 'Available',
        },
        screenId: screen.id || directShow.screenId || '',
        screenName: directShow.screenName || screen.name || 'Screen 1',
        seatingLayout: layoutRows,
        pricing: getSeatPricing(directShow.ticketPrice || theatre.basePrice || 160, layoutRows),
      };
    }

    // 2. Legacy 4-part composite showId fallback (`movie__theatre__date__slot`)
    const parts = showId.split('__');
    if (parts.length !== 4) {
      const defaultTheatre = theatreList[0] || THEATRES[0];
      const screen = defaultTheatre.screens?.[0] || { id: 'sc-1', name: 'Screen 1', seatingLayout: DEFAULT_SCREEN_LAYOUT };
      const layoutRows = normalizeScreenLayout(screen, defaultTheatre.basePrice || 160);
      return {
        showId,
        movie: movieList[0] || MOVIES[0],
        theatre: defaultTheatre,
        screen,
        date: defaultDate,
        slot: slots[3] || slots[0],
        screenId: screen.id || '',
        screenName: screen.name || 'Screen 1',
        seatingLayout: layoutRows,
        pricing: getSeatPricing(defaultTheatre.basePrice || 160, layoutRows),
      };
    }

    const [movieId, theatreId, dateId, slotId] = parts;
    const movie = movieList.find((m) => m.id === movieId) || movieList[0] || MOVIES[0];
    const theatre = theatreList.find((t) => t.id === theatreId) || theatreList[0] || THEATRES[0];
    const screen = theatre.screens?.[0] || { id: 'sc-1', name: 'Screen 1', seatingLayout: DEFAULT_SCREEN_LAYOUT };
    const layoutRows = normalizeScreenLayout(screen, theatre.basePrice || 160);
    const date = formatIstDateObject(dateId);
    const slot = slots.find((s) => s.id === slotId) || slots[0];
    return {
      showId,
      movie,
      theatre,
      screen,
      date,
      slot,
      screenId: screen.id || '',
      screenName: screen.name || 'Screen 1',
      seatingLayout: layoutRows,
      pricing: getSeatPricing(theatre.basePrice || 160, layoutRows),
    };
  },

  getFoodMenu() {
    return FOOD_MENU;
  },

  getReviews() {
    return SAMPLE_REVIEWS;
  },
};
