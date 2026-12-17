CREATE SCHEMA IF NOT EXISTS space_three;

CREATE TABLE space_three.categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE space_three.meetups (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  location VARCHAR(200) NOT NULL,
  meetup_date TIMESTAMPTZ NOT NULL,
  capacity INTEGER NOT NULL CHECK (capacity BETWEEN 2 AND 5),
  category_id INTEGER NOT NULL REFERENCES space_three.categories(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- The Supabase Data API must not allow anonymous writes.
ALTER TABLE space_three.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE space_three.meetups ENABLE ROW LEVEL SECURITY;
