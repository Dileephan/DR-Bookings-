-- DR Bookings Relational Database Schema (MySQL 8 / Spring Boot 3 & SQLite Compatible)
-- Preserves core tables and adds Tamil Nadu 38-district verification, seat categories, and atomic seat locking.

CREATE TABLE IF NOT EXISTS districts (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(120) NOT NULL UNIQUE,
  state_name VARCHAR(80) NOT NULL DEFAULT 'Tamil Nadu',
  headquarters VARCHAR(120) NOT NULL,
  latitude DECIMAL(10, 7) NOT NULL,
  longitude DECIMAL(10, 7) NOT NULL,
  region_zone VARCHAR(40) NOT NULL
);

CREATE TABLE IF NOT EXISTS cities (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  district_id VARCHAR(64) NOT NULL,
  state_name VARCHAR(80) NOT NULL DEFAULT 'Tamil Nadu',
  latitude DECIMAL(10, 7) NOT NULL,
  longitude DECIMAL(10, 7) NOT NULL,
  UNIQUE KEY uq_city_district (name, district_id),
  CONSTRAINT fk_city_district FOREIGN KEY (district_id) REFERENCES districts(id)
);

CREATE TABLE IF NOT EXISTS theatres (
  id VARCHAR(96) PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  city_id VARCHAR(64),
  city_name VARCHAR(120) NOT NULL,
  district_name VARCHAR(120) NOT NULL,
  state_name VARCHAR(80) NOT NULL DEFAULT 'Tamil Nadu',
  street_address VARCHAR(300) NOT NULL,
  pin_code VARCHAR(10) NOT NULL DEFAULT '',
  latitude DECIMAL(10, 7),
  longitude DECIMAL(10, 7),
  operator_name VARCHAR(120),
  screens_count INT DEFAULT 1,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  is_published TINYINT(1) NOT NULL DEFAULT 0,
  operating_status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
  verification_status VARCHAR(32) NOT NULL DEFAULT 'UNVERIFIED', -- VERIFIED | UNVERIFIED | HISTORICAL_IMPORTED | REJECTED
  historical_territory VARCHAR(120),
  description TEXT,
  source_pdf VARCHAR(300),
  last_verified_date VARCHAR(40),
  admin_notes TEXT,
  google_place_id VARCHAR(160),
  google_maps_url VARCHAR(500),
  base_price INT NOT NULL DEFAULT 150,
  image_url VARCHAR(500),
  rating DECIMAL(3, 1),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_theatres_district (district_name),
  INDEX idx_theatres_pin (pin_code),
  INDEX idx_theatres_city (city_name),
  CONSTRAINT fk_theatre_city FOREIGN KEY (city_id) REFERENCES cities(id)
);

