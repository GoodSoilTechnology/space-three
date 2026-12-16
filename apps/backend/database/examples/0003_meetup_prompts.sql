-- Classroom exercise. Copy into migrations/ with the next unused number.
-- Each meetup can have many discussion prompts.
CREATE TABLE space_three.meetup_prompts (
  id SERIAL PRIMARY KEY,
  meetup_id INTEGER NOT NULL REFERENCES space_three.meetups(id),
  question TEXT NOT NULL CHECK (length(trim(question)) > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index the column used to find all prompts for a meetup.
CREATE INDEX meetup_prompts_meetup_id_idx
  ON space_three.meetup_prompts (meetup_id);

ALTER TABLE space_three.meetup_prompts ENABLE ROW LEVEL SECURITY;

-- The deployed Worker can only read. Local development and CI use
-- a disposable database that does not need the production login.
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'space_three_reader') THEN
    GRANT SELECT ON space_three.meetup_prompts TO space_three_reader;
    CREATE POLICY read_prompts ON space_three.meetup_prompts
      FOR SELECT TO space_three_reader USING (true);
  END IF;
END $$;
