import { mkdirSync, writeFileSync } from "node:fs";

const name = process.argv[2];
if (!/^[a-z][a-z0-9_]*$/.test(name ?? "")) {
  throw Error("Use a short lowercase name, for example npm run db:new -- add_meetup_status");
}
const timestamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
const folder = `apps/backend/database/migrations/${timestamp}_${name}`;
mkdirSync(folder);
writeFileSync(folder + "/migration.sql", `BEGIN;

-- Write your SQL here. Use the space_three schema.

COMMIT;
`, { flag: "wx" });
console.log("Edit " + folder + "/migration.sql then run npm run db:setup");
