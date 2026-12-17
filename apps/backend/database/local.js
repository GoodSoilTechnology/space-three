import { execFileSync } from "node:child_process";
import pg from "pg";

export const localUrl = "postgresql://postgres:postgres@127.0.0.1:5433/space_three";

export function setup(database = "space_three") {
  if (!/^(space_three|test_space_three_\d+)$/.test(database)) throw Error("Invalid local database");
  execFileSync(process.execPath, [process.env.npm_execpath, "run", "db:migrate"], {
    env: { ...process.env, LOCAL_DATABASE: database, MIGRATION_URL: "" },
    stdio: "inherit",
  });
}

if (import.meta.main) {
  if (process.argv.includes("--reset")) {
    const client = new pg.Client(localUrl);
    await client.connect();
    try {
      await client.query("DROP SCHEMA IF EXISTS space_three CASCADE");
    } finally {
      await client.end();
    }
  }
  setup();
}
