# SQL migrations with Prisma

From the repo root, run `npm run db:up` and `npm run db:setup`. Your computer now has a PostgreSQL database. The [starter walkthrough](../../../README.md#6-create-and-test-a-migration) shows how to inspect it.

## Make one change

Run `npm run db:new -- add_meetup_prompts`. Open the generated file and paste [this SQL](examples/meetup_prompts.sql) between BEGIN and COMMIT. Keep one migration per logical change. Look for the foreign key, index and policy that lets the deployed app read the new table.

Run `npm run db:setup` again. It runs Prisma Migrate against your local database and skips completed migrations. Run `npm run build && npm test` to replay everything against an empty temporary database. Test your feature with both existing and new rows.

## If something goes wrong

- If the table is missing, check that the file is named `migration.sql` inside a new directory under `migrations/`. A loose SQL file is ignored.
- If you already applied an earlier draft, changing its contents will not replay it. Make a follow-up migration or rebuild your disposable local database.
- If an unmerged practice migration fails, read the PostgreSQL error, correct the SQL, then use `npm run db:reset` only if you can lose all local meetup data. Ask your instructor for help first if you need to keep anything.
- If your database predates Prisma and you see P3005, use a fresh local database or ask your instructor to preserve your work. Never mark a failed migration as successful.
- If a release fails, share the failing Actions log with the instructor. Students never run deployment or recovery commands against production.

## Before opening a PR

Commit the generated migration folder with your code. Never change a merged migration. Keep changes compatible with the currently running app because migrations run before deployment. Include evidence showing what changed and that existing rows survived. Never add passwords or API keys to a migration.
