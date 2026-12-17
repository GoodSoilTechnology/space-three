import { defineConfig } from "prisma/config";
import { resolve } from "node:path";

const database = process.env.LOCAL_DATABASE || "space_three";
if (!/^(space_three|test_space_three_\d+)$/.test(database)) throw Error("Invalid local database");

const remote = process.env.MIGRATION_URL;
const url = new URL(remote || `postgresql://postgres:postgres@127.0.0.1:5433/${database}`);
url.searchParams.set("schema", "space_three");
if (remote) {
  // Prisma uses different TLS option names than pg.
  url.searchParams.set("sslmode", "require");
  url.searchParams.set("sslaccept", "strict");
  url.searchParams.set("sslcert", resolve("apps/backend/database/supabase-ca.crt"));
}

export default defineConfig({
  schema: "apps/backend/database/schema.prisma",
  migrations: { path: "apps/backend/database/migrations" },
  datasource: { url: url.href },
});
