# DR Bookings Project Status

**Current Milestone:** Tamil Nadu Cinema Upgrade — Dec 2026 Slate, 38 Districts, Google Maps Discovery, Atomic Seat Locking & Dual Theme  
**Updated:** 2026-12-02  
**Target Region / Defaults:** India · Tamil Nadu · Chennai · Tamil · INR (`₹`) · `Asia/Kolkata` (IST)

---

## Completed Upgrade Capabilities

- **December 2, 2026 Movie Database + Unique 2:3 Posters**: 19 current and upcoming Tamil & pan-Indian theatrical releases (*O.M: Operation Mole*, *Ramayana: Part 1*, *Scene*, *AOT – Aakasamlo Oka Tara*, *Train*, *Hello Kadhal*, *Avengers: Doomsday*, etc.), each paired with its own unique `2:3` poster in `public/posters/`. Admin Hub supports adding movies and adding/replacing/removing posters.
- **All 38 Tamil Nadu Districts & Google Maps Integration**: Search by theatre name or 6-digit PIN code, filter across all 38 districts, detect user coordinates via browser geolocation, view interactive markers on Google Maps (`@vis.gl/react-google-maps`), and discover live cinemas via Google Places API (New).
- **Verified Registry & Bulk CSV Importer**: SQLite + MySQL schema (`database/schema.sql`) tracking `VERIFIED` vs. `UNVERIFIED` theatres with unique `(name, pin_code)` duplicate prevention and an Admin CSV importer (`/admin/theatres`) to scale toward the 800–1,000 Tamil Nadu venue target without fabricated coordinates.
- **BookMyShow-Style 10-Step Booking + Server-Side Seat Locking**: Interactive seat layout with 4 categories (`Recliner`, `Premium`, `Executive`, `Regular`) and 4 statuses (`Available`, `Selected`, `Booked`, `Temporarily locked`). Express + SQLite `BEGIN IMMEDIATE` transactions enforce 5-minute seat locks and prevent double bookings across users.
- **Complete Dark Mode & Light Mode**: Persistent Moon/Sun theme toggle in the Navbar synced across all 17 customer routes and 11 admin routes.
