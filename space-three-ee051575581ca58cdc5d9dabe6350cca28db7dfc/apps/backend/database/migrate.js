import pg from "pg";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";

const directory = new URL("migrations/", import.meta.url);
export const migrations = readdirSync(directory).filter(name => name.endsWith(".sql")).sort().map(name => {
  if (!/^\d{4}_[a-z0-9_]+\.sql$/.test(name)) throw Error("Invalid migration name: " + name);
  const sql = readFileSync(new URL(name, directory), "utf8");
  return { name, sql, checksum: createHash("sha256").update(sql).digest("hex") };
});

export async function migrate(client) {
  await client.query("BEGIN");
  try {
    await client.query("SELECT pg_advisory_xact_lock(312771)");
    const schema = await client.query("SELECT to_regnamespace('space_three') AS name");
    if (!schema.rows[0].name) await client.query("CREATE SCHEMA space_three");
    await client.query(`CREATE TABLE IF NOT EXISTS space_three.schema_migrations (
      name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz DEFAULT now()
    )`);
    const { rows } = await client.query("SELECT * FROM space_three.schema_migrations ORDER BY name");
    for (const [index, row] of rows.entries()) {
      if (row.name !== migrations[index]?.name || row.checksum !== migrations[index].checksum) {
        throw Error("Applied migration changed or missing: " + row.name);
      }
    }
    for (const { name, sql, checksum } of migrations.slice(rows.length)) {
      console.log("Applying " + name);
      await client.query(sql);
      await client.query("INSERT INTO space_three.schema_migrations(name,checksum) VALUES ($1,$2)", [name, checksum]);
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}

if (import.meta.main) {
  if (!process.env.MIGRATION_URL) throw Error("Missing MIGRATION_URL");
  const client = new pg.Client({connectionString: process.env.MIGRATION_URL, connectionTimeoutMillis: 15000});
  await client.connect();
  try {
    await migrate(client);
  } finally {
    await client.end();
  }
}
