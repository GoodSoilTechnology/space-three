# Adding a migration

A migration is a SQL file that changes the database once. The application and the
database change together in the same pull request.

1. Read [0001_schema.sql](migrations/0001_schema.sql) to see how categories and meetups
   relate. [0002_seed.sql](migrations/0002_seed.sql) adds six fictional meetups.
2. Copy [the discussion prompts example](examples/0003_meetup_prompts.sql)
   into this directory’s `migrations/` folder for a local exercise. Choose the next
   unused four-digit number and a short lowercase name. Coordinate numbers with other pairs.
3. Run `npm run db:setup` from the repo root. Run it again. The second run should
   leave your data alone because the migration is already recorded.
4. Inspect your local database with `docker compose exec postgres psql -U postgres -d space_three`.
   Try these queries.

```sql
SELECT name, applied_at FROM space_three.schema_migrations ORDER BY name;

INSERT INTO space_three.meetup_prompts (meetup_id, question)
VALUES (1, 'Which character would you invite to coffee?');

SELECT m.title, p.question
FROM space_three.meetups m
JOIN space_three.meetup_prompts p ON p.meetup_id = m.id;
```

5. Run `npm run build && npm test`. Add a test for your feature. Commit the new SQL
   alongside the app changes only when the ticket calls for that change.
   To discard the local exercise, remove the copied file and run `npm run db:reset`.
   Reset erases all local Space Three data.

## How deployment works

[migrate.js](migrate.js) reads files in filename order and records their checksums.
Never rename, edit or delete a migration after it ships. Add a new file to fix mistakes.
The runner uses one transaction and a PostgreSQL advisory lock. Leave BEGIN and COMMIT
out of migration files. Qualify every table with the space_three schema.

Keep changes compatible with the previous Worker. If deployment fails after the database
commits, the old Worker still serves requests. Deploy a corrective migration as needed.
The instructor manages logins separately. Never put credentials in SQL or React.