CREATE TABLE IF NOT EXISTS screens (
  id VARCHAR(96) PRIMARY KEY,
  theatre_id VARCHAR(96) NOT NULL,
  name VARCHAR(120) NOT NULL,
  projection_format VARCHAR(120) NOT NULL,
  total_seats INT NOT NULL DEFAULT 120,
  seating_layout_json TEXT,
  CONSTRAINT fk_screen_theatre FOREIGN KEY (theatre_id) REFERENCES theatres(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS movies (
  id VARCHAR(96) PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  poster_path VARCHAR(500),
  banner_path VARCHAR(500),
  trailer_url VARCHAR(500),
  primary_language VARCHAR(40) NOT NULL,
  genres VARCHAR(200) NOT NULL,
  duration VARCHAR(32) NOT NULL,
  release_date VARCHAR(40) NOT NULL,
  certificate VARCHAR(20) NOT NULL,
  director VARCHAR(160) NOT NULL,
  cast_members VARCHAR(500) NOT NULL,
  music_director VARCHAR(160),
  synopsis TEXT NOT NULL,
  formats VARCHAR(160) NOT NULL,
  status VARCHAR(36) NOT NULL DEFAULT 'NOW_SHOWING', -- NOW_SHOWING | ADVANCE_BOOKING | UPCOMING | RELEASED | POSTPONED | RELEASE_DATE_NOT_ANNOUNCED | INACTIVE
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  is_releasing_this_week TINYINT(1) NOT NULL DEFAULT 0,
  is_trending TINYINT(1) NOT NULL DEFAULT 0,
  rating DECIMAL(3, 1) DEFAULT 0.0,
  data_source VARCHAR(32) NOT NULL DEFAULT 'VERIFIED_LISTING',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_movie_title_lang (title, primary_language)
);

CREATE TABLE IF NOT EXISTS media_assets (
  id VARCHAR(96) PRIMARY KEY,
  mime_type VARCHAR(80) NOT NULL,
  data LONGBLOB NOT NULL,
  byte_size INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS theatre_shows (
  id VARCHAR(160) PRIMARY KEY,
  theatre_id VARCHAR(96) NOT NULL,
  screen_id VARCHAR(96) NOT NULL,
  screen_name VARCHAR(120) NOT NULL,
  movie_id VARCHAR(96) NOT NULL,
  show_date VARCHAR(20) NOT NULL,
  show_time VARCHAR(20) NOT NULL,
  language_name VARCHAR(40) NOT NULL,
  format_label VARCHAR(80) NOT NULL,
  ticket_price INT NOT NULL DEFAULT 160,
  filling_status VARCHAR(32) NOT NULL DEFAULT 'Available',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_tshows_theatre_date (theatre_id, show_date),
  INDEX idx_tshows_movie_date (movie_id, show_date)
);

CREATE TABLE IF NOT EXISTS cinema_news (
  id VARCHAR(96) PRIMARY KEY,
  title VARCHAR(250) NOT NULL,
  category VARCHAR(60) NOT NULL,
  movie_title VARCHAR(200),
  summary TEXT NOT NULL,
  source_name VARCHAR(160),
  source_url VARCHAR(500),
  image_url VARCHAR(500),
  published_at VARCHAR(32) NOT NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS movie_languages (
  id VARCHAR(96) PRIMARY KEY,
  movie_id VARCHAR(96) NOT NULL,
  language_name VARCHAR(40) NOT NULL,
  format_types VARCHAR(120) NOT NULL,
  UNIQUE KEY uq_movie_lang (movie_id, language_name),
  CONSTRAINT fk_movielang_movie FOREIGN KEY (movie_id) REFERENCES movies(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS seat_categories (
  id VARCHAR(32) PRIMARY KEY,
  code VARCHAR(24) NOT NULL UNIQUE, -- RECLINER | PREMIUM | EXECUTIVE | REGULAR
  display_name VARCHAR(60) NOT NULL,
  price_delta INT NOT NULL DEFAULT 0,
  sort_order INT NOT NULL
);

CREATE TABLE IF NOT EXISTS seats (
  id VARCHAR(96) PRIMARY KEY,
  screen_id VARCHAR(96) NOT NULL,
  row_label VARCHAR(8) NOT NULL,
  seat_number INT NOT NULL,
  seat_code VARCHAR(16) NOT NULL,
  category_id VARCHAR(32) NOT NULL,
  UNIQUE KEY uq_screen_seat (screen_id, seat_code),
  CONSTRAINT fk_seat_screen FOREIGN KEY (screen_id) REFERENCES screens(id) ON DELETE CASCADE,
  CONSTRAINT fk_seat_category FOREIGN KEY (category_id) REFERENCES seat_categories(id)
);

CREATE TABLE IF NOT EXISTS shows (
  id VARCHAR(160) PRIMARY KEY,
  movie_id VARCHAR(96) NOT NULL,
  theatre_id VARCHAR(96) NOT NULL,
  screen_id VARCHAR(96) NOT NULL,
  show_date VARCHAR(20) NOT NULL,
  show_time VARCHAR(20) NOT NULL,
  language_name VARCHAR(40) NOT NULL,
  format_label VARCHAR(60) NOT NULL,
  price_regular INT NOT NULL,
  price_executive INT NOT NULL,
  price_premium INT NOT NULL,
  price_recliner INT NOT NULL,
  is_demo_schedule TINYINT(1) NOT NULL DEFAULT 1,
  INDEX idx_shows_movie_date (movie_id, show_date),
  INDEX idx_shows_theatre_date (theatre_id, show_date),
  CONSTRAINT fk_show_movie FOREIGN KEY (movie_id) REFERENCES movies(id),
  CONSTRAINT fk_show_theatre FOREIGN KEY (theatre_id) REFERENCES theatres(id),
  CONSTRAINT fk_show_screen FOREIGN KEY (screen_id) REFERENCES screens(id)
);

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(96) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  phone VARCHAR(20),
  password_hash VARCHAR(255),
  role VARCHAR(32) NOT NULL DEFAULT 'CUSTOMER', -- CUSTOMER | THEATRE_ADMIN | SUPER_ADMIN
  preferred_city VARCHAR(120) DEFAULT 'Chennai',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bookings (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(96),
  customer_name VARCHAR(120) NOT NULL,
  customer_email VARCHAR(160) NOT NULL,
  customer_phone VARCHAR(20) NOT NULL,
  show_id VARCHAR(160) NOT NULL,
  movie_id VARCHAR(96) NOT NULL,
  movie_title VARCHAR(200) NOT NULL,
  theatre_id VARCHAR(96) NOT NULL,
  theatre_name VARCHAR(200) NOT NULL,
  city_name VARCHAR(120) NOT NULL,
  screen_name VARCHAR(120) NOT NULL,
  show_date VARCHAR(32) NOT NULL,
  show_time VARCHAR(32) NOT NULL,
  ticket_total INT NOT NULL,
  food_total INT NOT NULL DEFAULT 0,
  convenience_fee INT NOT NULL DEFAULT 0,
  total_amount INT NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'CONFIRMED',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_bookings_show (show_id),
  INDEX idx_bookings_email (customer_email)
);

CREATE TABLE IF NOT EXISTS booking_seats (
  id VARCHAR(96) PRIMARY KEY,
  booking_id VARCHAR(64) NOT NULL,
  show_id VARCHAR(160) NOT NULL,
  seat_code VARCHAR(16) NOT NULL,
  category_code VARCHAR(24) NOT NULL,
  price INT NOT NULL,
  UNIQUE KEY uq_show_seat_booked (show_id, seat_code),
  CONSTRAINT fk_bseat_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS seat_locks (
  show_id VARCHAR(160) NOT NULL,
  seat_code VARCHAR(16) NOT NULL,
  session_id VARCHAR(120) NOT NULL,
  expires_at BIGINT NOT NULL,
  PRIMARY KEY (show_id, seat_code),
  INDEX idx_seat_locks_expiry (expires_at)
);

CREATE TABLE IF NOT EXISTS payments (
  id VARCHAR(96) PRIMARY KEY,
  booking_id VARCHAR(64) NOT NULL,
  payment_method VARCHAR(40) NOT NULL,
  amount INT NOT NULL,
  currency VARCHAR(8) NOT NULL DEFAULT 'INR',
  payment_status VARCHAR(24) NOT NULL DEFAULT 'DEMO_SUCCESS',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_payment_booking FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
);
