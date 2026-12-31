# Space Three

Space Three is a small meetup directory for Columbus, Ohio. Each meetup has a topic, a public venue and room for 2–5 people including the host. The six examples are fictional.

**Your first goal is to run the project, create a meetup, and find it in PostgreSQL.** Once you can do that, you’ve followed a request through the whole app.

[Open the read-only demo](https://space-three.miguelbjohnson.workers.dev) · [Check the live API](https://space-three.miguelbjohnson.workers.dev/api/health) · [Jump to migrations](#6-create-and-test-a-migration)

A brownfield project is a codebase that already works. Other students will build on your changes. Start by understanding one small part, keep your changes focused on your ticket, and leave the app working for the next pair.

## 1. Get your tools ready

Install [Git](https://git-scm.com/downloads), [Node.js](https://nodejs.org/en/download) (22.18 or newer, with npm), [Docker Desktop](https://www.docker.com/products/docker-desktop/) and a code editor. On Windows, use Git Bash for the commands below. Start Docker Desktop and wait for the engine to finish starting.

Open a terminal and run these lines one at a time. Each should print a version. The last command needs a running Docker engine.

```sh
git --version
node --version
npm --version
docker compose version
docker info
```

You need GitHub access to this private repo. **You do not need a Cloudflare login, Supabase account, production password or .env file.** Docker runs a separate PostgreSQL database on your computer.

## 2. Get the code and start your own branch

If your instructor gave you a fork, use its clone URL instead. If you already cloned the project, open its folder and skip the clone command.

```sh
git clone https://github.com/GoodSoilTechnology/space-three.git
cd space-three
git status
```

The folder containing this README, package.json and docker-compose.yml is called the **repo root**. Run every terminal command below from there, including in new terminals. Open this folder in your editor.

Start from the latest main. Replace the example branch name with your ticket and a short description. If you already have uncommitted changes, save them before switching branches.

```sh
git switch main
git pull --ff-only
git switch -c feature/ccl-101-meetup-details
```

## 3. Run the database, backend and frontend

### Terminal 1 — first startup

```sh
npm ci
npm run db:up
npm run db:setup
npm run dev
```

| Command | What it does | How you know it worked |
| --- | --- | --- |
| `npm ci` | Installs the exact dependencies for both apps from the root lockfile | The command finishes without an npm error |
| `npm run db:up` | Starts PostgreSQL in Docker on port 5433 | `docker compose ps` shows a healthy postgres service |
| `npm run db:setup` | Applies new SQL files to your local database | The first run applies 0001 and 0002. Later runs skip files already applied |
| `npm run dev` | Builds React and starts the Express API in a local Cloudflare Worker, which also serves React | Wrangler prints a URL, normally http://127.0.0.1:8787 |

**Leave Terminal 1 running.** Open these links in your browser.

1. [API health](http://127.0.0.1:8787/api/health) should show `{"ok":true,"canCreate":true}`. This confirms the API can reach PostgreSQL.
2. [Meetup data](http://127.0.0.1:8787/api/meetups) shows the records as JSON, the data format React receives.
3. [The app](http://127.0.0.1:8787) shows those same records as cards. Click **Create meetup**. Enter a title, description, public venue, future date, category and group size. Submit, then refresh. Your new meetup should still be there.

The form uses your device’s local time. The cards display Eastern time. Public creation is disabled on the live demo.

### Terminal 2 — while editing React

Open another terminal in the repo root and run the Vite development server.

```sh
npm run dev -w frontend
```

Open the URL it prints, usually [localhost:5173](http://localhost:5173). Edit a heading in [App.jsx](apps/frontend/src/App.jsx) and save. The browser should update automatically. Undo the practice edit before committing.

Vite forwards requests beginning with `/api` to Terminal 1 on port 8787. Keep both terminals running for frontend work. For backend work you can use Terminal 1 alone. Wrangler watches server files. Restart `npm run dev` to refresh the built frontend on port 8787.

### Stop and restart

Press **Ctrl+C** in each running terminal, then run `docker compose down`. Your database stays in a Docker volume. Avoid `down -v` because it removes the volume.

Next time, run `npm run db:up`, `npm run db:setup`, and `npm run dev`. Run `npm ci` again after pulling changes to package-lock.json. Start Vite in a second terminal if you want live React updates.

## 4. Follow one request through the code

Open browser developer tools, choose **Network**, refresh and click the request named **meetups**. Look under **Response**. Find a meetup title, then follow it through these files.

| Open this file | Look for |
| --- | --- |
| [App.jsx](apps/frontend/src/App.jsx) | The call to request meetups, React state and the loop that renders cards |
| [meetups.js in the frontend](apps/frontend/src/api/meetups.js) | How fetch sends a request to /api/meetups |
| [server.js](apps/backend/server/server.js) | Where Express mounts the meetup router |
| [meetups.js in the backend](apps/backend/server/routes/meetups.js) | The GET handler and JOIN that adds each category name |
| [query.js](apps/backend/server/db/query.js) | How pg sends SQL and parameters to PostgreSQL |
| [MeetupCard.jsx](apps/frontend/src/components/MeetupCard.jsx) | How a database row becomes a card |

For the create flow, begin at [MeetupForm.jsx](apps/frontend/src/components/MeetupForm.jsx), then find the POST handler and [validation](apps/backend/server/validate.js). Values such as `$1` in SQL are placeholders. Pass user input separately in the values array.

| Request | Expected result |
| --- | --- |
| GET /api/health | 200 with ok and canCreate |
| GET /api/categories | 200 with category IDs and names |
| GET /api/meetups | 200 with meetups in date order |
| POST /api/meetups | 201 with the created row, 400 for invalid input, or 403 on the public demo |

A new meetup needs title, description, location, an existing integer category_id, an integer capacity from 2 through 5, and a future meetup_date in JavaScript toISOString() format.

### Meetup list pagination (CCL-110)

The `GET /api/meetups` endpoint supports optional pagination
using the `limit` and `offset` query parameters.

| Parameter | Description | Allowed values |
| --- | --- | --- |
| `limit` | Maximum number of records to return | Integer from 1 through 100 |
| `offset` | Number of records to skip | Nonnegative safe integer; defaults to 0 |

Requests without pagination parameters continue to return
all meetup records as a JSON array.

Invalid pagination parameters return HTTP 400 with an
error message. An offset cannot be supplied without a limit.

#### Example requests

| Request | Expected result |
| --- | --- |
| `GET /api/meetups` | All meetup records |
| `GET /api/meetups?limit=6` | First six records |
| `GET /api/meetups?limit=6&offset=6` | Next six records |
| `GET /api/meetups?limit=0` | 400 Bad Request |
| `GET /api/meetups?offset=6` | 400 Bad Request |

Pagination uses parameterized SQL LIMIT and OFFSET values.
Results are ordered by meetup_date and then id to ensure
deterministic ordering when timestamps are identical.

Pagination does not repeat or skip records when the
underlying data and query remain unchanged. Inserts,
deletions or ordering changes between requests may shift
offset-based results.

#### Detecting the final page

Clients can use a lookahead strategy without changing
the existing JSON array response.

For a display page size of six:

- Request seven records using `limit=7`.
- Calculate offset as `(page - 1) * 6`.
- Display only the first six records.
- If seven records are returned, another page exists.
- If six or fewer records are returned, disable Next.
- Disable Previous when on the first page.

The lookahead page size must be less than the maximum
API limit of 100.

When integrating search, category filtering or sorting,
apply filtering and ordering before pagination and reset
the client to page one whenever the query changes.

The Previous and Next controls and query-change reset
are frontend integration requirements, not part of the
backend-only implementation.

#### Pagination testing

The automated tests in `tests/starter.test.js` cover:

- Backward compatibility without pagination.
- Exact and partial final pages.
- Default offset and valid boundary values.
- Invalid pagination parameters and HTTP 400 responses.
- Empty results beyond the final page.
- No repeated or skipped IDs on unchanged data.
- Stable ordering with identical meetup timestamps.

Run `npm test` from the repository root to verify
pagination and existing application behavior.


## 5. See your local data

In a free terminal, open the PostgreSQL command line inside Docker.

```sh
docker compose exec postgres psql -U postgres -d space_three
```

Your prompt changes to `space_three=#`. You are now inside **psql**. Run SQL here, including the semicolon at the end. The first space_three in a table name is the schema, a namespace for related tables.

```sql
SELECT m.id, m.title, m.capacity, c.name AS category
FROM space_three.meetups m
JOIN space_three.categories c ON c.id = m.category_id
ORDER BY m.id;
```

Find the meetup you created. If the results fill the screen, press **q** to return to the prompt. Type `\q` and press Enter to return to your regular terminal before running npm commands.

## 6. Create and test a migration

A migration is a SQL file that makes the same change on every database. You write SQL and commit it with your feature. Prisma Migrate tracks which files have run. Everything in this exercise runs against your local Docker database. You never need hosted database credentials.

Look at [the original tables](apps/backend/database/migrations/0001_schema/migration.sql) and [the six sample rows](apps/backend/database/migrations/0002_seed/migration.sql). Each migration has its own folder and a file named `migration.sql`. The Express API still uses parameterized SQL through pg.

### Practice adding a table

One meetup can have many discussion prompts. Use a practice branch or remove the practice folder before committing unrelated work.

1. Run `npm run db:new -- add_meetup_prompts` from the repo root. The terminal prints the path of a new timestamped folder under `apps/backend/database/migrations/`.
2. Open its `migration.sql`. Replace the comment between BEGIN and COMMIT with the contents of [the practice SQL](apps/backend/database/examples/meetup_prompts.sql). Keep the transaction around your changes. Save the file.
3. Run these commands. The first applies the migration. The second should report no pending migrations. Your existing meetup should still be there.

```sh
npm run db:setup
npm run db:setup
docker compose exec postgres psql -U postgres -d space_three
```

4. Inside psql, verify the migration history, add one prompt, and read it back. This assumes the seeded meetup with ID 1 still exists.

```sql
SELECT migration_name, finished_at FROM space_three._prisma_migrations ORDER BY started_at;

INSERT INTO space_three.meetup_prompts (meetup_id, question)
VALUES (1, 'Which character would you invite to coffee?');

SELECT m.title, p.question
FROM space_three.meetup_prompts p
JOIN space_three.meetups m ON m.id = p.meetup_id;
```

5. Expect **Coffee & short stories** alongside your question. Type `\q` to exit. Run the tests in section 7.
6. To undo this exercise, remove **only your new practice folder** and run `npm run db:reset`. - **Never run `db:reset` against a database anyone else is using** — it drops the entire `space_three` schema, including your partner's meetups. Skip reset if you need to keep that data.

### For your own ticket

1. Pull the latest starter and apply existing changes with `npm run db:setup`.
2. Run `npm run db:new -- add_meetup_status` with a short name for your change. Only create migrations for tickets that change data or tables.
3. Write the SQL in the generated file. Qualify table names with `space_three.`. Run `npm run db:setup`, then check existing and new rows in psql.
4. Add the whole new folder to Git alongside the feature and tests. Check `git diff --staged` to make sure it’s included.

Never edit or delete a migration already merged. Add a follow-up migration instead. Changes made only in psql stay on your machine. See the [migration guide](apps/backend/database/README.md) for examples and recovery steps.

## 7. Test and open a pull request

Keep PostgreSQL running. From the repo root, run the same checks as GitHub.

```sh
npm run build
npm test
npx wrangler deploy --dry-run
```

The tests use a temporary local database and port 8799. They check migrations, capacity, creation, persistence and read-only access. The dry run packages the Worker locally. It does not publish anything.

Review exactly what changed. Stage only the files for your ticket. The example below assumes you edited App.jsx. Replace that path and message with your own.

```sh
git status
git diff
git add apps/frontend/src/App.jsx
git diff --staged
git commit -m "Show the meetup count on the homepage"
git push -u origin HEAD
```

Open the GitHub link printed after the push. Choose **main** as the base branch unless your instructor assigns a staging branch. Link the issue, explain what changed, list your test results and include a screenshot for visible changes. Ask your partner to review and wait for instructor approval before merging.

## 8. What happens after a merge

[GitHub Actions](.github/workflows/release.yml) builds and tests pull requests with a disposable PostgreSQL database. A merge to main runs the checks again, verifies Cloudflare access, runs `prisma migrate deploy` to apply pending SQL, deploys React and Express together, and checks the public API.

If migrations fail, the previous Worker stays live. Check the failed step under **Actions** and tell your instructor. Never run a reset against production.

## Troubleshooting

| Symptom | Try this |
| --- | --- |
| npm cannot find package.json | Open the repo root. Confirm you can see both apps and docker-compose.yml |
| Docker cannot connect | Start Docker Desktop, wait for the engine, then retry npm run db:up |
| Port 5433 is occupied | Check docker compose ps and ask before stopping another project’s database |
| The API returns 500 | Check Terminal 1, then run docker compose ps and npm run db:setup |
| Vite shows a proxy error | Confirm the API health link works and Terminal 1 is using port 8787 |
| The create button is missing | Use the local app started with npm run dev. The public demo is read-only |
| Prisma reports P3018 or P3009 locally | Read the first SQL error and follow the migration guide before resetting any data |
| The psql prompt ends in a dash | End the SQL with a semicolon or press Ctrl+C to cancel the unfinished query |
