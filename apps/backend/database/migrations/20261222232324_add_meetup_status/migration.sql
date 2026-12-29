BEGIN;
-- You need to add a new field to the meetups table called status. This field should be a string and should default to "upcoming".
-- Possible values for the status column are "upcoming", "completed", and "cancelled". Make sure to update the existing rows in the meetups table to have the default value of "upcoming".
ALTER TABLE space_three.meetups ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'upcoming';

-- Restrict the column to the three allowed values.
ALTER TABLE space_three.meetups
  ADD CONSTRAINT meetups_status_check
  CHECK (status IN ('upcoming', 'completed', 'cancelled'));

COMMIT;
