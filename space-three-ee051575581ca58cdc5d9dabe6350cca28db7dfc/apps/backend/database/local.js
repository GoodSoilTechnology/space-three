import pg from "pg";
import { migrate } from "./migrate.js";

export const localUrl = "postgresql://postgres:postgres@127.0.0.1:5433/space_three";

export async function setup(client, reset = false) {
  if (reset) await client.query("DROP SCHEMA IF EXISTS space_three CASCADE");
  await migrate(client);
}

if (import.meta.main) {
  const client = new pg.Client(localUrl);
  await client.connect();
  try {
    await setup(client, process.argv.includes("--reset"));
    console.log("Local database ready.");
  } finally {
    await client.end();
  }
}
