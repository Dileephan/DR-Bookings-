import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Download,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  Plus,
  Power,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  FOOD_MENU,
  MOVIE_STATUSES,
  getDynamicIstDates,
  isShowtimeExpiredIst,
  normalizeScreenLayout,
} from '../../data/cinemaData';
import { SOUTH_INDIA_STATES, TAMIL_NADU_DISTRICTS } from '../../data/tamilNaduDistricts';
import { cinemaService, formatINR, getSeatPricing } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { useDocumentTitle } from '../../hooks/useCinemaHooks';
import MoviePoster from '../../components/MoviePoster';
import AdminLayout from './AdminLayout';

const SAMPLE_CSV_TEMPLATE = `name,city,district,state,area,pin_code,lat,lng,operator,screens_count,verification_status,google_maps_url
Inox National Mall,Chennai,Chennai,Tamil Nadu,"Virugambakkam, Chennai",600092,13.0531,80.1912,PVR INOX,5,VERIFIED,https://www.google.com/maps/search/?api=1&query=INOX+National+Virugambakkam+600092`;

const THEATRE_PAGE_SIZE = 40;

export default function AdminSectionPage({ section }) {
  const {
    bookings,
    movies,
    refreshMovies,
    dbTheatres,
    refreshTheatres,
    showtimes,
    refreshShowtimes,
    theatreShows,
    refreshTheatreShows,
    news,
    refreshNews,
    istDates,
  } = useApp();
  useDocumentTitle(`Admin · ${section}`);

  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [adminUsers, setAdminUsers] = useState([]);

  // ---------------- MOVIE CRUD STATES ----------------
  const [posterEdits, setPosterEdits] = useState({});
  const [editingMovieId, setEditingMovieId] = useState('');
  const [movieEditForm, setMovieEditForm] = useState({
    title: '',
    language: 'Tamil',
    duration: '2h 20m',
    releaseDate: '',
    status: 'NOW_SHOWING',
    director: '',
    cast: '',
    genres: '',
    formats: '',
    trailerUrl: '',
    synopsis: '',
    bannerImage: '',
    published: true,
    releasingThisWeek: false,
  });
  const [newMovie, setNewMovie] = useState({
    title: '',
    language: 'Tamil',
    director: '',
    cast: '',
    genres: 'Action, Drama',
    formats: '2D, 4K Dolby Atmos',
    duration: '2h 24m',
    certificate: 'UA 13+',
    releaseDate: '12 Dec 2026',
    trailerUrl: '',
    synopsis: '',
    posterImage: '',
    bannerImage: '',
    status: 'NOW_SHOWING',
    releasingThisWeek: false,
    published: true,
  });

  // ---------------- THEATRE & TFAPA REGISTRY STATES ----------------
  const [newTheatre, setNewTheatre] = useState({
    name: '',
    state: 'Tamil Nadu',
    city: 'Chennai',
    district: 'Chennai',
    area: '',
    pinCode: '',
    operator: 'Independent Theatre',
    basePrice: '180',
    description: '',
    amenities: '4K Laser, Dolby Atmos, Parking',
    image: '',
    operatingStatus: 'ACTIVE',
    verificationStatus: 'VERIFIED',
    published: true,
  });
  const [editingTheatreId, setEditingTheatreId] = useState('');
  const [theatreEditForm, setTheatreEditForm] = useState({
    name: '',
    state: 'Tamil Nadu',
    city: '',
    district: '',
    area: '',
    pinCode: '',
    operator: '',
    basePrice: '180',
    description: '',
    amenities: '',
    image: '',
    operatingStatus: 'ACTIVE',
    verificationStatus: 'VERIFIED',
    published: true,
  });
  const [theatreFilter, setTheatreFilter] = useState('ALL');
  const [theatreDistrictFilter, setTheatreDistrictFilter] = useState('ALL');
  const [theatreSearch, setTheatreSearch] = useState('');
  const [theatrePage, setTheatrePage] = useState(1);
  const [csvText, setCsvText] = useState('');
  const [csvStatus, setCsvStatus] = useState('');

  // ---------------- SCREEN & SEAT LAYOUT BUILDER STATES ----------------
  const [screenTheatreId, setScreenTheatreId] = useState('');
  const [screenTheatreSearch, setScreenTheatreSearch] = useState('');
  const [newScreen, setNewScreen] = useState({
    name: '',
    format: '4K Dolby Atmos',
    capacity: '92',
  });
  const [selectedScreenId, setSelectedScreenId] = useState('');
  const [layoutScreenName, setLayoutScreenName] = useState('');
  const [layoutScreenFormat, setLayoutScreenFormat] = useState('');
  const [layoutRows, setLayoutRows] = useState([]);

  // ---------------- THEATRE-SPECIFIC IST SHOWS + GLOBAL SLOTS ----------------
  const [newTheatreShow, setNewTheatreShow] = useState({
    theatreId: '',
    screenId: '',
    movieId: '',
    showDate: istDates?.[0]?.id || getDynamicIstDates(1)[0].id,
    time: '06:45 PM',
    format: '4K Dolby Atmos',
    ticketPrice: '180',
    filling: 'Available',
    published: true,
  });
  const [showFilterTheatre, setShowFilterTheatre] = useState('ALL');
  const [newShow, setNewShow] = useState({
    time: '',
    format: '4K Dolby Atmos',
    filling: 'Available',
  });
  const [editingShowId, setEditingShowId] = useState('');
  const [showEditForm, setShowEditForm] = useState({
    time: '',
    format: '',
    filling: 'Available',
  });

  // ---------------- TAMIL CINEMA NEWS STATES ----------------
  const [newNews, setNewNews] = useState({
    title: '',
    category: 'Release Date',
    movieTitle: '',
    publishedAt: new Date().toISOString().slice(0, 10),
    sourceName: 'DR Bookings Tamil Cinema Desk',
    sourceUrl: '',
    image: '',
    summary: '',
    published: true,
  });
  const [editingNewsId, setEditingNewsId] = useState('');
  const [newsEditForm, setNewsEditForm] = useState(null);

  const reloadAdminData = useCallback(async () => {
    try {
      const overview = await cinemaService.fetchAdminOverview();
      if (Array.isArray(overview.users)) {
        setAdminUsers(overview.users);
      }
      await Promise.all([
        refreshMovies(true),
        refreshTheatres(true),
        refreshShowtimes(true),
        refreshTheatreShows(true),
        refreshNews(true),
      ]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to fetch admin records.');
    }
  }, [refreshMovies, refreshTheatres, refreshShowtimes, refreshTheatreShows, refreshNews]);

  useEffect(() => {
    reloadAdminData();
  }, [reloadAdminData]);

  const publishedOrActiveTheatres = useMemo(() => {
    return [...dbTheatres].sort((a, b) => {
      if ((a.published ? 1 : 0) !== (b.published ? 1 : 0)) {
        return a.published ? -1 : 1;
      }
      return a.name.localeCompare(b.name);
    });
  }, [dbTheatres]);

  useEffect(() => {
    if (!screenTheatreId && publishedOrActiveTheatres.length > 0) {
      setScreenTheatreId(publishedOrActiveTheatres[0].id);
    }
  }, [publishedOrActiveTheatres, screenTheatreId]);

  useEffect(() => {
    if (!newTheatreShow.theatreId && publishedOrActiveTheatres.length > 0) {
      const t = publishedOrActiveTheatres[0];
      setNewTheatreShow((prev) => ({
        ...prev,
        theatreId: t.id,
        screenId: t.screens?.[0]?.id || '',
        ticketPrice: String(t.basePrice || 180),
      }));
    }
  }, [publishedOrActiveTheatres, newTheatreShow.theatreId]);

  useEffect(() => {
    if (!newTheatreShow.movieId && movies.length > 0) {
      const m = movies.find((item) => item.status !== 'INACTIVE') || movies[0];
      setNewTheatreShow((prev) => ({ ...prev, movieId: m.id }));
    }
  }, [movies, newTheatreShow.movieId]);

  const activeScreenTheatre = useMemo(
    () => dbTheatres.find((t) => t.id === screenTheatreId) || publishedOrActiveTheatres[0] || null,
    [dbTheatres, screenTheatreId, publishedOrActiveTheatres]
  );

  useEffect(() => {
    if (!activeScreenTheatre) {
      setSelectedScreenId('');
      setLayoutRows([]);
      return;
    }
    const screens = activeScreenTheatre.screens || [];
    const targetScreen = screens.find((s) => s.id === selectedScreenId) || screens[0];
    if (targetScreen) {
      setSelectedScreenId(targetScreen.id);
      setLayoutScreenName(targetScreen.name || 'Screen 1');
      setLayoutScreenFormat(targetScreen.format || '4K Dolby Atmos');
      setLayoutRows(normalizeScreenLayout(targetScreen, activeScreenTheatre.basePrice || 160));
    } else {
      setSelectedScreenId('');
      setLayoutRows([]);
    }
  }, [activeScreenTheatre, selectedScreenId]);

  const notify = (msg) => {
    setErrorMsg('');
    setStatusMsg(msg);
  };

  const notifyErr = (err, fallback) => {
    setStatusMsg('');
    setErrorMsg(err instanceof Error ? err.message : fallback);
  };

  const readFileAndUploadMedia = (file, hint, onUrl) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        try {
          const url = await cinemaService.uploadMediaAdmin(reader.result, hint);
          onUrl(url);
          notify('Image uploaded to persistent SQLite storage.');
        } catch (err) {
          notifyErr(err, 'Unable to upload image.');
        }
      }
    };
    reader.readAsDataURL(file);
  };

  // ---------------- MOVIE HANDLERS ----------------
  const handlePosterReplace = async (movieId, rawInput) => {
    try {
      await cinemaService.updateMoviePoster(movieId, rawInput);
      await refreshMovies(true);
      notify('Movie poster updated in SQLite.');
    } catch (err) {
      notifyErr(err, 'Unable to update poster.');
    }
  };

  const handlePosterRemove = async (movieId) => {
    try {
      await cinemaService.removeMoviePoster(movieId);
      await refreshMovies(true);
      notify('Movie poster removed; fallback card is now active.');
    } catch (err) {
      notifyErr(err, 'Unable to remove poster.');
    }
  };

  const handleFileToPoster = (movieId, file) => {
    readFileAndUploadMedia(file, `${movieId}-poster`, async (url) => {
      await handlePosterReplace(movieId, url);
    });
  };

  const handleAddMovie = async (e, publishOverride = null) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!newMovie.title.trim()) {
      setErrorMsg('Movie title is required.');
      return;
    }
    try {
      const shouldPublish = publishOverride !== null ? publishOverride : newMovie.published;
      await cinemaService.addMovieAdmin({
        ...newMovie,
        title: newMovie.title.trim(),
        director: newMovie.director.trim() || 'Tamil Cinema Unit',
        cast: newMovie.cast.trim() || 'Ensemble Cast',
        genres: newMovie.genres
          .split(',')
          .map((g) => g.trim())
          .filter(Boolean),
        formats: newMovie.formats
          .split(',')
          .map((f) => f.trim())
          .filter(Boolean),
        published: shouldPublish,
      });
      await refreshMovies(true);
      setNewMovie({
        title: '',
        language: 'Tamil',
        director: '',
        cast: '',
        genres: 'Action, Drama',
        formats: '2D, 4K Dolby Atmos',
        duration: '2h 24m',
        certificate: 'UA 13+',
        releaseDate: '12 Dec 2026',
        trailerUrl: '',
        synopsis: '',
        posterImage: '',
        bannerImage: '',
        status: 'NOW_SHOWING',
        releasingThisWeek: false,
        published: true,
      });
      notify(
        shouldPublish
          ? 'Added & published movie to customer storefront.'
          : 'Saved movie as Admin Draft (hidden from customers until published).'
      );
    } catch (err) {
      notifyErr(err, 'Failed to add movie.');
    }
  };

  const startEditMovie = (m) => {
    setEditingMovieId(m.id);
    setMovieEditForm({
      title: m.title,
      language: m.language,
      duration: m.duration || '2h 20m',
      releaseDate: m.releaseDate,
      status: m.status,
      director: m.director,
      cast: m.cast || '',
      genres: (m.genres || []).join(', '),
      formats: (m.formats || []).join(', '),
      trailerUrl: m.trailerUrl || '',
      synopsis: m.synopsis || '',
      bannerImage: m.bannerImage || '',
      published: m.published !== false,
      releasingThisWeek: Boolean(m.releasingThisWeek),
    });
  };

  const saveEditMovie = async (movieId) => {
    try {
      await cinemaService.updateMovieAdmin(movieId, {
        ...movieEditForm,
        genres: movieEditForm.genres
          .split(',')
          .map((g) => g.trim())
          .filter(Boolean),
        formats: movieEditForm.formats
          .split(',')
          .map((f) => f.trim())
          .filter(Boolean),
      });
      await refreshMovies(true);
      setEditingMovieId('');
      notify('Updated movie details.');
    } catch (err) {
      notifyErr(err, 'Failed to update movie.');
    }
  };

  const toggleMoviePublish = async (m) => {
    const nextPub = m.published === false;
    try {
      await cinemaService.updateMovieAdmin(m.id, { published: nextPub });
      await refreshMovies(true);
      notify(`${m.title} ${nextPub ? 'published live' : 'moved to draft'}.`);
    } catch (err) {
      notifyErr(err, 'Failed to update publish status.');
    }
  };

  const toggleMovieStatus = async (m) => {
    const nextStatus = m.status === 'INACTIVE' ? 'NOW_SHOWING' : 'INACTIVE';
    try {
      await cinemaService.updateMovieAdmin(m.id, { status: nextStatus });
      await refreshMovies(true);
      notify(`${m.title} marked ${nextStatus}.`);
    } catch (err) {
      notifyErr(err, 'Failed to update movie status.');
    }
  };

  const handleDeleteMovie = async (m) => {
    try {
      await cinemaService.deleteMovieAdmin(m.id);
      await refreshMovies(true);
      await refreshTheatreShows(true);
      notify(`Deleted movie "${m.title}" (past booking receipts preserved).`);
    } catch (err) {
      notifyErr(err, 'Failed to delete movie.');
    }
  };

  // ---------------- THEATRE & SCREEN HANDLERS ----------------
  const handleAddTheatre = async (e, publishOverride = null) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!newTheatre.name.trim() || !newTheatre.district.trim()) {
      setErrorMsg('Theatre name and district are required.');
      return;
    }
    try {
      const shouldPublish = publishOverride !== null ? publishOverride : newTheatre.published;
      await cinemaService.addTheatreAdmin({
        ...newTheatre,
        basePrice: Number(newTheatre.basePrice) || 180,
        amenities: newTheatre.amenities
          .split(',')
          .map((a) => a.trim())
          .filter(Boolean),
        published: shouldPublish,
      });
      await refreshTheatres(true);
      setNewTheatre({
        name: '',
        state: 'Tamil Nadu',
        city: 'Chennai',
        district: 'Chennai',
        area: '',
        pinCode: '',
        operator: 'Independent Theatre',
        basePrice: '180',
        description: '',
        amenities: '4K Laser, Dolby Atmos, Parking',
        image: '',
        operatingStatus: 'ACTIVE',
        verificationStatus: 'VERIFIED',
        published: true,
      });
      notify(
        shouldPublish
          ? 'Theatre created and published live in DR Bookings.'
          : 'Theatre saved as Draft in Admin Registry.'
      );
    } catch (err) {
      notifyErr(err, 'Failed to add theatre.');
    }
  };

  const startEditTheatre = (t) => {
    setEditingTheatreId(t.id);
    setTheatreEditForm({
      name: t.name,
      state: t.state || 'Tamil Nadu',
      city: t.city,
      district: t.district || t.city,
      area: t.area || '',
      pinCode: t.pinCode || '',
      operator: t.operator || '',
      basePrice: String(t.basePrice || 180),
      description: t.description || '',
      amenities: Array.isArray(t.amenities) ? t.amenities.join(', ') : '',
      image: t.image || '',
      operatingStatus: t.operatingStatus || 'ACTIVE',
      verificationStatus: t.verificationStatus || 'VERIFIED',
      published: t.published !== false,
    });
  };

  const saveEditTheatre = async (theatreId) => {
    try {
      await cinemaService.updateTheatreAdmin(theatreId, {
        ...theatreEditForm,
        basePrice: Number(theatreEditForm.basePrice) || 180,
        amenities: theatreEditForm.amenities
          .split(',')
          .map((a) => a.trim())
          .filter(Boolean),
      });
      await refreshTheatres(true);
      setEditingTheatreId('');
      notify('Updated theatre information in SQLite.');
    } catch (err) {
      notifyErr(err, 'Failed to update theatre.');
    }
  };

  const quickVerifyAndPublish = async (t) => {
    try {
      await cinemaService.updateTheatreAdmin(t.id, {
        verificationStatus: 'VERIFIED',
        operatingStatus: 'ACTIVE',
        active: true,
        published: true,
      });
      await refreshTheatres(true);
      notify(`Verified & published "${t.name}" to customer listings.`);
    } catch (err) {
      notifyErr(err, 'Failed to publish theatre.');
    }
  };

  const toggleTheatrePublish = async (t) => {
    const nextPub = !t.published;
    try {
      await cinemaService.updateTheatreAdmin(t.id, { published: nextPub });
      await refreshTheatres(true);
      notify(`"${t.name}" ${nextPub ? 'published live' : 'unpublished to draft'}.`);
    } catch (err) {
      notifyErr(err, 'Failed to toggle publish state.');
    }
  };

  const toggleTheatreActive = async (t) => {
    try {
      await cinemaService.updateTheatreAdmin(t.id, {
        active: !t.active,
        operatingStatus: t.active ? 'CLOSED' : 'ACTIVE',
      });
      await refreshTheatres(true);
      notify(`${t.name} ${t.active ? 'deactivated / closed' : 'activated'}.`);
    } catch (err) {
      notifyErr(err, 'Failed to change theatre status.');
    }
  };

  const handleDeleteTheatre = async (t) => {
    try {
      await cinemaService.deleteTheatreAdmin(t.id);
      await refreshTheatres(true);
      await refreshTheatreShows(true);
      notify(`Deleted theatre "${t.name}" (past booking receipts preserved).`);
    } catch (err) {
      notifyErr(err, 'Failed to delete theatre.');
    }
  };

  const handleAddScreen = async (e) => {
    e.preventDefault();
    if (!screenTheatreId || !newScreen.name.trim()) return;
    try {
      const updatedTheatre = await cinemaService.addScreenAdmin(screenTheatreId, {
        name: newScreen.name.trim(),
        format: newScreen.format.trim() || '4K Dolby Atmos',
        capacity: Number(newScreen.capacity) || 92,
      });
      await refreshTheatres(true);
      setNewScreen({ name: '', format: '4K Dolby Atmos', capacity: '92' });
      const createdScreen = updatedTheatre.screens?.[updatedTheatre.screens.length - 1];
      if (createdScreen) setSelectedScreenId(createdScreen.id);
      notify('Screen added to theatre. You can customize rows & seats below.');
    } catch (err) {
      notifyErr(err, 'Failed to add screen.');
    }
  };

  const handleDeleteScreen = async (theatreId, screenId) => {
    try {
      await cinemaService.deleteScreenAdmin(theatreId, screenId);
      await refreshTheatres(true);
      if (selectedScreenId === screenId) setSelectedScreenId('');
      notify('Removed screen from theatre.');
    } catch (err) {
      notifyErr(err, 'Failed to remove screen.');
    }
  };

  // ---------------- SCREEN SEAT BUILDER HANDLERS ----------------
  const updateBuilderRow = (idx, field, value) => {
    setLayoutRows((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const updated = { ...row, [field]: value };
        if (field === 'rowLabel') {
          updated.row = String(value).toUpperCase().slice(0, 3);
          updated.rowLabel = updated.row;
        }
        if (field === 'seatCount') {
          const count = Math.max(4, Math.min(20, Number(value) || 8));
          updated.seatCount = count;
          updated.count = count;
          updated.aisleAfter = Math.min(updated.aisleAfter, count);
        }
        return updated;
      })
    );
  };

  const toggleBuilderSeatDisabled = (rowIdx, seatCode) => {
    setLayoutRows((prev) =>
      prev.map((row, i) => {
        if (i !== rowIdx) return row;
        const set = new Set(row.disabledSeats || []);
        if (set.has(seatCode)) set.delete(seatCode);
        else set.add(seatCode);
        return { ...row, disabledSeats: Array.from(set) };
      })
    );
  };

  const addBuilderRow = () => {
    setLayoutRows((prev) => {
      const nextCode = String.fromCharCode(65 + Math.min(25, prev.length));
      return [
        {
          row: nextCode,
          rowLabel: nextCode,
          category: 'Executive',
          count: 10,
          seatCount: 10,
          aisleAfter: 5,
          price: (activeScreenTheatre?.basePrice || 160) + 40,
          priceDelta: 40,
          disabledSeats: [],
        },
        ...prev,
      ];
    });
  };

  const removeBuilderRow = (idx) => {
    if (layoutRows.length <= 1) return;
    setLayoutRows((prev) => prev.filter((_, i) => i !== idx));
  };

  const saveScreenLayout = async () => {
    if (!activeScreenTheatre || !selectedScreenId) return;
    try {
      await cinemaService.updateScreenAdmin(activeScreenTheatre.id, selectedScreenId, {
        name: layoutScreenName.trim() || 'Screen 1',
        format: layoutScreenFormat.trim() || '4K Dolby Atmos',
        seatingLayout: { rows: layoutRows },
      });
      await refreshTheatres(true);
      notify('Saved custom screen seat layout, pricing, and unavailable seats to SQLite.');
    } catch (err) {
      notifyErr(err, 'Failed to save screen seat layout.');
    }
  };

  // ---------------- CSV HANDLERS ----------------
  const handleCsvFileUpload = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setCsvText(reader.result);
    };
    reader.readAsText(file);
  };

  const handleCsvImport = async () => {
    if (!csvText.trim()) {
      setCsvStatus('Paste CSV rows or upload a CSV file first.');
      return;
    }
    setCsvStatus('Importing verified theatre records...');
    try {
      const res = await cinemaService.importTheatresCsv(csvText);
      await refreshTheatres(true);
      setCsvStatus(
        `Import complete: ${res.inserted} theatres added, ${res.skipped} duplicate/invalid rows skipped.`
      );
    } catch (err) {
      setCsvStatus(err instanceof Error ? err.message : 'CSV import failed.');
    }
  };

  const handleExportCsv = async () => {
    try {
      const csv = await cinemaService.exportTheatresCsvAdmin();
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'dr-bookings-theatres-registry.csv';
      a.click();
      URL.revokeObjectURL(url);
      notify('Exported theatre registry CSV.');
    } catch (err) {
      notifyErr(err, 'Failed to export CSV.');
    }
  };

  // ---------------- THEATRE SHOWTIME & GLOBAL SLOT HANDLERS ----------------
  const handleScheduleTheatreShow = async (e) => {
    e.preventDefault();
    if (!newTheatreShow.theatreId || !newTheatreShow.movieId || !newTheatreShow.showDate || !newTheatreShow.time.trim()) {
      setErrorMsg('Theatre, movie, IST date, and IST time are required.');
      return;
    }
    try {
      const selectedMovie = movies.find((m) => m.id === newTheatreShow.movieId);
      await cinemaService.addTheatreShowAdmin({
        ...newTheatreShow,
        language: selectedMovie?.language || 'Tamil',
        ticketPrice: Number(newTheatreShow.ticketPrice) || 180,
      });
      await refreshTheatreShows(true);
      notify('Scheduled theatre showtime in SQLite (IST).');
    } catch (err) {
      notifyErr(err, 'Failed to schedule theatre showtime.');
    }
  };

  const toggleTheatreShowPublished = async (s) => {
    try {
      await cinemaService.updateTheatreShowAdmin(s.id, { published: !s.published });
      await refreshTheatreShows(true);
      notify(`Showtime ${s.time} on ${s.showDate} ${s.published ? 'unpublished' : 'published'}.`);
    } catch (err) {
      notifyErr(err, 'Failed to update theatre show.');
    }
  };

  const handleDeleteTheatreShow = async (s) => {
    try {
      await cinemaService.deleteTheatreShowAdmin(s.id);
      await refreshTheatreShows(true);
      notify(`Deleted scheduled showtime ${s.time} (${s.showDate}).`);
    } catch (err) {
      notifyErr(err, 'Failed to delete scheduled showtime.');
    }
  };

  const handleAddShow = async (e) => {
    e.preventDefault();
    if (!newShow.time.trim()) return;
    try {
      await cinemaService.addShowtimeAdmin(newShow);
      await refreshShowtimes(true);
      setNewShow({ time: '', format: '4K Dolby Atmos', filling: 'Available' });
      notify('Added new IST showtime slot.');
    } catch (err) {
      notifyErr(err, 'Failed to add showtime.');
    }
  };

  const startEditShow = (s) => {
    setEditingShowId(s.id);
    setShowEditForm({
      time: s.time,
      format: s.format,
      filling: s.filling || 'Available',
    });
  };

  const saveEditShow = async (showId) => {
    try {
      await cinemaService.updateShowtimeAdmin(showId, showEditForm);
      await refreshShowtimes(true);
      setEditingShowId('');
      notify('Updated showtime slot.');
    } catch (err) {
      notifyErr(err, 'Failed to update showtime.');
    }
  };

  const toggleShowActive = async (s) => {
    try {
      await cinemaService.updateShowtimeAdmin(s.id, { active: !s.active });
      await refreshShowtimes(true);
      notify(`Showtime ${s.time} ${s.active ? 'deactivated' : 'activated'}.`);
    } catch (err) {
      notifyErr(err, 'Failed to toggle showtime.');
    }
  };

  const handleDeleteShow = async (s) => {
    try {
      await cinemaService.deleteShowtimeAdmin(s.id);
      await refreshShowtimes(true);
      notify(`Deleted showtime ${s.time}.`);
    } catch (err) {
      notifyErr(err, 'Failed to delete showtime.');
    }
  };

  // ---------------- TAMIL CINEMA NEWS HANDLERS ----------------
  const handleAddNews = async (e, publishOverride = null) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!newNews.title.trim() || !newNews.summary.trim()) {
      setErrorMsg('Headline title and summary are required.');
      return;
    }
    try {
      const shouldPublish = publishOverride !== null ? publishOverride : newNews.published;
      await cinemaService.addNewsAdmin({ ...newNews, published: shouldPublish });
      await refreshNews(true);
      setNewNews({
        title: '',
        category: 'Release Date',
        movieTitle: '',
        publishedAt: new Date().toISOString().slice(0, 10),
        sourceName: 'DR Bookings Tamil Cinema Desk',
        sourceUrl: '',
        image: '',
        summary: '',
        published: true,
      });
      notify(shouldPublish ? 'Published Tamil cinema news update.' : 'Saved news update as draft.');
    } catch (err) {
      notifyErr(err, 'Failed to create news update.');
    }
  };

  const saveEditNews = async () => {
    if (!editingNewsId || !newsEditForm) return;
    try {
      await cinemaService.updateNewsAdmin(editingNewsId, newsEditForm);
      await refreshNews(true);
      setEditingNewsId('');
      setNewsEditForm(null);
      notify('Updated cinema news item.');
    } catch (err) {
      notifyErr(err, 'Failed to update news item.');
    }
  };

  const toggleNewsPublished = async (item) => {
    try {
      await cinemaService.updateNewsAdmin(item.id, { published: !item.published });
      await refreshNews(true);
      notify(`"${item.title}" ${item.published ? 'moved to draft' : 'published live'}.`);
    } catch (err) {
      notifyErr(err, 'Failed to toggle news publish state.');
    }
  };

  const handleDeleteNews = async (item) => {
    try {
      await cinemaService.deleteNewsAdmin(item.id);
      await refreshNews(true);
      notify('Deleted news entry.');
    } catch (err) {
      notifyErr(err, 'Failed to delete news entry.');
    }
  };

  const meta = {
    movies: {
      title: 'Movies, Posters & Release Statuses',
      subtitle:
        'Full movie CRUD with image uploads, cast, trailers, release status, and Draft vs Publish control.',
    },
    theatres: {
      title: 'South India Theatre Registry & TFAPA Master List',
      subtitle:
        'Manage live theatres, upload venue photos, verify & publish TFAPA imported Tamil Nadu venues, or import/export CSV.',
    },
    screens: {
      title: 'Screens & Interactive Seat Layout Builder',
      subtitle:
        'Configure screens per venue, customize row counts, tier prices (₹), aisles, and disable broken/unavailable seats.',
    },
    seats: {
      title: 'Seat Category Architecture',
      subtitle: 'Dynamic screen-based seating synchronized live between 2D map and 3D auditorium view.',
    },
    shows: {
      title: 'Theatre-Specific IST Showtimes',
      subtitle:
        'Schedule shows by Theatre -> Screen -> Movie -> IST Date & Time (Asia/Kolkata). Past IST slots auto-expire.',
    },
    news: {
      title: 'Tamil Cinema News & Updates',
      subtitle:
        'Publish official release dates, trailer drops, first-looks, audio launches, and schedule announcements.',
    },
    bookings: {
      title: 'Booking Management',
      subtitle: 'Confirmed DR Bookings reservations persisted in SQLite with seat lock protection.',
    },
    pricing: {
      title: 'Pricing Management',
      subtitle: 'Ticket tier pricing structure in Indian Rupees (₹).',
    },
    food: {
      title: 'Food & Beverage Management',
      subtitle: 'Theatre snacks, combos, and pricing menu.',
    },
    users: {
      title: 'User & Role Management',
      subtitle: 'Verified accounts registered in SQLite with server-enforced RBAC roles.',
    },
    reports: {
      title: 'Platform Reports',
      subtitle: 'Catalog metrics, district coverage, TFAPA verification count, and occupancy summaries.',
    },
  }[section] || { title: 'Admin Management', subtitle: 'DR Bookings operations' };

  const verifiedCount = dbTheatres.filter((t) => t.verificationStatus === 'VERIFIED').length;
  const publishedTheatreCount = dbTheatres.filter(
    (t) => t.active !== false && t.published !== false
  ).length;
  const tfapaDraftCount = dbTheatres.filter(
    (t) => t.verificationStatus === 'HISTORICAL_IMPORTED' && t.published === false
  ).length;

  const filteredTheatres = useMemo(() => {
    const q = theatreSearch.trim().toLowerCase();
    return dbTheatres.filter((t) => {
      if (theatreFilter === 'PUBLISHED' && (t.published === false || t.active === false)) return false;
      if (theatreFilter === 'DRAFT' && t.published !== false) return false;
      if (theatreFilter === 'HISTORICAL_IMPORTED' && t.verificationStatus !== 'HISTORICAL_IMPORTED') return false;
      if (theatreFilter === 'VERIFIED' && t.verificationStatus !== 'VERIFIED') return false;
      if (theatreFilter === 'CLOSED' && t.operatingStatus !== 'CLOSED' && t.active !== false) return false;
      if (
        theatreDistrictFilter !== 'ALL' &&
        (t.district || '').toLowerCase() !== theatreDistrictFilter.toLowerCase()
      ) {
        return false;
      }
      if (
        q &&
        !t.name.toLowerCase().includes(q) &&
        !(t.city || '').toLowerCase().includes(q) &&
        !(t.district || '').toLowerCase().includes(q) &&
        !(t.pinCode || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [dbTheatres, theatreFilter, theatreDistrictFilter, theatreSearch]);

  const totalTheatrePages = Math.max(1, Math.ceil(filteredTheatres.length / THEATRE_PAGE_SIZE));
  const currentTheatrePage = Math.min(theatrePage, totalTheatrePages);
  const pagedTheatres = filteredTheatres.slice(
    (currentTheatrePage - 1) * THEATRE_PAGE_SIZE,
    currentTheatrePage * THEATRE_PAGE_SIZE
  );

  const selectedShowTheatre = useMemo(
    () => dbTheatres.find((t) => t.id === newTheatreShow.theatreId) || null,
    [dbTheatres, newTheatreShow.theatreId]
  );

  const filteredTheatreShows = useMemo(() => {
    if (showFilterTheatre === 'ALL') return theatreShows;
    return theatreShows.filter((s) => s.theatreId === showFilterTheatre);
  }, [theatreShows, showFilterTheatre]);

  return (
    <AdminLayout title={meta.title} subtitle={meta.subtitle}>
      <div className="space-y-6">
        {(statusMsg || errorMsg) && (
          <div
            role={errorMsg ? 'alert' : 'status'}
            className={`rounded-lg border px-4 py-2.5 text-xs font-medium ${
              errorMsg
                ? 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300'
                : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
            }`}
          >
            {errorMsg || statusMsg}
          </div>
        )}

        {/* ==================== MOVIES SECTION ==================== */}
        {section === 'movies' && (
          <>
            <form
              onSubmit={(e) => handleAddMovie(e, null)}
              className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800/80 dark:bg-[#141416]"
            >
              <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-white">
                Add New Movie (SQLite + Persistent Media Storage)
              </h2>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <input
                  type="text"
                  value={newMovie.title}
                  onChange={(e) => setNewMovie((m) => ({ ...m, title: e.target.value }))}
                  placeholder="Movie Title *"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
                <select
                  value={newMovie.language}
                  onChange={(e) => setNewMovie((m) => ({ ...m, language: e.target.value }))}
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                >
                  {['Tamil', 'Telugu', 'Malayalam', 'Hindi', 'Kannada', 'English'].map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
                <select
                  value={newMovie.status}
                  onChange={(e) => setNewMovie((m) => ({ ...m, status: e.target.value }))}
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                >
                  {MOVIE_STATUSES.map((st) => (
                    <option key={st.value} value={st.value}>
                      {st.label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newMovie.releaseDate}
                  onChange={(e) => setNewMovie((m) => ({ ...m, releaseDate: e.target.value }))}
                  placeholder="Release Date (e.g. 12 Dec 2026)"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
                <input
                  type="text"
                  value={newMovie.director}
                  onChange={(e) => setNewMovie((m) => ({ ...m, director: e.target.value }))}
                  placeholder="Director"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
                <input
                  type="text"
                  value={newMovie.cast}
                  onChange={(e) => setNewMovie((m) => ({ ...m, cast: e.target.value }))}
                  placeholder="Cast (comma-separated)"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
                <input
                  type="text"
                  value={newMovie.genres}
                  onChange={(e) => setNewMovie((m) => ({ ...m, genres: e.target.value }))}
                  placeholder="Genres (e.g. Action, Thriller)"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
                <input
                  type="text"
                  value={newMovie.formats}
                  onChange={(e) => setNewMovie((m) => ({ ...m, formats: e.target.value }))}
                  placeholder="Formats (e.g. 2D, 4K Atmos)"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newMovie.posterImage}
                    onChange={(e) => setNewMovie((m) => ({ ...m, posterImage: e.target.value }))}
                    placeholder="Poster image URL or upload file"
                    className="flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-700 hover:border-[#E50914] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200">
                    <ImagePlus className="h-3.5 w-3.5 text-[#E50914]" />
                    <span>Poster</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={(e) =>
                        readFileAndUploadMedia(e.target.files?.[0], 'movie-poster', (url) =>
                          setNewMovie((m) => ({ ...m, posterImage: url }))
                        )
                      }
                    />
                  </label>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newMovie.bannerImage}
                    onChange={(e) => setNewMovie((m) => ({ ...m, bannerImage: e.target.value }))}
                    placeholder="Banner image URL or upload file"
                    className="flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-700 hover:border-[#E50914] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200">
                    <ImagePlus className="h-3.5 w-3.5 text-[#E50914]" />
                    <span>Banner</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={(e) =>
                        readFileAndUploadMedia(e.target.files?.[0], 'movie-banner', (url) =>
                          setNewMovie((m) => ({ ...m, bannerImage: url }))
                        )
                      }
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={newMovie.trailerUrl}
                  onChange={(e) => setNewMovie((m) => ({ ...m, trailerUrl: e.target.value }))}
                  placeholder="Trailer URL (YouTube)"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
                <input
                  type="text"
                  value={newMovie.synopsis}
                  onChange={(e) => setNewMovie((m) => ({ ...m, synopsis: e.target.value }))}
                  placeholder="Synopsis / Plot summary"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300">
                  <input
                    type="checkbox"
                    checked={newMovie.releasingThisWeek}
                    onChange={(e) =>
                      setNewMovie((m) => ({ ...m, releasingThisWeek: e.target.checked }))
                    }
                    className="h-4 w-4 accent-[#E50914]"
                  />
                  <span>Highlight in &quot;Movies Releasing This Week&quot;</span>
                </label>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleAddMovie(null, false)}
                    className="cursor-pointer rounded-md border border-zinc-300 bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                  >
                    Save as Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddMovie(null, true)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#E50914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B20710]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Publish Movie</span>
                  </button>
                </div>
              </div>
            </form>

            {/* Movie Catalog Table */}
            <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800/80 dark:bg-[#141416]">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-800 dark:bg-[#0D0D10] dark:text-zinc-400">
                    <tr>
                      <th className="px-4 py-3 font-medium">Poster</th>
                      <th className="px-4 py-3 font-medium">Title &amp; Details</th>
                      <th className="px-4 py-3 font-medium">Visibility / Status</th>
                      <th className="px-4 py-3 font-medium">Poster URL / Upload</th>
                      <th className="px-4 py-3 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 text-zinc-800 dark:divide-zinc-800/70 dark:text-zinc-200">
                    {movies.map((m) => {
                      const isEditing = editingMovieId === m.id;
                      return (
                        <tr key={m.id}>
                          <td className="px-4 py-3">
                            <div className="w-12 aspect-[2/3] overflow-hidden rounded border border-zinc-200 dark:border-zinc-800">
                              <MoviePoster movie={m} className="h-full w-full rounded" />
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            {isEditing ? (
                              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                                <input
                                  type="text"
                                  value={movieEditForm.title}
                                  onChange={(e) =>
                                    setMovieEditForm((f) => ({ ...f, title: e.target.value }))
                                  }
                                  placeholder="Title"
                                  className="rounded border border-zinc-300 bg-zinc-50 px-2 py-1 text-xs dark:border-zinc-700 dark:bg-[#09090B]"
                                />
                                <input
                                  type="text"
                                  value={movieEditForm.director}
                                  onChange={(e) =>
                                    setMovieEditForm((f) => ({ ...f, director: e.target.value }))
                                  }
                                  placeholder="Director"
                                  className="rounded border border-zinc-300 bg-zinc-50 px-2 py-1 text-xs dark:border-zinc-700 dark:bg-[#09090B]"
                                />
                                <input
                                  type="text"
                                  value={movieEditForm.language}
                                  onChange={(e) =>
                                    setMovieEditForm((f) => ({ ...f, language: e.target.value }))
                                  }
                                  placeholder="Language"
                                  className="rounded border border-zinc-300 bg-zinc-50 px-2 py-1 text-xs dark:border-zinc-700 dark:bg-[#09090B]"
                                />
                                <input
                                  type="text"
                                  value={movieEditForm.releaseDate}
                                  onChange={(e) =>
                                    setMovieEditForm((f) => ({ ...f, releaseDate: e.target.value }))
                                  }
                                  placeholder="Release Date"
                                  className="rounded border border-zinc-300 bg-zinc-50 px-2 py-1 text-xs dark:border-zinc-700 dark:bg-[#09090B]"
                                />
                                <select
                                  value={movieEditForm.status}
                                  onChange={(e) =>
                                    setMovieEditForm((f) => ({ ...f, status: e.target.value }))
                                  }
                                  className="rounded border border-zinc-300 bg-zinc-50 px-2 py-1 text-xs dark:border-zinc-700 dark:bg-[#09090B]"
                                >
                                  {MOVIE_STATUSES.map((st) => (
                                    <option key={st.value} value={st.value}>
                                      {st.label}
                                    </option>
                                  ))}
                                </select>
                                <input
                                  type="text"
                                  value={movieEditForm.cast}
                                  onChange={(e) =>
                                    setMovieEditForm((f) => ({ ...f, cast: e.target.value }))
                                  }
                                  placeholder="Cast"
                                  className="rounded border border-zinc-300 bg-zinc-50 px-2 py-1 text-xs dark:border-zinc-700 dark:bg-[#09090B]"
                                />
                                <input
                                  type="text"
                                  value={movieEditForm.bannerImage}
                                  onChange={(e) =>
                                    setMovieEditForm((f) => ({ ...f, bannerImage: e.target.value }))
                                  }
                                  placeholder="Banner Image URL"
                                  className="col-span-full rounded border border-zinc-300 bg-zinc-50 px-2 py-1 text-xs dark:border-zinc-700 dark:bg-[#09090B]"
                                />
                                <label className="col-span-full flex items-center gap-2 text-[11px]">
                                  <input
                                    type="checkbox"
                                    checked={movieEditForm.releasingThisWeek}
                                    onChange={(e) =>
                                      setMovieEditForm((f) => ({
                                        ...f,
                                        releasingThisWeek: e.target.checked,
                                      }))
                                    }
                                    className="accent-[#E50914]"
                                  />
                                  <span>Releasing This Week</span>
                                </label>
                              </div>
                            ) : (
                              <>
                                <Link
                                  to={`/movies/${m.id}`}
                                  className="font-semibold text-zinc-950 hover:text-[#E50914] dark:text-white"
                                >
                                  {m.title}
                                </Link>
                                <div className="mt-0.5 text-[11px] text-zinc-500">
                                  {m.language} · {m.duration} · {m.releaseDate} · Dir. {m.director}
                                </div>
                              </>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap gap-1">
                              <span
                                className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                                  m.published === false
                                    ? 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                                    : 'bg-blue-500/15 text-blue-700 dark:text-blue-300'
                                }`}
                              >
                                {m.published === false ? 'DRAFT' : 'PUBLISHED'}
                              </span>
                              <span
                                className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                                  m.status === 'INACTIVE' || m.status === 'POSTPONED'
                                    ? 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-400'
                                    : m.status === 'UPCOMING' || m.status === 'ADVANCE_BOOKING'
                                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                    : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                }`}
                              >
                                {m.status}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center">
                              <input
                                type="text"
                                value={posterEdits[m.id] ?? m.posterImage ?? ''}
                                onChange={(e) =>
                                  setPosterEdits((prev) => ({ ...prev, [m.id]: e.target.value }))
                                }
                                placeholder="/api/media/..."
                                className="w-32 rounded border border-zinc-200 bg-zinc-50 px-2 py-1 text-[11px] text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                              />
                              <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-zinc-200 bg-zinc-50 px-2 py-1 text-[11px] font-medium text-zinc-700 hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200">
                                <ImagePlus className="h-3 w-3 text-[#E50914]" />
                                <span>Upload</span>
                                <input
                                  type="file"
                                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                                  className="sr-only"
                                  onChange={(e) => handleFileToPoster(m.id, e.target.files?.[0])}
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() =>
                                  handlePosterReplace(m.id, posterEdits[m.id] ?? m.posterImage ?? '')
                                }
                                className="cursor-pointer rounded bg-zinc-900 px-2 py-1 text-[10px] font-semibold text-white dark:bg-zinc-700"
                              >
                                Set
                              </button>
                              <button
                                type="button"
                                onClick={() => handlePosterRemove(m.id)}
                                title="Clear poster"
                                className="cursor-pointer rounded border border-zinc-200 px-1.5 py-1 text-[10px] text-zinc-500 hover:text-red-500 dark:border-zinc-700"
                              >
                                Clear
                              </button>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap items-center gap-1">
                              {isEditing ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => saveEditMovie(m.id)}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white"
                                  >
                                    <Check className="h-3 w-3" />
                                    <span>Save</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingMovieId('')}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded border border-zinc-300 px-2 py-1 text-[11px] dark:border-zinc-700"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => startEditMovie(m)}
                                    title="Edit movie"
                                    className="inline-flex cursor-pointer items-center gap-1 rounded border border-zinc-200 px-2 py-1 text-[11px] hover:border-[#E50914] dark:border-zinc-700"
                                  >
                                    <Edit3 className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => toggleMoviePublish(m)}
                                    title={m.published === false ? 'Publish movie' : 'Unpublish to draft'}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded border border-zinc-200 px-2 py-1 text-[11px] hover:border-blue-500 dark:border-zinc-700"
                                  >
                                    {m.published === false ? (
                                      <Eye className="h-3 w-3 text-emerald-500" />
                                    ) : (
                                      <EyeOff className="h-3 w-3 text-zinc-400" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => toggleMovieStatus(m)}
                                    title={m.status === 'INACTIVE' ? 'Activate movie' : 'Deactivate movie'}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded border border-zinc-200 px-2 py-1 text-[11px] hover:border-amber-500 dark:border-zinc-700"
                                  >
                                    <Power className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteMovie(m)}
                                    title="Delete movie"
                                    className="inline-flex cursor-pointer items-center gap-1 rounded border border-zinc-200 px-2 py-1 text-[11px] text-zinc-600 hover:border-red-500 hover:text-red-600 dark:border-zinc-700 dark:text-zinc-300"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* ==================== THEATRES & TFAPA REGISTRY ==================== */}
        {section === 'theatres' && (
          <div className="space-y-6">
            <form
              onSubmit={(e) => handleAddTheatre(e, null)}
              className="space-y-3 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800/80 dark:bg-[#141416]"
            >
              <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-white">
                Add New South India Theatre Venue
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <input
                  type="text"
                  value={newTheatre.name}
                  onChange={(e) => setNewTheatre((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Theatre Name *"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
                <select
                  value={newTheatre.state}
                  onChange={(e) => setNewTheatre((p) => ({ ...p, state: e.target.value }))}
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                >
                  {SOUTH_INDIA_STATES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newTheatre.district}
                  onChange={(e) => setNewTheatre((p) => ({ ...p, district: e.target.value }))}
                  placeholder="District *"
                  list="tn-district-datalist"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
                <datalist id="tn-district-datalist">
                  {TAMIL_NADU_DISTRICTS.map((d) => (
                    <option key={d.id} value={d.name} />
                  ))}
                </datalist>
                <input
                  type="text"
                  value={newTheatre.city}
                  onChange={(e) => setNewTheatre((p) => ({ ...p, city: e.target.value }))}
                  placeholder="City / Town"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <input
                  type="text"
                  value={newTheatre.area}
                  onChange={(e) => setNewTheatre((p) => ({ ...p, area: e.target.value }))}
                  placeholder="Street Address / Area"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white sm:col-span-2"
                />
                <input
                  type="text"
                  value={newTheatre.pinCode}
                  onChange={(e) => setNewTheatre((p) => ({ ...p, pinCode: e.target.value }))}
                  placeholder="PIN Code (e.g. 600014)"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
                <input
                  type="number"
                  value={newTheatre.basePrice}
                  onChange={(e) => setNewTheatre((p) => ({ ...p, basePrice: e.target.value }))}
                  placeholder="Base Ticket ₹"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newTheatre.image}
                    onChange={(e) => setNewTheatre((p) => ({ ...p, image: e.target.value }))}
                    placeholder="Theatre Photo URL or upload image"
                    className="flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-700 hover:border-[#E50914] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200">
                    <ImagePlus className="h-3.5 w-3.5 text-[#E50914]" />
                    <span>Photo</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={(e) =>
                        readFileAndUploadMedia(e.target.files?.[0], 'theatre-photo', (url) =>
                          setNewTheatre((p) => ({ ...p, image: url }))
                        )
                      }
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={newTheatre.amenities}
                  onChange={(e) => setNewTheatre((p) => ({ ...p, amenities: e.target.value }))}
                  placeholder="Facilities (e.g. 4K Laser, Dolby Atmos, Parking)"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  type="text"
                  value={newTheatre.description}
                  onChange={(e) => setNewTheatre((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Venue description & acoustic notes"
                  className="min-w-[240px] flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleAddTheatre(null, false)}
                    className="cursor-pointer rounded-md border border-zinc-300 bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                  >
                    Save Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddTheatre(null, true)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#E50914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B20710]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Publish Theatre</span>
                  </button>
                </div>
              </div>
            </form>

            {/* Bulk Verified CSV Importer + Export */}
            <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800/80 dark:bg-[#141416]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-white">
                    TFAPA Tamil Nadu Master Registry &amp; Bulk CSV Tools
                  </h2>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    Total SQLite venues: <strong>{dbTheatres.length}</strong> · Live Published:{' '}
                    <strong>{publishedTheatreCount}</strong> · Verified:{' '}
                    <strong>{verifiedCount}</strong> · TFAPA Awaiting Review:{' '}
                    <strong>{tfapaDraftCount}</strong>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:border-[#E50914] dark:border-zinc-700 dark:text-zinc-300"
                  >
                    <Download className="h-3.5 w-3.5 text-[#E50914]" />
                    <span>Export CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCsvText(SAMPLE_CSV_TEMPLATE)}
                    className="cursor-pointer rounded border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:border-zinc-400 dark:border-zinc-700 dark:text-zinc-300"
                  >
                    Load Sample Row
                  </button>
                </div>
              </div>

              <textarea
                rows={3}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder="Paste CSV with headers: name,city,district,state,area,pin_code,lat,lng,operator,screens_count,verification_status,google_maps_url"
                className="mt-3 w-full rounded-lg border border-zinc-200 bg-zinc-50 p-3 font-mono text-[11px] text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-zinc-200"
              />

              <div className="mt-3 flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs font-medium text-zinc-800 hover:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200">
                  <Upload className="h-3.5 w-3.5 text-[#E50914]" />
                  <span>Upload .csv File</span>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    className="sr-only"
                    onChange={(e) => handleCsvFileUpload(e.target.files?.[0])}
                  />
                </label>

                <button
                  type="button"
                  onClick={handleCsvImport}
                  className="cursor-pointer rounded-md bg-[#E50914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B20710]"
                >
                  Import CSV to SQLite
                </button>

                {csvStatus && (
                  <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                    {csvStatus}
                  </span>
                )}
              </div>
            </div>

            {/* Filter & Search Bar for 800+ Theatres */}
            <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800/80 dark:bg-[#141416] sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'ALL', label: `All (${dbTheatres.length})` },
                  { id: 'PUBLISHED', label: `Live (${publishedTheatreCount})` },
                  { id: 'HISTORICAL_IMPORTED', label: `TFAPA Review (${tfapaDraftCount})` },
                  { id: 'DRAFT', label: 'Drafts' },
                  { id: 'VERIFIED', label: 'Verified' },
                  { id: 'CLOSED', label: 'Closed' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setTheatreFilter(f.id);
                      setTheatrePage(1);
                    }}
                    className={`cursor-pointer rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                      theatreFilter === f.id
                        ? 'bg-[#E50914] text-white'
                        : 'border border-zinc-200 bg-zinc-50 text-zinc-700 dark:border-zinc-800 dark:bg-[#09090B] dark:text-zinc-300'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={theatreDistrictFilter}
                  onChange={(e) => {
                    setTheatreDistrictFilter(e.target.value);
                    setTheatrePage(1);
                  }}
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                >
                  <option value="ALL">All Districts</option>
                  {TAMIL_NADU_DISTRICTS.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    value={theatreSearch}
                    onChange={(e) => {
                      setTheatreSearch(e.target.value);
                      setTheatrePage(1);
                    }}
                    placeholder="Search venue / town..."
                    className="w-44 rounded-lg border border-zinc-200 bg-zinc-50 py-1.5 pl-8 pr-2.5 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== SCREENS & INTERACTIVE SEAT LAYOUT BUILDER ==================== */}
        {section === 'screens' && (
          <div className="space-y-6">
            <form
              onSubmit={handleAddScreen}
              className="space-y-3 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800/80 dark:bg-[#141416]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-white">
                  1. Select Theatre &amp; Add Auditorium Screen
                </h2>
                <input
                  type="text"
                  value={screenTheatreSearch}
                  onChange={(e) => setScreenTheatreSearch(e.target.value)}
                  placeholder="Filter theatre list..."
                  className="w-48 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <select
                  value={screenTheatreId}
                  onChange={(e) => {
                    setScreenTheatreId(e.target.value);
                    setSelectedScreenId('');
                  }}
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                >
                  {publishedOrActiveTheatres
                    .filter(
                      (t) =>
                        !screenTheatreSearch.trim() ||
                        t.name.toLowerCase().includes(screenTheatreSearch.toLowerCase()) ||
                        (t.district || '').toLowerCase().includes(screenTheatreSearch.toLowerCase())
                    )
                    .slice(0, 120)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.district}
                        {t.published === false ? ' · Draft' : ''})
                      </option>
                    ))}
                </select>
                <input
                  type="text"
                  value={newScreen.name}
                  onChange={(e) => setNewScreen((s) => ({ ...s, name: e.target.value }))}
                  placeholder="Screen Name (e.g. Audi 3 · Atmos)"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
                <input
                  type="text"
                  value={newScreen.format}
                  onChange={(e) => setNewScreen((s) => ({ ...s, format: e.target.value }))}
                  placeholder="Format (e.g. IMAX / 4K Laser)"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
                <div className="flex gap-2">
                  <input
                    type="number"
                    min="20"
                    value={newScreen.capacity}
                    onChange={(e) => setNewScreen((s) => ({ ...s, capacity: e.target.value }))}
                    placeholder="Seats"
                    className="w-20 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                  />
                  <button
                    type="submit"
                    className="flex-1 cursor-pointer rounded-md bg-[#E50914] px-3 py-2 text-xs font-semibold text-white hover:bg-[#B20710]"
                  >
                    Add Screen
                  </button>
                </div>
              </div>
            </form>

            {activeScreenTheatre && (
              <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800/80 dark:bg-[#141416]">
                <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-white">
                  Configured Screens · {activeScreenTheatre.name} ({activeScreenTheatre.screens?.length || 0})
                </h3>
                {(activeScreenTheatre.screens || []).length === 0 ? (
                  <p className="mt-2 text-xs text-zinc-500">
                    This venue currently has no configured screens. Use the form above to add Screen 1.
                  </p>
                ) : (
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {(activeScreenTheatre.screens || []).map((sc) => {
                      const isSel = sc.id === selectedScreenId;
                      return (
                        <div
                          key={sc.id}
                          onClick={() => setSelectedScreenId(sc.id)}
                          className={`flex cursor-pointer items-center justify-between rounded-lg border p-3.5 text-xs transition-colors ${
                            isSel
                              ? 'border-[#E50914] bg-red-500/5 dark:bg-red-950/20'
                              : 'border-zinc-200 bg-zinc-50 hover:border-zinc-400 dark:border-zinc-800 dark:bg-[#09090B]'
                          }`}
                        >
                          <div>
                            <div className="font-semibold text-zinc-900 dark:text-white">{sc.name}</div>
                            <div className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                              {sc.format} · {sc.capacity} seats
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteScreen(activeScreenTheatre.id, sc.id);
                            }}
                            className="cursor-pointer rounded border border-zinc-200 p-1.5 text-zinc-500 hover:border-red-500 hover:text-red-500 dark:border-zinc-700"
                            title="Remove screen"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Interactive Seat Layout Builder for Selected Screen */}
                {selectedScreenId && layoutRows.length > 0 && (
                  <div className="mt-6 border-t border-zinc-200 pt-6 dark:border-zinc-800">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-display text-base font-bold text-zinc-900 dark:text-white">
                          2. Seat Layout Builder · {layoutScreenName}
                        </h3>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                          Customize row labels, categories, seat counts, aisle gaps, per-row ticket ₹ prices, and click any seat to mark Unavailable (Grey).
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={addBuilderRow}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-800 hover:border-[#E50914] dark:border-zinc-700 dark:text-zinc-200"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add Row</span>
                        </button>
                        <button
                          type="button"
                          onClick={saveScreenLayout}
                          className="cursor-pointer rounded-md bg-[#E50914] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#B20710]"
                        >
                          Save Seat Layout to SQLite
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        value={layoutScreenName}
                        onChange={(e) => setLayoutScreenName(e.target.value)}
                        placeholder="Screen Name"
                        className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                      />
                      <input
                        type="text"
                        value={layoutScreenFormat}
                        onChange={(e) => setLayoutScreenFormat(e.target.value)}
                        placeholder="Screen Format"
                        className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                      />
                    </div>

                    <div className="mt-4 space-y-2.5">
                      {layoutRows.map((r, idx) => (
                        <div
                          key={`${r.rowLabel}-${idx}`}
                          className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-[#09090B]"
                        >
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-mono text-[11px] text-zinc-500">Row:</span>
                            <input
                              type="text"
                              value={r.rowLabel}
                              onChange={(e) => updateBuilderRow(idx, 'rowLabel', e.target.value)}
                              className="w-12 rounded border border-zinc-300 bg-white px-2 py-1 font-mono font-bold text-zinc-900 dark:border-zinc-700 dark:bg-[#141416] dark:text-white"
                            />
                            <select
                              value={r.category}
                              onChange={(e) => updateBuilderRow(idx, 'category', e.target.value)}
                              className="rounded border border-zinc-300 bg-white px-2 py-1 text-zinc-900 dark:border-zinc-700 dark:bg-[#141416] dark:text-white"
                            >
                              <option value="Recliner">Recliner</option>
                              <option value="Premium">Premium</option>
                              <option value="Executive">Executive</option>
                              <option value="Regular">Regular</option>
                            </select>
                            <label className="flex items-center gap-1 text-[11px] text-zinc-500">
                              Seats:
                              <input
                                type="number"
                                min="4"
                                max="20"
                                value={r.seatCount}
                                onChange={(e) => updateBuilderRow(idx, 'seatCount', e.target.value)}
                                className="w-14 rounded border border-zinc-300 bg-white px-2 py-1 text-zinc-900 dark:border-zinc-700 dark:bg-[#141416] dark:text-white"
                              />
                            </label>
                            <label className="flex items-center gap-1 text-[11px] text-zinc-500">
                              Aisle after:
                              <input
                                type="number"
                                min="0"
                                max={r.seatCount}
                                value={r.aisleAfter}
                                onChange={(e) =>
                                  updateBuilderRow(idx, 'aisleAfter', Number(e.target.value))
                                }
                                className="w-12 rounded border border-zinc-300 bg-white px-2 py-1 text-zinc-900 dark:border-zinc-700 dark:bg-[#141416] dark:text-white"
                              />
                            </label>
                            <label className="flex items-center gap-1 text-[11px] text-zinc-500">
                              Price ₹:
                              <input
                                type="number"
                                min="50"
                                value={r.price}
                                onChange={(e) =>
                                  updateBuilderRow(idx, 'price', Number(e.target.value) || 150)
                                }
                                className="w-20 rounded border border-zinc-300 bg-white px-2 py-1 font-mono text-zinc-900 dark:border-zinc-700 dark:bg-[#141416] dark:text-white"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => removeBuilderRow(idx)}
                              title="Remove row"
                              className="ml-auto cursor-pointer rounded border border-zinc-300 p-1 text-zinc-500 hover:border-red-500 hover:text-red-500 dark:border-zinc-700"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>

                          {/* Clickable Seats to mark Available (Green) vs Unavailable (Grey) */}
                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                            {Array.from({ length: r.seatCount }, (_, sIdx) => {
                              const code = `${r.rowLabel}${sIdx + 1}`;
                              const isDisabled = (r.disabledSeats || []).includes(code);
                              return (
                                <span key={code} className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => toggleBuilderSeatDisabled(idx, code)}
                                    title={`${code}: ${isDisabled ? 'Unavailable (Click to enable)' : 'Available (Click to block)'}`}
                                    className={`h-7 min-w-[28px] cursor-pointer rounded border px-1 font-mono text-[10px] font-semibold transition-colors ${
                                      isDisabled
                                        ? 'border-zinc-400 bg-zinc-400 text-zinc-800 dark:border-zinc-700 dark:bg-zinc-700 dark:text-zinc-400'
                                        : 'border-emerald-500/60 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                    }`}
                                  >
                                    {code}
                                  </button>
                                  {sIdx + 1 === r.aisleAfter && <span className="w-3" />}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ==================== THEATRE REGISTRY TABLE ==================== */}
        {(section === 'theatres' || section === 'screens' || section === 'pricing') && (
          <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800/80 dark:bg-[#141416]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-800 dark:bg-[#0D0D10] dark:text-zinc-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Venue</th>
                    <th className="px-4 py-3 font-medium">District / PIN</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Base / Reg-Exec-Prem-Recl</th>
                    {section === 'theatres' && <th className="px-4 py-3 font-medium">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 text-zinc-800 dark:divide-zinc-800/70 dark:text-zinc-200">
                  {(section === 'theatres' ? pagedTheatres : publishedOrActiveTheatres.slice(0, 40)).map((t) => {
                    const p = getSeatPricing(t.basePrice);
                    const isEditing = editingTheatreId === t.id;
                    return (
                      <tr key={t.id}>
                        <td className="px-4 py-3 font-medium text-zinc-950 dark:text-white">
                          {isEditing ? (
                            <div className="space-y-1.5">
                              <input
                                type="text"
                                value={theatreEditForm.name}
                                onChange={(e) =>
                                  setTheatreEditForm((f) => ({ ...f, name: e.target.value }))
                                }
                                placeholder="Theatre Name"
                                className="w-full rounded border border-zinc-300 bg-zinc-50 px-2 py-1 text-xs dark:border-zinc-700 dark:bg-[#09090B]"
                              />
                              <input
                                type="text"
                                value={theatreEditForm.area}
                                onChange={(e) =>
                                  setTheatreEditForm((f) => ({ ...f, area: e.target.value }))
                                }
                                placeholder="Street Address"
                                className="w-full rounded border border-zinc-300 bg-zinc-50 px-2 py-1 text-xs dark:border-zinc-700 dark:bg-[#09090B]"
                              />
                              <div className="flex gap-1.5">
                                <input
                                  type="text"
                                  value={theatreEditForm.image}
                                  onChange={(e) =>
                                    setTheatreEditForm((f) => ({ ...f, image: e.target.value }))
                                  }
                                  placeholder="Photo URL"
                                  className="flex-1 rounded border border-zinc-300 bg-zinc-50 px-2 py-1 text-[11px] dark:border-zinc-700 dark:bg-[#09090B]"
                                />
                                <label className="cursor-pointer rounded border border-zinc-300 px-2 py-1 text-[11px] dark:border-zinc-700">
                                  Upload
                                  <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp"
                                    className="sr-only"
                                    onChange={(e) =>
                                      readFileAndUploadMedia(e.target.files?.[0], t.id, (url) =>
                                        setTheatreEditForm((f) => ({ ...f, image: url }))
                                      )
                                    }
                                  />
                                </label>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2.5">
                              {t.image && (
                                <img
                                  src={t.image}
                                  alt={t.name}
                                  className="h-9 w-12 shrink-0 rounded border border-zinc-200 object-cover dark:border-zinc-800"
                                />
                              )}
                              <div>
                                <Link to={`/theatres/${t.id}`} className="hover:text-[#E50914]">
                                  {t.name}
                                </Link>
                                <div className="text-[11px] text-zinc-500">
                                  {t.city} · {t.screens?.length || t.screensCount || 0} screen(s)
                                </div>
                              </div>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {isEditing ? (
                            <div className="space-y-1.5">
                              <input
                                type="text"
                                value={theatreEditForm.district}
                                onChange={(e) =>
                                  setTheatreEditForm((f) => ({ ...f, district: e.target.value }))
                                }
                                className="w-28 rounded border border-zinc-300 bg-zinc-50 px-2 py-1 text-xs dark:border-zinc-700 dark:bg-[#09090B]"
                              />
                              <input
                                type="text"
                                value={theatreEditForm.pinCode}
                                onChange={(e) =>
                                  setTheatreEditForm((f) => ({ ...f, pinCode: e.target.value }))
                                }
                                placeholder="PIN"
                                className="w-24 rounded border border-zinc-300 bg-zinc-50 px-2 py-1 font-mono text-xs dark:border-zinc-700 dark:bg-[#09090B]"
                              />
                            </div>
                          ) : (
                            <>
                              <div>{t.district}</div>
                              <div className="text-[11px] text-zinc-500">
                                {t.state || 'Tamil Nadu'} {t.pinCode ? `· ${t.pinCode}` : ''}
                              </div>
                            </>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {isEditing ? (
                            <div className="space-y-1">
                              <select
                                value={theatreEditForm.verificationStatus}
                                onChange={(e) =>
                                  setTheatreEditForm((f) => ({
                                    ...f,
                                    verificationStatus: e.target.value,
                                  }))
                                }
                                className="w-full rounded border border-zinc-300 bg-zinc-50 px-2 py-1 text-[11px] dark:border-zinc-700 dark:bg-[#09090B]"
                              >
                                <option value="VERIFIED">VERIFIED</option>
                                <option value="UNVERIFIED">UNVERIFIED</option>
                                <option value="HISTORICAL_IMPORTED">HISTORICAL_IMPORTED</option>
                                <option value="REJECTED">REJECTED</option>
                              </select>
                              <select
                                value={theatreEditForm.operatingStatus}
                                onChange={(e) =>
                                  setTheatreEditForm((f) => ({
                                    ...f,
                                    operatingStatus: e.target.value,
                                  }))
                                }
                                className="w-full rounded border border-zinc-300 bg-zinc-50 px-2 py-1 text-[11px] dark:border-zinc-700 dark:bg-[#09090B]"
                              >
                                <option value="ACTIVE">ACTIVE</option>
                                <option value="AWAITING_VERIFICATION">AWAITING_VERIFICATION</option>
                                <option value="CLOSED">CLOSED</option>
                              </select>
                            </div>
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              <span
                                className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                                  t.published !== false && t.active !== false
                                    ? 'bg-blue-500/15 text-blue-700 dark:text-blue-300'
                                    : 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                                }`}
                              >
                                {t.published !== false ? 'LIVE' : 'DRAFT'}
                              </span>
                              <span
                                className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                                  t.verificationStatus === 'VERIFIED'
                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                }`}
                              >
                                {t.verificationStatus}
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-zinc-600 dark:text-zinc-300">
                          {isEditing ? (
                            <input
                              type="number"
                              value={theatreEditForm.basePrice}
                              onChange={(e) =>
                                setTheatreEditForm((f) => ({ ...f, basePrice: e.target.value }))
                              }
                              className="w-20 rounded border border-zinc-300 bg-zinc-50 px-2 py-1 text-xs dark:border-zinc-700 dark:bg-[#09090B]"
                            />
                          ) : (
                            <>
                              {formatINR(p.regular)} / {formatINR(p.executive)} / {formatINR(p.premium)} /{' '}
                              {formatINR(p.recliner)}
                            </>
                          )}
                        </td>
                        {section === 'theatres' && (
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap items-center gap-1">
                              {isEditing ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => saveEditTheatre(t.id)}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white"
                                  >
                                    <Check className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingTheatreId('')}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded border border-zinc-300 px-2 py-1 text-[11px] dark:border-zinc-700"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                </>
                              ) : (
                                <>
                                  {t.published === false && (
                                    <button
                                      type="button"
                                      onClick={() => quickVerifyAndPublish(t)}
                                      className="cursor-pointer rounded bg-emerald-600 px-2 py-1 text-[10px] font-semibold text-white hover:bg-emerald-700"
                                    >
                                      Verify &amp; Publish
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => startEditTheatre(t)}
                                    title="Edit theatre"
                                    className="cursor-pointer rounded border border-zinc-200 p-1 hover:border-[#E50914] dark:border-zinc-700"
                                  >
                                    <Edit3 className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => toggleTheatrePublish(t)}
                                    title={t.published ? 'Unpublish to Draft' : 'Publish'}
                                    className="cursor-pointer rounded border border-zinc-200 p-1 hover:border-blue-500 dark:border-zinc-700"
                                  >
                                    {t.published ? (
                                      <Eye className="h-3 w-3 text-blue-500" />
                                    ) : (
                                      <EyeOff className="h-3 w-3 text-zinc-400" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => toggleTheatreActive(t)}
                                    title={t.active !== false ? 'Mark Closed/Inactive' : 'Activate'}
                                    className="cursor-pointer rounded border border-zinc-200 p-1 hover:border-amber-500 dark:border-zinc-700"
                                  >
                                    <Power className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteTheatre(t)}
                                    title="Delete theatre"
                                    className="cursor-pointer rounded border border-zinc-200 p-1 text-zinc-500 hover:border-red-500 hover:text-red-500 dark:border-zinc-700"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {section === 'theatres' && totalTheatrePages > 1 && (
              <div className="flex items-center justify-between border-t border-zinc-200 px-4 py-3 text-xs dark:border-zinc-800">
                <span className="text-zinc-500">
                  Showing {(currentTheatrePage - 1) * THEATRE_PAGE_SIZE + 1}–
                  {Math.min(currentTheatrePage * THEATRE_PAGE_SIZE, filteredTheatres.length)} of{' '}
                  {filteredTheatres.length} theatres
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={currentTheatrePage <= 1}
                    onClick={() => setTheatrePage((p) => Math.max(1, p - 1))}
                    className="cursor-pointer rounded border border-zinc-300 px-3 py-1 disabled:opacity-40 dark:border-zinc-700"
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={currentTheatrePage >= totalTheatrePages}
                    onClick={() => setTheatrePage((p) => Math.min(totalTheatrePages, p + 1))}
                    className="cursor-pointer rounded border border-zinc-300 px-3 py-1 disabled:opacity-40 dark:border-zinc-700"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== SEATS OVERVIEW ==================== */}
        {section === 'seats' && (
          <div className="space-y-4 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800/80 dark:bg-[#141416]">
            <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-white">
              Screen-Specific 2D &amp; 3D Seat Architecture
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400">
              Both the 2D booking grid and 3D auditorium camera view read each screen&apos;s custom row layout, category pricing, aisle splits, and disabled seats directly from SQLite. Unified color code: Green = Available, Blue = Selected, Red = Booked, Grey = Unavailable.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/admin/screens"
                className="inline-block rounded-md bg-[#E50914] px-4 py-2 text-xs font-semibold text-white"
              >
                Open Screen Seat Layout Builder
              </Link>
              <Link
                to="/movies/om-operation-mole/shows"
                className="inline-block rounded-md border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-800 dark:border-zinc-700 dark:text-zinc-200"
              >
                Inspect Live Customer Seat Map
              </Link>
            </div>
          </div>
        )}

        {/* ==================== THEATRE SHOWS (IST) ==================== */}
        {section === 'shows' && (
          <div className="space-y-6">
            {/* Schedule Theatre-Specific Showtime */}
            <form
              onSubmit={handleScheduleTheatreShow}
              className="space-y-3 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800/80 dark:bg-[#141416]"
            >
              <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-white">
                Schedule Showtime (Theatre → Screen → Movie → IST Date &amp; Time)
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <select
                  value={newTheatreShow.theatreId}
                  onChange={(e) => {
                    const t = dbTheatres.find((item) => item.id === e.target.value);
                    setNewTheatreShow((s) => ({
                      ...s,
                      theatreId: e.target.value,
                      screenId: t?.screens?.[0]?.id || '',
                      ticketPrice: String(t?.basePrice || 180),
                    }));
                  }}
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                >
                  {publishedOrActiveTheatres.slice(0, 120).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.district}
                      {t.published === false ? ' · Draft' : ''})
                    </option>
                  ))}
                </select>

                <select
                  value={newTheatreShow.screenId}
                  onChange={(e) => setNewTheatreShow((s) => ({ ...s, screenId: e.target.value }))}
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                >
                  {(selectedShowTheatre?.screens || []).map((sc) => (
                    <option key={sc.id} value={sc.id}>
                      {sc.name} ({sc.format})
                    </option>
                  ))}
                </select>

                <select
                  value={newTheatreShow.movieId}
                  onChange={(e) => setNewTheatreShow((s) => ({ ...s, movieId: e.target.value }))}
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                >
                  {movies.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title} ({m.language} · {m.status})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                <input
                  type="date"
                  value={newTheatreShow.showDate}
                  onChange={(e) => setNewTheatreShow((s) => ({ ...s, showDate: e.target.value }))}
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
                <input
                  type="text"
                  value={newTheatreShow.time}
                  onChange={(e) => setNewTheatreShow((s) => ({ ...s, time: e.target.value }))}
                  placeholder="IST Time (06:45 PM)"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
                <input
                  type="text"
                  value={newTheatreShow.format}
                  onChange={(e) => setNewTheatreShow((s) => ({ ...s, format: e.target.value }))}
                  placeholder="Format (4K Atmos)"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
                <input
                  type="number"
                  value={newTheatreShow.ticketPrice}
                  onChange={(e) =>
                    setNewTheatreShow((s) => ({ ...s, ticketPrice: e.target.value }))
                  }
                  placeholder="Base ₹ Price"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
                <button
                  type="submit"
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#E50914] px-3 py-2 text-xs font-semibold text-white hover:bg-[#B20710]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Publish Show</span>
                </button>
              </div>
            </form>

            {/* Scheduled Theatre Shows List */}
            <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800/80 dark:bg-[#141416]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 px-5 py-3.5 dark:border-zinc-800">
                <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-white">
                  Scheduled Theatre Showtimes ({filteredTheatreShows.length})
                </h3>
                <select
                  value={showFilterTheatre}
                  onChange={(e) => setShowFilterTheatre(e.target.value)}
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs dark:border-zinc-800 dark:bg-[#09090B]"
                >
                  <option value="ALL">All Theatres</option>
                  {publishedOrActiveTheatres.slice(0, 60).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="max-h-96 overflow-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-800 dark:bg-[#0D0D10] dark:text-zinc-400">
                    <tr>
                      <th className="px-4 py-2.5">Theatre &amp; Screen</th>
                      <th className="px-4 py-2.5">Movie</th>
                      <th className="px-4 py-2.5">IST Date / Time</th>
                      <th className="px-4 py-2.5">Price</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
                    {filteredTheatreShows.slice(0, 80).map((s) => {
                      const theatreObj = dbTheatres.find((t) => t.id === s.theatreId);
                      const movieObj = movies.find((m) => m.id === s.movieId);
                      const expired = isShowtimeExpiredIst(s.showDate, s.time);
                      return (
                        <tr key={s.id}>
                          <td className="px-4 py-2.5">
                            <div className="font-medium text-zinc-900 dark:text-white">
                              {theatreObj?.name || s.theatreId}
                            </div>
                            <div className="text-[11px] text-zinc-500">{s.screenName}</div>
                          </td>
                          <td className="px-4 py-2.5">{movieObj?.title || s.movieId}</td>
                          <td className="px-4 py-2.5 font-mono">
                            {s.showDate} · {s.time} IST
                          </td>
                          <td className="px-4 py-2.5 font-mono">{formatINR(s.ticketPrice)}</td>
                          <td className="px-4 py-2.5">
                            <span
                              className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                                expired
                                  ? 'bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                                  : s.published
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                              }`}
                            >
                              {expired ? 'EXPIRED IST' : s.published ? 'LIVE' : 'DRAFT'}
                            </span>
                          </td>
                          <td className="px-4 py-2.5">
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => toggleTheatreShowPublished(s)}
                                className="cursor-pointer rounded border border-zinc-200 px-2 py-1 text-[10px] dark:border-zinc-700"
                              >
                                {s.published ? 'Unpublish' : 'Publish'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteTheatreShow(s)}
                                className="cursor-pointer rounded border border-zinc-200 p-1 text-zinc-500 hover:text-red-500 dark:border-zinc-700"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Global IST Showtime Slots Template */}
            <form
              onSubmit={handleAddShow}
              className="space-y-3 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800/80 dark:bg-[#141416]"
            >
              <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-white">
                Global Standard IST Time Slots (Asia/Kolkata)
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <input
                  type="text"
                  value={newShow.time}
                  onChange={(e) => setNewShow((s) => ({ ...s, time: e.target.value }))}
                  placeholder="Time (e.g. 11:00 PM)"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
                <input
                  type="text"
                  value={newShow.format}
                  onChange={(e) => setNewShow((s) => ({ ...s, format: e.target.value }))}
                  placeholder="Format (e.g. 4K Dolby Atmos)"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
                <select
                  value={newShow.filling}
                  onChange={(e) => setNewShow((s) => ({ ...s, filling: e.target.value }))}
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                >
                  <option value="Available">Available</option>
                  <option value="Fast Filling">Fast Filling</option>
                  <option value="Almost Full">Almost Full</option>
                </select>
                <button
                  type="submit"
                  className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Template Slot</span>
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2 pt-2 sm:grid-cols-2">
                {showtimes.map((s) => {
                  const isEditing = editingShowId === s.id;
                  return (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs dark:border-zinc-800 dark:bg-[#09090B]"
                    >
                      {isEditing ? (
                        <div className="flex flex-1 flex-wrap gap-1.5">
                          <input
                            type="text"
                            value={showEditForm.time}
                            onChange={(e) =>
                              setShowEditForm((f) => ({ ...f, time: e.target.value }))
                            }
                            className="w-24 rounded border border-zinc-300 bg-white px-2 py-1 font-mono text-xs dark:border-zinc-700 dark:bg-[#141416]"
                          />
                          <input
                            type="text"
                            value={showEditForm.format}
                            onChange={(e) =>
                              setShowEditForm((f) => ({ ...f, format: e.target.value }))
                            }
                            className="w-32 rounded border border-zinc-300 bg-white px-2 py-1 text-xs dark:border-zinc-700 dark:bg-[#141416]"
                          />
                          <button
                            type="button"
                            onClick={() => saveEditShow(s.id)}
                            className="cursor-pointer rounded bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingShowId('')}
                            className="cursor-pointer rounded border border-zinc-300 px-2 py-1 text-[11px] dark:border-zinc-700"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <>
                          <div>
                            <div className="font-mono font-semibold text-zinc-900 dark:text-white">
                              {s.time} IST
                            </div>
                            <div className="text-[11px] text-zinc-500">
                              {s.format} · {s.active === false ? 'INACTIVE' : 'ACTIVE'}
                            </div>
                          </div>
                          <div className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => startEditShow(s)}
                              className="cursor-pointer rounded border border-zinc-200 p-1 dark:border-zinc-700"
                            >
                              <Edit3 className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleShowActive(s)}
                              className="cursor-pointer rounded border border-zinc-200 p-1 dark:border-zinc-700"
                            >
                              <Power className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteShow(s)}
                              className="cursor-pointer rounded border border-zinc-200 p-1 text-zinc-500 hover:text-red-500 dark:border-zinc-700"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </form>
          </div>
        )}

        {/* ==================== TAMIL CINEMA NEWS CRUD ==================== */}
        {section === 'news' && (
          <div className="space-y-6">
            <form
              onSubmit={(e) => handleAddNews(e, null)}
              className="space-y-3 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800/80 dark:bg-[#141416]"
            >
              <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-white">
                Publish Tamil Cinema News / Update
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  value={newNews.title}
                  onChange={(e) => setNewNews((n) => ({ ...n, title: e.target.value }))}
                  placeholder="Headline Title *"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white sm:col-span-2"
                />
                <select
                  value={newNews.category}
                  onChange={(e) => setNewNews((n) => ({ ...n, category: e.target.value }))}
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                >
                  {[
                    'Release Date',
                    'Trailer',
                    'First Look',
                    'Audio Launch',
                    'Postponement',
                    'Announcement',
                    'Event',
                  ].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <input
                  type="text"
                  value={newNews.movieTitle}
                  onChange={(e) => setNewNews((n) => ({ ...n, movieTitle: e.target.value }))}
                  placeholder="Movie Title"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
                <input
                  type="date"
                  value={newNews.publishedAt}
                  onChange={(e) => setNewNews((n) => ({ ...n, publishedAt: e.target.value }))}
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
                <input
                  type="text"
                  value={newNews.sourceName}
                  onChange={(e) => setNewNews((n) => ({ ...n, sourceName: e.target.value }))}
                  placeholder="Source Name"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
                <input
                  type="url"
                  value={newNews.sourceUrl}
                  onChange={(e) => setNewNews((n) => ({ ...n, sourceUrl: e.target.value }))}
                  placeholder="Source URL (https://...)"
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newNews.image}
                  onChange={(e) => setNewNews((n) => ({ ...n, image: e.target.value }))}
                  placeholder="Article Thumbnail URL or upload image"
                  className="flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
                />
                <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-700 hover:border-[#E50914] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200">
                  <ImagePlus className="h-3.5 w-3.5 text-[#E50914]" />
                  <span>Upload</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={(e) =>
                      readFileAndUploadMedia(e.target.files?.[0], 'news-thumb', (url) =>
                        setNewNews((n) => ({ ...n, image: url }))
                      )
                    }
                  />
                </label>
              </div>
              <textarea
                rows={2}
                value={newNews.summary}
                onChange={(e) => setNewNews((n) => ({ ...n, summary: e.target.value }))}
                placeholder="Article summary *"
                className="w-full rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-xs text-zinc-900 dark:border-zinc-800 dark:bg-[#09090B] dark:text-white"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => handleAddNews(null, false)}
                  className="cursor-pointer rounded-md border border-zinc-300 bg-zinc-100 px-4 py-2 text-xs font-semibold text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  onClick={() => handleAddNews(null, true)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#E50914] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B20710]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Publish Update</span>
                </button>
              </div>
            </form>

            <div className="space-y-3 rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800/80 dark:bg-[#141416]">
              <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-white">
                Cinema News Entries ({news.length})
              </h3>
              <div className="space-y-3">
                {news.map((item) => {
                  const isEd = editingNewsId === item.id && newsEditForm;
                  return (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-3 rounded-lg border border-zinc-200 bg-zinc-50 p-3.5 text-xs dark:border-zinc-800 dark:bg-[#09090B] sm:flex-row sm:items-center"
                    >
                      {isEd ? (
                        <div className="flex-1 space-y-2">
                          <input
                            type="text"
                            value={newsEditForm.title}
                            onChange={(e) =>
                              setNewsEditForm((f) => ({ ...f, title: e.target.value }))
                            }
                            className="w-full rounded border border-zinc-300 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-700 dark:bg-[#141416]"
                          />
                          <textarea
                            rows={2}
                            value={newsEditForm.summary}
                            onChange={(e) =>
                              setNewsEditForm((f) => ({ ...f, summary: e.target.value }))
                            }
                            className="w-full rounded border border-zinc-300 bg-white p-2 text-xs dark:border-zinc-700 dark:bg-[#141416]"
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={saveEditNews}
                              className="cursor-pointer rounded bg-emerald-600 px-3 py-1 text-xs font-semibold text-white"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingNewsId('');
                                setNewsEditForm(null);
                              }}
                              className="cursor-pointer rounded border border-zinc-300 px-3 py-1 text-xs dark:border-zinc-700"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-start gap-3">
                            {item.image && (
                              <img
                                src={item.image}
                                alt={item.title}
                                className="h-14 w-20 shrink-0 rounded border border-zinc-200 object-cover dark:border-zinc-800"
                              />
                            )}
                            <div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="rounded bg-[#E50914]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#E50914]">
                                  {item.category}
                                </span>
                                <span
                                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                    item.published
                                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                      : 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
                                  }`}
                                >
                                  {item.published ? 'PUBLISHED' : 'DRAFT'}
                                </span>
                                <span className="text-[11px] text-zinc-500">{item.publishedAt}</span>
                              </div>
                              <div className="mt-1 font-semibold text-zinc-900 dark:text-white">
                                {item.title}
                              </div>
                              <p className="mt-0.5 line-clamp-2 text-[11px] text-zinc-600 dark:text-zinc-400">
                                {item.summary}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingNewsId(item.id);
                                setNewsEditForm({ ...item });
                              }}
                              className="cursor-pointer rounded border border-zinc-200 p-1.5 dark:border-zinc-700"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleNewsPublished(item)}
                              className="cursor-pointer rounded border border-zinc-200 px-2 py-1 text-[11px] dark:border-zinc-700"
                            >
                              {item.published ? 'Unpublish' : 'Publish'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteNews(item)}
                              className="cursor-pointer rounded border border-zinc-200 p-1.5 text-zinc-500 hover:text-red-500 dark:border-zinc-700"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ==================== BOOKINGS ==================== */}
        {section === 'bookings' && (
          <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800/80 dark:bg-[#141416]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-800 dark:bg-[#0D0D10] dark:text-zinc-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Reference</th>
                    <th className="px-4 py-3 font-medium">Customer</th>
                    <th className="px-4 py-3 font-medium">Movie</th>
                    <th className="px-4 py-3 font-medium">Theatre</th>
                    <th className="px-4 py-3 font-medium">Seats</th>
                    <th className="px-4 py-3 font-medium">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 text-zinc-800 dark:divide-zinc-800/70 dark:text-zinc-200">
                  {bookings.map((b) => (
                    <tr key={b.id}>
                      <td className="px-4 py-3 font-mono text-zinc-950 dark:text-white">
                        <Link to={`/ticket/${b.id}`} className="hover:text-[#E50914]">
                          {b.id}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300">
                        {b.customerName || b.customerEmail || 'Verified Patron'}
                      </td>
                      <td className="px-4 py-3">{b.movieTitle}</td>
                      <td className="px-4 py-3">{b.theatreName}</td>
                      <td className="px-4 py-3 font-mono">{b.seats.join(', ')}</td>
                      <td className="px-4 py-3 font-mono tabular-nums">
                        {formatINR(b.totalAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ==================== FOOD ==================== */}
        {section === 'food' && (
          <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800/80 dark:bg-[#141416]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-800 dark:bg-[#0D0D10] dark:text-zinc-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Item</th>
                    <th className="px-4 py-3 font-medium">Category</th>
                    <th className="px-4 py-3 font-medium">Calories</th>
                    <th className="px-4 py-3 font-medium">Price</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 text-zinc-800 dark:divide-zinc-800/70 dark:text-zinc-200">
                  {FOOD_MENU.map((f) => (
                    <tr key={f.id}>
                      <td className="px-4 py-3 font-medium text-zinc-950 dark:text-white">
                        {f.name}
                      </td>
                      <td className="px-4 py-3">{f.category}</td>
                      <td className="px-4 py-3 text-zinc-500 dark:text-zinc-400">{f.calories}</td>
                      <td className="px-4 py-3 font-mono tabular-nums">{formatINR(f.price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ==================== USERS ==================== */}
        {section === 'users' && (
          <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800/80 dark:bg-[#141416]">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-800 dark:bg-[#0D0D10] dark:text-zinc-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Name</th>
                    <th className="px-4 py-3 font-medium">Email</th>
                    <th className="px-4 py-3 font-medium">Role</th>
                    <th className="px-4 py-3 font-medium">City / Scope</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 text-zinc-800 dark:divide-zinc-800/70 dark:text-zinc-200">
                  {adminUsers.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3 font-medium text-zinc-950 dark:text-white">
                        {u.name}
                      </td>
                      <td className="px-4 py-3 font-mono">{u.email}</td>
                      <td className="px-4 py-3 font-semibold text-[#E50914]">{u.role}</td>
                      <td className="px-4 py-3">{u.assignedTheatre || u.preferredCity || 'South India'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ==================== REPORTS ==================== */}
        {section === 'reports' && (
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800/80 dark:bg-[#141416] sm:grid-cols-4">
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-[#09090B]">
              <div className="text-xs text-zinc-500 dark:text-zinc-400">Poster Coverage</div>
              <div className="mt-2 font-display text-2xl font-bold tabular-nums text-zinc-900 dark:text-white">
                {movies.filter((m) => Boolean(m.posterImage)).length} / {movies.length}
              </div>
              <div className="mt-1 text-xs text-zinc-500">Persistent SQLite media</div>
            </div>
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-[#09090B]">
              <div className="text-xs text-zinc-500 dark:text-zinc-400">South India Registry</div>
              <div className="mt-2 font-display text-2xl font-bold tabular-nums text-zinc-900 dark:text-white">
                {dbTheatres.length}
              </div>
              <div className="mt-1 text-xs text-zinc-500">
                {publishedTheatreCount} live · {tfapaDraftCount} TFAPA drafts
              </div>
            </div>
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-[#09090B]">
              <div className="text-xs text-zinc-500 dark:text-zinc-400">Scheduled IST Shows</div>
              <div className="mt-2 font-display text-2xl font-bold tabular-nums text-zinc-900 dark:text-white">
                {theatreShows.length}
              </div>
              <div className="mt-1 text-xs text-zinc-500">Asia/Kolkata auto-expiry</div>
            </div>
            <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-[#09090B]">
              <div className="text-xs text-zinc-500 dark:text-zinc-400">Confirmed Bookings</div>
              <div className="mt-2 font-display text-2xl font-bold tabular-nums text-zinc-900 dark:text-white">
                {bookings.length}
              </div>
              <div className="mt-1 text-xs text-zinc-500">Atomic seat lock enabled</div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
