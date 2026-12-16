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

A migration is a numbered SQL file that makes the same database change on each computer. Read [0001_schema.sql](apps/backend/database/migrations/0001_schema.sql) for the original tables and [0002_seed.sql](apps/backend/database/migrations/0002_seed.sql) for the sample rows.

### Practice adding a table

The exercise adds discussion prompts. One meetup can have many prompts. Use a practice branch or remove the practice file before committing unrelated work.

1. In your editor, open [0003_meetup_prompts.sql](apps/backend/database/examples/0003_meetup_prompts.sql). Notice the foreign key, the index and the read policy.
2. **Copy** the file from `apps/backend/database/examples/` into `apps/backend/database/migrations/`. Only files in the migrations folder run automatically. If 0003 is taken, choose the next available four-digit number. Coordinate numbers with other pairs.
3. In the terminal, run these commands. The first run should print the new filename. The second should skip it. Your existing meetup should still be there.

```sh
npm run db:setup
npm run db:setup
docker compose exec postgres psql -U postgres -d space_three
```

4. Inside psql, verify the migration history, add one prompt, and read it back. This assumes the seeded meetup with ID 1 still exists.

```sql
SELECT name, applied_at FROM space_three.schema_migrations ORDER BY name;

INSERT INTO space_three.meetup_prompts (meetup_id, question)
VALUES (1, 'Which character would you invite to coffee?');

SELECT m.title, p.question
FROM space_three.meetup_prompts p
JOIN space_three.meetups m ON m.id = p.meetup_id;
```

5. Expect **Coffee & short stories** alongside your question. Type `\q` to exit. Run the tests in section 7.
6. To undo this exercise, remove **only your copied practice file** and run `npm run db:reset`. **Reset deletes all local Space Three data**, including meetups you created, and replays the migrations. Skip reset if you need to keep that data.

### For your own ticket

Create a new file such as `0004_add_meetup_status.sql` using the next available number. Write only the change needed. Include the schema name on each table. Use the [migration guide](apps/backend/database/README.md) for more details.

- Never edit or delete a migration already merged. The runner checks file contents. Fix a shipped mistake with another migration.
- Keep SQL compatible with the previous version of the app. Database changes run before the new Worker goes live.
- Do not add passwords, transaction wrappers or production resets. The [migration runner](apps/backend/database/migrate.js) handles transactions.
- Commit the SQL file with the app code. A change made only in psql stays on your machine.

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

[GitHub Actions](.github/workflows/release.yml) builds and tests pull requests with a disposable PostgreSQL database. A merge to main runs the checks again, verifies Cloudflare access, applies pending SQL to Supabase, deploys React and Express together, and checks the public API.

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
| Applied migration changed or missing | Restore the original file. Put the change in a new numbered migration |
| The psql prompt ends in a dash | End the SQL with a semicolon or press Ctrl+C to cancel the unfinished query |

## Instructor configuration

Cloudflare Hyperdrive connects the Worker to the Supabase session pooler using space_three_reader. Keep LOCAL_CREATE and DATABASE_URL unset in production. The GitHub Actions variable is CLOUDFLARE_ACCOUNT_ID. The secrets are CLOUDFLARE_API_TOKEN and MIGRATION_URL. The migration role is space_three_migrator. Use the session pooler with sslmode=verify-full and the included Supabase CA certificate.

Review workflow and SQL changes before merging. Use forks for students who should have no repository write access. Never share production credentials or paste them into issues.
