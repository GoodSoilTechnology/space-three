-- Instructor setup only. Set a strong password separately before connecting.
CREATE ROLE space_three_reader LOGIN;
GRANT USAGE ON SCHEMA space_three TO space_three_reader;
GRANT SELECT ON space_three.categories, space_three.meetups TO space_three_reader;
CREATE POLICY read_categories ON space_three.categories FOR SELECT TO space_three_reader USING (true);
CREATE POLICY read_meetups ON space_three.meetups FOR SELECT TO space_three_reader USING (true);
