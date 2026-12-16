# Space Three

Color Coded Labs brownfield starter for small, in-person conversations in public places.
The Columbus listings are fictional. Groups include the host and have 2–5 people.

## Run locally

Use Node 22.18+, Docker Compose and npm from the repository root. No Cloudflare login is needed for development.

```sh
npm ci
npm run db:up
npm run db:setup
npm run dev
```

Open http://127.0.0.1:8787. Create a meetup and refresh to see it persist.
The form uses your device time zone. Cards show Eastern time.
Docker stores PostgreSQL data in a named volume. The dev command uses only the local database on port 5433. Stop it with `docker compose down`.
Run `npm run db:reset` to erase local meetups and restore six examples dated relative to today.

For React hot reload, keep the Worker running and run `npm run dev -w frontend`
in another terminal. Open the localhost URL Vite prints. It proxies /api to the Worker.
Run `npm run build` to refresh the assets served directly by Wrangler.

## Trace a request

1. Start in apps/frontend/src/App.jsx. The list and form use api/meetups.js.
2. Follow the same-origin request to apps/backend/server/server.js and routes/meetups.js.
3. Look at apps/backend/database/migrations for the schema and seed data.
   Supabase hosts PostgreSQL. The Worker uses pg to query the space_three schema. The categories table has a one-to-many relationship with meetups.
   Add numbered migrations for future schema changes.

| Request | Result |
| --- | --- |
| GET /api/health | Database check and canCreate flag |
| GET /api/categories | Category IDs and names |
| GET /api/meetups | Meetups with category names in date order |
| POST /api/meetups | Local JSON only. Returns 201 and the saved row, 400 for invalid input or 403 when restricted |

Send title, description and location as nonempty strings, category_id as an existing integer ID,
capacity as an integer from 2 through 5, and meetup_date as a future UTC timestamp
in JavaScript toISOString() format. Supply a public venue only.

Run `npm run build && npm test` for integration tests on port 8799 with a temporary database on the local PostgreSQL server.
Run `npx wrangler deploy --dry-run` after building to check the bundle.

## Releases

[Open Space Three](https://space-three.miguelbjohnson.workers.dev) or
[check API health](https://space-three.miguelbjohnson.workers.dev/api/health).
Cloudflare serves React and Express from one Worker. Hyperdrive uses the Supabase
session pooler on port 5432 with the space_three_reader role. Keep LOCAL_CREATE
and DATABASE_URL unset on the deployed Worker. Only local development enables writes.

Read [Adding a migration](apps/backend/database/README.md) for a worked example.
[GitHub Actions](.github/workflows/release.yml) builds and tests pull requests with
a disposable PostgreSQL database. A merge to main runs the checks again, applies
pending SQL to Supabase, publishes both apps and checks the public API.
If migration fails the Worker stays on the previous version. Fix the failure
and rerun the workflow on main.

Instructor configuration lives in GitHub Actions. CLOUDFLARE_ACCOUNT_ID is a variable.
CLOUDFLARE_API_TOKEN and MIGRATION_URL are secrets. The latter uses the
space_three_migrator role and Supabase session pooler with sslmode=verify-full.
The public Supabase CA certificate is in apps/backend/database. Review workflow and
migration changes before merging. Give students without production access forks
instead of repository write access. Keep credentials out of PRs and logs.

## One-week sprint

Pick one ticket per pair. Details, editing, deletion, search, filters, registration and
accounts are intentionally open. Branch from main and open a PR into main with the issue, acceptance criteria, test evidence and handoff notes.
Request peer review and instructor approval before merging. Keep production credentials out of student environments.
