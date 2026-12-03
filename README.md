# DR Bookings — Smart Movie Ticket Booking & Theatre Management Platform

DR Bookings is an Indian cinema ticket booking and Tamil Nadu theatre directory web platform (`₹` INR currency, `Asia/Kolkata` IST timezone, default city Chennai).

## Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS v4 (Dark & Light modes), React Router DOM, Lucide React, `@vis.gl/react-google-maps`
- **Active API & Locking Server**: Express + Node SQLite (`server.ts`) for atomic 5-minute seat locks, transactional booking conflict prevention, movie poster CRUD, and CSV theatre import
- **Target External Backend Schema**: Java 21 + Spring Boot 3 + Spring Security + Spring Data JPA + MySQL (`/database/schema.sql`)

## Key Folders

```text
database/        # 14-table relational SQL schema & CSV import template
public/posters/  # Dedicated 2:3 movie poster images per film
server.ts        # Express + SQLite API server + Vite SSR/dev middleware
src/
  components/    # Navbar (with Dark/Light toggle), TheatreMap, CitySelectorModal, MoviePoster, MovieCard, Footer
  context/       # Theme, Location (38 TN districts), Seat Lock Session, Booking Draft, Auth
  data/          # Dec 2026 movies, 38 Tamil Nadu districts, verified theatre seed
  pages/         # All 17 customer routes + 11 admin routes
  services/      # API abstraction pointing to /api/* (switchable to Spring Boot)
```

## Verification & Data Honesty Notice

- Seeded verified/unverified theatres are explicitly tagged (`VERIFIED`, `UNVERIFIED`, or `GOOGLE_PLACES_LIVE`) and never fabricated with random coordinates. Scaling to 800–1,000 real Tamil Nadu venues is supported via verified CSV imports (`/admin/theatres`) and live Google Places searches.
- Where live multiplex feeds are unavailable, showtimes (IST) and demo payments are clearly labeled as demonstration schedules.
