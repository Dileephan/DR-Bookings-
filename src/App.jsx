import { useEffect, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { RequireAdmin, RequireAuth } from './components/RouteGuards';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import MoviesPage from './pages/MoviesPage';
import MovieDetailsPage from './pages/MovieDetailsPage';
import TheatresPage from './pages/TheatresPage';
import TheatreDetailsPage from './pages/TheatreDetailsPage';
import NewsPage from './pages/NewsPage';
import ShowSelectionPage from './pages/ShowSelectionPage';
import SeatSelectionPage from './pages/SeatSelectionPage';
import CheckoutPage from './pages/CheckoutPage';
import PaymentPage from './pages/PaymentPage';
import BookingSuccessPage from './pages/BookingSuccessPage';
import TicketPage from './pages/TicketPage';
import MyBookingsPage from './pages/MyBookingsPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ProfilePage from './pages/ProfilePage';
import FoodOrderingPage from './pages/FoodOrderingPage';
import ReviewsPage from './pages/ReviewsPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminSectionPage from './pages/admin/AdminSectionPage';

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

function AppShell() {
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuota = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  return (
    <>
      {quotaExceeded && (
        <div
          role="alert"
          className="sticky top-0 z-50 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-xs text-amber-900 shadow-sm md:text-sm dark:border-amber-500/40 dark:bg-amber-950/90 dark:text-amber-100"
        >
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-amber-950 underline hover:text-amber-800 dark:text-amber-50 dark:hover:text-amber-200"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      <BrowserRouter>
        <Layout>
          <Routes>
            {/* Public Browsing & Seat Selection Routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/movies" element={<MoviesPage />} />
            <Route path="/movies/:id" element={<MovieDetailsPage />} />
            <Route path="/theatres" element={<TheatresPage />} />
            <Route path="/theatres/:id" element={<TheatreDetailsPage />} />
            <Route path="/news" element={<NewsPage />} />
            <Route path="/movies/:id/shows" element={<ShowSelectionPage />} />
            <Route path="/shows/:id/seats" element={<SeatSelectionPage />} />
            <Route path="/food" element={<FoodOrderingPage />} />
            <Route path="/reviews" element={<ReviewsPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Authenticated Customer Booking, Ticket & Profile Routes */}
            <Route
              path="/checkout"
              element={
                <RequireAuth>
                  <CheckoutPage />
                </RequireAuth>
              }
            />
            <Route
              path="/payment"
              element={
                <RequireAuth>
                  <PaymentPage />
                </RequireAuth>
              }
            />
            <Route
              path="/booking-success"
              element={
                <RequireAuth>
                  <BookingSuccessPage />
                </RequireAuth>
              }
            />
            <Route
              path="/ticket/:id"
              element={
                <RequireAuth>
                  <TicketPage />
                </RequireAuth>
              }
            />
            <Route
              path="/my-bookings"
              element={
                <RequireAuth>
                  <MyBookingsPage />
                </RequireAuth>
              }
            />
            <Route
              path="/profile"
              element={
                <RequireAuth>
                  <ProfilePage />
                </RequireAuth>
              }
            />

            {/* Strict Administrator-Only Routes */}
            <Route
              path="/admin"
              element={
                <RequireAdmin>
                  <AdminDashboardPage />
                </RequireAdmin>
              }
            />
            <Route
              path="/admin/movies"
              element={
                <RequireAdmin>
                  <AdminSectionPage section="movies" />
                </RequireAdmin>
              }
            />
            <Route
              path="/admin/theatres"
              element={
                <RequireAdmin>
                  <AdminSectionPage section="theatres" />
                </RequireAdmin>
              }
            />
            <Route
              path="/admin/screens"
              element={
                <RequireAdmin>
                  <AdminSectionPage section="screens" />
                </RequireAdmin>
              }
            />
            <Route
              path="/admin/seats"
              element={
                <RequireAdmin>
                  <AdminSectionPage section="seats" />
                </RequireAdmin>
              }
            />
            <Route
              path="/admin/shows"
              element={
                <RequireAdmin>
                  <AdminSectionPage section="shows" />
                </RequireAdmin>
              }
            />
            <Route
              path="/admin/news"
              element={
                <RequireAdmin>
                  <AdminSectionPage section="news" />
                </RequireAdmin>
              }
            />
            <Route
              path="/admin/bookings"
              element={
                <RequireAdmin>
                  <AdminSectionPage section="bookings" />
                </RequireAdmin>
              }
            />
            <Route
              path="/admin/pricing"
              element={
                <RequireAdmin>
                  <AdminSectionPage section="pricing" />
                </RequireAdmin>
              }
            />
            <Route
              path="/admin/food"
              element={
                <RequireAdmin>
                  <AdminSectionPage section="food" />
                </RequireAdmin>
              }
            />
            <Route
              path="/admin/users"
              element={
                <RequireAdmin>
                  <AdminSectionPage section="users" />
                </RequireAdmin>
              }
            />
            <Route
              path="/admin/reports"
              element={
                <RequireAdmin>
                  <AdminSectionPage section="reports" />
                </RequireAdmin>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </>
  );
}

export default function App() {
  const inner = (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );

  if (MAPS_API_KEY) {
    return (
      <APIProvider
        apiKey={MAPS_API_KEY}
        language="en"
        region="IN"
        libraries={['marker', 'places']}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
      >
        {inner}
      </APIProvider>
    );
  }

  return inner;
}
