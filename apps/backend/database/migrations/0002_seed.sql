INSERT INTO space_three.categories (name) VALUES
  ('Books'), ('Technology'), ('Arts'),
  ('Community'), ('Learning'), ('Entrepreneurship');

INSERT INTO space_three.meetups (title, description, location, meetup_date, capacity, category_id) VALUES
  ('Coffee & short stories', 'Bring a favorite short story. We’ll read a few passages aloud and talk about what stuck with us.', 'The Book Loft, German Village', date_trunc('day', NOW() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC' + INTERVAL '2 days 15 hours', 4, 1),
  ('Side project swap', 'Show us something you’re building, even if it’s just a sketch. Leave with a fresh idea for your next step.', 'Main Library, Downtown', date_trunc('day', NOW() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC' + INTERVAL '3 days 22 hours', 5, 2),
  ('Sketch the conservatory', 'Pack a pencil and a sketchbook for an hour of drawing plants together. Beginners welcome.', 'Franklin Park Conservatory', date_trunc('day', NOW() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC' + INTERVAL '5 days 17 hours', 3, 3),
  ('A greener neighborhood', 'Walk the park and trade ideas for turning unused corners of our blocks into small gardens.', 'Goodale Park, Victorian Village', date_trunc('day', NOW() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC' + INTERVAL '6 days 16 hours', 5, 4),
  ('Spanish over lunch', 'Practice ordering food and talking about your week in Spanish with other learners.', 'North Market, Downtown', date_trunc('day', NOW() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC' + INTERVAL '8 days 17 hours', 4, 5),
  ('First customer club', 'Bring a business idea and work together on three questions to ask your first potential customer.', 'Stauf’s Coffee, Grandview', date_trunc('day', NOW() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC' + INTERVAL '9 days 14 hours', 3, 6);
